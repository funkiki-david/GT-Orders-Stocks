import type { CustomerAccountProfile, SalesOrder, ShipmentRecord, ShipmentStatus } from '@/lib/types';

export function normalizedPaymentStatus(order: SalesOrder) {
  return order.paymentStatus ?? (order.payment?.toLowerCase().includes('paid') ? 'Paid' : 'Unpaid');
}

export function billingStage(order: SalesOrder) {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';
  const paymentStatus = normalizedPaymentStatus(order);

  if (fulfillmentStatus === 'Cancelled') return 'Cancelled';
  if (fulfillmentStatus === 'Billed Closed') return 'Closed';
  if (paymentStatus === 'Paid') return 'Paid';
  if (fulfillmentStatus === 'Shipped' && paymentStatus === 'Unpaid') return 'Ready for Invoice Follow-up';

  return 'Pending Invoice';
}

export function documentStage(order: SalesOrder) {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';
  const paymentStatus = normalizedPaymentStatus(order);

  if (fulfillmentStatus === 'Cancelled') return 'Cancelled';
  if (fulfillmentStatus === 'Billed Closed') return 'Closed';
  if (fulfillmentStatus === 'Shipped' && paymentStatus === 'Unpaid') return 'Shipped / Awaiting Billing';
  if (fulfillmentStatus === 'Shipped' && paymentStatus === 'Paid') return 'Shipped / Paid';

  return 'Open / Working';
}

export function nextActionLabel(order: SalesOrder) {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';
  const paymentStatus = normalizedPaymentStatus(order);

  if (fulfillmentStatus === 'Cancelled') {
    return 'Review cancellation notes and decide whether the document should remain closed.';
  }

  if (paymentStatus === 'Unpaid' && fulfillmentStatus === 'Shipped') {
    return 'Order is shipped but still unpaid. Invoice follow-up should be the next business step.';
  }

  if (fulfillmentStatus === 'Open') {
    return 'Confirm quantities, ship method, and line details before moving toward shipment.';
  }

  if (fulfillmentStatus === 'Billed Closed') {
    return 'Document appears completed. Review related shipment and invoice history before reopening.';
  }

  return 'Review fulfillment and billing progress before moving to the next downstream document.';
}

export function relatedRecordSummary(order: SalesOrder) {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';
  const paymentStatus = normalizedPaymentStatus(order);

  return {
    shipmentRecord: fulfillmentStatus === 'Shipped' || fulfillmentStatus === 'Billed Closed' ? 'Expected next formal module' : 'Not created yet',
    invoiceRecord: paymentStatus === 'Paid' || fulfillmentStatus === 'Billed Closed' ? 'Expected next formal module' : 'Pending future invoice module',
    shipmentReadiness:
      fulfillmentStatus === 'Cancelled'
        ? 'Blocked by cancellation'
        : fulfillmentStatus === 'Open'
          ? 'Source document is ready for shipment planning after line review'
          : 'Shipment stage should already exist in the future formal flow',
    invoiceReadiness:
      fulfillmentStatus === 'Cancelled'
        ? 'No invoice should proceed unless manually reviewed'
        : fulfillmentStatus === 'Shipped' && paymentStatus === 'Unpaid'
          ? 'Ready for invoice follow-up'
          : paymentStatus === 'Paid'
            ? 'Payment already indicates downstream billing completion'
            : 'Invoice flow should follow shipment completion',
  };
}

export function processModelNotes(order: SalesOrder) {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';
  const paymentStatus = normalizedPaymentStatus(order);

  return {
    fulfillmentMeaning:
      fulfillmentStatus === 'Open'
        ? 'Order is still being worked and inventory demand remains operationally active.'
        : fulfillmentStatus === 'Shipped'
          ? 'Operational fulfillment is treated as complete in the current v1 model.'
          : fulfillmentStatus === 'Billed Closed'
            ? 'Order is treated as operationally and commercially complete.'
            : 'Order is no longer active and should not continue through downstream flow.',
    billingMeaning:
      paymentStatus === 'Paid'
        ? 'Commercial follow-up appears complete from a payment standpoint.'
        : paymentStatus === 'No Charge'
          ? 'This order should not create normal receivable pressure.'
          : 'Commercial follow-up is still open and should eventually flow into invoice handling.',
  };
}

export function canCreateShipment(order: SalesOrder) {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';

  return fulfillmentStatus === 'Open';
}

export function plannedShipmentSeed(order: SalesOrder) {
  return {
    sourceOrder: order.invoice,
    customer: order.customer,
    shipDate: order.shipDate || order.date || 'Not set',
    shipMethod: order.shipMethod || 'Not set',
    totalQty: order.totalQty,
    lineCount: order.items.length,
  };
}

