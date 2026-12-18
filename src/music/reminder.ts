export const REMINDER_TAG = 'klaeff-daily-reminder';
const LAST_NOTIFIED_KEY = 'clef-reminder-last-v1';

export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseReminderTime(time: string): { hours: number; minutes: number } {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) return { hours: 9, minutes: 0 };
  return { hours: Number(match[1]), minutes: Number(match[2]) };
}

export function formatReminderTime(time: string): string {
  const { hours, minutes } = parseReminderTime(time);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

// The next time the chosen clock time comes around.
export function nextReminderAt(time: string, now: Date = new Date()): Date {
  const { hours, minutes } = parseReminderTime(time);
  const next = new Date(now);
  next.setHours(hours, minutes, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next;
}

// True when the chosen time has passed today and no reminder went out today.
export function isReminderDue(time: string, lastDate: string | null, now: Date = new Date()): boolean {
  if (lastDate === localDateKey(now)) return false;
  const { hours, minutes } = parseReminderTime(time);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return nowMinutes >= hours * 60 + minutes;
}

export function getReminderLastDate(): string | null {
  try {
    return window.localStorage.getItem(LAST_NOTIFIED_KEY);
  } catch {
    return null;
  }
}

export function setReminderLastDate(date: Date = new Date()) {
  const key = localDateKey(date);
  try {
    window.localStorage.setItem(LAST_NOTIFIED_KEY, key);
  } catch {
    // Storage can be unavailable.
  }
  void markReminderShownInWorker(key);
}

export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function notificationPermission(): NotificationPermission | 'unsupported' {
  if (!notificationsSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestReminderPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

interface PeriodicSyncLike {
  register(tag: string, options: { minInterval: number }): Promise<void>;
  unregister(tag: string): Promise<void>;
}

// Wait briefly for the service worker to become active. On a first visit the
// app effect can run before the worker finishes installing.
async function getReminderRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  const existing = await navigator.serviceWorker.getRegistration();
  if (existing?.active) return existing;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (registration: ServiceWorkerRegistration | null) => {
      if (settled) return;
      settled = true;
      resolve(registration);
    };
    const timer = window.setTimeout(() => finish(existing ?? null), 4000);
    navigator.serviceWorker.ready
      .then((registration) => {
        window.clearTimeout(timer);
        finish(registration);
      })
      .catch(() => {
        window.clearTimeout(timer);
        finish(existing ?? null);
      });
  });
}

async function markReminderShownInWorker(dateKey: string): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registration = await getReminderRegistration();
    const worker = registration?.active ?? registration?.waiting ?? registration?.installing;
    worker?.postMessage({ type: 'REMINDER_SHOWN', date: dateKey });
  } catch {
    // The page still remembers the last date in localStorage.
  }
}

// Tell the service worker the reminder settings and ask for periodic background
// checks where the browser supports them. This lets an installed PWA notify
// when the app is closed on supporting browsers.
export async function syncReminder(enabled: boolean, time: string): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  try {
    const registration = await getReminderRegistration();
    if (!registration) return;
    const worker = registration.active ?? registration.waiting ?? registration.installing;
    worker?.postMessage({ type: 'SET_REMINDER', enabled, time: formatReminderTime(time) });

    const periodic = (registration as ServiceWorkerRegistration & { periodicSync?: PeriodicSyncLike })
      .periodicSync;
    if (periodic) {
      try {
        if (enabled) {
          await periodic.register(REMINDER_TAG, { minInterval: 12 * 60 * 60 * 1000 });
        } else {
          await periodic.unregister(REMINDER_TAG);
        }
      } catch {
        // Periodic background sync needs an installed app and permission.
      }
    }
    if (!enabled) {
      const shown = await registration.getNotifications({ tag: REMINDER_TAG });
      shown.forEach((notification) => notification.close());
    }
  } catch {
    // The reminder falls back to page timers.
  }
}

export async function showReminderNotification(): Promise<boolean> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false;
  const icon = new URL('icons/icon-192.png', document.baseURI).href;
  const url = new URL('./', document.baseURI).href;
  const options: NotificationOptions = {
    body: 'Time to practice. A short session keeps your reading sharp.',
    icon,
    badge: icon,
    tag: REMINDER_TAG,
    data: { url },
  };
  try {
    const registration = await getReminderRegistration();
    if (registration?.active) {
      await registration.showNotification('Klæff — time to practice', options);
      return true;
    }
    // iOS and Android home-screen apps only show notifications through the
    // service worker. This fallback is for browsers without an active worker.
    new Notification('Klæff — time to practice', options);
    return true;
  } catch {
    return false;
  }
}
