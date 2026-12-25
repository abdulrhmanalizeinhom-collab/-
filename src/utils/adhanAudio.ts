// Adhan recitation player, same-origin proxy caching, offline playback, MediaSession lock-screen controls & chime fallback.
// Supports 31 authentic heart-stirring Muezzin Adhan recordings + built-in offline chime (32 total choices).

export type AdhanVoiceId =
  | 'makkah'
  | 'madinah'
  | 'aqsa'
  | 'abdulbasit'
  | 'alafasy'
  | 'egypt'
  | 'aladhan_2'
  | 'aladhan_3'
  | 'aladhan_5'
  | 'aladhan_6'
  | 'aladhan_7'
  | 'aladhan_8'
  | 'aladhan_9'
  | 'aladhan_10'
  | 'azan_4'
  | 'azan_5'
  | 'azan_7'
  | 'azan_8'
  | 'azan_9'
  | 'azan_10'
  | 'azan_11'
  | 'azan_12'
  | 'azan_13'
  | 'azan_14'
  | 'azan_15'
  | 'azan_16'
  | 'azan_17'
  | 'azan_18'
  | 'azan_19'
  | 'azan_20'
  | 'azan_21'
  | 'chime';

export type AdhanCategory = 'haramain' | 'reciters' | 'classic' | 'offline';

export interface AdhanVoiceOption {
  id: AdhanVoiceId;
  nameAr: string;
  subtitleAr: string;
  category: AdhanCategory;
  url?: string;
}