export function shipmentStatus(order: SalesOrder): ShipmentStatus {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';

  if (fulfillmentStatus === 'Cancelled') return 'Cancelled';
  if (fulfillmentStatus === 'Billed Closed') return 'Closed';
  if (fulfillmentStatus === 'Shipped') return 'Shipped';
  return 'Ready to Ship';
}

export function shipmentNumberFromOrder(order: SalesOrder) {
  return `SHP-${order.invoice}`;
}

export function shipmentReadinessLabel(order: SalesOrder) {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';
  const hasShipDate = Boolean(order.shipDate);
  const hasShipMethod = Boolean(order.shipMethod);
  const hasCustomer = Boolean(order.customer);

  if (fulfillmentStatus === 'Cancelled') return 'Blocked';
  if (fulfillmentStatus === 'Billed Closed') return 'Closed';
  if (fulfillmentStatus === 'Shipped') return 'Completed';
  if (hasShipDate && hasShipMethod && hasCustomer) return 'Ready for Release';
  return 'Needs Review';
}

export function shipmentBlockers(order: SalesOrder) {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';
  const blockers: string[] = [];

  if (fulfillmentStatus === 'Cancelled') blockers.push('Sales order is cancelled and should not proceed to warehouse release.');
  if (!order.customer) blockers.push('Customer account is missing on the source sales order.');
  if (!order.shipDate) blockers.push('Ship date is not set.');
  if (!order.shipMethod) blockers.push('Ship method is not defined.');
  if (order.items.length === 0) blockers.push('No line items exist on this source order.');
  if ((order.totalQty ?? 0) <= 0) blockers.push('Total shipment quantity is zero or invalid.');

  return blockers;
}

export function shipmentNextAction(order: SalesOrder) {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';
  const blockers = shipmentBlockers(order);

  if (fulfillmentStatus === 'Cancelled') {
    return 'Keep the document blocked unless management explicitly reopens the source order.';
  }

  if (fulfillmentStatus === 'Billed Closed') {
    return 'Review historical shipment evidence only. No new warehouse action should be created.';
  }

  if (fulfillmentStatus === 'Shipped') {
    return 'Confirm carrier, tracking, and invoice readiness instead of creating a new shipment draft.';
  }

  if (blockers.length > 0) {
    return 'Resolve document control blockers before releasing the order to fulfillment.';
  }

  return 'Release the order to shipment drafting and confirm warehouse picking quantities.';
}

export function shipmentDocumentNote(order: SalesOrder) {
  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';
  const paymentStatus = normalizedPaymentStatus(order);

  if (fulfillmentStatus === 'Cancelled') {
    return 'This shipment candidate remains visible for audit traceability, but it should stay blocked from execution.';
  }

  if (fulfillmentStatus === 'Billed Closed') {
    return 'The source order is already treated as commercially and operationally complete in the current model.';
  }

  if (fulfillmentStatus === 'Shipped' && paymentStatus === 'Unpaid') {
    return 'Operational shipment appears complete. The remaining downstream focus should move toward invoice follow-up.';
  }

  if (fulfillmentStatus === 'Shipped') {
    return 'Operational shipment appears complete and should mainly be used for reference review.';
  }

  return 'This is a pre-persistence shipment workspace record derived from the active sales order.';
}

export function deriveShipmentRecord(order: SalesOrder, customerProfile?: CustomerAccountProfile | null): ShipmentRecord {
  const blockers = shipmentBlockers(order);

  return {
    id: `shipment-${order.invoice}`,
    shipmentNumber: shipmentNumberFromOrder(order),
    sourceSalesOrder: order.invoice,
    customer: order.customer,
    shipDate: order.shipDate || order.date,
    shipMethod: order.shipMethod || 'Not set',
    status: shipmentStatus(order),
    totalQty: order.totalQty,
    lineCount: order.items.length,
    items: order.items.map((item) => ({
      sku: item.sku,
      description: item.description,
      qty: item.qty,
      category: item.category,
    })),
    orderStatus: order.fulfillmentStatus ?? 'Open',
    paymentStatus: normalizedPaymentStatus(order),
    paymentInfo: order.payment || 'Not set',
    poNumber: order.po || 'Not set',
    salesRep: customerProfile?.salesRep || order.salesRep || 'Not set',
    shippingAddress: customerProfile?.shippingAddress || customerProfile?.billingAddress || 'Not set',
    contactPerson: customerProfile?.contactPerson || 'Not set',
    phone: customerProfile?.phone || 'Not set',
    paymentTerm: customerProfile?.paymentTerm || 'Not set',
    readinessLabel: shipmentReadinessLabel(order),
    blockers,
    nextAction: shipmentNextAction(order),
    documentNote: shipmentDocumentNote(order),
  };
}
