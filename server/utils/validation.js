import { z } from 'zod';
import { CATEGORIES, STORAGE_ZONES } from './expiry.js';

const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine((val) => {
    const [y, m, d] = val.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    );
  }, 'Invalid calendar date');

const safeImageSchema = z
  .string()
  .max(3_000_000, 'Image payload is too large (max ~2MB)')
  .refine(
    (val) =>
      val === '' ||
      val.startsWith('data:image/jpeg;base64,') ||
      val.startsWith('data:image/png;base64,') ||
      val.startsWith('data:image/webp;base64,') ||
      /^https?:\/\//i.test(val),
    'Image must be a valid data URL (JPEG/PNG/WebP) or http(s) URL'
  )
  .nullable()
  .optional();

export const createProductSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required').max(120),
  category: z.enum(CATEGORIES),
  storageZone: z.enum(STORAGE_ZONES).optional(),
  quantity: z.coerce.number().positive('Quantity must be greater than 0').max(10000),
  unit: z.string().trim().min(1).max(24).default('pcs'),
  mfgDate: isoDateSchema.nullable().optional().or(z.literal('')),
  expiryDate: isoDateSchema,
  batchNumber: z.string().trim().max(64).nullable().optional().or(z.literal('')),
  estimatedValue: z.coerce.number().min(0).max(100000).default(0),
  notes: z.string().trim().max(500).optional().default(''),
  imageUrl: safeImageSchema,
  isDemo: z.boolean().optional().default(false),
});

export const updateProductSchema = createProductSchema.partial().extend({
  status: z.enum(['active', 'consumed', 'discarded']).optional(),
});

export const statusUpdateSchema = z.object({
  status: z.enum(['active', 'consumed', 'discarded']),
});

export const extractLabelSchema = z.object({
  ocrText: z.string().trim().min(1, 'OCR text is required').max(15000),
  imageBase64: z
    .string()
    .max(4_500_000)
    .optional()
    .nullable(),
  imageMimeType: z
    .enum(['image/jpeg', 'image/png', 'image/webp'])
    .optional()
    .default('image/jpeg'),
});

export const settingsSchema = z.object({
  currency: z.enum(['USD', 'INR', 'EUR', 'GBP']).optional(),
  reminderDays: z
    .array(z.number().int().min(1).max(90))
    .min(1)
    .max(6)
    .optional(),
  browserNotifications: z.boolean().optional(),
  householdName: z.string().trim().min(1).max(80).optional(),
});

export const shoppingItemSchema = z.object({
  name: z.string().trim().min(1, 'Item name is required').max(120),
  category: z.enum(CATEGORIES).default('Grocery'),
  quantity: z.coerce.number().positive().max(1000).default(1),
  unit: z.string().trim().min(1).max(24).default('pcs'),
  sourceProductId: z.string().max(120).nullable().optional(),
  reason: z.string().trim().max(160).optional().default('Restock'),
});

export function normalizeOptionalString(val) {
  if (val === undefined) return undefined;
  if (val === null) return null;
  const trimmed = String(val).trim();
  return trimmed === '' ? null : trimmed;
}

export function formatZodError(error) {
  return error.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; ');
}
