import type {
  CancelReason,
  Customer,
  FulfillmentStatus,
  PaymentStatus,
  Prisma,
  SalesOrder,
} from '@prisma/client';

export const fulfillmentStatuses = ['OPEN', 'SHIPPED', 'BILLED_CLOSED', 'CANCELLED'] as const satisfies readonly FulfillmentStatus[];
export const paymentStatuses = ['UNPAID', 'PAID', 'NO_CHARGE'] as const satisfies readonly PaymentStatus[];
export const cancelReasons = ['CUSTOMER_CANCELLED', 'OUT_OF_STOCK', 'WRONG_ORDER', 'OTHER'] as const satisfies readonly CancelReason[];

export function formatDateForUi(value: Date | null) {
  return value ? value.toISOString().slice(0, 10) : '';
}

export function fulfillmentLabel(status: string) {
  if (status === 'SHIPPED') return 'Shipped';
  if (status === 'BILLED_CLOSED') return 'Billed Closed';
  if (status === 'CANCELLED') return 'Cancelled';
  return 'Open';
}

export function paymentLabelFromStatus(status: string) {
  if (status === 'PAID') return 'Paid';
  if (status === 'NO_CHARGE') return 'No Charge';
  return 'Unpaid';
}

export function paymentLabel(value: string | null, status: string) {
  if (value) return value;
  return paymentLabelFromStatus(status);
}

export function cancelReasonLabel(value: string | null) {
  if (value === 'CUSTOMER_CANCELLED') return 'Customer Cancelled';
  if (value === 'OUT_OF_STOCK') return 'Out of Stock';
  if (value === 'WRONG_ORDER') return 'Wrong Order';
  if (value === 'OTHER') return 'Other';
  return '';
}

export function paymentStatusFromInfo(value: string | null) {
  const normalized = value?.trim().toLowerCase() ?? '';

  if (normalized === 'no charge' || normalized === 'no-charge' || normalized === 'no_charge') return 'NO_CHARGE';
  if (normalized.includes('paid') && !normalized.includes('unpaid')) return 'PAID';

  return 'UNPAID';
}

export async function syncSalesOrderTotals(
  transaction: Prisma.TransactionClient,
  salesOrderId: string,
) {
  const siblingItems = await transaction.salesOrderItem.findMany({
    where: {
      salesOrderId,
    },
  });

  await transaction.salesOrder.update({
    where: {
      id: salesOrderId,
    },
    data: {
      totalQty: siblingItems.reduce((sum, item) => sum + item.qtyCtn, 0),
      subtotal: siblingItems.reduce((sum, item) => sum + Number(item.total), 0),
    },
  });
}

