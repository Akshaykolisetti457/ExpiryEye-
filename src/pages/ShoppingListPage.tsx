import { useState } from 'react';
import {
  ShoppingCart,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Sparkles,
  CheckCheck,
} from 'lucide-react';
import type { Category, Product, ShoppingItem } from '../types';
import { CATEGORIES, getCategoryEmoji } from '../lib/expiry';

interface ShoppingListPageProps {
  items: ShoppingItem[];
  lowProducts: Product[];
  onAdd: (payload: { name: string; category: Category; quantity: number; unit: string; reason?: string; sourceProductId?: string | null }) => Promise<void>;
  onToggle: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClearChecked: () => Promise<void>;
}

export function ShoppingListPage({
  items,
  lowProducts,
  onAdd,
  onToggle,
  onDelete,
  onClearChecked,
}: ShoppingListPageProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Grocery');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [submitting, setSubmitting] = useState(false);

  const pendingCount = items.filter((i) => !i.isChecked).length;
  const checkedCount = items.filter((i) => i.isChecked).length;

  const existingNamesLower = new Set(
    items.filter((i) => !i.isChecked).map((i) => i.name.trim().toLowerCase())
  );

  const suggestions = lowProducts.filter(
    (p) => !existingNamesLower.has(p.name.trim().toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onAdd({
        name: name.trim(),
        category,
        quantity: Math.max(0.1, Number(quantity) || 1),
        unit: unit.trim() || 'pcs',
        reason: 'Manual entry',
      });
      setName('');
      setQuantity('1');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Shopping List */}
      <div className="space-y-5 lg:col-span-8">
        {/* Quick Add Bar */}
        <form onSubmit={handleSubmit} className="card-surface p-4 sm:p-5">
          <div className="flex items-center gap-2 pb-3">
            <ShoppingCart className="h-4.5 w-4.5 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Add Item to Restock List</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Organic Whole Milk"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white sm:col-span-5"
              required
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500 sm:col-span-3"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="flex gap-2 sm:col-span-2">
              <input
                type="number"
                min="0.1"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-16 rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-xs outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-xs outline-none focus:border-indigo-500"
                placeholder="unit"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="gradient-brand inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60 sm:col-span-2"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </form>

        {/* Active List */}
        <section className="card-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Restock List ({pendingCount} to buy)
              </h3>
              <p className="text-xs text-slate-500">
                Check off items as you shop to avoid buying duplicates and prevent future waste.
              </p>
            </div>
            {checkedCount > 0 && (
              <button
                type="button"
                onClick={onClearChecked}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
                Clear Checked ({checkedCount})
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ShoppingCart className="h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-slate-700">Your restock list is empty</p>
              <p className="mt-1 text-xs text-slate-500">
                Add items manually above, or click &ldquo;Restock&rdquo; on any product in your inventory.
              </p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <button
                    type="button"
                    onClick={() => onToggle(item.id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    {item.isChecked ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-slate-300 hover:text-indigo-500" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-bold ${
                          item.isChecked ? 'text-slate-400 line-through' : 'text-slate-900'
                        }`}
                      >
                        {getCategoryEmoji(item.category)} {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.quantity} {item.unit} · {item.category} · {item.reason}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Smart Suggestions Side Panel */}
      <aside className="space-y-5 lg:col-span-4">
        <section className="card-surface p-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Sparkles className="h-4.5 w-4.5 text-purple-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Suggested Restocks</h3>
              <p className="text-[11px] text-slate-500">
                Items recently consumed, discarded, or expiring soon.
              </p>
            </div>
          </div>

          {suggestions.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              All suggested items are already on your list!
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {suggestions.slice(0, 8).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {getCategoryEmoji(p.category)} {p.name}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {p.status === 'consumed'
                        ? 'Recently consumed'
                        : p.status === 'discarded'
                        ? 'Recently discarded'
                        : p.isExpired
                        ? 'Expired replacement'
                        : 'Expiring soon'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onAdd({
                        name: p.name,
                        category: p.category,
                        quantity: p.quantity,
                        unit: p.unit,
                        sourceProductId: p.id,
                        reason:
                          p.status === 'consumed'
                            ? 'Finished recently'
                            : p.isExpired
                            ? 'Replace expired item'
                            : 'Running low soon',
                      })
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                  >
                    <Plus className="h-3 w-3" />
                    Add
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}
