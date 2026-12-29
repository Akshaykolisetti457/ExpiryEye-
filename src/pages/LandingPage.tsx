import {
  ArrowRight,
  ScanLine,
  BellRing,
  Sparkles,
  BarChart3,
  ShieldCheck,
  CalendarDays,
  CheckCircle2,
  Camera,
  Cpu,
  TrendingDown,
} from 'lucide-react';
import { Logo } from '../components/Logo';

interface LandingPageProps {
  onGetStarted: () => void;
  onOpenScan: () => void;
}

const FEATURES = [
  {
    icon: ScanLine,
    title: 'Smart OCR Product Scanner',
    description:
      'Snap a photo or upload a package label. Tesseract.js OCR + AI extracts product name, MFG, EXP, batch number, and category for verification.',
    accent: 'from-blue-600 to-indigo-600',
  },
  {
    icon: BellRing,
    title: 'Multi-Stage Expiry Alerts',
    description:
      'Automatic reminders at 30, 7, 3, and 1 day before expiry, plus expired-product warnings with optional browser push notifications.',
    accent: 'from-orange-500 to-red-500',
  },
  {
    icon: Sparkles,
    title: 'AI Consumption Priority',
    description:
      'Know what to eat first and get practical recipes using available non-expired groceries to prevent spoilage before it happens.',
    accent: 'from-indigo-600 to-purple-600',
  },
  {
    icon: CalendarDays,
    title: 'Visual Expiry Calendar',
    description:
      'See every upcoming expiry date on a clean color-coded monthly calendar so weekly meal planning takes seconds.',
    accent: 'from-emerald-500 to-teal-600',
  },
  {
    icon: BarChart3,
    title: 'Food Waste Analytics',
    description:
      'Track consumed vs discarded items, estimated money saved, monthly waste reduction, and your household prevention rate.',
    accent: 'from-blue-500 to-cyan-600',
  },
  {
    icon: ShieldCheck,
    title: 'Safety-First Guardrails',
    description:
      'Never invents unclear expiry dates, never recommends expired food, and always directs medicine questions to a pharmacist.',
    accent: 'from-purple-600 to-fuchsia-600',
  },
];

const STEPS = [
  {
    step: '01',
    icon: Camera,
    title: 'Scan or Add Products',
    desc: 'Capture a label with your camera, upload an image, or enter products manually in seconds.',
  },
  {
    step: '02',
    icon: Cpu,
    title: 'Verify AI Extraction',
    desc: 'Review the OCR-detected MFG/EXP dates, batch number, and category before saving to your database.',
  },
  {
    step: '03',
    icon: TrendingDown,
    title: 'Consume Smart & Save',
    desc: 'Follow timely alerts, consume soonest-expiring items first, and watch your waste drop every month.',
  },
];

