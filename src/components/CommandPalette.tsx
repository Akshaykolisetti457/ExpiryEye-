import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  LayoutDashboard,
  ScanLine,
  Package,
  CalendarDays,
  Sparkles,
  BarChart3,
  ShoppingCart,
  Bell,
  Settings,
  Plus,
  Moon,
  Sun,
  ArrowRight,
} from 'lucide-react';
import type { AppPage, Product, ThemeMode } from '../types';
import { formatDaysRemaining, getCategoryEmoji } from '../lib/expiry';

interface CommandPaletteProps {
  open: boolean;
  products: Product[];
  themeMode: ThemeMode;
  onClose: () => void;
  onNavigate: (page: AppPage) => void;
  onAddProduct: () => void;
  onToggleTheme: () => void;
  onSelectProduct: (product: Product) => void;
}

const NAV_COMMANDS: Array<{ id: AppPage; label: string; icon: typeof LayoutDashboard; keywords: string }> = [
  { id: 'dashboard', label: 'Go to Dashboard', icon: LayoutDashboard, keywords: 'home overview stats' },
  { id: 'scan', label: 'Go to Smart Scanner', icon: ScanLine, keywords: 'ocr camera upload label' },
  { id: 'inventory', label: 'Go to My Inventory', icon: Package, keywords: 'products list table csv' },
  { id: 'calendar', label: 'Go to Expiry Calendar', icon: CalendarDays, keywords: 'month schedule dates' },
  { id: 'recommendations', label: 'Go to AI Recommendations', icon: Sparkles, keywords: 'recipes priority consume' },
  { id: 'analytics', label: 'Go to Waste Analytics', icon: BarChart3, keywords: 'charts co2 eco savings' },
  { id: 'shopping', label: 'Go to Restock List', icon: ShoppingCart, keywords: 'shopping buy restock' },
  { id: 'notifications', label: 'Go to Notifications', icon: Bell, keywords: 'alerts reminders push' },
  { id: 'settings', label: 'Go to Settings', icon: Settings, keywords: 'theme currency demo reset' },
];

export function CommandPalette({
  open,
  products,
  themeMode,
  onClose,
  onNavigate,
  onAddProduct,
  onToggleTheme,
  onSelectProduct,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const q = query.trim().toLowerCase();

  const navMatches = useMemo(
    () =>
      NAV_COMMANDS.filter(
        (c) => !q || c.label.toLowerCase().includes(q) || c.keywords.includes(q)
      ),
    [q]
  );

  const productMatches = useMemo(() => {
    if (!q) return products.filter((p) => p.status === 'active').slice(0, 4);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.storageZone && p.storageZone.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [products, q]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/55 px-4 pt-[12vh] backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
    >
      <div
        className="page-enter w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
          <Search className="h-4.5 w-4.5 shrink-0 text-indigo-600" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page, run an action, or search products…"
            className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 sm:inline">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {/* Quick Actions */}
          <p className="px-2.5 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Quick Actions
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onAddProduct();
            }}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
          >
            <span className="flex items-center gap-2.5">
              <Plus className="h-4 w-4 text-indigo-600" />
              Add New Product
            </span>
            <ArrowRight className="h-3.5 w-3.5 opacity-50" />
          </button>
          <button
            type="button"
            onClick={() => {
              onToggleTheme();
              onClose();
            }}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
          >
            <span className="flex items-center gap-2.5">
              {themeMode === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-500" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" />
              )}
              Switch to {themeMode === 'dark' ? 'Light' : 'Dark'} Mode
            </span>
            <ArrowRight className="h-3.5 w-3.5 opacity-50" />
          </button>

          {/* Navigation */}
          {navMatches.length > 0 && (
            <>
              <p className="px-2.5 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Pages
              </p>
              {navMatches.map((cmd) => {
                const Icon = cmd.icon;
                return (
                  <button
                    key={cmd.id}
                    type="button"
                    onClick={() => {
                      onNavigate(cmd.id);
                      onClose();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                  >
                    <Icon className="h-4 w-4 text-slate-400" />
                    {cmd.label}
                  </button>
                );
              })}
            </>
          )}

          {/* Products */}
          {productMatches.length > 0 && (
            <>
              <p className="px-2.5 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Products
              </p>
              {productMatches.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onSelectProduct(p);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-900"
                >
                  <span className="flex items-center gap-2.5 font-medium">
                    <span>{getCategoryEmoji(p.category)}</span>
                    <span>{p.name}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                      {p.storageZone}
                    </span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {formatDaysRemaining(p.daysRemaining)}
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
