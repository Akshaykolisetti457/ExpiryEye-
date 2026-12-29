import type { AppNotification } from '../types';

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  return Notification.requestPermission();
}

export function sendBrowserNotification(title: string, body: string, tag?: string): boolean {
  if (!isBrowserNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }
  try {
    new Notification(title, {
      body,
      tag: tag || 'expiryeye-alert',
      icon: undefined,
    });
    return true;
  } catch {
    return false;
  }
}

export function notifyUrgentItemsOnce(notifications: AppNotification[]): number {
  if (!isBrowserNotificationSupported() || Notification.permission !== 'granted') return 0;

  const urgent = notifications.filter(
    (n) => !n.isRead && (n.severity === 'critical' || n.severity === 'urgent' || n.severity === 'high')
  );
  if (urgent.length === 0) return 0;

  const key = `expiryeye_notified_${new Date().toISOString().slice(0, 10)}`;
  let alreadySent: string[] = [];
  try {
    alreadySent = JSON.parse(sessionStorage.getItem(key) || '[]');
  } catch {
    alreadySent = [];
  }

  let sentCount = 0;
  for (const n of urgent.slice(0, 3)) {
    if (alreadySent.includes(n.id)) continue;
    if (sendBrowserNotification(n.title, n.message, n.id)) {
      alreadySent.push(n.id);
      sentCount += 1;
    }
  }

  try {
    sessionStorage.setItem(key, JSON.stringify(alreadySent));
  } catch {
    // ignore storage quota
  }
  return sentCount;
}
