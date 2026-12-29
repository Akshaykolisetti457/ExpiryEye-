import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalIcon, CheckCircle2, Edit3 } from 'lucide-react';
import type { Product, ProductStatus } from '../types';
import {
  formatDateShort,
  formatDaysRemaining,
  getCategoryEmoji,
  getStatusStyles,
  getTodayISO,
} from '../lib/expiry';
import { StatusBadge } from '../components/StatusBadge';

interface CalendarPageProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onStatusChange: (product: Product, status: ProductStatus) => Promise<void>;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarPage({ products, onEdit, onStatusChange }: CalendarPageProps) {
  const todayISO = getTodayISO();
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedISO, setSelectedISO] = useState<string>(todayISO);

  const activeProducts = useMemo(
    () => products.filter((p) => p.status === 'active'),
    [products]
  );

  const byDate = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of activeProducts) {
      if (!map.has(p.expiryDate)) map.set(p.expiryDate, []);
      map.get(p.expiryDate)!.push(p);
    }
    return map;
  }, [activeProducts]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: Array<{ iso: string | null; day: number | null }> = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push({ iso: null, day: null });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ iso, day: d });
  }

  const monthLabel = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const selectedItems = byDate.get(selectedISO) ?? [];
  const monthItems = activeProducts
    .filter((p) => p.expiryDate.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`))
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Calendar Grid */}
      <section className="card-surface p-5 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <CalIcon className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-extrabold text-slate-900">{monthLabel}</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
                setSelectedISO(todayISO);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month - 1, 1))}
              className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month + 1, 1))}
              className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Safe (&gt;30d)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Upcoming (8–30d)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> Expiring Soon (≤7d)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Expired
          </span>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-1.5 text-center text-[11px] font-bold uppercase text-slate-400">
              {wd}
            </div>
          ))}

          {cells.map((cell, idx) => {
            if (!cell.iso || cell.day === null) {
              return <div key={`empty-${idx}`} className="min-h-[78px] rounded-xl bg-slate-50/50" />;
            }
            const items = byDate.get(cell.iso) ?? [];
            const isToday = cell.iso === todayISO;
            const isSelected = cell.iso === selectedISO;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedISO(cell.iso!)}
                className={`flex min-h-[78px] flex-col rounded-xl border p-1.5 text-left transition sm:min-h-[90px] sm:p-2 ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-200'
                    : isToday
                    ? 'border-indigo-200 bg-white'
                    : 'border-slate-100 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                      isToday
                        ? 'gradient-brand text-white'
                        : 'text-slate-700'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {items.length > 0 && (
                    <span className="text-[10px] font-bold text-slate-400 sm:hidden">
                      {items.length}
                    </span>
                  )}
                </div>

                <div className="mt-1 hidden space-y-1 sm:block">
                  {items.slice(0, 2).map((p) => {
                    const st = getStatusStyles(p.expiryStatus);
                    return (
                      <div
                        key={p.id}
                        className={`truncate rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${st.bg} ${st.text} ${st.border}`}
                      >
                        {p.name}
                      </div>
                    );
                  })}
                  {items.length > 2 && (
                    <p className="px-1 text-[10px] font-bold text-slate-400">
                      +{items.length - 2} more
                    </p>
                  )}
                </div>

                {items.length > 0 && (
                  <div className="mt-auto flex flex-wrap gap-1 pt-1 sm:hidden">
                    {items.slice(0, 4).map((p) => (
                      <span
                        key={p.id}
                        className={`h-2 w-2 rounded-full ${getStatusStyles(p.expiryStatus).dot}`}
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Right Side Panel */}
      <div className="space-y-6 lg:col-span-4">
        <section className="card-surface p-5">
          <h3 className="text-sm font-bold text-slate-900">
            Expiring on {formatDateShort(selectedISO)}
          </h3>
          <p className="text-xs text-slate-500">
            {selectedItems.length} product(s) scheduled for this date
          </p>

          {selectedItems.length === 0 ? (
            <div className="mt-4 rounded-xl bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
              No products expire on this date.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {selectedItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{getCategoryEmoji(item.category)}</span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{item.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.category} · {item.quantity} {item.unit}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={item.expiryStatus} />
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5">
                    <span className="text-[11px] font-semibold text-slate-600">
                      {formatDaysRemaining(item.daysRemaining)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {!item.isExpired && (
                        <button
                          type="button"
                          onClick={() => onStatusChange(item, 'consumed')}
                          className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                          title="Mark consumed"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="rounded-lg bg-white p-1.5 text-slate-600 hover:text-indigo-700"
                        title="Edit product"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card-surface p-5">
          <h3 className="text-sm font-bold text-slate-900">This Month ({monthItems.length})</h3>
          <div className="mt-3 space-y-2">
            {monthItems.length === 0 ? (
              <p className="text-xs text-slate-500">No active items expire in {monthLabel}.</p>
            ) : (
              monthItems.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedISO(p.expiryDate)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-slate-50"
                >
                  <span className="truncate font-semibold text-slate-800">
                    {getCategoryEmoji(p.category)} {p.name}
                  </span>
                  <span className="shrink-0 text-slate-500">{formatDateShort(p.expiryDate)}</span>
                </button>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