export const ADHAN_VOICES: AdhanVoiceOption[] = [
  {
    id: 'makkah',
    nameAr: 'أذان المسجد الحرام الخاشع',
    subtitleAr: 'مكة المكرمة · صوت يهز الوجدان ويخشع له القلب',
    category: 'haramain',
    url: 'https://www.islamcan.com/audio/adhan/azan1.mp3',
  },
  {
    id: 'madinah',
    nameAr: 'أذان المسجد النبوي الشريف',
    subtitleAr: 'المدينة المنورة · تكبير خاشع يلامس القلب',
    category: 'haramain',
    url: 'https://www.islamcan.com/audio/adhan/azan2.mp3',
  },
  {
    id: 'abdulbasit',
    nameAr: 'الشيخ عبدالباسط عبدالصمد',
    subtitleAr: 'أذان نادر خاشع يأسر القلب — القارئ الخالد',
    category: 'reciters',
    url: 'https://cdn.aladhan.com/audio/adhans/a1.mp3',
  },
  {
    id: 'alafasy',
    nameAr: 'الشيخ مشاري راشد العفاسي',
    subtitleAr: 'أذان عذب ندي يرقق القلوب',
    category: 'reciters',
    url: 'https://cdn.aladhan.com/audio/adhans/a4.mp3',
  },
  {
    id: 'aladhan_5',
    nameAr: 'أذان الفجر الخاشع (تخلع له القلوب)',
    subtitleAr: 'نبرة روحانية مؤثرة جداً تملأ السحر خشوعاً',
    category: 'haramain',
    url: 'https://cdn.aladhan.com/audio/adhans/a5.mp3',
  },
  {
    id: 'azan_9',
    nameAr: 'أذان مقام الصبا الحزين الخاشع',
    subtitleAr: 'نبرات روحانية عميقة تدمع لها العين',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan9.mp3',
  },
  {
    id: 'aqsa',
    nameAr: 'أذان المسجد الأقصى المبارك',
    subtitleAr: 'القدس الشريف · نداء مهيب ندي',
    category: 'haramain',
    url: 'https://www.islamcan.com/audio/adhan/azan3.mp3',
  },
  {
    id: 'egypt',
    nameAr: 'الأذان المصري التراثي الأصيل',
    subtitleAr: 'مقام الحجاز المهيب · كبار المؤذنين بمصر',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan6.mp3',
  },
  {
    id: 'aladhan_2',
    nameAr: 'أذان خاشع — نداء المساجد (١)',
    subtitleAr: 'أداء متزن وواضح · مقام الرست',
    category: 'reciters',
    url: 'https://cdn.aladhan.com/audio/adhans/a2.mp3',
  },
  {
    id: 'aladhan_3',
    nameAr: 'أذان خاشع — نداء المساجد (٢)',
    subtitleAr: 'صوت شجي هادئ للصلوات الخمس',
    category: 'reciters',
    url: 'https://cdn.aladhan.com/audio/adhans/a3.mp3',
  },
  {
    id: 'aladhan_6',
    nameAr: 'أذان الحجاز الأصيل',
    subtitleAr: 'تسجيل نقي متدرج النبرات',
    category: 'reciters',
    url: 'https://cdn.aladhan.com/audio/adhans/a6.mp3',
  },
  {
    id: 'aladhan_7',
    nameAr: 'أذان الفجر الهادئ (٢)',
    subtitleAr: 'تكبير عذب ووقور',
    category: 'reciters',
    url: 'https://cdn.aladhan.com/audio/adhans/a7.mp3',
  },
  {
    id: 'aladhan_8',
    nameAr: 'الأذان الشامي التقليدي',
    subtitleAr: 'مقام البيات الروحاني',
    category: 'classic',
    url: 'https://cdn.aladhan.com/audio/adhans/a8.mp3',
  },
  {
    id: 'aladhan_9',
    nameAr: 'أذان ندي — تسجيل مختار (١)',
    subtitleAr: 'أداء مؤثر بصوت واضح',
    category: 'reciters',
    url: 'https://cdn.aladhan.com/audio/adhans/a9.mp3',
  },
  {
    id: 'aladhan_10',
    nameAr: 'أذان ندي — تسجيل مختار (٢)',
    subtitleAr: 'مقام الصبا الخاشع',
    category: 'classic',
    url: 'https://cdn.aladhan.com/audio/adhans/a10.mp3',
  },
  {
    id: 'azan_4',
    nameAr: 'أذان الحرم — تسجيل تراثي (٤)',
    subtitleAr: 'نداء مهيب بأسلوب المساجد الكبرى',
    category: 'haramain',
    url: 'https://www.islamcan.com/audio/adhan/azan4.mp3',
  },
  {
    id: 'azan_5',
    nameAr: 'أذان الفجر — تسجيل مختار (٥)',
    subtitleAr: 'صوت دافئ وخاشع',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan5.mp3',
  },
  {
    id: 'azan_7',
    nameAr: 'الأذان التراثي النادر (٧)',
    subtitleAr: 'تسجيل كلاسيكي عميق الأثر',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan7.mp3',
  },
  {
    id: 'azan_8',
    nameAr: 'نداء الصلاة العذب (٨)',
    subtitleAr: 'أداء متوسط السرعة نقي الصوت',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan8.mp3',
  },
  {
    id: 'azan_10',
    nameAr: 'أذان المساجد الجامعة (١٠)',
    subtitleAr: 'صدى روحاني هادئ',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan10.mp3',
  },
  {
    id: 'azan_11',
    nameAr: 'الأذان المكي المختصر (١١)',
    subtitleAr: 'مقام الحجاز السهل',
    category: 'haramain',
    url: 'https://www.islamcan.com/audio/adhan/azan11.mp3',
  },
  {
    id: 'azan_12',
    nameAr: 'أذان النداء الصافي (١٢)',
    subtitleAr: 'أداء جهوري متقن',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan12.mp3',
  },
  {
    id: 'azan_13',
    nameAr: 'أذان التسابيح والسكينة (١٣)',
    subtitleAr: 'إيقاع متأنٍ ومريح للقلب',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan13.mp3',
  },
  {
    id: 'azan_14',
    nameAr: 'الأذان الروحاني النادر (١٤)',
    subtitleAr: 'تسجيل قديم محفوظ',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan14.mp3',
  },
  {
    id: 'azan_15',
    nameAr: 'أذان المحراب العتيق (١٥)',
    subtitleAr: 'صوت خاشع بنبرة تراثية',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan15.mp3',
  },
  {
    id: 'azan_16',
    nameAr: 'أذان المآذن الشريفة (١٦)',
    subtitleAr: 'أداء مميز بتطويل متزن',
    category: 'haramain',
    url: 'https://www.islamcan.com/audio/adhan/azan16.mp3',
  },
  {
    id: 'azan_17',
    nameAr: 'أذان الفجر المبارك (١٧)',
    subtitleAr: 'نغمة صافية ومريحة',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan17.mp3',
  },
  {
    id: 'azan_18',
    nameAr: 'أذان المقام العراقي (١٨)',
    subtitleAr: 'أسلوب شرقي أصيل',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan18.mp3',
  },
  {
    id: 'azan_19',
    nameAr: 'أذان السحر والتهجد (١٩)',
    subtitleAr: 'نبرة هادئة قصيرة',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan19.mp3',
  },
  {
    id: 'azan_20',
    nameAr: 'أذان التكبير السريع (٢٠)',
    subtitleAr: 'مناسب للتنبيهات الفورية',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan20.mp3',
  },
  {
    id: 'azan_21',
    nameAr: 'أذان الختام الندي (٢١)',
    subtitleAr: 'أداء خاشع قصير المدة',
    category: 'classic',
    url: 'https://www.islamcan.com/audio/adhan/azan21.mp3',
  },
  {
    id: 'chime',
    nameAr: 'نغمة أذان هادئة',
    subtitleAr: 'تعمل دائماً بدون اتصال بالإنترنت',
    category: 'offline',
  },
];

