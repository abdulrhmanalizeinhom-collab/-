import { getMessaging, getToken, isSupported, onMessage, type MessagePayload } from 'firebase/messaging';
import { auth, db } from '../firebase';
import type { AsrSchool, CalculationMethodId, CityLocation, PrayerOffsets } from './prayerTimes';

export interface PushServerStatus {
  serverReady: boolean;
  fcmConfigured: boolean;
  webPushConfigured?: boolean;
  vapidConfigured: boolean;
  registeredOnServer: boolean;
  hasFcmToken: boolean;
  hasWebPushSubscription?: boolean;
}

export interface ServerReminderPrefs {
  preferredName?: string;
  prePrayerMinutes?: number;
  ongoingPrayerNotificationEnabled?: boolean;
  adhkarEnabled?: boolean;
  wirdEnabled?: boolean;
  wirdTime?: string;
  fridayKahfEnabled?: boolean;
  sleepWitrEnabled?: boolean;
  sleepWitrTime?: string;
  whiteDaysFastingEnabled?: boolean;
  salawatEnabled?: boolean;
  salawatIntervalMinutes?: number;
  customDhikrPhrases?: string[];
  customDhikrItems?: Array<{
    id: string;
    title: string;
    phrase: string;
    virtue?: string;
  }>;
  prayerOffsets?: PrayerOffsets;
}

export interface OfflineScheduledReminder {
  id: string;
  title: string;
  body: string;
  timestampMs: number;
  tag: string;
  url?: string;
  targetTab?: string;
  targetSurah?: number;
  targetAdhkarCategory?: string;
  targetTreasureSection?: string;
  requireInteraction?: boolean;
  silent?: boolean;
  dhikrTitle?: string;
  dhikrPhrase?: string;
  dhikrVirtue?: string;
  autoPlayType?: 'adhan' | 'pre-prayer' | 'salawat' | 'dhikr';
}

export interface TokenAcquisitionResult {
  token: string | null;
  reason?: 'missing-vapid' | 'unsupported' | 'denied' | 'error';
}

export function isRunningInIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function getOrCreateDeviceId(): string {
  const key = 'alhamdulillah_device_id';
  try {
    const existing = localStorage.getItem(key);
    if (existing && /^[a-zA-Z0-9_-]{4,128}$/.test(existing)) {
      return existing;
    }
    const generated = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(key, generated);
    return generated;
  } catch {
    return `dev_${Date.now().toString(36)}`;
  }
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeStandardWebPush(): Promise<PushSubscriptionJSON | null> {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    getBrowserNotificationPermission() !== 'granted'
  ) {
    return null;
  }

  try {
    const keyRes = await fetch('/api/push/vapid-public-key');
    if (!keyRes.ok) return null;
    const keyData = (await keyRes.json()) as { ok?: boolean; publicKey?: string };
    if (!keyData.ok || !keyData.publicKey) return null;

    const reg = await navigator.serviceWorker.ready;
    if (!reg.pushManager) return null;

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const appServerKey = urlBase64ToUint8Array(keyData.publicKey);
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey as unknown as BufferSource,
      });
    }
    return sub.toJSON();
  } catch {
    return null;
  }
}

export async function acquireFcmToken(): Promise<TokenAcquisitionResult> {
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim();
  if (!vapidKey) {
    return { token: null, reason: 'missing-vapid' };
  }

  try {
    const supported = await isSupported();
    if (!supported || !('serviceWorker' in navigator)) {
      return { token: null, reason: 'unsupported' };
    }
    if (getBrowserNotificationPermission() !== 'granted') {
      return { token: null, reason: 'denied' };
    }

    const registration = await navigator.serviceWorker.ready;
    const messaging = getMessaging(db.app);
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    return { token: token || null, reason: token ? undefined : 'error' };
  } catch {
    return { token: null, reason: 'error' };
  }
}

export async function subscribeForegroundPush(
  onPayload: (payload: MessagePayload) => void
): Promise<() => void> {
  try {
    const supported = await isSupported();
    if (!supported) return () => {};
    const messaging = getMessaging(db.app);
    return onMessage(messaging, onPayload);
  } catch {
    return () => {};
  }
}

