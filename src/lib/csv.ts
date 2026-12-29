import type { CurrencyCode, Product } from '../types';
import { formatDaysRemaining } from './expiry';

/**
 * Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
 * and apply standard RFC 4180 CSV quoting.
 */
function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportProductsToCsv(
  products: Product[],
  currency: CurrencyCode,
  filenamePrefix = 'expiryeye-inventory'
): number {
  if (products.length === 0) return 0;

  const headers = [
    'Name',
    'Category',
    'Storage Zone',
    'Quantity',
    'Unit',
    'MFG Date',
    'Expiry Date',
    'Expiry Status',
    'Days Remaining',
    'Inventory Status',
    'Batch Number',
    `Estimated Value (${currency})`,
    'Demo Item',
    'Notes',
  ];

  const rows = products.map((p) => [
    p.name,
    p.category,
    p.storageZone,
    p.quantity,
    p.unit,
    p.mfgDate ?? '',
    p.expiryDate,
    p.expiryStatusLabel,
    p.status === 'active' ? formatDaysRemaining(p.daysRemaining) : p.status,
    p.status,
    p.batchNumber ?? '',
    p.estimatedValue.toFixed(2),
    p.isDemo ? 'Yes' : 'No',
    p.notes ?? '',
  ]);

  const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`; // BOM for clean Excel UTF-8 opening

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}-${dateStamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return products.length;
}
