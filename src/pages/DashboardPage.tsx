import {
  Package,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  PiggyBank,
  Sparkles,
  ArrowRight,
  ScanLine,
  BellRing,
  CheckCircle2,
  Trash2,
  Leaf,
  Droplets,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import type {
  AnalyticsResponse,
  AppPage,
  CurrencyCode,
  Product,
  ProductStatus,
  RecommendationsResponse,
} from '../types';
import {
  formatCurrency,
  formatDateShort,
  formatDaysRemaining,
  getCategoryEmoji,
} from '../lib/expiry';
import { StatusBadge } from '../components/StatusBadge';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { ProgressRing } from '../components/ProgressRing';

interface DashboardPageProps {
  analytics: AnalyticsResponse | null;
  products: Product[];
  recommendations: RecommendationsResponse | null;
  currency: CurrencyCode;
  loading: boolean;
  onNavigate: (page: AppPage) => void;
  onStatusChange: (product: Product, status: ProductStatus) => Promise<void>;
}

const PIE_COLORS = ['#1e3a8a', '#4338ca', '#7c3aed', '#0d9488', '#ea580c', '#db2777'];

export function DashboardPage({
  analytics,
  products,
  recommendations,
  currency,
  loading,
  onNavigate,
  onStatusChange,
}: DashboardPageProps) {
  if (loading && !analytics) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="card-surface h-28 animate-pulse bg-slate-100" />
        ))}
      </div>
    );
  }

  const totals = analytics?.totals ?? {
    totalTracked: 0,
    safe: 0,
    upcoming: 0,
    expiringSoon: 0,
    expired: 0,
    consumedCount: 0,
    discardedCount: 0,
    estimatedMoneySaved: 0,
    estimatedMoneyLost: 0,
    activeInventoryValue: 0,
    valueAtRisk: 0,
    wastePreventionRate: 0,
    demoActiveCount: 0,
    hasDemoData: false,
  };

  const statCards = [
    {
      label: 'Total Tracked',
      value: <AnimatedCounter value={totals.totalTracked} />,
      hint: `${totals.upcoming} upcoming (8–30d)`,
      icon: Package,
      iconBg: 'bg-indigo-50 text-indigo-700',
      valueCls: 'text-slate-900',
    },
    {
      label: 'Expiring Soon',
      value: <AnimatedCounter value={totals.expiringSoon} />,
      hint: 'Within next 7 days',
      icon: AlertTriangle,
      iconBg: 'bg-orange-50 text-orange-600',
      valueCls: 'text-orange-600',
    },
    {
      label: 'Already Expired',
      value: <AnimatedCounter value={totals.expired} />,
      hint: 'Do not consume',
      icon: XCircle,
      iconBg: 'bg-red-50 text-red-600',
      valueCls: 'text-red-600',
    },
    {
      label: 'Safe Products',
      value: <AnimatedCounter value={totals.safe} />,
      hint: 'More than 30 days left',
      icon: ShieldCheck,
      iconBg: 'bg-emerald-50 text-emerald-600',
      valueCls: 'text-emerald-600',
    },
    {
      label: 'Waste Prevented',
      value: (
        <AnimatedCounter
          value={totals.estimatedMoneySaved}
          formatter={(v) => formatCurrency(v, currency)}
        />
      ),
      hint: `${totals.wastePreventionRate}% prevention rate`,
      icon: PiggyBank,
      iconBg: 'bg-purple-50 text-purple-700',
      valueCls: 'gradient-brand-text',
    },
  ];

  const urgentItems = products
    .filter((p) => p.status === 'active' && (p.expiryStatus === 'expired' || p.expiryStatus === 'expiring_soon'))
    .sort((a, b) => (a.daysRemaining ?? 0) - (b.daysRemaining ?? 0));

  const topPriority = recommendations?.consumeFirst.slice(0, 3) ?? [];

  return (
    <div className="space-y-6">
      {/* Demo Banner */}
      {totals.hasDemoData && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-purple-50 px-4 py-3 text-xs text-indigo-900">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Demo Mode
            </span>
            <span>
              Loaded with realistic sample products (Milk, Bread, Paracetamol, Tomato Sauce, Shampoo, and expired Yogurt) plus sample waste history. You can edit, delete, or reset them in Settings.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('scan')}
            className="inline-flex items-center gap-1.5 font-bold text-indigo-700 hover:text-indigo-900"
          >
            <ScanLine className="h-3.5 w-3.5" />
            Scan Your Own Item
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="card-surface card-surface-hover p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}>
                  <Icon className="h-4.5 w-4.5" />
                </div>
              </div>
              <p className={`mt-2 font-display text-2xl font-extrabold tracking-tight ${card.valueCls}`}>
                {card.value}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">{card.hint}</p>
            </div>
          );
        })}
      </div>

      {/* Eco Impact Strip */}
      {analytics?.ecoImpact && (
        <div className="card-surface flex flex-wrap items-center justify-between gap-4 border-emerald-200 bg-gradient-to-r from-emerald-50/80 via-white to-teal-50/60 px-5 py-4">
          <div className="flex flex-wrap items-center gap-6">
            <ProgressRing percent={totals.wastePreventionRate} size={74} strokeWidth={7} label="Saved" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Estimated Environmental Impact
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-5">
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  <Leaf className="h-4 w-4 text-emerald-600" />
                  <AnimatedCounter
                    value={analytics.ecoImpact.co2KgAvoided}
                    formatter={(v) => `${v.toFixed(1)} kg CO₂e`}
                  />
                  <span className="text-xs font-medium text-slate-500">avoided</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                  <Droplets className="h-4 w-4 text-sky-500" />
                  <AnimatedCounter
                    value={analytics.ecoImpact.waterLitersSaved}
                    formatter={(v) => `${Math.round(v).toLocaleString()} L`}
                  />
                  <span className="text-xs font-medium text-slate-500">water saved</span>
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                ≈ {analytics.ecoImpact.equivalentCarKm} km not driven · ~{analytics.ecoImpact.equivalentShowerMinutes} min shower equivalent (estimates)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
          >
            View Impact
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Urgent Expiry Alerts + AI Recommendation Snapshot */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Alerts */}
        <section className="card-surface p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <BellRing className="h-4.5 w-4.5 text-orange-500" />
              <h2 className="text-base font-bold text-slate-900">Active Expiry Alerts</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              View all alerts
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {urgentItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <ShieldCheck className="h-10 w-10 text-emerald-500" />
              <p className="mt-2 text-sm font-semibold text-slate-800">All clear!</p>
              <p className="text-xs text-slate-500">No expired or expiring-soon items right now.</p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {urgentItems.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-lg">
                      {getCategoryEmoji(item.category)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold text-slate-900">{item.name}</p>
                        {item.isDemo && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                            DEMO
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {item.category} · {item.quantity} {item.unit} · Exp {formatDateShort(item.expiryDate)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={item.expiryStatus}
                      label={formatDaysRemaining(item.daysRemaining)}
                    />
                    {!item.isExpired ? (
                      <button
                        type="button"
                        onClick={() => onStatusChange(item, 'consumed')}
                        title="Mark consumed before expiry"
                        className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onStatusChange(item, 'discarded')}
                        title="Mark expired item as discarded"
                        className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* AI Priority Snippet */}
        <section className="gradient-brand flex flex-col justify-between rounded-2xl p-5 text-white shadow-lg shadow-indigo-900/15 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                AI Consumption Priority
              </span>
              <span className="text-[11px] font-medium text-indigo-100">
                {recommendations?.aiMode.geminiEnabled ? 'Gemini AI' : 'Smart Local'}
              </span>
            </div>

            <h2 className="mt-3 text-lg font-bold">Consume These First</h2>
            <p className="mt-1 text-xs text-indigo-100">
              Safe, non-expired food items ranked by nearest expiry date. Medicines and expired items are strictly excluded.
            </p>

            <div className="mt-4 space-y-2.5">
              {topPriority.length === 0 ? (
                <div className="rounded-xl bg-white/10 p-4 text-xs text-indigo-100">
                  No urgent safe food items to prioritize right now.
                </div>
              ) : (
                topPriority.map((entry) => (
                  <div
                    key={entry.product.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white/12 px-3.5 py-2.5 backdrop-blur-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold">
                        #{entry.rank} {entry.product.name}
                      </p>
                      <p className="truncate text-[11px] text-indigo-100">
                        {formatDaysRemaining(entry.product.daysRemaining)} · {entry.product.quantity} {entry.product.unit}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase">
                      {entry.urgency}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4">
            <div className="text-xs">
              <p className="text-indigo-200">Value at risk (≤7d)</p>
              <p className="font-display text-base font-extrabold">
                {formatCurrency(recommendations?.estimatedWasteAtRisk ?? 0, currency)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('recommendations')}
              className="btn-on-brand inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-900 shadow-sm hover:bg-indigo-50"
            >
              See AI Recipes
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Products by Category */}
        <section className="card-surface p-5">
          <h3 className="text-sm font-bold text-slate-900">Products by Category</h3>
          <p className="text-xs text-slate-500">Active tracked inventory distribution</p>
          <div className="mt-4 h-64 w-full">
            {(analytics?.charts.productsByCategory.length ?? 0) === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No active products yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics?.charts.productsByCategory}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="48%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {analytics?.charts.productsByCategory.map((entry, idx) => (
                      <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Monthly Expiry Trends */}
        <section className="card-surface p-5">
          <h3 className="text-sm font-bold text-slate-900">Monthly Expiry Trends</h3>
          <p className="text-xs text-slate-500">Active items expiring over the next 6 months</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={analytics?.charts.monthlyExpiryTrends ?? []}
                margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="expiryGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4338ca" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Expiring Items"
                  stroke="#4338ca"
                  strokeWidth={2.5}
                  fill="url(#expiryGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Food Waste Reduction Statistics */}
        <section className="card-surface p-5">
          <h3 className="text-sm font-bold text-slate-900">Food Waste Reduction</h3>
          <p className="text-xs text-slate-500">Consumed before expiry vs discarded</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics?.charts.monthlyWasteReduction ?? []}
                margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="consumed" name="Consumed" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="discarded" name="Discarded" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
