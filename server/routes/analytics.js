import { Router } from 'express';
import { listAllProducts } from '../db.js';
import { CATEGORIES, enrichProduct, estimateEcoImpact } from '../utils/expiry.js';

const router = Router();

function getMonthKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'short' });
}

router.get('/summary', (_req, res) => {
  const all = listAllProducts().map((row) => enrichProduct(row));
  const active = all.filter((p) => p.status === 'active');
  const consumed = all.filter((p) => p.status === 'consumed');
  const discarded = all.filter((p) => p.status === 'discarded');

  const safeCount = active.filter((p) => p.expiryStatus === 'safe').length;
  const upcomingCount = active.filter((p) => p.expiryStatus === 'upcoming').length;
  const expiringSoonCount = active.filter((p) => p.expiryStatus === 'expiring_soon').length;
  const expiredCount = active.filter((p) => p.expiryStatus === 'expired').length;

  const estimatedMoneySaved = consumed.reduce((sum, p) => sum + Number(p.estimatedValue || 0), 0);
  const estimatedMoneyLost = discarded.reduce((sum, p) => sum + Number(p.estimatedValue || 0), 0);
  const activeValue = active.reduce((sum, p) => sum + Number(p.estimatedValue || 0), 0);
  const valueAtRisk = active
    .filter((p) => p.expiryStatus === 'expiring_soon' || p.expiryStatus === 'expired')
    .reduce((sum, p) => sum + Number(p.estimatedValue || 0), 0);

  const resolvedTotal = consumed.length + discarded.length;
  const wastePreventionRate =
    resolvedTotal > 0 ? Math.round((consumed.length / resolvedTotal) * 100) : 0;

  // Products by category (active inventory)
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    categoryMap.set(cat, 0);
  }
  for (const p of active) {
    categoryMap.set(p.category, (categoryMap.get(p.category) || 0) + 1);
  }
  const productsByCategory = Array.from(categoryMap.entries())
    .map(([category, count]) => ({ category, count }))
    .filter((entry) => entry.count > 0);

  // Expiry trends for the next 6 months (active products by expiry month)
  const now = new Date();
  const futureMonths = [];
  for (let i = 0; i < 6; i++) {
    const dt = new Date(now.getFullYear(), now.getMonth() + i, 1);
    futureMonths.push(getMonthKey(dt));
  }
  const monthlyExpiryMap = new Map(futureMonths.map((k) => [k, { month: formatMonthLabel(k), monthKey: k, count: 0, expired: 0 }]));
  for (const p of active) {
    const key = p.expiryDate.slice(0, 7);
    if (monthlyExpiryMap.has(key)) {
      const bucket = monthlyExpiryMap.get(key);
      bucket.count += 1;
      if (p.isExpired) bucket.expired += 1;
    }
  }
  const monthlyExpiryTrends = Array.from(monthlyExpiryMap.values());

  // Waste reduction over last 4 months (consumed vs discarded)
  const pastMonths = [];
  for (let i = 3; i >= 0; i--) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    pastMonths.push(getMonthKey(dt));
  }
  const monthlyWasteMap = new Map(
    pastMonths.map((k) => [
      k,
      {
        month: formatMonthLabel(k),
        monthKey: k,
        consumed: 0,
        discarded: 0,
        savedValue: 0,
        wastedValue: 0,
      },
    ])
  );

  for (const p of [...consumed, ...discarded]) {
    const refDate = p.statusChangedAt || p.updatedAt || p.expiryDate;
    const key = String(refDate).slice(0, 7);
    if (!monthlyWasteMap.has(key)) continue;
    const bucket = monthlyWasteMap.get(key);
    if (p.status === 'consumed') {
      bucket.consumed += 1;
      bucket.savedValue = Number((bucket.savedValue + Number(p.estimatedValue || 0)).toFixed(2));
    } else {
      bucket.discarded += 1;
      bucket.wastedValue = Number((bucket.wastedValue + Number(p.estimatedValue || 0)).toFixed(2));
    }
  }
  const monthlyWasteReduction = Array.from(monthlyWasteMap.values()).map((b) => {
    const tot = b.consumed + b.discarded;
    return {
      ...b,
      preventionPct: tot > 0 ? Math.round((b.consumed / tot) * 100) : 0,
    };
  });

  const demoCount = active.filter((p) => p.isDemo).length;
  const hasDemoData = all.some((p) => p.isDemo);
  const ecoImpact = estimateEcoImpact(consumed);

  res.json({
    totals: {
      totalTracked: active.length,
      safe: safeCount,
      upcoming: upcomingCount,
      expiringSoon: expiringSoonCount,
      expired: expiredCount,
      consumedCount: consumed.length,
      discardedCount: discarded.length,
      estimatedMoneySaved: Number(estimatedMoneySaved.toFixed(2)),
      estimatedMoneyLost: Number(estimatedMoneyLost.toFixed(2)),
      activeInventoryValue: Number(activeValue.toFixed(2)),
      valueAtRisk: Number(valueAtRisk.toFixed(2)),
      wastePreventionRate,
      demoActiveCount: demoCount,
      hasDemoData,
    },
    ecoImpact,
    charts: {
      productsByCategory,
      monthlyExpiryTrends,
      monthlyWasteReduction,
      statusDistribution: [
        { name: 'Safe (>30d)', value: safeCount, key: 'safe', color: '#10b981' },
        { name: 'Upcoming (8-30d)', value: upcomingCount, key: 'upcoming', color: '#eab308' },
        { name: 'Expiring Soon (≤7d)', value: expiringSoonCount, key: 'expiring_soon', color: '#f97316' },
        { name: 'Expired', value: expiredCount, key: 'expired', color: '#ef4444' },
      ],
    },
    recentHistory: [...consumed, ...discarded]
      .sort((a, b) => String(b.statusChangedAt || b.updatedAt).localeCompare(String(a.statusChangedAt || a.updatedAt)))
      .slice(0, 10),
  });
});

export default router;
