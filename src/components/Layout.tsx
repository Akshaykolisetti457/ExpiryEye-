import { useState } from 'react';
import {
  LayoutDashboard,
  ScanLine,
  Package,
  CalendarDays,
  Sparkles,
  BarChart3,
  ShoppingCart,
  Bell,
  Settings,
  Menu,
  X,
  Plus,
  ExternalLink,
  Moon,
  Sun,
  Search,
} from 'lucide-react';
import type { AiModeInfo, AppPage, ThemeMode } from '../types';
import { Logo } from './Logo';

interface LayoutProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  onBackToLanding: () => void;
  onOpenAddProduct: () => void;
  onOpenCommandPalette: () => void;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  unreadNotifications: number;
  shoppingCount: number;
  householdName: string;
  aiMode: AiModeInfo | null;
  hasDemoData: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'scan', label: 'Scan Product', icon: ScanLine },
  { id: 'inventory', label: 'My Inventory', icon: Package },
  { id: 'calendar', label: 'Expiry Calendar', icon: CalendarDays },
  { id: 'recommendations', label: 'AI Recommendations', icon: Sparkles },
  { id: 'analytics', label: 'Waste Analytics', icon: BarChart3 },
  { id: 'shopping', label: 'Restock List', icon: ShoppingCart },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES: Record<AppPage, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Smart Dashboard',
    subtitle: 'Real-time overview of household inventory, expiry alerts, eco impact, and savings.',
  },
  scan: {
    title: 'Smart Product Scanner',
    subtitle: 'Upload or capture product labels to extract expiry dates with OCR & AI.',
  },
  inventory: {
    title: 'My Inventory',
    subtitle: 'Manage products by storage zone, category, and expiry urgency.',
  },
  calendar: {
    title: 'Expiry Calendar',
    subtitle: 'Visual monthly schedule of upcoming and expired products.',
  },
  recommendations: {
    title: 'AI Consumption Priority',
    subtitle: 'Reduce waste by using expiring food items first, with strict safety guardrails.',
  },
  analytics: {
    title: 'Food Waste & Eco Analytics',
    subtitle: 'Track consumed vs discarded items, money saved, and CO₂e/water impact.',
  },
  shopping: {
    title: 'Smart Restock List',
    subtitle: '1-click restock planning to avoid buying duplicates and prevent waste.',
  },
  notifications: {
    title: 'Smart Expiry Notifications',
    subtitle: '30-day, 7-day, 3-day, 1-day reminders and expired product alerts.',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Themes, dark mode, reminder thresholds, currency, AI engine info, and demo data.',
  },
};

export function Layout({
  currentPage,
  onNavigate,
  onBackToLanding,
  onOpenAddProduct,
  onOpenCommandPalette,
  themeMode,
  onToggleTheme,
  unreadNotifications,
  shoppingCount,
  householdName,
  aiMode,
  hasDemoData,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const meta = PAGE_TITLES[currentPage];

  const handleSelect = (page: AppPage) => {
    onNavigate(page);
    setMobileOpen(false);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <button
          type="button"
          onClick={onBackToLanding}
          className="text-left focus:outline-none"
          title="Return to Landing Page"
        >
          <Logo />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-2">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onOpenAddProduct();
          }}
          className="gradient-brand flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Sidebar Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? 'gradient-brand text-white shadow-sm shadow-indigo-500/25'
                  : 'text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-900'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? 'text-white' : 'text-slate-400 group-hover:text-indigo-600'
                  }`}
                />
                {item.label}
              </span>
              {item.id === 'notifications' && unreadNotifications > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-white/25 text-white' : 'bg-red-500 text-white'
                  }`}
                >
                  {unreadNotifications}
                </span>
              )}
              {item.id === 'shopping' && shoppingCount > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-white/25 text-white' : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {shoppingCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="space-y-2.5 border-t border-slate-100 p-4">
        <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-purple-50/60 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
              AI Engine
            </span>
            <span
              className={`h-2 w-2 rounded-full ${
                aiMode?.geminiEnabled ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
          </div>
          <p className="mt-1 text-xs font-semibold text-slate-800">
            {aiMode?.geminiEnabled ? 'Gemini AI Active' : 'Smart Local Mode'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {aiMode?.geminiEnabled
              ? `Connected to ${aiMode.model}`
              : 'Heuristic OCR & local recipes active'}
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToLanding}
          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <span>View Landing Page</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: 'var(--app-bg)' }}>
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200/80 lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] border-r border-slate-200 shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/70 bg-white/85 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-lg font-extrabold text-slate-900 sm:text-xl">
                  {meta.title}
                </h1>
                {hasDemoData && (
                  <span className="hidden rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 sm:inline-flex">
                    Demo Data Included
                  </span>
                )}
              </div>
              <p className="hidden truncate text-xs text-slate-500 sm:block">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 md:inline-flex"
              title="Quick jump (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Quick jump…</span>
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-400">
                Ctrl K
              </kbd>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              aria-label={`Switch to ${themeMode === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${themeMode === 'dark' ? 'light' : 'dark'} mode`}
            >
              {themeMode === 'dark' ? (
                <Sun className="h-4.5 w-4.5 text-amber-400" />
              ) : (
                <Moon className="h-4.5 w-4.5" />
              )}
            </button>
            <span className="hidden rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 xl:inline-flex">
              {householdName}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('scan')}
              className="hidden items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 sm:inline-flex"
            >
              <ScanLine className="h-3.5 w-3.5" />
              Scan Label
            </button>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Notifications"
            >
              <Bell className="h-4.5 w-4.5" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadNotifications}
                </span>
              )}
            </button>
          </div>
        </header>

        <main
          key={currentPage}
          className="page-enter mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
