import { useEffect, useState } from 'react';
import { Save, RotateCcw, Database, Sparkles, ShieldCheck, Loader2, Palette, Sun, Moon } from 'lucide-react';
import type { AccentTheme, AiModeInfo, AppSettings, CurrencyCode, ThemeMode } from '../types';
import { CURRENCY_META } from '../lib/expiry';
import { ACCENT_PRESETS } from '../lib/theme';

interface SettingsPageProps {
  settings: AppSettings | null;
  aiMode: AiModeInfo | null;
  databaseInfo: string;
  themeMode: ThemeMode;
  accentTheme: AccentTheme;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeAccentTheme: (accent: AccentTheme) => void;
  onSaveSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onRequestResetDemo: () => void;
}

const THRESHOLD_OPTIONS = [30, 14, 7, 3, 1];

export function SettingsPage({
  settings,
  aiMode,
  databaseInfo,
  themeMode,
  accentTheme,
  onChangeThemeMode,
  onChangeAccentTheme,
  onSaveSettings,
  onRequestResetDemo,
}: SettingsPageProps) {
  const [householdName, setHouseholdName] = useState('My Household');
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [reminderDays, setReminderDays] = useState<number[]>([30, 7, 3, 1]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setHouseholdName(settings.householdName);
    setCurrency(settings.currency);
    setReminderDays(settings.reminderDays);
  }, [settings]);

  const toggleDay = (d: number) => {
    setReminderDays((prev) => {
      if (prev.includes(d)) {
        return prev.length > 1 ? prev.filter((x) => x !== d) : prev;
      }
      return [...prev, d].sort((a, b) => b - a);
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        householdName: householdName.trim() || 'My Household',
        currency,
        reminderDays,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form onSubmit={handleSave} className="card-surface space-y-5 p-6 lg:col-span-7">
        <div className="border-b border-slate-100 pb-3.5">
          <h2 className="text-base font-bold text-slate-900">Preferences</h2>
          <p className="text-xs text-slate-500">
            Changes persist automatically in the backend database.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Household / Space Name
          </label>
          <input
            type="text"
            value={householdName}
            onChange={(e) => setHouseholdName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Display Currency
          </label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          >
            {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCY_META[code].label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-700">
            Expiry Reminder Thresholds (Days Before Expiry)
          </label>
          <div className="flex flex-wrap gap-2">
            {THRESHOLD_OPTIONS.map((d) => {
              const active = reminderDays.includes(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? 'gradient-brand border-transparent text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {d} {d === 1 ? 'day' : 'days'}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            Expired product alerts are always enabled for safety.
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="gradient-brand inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:opacity-95 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Settings
          </button>
        </div>

        {/* Appearance & Themes */}
        <div className="space-y-4 border-t border-slate-100 pt-5">
          <div className="flex items-center gap-2">
            <Palette className="h-4.5 w-4.5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Appearance &amp; Theme Presets</h3>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onChangeThemeMode('light')}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                themeMode === 'light'
                  ? 'gradient-brand border-transparent text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Sun className="h-4 w-4" />
              Light Mode
            </button>
            <button
              type="button"
              onClick={() => onChangeThemeMode('dark')}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                themeMode === 'dark'
                  ? 'gradient-brand border-transparent text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Moon className="h-4 w-4" />
              Dark Mode
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {ACCENT_PRESETS.map((preset) => {
              const active = accentTheme === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeAccentTheme(preset.id)}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? 'border-indigo-500 ring-2 ring-indigo-200'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div
                    className="h-5 w-full rounded-lg"
                    style={{ backgroundImage: preset.swatch }}
                  />
                  <p className="mt-2 text-xs font-bold text-slate-900">{preset.label}</p>
                  <p className="text-[10px] text-slate-500">{preset.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      </form>

      <div className="space-y-6 lg:col-span-5">
        <section className="card-surface space-y-3 p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">AI &amp; Backend Status</h3>
          </div>

          <div className="space-y-2.5 rounded-xl bg-slate-50 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">AI Provider</span>
              <span className="font-bold text-slate-900">
                {aiMode?.geminiEnabled ? 'Google Gemini API' : 'Smart Local Fallback'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Model / Engine</span>
              <span className="font-semibold text-slate-700">{aiMode?.model || '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Database</span>
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                <Database className="h-3.5 w-3.5 text-emerald-600" />
                {databaseInfo || 'SQLite'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">API Key Security</span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Server-side .env only
              </span>
            </div>
          </div>

          {!aiMode?.geminiEnabled && (
            <p className="text-[11px] leading-relaxed text-slate-500">
              To enable live Gemini extraction and recipe generation, set <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-slate-700">GEMINI_API_KEY</code> in your server <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-slate-700">.env</code> file and restart the server. Keys are never bundled into frontend code.
            </p>
          )}
        </section>

        <section className="card-surface p-6">
          <h3 className="text-sm font-bold text-slate-900">Demo Data Management</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Restore the initial hackathon demo dataset (Milk, Bread, Paracetamol, Tomato Sauce, Shampoo, expired Yogurt, and sample waste history).
          </p>
          <button
            type="button"
            onClick={onRequestResetDemo}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Demo Data
          </button>
        </section>
      </div>
    </div>
  );
}