const ADHAN_VOICE_STORAGE_KEY = 'alhamdulillah_adhan_voice_id';
const ADHAN_OFFLINE_CACHE = 'alhamdulillah-adhan-offline-v1';

export function getAdhanProxyUrl(voiceId: AdhanVoiceId): string {
  return `/api/audio/adhan/${encodeURIComponent(voiceId)}`;
}

export function getSavedAdhanVoiceId(): AdhanVoiceId {
  try {
    const saved = localStorage.getItem(ADHAN_VOICE_STORAGE_KEY);
    if (saved && ADHAN_VOICES.some((v) => v.id === saved)) {
      return saved as AdhanVoiceId;
    }
  } catch {
    // ignore
  }
  return 'makkah';
}

export function saveAdhanVoiceId(id: AdhanVoiceId): void {
  try {
    localStorage.setItem(ADHAN_VOICE_STORAGE_KEY, id);
  } catch {
    // ignore
  }
}

async function isValidAudioBlob(blob: Blob): Promise<boolean> {
  if (blob.size < 8192) return false;
  const cType = (blob.type || '').toLowerCase();
  if (cType.includes('text/html') || cType.includes('xml') || cType.includes('json')) {
    return false;
  }
  try {
    const headText = (await blob.slice(0, 64).text()).trimStart().toLowerCase();
    if (
      headText.startsWith('<!doctype') ||
      headText.startsWith('<html') ||
      headText.startsWith('<?xml') ||
      headText.startsWith('{')
    ) {
      return false;
    }
  } catch {
    // ignore slice text failure
  }
  return true;
}

export async function cacheAdhanVoiceOffline(voiceId: AdhanVoiceId): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window) || voiceId === 'chime') {
    return false;
  }
  const proxyUrl = getAdhanProxyUrl(voiceId);
  try {
    const cache = await caches.open(ADHAN_OFFLINE_CACHE);
    const existing = await cache.match(proxyUrl);
    if (existing && existing.ok) {
      const existingBlob = await existing.clone().blob();
      if (await isValidAudioBlob(existingBlob)) {
        return true;
      }
      await cache.delete(proxyUrl);
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return false;
    }

    const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(16_000) });
    if (!res.ok) return false;
    const cType = (res.headers.get('content-type') || '').toLowerCase();
    if (cType && !cType.startsWith('audio/') && !cType.includes('octet-stream')) {
      return false;
    }
    const clone = res.clone();
    const blob = await res.blob();
    if (!(await isValidAudioBlob(blob))) return false;
    await cache.put(proxyUrl, clone);
    return true;
  } catch {
    return false;
  }
}

export async function isAdhanVoiceCachedOffline(voiceId: AdhanVoiceId): Promise<boolean> {
  if (voiceId === 'chime') return true;
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await caches.open(ADHAN_OFFLINE_CACHE);
    const hit = await cache.match(getAdhanProxyUrl(voiceId));
    return Boolean(hit && hit.ok);
  } catch {
    return false;
  }
}

