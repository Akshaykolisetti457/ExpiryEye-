import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { addDaysISO, defaultZoneForCategory, getTodayISO } from './utils/expiry.js';

const DEFAULT_DB_DIR = path.resolve(process.cwd(), 'data');
const DEFAULT_DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(DEFAULT_DB_DIR, 'expiryeye.db');

let dbInstance = null;

function ensureSchema(db) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      storage_zone TEXT NOT NULL DEFAULT 'Pantry',
      quantity REAL NOT NULL DEFAULT 1,
      unit TEXT NOT NULL DEFAULT 'pcs',
      mfg_date TEXT,
      expiry_date TEXT NOT NULL,
      batch_number TEXT,
      estimated_value REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      status_changed_at TEXT,
      notes TEXT DEFAULT '',
      image_url TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_expiry ON products (expiry_date);
    CREATE INDEX IF NOT EXISTS idx_products_status ON products (status);

    CREATE TABLE IF NOT EXISTS shopping_list (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Grocery',
      quantity REAL NOT NULL DEFAULT 1,
      unit TEXT NOT NULL DEFAULT 'pcs',
      is_checked INTEGER NOT NULL DEFAULT 0,
      source_product_id TEXT,
      reason TEXT DEFAULT 'Restock',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      currency TEXT NOT NULL DEFAULT 'USD',
      reminder_days TEXT NOT NULL DEFAULT '[30,7,3,1]',
      browser_notifications INTEGER NOT NULL DEFAULT 0,
      household_name TEXT NOT NULL DEFAULT 'My Household',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notification_states (
      id TEXT PRIMARY KEY,
      is_read INTEGER NOT NULL DEFAULT 0,
      is_dismissed INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
  `);

  // Safe migration for existing SQLite files created before storage_zone existed
  const cols = db.prepare('PRAGMA table_info(products)').all();
  if (!cols.some((c) => c.name === 'storage_zone')) {
    db.exec("ALTER TABLE products ADD COLUMN storage_zone TEXT NOT NULL DEFAULT 'Pantry'");
    db.exec("UPDATE products SET storage_zone = 'Fridge' WHERE id IN ('demo-milk', 'demo-yogurt', 'demo-tomato-sauce')");
    db.exec("UPDATE products SET storage_zone = 'Medicine Cabinet' WHERE category = 'Medicine'");
    db.exec("UPDATE products SET storage_zone = 'Bathroom' WHERE category IN ('Household', 'Personal Care')");
  }
}

function getDemoSeedProducts() {
  const today = getTodayISO();
  const nowIso = new Date().toISOString();

  // Exact 6 active demo products requested by the user
  const active = [
    {
      id: 'demo-milk',
      name: 'Milk',
      category: 'Grocery',
      quantity: 1,
      unit: 'L',
      mfg_date: addDaysISO(-5, today),
      expiry_date: addDaysISO(2, today),
      batch_number: 'MLK-2026-A4',
      estimated_value: 4.5,
      status: 'active',
      status_changed_at: null,
      notes: 'Whole fresh milk – keep refrigerated at 4°C (Demo item)',
      image_url: null,
      is_demo: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-bread',
      name: 'Bread',
      category: 'Grocery',
      quantity: 1,
      unit: 'loaf',
      mfg_date: addDaysISO(-2, today),
      expiry_date: addDaysISO(4, today),
      batch_number: 'BRD-8821',
      estimated_value: 3.75,
      status: 'active',
      status_changed_at: null,
      notes: 'Whole wheat sandwich loaf (Demo item)',
      image_url: null,
      is_demo: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-paracetamol',
      name: 'Paracetamol',
      category: 'Medicine',
      quantity: 10,
      unit: 'tablets',
      mfg_date: addDaysISO(-180, today),
      expiry_date: addDaysISO(90, today),
      batch_number: 'PCM-500-K9',
      estimated_value: 6.2,
      status: 'active',
      status_changed_at: null,
      notes: '500mg strip – consult pharmacist for medical advice (Demo item)',
      image_url: null,
      is_demo: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-tomato-sauce',
      name: 'Tomato Sauce',
      category: 'Grocery',
      quantity: 1,
      unit: 'jar',
      mfg_date: addDaysISO(-45, today),
      expiry_date: addDaysISO(12, today),
      batch_number: 'TMS-401B',
      estimated_value: 5.4,
      status: 'active',
      status_changed_at: null,
      notes: 'Opened jar – refrigerate after opening (Demo item)',
      image_url: null,
      is_demo: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-shampoo',
      name: 'Shampoo',
      category: 'Household',
      quantity: 1,
      unit: 'bottle',
      mfg_date: addDaysISO(-90, today),
      expiry_date: addDaysISO(120, today),
      batch_number: 'SHP-902X',
      estimated_value: 11.5,
      status: 'active',
      status_changed_at: null,
      notes: 'Daily gentle shampoo 400ml (Demo item)',
      image_url: null,
      is_demo: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'demo-yogurt',
      name: 'Yogurt',
      category: 'Dairy',
      quantity: 1,
      unit: 'tub',
      mfg_date: addDaysISO(-14, today),
      expiry_date: addDaysISO(-2, today),
      batch_number: 'YGT-118C',
      estimated_value: 4.9,
      status: 'active',
      status_changed_at: null,
      notes: 'Plain Greek yogurt – past expiry, do not consume (Demo item)',
      image_url: null,
      is_demo: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  // Historical demo consumed/discarded records so Waste Analytics charts are meaningful immediately
  const daysAgoIso = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString();
  };

  const history = [
    {
      id: 'demo-hist-1',
      name: 'Fresh Spinach',
      category: 'Grocery',
      quantity: 1,
      unit: 'pack',
      mfg_date: addDaysISO(-12, today),
      expiry_date: addDaysISO(-5, today),
      batch_number: null,
      estimated_value: 3.5,
      status: 'consumed',
      status_changed_at: daysAgoIso(7),
      notes: 'Consumed before expiry (Demo history)',
      image_url: null,
      is_demo: 1,
      created_at: daysAgoIso(12),
      updated_at: daysAgoIso(7),
    },
    {
      id: 'demo-hist-2',
      name: 'Orange Juice',
      category: 'Beverages',
      quantity: 1,
      unit: 'carton',
      mfg_date: addDaysISO(-40, today),
      expiry_date: addDaysISO(-28, today),
      batch_number: null,
      estimated_value: 5.2,
      status: 'consumed',
      status_changed_at: daysAgoIso(32),
      notes: 'Finished before expiry (Demo history)',
      image_url: null,
      is_demo: 1,
      created_at: daysAgoIso(40),
      updated_at: daysAgoIso(32),
    },
    {
      id: 'demo-hist-3',
      name: 'Paneer Cubes',
      category: 'Dairy',
      quantity: 1,
      unit: 'pack',
      mfg_date: addDaysISO(-52, today),
      expiry_date: addDaysISO(-42, today),
      batch_number: null,
      estimated_value: 4.8,
      status: 'consumed',
      status_changed_at: daysAgoIso(45),
      notes: 'Used in dinner recipe (Demo history)',
      image_url: null,
      is_demo: 1,
      created_at: daysAgoIso(52),
      updated_at: daysAgoIso(45),
    },
    {
      id: 'demo-hist-4',
      name: 'Sourdough Baguette',
      category: 'Grocery',
      quantity: 1,
      unit: 'loaf',
      mfg_date: addDaysISO(-35, today),
      expiry_date: addDaysISO(-31, today),
      batch_number: null,
      estimated_value: 4.1,
      status: 'discarded',
      status_changed_at: daysAgoIso(30),
      notes: 'Discarded after expiry (Demo history)',
      image_url: null,
      is_demo: 1,
      created_at: daysAgoIso(35),
      updated_at: daysAgoIso(30),
    },
    {
      id: 'demo-hist-5',
      name: 'Almond Milk',
      category: 'Dairy',
      quantity: 1,
      unit: 'carton',
      mfg_date: addDaysISO(-75, today),
      expiry_date: addDaysISO(-62, today),
      batch_number: null,
      estimated_value: 4.95,
      status: 'consumed',
      status_changed_at: daysAgoIso(65),
      notes: 'Consumed before expiry (Demo history)',
      image_url: null,
      is_demo: 1,
      created_at: daysAgoIso(75),
      updated_at: daysAgoIso(65),
    },
    {
      id: 'demo-hist-6',
      name: 'Cottage Cheese',
      category: 'Dairy',
      quantity: 1,
      unit: 'tub',
      mfg_date: addDaysISO(-10, today),
      expiry_date: addDaysISO(-3, today),
      batch_number: null,
      estimated_value: 4.25,
      status: 'consumed',
      status_changed_at: daysAgoIso(4),
      notes: 'Used before expiry (Demo history)',
      image_url: null,
      is_demo: 1,
      created_at: daysAgoIso(10),
      updated_at: daysAgoIso(4),
    },
    {
      id: 'demo-hist-7',
      name: 'Berry Jam',
      category: 'Grocery',
      quantity: 1,
      unit: 'jar',
      mfg_date: addDaysISO(-95, today),
      expiry_date: addDaysISO(-70, today),
      batch_number: null,
      estimated_value: 5.5,
      status: 'discarded',
      status_changed_at: daysAgoIso(68),
      notes: 'Discarded after expiry (Demo history)',
      image_url: null,
      is_demo: 1,
      created_at: daysAgoIso(95),
      updated_at: daysAgoIso(68),
    },
  ];

  return [...active, ...history];
}

function seedIfEmpty(db) {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM products').get();
  if (countRow.cnt === 0) {
    insertSeedProducts(db);
  }

  const settingsRow = db.prepare('SELECT id FROM settings WHERE id = 1').get();
  if (!settingsRow) {
    db.prepare(
      `INSERT INTO settings (id, currency, reminder_days, browser_notifications, household_name, updated_at)
       VALUES (1, 'USD', '[30,7,3,1]', 0, 'My Household', ?)`
    ).run(new Date().toISOString());
  }
}

function insertSeedProducts(db) {
  const insert = db.prepare(`
    INSERT INTO products (
      id, name, category, storage_zone, quantity, unit, mfg_date, expiry_date,
      batch_number, estimated_value, status, status_changed_at,
      notes, image_url, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const p of getDemoSeedProducts()) {
    const zone =
      p.id === 'demo-milk' || p.id === 'demo-yogurt' || p.id === 'demo-tomato-sauce'
        ? 'Fridge'
        : defaultZoneForCategory(p.category);
    insert.run(
      p.id, p.name, p.category, zone, p.quantity, p.unit, p.mfg_date, p.expiry_date,
      p.batch_number, p.estimated_value, p.status, p.status_changed_at,
      p.notes, p.image_url, p.is_demo, p.created_at, p.updated_at
    );
  }
}

export function getDb(customPath) {
  if (customPath) {
    const db = new DatabaseSync(customPath);
    ensureSchema(db);
    seedIfEmpty(db);
    return db;
  }
  if (!dbInstance) {
    fs.mkdirSync(path.dirname(DEFAULT_DB_PATH), { recursive: true });
    dbInstance = new DatabaseSync(DEFAULT_DB_PATH);
    ensureSchema(dbInstance);
    seedIfEmpty(dbInstance);
  }
  return dbInstance;
}

export function listAllProducts(db = getDb()) {
  return db.prepare('SELECT * FROM products ORDER BY expiry_date ASC, created_at DESC').all();
}

export function getProductById(id, db = getDb()) {
  return db.prepare('SELECT * FROM products WHERE id = ?').get(id) || null;
}

export function createProduct(data, db = getDb()) {
  const id = `prod-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const zone = data.storageZone || defaultZoneForCategory(data.category);
  db.prepare(`
    INSERT INTO products (
      id, name, category, storage_zone, quantity, unit, mfg_date, expiry_date,
      batch_number, estimated_value, status, status_changed_at,
      notes, image_url, is_demo, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NULL, ?, ?, ?, ?, ?)
  `).run(
    id,
    data.name,
    data.category,
    zone,
    data.quantity,
    data.unit || 'pcs',
    data.mfgDate || null,
    data.expiryDate,
    data.batchNumber || null,
    data.estimatedValue ?? 0,
    data.notes || '',
    data.imageUrl || null,
    data.isDemo ? 1 : 0,
    now,
    now
  );
  return getProductById(id, db);
}

export function updateProduct(id, patch, db = getDb()) {
  const existing = getProductById(id, db);
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextStatus = patch.status ?? existing.status;
  const statusChangedAt =
    patch.status && patch.status !== existing.status
      ? nextStatus === 'active'
        ? null
        : now
      : existing.status_changed_at;

  db.prepare(`
    UPDATE products SET
      name = ?,
      category = ?,
      storage_zone = ?,
      quantity = ?,
      unit = ?,
      mfg_date = ?,
      expiry_date = ?,
      batch_number = ?,
      estimated_value = ?,
      status = ?,
      status_changed_at = ?,
      notes = ?,
      image_url = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    patch.name ?? existing.name,
    patch.category ?? existing.category,
    patch.storageZone ?? existing.storage_zone ?? defaultZoneForCategory(patch.category ?? existing.category),
    patch.quantity ?? existing.quantity,
    patch.unit ?? existing.unit,
    patch.mfgDate !== undefined ? patch.mfgDate : existing.mfg_date,
    patch.expiryDate ?? existing.expiry_date,
    patch.batchNumber !== undefined ? patch.batchNumber : existing.batch_number,
    patch.estimatedValue ?? existing.estimated_value,
    nextStatus,
    statusChangedAt,
    patch.notes !== undefined ? patch.notes : existing.notes,
    patch.imageUrl !== undefined ? patch.imageUrl : existing.image_url,
    now,
    id
  );
  return getProductById(id, db);
}

