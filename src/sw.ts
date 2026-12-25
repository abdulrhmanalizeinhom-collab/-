import { initializeApp } from 'firebase/app';
import { getMessaging, onBackgroundMessage } from 'firebase/messaging/sw';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, matchPrecache, precacheAndRoute, type PrecacheEntry } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst, StaleWhileRevalidate } from 'workbox-strategies';
import firebaseConfig from '../firebase-applet-config.json';

interface SwNotificationOptions extends NotificationOptions {
  renotify?: boolean;
  vibrate?: number[];
  silent?: boolean;
  showTrigger?: unknown;
  actions?: Array<{ action: string; title: string }>;
}

interface SwRegistrationLike {
  showNotification: (title: string, options?: SwNotificationOptions) => Promise<void>;
  getNotifications: (filter?: { tag?: string; includeTriggered?: boolean }) => Promise<Array<{ tag?: string; close: () => void }>>;
  pushManager?: {
    getSubscription: () => Promise<PushSubscription | null>;
  };
}

interface SwClientLike {
  url: string;
  focused?: boolean;
  focus: () => Promise<SwClientLike>;
  postMessage: (message: unknown) => void;
}

interface SwGlobalScope {
  __WB_MANIFEST: Array<PrecacheEntry | string>;
  registration: SwRegistrationLike;
  clients: {
    claim: () => Promise<void>;
    matchAll: (options?: { type?: string; includeUncontrolled?: boolean }) => Promise<SwClientLike[]>;
    openWindow: (url: string) => Promise<SwClientLike | null>;
  };
  skipWaiting: () => Promise<void>;
  location: Location;
  addEventListener: (type: string, listener: (event: any) => void) => void;
  TimestampTrigger?: new (timestamp: number) => unknown;
}

interface ScheduledReminderItem {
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

const swSelf = self as unknown as SwGlobalScope;

// Workbox precache & runtime caching (injected at build time by vite-plugin-pwa)
cleanupOutdatedCaches();
precacheAndRoute((self as unknown as SwGlobalScope).__WB_MANIFEST);

const QURAN_AUDIO_CACHE = 'quran-audio-cache';
const ADHAN_AUDIO_CACHE = 'alhamdulillah-adhan-offline-v1';
const SALAWAT_AUDIO_CACHE = 'alhamdulillah-salawat-offline-v1';
const VOICE_TTS_CACHE = 'alhamdulillah-voice-tts-v1';
const SCHEDULE_CACHE_NAME = 'alhamdulillah-schedule-cache';
const SCHEDULE_CACHE_KEY = '/__offline_reminder_schedule.json';

function createRangeAudioResponse(fullBuffer: ArrayBuffer, rangeHeader: string, contentType: string): Response {
  const totalBytes = fullBuffer.byteLength;
  const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
  if (!match) {
    return new Response(fullBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(totalBytes),
        'Accept-Ranges': 'bytes',
      },
    });
  }

  let start = match[1] ? Number(match[1]) : 0;
  let end = match[2] ? Number(match[2]) : totalBytes - 1;

  if (!match[1] && match[2]) {
    start = Math.max(0, totalBytes - Number(match[2]));
    end = totalBytes - 1;
  }
  start = Math.max(0, Math.min(start, totalBytes - 1));
  end = Math.max(start, Math.min(end, totalBytes - 1));

  const sliced = fullBuffer.slice(start, end + 1);
  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': contentType,
      'Content-Range': `bytes ${start}-${end}/${totalBytes}`,
      'Content-Length': String(sliced.byteLength),
      'Accept-Ranges': 'bytes',
    },
  });
}

// Offline SPA navigation route: instant cached shell launch with background revalidation; explicit ?v= fetches fresh first
function extractEntryAssetPath(html: string): string {
  const m = /src="([^"]*\/assets\/index-[^"]+\.js)"/i.exec(html);
  return m?.[1] ?? '';
}