export async function getCachedAdhanVoiceIds(): Promise<AdhanVoiceId[]> {
  if (typeof window === 'undefined' || !('caches' in window)) return ['chime'];
  try {
    const cache = await caches.open(ADHAN_OFFLINE_CACHE);
    const keys = await cache.keys();
    const cachedSet = new Set<string>();
    for (const req of keys) {
      try {
        const u = new URL(req.url);
        const parts = u.pathname.split('/');
        const id = decodeURIComponent(parts[parts.length - 1] || '');
        if (id) cachedSet.add(id);
      } catch {
        // ignore malformed cache key
      }
    }
    const result: AdhanVoiceId[] = ['chime'];
    for (const v of ADHAN_VOICES) {
      if (v.id !== 'chime' && cachedSet.has(v.id)) {
        result.push(v.id);
      }
    }
    return result;
  } catch {
    return ['chime'];
  }
}

export async function cacheAllAdhanVoicesOffline(
  onProgress?: (completed: number, total: number, lastVoiceId?: AdhanVoiceId) => void
): Promise<{ cachedCount: number; total: number }> {
  const downloadable = ADHAN_VOICES.filter((v) => v.id !== 'chime' && Boolean(v.url));
  const total = downloadable.length;
  let completed = 0;

  // Check already-cached entries first, then fetch remaining in small concurrent batches of 3
  const missing: AdhanVoiceOption[] = [];
  for (const voice of downloadable) {
    const already = await isAdhanVoiceCachedOffline(voice.id);
    if (already) {
      completed += 1;
      onProgress?.(completed, total, voice.id);
    } else {
      missing.push(voice);
    }
  }

  const concurrency = 3;
  for (let i = 0; i < missing.length; i += concurrency) {
    if (typeof navigator !== 'undefined' && !navigator.onLine) break;
    const batch = missing.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (voice) => {
        const ok = await cacheAdhanVoiceOffline(voice.id);
        if (ok) {
          completed += 1;
        }
        onProgress?.(completed, total, voice.id);
      })
    );
  }

  const cachedIds = await getCachedAdhanVoiceIds();
  const realCount = cachedIds.filter((id) => id !== 'chime').length;
  return { cachedCount: realCount, total };
}

export async function warmTopAdhanVoicesOffline(selectedVoiceId: AdhanVoiceId): Promise<number> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;
  const essentials: AdhanVoiceId[] = Array.from(
    new Set<AdhanVoiceId>([
      selectedVoiceId,
      'makkah',
      'madinah',
      'abdulbasit',
      'alafasy',
      'aladhan_5',
    ])
  ).filter((id) => id !== 'chime');

  let warmed = 0;
  for (const id of essentials) {
    const ok = await cacheAdhanVoiceOffline(id);
    if (ok) warmed += 1;
  }
  return warmed;
}

let sharedAudioCtx: AudioContext | null = null;
let singletonAdhanAudio: HTMLAudioElement | null = null;
let adhanAudioUnlocked = false;
let activeAdhanBlobUrl: string | null = null;
let activeChimeGain: GainNode | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let chimeEndTimer: ReturnType<typeof setTimeout> | null = null;
let currentRequestToken = 0;
let activePlayingVoiceId: AdhanVoiceId | null = null;
const listeners = new Set<(playing: boolean, voiceId: AdhanVoiceId | null) => void>();

function revokeAdhanBlobUrl() {
  if (activeAdhanBlobUrl) {
    try {
      URL.revokeObjectURL(activeAdhanBlobUrl);
    } catch {
      // ignore
    }
    activeAdhanBlobUrl = null;
  }
}

function setAdhanMediaSession(voiceNameAr: string) {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'أذان الصلاة — تطبيق الحمدلله',
      artist: voiceNameAr,
      album: 'مواقيت الصلاة والأذان',
      artwork: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
    });
  } catch {
    // ignore unsupported mediaSession
  }
}

function notifyListeners(playing: boolean, voiceId: AdhanVoiceId | null) {
  activePlayingVoiceId = playing ? voiceId : null;
  listeners.forEach((cb) => {
    try {
      cb(playing, activePlayingVoiceId);
    } catch {
      // ignore
    }
  });
}

