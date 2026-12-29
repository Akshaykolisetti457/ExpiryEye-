import { Eye } from 'lucide-react';

interface LogoProps {
  compact?: boolean;
  darkText?: boolean;
}

export function Logo({ compact = false, darkText = true }: LogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="gradient-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-md shadow-indigo-500/25">
        <Eye className="h-5 w-5" strokeWidth={2.2} />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div
            className={`font-display text-lg font-extrabold tracking-tight ${
              darkText ? 'text-slate-900' : 'text-white'
            }`}
          >
            Expiry<span className={darkText ? 'gradient-brand-text' : 'text-indigo-200'}>Eye</span>
          </div>
          <div className={`text-[10px] font-semibold uppercase tracking-wider ${darkText ? 'text-slate-400' : 'text-indigo-200/80'}`}>
            Smart Tracker
          </div>
        </div>
      )}
    </div>
  );
}