export function LandingPage({ onGetStarted, onOpenScan }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-indigo-700 transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-indigo-700 transition">
              How It Works
            </a>
            <a href="#safety" className="hover:text-indigo-700 transition">
              Safety
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenScan}
              className="hidden rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              Try Scanner
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="gradient-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 hover:opacity-95"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/70 via-white to-white pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-gradient-to-r from-blue-400/15 via-indigo-400/20 to-purple-400/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-purple-600" />
              AI-Powered Expiry &amp; Waste Prevention System
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Track Smart.{' '}
              <span className="gradient-brand-text">Waste Less.</span>{' '}
              Live Better.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              ExpiryEye helps households track expiry dates of groceries, dairy, medicines, and essentials. Scan labels with OCR, get proactive reminders, and consume expiring items first—saving money and preventing waste.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onGetStarted}
                className="gradient-brand inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5 hover:opacity-95"
              >
                Get Started Free
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenScan}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 shadow-xs transition hover:border-indigo-200 hover:bg-indigo-50/40"
              >
                <ScanLine className="h-4 w-4 text-indigo-600" />
                Scan a Product Label
              </button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Real Tesseract.js OCR
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Persistent SQLite Database
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Gemini AI Ready
              </span>
            </div>
          </div>

          {/* Interactive Dashboard Preview Card */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl shadow-indigo-900/10 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold text-indigo-600">Live Demo Preview</p>
                  <h3 className="text-base font-bold text-slate-900">Household Expiry Snapshot</h3>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  71% Waste Prevented
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
                  <p className="text-[11px] font-medium text-slate-500">Tracked</p>
                  <p className="mt-1 text-2xl font-extrabold text-slate-900">6</p>
                </div>
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3">
                  <p className="text-[11px] font-medium text-emerald-700">Safe</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-700">2</p>
                </div>
                <div className="rounded-2xl border border-orange-100 bg-orange-50/70 p-3">
                  <p className="text-[11px] font-medium text-orange-700">Soon (≤7d)</p>
                  <p className="mt-1 text-2xl font-extrabold text-orange-700">2</p>
                </div>
                <div className="rounded-2xl border border-red-100 bg-red-50/70 p-3">
                  <p className="text-[11px] font-medium text-red-700">Expired</p>
                  <p className="mt-1 text-2xl font-extrabold text-red-700">1</p>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {[
                  { emoji: '🥛', name: 'Milk', cat: 'Grocery', badge: '2 days left', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
                  { emoji: '🍞', name: 'Bread', cat: 'Grocery', badge: '4 days left', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
                  { emoji: '🍅', name: 'Tomato Sauce', cat: 'Grocery', badge: '12 days left', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
                  { emoji: '💊', name: 'Paracetamol', cat: 'Medicine', badge: '90 days left', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                  { emoji: '🥣', name: 'Yogurt', cat: 'Dairy', badge: 'Expired', cls: 'bg-red-50 text-red-700 border-red-200' },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{item.emoji}</span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                        <p className="text-[11px] text-slate-500">{item.cat}</p>
                      </div>
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${item.cls}`}>
                      {item.badge}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-900 to-purple-800 px-4 py-3 text-xs text-white">
                <Sparkles className="h-4 w-4 shrink-0 text-amber-300" />
                <span>
                  <strong>AI Tip:</strong> Use <strong>Milk</strong> (2d left) &amp; <strong>Bread</strong> (4d left) for Quick Cinnamon French Toast tonight!
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="border-t border-slate-100 bg-slate-50/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Platform Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Everything you need to stop household waste
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Built for everyday families and ready for real-world deployment with OCR, smart reminders, and analytics.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="card-surface card-surface-hover p-6">
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${f.accent} text-white shadow-md`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              How It Works
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Three steps to smarter inventory
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {STEPS.map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.step} className="relative rounded-2xl border border-slate-200 bg-white p-7">
                  <span className="gradient-brand-text font-display text-4xl font-extrabold">
                    {s.step}
                  </span>
                  <div className="mt-4 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Safety Banner & CTA */}
      <section id="safety" className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="gradient-brand mx-auto max-w-6xl overflow-hidden rounded-3xl px-6 py-12 text-center text-white shadow-2xl shadow-indigo-900/20 sm:px-12">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-indigo-100 backdrop-blur-xs">
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
            Safety &amp; Accuracy First
          </div>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Ready to eliminate avoidable waste?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-indigo-100 sm:text-base">
            ExpiryEye never guesses unreadable expiry dates, never recommends consuming expired food, and always directs medicine questions to a licensed pharmacist. Launch the interactive dashboard with realistic demo products right away.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-7 py-3.5 text-sm font-bold text-indigo-900 shadow-lg transition hover:-translate-y-0.5 hover:bg-indigo-50"
            >
              Launch Dashboard
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <Logo />
          <p className="text-xs text-slate-500">
            ExpiryEye – Smart Expiry &amp; Waste Prevention System · Track Smart. Waste Less. Live Better.
          </p>
        </div>
      </footer>
    </div>
  );
}
