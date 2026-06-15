'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/Button';
import { Drawer } from '@/components/Drawer';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { SearchBar } from '@/components/SearchBar';
import type { CustomerAccountProfile, SalesOrder, ShipmentRecord } from '@/lib/types';
import { deriveShipmentRecord } from '@/lib/sales-order-workflow';

type ShipmentsResponse =
  | {
      ok: true;
      data: Array<{
        ui: SalesOrder;
      }>;
    }
  | {
      ok: false;
      error: string;
    };

type ShipmentQueueFilter = 'all' | 'ready' | 'shipped' | 'cancelled' | 'closed';

type CustomersResponse =
  | {
      ok: true;
      data: Array<{
        ui: {
          id?: string;
          name: string;
          contactPerson?: string;
          phone?: string;
          email?: string;
          billingAddress?: string;
          shippingAddress?: string;
          paymentTerm?: string;
          salesRep?: string;
          notes?: string;
        };
      }>;
    }
  | {
      ok: false;
      error: string;
    };

function normalizeOrder(order: SalesOrder): SalesOrder {
  return {
    ...order,
    fulfillmentStatus: order.fulfillmentStatus ?? 'Open',
    paymentStatus: order.paymentStatus ?? (order.payment?.toLowerCase().includes('paid') ? 'Paid' : 'Unpaid'),
    cancelReason: order.cancelReason ?? '',
    statusNotes: order.statusNotes ?? '',
  };
}

function shipmentFilterMatch(record: ShipmentRecord, filter: ShipmentQueueFilter) {
  if (filter === 'ready') return record.readinessLabel === 'Ready for Release';
  if (filter === 'shipped') return record.status === 'Shipped';
  if (filter === 'cancelled') return record.status === 'Cancelled';
  if (filter === 'closed') return record.status === 'Closed';
  return true;
}

function shipmentMatchesQuery(record: ShipmentRecord, query: string) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return true;

  return [
    record.shipmentNumber,
    record.sourceSalesOrder,
    record.customer,
    record.shipMethod,
    record.status,
    record.readinessLabel,
    record.items.map((item) => `${item.sku} ${item.description}`).join(' '),
  ]
    .join(' ')
    .toLowerCase()
    .includes(normalizedQuery);
}

