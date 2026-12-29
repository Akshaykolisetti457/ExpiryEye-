import type { Category, CurrencyCode, ExpiryStatus, StorageZone } from '../types';

export const CATEGORIES: Category[] = [
  'Grocery',
  'Dairy',
  'Medicine',
  'Household',
  'Beverages',
  'Personal Care',
];

export const STORAGE_ZONES: StorageZone[] = [
  'Fridge',
  'Freezer',
  'Pantry',
  'Medicine Cabinet',
  'Bathroom',
  'Other',
];

export function defaultZoneForCategory(category: Category): StorageZone {
  switch (category) {
    case 'Dairy':
      return 'Fridge';
    case 'Medicine':
      return 'Medicine Cabinet';
    case 'Household':
    case 'Personal Care':
      return 'Bathroom';
    case 'Beverages':
    case 'Grocery':
    default:
      return 'Pantry';
  }
}

export function getZoneEmoji(zone: StorageZone): string {
  switch (zone) {
    case 'Fridge':
      return '❄️';
    case 'Freezer':
      return '🧊';
    case 'Pantry':
      return '🗄️';
    case 'Medicine Cabinet':
      return '⚕️';
    case 'Bathroom':
      return '🚿';
    default:
      return '📍';
  }
}

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; locale: string; label: string }> = {
  USD: { symbol: '$', locale: 'en-US', label: 'US Dollar ($)' },
  INR: { symbol: '₹', locale: 'en-IN', label: 'Indian Rupee (₹)' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'Euro (€)' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'British Pound (£)' },
};

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const meta = CURRENCY_META[currency] ?? CURRENCY_META.USD;
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount || 0);
  } catch {
    return `${meta.symbol}${(amount || 0).toFixed(2)}`;
  }
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDaysRemaining(days: number | null): string {
  if (days === null || days === undefined) return 'Unknown';
  if (days < -1) return `Expired ${Math.abs(days)}d ago`;
  if (days === -1) return 'Expired yesterday';
  if (days === 0) return 'Expires today';
  if (days === 1) return '1 day left';
  return `${days} days left`;
}

export function getStatusStyles(status: ExpiryStatus) {
  switch (status) {
    case 'safe':
      return {
        label: 'Safe',
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        border: 'border-emerald-200',
        dot: 'bg-emerald-500',
        hex: '#10b981',
      };
    case 'upcoming':
      return {
        label: 'Upcoming',
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        border: 'border-amber-200',
        dot: 'bg-amber-400',
        hex: '#eab308',
      };
    case 'expiring_soon':
      return {
        label: 'Expiring Soon',
        bg: 'bg-orange-50',
        text: 'text-orange-700',
        border: 'border-orange-200',
        dot: 'bg-orange-500',
        hex: '#f97316',
      };
    case 'expired':
    default:
      return {
        label: 'Expired',
        bg: 'bg-red-50',
        text: 'text-red-700',
        border: 'border-red-200',
        dot: 'bg-red-500',
        hex: '#ef4444',
      };
  }
}

export function getCategoryEmoji(category: Category): string {
  switch (category) {
    case 'Grocery':
      return '🛒';
    case 'Dairy':
      return '🥛';
    case 'Medicine':
      return '💊';
    case 'Household':
      return '🧴';
    case 'Beverages':
      return '🧃';
    case 'Personal Care':
      return '✨';
    default:
      return '📦';
  }
}

export function getCategoryTint(category: Category): string {
  switch (category) {
    case 'Grocery':
      return 'from-blue-50 to-indigo-50 text-blue-700';
    case 'Dairy':
      return 'from-cyan-50 to-sky-50 text-sky-700';
    case 'Medicine':
      return 'from-purple-50 to-fuchsia-50 text-purple-700';
    case 'Household':
      return 'from-emerald-50 to-teal-50 text-teal-700';
    case 'Beverages':
      return 'from-amber-50 to-orange-50 text-amber-700';
    case 'Personal Care':
      return 'from-pink-50 to-rose-50 text-rose-700';
    default:
      return 'from-slate-50 to-slate-100 text-slate-700';
  }
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysLocal(days: number): string {
  const now = new Date();
  now.setDate(now.getDate() + days);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
