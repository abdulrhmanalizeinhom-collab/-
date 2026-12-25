import { preloadFullQuranOffline } from '../data/quranData';
import { cacheAllAdhanVoicesOffline } from './adhanAudio';
import { cacheAllSalawatVoicesOffline, SALAWAT_VOICES } from '../data/salawatData';
import { cacheAllCoreArabicPhrases } from './arabicAnnouncement';

export interface OfflineReadinessSnapshot {
  supported: boolean;
  serviceWorkerActive: boolean;
  cacheBucketsCount: number;
  cachedUrlsCount: number;
  cachedAudioCount: number;
  lastCheckedAt: string;
}

const CORE_PRE_PRAYER_PHRASES = [
  'اقتربت صلاة الفجر',
  'اقتربت صلاة الظهر',
  'اقتربت صلاة العصر',
  'اقتربت صلاة المغرب',
  'اقتربت صلاة العشاء',
];

export async function inspectOfflineReadiness(): Promise<OfflineReadinessSnapshot> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return {
      supported: false,
      serviceWorkerActive: false,
      cacheBucketsCount: 0,
      cachedUrlsCount: 0,
      cachedAudioCount: 0,
      lastCheckedAt: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    };
  }

  let swActive = false;
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      swActive = Boolean(reg?.active || navigator.serviceWorker.controller);
    } catch {
      swActive = false;
    }
  }

  let cacheNames: string[] = [];
  let cachedUrlsCount = 0;
  let cachedAudioCount = 0;

  try {
    cacheNames = await window.caches.keys();
    for (const name of cacheNames) {
      const cache = await window.caches.open(name);
      const keys = await cache.keys();
      cachedUrlsCount += keys.length;
      if (
        name.includes('audio') ||
        name.includes('adhan') ||
        name.includes('salawat') ||
        name.includes('voice-tts')
      ) {
        cachedAudioCount += keys.length;
      }
    }
  } catch {
    // ignore CacheStorage inspection errors
  }

  return {
    supported: true,
    serviceWorkerActive: swActive,
    cacheBucketsCount: cacheNames.length,
    cachedUrlsCount,
    cachedAudioCount,
    lastCheckedAt: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
  };
}

/**
 * Warms bundled Quran text, fonts, service worker precache & core assets cleanly.
 */
export async function prepareFullOfflineReady(): Promise<OfflineReadinessSnapshot> {
  try {
    await preloadFullQuranOffline();
  } catch {
    // ignore
  }

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update().catch(() => {});
      }
    } catch {
      // ignore SW update check errors
    }
  }

  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const warmCache = await window.caches.open('app-static-assets-cache-v2');
      await Promise.allSettled([
        warmCache.add('/'),
        warmCache.add('/index.html'),
        warmCache.add('/pwa-192x192.png'),
        warmCache.add('/pwa-512x512.png'),
        warmCache.add('/apple-touch-icon.png'),
      ]);
    } catch {
      // ignore offline warm fetch failures
    }
  }

  return inspectOfflineReadiness();
}

export async function prepareAllAudioOffline(
  extraPhrases: string[] = [],
  onProgress?: (stageLabel: string, done: number, total: number) => void
): Promise<{
  adhanCached: number;
  adhanTotal: number;
  salawatCached: number;
  salawatTotal: number;
  ttsCached: number;
  ttsTotal: number;
}> {
  const adhanRes = await cacheAllAdhanVoicesOffline((done, total) => {
    onProgress?.('أصوات الأذان', done, total);
  });

  const salawatRes = await cacheAllSalawatVoicesOffline((done, total) => {
    onProgress?.('تلاوات الصلاة على النبي ﷺ', done, total);
  });

  const speechFromSalawat = SALAWAT_VOICES.filter((v) => v.type === 'speech' && v.speechText).map(
    (v) => v.speechText as string
  );
  const ttsRes = await cacheAllCoreArabicPhrases(
    [...CORE_PRE_PRAYER_PHRASES, ...speechFromSalawat, ...extraPhrases],
    (done, total) => {
      onProgress?.('التنبيهات الصوتية والأذكار', done, total);
    }
  );

  return {
    adhanCached: adhanRes.cachedCount,
    adhanTotal: adhanRes.total,
    salawatCached: salawatRes.cachedCount,
    salawatTotal: salawatRes.total,
    ttsCached: ttsRes.cachedCount,
    ttsTotal: ttsRes.total,
  };
}
