import { NextResponse } from 'next/server';
import type { CancelReason, FulfillmentStatus, PaymentStatus } from '@prisma/client';
import { prisma } from '@/lib/db';
import {
  enumPatchField,
  optionalPatchString,
  patchDateField,
  patchNumberField,
  requiredPatchString,
} from '@/lib/server/input';
import { cancelReasons, fulfillmentStatuses, paymentStatuses } from '@/lib/server/sales-orders';

export const dynamic = 'force-dynamic';

type SalesOrderUpdateInput = {
  salesOrderNumber?: unknown;
  orderDate?: unknown;
  fulfillmentStatus?: unknown;
  paymentStatus?: unknown;
  cancelReason?: unknown;
  statusNotes?: unknown;
  shipDate?: unknown;
  shipMethod?: unknown;
  shipCost?: unknown;
  salesRep?: unknown;
  paymentInfo?: unknown;
  poNumber?: unknown;
  customerSnapshot?: unknown;
};

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const body = (await request.json()) as SalesOrderUpdateInput;
    const fulfillmentStatus = enumPatchField(body.fulfillmentStatus, fulfillmentStatuses, 'fulfillmentStatus');
    const isCancelled = fulfillmentStatus === 'CANCELLED';
    const cancelReason = enumPatchField(body.cancelReason, cancelReasons, 'cancelReason');
    const customerSnapshot = requiredPatchString(body.customerSnapshot, 'customerSnapshot');
    const matchedCustomer =
      customerSnapshot === undefined
        ? undefined
        : await prisma.customer.findUnique({
            where: {
              companyName: customerSnapshot,
            },
          });

    const updatedSalesOrder = await prisma.salesOrder.update({
      where: {
        id: params.id,
      },
      data: {
        salesOrderNumber: requiredPatchString(body.salesOrderNumber, 'salesOrderNumber'),
        orderDate: patchDateField(body.orderDate, 'orderDate'),
        fulfillmentStatus: fulfillmentStatus ?? undefined,
        paymentStatus: enumPatchField(body.paymentStatus, paymentStatuses, 'paymentStatus') ?? undefined,
        cancelReason: body.fulfillmentStatus === undefined ? undefined : isCancelled ? cancelReason : null,
        statusNotes: optionalPatchString(body.statusNotes),
        shipDate: patchDateField(body.shipDate, 'shipDate'),
        shipMethod: optionalPatchString(body.shipMethod),
        shipCost: patchNumberField(body.shipCost, 'shipCost'),
        salesRep: optionalPatchString(body.salesRep),
        paymentInfo: optionalPatchString(body.paymentInfo),
        poNumber: optionalPatchString(body.poNumber),
        customerId: customerSnapshot === undefined ? undefined : matchedCustomer?.id ?? null,
        customerSnapshot,
      },
      include: {
        customer: true,
        items: true,
      },
    });

    return NextResponse.json({
      ok: true,
      data: updatedSalesOrder,
    });
  } catch (error) {
    console.error('Failed to update sales order', error);

    return NextResponse.json(
      {
        ok: false,
        error: 'Failed to update sales order',
      },
      { status: error instanceof Error && error.message.startsWith('Invalid') ? 400 : 500 },
    );
  }
}