registerRoute(
  new NavigationRoute(
    async ({ request, url, event }) => {
      const fetchWithTimeout = async (input: RequestInfo | URL, init: RequestInit, timeoutMs = 3000): Promise<Response> => {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
        try {
          return await fetch(input, { ...init, ...(controller ? { signal: controller.signal } : {}) });
        } finally {
          if (timer) clearTimeout(timer);
        }
      };

      const wantsFresh = url.searchParams.has('v') || url.searchParams.has('_u');
      if (wantsFresh) {
        try {
          const freshResponse = await fetchWithTimeout(`/index.html?t=${Date.now()}`, { cache: 'no-store' }, 3500);
          if (freshResponse.ok) {
            const runtimeCache = await caches.open('pages-runtime-cache-v2');
            runtimeCache.put('/index.html', freshResponse.clone()).catch(() => {});
            return freshResponse;
          }
        } catch {
          // fall through to cached index
        }
      }

      const cachedCandidate =
        (await caches.match('/index.html')) ||
        (await matchPrecache('/index.html').catch(() => undefined)) ||
        (await caches.match('/'));

      if (cachedCandidate && !wantsFresh) {
        // Revalidate in background kept alive by waitUntil; notify clients and update SW if a newer build exists
        const revalidatePromise = (async () => {
          try {
            const oldText = await cachedCandidate.clone().text().catch(() => '');
            const oldEntry = extractEntryAssetPath(oldText);
            const netRes = await fetchWithTimeout(`/index.html?t=${Date.now()}`, { cache: 'no-store' }, 4000);
            if (!netRes.ok) return;
            const newText = await netRes.clone().text().catch(() => '');
            const newEntry = extractEntryAssetPath(newText);
            const runtimeCache = await caches.open('pages-runtime-cache-v2');
            await runtimeCache.put('/index.html', netRes.clone()).catch(() => {});
            if (oldEntry && newEntry && oldEntry !== newEntry) {
              const reg = swSelf.registration as SwRegistrationLike & { update?: () => Promise<void> };
              reg.update?.().catch(() => {});
              const clients = await swSelf.clients.matchAll({ type: 'window', includeUncontrolled: true });
              for (const client of clients) {
                client.postMessage({ type: 'APP_NEW_BUILD_AVAILABLE', entryAsset: newEntry });
              }
            }
          } catch {
            // stay silent offline
          }
        })();
        if (event && 'waitUntil' in event && typeof event.waitUntil === 'function') {
          event.waitUntil(revalidatePromise);
        }
        return cachedCandidate;
      }

      try {
        const networkResponse = await fetchWithTimeout(request, { cache: 'no-cache' }, 3500);
        if (networkResponse.ok) {
          const runtimeCache = await caches.open('pages-runtime-cache-v2');
          runtimeCache.put('/index.html', networkResponse.clone()).catch(() => {});
          return networkResponse;
        }
      } catch {
        // offline or stalled network -> serve fallback
      }
      if (cachedCandidate) return cachedCandidate;
      return new Response('التطبيق غير متصل حالياً — يرجى إعادة المحاولة عند عودة الإنترنت', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    },
    {
      denylist: [/^\/api\//, /\/dev-sw\.js/, /^\/__\//],
    }
  )
);

// Same-origin Adhan MP3, Salawat MP3 & Male Arabic TTS caching + offline Range playback
registerRoute(
  ({ url }) =>
    url.origin === swSelf.location.origin &&
    (url.pathname.startsWith('/api/audio/adhan/') ||
      url.pathname.startsWith('/api/audio/salawat/') ||
      url.pathname === '/api/voice/arabic-tts'),
  async ({ request, url }) => {
    const isAdhan = url.pathname.startsWith('/api/audio/adhan/');
    const isSalawat = url.pathname.startsWith('/api/audio/salawat/');
    const cacheName = isAdhan ? ADHAN_AUDIO_CACHE : isSalawat ? SALAWAT_AUDIO_CACHE : VOICE_TTS_CACHE;
    const cache = await caches.open(cacheName);
    const cacheKey = isAdhan || isSalawat ? url.pathname : `${url.pathname}${url.search}`;
    const cached = await cache.match(cacheKey);
    if (cached) {
      const rangeHeader = request.headers.get('range');
      if (rangeHeader) {
        const buf = await cached.clone().arrayBuffer();
        return createRangeAudioResponse(
          buf,
          rangeHeader,
          cached.headers.get('content-type') || (isAdhan || isSalawat ? 'audio/mpeg' : 'audio/wav')
        );
      }
      return cached;
    }

    const networkResponse = await fetch(request);
    const contentType = networkResponse.headers.get('content-type') || '';
    if (
      networkResponse.status === 200 &&
      (isAdhan || isSalawat || contentType.startsWith('audio/'))
    ) {
      cache.put(cacheKey, networkResponse.clone()).catch(() => {});
    }
    return networkResponse;
  }
);

// Quran audio MP3 caching + offline Range Request playback
registerRoute(
  ({ url }) =>
    (url.hostname.endsWith('.mp3quran.net') ||
      url.hostname === 'cdn.islamic.network' ||
      url.hostname === 'everyayah.com') &&
    url.pathname.endsWith('.mp3'),
  async ({ request, url }) => {
    const cache = await caches.open(QURAN_AUDIO_CACHE);
    const cached = await cache.match(url.href);
    if (cached) {
      const rangeHeader = request.headers.get('range');
      if (rangeHeader) {
        const buf = await cached.clone().arrayBuffer();
        return createRangeAudioResponse(buf, rangeHeader, cached.headers.get('content-type') || 'audio/mpeg');
      }
      return cached;
    }

    const networkResponse = await fetch(request);
    if (networkResponse.status === 200) {
      cache.put(url.href, networkResponse.clone()).catch(() => {});
    }
    return networkResponse;
  }
);

// Cache Quran reciters catalog & ayahs APIs cleanly
registerRoute(
  ({ url }) =>
    url.origin === 'https://www.mp3quran.net' || url.origin === 'https://api.alquran.cloud',
  new StaleWhileRevalidate({
    cacheName: 'quran-api-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new CacheFirst({
    cacheName: 'google-fonts-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'gstatic-fonts-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 20,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

// Same-origin unhashed images & icons: NetworkFirst so updated images replace stale caches immediately
registerRoute(
  ({ url, request }) =>
    url.origin === swSelf.location.origin &&
    !url.pathname.startsWith('/api/') &&
    request.destination === 'image',
  new NetworkFirst({
    cacheName: 'app-images-cache-v3',
    networkTimeoutSeconds: 2,
    plugins: [
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

// Same-origin bundled code & font assets: CacheFirst (Vite filenames are content-hashed/immutable, avoids rate-limit storms)
registerRoute(
  ({ url, request }) =>
    url.origin === swSelf.location.origin &&
    !url.pathname.startsWith('/api/') &&
    !url.pathname.endsWith('/sw.js') &&
    !url.pathname.endsWith('/registerSW.js') &&
    !url.pathname.endsWith('/manifest.webmanifest') &&
    ['script', 'style', 'font'].includes(request.destination),
  new CacheFirst({
    cacheName: 'app-static-assets-cache-v3',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 120,
        maxAgeSeconds: 60 * 60 * 24 * 30,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

swSelf.addEventListener('install', () => {
  swSelf.skipWaiting();
});

swSelf.addEventListener('activate', (event: { waitUntil: (promise: Promise<unknown>) => void }) => {
  event.waitUntil(
    (async () => {
      await Promise.all([
        caches.delete('pages-runtime-cache').catch(() => false),
        caches.delete('pages-runtime-cache-v2').catch(() => false),
        caches.delete('app-static-assets-cache').catch(() => false),
        caches.delete('app-static-assets-cache-v2').catch(() => false),
        caches.delete('app-images-cache-v2').catch(() => false),
      ]);
      await swSelf.clients.claim();
      await checkDueCachedReminders().catch(() => {});
      const windowClients = await swSelf.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of windowClients) {
        client.postMessage({ type: 'APP_SW_ACTIVATED' });
      }
    })()
  );
});

async function saveScheduleItems(items: ScheduledReminderItem[]) {
  try {
    const cache = await caches.open(SCHEDULE_CACHE_NAME);
    await cache.put(
      SCHEDULE_CACHE_KEY,
      new Response(JSON.stringify(items), {
        headers: { 'Content-Type': 'application/json' },
      })
    );
  } catch {
    // ignore
  }
}

async function applyOfflineTriggers(items: ScheduledReminderItem[]) {
  await saveScheduleItems(items);

  const TriggerCtor = swSelf.TimestampTrigger;
  if (typeof TriggerCtor !== 'function') return;

  try {
    const existing = await swSelf.registration.getNotifications({ includeTriggered: true });
    for (const notif of existing) {
      if (notif.tag && notif.tag.startsWith('offline-sched-')) {
        notif.close();
      }
    }
  } catch {
    // ignore if includeTriggered is unsupported
  }

  const isDhikrData = (d?: Record<string, unknown>) => {
    const autoPlay = d?.autoPlayType;
    const pKey = d?.prayerKey;
    return (
      autoPlay === 'dhikr' ||
      autoPlay === 'salawat' ||
      pKey === 'dhikr' ||
      pKey === 'salawat'
    );
  };

  const nowMs = Date.now();
  for (const item of items) {
    if (!item || typeof item.timestampMs !== 'number' || item.timestampMs <= nowMs + 5000) {
      continue;
    }
    const isOngoingSilent = Boolean(item.silent) || item.id === 'ongoing-next-prayer';
    const notifData: Record<string, unknown> = {
      url: item.url || '/?tab=prayers',
      targetTab: item.targetTab || 'prayers',
      targetSurah: item.targetSurah,
      targetAdhkarCategory: item.targetAdhkarCategory,
      targetTreasureSection: item.targetTreasureSection,
      prayerKey: item.id,
      silent: isOngoingSilent,
      dhikrTitle: item.dhikrTitle || '',
      dhikrPhrase: item.dhikrPhrase || '',
      dhikrVirtue: item.dhikrVirtue || '',
      autoPlayType: item.autoPlayType || '',
      title: item.title,
      body: item.body,
    };
    const opts: SwNotificationOptions = {
      body: item.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-badge.png',
      dir: 'rtl',
      lang: 'ar',
      tag: isOngoingSilent ? 'alhamdulillah-ongoing-next-prayer' : `offline-sched-${item.tag}`,
      renotify: !isOngoingSilent,
      silent: isOngoingSilent,
      ...(isOngoingSilent ? {} : { vibrate: [260, 110, 260] }),
      requireInteraction: item.requireInteraction !== false,
      showTrigger: new TriggerCtor(item.timestampMs),
      data: notifData,
    };
    try {
      if (isDhikrData(notifData)) {
        try {
          await swSelf.registration.showNotification(item.title, {
            ...opts,
            actions: [{ action: 'dhikr_done', title: 'تم ✓' }],
          });
          continue;
        } catch {
          // Retry without actions if platform rejects notification actions
        }
      }
      await swSelf.registration.showNotification(item.title, opts);
    } catch {
      // Skip unsupported trigger options safely
    }
  }
}

async function showSwSafeNotification(title: string, options: SwNotificationOptions) {
  const data = options.data as Record<string, unknown> | undefined;
  const pKey = typeof data?.prayerKey === 'string' ? data.prayerKey : '';
  const isAdhan =
    data?.autoPlayType === 'adhan' ||
    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].includes(pKey);
  const isDhikr =
    data?.autoPlayType === 'dhikr' ||
    data?.autoPlayType === 'salawat' ||
    pKey === 'dhikr' ||
    pKey === 'salawat';

  if (isAdhan && !options.silent) {
    try {
      await swSelf.registration.showNotification(title, {
        ...options,
        requireInteraction: true,
        renotify: true,
        vibrate: [400, 150, 400, 150, 500],
        actions: [
          { action: 'open_after_prayer', title: 'أذكار بعد الصلاة' },
          { action: 'dismiss_adhan', title: 'إيقاف الأذان' },
        ],
      });
      return;
    } catch {
      // Fall back to standard notification without actions
    }
  }

  if (isDhikr && !options.silent) {
    try {
      await swSelf.registration.showNotification(title, {
        ...options,
        actions: [{ action: 'dhikr_done', title: 'تم ✓' }],
      });
      return;
    } catch {
      // Fall back to standard notification without actions
    }
  }
  await swSelf.registration.showNotification(title, options);
}

async function checkDueCachedReminders() {
  try {
    const cache = await caches.open(SCHEDULE_CACHE_NAME);
    const res = await cache.match(SCHEDULE_CACHE_KEY);
    if (!res) return;
    const items = (await res.json()) as ScheduledReminderItem[];
    if (!Array.isArray(items)) return;

    const nowMs = Date.now();
    const remaining: ScheduledReminderItem[] = [];
    for (const item of items) {
      const diff = nowMs - item.timestampMs;
      if (diff >= 0 && diff <= 12 * 60 * 1000) {
        const isOngoingSilent = Boolean(item.silent) || item.id === 'ongoing-next-prayer';
        await showSwSafeNotification(item.title, {
          body: item.body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-badge.png',
          dir: 'rtl',
          lang: 'ar',
          tag: isOngoingSilent ? 'alhamdulillah-ongoing-next-prayer' : item.tag,
          renotify: !isOngoingSilent,
          silent: isOngoingSilent,
          ...(isOngoingSilent ? {} : { vibrate: [260, 110, 260] }),
          requireInteraction: item.requireInteraction !== false,
          data: {
            url: item.url || '/?tab=prayers',
            targetTab: item.targetTab || 'prayers',
            targetSurah: item.targetSurah,
            targetAdhkarCategory: item.targetAdhkarCategory,
            targetTreasureSection: item.targetTreasureSection,
            prayerKey: item.id,
            silent: isOngoingSilent,
            dhikrTitle: item.dhikrTitle || '',
            dhikrPhrase: item.dhikrPhrase || '',
            dhikrVirtue: item.dhikrVirtue || '',
            autoPlayType: item.autoPlayType || '',
            title: item.title,
            body: item.body,
          },
        });
        if (!isOngoingSilent) {
          const clients = await swSelf.clients.matchAll({ type: 'window', includeUncontrolled: true });
          for (const client of clients) {
            client.postMessage({
              type: 'PRAYER_PUSH_RECEIVED',
              data: {
                title: item.title,
                body: item.body,
                prayerKey: item.id,
                dhikrTitle: item.dhikrTitle || '',
                dhikrPhrase: item.dhikrPhrase || '',
                dhikrVirtue: item.dhikrVirtue || '',
                autoPlayType: item.autoPlayType || '',
              },
            });
          }
        }
      } else if (item.timestampMs > nowMs) {
        remaining.push(item);
      }
    }
    if (remaining.length !== items.length) {
      await saveScheduleItems(remaining);
    }
  } catch {
    // ignore
  }
}

swSelf.addEventListener('message', (event: { data?: { type?: string; items?: ScheduledReminderItem[] }; waitUntil?: (p: Promise<unknown>) => void }) => {
  if (event.data?.type === 'SKIP_WAITING') {
    const p = swSelf.skipWaiting();
    if (typeof event.waitUntil === 'function') {
      event.waitUntil(p);
    }
    return;
  }
  if (event.data?.type === 'PURGE_ASSET_CACHES') {
    const p = (async () => {
      const names = await caches.keys().catch(() => [] as string[]);
      await Promise.all(
        names
          .filter(
            (name) =>
              name.startsWith('workbox-precache-') ||
              name.startsWith('pages-runtime-cache') ||
              name.startsWith('app-static-assets-cache') ||
              name.startsWith('app-images-cache')
          )
          .map((name) => caches.delete(name).catch(() => false))
      );
    })();
    if (typeof event.waitUntil === 'function') {
      event.waitUntil(p);
    }
    return;
  }
  if (event.data?.type === 'SCHEDULE_OFFLINE_TRIGGERS' && Array.isArray(event.data.items)) {
    const p = applyOfflineTriggers(event.data.items);
    if (typeof event.waitUntil === 'function') {
      event.waitUntil(p);
    }
    return;
  }
  if (event.data?.type === 'CHECK_DUE_REMINDERS') {
    const p = checkDueCachedReminders();
    if (typeof event.waitUntil === 'function') {
      event.waitUntil(p);
    }
  }
});

swSelf.addEventListener('periodicsync', (event: { tag?: string; waitUntil: (p: Promise<unknown>) => void }) => {
  if (event.tag === 'alhamdulillah-daily-sync') {
    event.waitUntil(checkDueCachedReminders());
  }
});

// Standard Web Push handler (fires even when app is closed & phone screen is locked)
swSelf.addEventListener(
  'push',
  (event: {
    data?: { json?: () => Record<string, unknown>; text?: () => string };
    waitUntil: (promise: Promise<unknown>) => void;
  }) => {
    let data: Record<string, unknown> = {};
    try {
      if (event.data?.json) {
        data = event.data.json();
      } else if (event.data?.text) {
        data = JSON.parse(event.data.text()) as Record<string, unknown>;
      }
    } catch {
      const text = event.data?.text ? event.data.text() : '';
      data = text ? { body: text } : {};
    }

    const title =
      typeof data.title === 'string' && data.title
        ? data.title
        : 'تطبيق الحمدلله — حان وقت الصلاة';
    const body =
      typeof data.body === 'string' && data.body ? data.body : 'تقبل الله صلاتكم';
    const dateKey =
      typeof data.dateKey === 'string' && data.dateKey
        ? data.dateKey
        : new Date().toISOString().slice(0, 10);
    const prayerKey = typeof data.prayerKey === 'string' && data.prayerKey ? data.prayerKey : 'prayer';
    const isSilentOngoing =
      data.silent === true || data.silent === 'true' || prayerKey === 'ongoing-next-prayer';
    const tag = isSilentOngoing
      ? 'alhamdulillah-ongoing-next-prayer'
      : typeof data.tag === 'string' && data.tag
      ? data.tag
      : `prayer-${dateKey}-${prayerKey}`;
    const targetUrl = typeof data.url === 'string' && data.url ? data.url : '/?tab=prayers';
    const dhikrTitle = typeof data.dhikrTitle === 'string' ? data.dhikrTitle : '';
    const dhikrPhrase = typeof data.dhikrPhrase === 'string' ? data.dhikrPhrase : '';
    const dhikrVirtue = typeof data.dhikrVirtue === 'string' ? data.dhikrVirtue : '';
    const autoPlayType = typeof data.autoPlayType === 'string' ? data.autoPlayType : '';

    const showAndNotify = async () => {
      await showSwSafeNotification(title, {
        body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-badge.png',
        dir: 'rtl',
        lang: 'ar',
        tag,
        renotify: !isSilentOngoing,
        silent: isSilentOngoing,
        ...(isSilentOngoing ? {} : { vibrate: [260, 110, 260] }),
        requireInteraction: data.requireInteraction !== false,
        data: {
          url: targetUrl,
          targetTab: typeof data.targetTab === 'string' ? data.targetTab : 'prayers',
          targetSurah: data.targetSurah,
          targetAdhkarCategory: data.targetAdhkarCategory,
          targetTreasureSection: data.targetTreasureSection,
          prayerKey,
          prayerNameAr: typeof data.prayerNameAr === 'string' ? data.prayerNameAr : '',
          formattedTime: typeof data.formattedTime === 'string' ? data.formattedTime : '',
          cityNameAr: typeof data.cityNameAr === 'string' ? data.cityNameAr : '',
          dateKey,
          silent: isSilentOngoing,
          title,
          body,
          dhikrTitle,
          dhikrPhrase,
          dhikrVirtue,
          autoPlayType,
        },
      });

      if (!isSilentOngoing) {
        const clients = await swSelf.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clients) {
          client.postMessage({
            type: 'PRAYER_PUSH_RECEIVED',
            data: {
              title,
              body,
              prayerKey,
              prayerNameAr: typeof data.prayerNameAr === 'string' ? data.prayerNameAr : '',
              dateKey,
              dhikrTitle,
              dhikrPhrase,
              dhikrVirtue,
              autoPlayType,
            },
          });
        }
      }
    };

    event.waitUntil(
      Promise.all([
        showAndNotify(),
        checkDueCachedReminders().catch(() => {}),
      ])
    );
  }
);

// Unified Firebase Cloud Messaging background push handler (when FCM is also configured)
try {
  const firebaseApp = initializeApp(firebaseConfig);
  const messaging = getMessaging(firebaseApp);

  onBackgroundMessage(messaging, (payload) => {
    const data = payload.data ?? {};
    const title = data.title || payload.notification?.title || 'تطبيق الحمدلله — حان وقت الصلاة';
    const body = data.body || payload.notification?.body || 'تقبل الله صلاتكم';
    const dateKey = data.dateKey || new Date().toISOString().slice(0, 10);
    const prayerKey = data.prayerKey || 'prayer';
    const isSilentOngoing = data.silent === 'true' || prayerKey === 'ongoing-next-prayer';
    const tag = isSilentOngoing
      ? 'alhamdulillah-ongoing-next-prayer'
      : data.tag || `prayer-${dateKey}-${prayerKey}`;

    return showSwSafeNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-badge.png',
      dir: 'rtl',
      lang: 'ar',
      tag,
      renotify: !isSilentOngoing,
      silent: isSilentOngoing,
      ...(isSilentOngoing ? {} : { vibrate: [260, 110, 260] }),
      requireInteraction: true,
      data: {
        url: data.url || '/?tab=prayers',
        targetTab: data.targetTab || 'prayers',
        prayerKey,
        prayerNameAr: data.prayerNameAr || '',
        formattedTime: data.formattedTime || '',
        cityNameAr: data.cityNameAr || '',
        dateKey,
        silent: isSilentOngoing,
        title,
        body,
        dhikrTitle: data.dhikrTitle || '',
        dhikrPhrase: data.dhikrPhrase || '',
        dhikrVirtue: data.dhikrVirtue || '',
        autoPlayType: data.autoPlayType || '',
      },
    });
  });
} catch {
  // Environments without PushManager keep working cleanly as an offline PWA
}

function buildDeepLinkUrl(baseUrl: string, data?: Record<string, unknown>): string {
  try {
    const urlObj = new URL(baseUrl || '/?tab=prayers', swSelf.location.origin);
    if (!data) return urlObj.pathname + urlObj.search;
    const autoPlay = typeof data.autoPlayType === 'string' ? data.autoPlayType : '';
    if (autoPlay) {
      urlObj.searchParams.set('autoPlay', autoPlay);
    }
    if (typeof data.subTab === 'string' && data.subTab) {
      urlObj.searchParams.set('subTab', data.subTab);
    }
    if (typeof data.prayerKey === 'string' && data.prayerKey) {
      urlObj.searchParams.set('prayerKey', data.prayerKey);
    }
    if (typeof data.title === 'string' && data.title) {
      urlObj.searchParams.set('notifTitle', data.title.slice(0, 120));
    }
    if (typeof data.dhikrTitle === 'string' && data.dhikrTitle) {
      urlObj.searchParams.set('dhikrTitle', data.dhikrTitle.slice(0, 120));
    }
    if (typeof data.dhikrPhrase === 'string' && data.dhikrPhrase) {
      urlObj.searchParams.set('dhikrPhrase', data.dhikrPhrase.slice(0, 260));
    } else if (typeof data.body === 'string' && data.body && (autoPlay === 'dhikr' || autoPlay === 'salawat')) {
      urlObj.searchParams.set('dhikrPhrase', data.body.slice(0, 260));
    }
    if (typeof data.dhikrVirtue === 'string' && data.dhikrVirtue) {
      urlObj.searchParams.set('dhikrVirtue', data.dhikrVirtue.slice(0, 220));
    }
    return urlObj.pathname + urlObj.search;
  } catch {
    return baseUrl || '/?tab=prayers';
  }
}

swSelf.addEventListener(
  'notificationclick',
  (event: {
    action?: string;
    notification: { close: () => void; data?: Record<string, unknown> };
    waitUntil: (promise: Promise<unknown>) => void;
  }) => {
    event.notification.close();
    const rawData = event.notification.data ?? {};
    const targetUrl =
      typeof rawData.url === 'string' ? rawData.url : '/?tab=prayers';

    if (event.action === 'dismiss_adhan') {
      event.waitUntil(
        swSelf.clients
          .matchAll({ type: 'window', includeUncontrolled: true })
          .then((clientList) => {
            for (const client of clientList) {
              client.postMessage({ type: 'STOP_ADHAN_AUDIO', data: rawData });
            }
          })
      );
      return;
    }

    if (event.action === 'open_after_prayer') {
      event.waitUntil(
        swSelf.clients
          .matchAll({ type: 'window', includeUncontrolled: true })
          .then(async (clientList) => {
            const afterPrayerData = {
              ...rawData,
              url: '/?tab=adhkar&category=after_prayer',
              targetTab: 'adhkar',
              targetAdhkarCategory: 'after_prayer',
            };
            for (const client of clientList) {
              if ('focus' in client) {
                await client.focus();
                client.postMessage({ type: 'PRAYER_NOTIFICATION_CLICK', data: afterPrayerData });
                return client;
              }
            }
            if (swSelf.clients.openWindow) {
              return swSelf.clients.openWindow('/?tab=adhkar&category=after_prayer');
            }
            return null;
          })
      );
      return;
    }

    if (event.action === 'dhikr_done') {
      event.waitUntil(
        swSelf.clients
          .matchAll({ type: 'window', includeUncontrolled: true })
          .then((clientList) => {
            for (const client of clientList) {
              client.postMessage({
                type: 'PRAYER_NOTIFICATION_DONE',
                data: rawData,
              });
            }
          })
      );
      return;
    }

    event.waitUntil(
      swSelf.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then(async (clientList) => {
          const rawActionUrl =
            typeof rawData.actionUrl === 'string' && /^https?:\/\//i.test(rawData.actionUrl.trim())
              ? rawData.actionUrl.trim()
              : '';
          if (rawActionUrl && swSelf.clients.openWindow) {
            return swSelf.clients.openWindow(rawActionUrl);
          }
          for (const client of clientList) {
            if ('focus' in client) {
              await client.focus();
              client.postMessage({
                type: 'PRAYER_NOTIFICATION_CLICK',
                data: rawData,
              });
              return client;
            }
          }
          if (swSelf.clients.openWindow) {
            return swSelf.clients.openWindow(buildDeepLinkUrl(targetUrl, rawData));
          }
          return null;
        })
    );
  }
);
