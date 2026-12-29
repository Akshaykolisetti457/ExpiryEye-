import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getProductById,
  listAllProducts,
  resetDemoData,
  updateProduct,
} from '../db.js';
import { enrichProduct } from '../utils/expiry.js';
import {
  createProductSchema,
  formatZodError,
  normalizeOptionalString,
  statusUpdateSchema,
  updateProductSchema,
} from '../utils/validation.js';

const router = Router();

router.get('/', (req, res) => {
  const statusFilter = req.query.status; // 'active' | 'consumed' | 'discarded' | 'all'
  const category = req.query.category;
  const search = String(req.query.search || '').trim().toLowerCase();
  const sort = String(req.query.sort || 'expiry_asc');

  let items = listAllProducts().map((row) => enrichProduct(row));

  if (statusFilter && statusFilter !== 'all') {
    items = items.filter((p) => p.status === statusFilter);
  }
  if (category && category !== 'All') {
    items = items.filter((p) => p.category === category);
  }
  if (search) {
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.category.toLowerCase().includes(search) ||
        (p.batchNumber && p.batchNumber.toLowerCase().includes(search)) ||
        (p.notes && p.notes.toLowerCase().includes(search))
    );
  }

  switch (sort) {
    case 'expiry_desc':
      items.sort((a, b) => (b.expiryDate || '').localeCompare(a.expiryDate || ''));
      break;
    case 'name_asc':
      items.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'value_desc':
      items.sort((a, b) => b.estimatedValue - a.estimatedValue);
      break;
    case 'expiry_asc':
    default:
      items.sort((a, b) => (a.expiryDate || '').localeCompare(b.expiryDate || ''));
      break;
  }

  res.json({ products: items });
});

router.get('/:id', (req, res) => {
  const row = getProductById(req.params.id);
  if (!row) return res.status(404).json({ error: 'Product not found' });
  res.json({ product: enrichProduct(row) });
});

router.post('/', (req, res) => {
  const parsed = createProductSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  const d = parsed.data;
  if (d.mfgDate && d.expiryDate && d.expiryDate < d.mfgDate) {
    return res.status(400).json({
      error: 'Expiry date cannot be earlier than the manufacturing date.',
    });
  }

  const created = createProduct({
    ...d,
    mfgDate: normalizeOptionalString(d.mfgDate),
    batchNumber: normalizeOptionalString(d.batchNumber),
    imageUrl: normalizeOptionalString(d.imageUrl),
  });
  res.status(201).json({ product: enrichProduct(created) });
});

router.put('/:id', (req, res) => {
  const existing = getProductById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });

  const parsed = updateProductSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  const d = parsed.data;
  const nextMfg = d.mfgDate !== undefined ? normalizeOptionalString(d.mfgDate) : existing.mfg_date;
  const nextExp = d.expiryDate ?? existing.expiry_date;
  if (nextMfg && nextExp && nextExp < nextMfg) {
    return res.status(400).json({
      error: 'Expiry date cannot be earlier than the manufacturing date.',
    });
  }

  const updated = updateProduct(req.params.id, {
    ...d,
    mfgDate: d.mfgDate !== undefined ? nextMfg : undefined,
    batchNumber: d.batchNumber !== undefined ? normalizeOptionalString(d.batchNumber) : undefined,
    imageUrl: d.imageUrl !== undefined ? normalizeOptionalString(d.imageUrl) : undefined,
  });
  res.json({ product: enrichProduct(updated) });
});

router.patch('/:id/status', (req, res) => {
  const parsed = statusUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  const updated = updateProduct(req.params.id, { status: parsed.data.status });
  if (!updated) return res.status(404).json({ error: 'Product not found' });
  res.json({ product: enrichProduct(updated) });
});

router.delete('/:id', (req, res) => {
  const deleted = deleteProduct(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Product not found' });
  res.json({ ok: true, id: req.params.id });
});

router.post('/reset-demo', (_req, res) => {
  const items = resetDemoData().map((row) => enrichProduct(row));
  res.json({ products: items });
});

export default router;
