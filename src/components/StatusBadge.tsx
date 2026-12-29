import type { ExpiryStatus } from '../types';
import { getStatusStyles } from '../lib/expiry';

interface StatusBadgeProps {
  status: ExpiryStatus;
  size?: 'sm' | 'md';
  label?: string;
}

export function StatusBadge({ status, size = 'sm', label }: StatusBadgeProps) {
  const styles = getStatusStyles(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${
        styles.bg
      } ${styles.text} ${styles.border} ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      {label || styles.label}
    </span>
  );
}
