import {
  Sparkles,
  ShieldAlert,
  Clock,
  ChefHat,
  CheckCircle2,
  Trash2,
  RefreshCw,
  AlertOctagon,
  Lightbulb,
} from 'lucide-react';
import type { CurrencyCode, Product, ProductStatus, RecommendationsResponse } from '../types';
import {
  formatCurrency,
  formatDateShort,
  formatDaysRemaining,
  getCategoryEmoji,
} from '../lib/expiry';
import { StatusBadge } from '../components/StatusBadge';

interface RecommendationsPageProps {
  recommendations: RecommendationsResponse | null;
  currency: CurrencyCode;
  loading: boolean;
  onRefresh: () => void;
  onStatusChange: (product: Product, status: ProductStatus) => Promise<void>;
}

export function RecommendationsPage({
  recommendations,
  currency,
  loading,
  onRefresh,
  onStatusChange,
}: RecommendationsPageProps) {
  if (loading && !recommendations) {
    return (
      <div className="space-y-4">
        <div className="card-surface h-28 animate-pulse bg-slate-100" />
        <div className="card-surface h-64 animate-pulse bg-slate-100" />
      </div>
    );
  }

  if (!recommendations) {
    return (
      <div className="card-surface p-8 text-center text-sm text-slate-500">
        Unable to load AI recommendations right now. Please click retry.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Safety Guarantee Banner */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-purple-50 p-4 sm:p-5">
        <div className="flex max-w-3xl items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-700">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">Safety-First AI Policy</h2>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-200">
                {recommendations.aiMode.geminiEnabled ? 'Gemini AI Active' : 'Smart Local Engine'}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {recommendations.safetyNotice}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh AI Plan
        </button>
      </div>

      {/* Duplicate Product Priority Tips */}
      {recommendations.duplicateInsights.length > 0 && (
        <section className="space-y-2.5">
          {recommendations.duplicateInsights.map((tip) => (
            <div
              key={`${tip.firstProductId}-${tip.secondProductId}`}
              className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
            >
              <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <p className="font-medium leading-snug">{tip.message}</p>
            </div>
          ))}
        </section>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card-surface p-5">
          <p className="text-xs font-semibold text-slate-500">Waste Risk Items (≤7d)</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-orange-600">
            {recommendations.wasteRiskItems.length}
          </p>
          <p className="text-[11px] text-slate-500">Safe food needing priority use</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs font-semibold text-slate-500">Estimated Value at Risk</p>
          <p className="mt-1 font-display text-2xl font-extrabold gradient-brand-text">
            {formatCurrency(recommendations.estimatedWasteAtRisk, currency)}
          </p>
          <p className="text-[11px] text-slate-500">Potential savings by consuming first</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs font-semibold text-slate-500">Excluded Expired Items</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-red-600">
            {recommendations.expiredDoNotConsume.length}
          </p>
          <p className="text-[11px] text-slate-500">Never recommended for consumption</p>
        </div>
      </div>

      {/* Main Grid: Consume First + Recipe Ideas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Consume First Ranking */}
        <section className="card-surface p-5 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3.5">
            <Sparkles className="h-4.5 w-4.5 text-indigo-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">Consume First Priority List</h3>
              <p className="text-xs text-slate-500">
                Sorted by nearest expiry date (non-expired groceries, dairy &amp; beverages only).
              </p>
            </div>
          </div>

          {recommendations.consumeFirst.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No active non-expired food items found.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {recommendations.consumeFirst.map((entry) => (
                <div
                  key={entry.product.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="gradient-brand flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold text-white">
                        {entry.rank}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {getCategoryEmoji(entry.product.category)} {entry.product.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {entry.product.quantity} {entry.product.unit} · Exp{' '}
                          {formatDateShort(entry.product.expiryDate)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={entry.product.expiryStatus}
                      label={formatDaysRemaining(entry.product.daysRemaining)}
                    />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-600">{entry.reason}</p>
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onStatusChange(entry.product, 'consumed')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Consumed
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recipe Suggestions */}
        <section className="card-surface p-5 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3.5">
            <ChefHat className="h-4.5 w-4.5 text-purple-600" />
            <div>
              <h3 className="text-base font-bold text-slate-900">Smart Recipe Suggestions</h3>
              <p className="text-xs text-slate-500">
                Quick meal ideas using only safe, non-expired groceries from your inventory.
              </p>
            </div>
          </div>

          {recommendations.recipes.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Add a few non-expired groceries to unlock recipe suggestions.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {recommendations.recipes.map((recipe) => (
                <article
                  key={recipe.id}
                  className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/40 to-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{recipe.title}</h4>
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {recipe.prepTime}
                      </span>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700">
                        {recipe.difficulty}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[11px] font-semibold text-orange-700">
                    {recipe.urgencyNote}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {recipe.ingredientsUsed.map((ing) => (
                      <span
                        key={ing}
                        className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    {recipe.instructions}
                  </p>
                  {recipe.extraStaples && recipe.extraStaples.length > 0 && (
                    <p className="mt-2 text-[11px] text-slate-400">
                      Pantry staples: {recipe.extraStaples.join(', ')}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Expired Do-Not-Consume + Medicine Pharmacist Notices */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-red-200 bg-red-50/60 p-5">
          <div className="flex items-center gap-2">
            <AlertOctagon className="h-5 w-5 text-red-600" />
            <h3 className="text-sm font-bold text-red-900">Expired Products — Do Not Consume</h3>
          </div>
          {recommendations.expiredDoNotConsume.length === 0 ? (
            <p className="mt-3 text-xs text-red-700/80">No expired products in active inventory.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {recommendations.expiredDoNotConsume.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200 bg-white px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {getCategoryEmoji(p.category)} {p.name}
                    </p>
                    <p className="text-[11px] text-red-600">
                      {formatDaysRemaining(p.daysRemaining)} ({formatDateShort(p.expiryDate)})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStatusChange(p, 'discarded')}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Mark Discarded
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-purple-200 bg-purple-50/60 p-5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-purple-700" />
            <h3 className="text-sm font-bold text-purple-900">Medicine Safety Guidance</h3>
          </div>
          {recommendations.medicineNotices.length === 0 ? (
            <p className="mt-3 text-xs text-purple-800/80">No medicines currently tracked.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {recommendations.medicineNotices.map(({ product, guidance }) => (
                <div
                  key={product.id}
                  className="rounded-xl border border-purple-200 bg-white p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">💊 {product.name}</p>
                    <StatusBadge
                      status={product.expiryStatus}
                      label={formatDaysRemaining(product.daysRemaining)}
                    />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-purple-900">{guidance}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
