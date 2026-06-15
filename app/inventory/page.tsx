'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/Button';
import { Drawer } from '@/components/Drawer';
import { FormField } from '@/components/FormField';
import { MetricCard } from '@/components/MetricCard';
import { PageHeader } from '@/components/PageHeader';
import { SearchBar } from '@/components/SearchBar';
import type { InventoryItem } from '@/lib/types';

type InventorySortKey =
  | 'sku-asc'
  | 'sku-desc'
  | 'description-asc'
  | 'description-desc'
  | 'qty-desc'
  | 'qty-asc'
  | 'reserved-desc'
  | 'available-asc'
  | 'category-asc';

type ProductRecord = {
  id: string;
  skuCode: string;
  productName: string;
  category: string | null;
  qtyCtn: number;
  reservedQty: number;
  availableQty: number;
  palletLocation: string | null;
  sellingPrice: string | number | null;
};

type ProductsResponse =
  | {
      ok: true;
      data: ProductRecord[];
    }
  | {
      ok: false;
      error: string;
    };

type ProductMutationResponse =
  | {
      ok: true;
      data: ProductRecord;
    }
  | {
      ok: false;
      error: string;
    };

type InventoryProductItem = InventoryItem & {
  id: string;
  reservedQty: number;
  availableQty: number;
};

type EditingActivity = {
  id: string;
  sku: string;
  actor: string;
  action: 'Added' | 'Edited';
  summary: string;
  timestamp: string;
};

const categoryOptions = ['Standard', 'Short Size', 'Sample'] as const;

function productToInventoryItem(product: ProductRecord): InventoryProductItem {
  return {
    id: product.id,
    sku: product.skuCode,
    name: product.productName,
    category: product.category ?? '',
    qty: product.qtyCtn,
    reservedQty: product.reservedQty ?? 0,
    availableQty: product.availableQty ?? product.qtyCtn,
    palletLocation: product.palletLocation ?? '',
  };
}

function sortInventory<T extends InventoryProductItem>(items: T[], sortKey: InventorySortKey) {
  const sorted = [...items];

  sorted.sort((a, b) => {
    switch (sortKey) {
      case 'sku-asc':
        return a.sku.localeCompare(b.sku);
      case 'sku-desc':
        return b.sku.localeCompare(a.sku);
      case 'description-asc':
        return a.name.localeCompare(b.name);
      case 'description-desc':
        return b.name.localeCompare(a.name);
      case 'qty-desc':
        return Number(b.qty || 0) - Number(a.qty || 0);
      case 'qty-asc':
        return Number(a.qty || 0) - Number(b.qty || 0);
      case 'reserved-desc':
        return Number(b.reservedQty || 0) - Number(a.reservedQty || 0);
      case 'available-asc':
        return Number(a.availableQty || 0) - Number(b.availableQty || 0);
      case 'category-asc':
        return a.category.localeCompare(b.category);
      default:
        return 0;
    }
  });

  return sorted;
}

function readCurrentRole() {
  if (typeof document === 'undefined') return 'Unknown user';

  const roleCookie = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('gt_role='))
    ?.split('=')[1];

  return roleCookie ? decodeURIComponent(roleCookie) : 'Unknown user';
}

