import { Router } from 'express';
import {
  addShoppingItem,
  clearCheckedShoppingItems,
  deleteShoppingItem,
  listShoppingItems,
  toggleShoppingItem,
} from '../db.js';
import { formatZodError, shoppingItemSchema } from '../utils/validation.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({ items: listShoppingItems() });
});

router.post('/', (req, res) => {
  const parsed = shoppingItemSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  const item = addShoppingItem(parsed.data);
  res.status(201).json({ item });
});

router.patch('/:id/toggle', (req, res) => {
  const updated = toggleShoppingItem(req.params.id);
  if (!updated) return res.status(404).json({ error: 'Shopping item not found' });
  res.json({ item: updated });
});

router.delete('/clear-checked', (_req, res) => {
  const removed = clearCheckedShoppingItems();
  res.json({ ok: true, removed });
});

router.delete('/:id', (req, res) => {
  const deleted = deleteShoppingItem(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Shopping item not found' });
  res.json({ ok: true, id: req.params.id });
});

export default router;
