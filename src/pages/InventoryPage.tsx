import { useMemo, useState } from 'react';
import {
  Search,
  LayoutGrid,
  List,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  RotateCcw,
  PackageOpen,
  ShieldAlert,
  Download,
  ShoppingCart,
} from 'lucide-react';
import type { Category, CurrencyCode, ExpiryStatus, Product, ProductStatus, StorageZone } from '../types';
import {
  CATEGORIES,
  STORAGE_ZONES,
  formatCurrency,
  formatDateShort,
  formatDaysRemaining,
  getCategoryEmoji,
  getCategoryTint,
  getZoneEmoji,
} from '../lib/expiry';
import { StatusBadge } from '../components/StatusBadge';
import { exportProductsToCsv } from '../lib/csv';

interface InventoryPageProps {
  products: Product[];
  currency: CurrencyCode;
  onAdd: () => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  onStatusChange: (product: Product, status: ProductStatus) => Promise<void>;
  onAddToRestock: (product: Product) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

type StatusTab = 'active' | 'consumed' | 'discarded' | 'all';
type ExpiryFilter = 'all' | ExpiryStatus;
type SortKey = 'expiry_asc' | 'expiry_desc' | 'name_asc' | 'value_desc';

export function InventoryPage({
  products,
  currency,
  onAdd,
  onEdit,
  onDelete,
  onStatusChange,
  onAddToRestock,
  onNotify,
}: InventoryPageProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | Category>('All');
  const [zoneFilter, setZoneFilter] = useState<'All' | StorageZone>('All');
  const [statusTab, setStatusTab] = useState<StatusTab>('active');
  const [expiryFilter, setExpiryFilter] = useState<ExpiryFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('expiry_asc');

  const counts = useMemo(() => {
    return {
      active: products.filter((p) => p.status === 'active').length,
      consumed: products.filter((p) => p.status === 'consumed').length,
      discarded: products.filter((p) => p.status === 'discarded').length,
      all: products.length,
    };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (statusTab !== 'all' && p.status !== statusTab) return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (zoneFilter !== 'All' && p.storageZone !== zoneFilter) return false;
      if (statusTab === 'active' && expiryFilter !== 'all' && p.expiryStatus !== expiryFilter) return false;
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.batchNumber && p.batchNumber.toLowerCase().includes(q)) ||
          (p.notes && p.notes.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortKey) {
        case 'expiry_desc':
          return (b.expiryDate || '').localeCompare(a.expiryDate || '');
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'value_desc':
          return b.estimatedValue - a.estimatedValue;
        case 'expiry_asc':
        default:
          return (a.expiryDate || '').localeCompare(b.expiryDate || '');
      }
    });
    return list;
  }, [products, search, categoryFilter, zoneFilter, statusTab, expiryFilter, sortKey]);

  return (
    <div className="space-y-5">
      {/* Status Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          {(
            [
              { id: 'active', label: `Active (${counts.active})` },
              { id: 'consumed', label: `Consumed (${counts.consumed})` },
              { id: 'discarded', label: `Discarded (${counts.discarded})` },
              { id: 'all', label: `All (${counts.all})` },
            ] as Array<{ id: StatusTab; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusTab(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusTab === tab.id
                  ? 'gradient-brand text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => {
              const count = exportProductsToCsv(filtered, currency);
              if (count > 0) {
                onNotify('success', `Exported ${count} product(s) to CSV.`);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-indigo-600" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onAdd}
            className="gradient-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/20 hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="card-surface flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, category, batch..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'All' | Category)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500"
          aria-label="Filter by category"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {statusTab === 'active' && (
          <select
            value={expiryFilter}
            onChange={(e) => setExpiryFilter(e.target.value as ExpiryFilter)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500"
            aria-label="Filter by expiry status"
          >
            <option value="all">All Statuses</option>
            <option value="expired">Red: Expired</option>
            <option value="expiring_soon">Orange: Expiring Soon (≤7d)</option>
            <option value="upcoming">Yellow: Upcoming (8–30d)</option>
            <option value="safe">Green: Safe (&gt;30d)</option>
          </select>
        )}

        <select
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500"
          aria-label="Sort products"
        >
          <option value="expiry_asc">Sort: Nearest Expiry</option>
          <option value="expiry_desc">Sort: Latest Expiry</option>
          <option value="name_asc">Sort: Name (A–Z)</option>
          <option value="value_desc">Sort: Highest Value</option>
        </select>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`rounded-lg p-1.5 ${viewMode === 'cards' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'}`}
            aria-label="Card view"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`rounded-lg p-1.5 ${viewMode === 'table' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'}`}
            aria-label="Table view"
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Storage Zone Quick Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setZoneFilter('All')}
          className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
            zoneFilter === 'All'
              ? 'gradient-brand border-transparent text-white shadow-xs'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          All Zones
        </button>
        {STORAGE_ZONES.map((z) => (
          <button
            key={z}
            type="button"
            onClick={() => setZoneFilter(z)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              zoneFilter === z
                ? 'gradient-brand border-transparent text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {getZoneEmoji(z)} {z}
          </button>
        ))}
      </div>

      {/* Empty state */}
      {filtered.length === 0 ? (
        <div className="card-surface flex flex-col items-center justify-center px-6 py-14 text-center">
          <PackageOpen className="h-12 w-12 text-slate-300" />
          <h3 className="mt-3 text-base font-bold text-slate-800">No matching products</h3>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing filters or add a new product to start tracking expiry dates.
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <article
              key={item.id}
              className={`card-surface card-surface-hover flex flex-col overflow-hidden ${
                item.status === 'active' && item.isExpired ? 'expired-pulse border-red-300' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3 p-4 pb-3">
                <div className="flex min-w-0 items-center gap-3">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover"
                    />
                  ) : (
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-2xl ${getCategoryTint(
                        item.category
                      )}`}
                    >
                      {getCategoryEmoji(item.category)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-sm font-bold text-slate-900">{item.name}</h3>
                      {item.isDemo && (
                        <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-600">
                          DEMO
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {item.category} · {item.quantity} {item.unit}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold text-indigo-600">
                      {getZoneEmoji(item.storageZone)} {item.storageZone}
                    </p>
                  </div>
                </div>
                {item.status === 'active' ? (
                  <StatusBadge status={item.expiryStatus} />
                ) : (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                      item.status === 'consumed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.status}
                  </span>
                )}
              </div>

              <div className="mx-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs">
                <div>
                  <p className="text-[10px] font-medium uppercase text-slate-400">Expiry Date</p>
                  <p className="font-bold text-slate-800">{formatDateShort(item.expiryDate)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase text-slate-400">Remaining</p>
                  <p
                    className={`font-bold ${
                      item.status !== 'active'
                        ? 'text-slate-500'
                        : item.expiryStatus === 'expired'
                        ? 'text-red-600'
                        : item.expiryStatus === 'expiring_soon'
                        ? 'text-orange-600'
                        : item.expiryStatus === 'upcoming'
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {item.status === 'active' ? formatDaysRemaining(item.daysRemaining) : 'Archived'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase text-slate-400">Est. Value</p>
                  <p className="font-semibold text-slate-700">
                    {formatCurrency(item.estimatedValue, currency)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase text-slate-400">Batch</p>
                  <p className="truncate font-mono text-[11px] text-slate-600">
                    {item.batchNumber || '—'}
                  </p>
                </div>
              </div>

              {item.isMedicine && item.status === 'active' && (
                <div className="mx-4 mt-2.5 flex items-center gap-1.5 rounded-lg bg-purple-50 px-2.5 py-1.5 text-[11px] text-purple-800">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-purple-600" />
                  Consult a pharmacist for medicine advice.
                </div>
              )}

              <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
                <div className="flex items-center gap-1.5">
                  {item.status === 'active' ? (
                    <>
                      {!item.isExpired && (
                        <button
                          type="button"
                          onClick={() => onStatusChange(item, 'consumed')}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Consumed
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onStatusChange(item, 'discarded')}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
                      >
                        Discard
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onStatusChange(item, 'active')}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onAddToRestock(item)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700"
                    title="Add to Restock List"
                  >
                    <ShoppingCart className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(item)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700"
                    title="Edit product"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Delete product"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Expiry Date</th>
                <th className="px-4 py-3">Remaining</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Value</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-lg">{getCategoryEmoji(item.category)}</span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">{item.name}</span>
                          {item.isDemo && (
                            <span className="rounded bg-indigo-50 px-1 py-0.5 text-[9px] font-bold text-indigo-600">
                              DEMO
                            </span>
                          )}
                        </div>
                        {item.batchNumber && (
                          <span className="font-mono text-[10px] text-slate-400">
                            {item.batchNumber}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-slate-600">{item.category}</td>
                  <td className="px-4 py-3 text-xs text-slate-700">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-800">
                    {formatDateShort(item.expiryDate)}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                    {item.status === 'active' ? formatDaysRemaining(item.daysRemaining) : item.status}
                  </td>
                  <td className="px-4 py-3">
                    {item.status === 'active' ? (
                      <StatusBadge status={item.expiryStatus} />
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-600">
                        {item.status}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                    {formatCurrency(item.estimatedValue, currency)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {item.status === 'active' && !item.isExpired && (
                        <button
                          type="button"
                          onClick={() => onStatusChange(item, 'consumed')}
                          className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                          title="Mark consumed"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      )}
                      {item.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => onStatusChange(item, 'discarded')}
                          className="rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600"
                        >
                          Discard
                        </button>
                      )}
                      {item.status !== 'active' && (
                        <button
                          type="button"
                          onClick={() => onStatusChange(item, 'active')}
                          className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                          title="Restore to active"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-700"
                        title="Edit"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