function stopActiveBufferSource(): void {
  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // ignore
    }
    activeBufferSource = null;
  }
}

function stopAdhanChime(): void {
  if (chimeEndTimer) {
    clearTimeout(chimeEndTimer);
    chimeEndTimer = null;
  }
  if (activeChimeGain) {
    try {
      activeChimeGain.disconnect();
    } catch {
      // ignore
    }
    activeChimeGain = null;
  }
}

function getSingletonAdhanAudio(): HTMLAudioElement {
  if (!singletonAdhanAudio) {
    const audio = new Audio();
    audio.loop = false;
    audio.preload = 'auto';
    audio.addEventListener('ended', () => {
      revokeAdhanBlobUrl();
      if (activePlayingVoiceId && activePlayingVoiceId !== 'chime') {
        notifyListeners(false, null);
      }
    });
    audio.addEventListener('error', () => {
      // Ignore error emitted when src is cleared intentionally on stop/switch or during offline chime fallback
      if (!audio.getAttribute('src') || activePlayingVoiceId === 'chime' || activeBufferSource) return;
      revokeAdhanBlobUrl();
      notifyListeners(false, null);
    });
    singletonAdhanAudio = audio;
  }
  return singletonAdhanAudio;
}

export function subscribeAdhanPlayback(
  cb: (playing: boolean, voiceId: AdhanVoiceId | null) => void
): () => void {
  listeners.add(cb);
  cb(isAdhanVoicePlaying(), activePlayingVoiceId);
  return () => {
    listeners.delete(cb);
  };
}

export function getPlayingAdhanVoiceId(): AdhanVoiceId | null {
  return isAdhanVoicePlaying() ? activePlayingVoiceId : null;
}

export function isAdhanVoicePlaying(): boolean {
  if (activePlayingVoiceId === 'chime' && activeChimeGain) return true;
  if (activeBufferSource && activePlayingVoiceId) return true;
  return Boolean(
    singletonAdhanAudio &&
      singletonAdhanAudio.getAttribute('src') &&
      !singletonAdhanAudio.paused &&
      !singletonAdhanAudio.ended
  );
}

export function stopAdhanVoice(): void {
  currentRequestToken += 1;
  stopAdhanChime();
  stopActiveBufferSource();
  if (singletonAdhanAudio) {
    try {
      singletonAdhanAudio.pause();
      singletonAdhanAudio.currentTime = 0;
      singletonAdhanAudio.removeAttribute('src');
      singletonAdhanAudio.load();
    } catch {
      // ignore
    }
  }
  revokeAdhanBlobUrl();
  notifyListeners(false, null);
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export async function primeAdhanAudio(): Promise<void> {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      // Ignore if called outside user gesture
    }
  }
  // Synchronously unlock singleton HTMLAudioElement on user interaction so mobile/iFrame playback stays allowed
  if (!adhanAudioUnlocked && typeof window !== 'undefined' && !isAdhanVoicePlaying()) {
    try {
      const audio = getSingletonAdhanAudio();
      if (!audio.getAttribute('src')) {
        audio.muted = true;
        // Minimal silent WAV header (44 bytes)
        audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            adhanAudioUnlocked = true;
            audio.pause();
            audio.muted = false;
            audio.removeAttribute('src');
          }).catch(() => {
            audio.muted = false;
            audio.removeAttribute('src');
          });
        }
      }
    } catch {
      // ignore
    }
  }
}

async function playBlobThroughAudioContext(
  blob: Blob,
  voiceId: AdhanVoiceId,
  voiceNameAr: string,
  token: number
): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (token !== currentRequestToken) return false;
    const arrayBuffer = await blob.arrayBuffer();
    if (token !== currentRequestToken) return false;
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    if (token !== currentRequestToken) return false;

    stopActiveBufferSource();
    const src = ctx.createBufferSource();
    src.buffer = decoded;
    src.connect(ctx.destination);
    activeBufferSource = src;
    setAdhanMediaSession(voiceNameAr);
    notifyListeners(true, voiceId);
    src.onended = () => {
      if (activeBufferSource === src) {
        activeBufferSource = null;
      }
      if (token === currentRequestToken) {
        notifyListeners(false, null);
      }
    };
    src.start(0);
    return true;
  } catch {
    stopActiveBufferSource();
    return false;
  }
}