export function deleteProduct(id, db = getDb()) {
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  return result.changes > 0;
}

export function resetDemoData(db = getDb()) {
  db.exec('DELETE FROM products; DELETE FROM notification_states;');
  insertSeedProducts(db);
  return listAllProducts(db);
}

export function getSettings(db = getDb()) {
  const row = db.prepare('SELECT * FROM settings WHERE id = 1').get();
  if (!row) {
    return {
      currency: 'USD',
      reminderDays: [30, 7, 3, 1],
      browserNotifications: false,
      householdName: 'My Household',
      updatedAt: new Date().toISOString(),
    };
  }
  let reminderDays = [30, 7, 3, 1];
  try {
    const parsed = JSON.parse(row.reminder_days);
    if (Array.isArray(parsed) && parsed.length > 0) reminderDays = parsed;
  } catch {
    // keep default
  }
  return {
    currency: row.currency,
    reminderDays: reminderDays.sort((a, b) => b - a),
    browserNotifications: Boolean(row.browser_notifications),
    householdName: row.household_name,
    updatedAt: row.updated_at,
  };
}

export function updateSettings(patch, db = getDb()) {
  const current = getSettings(db);
  const now = new Date().toISOString();
  const next = {
    currency: patch.currency ?? current.currency,
    reminderDays: patch.reminderDays
      ? [...new Set(patch.reminderDays)].sort((a, b) => b - a)
      : current.reminderDays,
    browserNotifications:
      patch.browserNotifications !== undefined
        ? patch.browserNotifications
        : current.browserNotifications,
    householdName: patch.householdName ?? current.householdName,
  };

  db.prepare(`
    UPDATE settings SET
      currency = ?,
      reminder_days = ?,
      browser_notifications = ?,
      household_name = ?,
      updated_at = ?
    WHERE id = 1
  `).run(
    next.currency,
    JSON.stringify(next.reminderDays),
    next.browserNotifications ? 1 : 0,
    next.householdName,
    now
  );
  return getSettings(db);
}

