'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { SalesOrder, SalesOrderLineItem } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import {
  canCreateShipment,
  nextActionLabel,
  normalizedPaymentStatus,
  plannedShipmentSeed,
  processModelNotes,
  relatedRecordSummary,
} from '@/lib/sales-order-workflow';
import { Button } from './Button';
import { DataTable } from './DataTable';
import { StatusText } from './StatusText';

type SalesOrderDetailProps = {
  order?: SalesOrder;
  onAddLine?: (order: SalesOrder) => void;
  onEditLine: (line: SalesOrderLineItem) => void;
  onSaveDetails?: (order: SalesOrder, draft: SalesOrderDetailsDraft) => Promise<void>;
  onUpdateStatus?: (order: SalesOrder) => void;
};

export type SalesOrderDetailsDraft = {
  invoice: string;
  date: string;
  customer: string;
  po: string;
  payment: string;
  shipMethod: string;
};

function detailsDraftFromOrder(order: SalesOrder): SalesOrderDetailsDraft {
  return {
    invoice: order.invoice,
    date: order.date,
    customer: order.customer,
    po: order.po,
    payment: order.payment,
    shipMethod: order.shipMethod,
  };
}

export function SalesOrderDetail({ order, onAddLine, onEditLine, onSaveDetails, onUpdateStatus }: SalesOrderDetailProps) {
  const [detailsDraft, setDetailsDraft] = useState<SalesOrderDetailsDraft | null>(null);
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState('');

  useEffect(() => {
    setDetailsDraft(order ? detailsDraftFromOrder(order) : null);
    setDetailsError('');
  }, [order]);

  const hasDetailsChanges = useMemo(() => {
    if (!order || !detailsDraft) return false;

    const current = detailsDraftFromOrder(order);

    return Object.entries(current).some(([key, value]) => detailsDraft[key as keyof SalesOrderDetailsDraft] !== value);
  }, [detailsDraft, order]);

  if (!order) {
    return (
      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-title text-[15px] font-semibold">Selected Sales Order</h2>
        <p className="mt-1 text-xs text-secondaryText">No order selected.</p>
      </section>
    );
  }

  const fulfillmentStatus = order.fulfillmentStatus ?? 'Open';
  const paymentStatus = normalizedPaymentStatus(order);
  const totalLines = order.items.length;
  const nextAction = nextActionLabel(order);
  const relatedRecords = relatedRecordSummary(order);
  const processNotes = processModelNotes(order);
  const shipmentPlan = plannedShipmentSeed(order);
  const shipmentActionEnabled = canCreateShipment(order);

  async function saveDetails() {
    if (!order || !detailsDraft || !onSaveDetails) return;

    setIsSavingDetails(true);
    setDetailsError('');

    try {
      await onSaveDetails(order, detailsDraft);
    } catch (error) {
      setDetailsError(error instanceof Error ? error.message : 'Could not save sales order details');
    } finally {
      setIsSavingDetails(false);
    }
  }

  return (
    <section className="rounded-xl border border-border bg-card p-3">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-title text-[15px] font-semibold text-primaryText">Selected Sales Order</h2>
          <p className="mt-0.5 text-xs text-helperText">Primary sales document for customer commitment, line review, and next-step operational handoff.</p>
        </div>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-title text-[20px] font-semibold text-primaryText">{order.invoice}</div>
            <div className="mt-1 text-xs text-secondaryText">
              {order.customer} · Order Date {order.date || 'Not set'} · Ship Date {order.shipDate || 'Not set'}
            </div>
          </div>
          {onUpdateStatus ? (
            <Button variant="primary" size="small" onClick={() => onUpdateStatus(order)}>
              Update Status
            </Button>
          ) : null}
        </div>

        <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-4">
          <HeaderMetric label="Fulfillment" value={<StatusText kind="fulfillment" value={fulfillmentStatus} />} />
          <HeaderMetric label="Payment" value={<StatusText kind="payment" value={paymentStatus} />} />
          <HeaderMetric label="Line Items" value={String(totalLines)} />
          <HeaderMetric label="Subtotal" value={formatCurrency(order.subtotal)} />
        </div>

        <div className="rounded-lg border border-accentText/15 bg-accentBg px-3 py-2 text-xs text-accentText">
          <strong>Next recommended action:</strong> {nextAction}
        </div>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page px-3 py-2 text-xs text-secondaryText">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div className="font-medium text-primaryText">Order Status</div>
          {onUpdateStatus ? (
            <span className="text-helperText">Use status update when the business stage changes.</span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <span>Fulfillment: <StatusText kind="fulfillment" value={fulfillmentStatus} /></span>
          <span>Payment: <StatusText kind="payment" value={paymentStatus} /></span>
          {fulfillmentStatus === 'Cancelled' ? <span>Cancel Reason: {order.cancelReason || 'Not set'}</span> : null}
          {order.statusNotes ? <span>Notes: {order.statusNotes}</span> : null}
        </div>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Process Model</div>
        <div className="grid gap-2 text-xs text-secondaryText">
          <div className="rounded-md border border-border bg-white px-3 py-2">
            <strong className="text-primaryText">Fulfillment meaning:</strong> {processNotes.fulfillmentMeaning}
          </div>
          <div className="rounded-md border border-border bg-white px-3 py-2">
            <strong className="text-primaryText">Billing meaning:</strong> {processNotes.billingMeaning}
          </div>
        </div>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Document Control</div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <ReadOnlyField label="Customer" value={order.customer || 'Not set'} />
          <ReadOnlyField label="PO Number" value={order.po || 'Not set'} />
          <ReadOnlyField label="Ship Method" value={order.shipMethod || 'Not set'} />
          <ReadOnlyField label="Payment Info" value={order.payment || 'Not set'} />
        </div>
      </div>

      {detailsError ? (
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {detailsError}
        </div>
      ) : null}
      {isSavingDetails ? (
        <div className="mb-3 rounded-xl border border-border bg-page p-3 text-xs text-secondaryText">
          Saving sales order details...
        </div>
      ) : null}

      <div className="mb-3 grid grid-cols-1 gap-2 md:grid-cols-2">
        <EditableField
          label="Sales Order #"
          value={detailsDraft?.invoice ?? ''}
          onChange={(value) => setDetailsDraft((draft) => (draft ? { ...draft, invoice: value } : draft))}
        />
        <EditableField
          label="Order Date"
          type="date"
          value={detailsDraft?.date ?? ''}
          onChange={(value) => setDetailsDraft((draft) => (draft ? { ...draft, date: value } : draft))}
        />
        <EditableField
          label="Customer"
          value={detailsDraft?.customer ?? ''}
          onChange={(value) => setDetailsDraft((draft) => (draft ? { ...draft, customer: value } : draft))}
        />
        <EditableField
          label="PO #"
          value={detailsDraft?.po ?? ''}
          onChange={(value) => setDetailsDraft((draft) => (draft ? { ...draft, po: value } : draft))}
        />
        <EditableField
          label="Payment Info"
          value={detailsDraft?.payment ?? ''}
          onChange={(value) => setDetailsDraft((draft) => (draft ? { ...draft, payment: value } : draft))}
        />
        <EditableField
          label="Ship Method"
          value={detailsDraft?.shipMethod ?? ''}
          onChange={(value) => setDetailsDraft((draft) => (draft ? { ...draft, shipMethod: value } : draft))}
        />
      </div>
      {onSaveDetails ? (
        <div className="mb-3 flex flex-wrap justify-end gap-2">
          <Button
            variant="primary"
            size="small"
            disabled={!hasDetailsChanges || isSavingDetails}
            onClick={saveDetails}
          >
            Save Details
          </Button>
          <Button
            size="small"
            disabled={!hasDetailsChanges || isSavingDetails}
            onClick={() => {
              setDetailsDraft(detailsDraftFromOrder(order));
              setDetailsError('');
            }}
          >
            Cancel
          </Button>
        </div>
      ) : null}

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Related Records</div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <ReadOnlyField label="Future Shipment Record" value={relatedRecords.shipmentRecord} />
          <ReadOnlyField label="Future Invoice Record" value={relatedRecords.invoiceRecord} />
          <ReadOnlyField label="Shipment Readiness" value={relatedRecords.shipmentReadiness} />
          <ReadOnlyField label="Invoice Readiness" value={relatedRecords.invoiceReadiness} />
        </div>
        <p className="mt-2 text-xs text-secondaryText">
          Shipment and invoice modules are not implemented yet, but this order detail is now structured to act as the upstream source document.
        </p>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Downstream Actions</div>
        <div className="flex flex-wrap gap-2">
          <Button size="small" disabled={!shipmentActionEnabled}>
            Create Shipment
          </Button>
          <Button size="small" disabled>
            Create Invoice
          </Button>
          <Button size="small" disabled={paymentStatus !== 'Unpaid'}>
            Record Payment
          </Button>
        </div>
        <p className="mt-2 text-xs text-secondaryText">
          These actions are intentionally shown now to establish the formal ERP document flow: Sales Order first, then Shipment, then Invoice, then payment tracking.
        </p>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Shipment Planning Seed</div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <ReadOnlyField label="Source Sales Order" value={shipmentPlan.sourceOrder} />
          <ReadOnlyField label="Customer" value={shipmentPlan.customer} />
          <ReadOnlyField label="Planned Ship Date" value={shipmentPlan.shipDate} />
          <ReadOnlyField label="Ship Method" value={shipmentPlan.shipMethod} />
          <ReadOnlyField label="Total Qty (CTN)" value={String(shipmentPlan.totalQty)} />
          <ReadOnlyField label="Line Count" value={String(shipmentPlan.lineCount)} />
        </div>
        <p className="mt-2 text-xs text-secondaryText">
          This block defines the minimum source data a future Shipment document should inherit from the selected Sales Order.
        </p>
      </div>

      <DataTable
        rows={order.items}
        rowKey={(line, index) => `${line.sku}-${index}`}
        columns={[
          { key: 'sku', header: 'SKU', render: (line) => line.sku },
          { key: 'description', header: 'Description', render: (line) => line.description },
          { key: 'width', header: 'W', align: 'center', render: (line) => line.width },
          { key: 'length', header: 'L', align: 'center', render: (line) => line.length },
          { key: 'category', header: 'Category', render: (line) => line.category },
          { key: 'qty', header: 'Qty', align: 'center', render: (line) => line.qty },
          { key: 'unit', header: 'Unit', align: 'right', render: (line) => formatCurrency(line.unitPrice) },
          { key: 'total', header: 'Total', align: 'right', render: (line) => formatCurrency(line.total || line.qty * line.unitPrice) },
          {
            key: 'action',
            header: 'Action',
            align: 'center',
            render: (line) => (
              <Button size="small" onClick={() => onEditLine(line)}>
                Edit
              </Button>
            ),
          },
        ]}
      />

      {onAddLine ? (
        <div className="mt-3 flex justify-end">
          <Button size="small" onClick={() => onAddLine(order)}>
            Add Item
          </Button>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-page px-3 py-2">
        <div className="text-xs text-secondaryText">Total Qty (CTN): <span className="text-primaryText">{order.totalQty}</span></div>
        <div className="text-xs text-secondaryText">Subtotal: <span className="text-primaryText">{formatCurrency(order.subtotal)}</span></div>
      </div>
    </section>
  );
}

function HeaderMetric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2">
      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-helperText">{label}</div>
      <div className="mt-1 text-sm font-semibold text-primaryText">{value}</div>
    </div>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-primaryText">{label}</span>
      <input
        value={value}
        readOnly
        className="h-8 w-full rounded-md border border-border bg-white px-2 text-[13px] text-primaryText"
      />
    </label>
  );
}

function EditableField({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-primaryText">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-full rounded-md border border-border bg-white px-2 text-[13px] text-primaryText"
      />
    </label>
  );
}