export default function ShipmentsPage() {
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [customerProfiles, setCustomerProfiles] = useState<Record<string, CustomerAccountProfile>>({});
  const [query, setQuery] = useState('');
  const [queueFilter, setQueueFilter] = useState<ShipmentQueueFilter>('all');
  const [selectedShipmentId, setSelectedShipmentId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [shipmentDraft, setShipmentDraft] = useState<ShipmentRecord | null>(null);

  const loadOrders = useCallback(async ({ showLoading = true }: { showLoading?: boolean } = {}) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setError('');

    try {
      const [ordersResponse, customersResponse] = await Promise.all([
        fetch('/api/sales-orders', { cache: 'no-store' }),
        fetch('/api/customers', { cache: 'no-store' }),
      ]);
      const result = (await ordersResponse.json()) as ShipmentsResponse;
      const customersResult = (await customersResponse.json()) as CustomersResponse;

      if (!ordersResponse.ok || !result.ok) {
        throw new Error(result.ok ? 'Failed to load shipment workspace' : result.error);
      }

      const nextOrders = result.data.map((order) => normalizeOrder(order.ui));
      const nextCustomerProfiles =
        customersResponse.ok && customersResult.ok
          ? Object.fromEntries(
              customersResult.data.map((customer) => [
                customer.ui.name.trim().toLowerCase(),
                {
                  ...customer.ui,
                } satisfies CustomerAccountProfile,
              ]),
            )
          : {};
      const firstShipmentRecord = nextOrders[0]
        ? deriveShipmentRecord(nextOrders[0], nextCustomerProfiles[nextOrders[0].customer.trim().toLowerCase()])
        : null;

      setOrders(nextOrders);
      setCustomerProfiles(nextCustomerProfiles);
      setLastSyncedAt(new Date());
      setSelectedShipmentId((current) => current || firstShipmentRecord?.id || '');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load shipment workspace');
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const shipmentRecords = useMemo(
    () =>
      orders.map((order) => deriveShipmentRecord(order, customerProfiles[order.customer.trim().toLowerCase()])),
    [customerProfiles, orders],
  );

  const filteredShipments = useMemo(
    () =>
      shipmentRecords.filter(
        (record) => shipmentFilterMatch(record, queueFilter) && shipmentMatchesQuery(record, query),
      ),
    [shipmentRecords, queueFilter, query],
  );

  const selectedShipment = filteredShipments.find((record) => record.id === selectedShipmentId) ?? filteredShipments[0];
  const readyForReleaseCount = shipmentRecords.filter((record) => record.readinessLabel === 'Ready for Release').length;
  const shippedCount = shipmentRecords.filter((record) => record.status === 'Shipped').length;
  const cancelledCount = shipmentRecords.filter((record) => record.status === 'Cancelled').length;
  const closedCount = shipmentRecords.filter((record) => record.status === 'Closed').length;
  const needsReviewCount = shipmentRecords.filter((record) => record.readinessLabel === 'Needs Review').length;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Fulfillment"
        title="Shipment Workspace"
        instruction="Review which sales orders are ready for fulfillment, inspect shipment-level source data, and prepare the next delivery-stage module."
        meta={['Shipment queue', 'Order-derived records', 'No schema changes yet']}
      />

      <div className="mb-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Ready for Release" value={readyForReleaseCount} note="Orders with shipment control fields ready for fulfillment" />
        <MetricCard label="Needs Review" value={needsReviewCount} note="Orders missing release details before fulfillment" />
        <MetricCard label="Shipped / Closed" value={shippedCount + closedCount} note="Records already completed in the current model" />
        <MetricCard label="Cancelled" value={cancelledCount} note="Orders blocked from fulfillment flow" />
      </div>

      {isLoading ? (
        <div className="mb-3 rounded-xl border border-border bg-card p-3 text-sm text-secondaryText">
          Loading shipment workspace from sales orders...
        </div>
      ) : null}

      {error ? (
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-secondaryText shadow-soft">
        <span>
          Shipment records are currently derived from Sales Orders and are not persisted as a separate database document yet.
          {lastSyncedAt ? ` Last synced ${lastSyncedAt.toLocaleTimeString()}.` : ''}
        </span>
        <Button size="small" onClick={() => loadOrders({ showLoading: false })}>
          Sync Now
        </Button>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft">
        <SearchBar value={query} onChange={setQuery} placeholder="Search Shipment / Sales Order / Customer / SKU" />
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-secondaryText" htmlFor="shipment-queue-filter">
            Queue
            <select
              id="shipment-queue-filter"
              value={queueFilter}
              onChange={(event) => setQueueFilter(event.target.value as ShipmentQueueFilter)}
              className="h-9 rounded-xl border border-border bg-white px-3 text-[13px] text-primaryText"
            >
              <option value="all">All Shipments</option>
              <option value="ready">Ready for Release</option>
              <option value="shipped">Shipped</option>
              <option value="cancelled">Cancelled</option>
              <option value="closed">Closed</option>
            </select>
          </label>
          <Button
            variant="primary"
            onClick={() => {
              if (selectedShipment) setShipmentDraft(selectedShipment);
            }}
            disabled={!selectedShipment || selectedShipment.readinessLabel !== 'Ready for Release'}
          >
            Create Shipment Draft
          </Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[460px_1fr]">
        <section className="rounded-2xl border border-border bg-card p-3 shadow-soft">
          <div className="mb-3">
            <div className="font-title text-base font-semibold text-primaryText">Shipment Queue</div>
            <div className="text-xs text-helperText">Derived fulfillment records grouped by shipment readiness</div>
          </div>

          <div className="mb-3 rounded-xl border border-accentText/15 bg-accentBg px-3 py-2 text-xs text-accentText">
            Selected shipment: <strong>{selectedShipment?.shipmentNumber ?? 'None'}</strong>
            {selectedShipment ? ` · ${selectedShipment.readinessLabel}` : ''}
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <table className="w-full border-collapse text-[13px]">
              <thead className="bg-header">
                <tr>
                  <th className="h-9 border-b border-border px-2 text-left font-semibold text-primaryText">Shipment #</th>
                  <th className="h-9 border-b border-border px-2 text-left font-semibold text-primaryText">Customer</th>
                  <th className="h-9 border-b border-border px-2 text-left font-semibold text-primaryText">Ship Date</th>
                  <th className="h-9 border-b border-border px-2 text-left font-semibold text-primaryText">Readiness</th>
                </tr>
              </thead>
              <tbody>
                {filteredShipments.map((record) => {
                  const isSelected = record.id === selectedShipment?.id;

                  return (
                    <tr
                      key={record.id}
                      onClick={() => setSelectedShipmentId(record.id)}
                      className={`cursor-pointer hover:bg-slate-50 ${isSelected ? 'bg-accentBg/70 font-semibold' : ''}`}
                    >
                      <td className="border-b border-border px-2 py-2 text-primaryText">{record.shipmentNumber}</td>
                      <td className="border-b border-border px-2 py-2 text-primaryText">{record.customer}</td>
                      <td className="border-b border-border px-2 py-2 text-primaryText">{record.shipDate || 'Not set'}</td>
                      <td className="border-b border-border px-2 py-2 text-primaryText">{record.readinessLabel}</td>
                    </tr>
                  );
                })}
                {!isLoading && !error && filteredShipments.length === 0 ? (
                  <tr>
                    <td className="border-b border-border px-2 py-4 text-center text-secondaryText" colSpan={4}>
                      No shipment records match the current queue and search.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-primaryButton/20 bg-white p-3 shadow-soft">
          <div className="mb-3 rounded-xl bg-successBg p-3 text-sm text-successText">
            <strong>Shipment Review Panel:</strong> Review the shipment-stage source data derived from the selected sales order.
          </div>
          <ShipmentDetailPanel record={selectedShipment} />
        </section>
      </div>

      <Drawer
        title="Create Shipment Draft"
        helper="This is the first implementation step for Milestone 4. The draft is reviewed in the UI but is not yet persisted as a separate database document."
        open={Boolean(shipmentDraft)}
        onClose={() => setShipmentDraft(null)}
        onSave={() => setShipmentDraft(null)}
      >
        {shipmentDraft ? (
          <div className="grid gap-4">
            <ReadOnlyField label="Shipment #" value={shipmentDraft.shipmentNumber} />
            <ReadOnlyField label="Source Sales Order" value={shipmentDraft.sourceSalesOrder} />
            <ReadOnlyField label="Customer" value={shipmentDraft.customer} />
            <ReadOnlyField label="Planned Ship Date" value={shipmentDraft.shipDate || 'Not set'} />
            <ReadOnlyField label="Ship Method" value={shipmentDraft.shipMethod || 'Not set'} />
            <ReadOnlyField label="Ship-to Address" value={shipmentDraft.shippingAddress || 'Not set'} />
            <ReadOnlyField label="Total Qty (CTN)" value={String(shipmentDraft.totalQty)} />
            <div className="rounded-xl border border-border bg-page p-3 text-xs text-secondaryText">
              <div className="mb-2 font-medium text-primaryText">Release Checklist</div>
              <ul className="grid gap-2">
                <li>Source sales order is identified and visible in the shipment workspace.</li>
                <li>Ship date and ship method are reviewed before release.</li>
                <li>Warehouse quantity confirmation remains a later Milestone 4 step.</li>
              </ul>
            </div>
            <div className="rounded-xl bg-warningBg p-3 text-xs text-warningText">
              Shipment persistence, partial shipment logic, and line-level shipped quantities are intentionally deferred to the next implementation slice.
            </div>
          </div>
        ) : null}
      </Drawer>
    </AppShell>
  );
}

function ShipmentDetailPanel({ record }: { record?: ShipmentRecord }) {
  if (!record) {
    return (
      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-title text-[15px] font-semibold text-primaryText">Shipment Detail</h2>
        <p className="mt-1 text-xs text-secondaryText">No shipment selected.</p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-border bg-card p-3">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-title text-[15px] font-semibold text-primaryText">{record.shipmentNumber}</h2>
          <p className="mt-0.5 text-xs text-helperText">Shipment-stage source document preview for delivery planning.</p>
        </div>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page px-3 py-2 text-xs text-secondaryText">
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <span>Source Order: {record.sourceSalesOrder}</span>
          <span>Status: {record.status}</span>
          <span>Order Status: {record.orderStatus}</span>
          <span>Payment: {record.paymentStatus}</span>
          <span>Ship Date: {record.shipDate || 'Not set'}</span>
          <span>Ship Method: {record.shipMethod || 'Not set'}</span>
        </div>
      </div>

      <div className="mb-3 rounded-lg border border-accentText/15 bg-accentBg p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="font-title text-[15px] font-semibold text-primaryText">Release Readiness</div>
          <div className="rounded-full bg-white px-3 py-1 text-xs font-medium text-accentText">{record.readinessLabel}</div>
        </div>
        <p className="text-xs text-secondaryText">{record.documentNote}</p>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Shipment Header</div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <ReadOnlyField label="Shipment Number" value={record.shipmentNumber} />
          <ReadOnlyField label="Customer" value={record.customer} />
          <ReadOnlyField label="Source Sales Order" value={record.sourceSalesOrder} />
          <ReadOnlyField label="PO Number" value={record.poNumber || 'Not set'} />
          <ReadOnlyField label="Ship Date" value={record.shipDate || 'Not set'} />
          <ReadOnlyField label="Ship Method" value={record.shipMethod || 'Not set'} />
          <ReadOnlyField label="Total Qty (CTN)" value={String(record.totalQty)} />
          <ReadOnlyField label="Sales Rep" value={record.salesRep || 'Not set'} />
        </div>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Release Control</div>
        <div className="grid gap-2 text-xs text-secondaryText">
          {record.blockers.length > 0 ? (
            record.blockers.map((blocker, index) => (
              <div key={`${blocker}-${index}`} className="rounded-md border border-warningText/30 bg-white px-3 py-2">
                <strong className="text-primaryText">Blocker {index + 1}:</strong> {blocker}
              </div>
            ))
          ) : (
            <div className="rounded-md border border-successText/20 bg-white px-3 py-2">
              <strong className="text-primaryText">Release condition:</strong> document control fields are present and the shipment can move forward into draft release review.
            </div>
          )}
          <div className="rounded-md border border-border bg-white px-3 py-2">
            <strong className="text-primaryText">Next action:</strong> {record.nextAction}
          </div>
        </div>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Ship-to / Account</div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <ReadOnlyField label="Contact Person" value={record.contactPerson || 'Not set'} />
          <ReadOnlyField label="Phone" value={record.phone || 'Not set'} />
          <ReadOnlyField label="Payment Term" value={record.paymentTerm || 'Not set'} />
          <ReadOnlyField label="Payment Info" value={record.paymentInfo || 'Not set'} />
        </div>
        <div className="mt-2">
          <ReadOnlyField label="Ship-to Address" value={record.shippingAddress || 'Not set'} />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full border-collapse text-[13px]">
          <thead className="bg-header">
            <tr>
              <th className="h-9 border-b border-border px-2 text-left font-semibold text-primaryText">SKU</th>
              <th className="h-9 border-b border-border px-2 text-left font-semibold text-primaryText">Description</th>
              <th className="h-9 border-b border-border px-2 text-left font-semibold text-primaryText">Category</th>
              <th className="h-9 border-b border-border px-2 text-center font-semibold text-primaryText">Qty</th>
            </tr>
          </thead>
          <tbody>
            {record.items.map((item, index) => (
              <tr key={`${item.sku}-${index}`}>
                <td className="border-b border-border px-2 py-2 text-primaryText">{item.sku}</td>
                <td className="border-b border-border px-2 py-2 text-primaryText">{item.description}</td>
                <td className="border-b border-border px-2 py-2 text-primaryText">{item.category}</td>
                <td className="border-b border-border px-2 py-2 text-center text-primaryText">{item.qty}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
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