async function playAudioBlobSafely(
  blob: Blob,
  audio: HTMLAudioElement,
  voiceId: AdhanVoiceId,
  voiceNameAr: string,
  token: number
): Promise<boolean> {
  if (!(await isValidAudioBlob(blob))) return false;
  if (token !== currentRequestToken) return false;

  const objectUrl = URL.createObjectURL(blob);
  revokeAdhanBlobUrl();
  activeAdhanBlobUrl = objectUrl;
  try {
    audio.muted = false;
    audio.loop = false;
    audio.src = objectUrl;
    audio.load();
    setAdhanMediaSession(voiceNameAr);
    notifyListeners(true, voiceId);
    await audio.play();
    if (token !== currentRequestToken) return false;
    return true;
  } catch (err) {
    if (token !== currentRequestToken) return false;
    if (err instanceof DOMException && err.name === 'AbortError') return false;
    revokeAdhanBlobUrl();
    try {
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // ignore
    }
    // Fallback to Web Audio AudioContext decode if HTMLAudioElement was blocked after async gap
    return await playBlobThroughAudioContext(blob, voiceId, voiceNameAr, token);
  }
}

export async function playAdhanChime(expectedToken?: number): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;

  stopAdhanChime();

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    if (expectedToken !== undefined && expectedToken !== currentRequestToken) {
      return false;
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(1, ctx.currentTime);
    masterGain.connect(ctx.destination);
    activeChimeGain = masterGain;

    const now = ctx.currentTime;
    const notes = [
      { freq: 293.66, start: 0.0, dur: 0.55, peak: 0.14 },
      { freq: 349.23, start: 0.45, dur: 0.55, peak: 0.16 },
      { freq: 369.99, start: 0.9, dur: 0.65, peak: 0.18 },
      { freq: 440.0, start: 1.45, dur: 1.1, peak: 0.2 },
    ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(note.freq * 2, now + note.start);

      const harmonicGain = ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.18, now + note.start);

      gain.gain.setValueAtTime(0.0001, now + note.start);
      gain.gain.exponentialRampToValueAtTime(note.peak, now + note.start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + note.start + note.dur);

      osc.connect(gain);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(gain);
      gain.connect(masterGain);

      osc.start(now + note.start);
      harmonic.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.05);
      harmonic.stop(now + note.start + note.dur + 0.05);
    }

    const tokenAtStart = expectedToken ?? currentRequestToken;
    chimeEndTimer = setTimeout(() => {
      stopAdhanChime();
      if (tokenAtStart === currentRequestToken && activePlayingVoiceId === 'chime') {
        notifyListeners(false, null);
      }
    }, 2650);

    return true;
  } catch {
    stopAdhanChime();
    return false;
  }
}

