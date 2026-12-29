import { Router } from 'express';
import {
  getNotificationStates,
  getSettings,
  listAllProducts,
  upsertNotificationState,
} from '../db.js';
import { enrichProduct } from '../utils/expiry.js';

const router = Router();

function buildNotifications() {
  const settings = getSettings();
  const thresholds = [...settings.reminderDays].sort((a, b) => a - b); // ascending e.g. [1,3,7,30]
  const stateMap = getNotificationStates();
  const active = listAllProducts()
    .map((row) => enrichProduct(row))
    .filter((p) => p.status === 'active');

  const notifications = [];

  for (const p of active) {
    if (p.daysRemaining === null) continue;

    let tier = null;
    let severity = 'info';
    let title = '';
    let message = '';

    if (p.daysRemaining < 0) {
      tier = 'expired';
      severity = 'critical';
      const daysAgo = Math.abs(p.daysRemaining);
      title = `Expired: ${p.name}`;
      message = p.isMedicine
        ? `${p.name} expired ${daysAgo} day(s) ago. Do not use it — consult a pharmacist for safe disposal.`
        : `${p.name} expired ${daysAgo} day(s) ago. Do not consume — consider marking it discarded.`;
    } else {
      // Match the tightest active reminder threshold >= daysRemaining
      const matched = thresholds.find((t) => p.daysRemaining <= t);
      if (matched !== undefined) {
        tier = `${matched}d`;
        if (matched <= 1 || p.daysRemaining <= 1) {
          severity = 'urgent';
        } else if (matched <= 3 || p.daysRemaining <= 3) {
          severity = 'high';
        } else if (matched <= 7 || p.daysRemaining <= 7) {
          severity = 'warning';
        } else {
          severity = 'info';
        }
        const when = p.daysRemaining === 0 ? 'today' : `in ${p.daysRemaining} day(s)`;
        title = `${matched}-Day Reminder: ${p.name}`;
        message = p.isMedicine
          ? `${p.name} expires ${when} (${p.expiryDate}). Check with a pharmacist if you have questions.`
          : `${p.name} (${p.quantity} ${p.unit}) expires ${when} (${p.expiryDate}). Plan to use it before it goes to waste.`;
      }
    }

    if (!tier) continue;
    const notifId = `${p.id}::${tier}`;
    const state = stateMap.get(notifId) || { isRead: false, isDismissed: false };
    if (state.isDismissed) continue;

    notifications.push({
      id: notifId,
      productId: p.id,
      productName: p.name,
      category: p.category,
      expiryDate: p.expiryDate,
      daysRemaining: p.daysRemaining,
      tier,
      severity,
      title,
      message,
      isMedicine: p.isMedicine,
      isRead: state.isRead,
      isDemo: p.isDemo,
    });
  }

  const severityOrder = { critical: 0, urgent: 1, high: 2, warning: 3, info: 4 };
  notifications.sort(
    (a, b) =>
      (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9) ||
      a.daysRemaining - b.daysRemaining
  );

  return {
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length,
    thresholds: [...settings.reminderDays].sort((a, b) => b - a),
  };
}

router.get('/', (_req, res) => {
  res.json(buildNotifications());
});

router.patch('/:id/read', (req, res) => {
  const id = decodeURIComponent(req.params.id);
  upsertNotificationState(id, { isRead: true });
  res.json({ ok: true, id });
});

router.patch('/:id/dismiss', (req, res) => {
  const id = decodeURIComponent(req.params.id);
  upsertNotificationState(id, { isDismissed: true, isRead: true });
  res.json({ ok: true, id });
});

router.post('/mark-all-read', (_req, res) => {
  const { notifications } = buildNotifications();
  for (const n of notifications) {
    upsertNotificationState(n.id, { isRead: true });
  }
  res.json({ ok: true, count: notifications.length });
});

export default router;
