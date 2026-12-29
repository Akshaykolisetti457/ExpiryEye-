/**
 * Shared dynamic expiry calculation helpers.
 * All date comparisons are done in local calendar days (YYYY-MM-DD)
 * so timezone offsets never shift an expiry date unexpectedly.
 */

export const CATEGORIES = [
  'Grocery',
  'Dairy',
  'Medicine',
  'Household',
  'Beverages',
  'Personal Care',
];

export const STORAGE_ZONES = [
  'Fridge',
  'Freezer',
  'Pantry',
  'Medicine Cabinet',
  'Bathroom',
  'Other',
];

export const FOOD_CATEGORIES = new Set(['Grocery', 'Dairy', 'Beverages']);

export function defaultZoneForCategory(category) {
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

/**
 * Rough illustrative lifecycle footprint estimates per consumed food unit
 * (FAO / Poore & Nemecek midpoint order-of-magnitude averages).
 * Strictly labeled as ESTIMATES in the UI.
 */
const ECO_FACTORS = {
  Dairy: { co2KgPerUnit: 1.9, waterLitersPerUnit: 650 },
  Grocery: { co2KgPerUnit: 0.9, waterLitersPerUnit: 320 },
  Beverages: { co2KgPerUnit: 0.6, waterLitersPerUnit: 210 },
};

export function estimateItemEcoSaving(category, quantity = 1) {
  const factor = ECO_FACTORS[category];
  if (!factor) return { co2Kg: 0, waterLiters: 0 };
  // Clamp unreasonable single-item quantities (e.g. 500g entered as 500) to keep estimates sensible
  const effectiveQty = Math.min(Math.max(Number(quantity) || 1, 0.25), 5);
  return {
    co2Kg: Number((factor.co2KgPerUnit * effectiveQty).toFixed(2)),
    waterLiters: Math.round(factor.waterLitersPerUnit * effectiveQty),
  };
}

export function estimateEcoImpact(consumedProducts) {
  let co2KgAvoided = 0;
  let waterLitersSaved = 0;
  let foodItemsSaved = 0;

  for (const p of consumedProducts) {
    if (!FOOD_CATEGORIES.has(p.category)) continue;
    const item = estimateItemEcoSaving(p.category, p.quantity);
    co2KgAvoided += item.co2Kg;
    waterLitersSaved += item.waterLiters;
    foodItemsSaved += 1;
  }

  return {
    co2KgAvoided: Number(co2KgAvoided.toFixed(1)),
    waterLitersSaved: Math.round(waterLitersSaved),
    foodItemsSaved,
    // ~0.192 kg CO2e per average passenger car km
    equivalentCarKm: Number((co2KgAvoided / 0.192).toFixed(1)),
    // ~9 liters per minute of a standard shower
    equivalentShowerMinutes: Math.round(waterLitersSaved / 9),
  };
}

/**
 * Return today's local date as YYYY-MM-DD.
 */
export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Add `days` to a YYYY-MM-DD date string (or today if omitted).
 */
export function addDaysISO(days, baseISO = getTodayISO()) {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const ry = dt.getFullYear();
  const rm = String(dt.getMonth() + 1).padStart(2, '0');
  const rd = String(dt.getDate()).padStart(2, '0');
  return `${ry}-${rm}-${rd}`;
}

/**
 * Signed integer difference in calendar days: targetISO - referenceISO.
 * Negative => already expired. 0 => expires today.
 */
export function diffDaysFromToday(expiryISO, referenceISO = getTodayISO()) {
  if (!expiryISO || !/^\d{4}-\d{2}-\d{2}$/.test(expiryISO)) return null;
  const [ey, em, ed] = expiryISO.split('-').map(Number);
  const [ry, rm, rd] = referenceISO.split('-').map(Number);
  const expUtc = Date.UTC(ey, em - 1, ed);
  const refUtc = Date.UTC(ry, rm - 1, rd);
  return Math.round((expUtc - refUtc) / 86_400_000);
}

/**
 * Classify expiry status strictly per project rules:
 * - Expired: Expiry date has passed (daysRemaining < 0)
 * - Expiring Soon: Within 7 days (0 <= daysRemaining <= 7)
 * - Upcoming: Within 30 days (8 <= daysRemaining <= 30)
 * - Safe: More than 30 days remaining (daysRemaining > 30)
 */
export function getExpiryStatus(daysRemaining) {
  if (daysRemaining === null || daysRemaining === undefined) return 'upcoming';
  if (daysRemaining < 0) return 'expired';
  if (daysRemaining <= 7) return 'expiring_soon';
  if (daysRemaining <= 30) return 'upcoming';
  return 'safe';
}

export function getExpiryStatusLabel(status) {
  switch (status) {
    case 'expired':
      return 'Expired';
    case 'expiring_soon':
      return 'Expiring Soon';
    case 'upcoming':
      return 'Upcoming';
    case 'safe':
    default:
      return 'Safe';
  }
}

export function enrichProduct(row, referenceISO = getTodayISO()) {
  const daysRemaining = diffDaysFromToday(row.expiry_date, referenceISO);
  const expiryStatus = getExpiryStatus(daysRemaining);
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    storageZone: row.storage_zone || defaultZoneForCategory(row.category),
    quantity: Number(row.quantity),
    unit: row.unit,
    mfgDate: row.mfg_date || null,
    expiryDate: row.expiry_date,
    batchNumber: row.batch_number || null,
    estimatedValue: Number(row.estimated_value ?? 0),
    status: row.status,
    statusChangedAt: row.status_changed_at || null,
    notes: row.notes || '',
    imageUrl: row.image_url || null,
    isDemo: Boolean(row.is_demo),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    daysRemaining,
    expiryStatus,
    expiryStatusLabel: getExpiryStatusLabel(expiryStatus),
    isMedicine: row.category === 'Medicine',
    isExpired: daysRemaining !== null && daysRemaining < 0,
  };
}