export function getNotificationStates(db = getDb()) {
  const rows = db.prepare('SELECT * FROM notification_states').all();
  const map = new Map();
  for (const r of rows) {
    map.set(r.id, { isRead: Boolean(r.is_read), isDismissed: Boolean(r.is_dismissed) });
  }
  return map;
}

export function upsertNotificationState(id, { isRead, isDismissed }, db = getDb()) {
  const existing = db.prepare('SELECT * FROM notification_states WHERE id = ?').get(id);
  const now = new Date().toISOString();
  if (existing) {
    db.prepare(`
      UPDATE notification_states SET is_read = ?, is_dismissed = ?, updated_at = ? WHERE id = ?
    `).run(
      isRead !== undefined ? (isRead ? 1 : 0) : existing.is_read,
      isDismissed !== undefined ? (isDismissed ? 1 : 0) : existing.is_dismissed,
      now,
      id
    );
  } else {
    db.prepare(`
      INSERT INTO notification_states (id, is_read, is_dismissed, updated_at) VALUES (?, ?, ?, ?)
    `).run(id, isRead ? 1 : 0, isDismissed ? 1 : 0, now);
  }
}

/* ----- Smart Shopping / Restock List ----- */
function mapShoppingRow(r) {
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    quantity: Number(r.quantity),
    unit: r.unit,
    isChecked: Boolean(r.is_checked),
    sourceProductId: r.source_product_id || null,
    reason: r.reason || 'Restock',
    createdAt: r.created_at,
  };
}

