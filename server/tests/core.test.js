import test from 'node:test';
import assert from 'node:assert/strict';
import { addDaysISO, defaultZoneForCategory, diffDaysFromToday, estimateEcoImpact, getExpiryStatus, getTodayISO } from '../utils/expiry.js';
import { parseOcrTextLocally } from '../services/ocrParser.js';
import { buildRecommendations } from '../services/recommendations.js';
import { addShoppingItem, deleteShoppingItem, getDb, listAllProducts, listShoppingItems, toggleShoppingItem } from '../db.js';
import { enrichProduct } from '../utils/expiry.js';

test('expiry status classification matches project specification', () => {
  assert.equal(getExpiryStatus(-2), 'expired');
  assert.equal(getExpiryStatus(-1), 'expired');
  assert.equal(getExpiryStatus(0), 'expiring_soon');
  assert.equal(getExpiryStatus(2), 'expiring_soon');
  assert.equal(getExpiryStatus(7), 'expiring_soon');
  assert.equal(getExpiryStatus(8), 'upcoming');
  assert.equal(getExpiryStatus(12), 'upcoming');
  assert.equal(getExpiryStatus(30), 'upcoming');
  assert.equal(getExpiryStatus(31), 'safe');
  assert.equal(getExpiryStatus(90), 'safe');
});

test('calendar date diff is accurate relative to today', () => {
  const today = getTodayISO();
  assert.equal(diffDaysFromToday(addDaysISO(2, today), today), 2);
  assert.equal(diffDaysFromToday(addDaysISO(-3, today), today), -3);
  assert.equal(diffDaysFromToday(today, today), 0);
});

test('OCR local parser extracts clear product label fields', () => {
  const sample = [
    'Fresh Valley Whole Milk',
    'MFG: 2026-12-20',
    'EXP: 2026-12-28',
    'Batch No: MLK-9921',
  ].join('\n');
  const parsed = parseOcrTextLocally(sample);
  assert.equal(parsed.productName, 'Fresh Valley Whole Milk');
  assert.equal(parsed.mfgDate, '2026-12-20');
  assert.equal(parsed.expiryDate, '2026-12-28');
  assert.equal(parsed.batchNumber, 'MLK-9921');
  assert.equal(parsed.category, 'Dairy');
  assert.equal(parsed.uncertainFields.length, 0);
});

test('OCR local parser never invents missing expiry dates', () => {
  const blurry = 'Mystery Snack Bar\nGreat taste!\nLot AB12\nEXP: ###/##';
  const parsed = parseOcrTextLocally(blurry);
  assert.equal(parsed.expiryDate, null);
  assert.ok(parsed.uncertainFields.includes('expiryDate'));
  assert.ok(parsed.warnings.length > 0);
});

test('OCR local parser detects medicine category and reversed dates warning', () => {
  const med = 'Paracetamol 500mg Tablets\nMFG: 2026-12-20\nEXP: 2026-12-01\nB.No: PCM441';
  const parsed = parseOcrTextLocally(med);
  assert.equal(parsed.category, 'Medicine');
  assert.ok(parsed.uncertainFields.includes('expiryDate'));
  assert.ok(parsed.warnings.some((w) => w.toLowerCase().includes('earlier')));
});

test('recommendations exclude expired food and medicines from consumeFirst and recipes', async () => {
  const today = getTodayISO();
  const sample = [
    enrichProduct({ id: '1', name: 'Milk', category: 'Grocery', quantity: 1, unit: 'L', expiry_date: addDaysISO(2, today), status: 'active', estimated_value: 4.5, is_demo: 1 }, today),
    enrichProduct({ id: '2', name: 'Organic Milk', category: 'Dairy', quantity: 1, unit: 'L', expiry_date: addDaysISO(6, today), status: 'active', estimated_value: 6.0, is_demo: 1 }, today),
    enrichProduct({ id: '3', name: 'Yogurt', category: 'Dairy', quantity: 1, unit: 'tub', expiry_date: addDaysISO(-2, today), status: 'active', estimated_value: 4.9, is_demo: 1 }, today),
    enrichProduct({ id: '4', name: 'Paracetamol', category: 'Medicine', quantity: 10, unit: 'tablets', expiry_date: addDaysISO(90, today), status: 'active', estimated_value: 6.2, is_demo: 1 }, today),
    enrichProduct({ id: '5', name: 'Bread', category: 'Grocery', quantity: 1, unit: 'loaf', expiry_date: addDaysISO(4, today), status: 'active', estimated_value: 3.75, is_demo: 1 }, today),
  ];

  const rec = await buildRecommendations(sample);
  assert.equal(rec.consumeFirst.some((c) => c.product.name === 'Yogurt'), false);
  assert.equal(rec.consumeFirst.some((c) => c.product.name === 'Paracetamol'), false);
  assert.equal(rec.consumeFirst[0].product.name, 'Milk');
  assert.equal(rec.expiredDoNotConsume.length, 1);
  assert.equal(rec.expiredDoNotConsume[0].name, 'Yogurt');
  assert.equal(rec.medicineNotices.length, 1);
  assert.ok(rec.medicineNotices[0].guidance.toLowerCase().includes('pharmacist'));
  assert.ok(rec.recipes.length > 0);
  // Ensure Milk + Bread triggers French toast
  assert.ok(rec.recipes.some((r) => r.title.toLowerCase().includes('french toast')));
});

test('in-memory SQLite seeds the 6 required active demo products', () => {
  const memDb = getDb(':memory:');
  const active = listAllProducts(memDb)
    .map((r) => enrichProduct(r))
    .filter((p) => p.status === 'active');
  assert.equal(active.length, 6);
  const names = active.map((p) => p.name);
  for (const expected of ['Milk', 'Bread', 'Paracetamol', 'Tomato Sauce', 'Shampoo', 'Yogurt']) {
    assert.ok(names.includes(expected), `Missing demo item ${expected}`);
  }
  const yogurt = active.find((p) => p.name === 'Yogurt');
  assert.equal(yogurt.expiryStatus, 'expired');
  const milk = active.find((p) => p.name === 'Milk');
  assert.equal(milk.daysRemaining, 2);
  assert.equal(milk.storageZone, 'Fridge');
});

test('eco impact estimates exclude non-food items and calculate CO2/water savings', () => {
  const eco = estimateEcoImpact([
    { category: 'Dairy', quantity: 1 },
    { category: 'Grocery', quantity: 1 },
    { category: 'Medicine', quantity: 10 },
    { category: 'Household', quantity: 1 },
  ]);
  assert.equal(eco.foodItemsSaved, 2);
  assert.ok(eco.co2KgAvoided > 0);
  assert.ok(eco.waterLitersSaved > 0);
  assert.equal(defaultZoneForCategory('Medicine'), 'Medicine Cabinet');
  assert.equal(defaultZoneForCategory('Dairy'), 'Fridge');
});

test('shopping list CRUD persists and toggles items cleanly', () => {
  const memDb = getDb(':memory:');
  const added = addShoppingItem({ name: 'Whole Milk', category: 'Dairy', quantity: 1, unit: 'L' }, memDb);
  assert.equal(added.isChecked, false);
  const toggled = toggleShoppingItem(added.id, memDb);
  assert.equal(toggled.isChecked, true);
  assert.equal(listShoppingItems(memDb).length, 1);
  assert.equal(deleteShoppingItem(added.id, memDb), true);
  assert.equal(listShoppingItems(memDb).length, 0);
});