function describeProductChanges(previousItem: InventoryProductItem | null, nextItem: InventoryProductItem) {
  if (!previousItem) {
    return `Created SKU ${nextItem.sku}`;
  }

  const changes = [
    ['SKU Code', previousItem.sku, nextItem.sku],
    ['Product Description', previousItem.name, nextItem.name],
    ['Category', previousItem.category || 'Not set', nextItem.category || 'Not set'],
    ['On Hand (CTN)', String(previousItem.qty), String(nextItem.qty)],
    ['Pallet Location', previousItem.palletLocation || 'Not set', nextItem.palletLocation || 'Not set'],
  ]
    .filter(([, before, after]) => before !== after)
    .map(([label, before, after]) => `${label}: ${before} -> ${after}`);

  return changes.length > 0 ? changes.join('; ') : 'Saved with no visible field changes';
}

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryProductItem[]>([]);
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<InventorySortKey>('sku-asc');
  const [selectedSku, setSelectedSku] = useState<string>('');
  const [editingItem, setEditingItem] = useState<InventoryProductItem | null>(null);
  const [draft, setDraft] = useState<InventoryProductItem | null>(null);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [currentRole, setCurrentRole] = useState('Unknown user');
  const [editingActivities, setEditingActivities] = useState<EditingActivity[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const loadProducts = useCallback(async (preferredSku?: string, { showLoading = true }: { showLoading?: boolean } = {}) => {
    if (showLoading) {
      setIsLoadingProducts(true);
    }
    setProductsError('');

    try {
      const response = await fetch('/api/products', {
        cache: 'no-store',
      });
      const result = (await response.json()) as ProductsResponse;

      if (!response.ok || !result.ok) {
        throw new Error(result.ok ? 'Failed to load products' : result.error);
      }

      const nextItems = result.data.map((product) => productToInventoryItem(product));

      setItems(nextItems);
      setLastSyncedAt(new Date());
      setSelectedSku((current) => {
        const nextSelection = preferredSku ?? current;
        if (nextSelection && nextItems.some((item) => item.sku === nextSelection)) {
          return nextSelection;
        }

        return nextItems[0]?.sku ?? '';
      });
    } finally {
      if (showLoading) {
        setIsLoadingProducts(false);
      }
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialProducts() {
      try {
        await loadProducts();
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setProductsError(error instanceof Error ? error.message : 'Failed to load products');
      }
    }

    loadInitialProducts();

    return () => {
      isMounted = false;
    };
  }, [loadProducts]);

  useEffect(() => {
    setCurrentRole(readCurrentRole());
  }, []);

  useEffect(() => {
    async function refreshProducts() {
      if (document.visibilityState !== 'visible' || draft) return;
      await loadProducts(selectedSku, { showLoading: false });
    }

    function queueRefreshProducts() {
      refreshProducts().catch((error) => {
        setProductsError(error instanceof Error ? error.message : 'Failed to refresh products');
      });
    }

    const interval = window.setInterval(queueRefreshProducts, 15000);

    window.addEventListener('focus', queueRefreshProducts);
    document.addEventListener('visibilitychange', queueRefreshProducts);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', queueRefreshProducts);
      document.removeEventListener('visibilitychange', queueRefreshProducts);
    };
  }, [draft, loadProducts, selectedSku]);

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const matchedItems = normalizedQuery
      ? items.filter((item) =>
          [item.sku, item.name, item.category, item.palletLocation ?? '']
            .join(' ')
            .toLowerCase()
            .includes(normalizedQuery),
        )
      : items;

    return sortInventory(matchedItems, sortKey);
  }, [items, query, sortKey]);

  const selectedItem = filteredItems.find((item) => item.sku === selectedSku) ?? filteredItems[0];
  const totalQty = filteredItems.reduce((sum, item) => sum + Number(item.qty || 0), 0);
  const totalReservedQty = filteredItems.reduce((sum, item) => sum + Number(item.reservedQty || 0), 0);
  const totalAvailableQty = filteredItems.reduce((sum, item) => sum + Number(item.availableQty || 0), 0);
  const standardCount = filteredItems.filter((item) => item.category === 'Standard').length;
  const palletLocationCount = filteredItems.filter((item) => item.palletLocation?.trim()).length;
  const negativeAvailableItems = filteredItems.filter((item) => item.availableQty < 0);
  const noLocationItems = filteredItems.filter((item) => !item.palletLocation?.trim());
  const highReservedItems = filteredItems.filter((item) => item.reservedQty > 0);

  function selectItem(item: InventoryProductItem) {
    setSelectedSku(item.sku);
  }

  function handleSearch(value: string) {
    setQuery(value);
    const normalizedQuery = value.trim().toLowerCase();
    const firstMatch = sortInventory(items, sortKey).find((item) =>
      [item.sku, item.name, item.category, item.palletLocation ?? '']
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery),
    );

    if (firstMatch) {
      setSelectedSku(firstMatch.sku);
    }
  }

  function handleSortChange(value: InventorySortKey) {
    setSortKey(value);
    const sorted = sortInventory(filteredItems, value);

    if (sorted.length > 0) {
      setSelectedSku(sorted[0].sku);
    }
  }

  function openEditDrawer(item: InventoryProductItem) {
    setEditingItem(item);
    setDraft({ ...item, palletLocation: item.palletLocation ?? '' });
    setSaveError('');
  }

  function openAddDrawer() {
    const blankItem: InventoryProductItem = {
      id: '',
      sku: '',
      name: '',
      category: 'Standard',
      qty: 0,
      palletLocation: '',
      reservedQty: 0,
      availableQty: 0,
    };
    setEditingItem(null);
    setDraft(blankItem);
    setSaveError('');
  }

  async function saveDraft() {
    if (!draft) return;

    setIsSavingDraft(true);
    setSaveError('');

    try {
      const payload = {
        skuCode: draft.sku,
        productName: draft.name,
        category: draft.category,
        qtyCtn: draft.qty,
        palletLocation: draft.palletLocation ?? '',
      };
      const response = await fetch(editingItem ? `/api/products/${editingItem.id}` : '/api/products', {
        method: editingItem ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as ProductMutationResponse;

      if (!response.ok || !result.ok) {
        throw new Error(result.ok ? 'Could not save product' : result.error);
      }

      const savedItem = productToInventoryItem(result.data);
      const activitySummary = describeProductChanges(editingItem, savedItem);
      const activity: EditingActivity = {
        id: `${result.data.id}-${Date.now()}`,
        sku: savedItem.sku,
        actor: currentRole,
        action: editingItem ? 'Edited' : 'Added',
        summary: activitySummary,
        timestamp: new Date().toISOString(),
      };

      setEditingActivities((current) => [
        activity,
        ...current,
      ].slice(0, 12));

      await loadProducts(result.data.skuCode);
      setDraft(null);
      setEditingItem(null);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save product');
    } finally {
      setIsSavingDraft(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Master Data"
        title="Inventory Control"
        instruction="Manage SKU master records, monitor reserved stock from active sales orders, and review item-level availability before order fulfillment."
        meta={['Live PostgreSQL', 'Reserved qty from active orders', 'Manual item maintenance']}
      />

      <div className="mb-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="SKU Records" value={filteredItems.length} note="Visible after current search and filters" />
        <MetricCard label="On Hand (CTN)" value={totalQty.toLocaleString()} note="Current physical quantity on product master" />
        <MetricCard label="Reserved (CTN)" value={totalReservedQty.toLocaleString()} note="Demand from open and shipped sales orders" />
        <MetricCard label="Available (CTN)" value={totalAvailableQty.toLocaleString()} note="On hand less reserved quantity" />
      </div>

      {isLoadingProducts ? (
        <div className="mb-3 rounded-xl border border-border bg-card p-3 text-sm text-secondaryText">
          Loading products from database...
        </div>
      ) : null}

      {productsError ? (
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {productsError}
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-secondaryText shadow-soft">
        <span>
          Inventory master data loads from PostgreSQL. Reserved and available quantities are recalculated automatically every 15 seconds.
          {lastSyncedAt ? ` Last synced ${lastSyncedAt.toLocaleTimeString()}.` : ''}
        </span>
        <Button size="small" onClick={() => loadProducts(selectedSku, { showLoading: false })}>
          Sync Now
        </Button>
      </div>

      <div className="mb-4 rounded-2xl border border-border bg-card px-4 py-3 shadow-soft">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-helperText">Operational Summary</div>
        <div className="flex flex-wrap gap-4 text-[13px] text-primaryText">
          <span><strong>{standardCount}</strong> Standard Items</span>
          <span><strong>{palletLocationCount}</strong> Pallet Locations Set</span>
          <span><strong>{Math.max(0, filteredItems.filter((item) => item.availableQty <= 0).length)}</strong> Zero or Negative Available</span>
        </div>
      </div>

      <div className="mb-4 rounded-2xl border border-warningText/20 bg-warningBg px-4 py-3 text-sm text-warningText shadow-soft">
        <div className="mb-1 font-medium">Operational priorities</div>
        <div className="flex flex-wrap gap-4">
          <span><strong>{negativeAvailableItems.length}</strong> negative available SKUs need immediate review</span>
          <span><strong>{highReservedItems.length}</strong> reserved SKUs should be checked against open order demand</span>
          <span><strong>{noLocationItems.length}</strong> visible SKUs have no pallet location assigned</span>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft">
        <SearchBar value={query} onChange={handleSearch} placeholder="Search SKU / Product Description / Category / Pallet Location" />
        <Button variant="primary" onClick={openAddDrawer}>Add SKU</Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[460px_1fr]">
        <section className="rounded-2xl border border-border bg-card p-3 shadow-soft">

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-title text-base font-semibold text-primaryText">SKU List</div>
              <div className="text-xs text-helperText">Working queue for product master review</div>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-secondaryText" htmlFor="inventory-sort-left">Sort</label>
              <select
                id="inventory-sort-left"
                value={sortKey}
                onChange={(event) => handleSortChange(event.target.value as InventorySortKey)}
                className="h-9 rounded-xl border border-border bg-white px-3 text-[13px] text-primaryText"
              >
                <option value="sku-asc">SKU: A-Z</option>
                <option value="sku-desc">SKU: Z-A</option>
                <option value="description-asc">Description: A-Z</option>
                <option value="description-desc">Description: Z-A</option>
                <option value="qty-desc">Qty: High</option>
                <option value="qty-asc">Qty: Low</option>
                <option value="reserved-desc">Reserved: High</option>
                <option value="available-asc">Available: Low</option>
                <option value="category-asc">Category: A-Z</option>
              </select>
            </div>
          </div>

          <div className="mb-3 rounded-xl border border-accentText/15 bg-accentBg px-3 py-2 text-xs text-accentText">
            Selected SKU: <strong>{selectedItem?.sku ?? 'None'}</strong>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <table className="w-full border-collapse text-[13px]">
              <thead className="bg-header">
                <tr>
                  <th className="h-9 w-[34%] border-b border-border px-2 text-left font-semibold text-primaryText">SKU</th>
                  <th className="h-9 w-[24%] border-b border-border px-2 text-left font-semibold text-primaryText">Category</th>
                  <th className="h-9 w-[14%] border-b border-border px-2 text-center font-semibold text-primaryText">On Hand</th>
                  <th className="h-9 w-[14%] border-b border-border px-2 text-center font-semibold text-primaryText">Reserved</th>
                  <th className="h-9 w-[14%] border-b border-border px-2 text-center font-semibold text-primaryText">Available</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const isSelected = item.sku === selectedItem?.sku;

                  return (
                    <tr
                      key={item.sku}
                      onClick={() => selectItem(item)}
                      className={`cursor-pointer hover:bg-slate-50 ${isSelected ? 'bg-accentBg/70 font-semibold' : ''}`}
                    >
                      <td className="border-b border-border px-2 py-2 text-primaryText">{item.sku}</td>
                      <td className="border-b border-border px-2 py-2 text-primaryText">{item.category}</td>
                      <td className="border-b border-border px-2 py-2 text-center text-primaryText">{item.qty}</td>
                      <td className="border-b border-border px-2 py-2 text-center text-primaryText">{item.reservedQty}</td>
                      <td className={`border-b border-border px-2 py-2 text-center ${item.availableQty < 0 ? 'text-red-700' : 'text-primaryText'}`}>
                        {item.availableQty}
                      </td>
                    </tr>
                  );
                })}
                {!isLoadingProducts && !productsError && filteredItems.length === 0 ? (
                  <tr>
                    <td className="border-b border-border px-2 py-4 text-center text-secondaryText" colSpan={5}>
                      No product records found.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-primaryButton/20 bg-white p-3 shadow-soft">
          <div className="mb-3 rounded-xl bg-successBg p-3 text-sm text-successText">
            <strong>Item Review Panel:</strong> Review selected SKU master data and recent edit activity. Current selection: <strong>{selectedItem?.sku ?? 'None'}</strong>
          </div>
          <InventoryDetailPanel
            item={selectedItem}
            onEditItem={openEditDrawer}
            activities={editingActivities.filter((activity) => activity.sku === selectedItem?.sku)}
            hasNegativeAvailability={(selectedItem?.availableQty ?? 0) < 0}
            isMissingLocation={!selectedItem?.palletLocation?.trim()}
          />
        </section>
      </div>

      <Drawer
        title={editingItem ? 'Edit SKU' : 'Add SKU'}
        helper="SKU Code must be unique. Pallet Location is manually editable in v1."
        open={Boolean(draft)}
        onClose={() => {
          if (isSavingDraft) return;
          setDraft(null);
          setEditingItem(null);
          setSaveError('');
        }}
        onSave={saveDraft}
      >
        {draft ? (
          <div className="grid gap-4">
            {saveError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {saveError}
              </div>
            ) : null}
            {isSavingDraft ? (
              <div className="rounded-xl border border-border bg-page p-3 text-xs text-secondaryText">
                Saving product to database...
              </div>
            ) : null}
            <FormField label="SKU Code *" value={draft.sku} onChange={(value) => setDraft({ ...draft, sku: value })} />
            <FormField label="Product Description *" value={draft.name} onChange={(value) => setDraft({ ...draft, name: value })} />
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-primaryText">Category</span>
              <select
                value={draft.category}
                onChange={(event) => setDraft({ ...draft, category: event.target.value })}
                className="h-[34px] w-full rounded-md border border-border bg-white px-3 text-sm text-primaryText"
              >
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <FormField
              label="Total Qty (CTN) *"
              type="number"
              value={draft.qty}
              onChange={(value) => setDraft({ ...draft, qty: Number(value) })}
            />
            <FormField
              label="Pallet Location"
              value={draft.palletLocation ?? ''}
              onChange={(value) => setDraft({ ...draft, palletLocation: value })}
            />
            <div className="rounded-xl bg-warningBg p-3 text-xs text-warningText">
              Product changes save to PostgreSQL. Reserved and Available are calculated from active Sales Orders.
            </div>
          </div>
        ) : null}
      </Drawer>
    </AppShell>
  );
}

function InventoryDetailPanel({
  item,
  onEditItem,
  activities,
  hasNegativeAvailability,
  isMissingLocation,
}: {
  item?: InventoryProductItem;
  onEditItem: (item: InventoryProductItem) => void;
  activities: EditingActivity[];
  hasNegativeAvailability: boolean;
  isMissingLocation: boolean;
}) {
  if (!item) {
    return (
      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-title text-[15px] font-semibold text-primaryText">SKU Detail</h2>
        <p className="mt-1 text-xs text-secondaryText">No SKU selected.</p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-border bg-card p-3">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-title text-[15px] font-semibold text-primaryText">{item.sku}</h2>
          <p className="mt-0.5 text-xs text-helperText">SKU master data, active Sales Order reservations, and pallet location.</p>
        </div>
        <Button onClick={() => onEditItem(item)}>Edit SKU</Button>
      </div>

      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 rounded-lg border border-border bg-page px-3 py-1.5 text-xs text-secondaryText">
        <span>On Hand: {item.qty}</span>
        <span>Reserved: {item.reservedQty}</span>
        <span>Available: {item.availableQty}</span>
        <span>Category: {item.category || '—'}</span>
        <span>Pallet Location: {item.palletLocation || 'Not set'}</span>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Stock Availability</div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          <ReadOnlyField label="On Hand (CTN)" value={String(item.qty)} />
          <ReadOnlyField label="Reserved (CTN)" value={String(item.reservedQty)} />
          <ReadOnlyField label="Available (CTN)" value={String(item.availableQty)} />
        </div>
        <p className="mt-2 text-xs text-secondaryText">
          Reserved is calculated from Open and Shipped Sales Orders for this SKU. Cancelled and Billed Closed orders are excluded.
        </p>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Operational Priority</div>
        <div className="grid gap-2 text-xs text-secondaryText">
          <div className={`rounded-md border px-3 py-2 ${hasNegativeAvailability ? 'border-red-200 bg-red-50 text-red-700' : 'border-border bg-white'}`}>
            <strong className="text-primaryText">Availability risk:</strong>{' '}
            {hasNegativeAvailability ? 'Available quantity is below zero. Review open orders and stock counts immediately.' : 'Available quantity is within a safe non-negative range.'}
          </div>
          <div className={`rounded-md border px-3 py-2 ${isMissingLocation ? 'border-warningText/20 bg-warningBg text-warningText' : 'border-border bg-white'}`}>
            <strong className="text-primaryText">Location completeness:</strong>{' '}
            {isMissingLocation ? 'Pallet location is missing. This SKU may be harder for warehouse picking.' : 'Pallet location is recorded for warehouse reference.'}
          </div>
        </div>
      </div>

      <div className="mb-3 rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">SKU Profile</div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <ReadOnlyField label="SKU Code" value={item.sku} />
          <ReadOnlyField label="Category" value={item.category || 'Not set'} />
          <ReadOnlyField label="Product Description" value={item.name} />
          <ReadOnlyField label="On Hand (CTN)" value={String(item.qty)} />
          <ReadOnlyField label="Pallet Location" value={item.palletLocation || 'Not set'} />
          <ReadOnlyField label="Selling Price" value="Not set" />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-page p-3">
        <div className="mb-2 font-title text-[15px] font-semibold text-primaryText">Editing Activity</div>
        {activities.length > 0 ? (
          <div className="grid gap-2">
            {activities.map((activity) => (
              <div key={activity.id} className="rounded-md border border-border bg-white px-3 py-2 text-xs text-secondaryText">
                <div className="font-semibold text-primaryText">
                  {activity.actor} {activity.action.toLowerCase()} this SKU
                </div>
                <div>{activity.summary}</div>
                <div className="mt-1 text-helperText">{new Date(activity.timestamp).toLocaleString()}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-secondaryText">No edits recorded in this browser session yet.</p>
        )}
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