export function listShoppingItems(db = getDb()) {
  return db
    .prepare('SELECT * FROM shopping_list ORDER BY is_checked ASC, created_at DESC')
    .all()
    .map(mapShoppingRow);
}

export function addShoppingItem(data, db = getDb()) {
  const existing = db
    .prepare('SELECT * FROM shopping_list WHERE lower(name) = lower(?) AND is_checked = 0')
    .get(data.name);
  if (existing) {
    return mapShoppingRow(existing);
  }
  const id = `shop-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO shopping_list (id, name, category, quantity, unit, is_checked, source_product_id, reason, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)
  `).run(
    id,
    data.name,
    data.category || 'Grocery',
    data.quantity || 1,
    data.unit || 'pcs',
    data.sourceProductId || null,
    data.reason || 'Restock',
    now
  );
  return mapShoppingRow(db.prepare('SELECT * FROM shopping_list WHERE id = ?').get(id));
}

export function toggleShoppingItem(id, db = getDb()) {
  const existing = db.prepare('SELECT * FROM shopping_list WHERE id = ?').get(id);
  if (!existing) return null;
  const next = existing.is_checked ? 0 : 1;
  db.prepare('UPDATE shopping_list SET is_checked = ? WHERE id = ?').run(next, id);
  return mapShoppingRow(db.prepare('SELECT * FROM shopping_list WHERE id = ?').get(id));
}

export function deleteShoppingItem(id, db = getDb()) {
  return db.prepare('DELETE FROM shopping_list WHERE id = ?').run(id).changes > 0;
}

export function clearCheckedShoppingItems(db = getDb()) {
  return db.prepare('DELETE FROM shopping_list WHERE is_checked = 1').run().changes;
}