export async function showLocalPrayerNotification(
  title: string,
  body: string,
  tag: string,
  data?: Record<string, unknown>
): Promise<boolean> {
  if (getBrowserNotificationPermission() !== 'granted') return false;

  const isImportant = data?.requireInteraction !== false;
  const pKey = typeof data?.prayerKey === 'string' ? data.prayerKey : '';
  const isAdhan =
    data?.autoPlayType === 'adhan' ||
    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].includes(pKey);
  const isDhikrOrSalawat =
    data?.autoPlayType === 'dhikr' ||
    data?.autoPlayType === 'salawat' ||
    pKey === 'dhikr' ||
    pKey === 'salawat';

  const baseOptions: NotificationOptions & {
    renotify?: boolean;
    vibrate?: number[];
    silent?: boolean;
  } = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-badge.png',
    dir: 'rtl',
    lang: 'ar',
    tag,
    renotify: true,
    silent: false,
    requireInteraction: isImportant,
    vibrate: isAdhan ? [400, 150, 400, 150, 500] : [260, 110, 260],
    data: {
      url: '/?tab=prayers',
      ...(data ?? {}),
    },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        if (isAdhan) {
          try {
            await reg.showNotification(title, {
              ...baseOptions,
              actions: [
                { action: 'open_after_prayer', title: 'أذكار بعد الصلاة' },
                { action: 'dismiss_adhan', title: 'إيقاف الأذان' },
              ],
            } as NotificationOptions);
            return true;
          } catch {
            // Browser/OS may disallow notification actions; retry without actions
          }
        }
        if (isDhikrOrSalawat) {
          try {
            await reg.showNotification(title, {
              ...baseOptions,
              actions: [{ action: 'dhikr_done', title: 'تم ✓' }],
            } as NotificationOptions);
            return true;
          } catch {
            // Browser/OS may disallow notification actions; retry without actions
          }
        }
        await reg.showNotification(title, baseOptions);
        return true;
      }
    }
  } catch {
    // fallback to window.Notification
  }

  try {
    new Notification(title, baseOptions);
    return true;
  } catch {
    return false;
  }
}

export async function clearDhikrNotifications(): Promise<void> {
  try {
    if (!('serviceWorker' in navigator)) return;
    const reg = await navigator.serviceWorker.ready;
    const existing = await reg.getNotifications();
    for (const notif of existing) {
      const tag = notif.tag || '';
      const autoPlayType = (notif.data as Record<string, unknown> | undefined)?.autoPlayType;
      if (
        tag.startsWith('dhikr-') ||
        tag.startsWith('offline-sched-dhikr') ||
        autoPlayType === 'dhikr' ||
        autoPlayType === 'salawat'
      ) {
        notif.close();
      }
    }
  } catch {
    // ignore
  }
}

export const ONGOING_NEXT_PRAYER_TAG = 'alhamdulillah-ongoing-next-prayer';

export function formatRemainingArabicCompact(remainingSeconds: number): string {
  const safeMins = Math.max(1, Math.ceil(Math.max(0, remainingSeconds) / 60));
  const h = Math.floor(safeMins / 60);
  const m = safeMins % 60;
  if (h > 0 && m > 0) {
    return `${h} س ${String(m).padStart(2, '0')} د`;
  }
  if (h > 0) {
    return `${h} ساعة`;
  }
  return `${m} دقيقة`;
}

export async function showOngoingPrayerNotification(params: {
  prayerNameAr: string;
  formattedTime: string;
  remainingSeconds: number;
  cityNameAr: string;
}): Promise<boolean> {
  if (getBrowserNotificationPermission() !== 'granted') return false;

  const title = `التالي ${params.prayerNameAr}`;
  const remainingLabel = formatRemainingArabicCompact(params.remainingSeconds);
  const body = `${params.formattedTime}  -  متبقّي ${remainingLabel} · ${params.cityNameAr}`;

  const options: NotificationOptions & {
    renotify?: boolean;
    silent?: boolean;
  } = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-badge.png',
    dir: 'rtl',
    lang: 'ar',
    tag: ONGOING_NEXT_PRAYER_TAG,
    renotify: false,
    silent: true,
    requireInteraction: true,
    data: {
      url: '/?tab=prayers',
      targetTab: 'prayers',
      prayerKey: 'ongoing-next-prayer',
      silent: true,
      requireInteraction: true,
    },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // fallback below
  }

  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