export async function playAdhanVoice(voiceId?: AdhanVoiceId): Promise<'voice' | 'chime' | 'none'> {
  const chosenId = voiceId ?? getSavedAdhanVoiceId();
  const option = ADHAN_VOICES.find((v) => v.id === chosenId) ?? ADHAN_VOICES[0];

  const token = ++currentRequestToken;
  stopAdhanChime();
  stopActiveBufferSource();

  // Synchronously resume AudioContext inside user gesture if available
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const audio = getSingletonAdhanAudio();
  try {
    audio.muted = false;
    audio.pause();
    audio.currentTime = 0;
  } catch {
    // ignore
  }
  revokeAdhanBlobUrl();

  if (option.id === 'chime' || !option.url) {
    try {
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // ignore
    }
    notifyListeners(true, 'chime');
    const ok = await playAdhanChime(token);
    if (!ok && token === currentRequestToken) {
      notifyListeners(false, null);
    }
    return ok ? 'chime' : 'none';
  }

  const proxyUrl = getAdhanProxyUrl(option.id);

  // 1. Offline/Instant CacheStorage Playback (with AudioContext decode fallback if gesture expired)
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cache = await caches.open(ADHAN_OFFLINE_CACHE);
      const cached = await cache.match(proxyUrl);
      if (token !== currentRequestToken) return 'none';
      if (cached && cached.ok) {
        const blob = await cached.blob();
        if (token !== currentRequestToken) return 'none';
        const played = await playAudioBlobSafely(blob, audio, option.id, option.nameAr, token);
        if (played) return 'voice';
        if (token !== currentRequestToken) return 'none';
        // Remove invalid cached entry so we re-fetch clean audio online
        await cache.delete(proxyUrl).catch(() => {});
      }
    }
  } catch {
    if (token !== currentRequestToken) return 'none';
    revokeAdhanBlobUrl();
  }

  // Offline and selected voice not cached yet -> try any other already-cached Adhan voice before falling back to chime
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    try {
      if (typeof window !== 'undefined' && 'caches' in window) {
        const cache = await caches.open(ADHAN_OFFLINE_CACHE);
        const cachedIds = await getCachedAdhanVoiceIds();
        const fallbackVoiceId = cachedIds.find((id) => id !== 'chime');
        if (fallbackVoiceId) {
          const fallbackOpt = ADHAN_VOICES.find((v) => v.id === fallbackVoiceId);
          const fallbackHit = await cache.match(getAdhanProxyUrl(fallbackVoiceId));
          if (fallbackHit && fallbackHit.ok) {
            const blob = await fallbackHit.blob();
            if (token !== currentRequestToken) return 'none';
            const played = await playAudioBlobSafely(
              blob,
              audio,
              fallbackVoiceId,
              fallbackOpt?.nameAr ?? option.nameAr,
              token
            );
            if (played) return 'voice';
            if (token !== currentRequestToken) return 'none';
          }
        }
      }
    } catch {
      revokeAdhanBlobUrl();
    }

    try {
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // ignore
    }
    notifyListeners(true, 'chime');
    const ok = await playAdhanChime(token);
    if (!ok && token === currentRequestToken) {
      notifyListeners(false, null);
    }
    return ok ? 'chime' : 'none';
  }

  // 2. Online: play via same-origin caching proxy (/api/audio/adhan/:id) AND warm cache cleanly
  const tryPlaySrc = async (srcUrl: string): Promise<boolean> => {
    audio.muted = false;
    audio.loop = false;
    audio.src = srcUrl;
    audio.load();
    setAdhanMediaSession(option.nameAr);
    notifyListeners(true, option.id);
    await audio.play();
    return true;
  };

  try {
    await tryPlaySrc(proxyUrl);
    if (token !== currentRequestToken) return 'none';
    cacheAdhanVoiceOffline(option.id).catch(() => {});
    return 'voice';
  } catch (err) {
    if (token !== currentRequestToken) return 'none';
    if (err instanceof DOMException && err.name === 'AbortError') return 'none';

    // Try fetching blob via proxy & playing via ObjectURL / Web Audio decodeAudioData
    try {
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(15_000) });
      if (token !== currentRequestToken) return 'none';
      if (res.ok) {
        const clone = res.clone();
        const blob = await res.blob();
        if (await isValidAudioBlob(blob)) {
          if (typeof window !== 'undefined' && 'caches' in window) {
            caches
              .open(ADHAN_OFFLINE_CACHE)
              .then((c) => c.put(proxyUrl, clone))
              .catch(() => {});
          }
          const played = await playAudioBlobSafely(blob, audio, option.id, option.nameAr, token);
          if (played) return 'voice';
          if (token !== currentRequestToken) return 'none';
        }
      }
    } catch {
      if (token !== currentRequestToken) return 'none';
    }

    // Try direct upstream mirror as last voice resort
    try {
      await tryPlaySrc(option.url);
      if (token !== currentRequestToken) return 'none';
      cacheAdhanVoiceOffline(option.id).catch(() => {});
      return 'voice';
    } catch (err2) {
      if (token !== currentRequestToken) return 'none';
      if (err2 instanceof DOMException && err2.name === 'AbortError') return 'none';
    }

    try {
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // ignore
    }
    notifyListeners(true, 'chime');
    const ok = await playAdhanChime(token);
    if (!ok && token === currentRequestToken) {
      notifyListeners(false, null);
    }
    return ok ? 'chime' : 'none';
  }
}
