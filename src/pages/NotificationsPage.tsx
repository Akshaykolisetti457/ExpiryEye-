import { useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCheck,
  X,
  AlertOctagon,
  AlertTriangle,
  Clock,
  ShieldAlert,
  Send,
} from 'lucide-react';
import type { AppNotification, NotificationsResponse } from '../types';
import { formatDateShort, formatDaysRemaining } from '../lib/expiry';
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  sendBrowserNotification,
} from '../lib/notifications';

interface NotificationsPageProps {
  data: NotificationsResponse | null;
  onMarkRead: (id: string) => Promise<void>;
  onDismiss: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function NotificationsPage({
  data,
  onMarkRead,
  onDismiss,
  onMarkAllRead,
  onNotify,
}: NotificationsPageProps) {
  const [permission, setPermission] = useState(() => getBrowserNotificationPermission());

  const handleEnableBrowser = async () => {
    const result = await requestBrowserNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      sendBrowserNotification(
        'ExpiryEye Alerts Enabled',
        'You will now receive browser reminders for expiring and expired products.',
        'expiryeye-welcome'
      );
      onNotify('success', 'Browser notifications enabled!');
    } else if (result === 'denied') {
      onNotify('error', 'Browser notifications were blocked. Enable them in your browser site settings.');
    } else {
      onNotify('info', 'Browser notifications are not supported in this environment.');
    }
  };

  const handleTestNotification = () => {
    const first = data?.notifications[0];
    const ok = sendBrowserNotification(
      first ? first.title : 'ExpiryEye Test Alert',
      first ? first.message : 'Smart expiry reminders are working properly!',
      'expiryeye-test'
    );
    if (ok) {
      onNotify('success', 'Test browser notification sent!');
    } else {
      onNotify('error', 'Please grant browser notification permission first.');
    }
  };

  const severityStyles = (n: AppNotification) => {
    switch (n.severity) {
      case 'critical':
        return {
          border: 'border-red-200',
          bg: n.isRead ? 'bg-white' : 'bg-red-50/70',
          badge: 'bg-red-100 text-red-700',
          icon: AlertOctagon,
          iconCls: 'text-red-600',
        };
      case 'urgent':
      case 'high':
        return {
          border: 'border-orange-200',
          bg: n.isRead ? 'bg-white' : 'bg-orange-50/70',
          badge: 'bg-orange-100 text-orange-700',
          icon: AlertTriangle,
          iconCls: 'text-orange-600',
        };
      case 'warning':
      default:
        return {
          border: 'border-amber-200',
          bg: n.isRead ? 'bg-white' : 'bg-amber-50/60',
          badge: 'bg-amber-100 text-amber-800',
          icon: Clock,
          iconCls: 'text-amber-600',
        };
    }
  };

  const notifications = data?.notifications ?? [];

  return (
    <div className="space-y-6">
      {/* Browser Notifications Card */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <div className="gradient-brand flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md">
            <BellRing className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Browser Push Notifications</h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Active reminder windows:{' '}
              <strong>{(data?.thresholds ?? [30, 7, 3, 1]).map((d) => `${d}d`).join(', ')}</strong>{' '}
              before expiry + expired alerts.
            </p>
            <p className="mt-1 text-[11px] font-semibold text-slate-500">
              Status:{' '}
              <span
                className={
                  permission === 'granted'
                    ? 'text-emerald-600'
                    : permission === 'denied'
                    ? 'text-red-600'
                    : 'text-amber-600'
                }
              >
                {permission === 'granted'
                  ? 'Granted'
                  : permission === 'denied'
                  ? 'Blocked by browser'
                  : permission === 'unsupported'
                  ? 'Not supported in this browser'
                  : 'Permission not requested yet'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {permission === 'granted' ? (
            <button
              type="button"
              onClick={handleTestNotification}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
            >
              <Send className="h-3.5 w-3.5" />
              Send Test Alert
            </button>
          ) : (
            <button
              type="button"
              onClick={handleEnableBrowser}
              disabled={permission === 'unsupported'}
              className="gradient-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              <Bell className="h-3.5 w-3.5" />
              Enable Browser Alerts
            </button>
          )}
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </button>
          )}
        </div>
      </div>

      {/* Notifications List */}
      <section className="space-y-3">
        {notifications.length === 0 ? (
          <div className="card-surface flex flex-col items-center justify-center py-14 text-center">
            <Bell className="h-10 w-10 text-emerald-500" />
            <h3 className="mt-3 text-base font-bold text-slate-800">All caught up!</h3>
            <p className="mt-1 text-xs text-slate-500">
              No active expiry reminders right now.
            </p>
          </div>
        ) : (
          notifications.map((n) => {
            const st = severityStyles(n);
            const Icon = st.icon;
            return (
              <div
                key={n.id}
                className={`flex flex-wrap items-start justify-between gap-4 rounded-2xl border p-4 shadow-xs transition ${st.border} ${st.bg}`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className={`mt-0.5 shrink-0 ${st.iconCls}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{n.title}</h3>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${st.badge}`}>
                        {n.tier === 'expired' ? 'Expired' : `${n.tier} reminder`}
                      </span>
                      {n.isMedicine && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-700">
                          <ShieldAlert className="h-3 w-3" /> Medicine
                        </span>
                      )}
                      {!n.isRead && (
                        <span className="h-2 w-2 rounded-full bg-indigo-600" title="Unread" />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-700">{n.message}</p>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      {n.category} · {formatDaysRemaining(n.daysRemaining)} · Expiry: {formatDateShort(n.expiryDate)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDismiss(n.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
                    title="Dismiss alert"
                    aria-label="Dismiss alert"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