export async function clearOngoingPrayerNotification(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    if (reg && typeof reg.getNotifications === 'function') {
      const list = await reg.getNotifications({ tag: ONGOING_NEXT_PRAYER_TAG });
      for (const notif of list) {
        notif.close();
      }
    }
  } catch {
    // ignore
  }
}

export async function scheduleOfflineNotificationTriggers(
  items: OfflineScheduledReminder[]
): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const target = reg.active ?? navigator.serviceWorker.controller;
    if (target) {
      target.postMessage({
        type: 'SCHEDULE_OFFLINE_TRIGGERS',
        items,
      });
    }
    const periodicSyncReg = reg as ServiceWorkerRegistration & {
      periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
    };
    if (periodicSyncReg.periodicSync) {
      await periodicSyncReg.periodicSync
        .register('alhamdulillah-daily-sync', { minInterval: 15 * 60 * 1000 })
        .catch(() => {});
    }
  } catch {
    // ignore unsupported browsers
  }
}

export async function triggerDueRemindersCheckInSw(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const target = reg.active ?? navigator.serviceWorker.controller;
    target?.postMessage({ type: 'CHECK_DUE_REMINDERS' });
  } catch {
    // ignore
  }
}

async function buildAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    }
  } catch {
    // Proceed cleanly even if guest
  }
  return headers;
}

export async function fetchPushServerStatus(deviceId: string): Promise<PushServerStatus | null> {
  try {
    const res = await fetch(`/api/push/status?deviceId=${encodeURIComponent(deviceId)}`);
    if (!res.ok) return null;
    return (await res.json()) as PushServerStatus;
  } catch {
    return null;
  }
}

export async function syncSubscriptionWithServer(params: {
  deviceId: string;
  token: string | null;
  webPushSubscription?: PushSubscriptionJSON | null;
  city: CityLocation;
  methodId: CalculationMethodId;
  asrSchool: AsrSchool;
  enabled: boolean;
  reminderPrefs?: ServerReminderPrefs;
}): Promise<{
  ok: boolean;
  fcmConfigured: boolean;
  webPushConfigured: boolean;
  hasFcmToken: boolean;
  hasWebPushSubscription: boolean;
}> {
  try {
    const headers = await buildAuthHeaders();
    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        deviceId: params.deviceId,
        token: params.token || 'local-only',
        webPushSubscription: params.webPushSubscription ?? null,
        cityNameAr: params.city.nameAr,
        lat: params.city.lat,
        lng: params.city.lng,
        timeZone: params.city.timeZone,
        methodId: params.methodId,
        asrSchool: params.asrSchool,
        enabled: params.enabled,
        reminderPrefs: params.reminderPrefs,
      }),
    });
    if (!res.ok) {
      return {
        ok: false,
        fcmConfigured: false,
        webPushConfigured: false,
        hasFcmToken: false,
        hasWebPushSubscription: false,
      };
    }
    return (await res.json()) as {
      ok: boolean;
      fcmConfigured: boolean;
      webPushConfigured: boolean;
      hasFcmToken: boolean;
      hasWebPushSubscription: boolean;
    };
  } catch {
    return {
      ok: false,
      fcmConfigured: false,
      webPushConfigured: false,
      hasFcmToken: false,
      hasWebPushSubscription: false,
    };
  }
}

export async function unsubscribeFromServer(deviceId: string): Promise<void> {
  try {
    await fetch('/api/push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId }),
    });
  } catch {
    // ignore network errors
  }
}

export async function sendServerTestNotification(params: {
  deviceId: string;
  token: string | null;
  webPushSubscription?: PushSubscriptionJSON | null;
  cityNameAr: string;
}): Promise<{ ok: boolean; mode: 'web-push' | 'fcm-server' | 'local-fallback' }> {
  try {
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceId: params.deviceId,
        token: params.token || 'local-only',
        webPushSubscription: params.webPushSubscription ?? null,
        cityNameAr: params.cityNameAr,
      }),
    });
    if (!res.ok) return { ok: false, mode: 'local-fallback' };
    return (await res.json()) as { ok: boolean; mode: 'web-push' | 'fcm-server' | 'local-fallback' };
  } catch {
    return { ok: false, mode: 'local-fallback' };
  }
}