type SalesOrderWithRelations = SalesOrder & {
  customer?: Customer | null;
  items: Array<{
    id: string;
    salesOrderId: string;
    skuCode: string;
    productDescription: string;
    width: string | null;
    length: string | null;
    category: string | null;
    qtyCtn: number;
    unitPrice: Prisma.Decimal;
    total: Prisma.Decimal;
    palletLocationSnapshot: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>;
};

export function serializeSalesOrder(order: SalesOrderWithRelations) {
  const customerName = order.customer?.companyName ?? order.customerSnapshot;

  return {
    id: order.id,
    salesOrderNumber: order.salesOrderNumber,
    orderDate: order.orderDate,
    shipDate: order.shipDate,
    customerId: order.customerId,
    customerSnapshot: order.customerSnapshot,
    poNumber: order.poNumber,
    paymentInfo: order.paymentInfo,
    shipMethod: order.shipMethod,
    shipCost: order.shipCost === null ? null : Number(order.shipCost),
    salesRep: order.salesRep,
    fulfillmentStatus: order.fulfillmentStatus,
    paymentStatus: order.paymentStatus,
    cancelReason: order.cancelReason,
    statusNotes: order.statusNotes,
    subtotal: Number(order.subtotal),
    totalQty: order.totalQty,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: order.items.map((item) => ({
      id: item.id,
      salesOrderId: item.salesOrderId,
      skuCode: item.skuCode,
      productDescription: item.productDescription,
      width: item.width,
      length: item.length,
      category: item.category,
      qtyCtn: item.qtyCtn,
      unitPrice: Number(item.unitPrice),
      total: Number(item.total),
      palletLocationSnapshot: item.palletLocationSnapshot,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    })),
    customer: order.customer
      ? {
          id: order.customer.id,
          companyName: order.customer.companyName,
          contactPerson: order.customer.contactPerson,
          phone: order.customer.phone,
          email: order.customer.email,
          billingAddress: order.customer.billingAddress,
          shippingAddress: order.customer.shippingAddress,
          paymentTerm: order.customer.paymentTerm,
          notes: order.customer.notes,
          createdAt: order.customer.createdAt,
          updatedAt: order.customer.updatedAt,
        }
      : null,
    ui: {
      id: order.id,
      invoice: order.salesOrderNumber,
      date: formatDateForUi(order.orderDate),
      shipDate: formatDateForUi(order.shipDate),
      customer: customerName,
      po: order.poNumber ?? '',
      payment: order.paymentInfo ?? paymentLabelFromStatus(order.paymentStatus),
      shipMethod: order.shipMethod ?? '',
      shipCost: order.shipCost === null ? '' : String(order.shipCost),
      salesRep: order.salesRep ?? '',
      items: order.items.map((item) => ({
        id: item.id,
        sku: item.skuCode,
        description: item.productDescription,
        width: item.width ?? '',
        length: item.length ?? '',
        category: item.category ?? '',
        qty: item.qtyCtn,
        unitPrice: Number(item.unitPrice),
        total: Number(item.total),
      })),
      totalQty: order.totalQty,
      subtotal: Number(order.subtotal),
      fulfillmentStatus: fulfillmentLabel(order.fulfillmentStatus),
      paymentStatus: paymentLabelFromStatus(order.paymentStatus),
      cancelReason: cancelReasonLabel(order.cancelReason),
      statusNotes: order.statusNotes ?? '',
    },
  };
}

type CustomerWithSalesOrders = Customer & {
  salesOrders: SalesOrderWithRelations[];
};

export function serializeCustomer(customer: CustomerWithSalesOrders) {
  const totalOrders = customer.salesOrders.length;
  const openOrders = customer.salesOrders.filter((order) => order.fulfillmentStatus === 'OPEN').length;
  const completedOrders = customer.salesOrders.filter((order) => order.fulfillmentStatus === 'BILLED_CLOSED').length;
  const cancelledOrders = customer.salesOrders.filter((order) => order.fulfillmentStatus === 'CANCELLED').length;
  const totalAmount = customer.salesOrders.reduce((sum, order) => sum + Number(order.subtotal), 0);
  const lastOrder = customer.salesOrders[0]?.orderDate ?? null;
  const salesRep =
    customer.salesRep ??
    customer.salesOrders.find((order) => order.salesRep)?.salesRep ??
    '—';
  const paymentStatuses = Array.from(
    new Set(customer.salesOrders.map((order) => paymentLabel(order.paymentInfo, order.paymentStatus))),
  ).filter(Boolean);

  return {
    id: customer.id,
    companyName: customer.companyName,
    contactPerson: customer.contactPerson,
    phone: customer.phone,
    email: customer.email,
    billingAddress: customer.billingAddress,
    shippingAddress: customer.shippingAddress,
    paymentTerm: customer.paymentTerm,
    salesRep: customer.salesRep,
    notes: customer.notes,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
    summary: {
      totalOrders,
      openOrders,
      completedOrders,
      cancelledOrders,
      totalAmount,
      lastOrder: formatDateForUi(lastOrder),
    },
    ui: {
      id: customer.id,
      name: customer.companyName,
      orders: totalOrders,
      total: totalAmount,
      payment: paymentStatuses.join(' / '),
      salesRep,
      lastOrder: formatDateForUi(lastOrder),
      contactPerson: customer.contactPerson,
      phone: customer.phone,
      email: customer.email,
      billingAddress: customer.billingAddress,
      shippingAddress: customer.shippingAddress,
      paymentTerm: customer.paymentTerm,
      notes: customer.notes,
    },
    salesOrders: customer.salesOrders.map((order) => serializeSalesOrder(order).ui),
  };
}
