import {
  CheckCircle2,
  Trash2,
  PiggyBank,
  Percent,
  TrendingDown,
  Leaf,
  Droplets,
  Car,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { AnalyticsResponse, CurrencyCode } from '../types';
import { formatCurrency, formatDateShort, getCategoryEmoji } from '../lib/expiry';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { ProgressRing } from '../components/ProgressRing';

interface AnalyticsPageProps {
  analytics: AnalyticsResponse | null;
  currency: CurrencyCode;
  loading: boolean;
}

export function AnalyticsPage({ analytics, currency, loading }: AnalyticsPageProps) {
  if (loading && !analytics) {
    return <div className="card-surface h-72 animate-pulse bg-slate-100" />;
  }

  if (!analytics) {
    return (
      <div className="card-surface p-8 text-center text-sm text-slate-500">
        No analytics available yet.
      </div>
    );
  }

  const { totals, ecoImpact, charts, recentHistory } = analytics;
  const nonZeroStatus = charts.statusDistribution.filter((s) => s.value > 0);

  return (
    <div className="space-y-6">
      {/* Eco Impact Highlight Banner */}
      <section className="card-surface overflow-hidden border-emerald-200 bg-gradient-to-r from-emerald-50/90 via-white to-teal-50/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <ProgressRing percent={totals.wastePreventionRate} size={94} strokeWidth={9} label="Prevented" />
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                <Leaf className="h-3 w-3" /> Sustainability Impact (Estimated)
              </span>
              <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
                {ecoImpact.foodItemsSaved} food item(s) saved before expiry
              </h2>
              <p className="text-xs text-slate-600">
                Based on illustrative FAO/Poore &amp; Nemecek midpoint food lifecycle averages.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl border border-emerald-200 bg-white px-4 py-3 text-center">
              <Leaf className="mx-auto h-4 w-4 text-emerald-600" />
              <p className="mt-1 font-display text-lg font-extrabold text-emerald-700">
                <AnimatedCounter value={ecoImpact.co2KgAvoided} formatter={(v) => `${v.toFixed(1)} kg`} />
              </p>
              <p className="text-[10px] font-semibold text-slate-500">CO₂e avoided</p>
            </div>
            <div className="rounded-xl border border-sky-200 bg-white px-4 py-3 text-center">
              <Droplets className="mx-auto h-4 w-4 text-sky-500" />
              <p className="mt-1 font-display text-lg font-extrabold text-sky-700">
                <AnimatedCounter value={ecoImpact.waterLitersSaved} formatter={(v) => `${Math.round(v).toLocaleString()} L`} />
              </p>
              <p className="text-[10px] font-semibold text-slate-500">Water saved</p>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-white px-4 py-3 text-center">
              <Car className="mx-auto h-4 w-4 text-indigo-600" />
              <p className="mt-1 font-display text-lg font-extrabold text-indigo-700">
                <AnimatedCounter value={ecoImpact.equivalentCarKm} formatter={(v) => `${v.toFixed(1)} km`} />
              </p>
              <p className="text-[10px] font-semibold text-slate-500">Car travel eq.</p>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Consumed in Time</p>
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-emerald-600">
            {totals.consumedCount}
          </p>
          <p className="text-[11px] text-slate-500">Products saved before expiry</p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Discarded</p>
            <Trash2 className="h-4.5 w-4.5 text-red-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-red-600">
            {totals.discardedCount}
          </p>
          <p className="text-[11px] text-slate-500">Products thrown after expiry</p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Money Saved</p>
            <PiggyBank className="h-4.5 w-4.5 text-indigo-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold gradient-brand-text">
            {formatCurrency(totals.estimatedMoneySaved, currency)}
          </p>
          <p className="text-[11px] text-slate-500">Estimated value consumed</p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Waste Lost</p>
            <TrendingDown className="h-4.5 w-4.5 text-orange-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-orange-600">
            {formatCurrency(totals.estimatedMoneyLost, currency)}
          </p>
          <p className="text-[11px] text-slate-500">Estimated discarded value</p>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500">Prevention Rate</p>
            <Percent className="h-4.5 w-4.5 text-purple-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            {totals.wastePreventionRate}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="gradient-brand h-full rounded-full transition-all"
              style={{ width: `${totals.wastePreventionRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card-surface p-5">
          <h3 className="text-sm font-bold text-slate-900">Monthly Consumed vs Discarded</h3>
          <p className="text-xs text-slate-500">Track household waste reduction trend over time</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyWasteReduction} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="consumed" name="Consumed Before Expiry" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="discarded" name="Discarded After Expiry" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card-surface p-5">
          <h3 className="text-sm font-bold text-slate-900">Monthly Savings vs Waste ({currency})</h3>
          <p className="text-xs text-slate-500">Financial impact of consuming groceries before expiry</p>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.monthlyWasteReduction} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip formatter={(val: number) => formatCurrency(val, currency)} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="savedValue"
                  name="Saved Value"
                  stroke="#4338ca"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="wastedValue"
                  name="Wasted Value"
                  stroke="#f97316"
                  strokeWidth={2.5}
                  strokeDasharray="5 5"
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Status Distribution + History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="card-surface p-5 lg:col-span-5">
          <h3 className="text-sm font-bold text-slate-900">Active Expiry Breakdown</h3>
          <p className="text-xs text-slate-500">Current health of tracked inventory</p>
          <div className="mt-4 h-64">
            {nonZeroStatus.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No active products
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroStatus}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {nonZeroStatus.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section className="card-surface p-5 lg:col-span-7">
          <h3 className="text-sm font-bold text-slate-900">Recent Consumed &amp; Discarded Log</h3>
          <p className="text-xs text-slate-500">
            Updates live whenever you mark a product consumed or discarded in Inventory.
          </p>

          {recentHistory.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">No history recorded yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {recentHistory.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="text-lg">{getCategoryEmoji(item.category)}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-bold text-slate-900">{item.name}</p>
                        {item.isDemo && (
                          <span className="rounded bg-indigo-50 px-1 py-0.5 text-[9px] font-bold text-indigo-600">
                            DEMO
                          </span>
                        )}
                      </div>
                      <p className="text-slate-500">
                        {item.category} · Exp {formatDateShort(item.expiryDate)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-semibold text-slate-700">
                      {formatCurrency(item.estimatedValue, currency)}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                        item.status === 'consumed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
