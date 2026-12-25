// Real Male Arabic Voice Engine (Server Gemini Male TTS 'Charon'/'Fenrir' + Browser Cache + Offline Male Speech Fallback)
// Used for "اقتربت صلاة [اسم الصلاة]" and Dhikr voice reminders inside and outside the app.

const VOICE_CACHE_NAME = 'alhamdulillah-voice-tts-v1';

let speechAudioCtx: AudioContext | null = null;
let ttsAudioEl: HTMLAudioElement | null = null;
let activeBlobUrl: string | null = null;
let activeTtsBufferSource: AudioBufferSourceNode | null = null;
let voicesWarmed = false;
let speechToken = 0;

function revokeActiveBlobUrl() {
  if (activeBlobUrl) {
    try {
      URL.revokeObjectURL(activeBlobUrl);
    } catch {
      // ignore
    }
    activeBlobUrl = null;
  }
}

function stopActiveTtsBufferSource() {
  if (activeTtsBufferSource) {
    try {
      activeTtsBufferSource.onended = null;
      activeTtsBufferSource.stop();
      activeTtsBufferSource.disconnect();
    } catch {
      // ignore
    }
    activeTtsBufferSource = null;
  }
}

function getSpeechAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!speechAudioCtx) {
    try {
      speechAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  return speechAudioCtx;
}

function getTtsAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!ttsAudioEl) {
    const el = new Audio();
    el.preload = 'none';
    ttsAudioEl = el;
  }
  return ttsAudioEl;
}

export function unlockArabicSpeech(): void {
  const ctx = getSpeechAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && !voicesWarmed) {
    voicesWarmed = true;
    try {
      window.speechSynthesis.getVoices();
    } catch {
      // ignore unsupported browsers
    }
  }
}

const FEMALE_VOICE_HINT =
  /female|woman|girl|zeina|laila|salma|mariam|amira|rana|sara|hana|fatima|noura|layla|hoda|amina|zahra|سامية|فاطمة|ليلى|سارة|مريم|نورة|زينة|هناء|آمنة/i;
const MALE_VOICE_HINT =
  /male|tarik|maged|tariq|omar|ahmed|hassan|youssef|khalid|karim|naayf|majed|hamza|bassel|faisal|طارق|ماجد|عمر|أحمد|محمد|خالد|نايف|باسل|فيصل|يوسف|كريم/i;

function pickMaleArabicVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const arVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ar'));
  if (arVoices.length === 0) return undefined;

  const explicitMale = arVoices.find((v) => MALE_VOICE_HINT.test(v.name));
  if (explicitMale) return explicitMale;

  const nonFemale = arVoices.filter((v) => !FEMALE_VOICE_HINT.test(v.name));
  if (nonFemale.length > 0) {
    return (
      nonFemale.find((v) => /sa|eg|ae/i.test(v.lang)) ??
      nonFemale[0]
    );
  }

  // Last resort if device only ships a single Arabic voice
  return arVoices.find((v) => /sa|eg|ae/i.test(v.lang)) ?? arVoices[0];
}

async function resolveMaleArabicVoice(): Promise<SpeechSynthesisVoice | undefined> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;

  const immediate = pickMaleArabicVoice(window.speechSynthesis.getVoices());
  if (immediate) return immediate;

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      try {
        window.speechSynthesis.removeEventListener('voiceschanged', onChanged);
      } catch {
        // ignore
      }
      resolve(pickMaleArabicVoice(window.speechSynthesis.getVoices()));
    };
    const onChanged = () => finish();
    try {
      window.speechSynthesis.addEventListener('voiceschanged', onChanged);
    } catch {
      // ignore
    }
    setTimeout(finish, 320);
  });
}

export async function playAttentionCueChime(): Promise<boolean> {
  const ctx = getSpeechAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, start: 0, dur: 0.16, peak: 0.085 },
      { freq: 659.25, start: 0.11, dur: 0.24, peak: 0.105 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      gain.gain.setValueAtTime(0.0001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(n.peak, now + n.start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.04);
    }
    return true;
  } catch {
    return false;
  }
}

export function stopArabicAnnouncement(): void {
  speechToken += 1;
  stopActiveTtsBufferSource();
  if (ttsAudioEl) {
    try {
      ttsAudioEl.onended = null;
      ttsAudioEl.onerror = null;
      ttsAudioEl.pause();
      ttsAudioEl.currentTime = 0;
      ttsAudioEl.removeAttribute('src');
      ttsAudioEl.load();
    } catch {
      // ignore
    }
  }
  revokeActiveBlobUrl();

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

const TTS_QUOTA_COOLDOWN_KEY = 'alhamdulillah_tts_quota_until_ms';
let ttsQuotaCooldownMemoryUntil = 0;

export function isTtsServerQuotaExhausted(): boolean {
  const now = Date.now();
  if (now < ttsQuotaCooldownMemoryUntil) return true;
  if (typeof window !== 'undefined') {
    try {
      const saved = Number(window.sessionStorage.getItem(TTS_QUOTA_COOLDOWN_KEY) || '0');
      if (Number.isFinite(saved) && now < saved) {
        ttsQuotaCooldownMemoryUntil = saved;
        return true;
      }
    } catch {
      // ignore storage access issues
    }
  }
  return false;
}

function markTtsServerQuotaExhausted(retryAfterSeconds = 1800): void {
  const clampedSeconds = Math.min(86400, Math.max(60, Math.round(retryAfterSeconds || 1800)));
  const until = Date.now() + clampedSeconds * 1000;
  if (until > ttsQuotaCooldownMemoryUntil) {
    ttsQuotaCooldownMemoryUntil = until;
  }
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(TTS_QUOTA_COOLDOWN_KEY, String(ttsQuotaCooldownMemoryUntil));
    } catch {
      // ignore storage access issues
    }
  }
}

function buildVoiceTtsPath(cleanText: string, voiceName: 'Charon' | 'Fenrir' = 'Charon'): string {
  return `/api/voice/arabic-tts?text=${encodeURIComponent(cleanText)}&voice=${voiceName}`;
}

async function fetchOrReadCachedVoiceBlob(
  cleanText: string,
  voiceName: 'Charon' | 'Fenrir' = 'Charon'
): Promise<Blob | null> {
  if (typeof window === 'undefined') return null;
  const ttsPath = buildVoiceTtsPath(cleanText, voiceName);

  try {
    if ('caches' in window) {
      const cache = await caches.open(VOICE_CACHE_NAME);
      const cached = await cache.match(ttsPath);
      if (cached && cached.ok) {
        const cType = cached.headers.get('content-type') || '';
        if (cType.startsWith('audio/')) {
          const blob = await cached.blob();
          if (blob.size > 64) return blob;
        }
      }
    }
  } catch {
    // proceed to network fetch
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return null;
  }

  if (isTtsServerQuotaExhausted()) {
    return null;
  }

  try {
    const res = await fetch(ttsPath, {
      signal: AbortSignal.timeout(7500),
    });
    if (
      res.status === 204 ||
      res.status === 429 ||
      res.headers.get('x-tts-quota-exhausted') === '1' ||
      res.headers.get('x-tts-fallback') === 'browser-speech'
    ) {
      const retrySec = Number(res.headers.get('retry-after') || '1800');
      markTtsServerQuotaExhausted(Number.isFinite(retrySec) ? retrySec : 1800);
      return null;
    }
    if (!res.ok) return null;
    const cType = res.headers.get('content-type') || '';
    if (!cType.startsWith('audio/')) return null;

    const cloned = res.clone();
    const blob = await res.blob();
    if (blob.size <= 64) return null;

    if ('caches' in window) {
      caches
        .open(VOICE_CACHE_NAME)
        .then((cache) => cache.put(ttsPath, cloned))
        .catch(() => {});
    }
    return blob;
  } catch {
    return null;
  }
}

export async function precacheMaleArabicPhrase(
  rawText: string,
  voiceName: 'Charon' | 'Fenrir' = 'Charon'
): Promise<boolean> {
  const cleanText = rawText.replace(/[·•|]+/g, '، ').replace(/\s+/g, ' ').trim();
  if (!cleanText) return false;
  const blob = await fetchOrReadCachedVoiceBlob(cleanText, voiceName);
  return Boolean(blob);
}

export async function cacheAllCoreArabicPhrases(
  phrases: string[],
  onProgress?: (completed: number, total: number) => void,
  voiceName: 'Charon' | 'Fenrir' = 'Charon'
): Promise<{ cachedCount: number; total: number }> {
  const unique = Array.from(
    new Set(
      phrases
        .map((p) => p.replace(/[·•|]+/g, '، ').replace(/\s+/g, ' ').trim())
        .filter(Boolean)
    )
  );
  const total = unique.length;
  let cachedCount = 0;
  for (const phrase of unique) {
    if (isTtsServerQuotaExhausted()) {
      break;
    }
    const ok = await precacheMaleArabicPhrase(phrase, voiceName);
    if (ok) cachedCount += 1;
    onProgress?.(cachedCount, total);
    if (isTtsServerQuotaExhausted()) {
      break;
    }
    await new Promise((r) => setTimeout(r, 80));
  }
  return { cachedCount, total };
}

export async function warmCorePrePrayerAnnouncements(
  _prePrayerMinutes = 10
): Promise<{ cachedCount: number; total: number }> {
  if (isTtsServerQuotaExhausted()) {
    return { cachedCount: 0, total: 5 };
  }
  const prayerNames = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
  const phrases = prayerNames.map((p) => `اقتربت صلاة ${p}`);
  return cacheAllCoreArabicPhrases(phrases, undefined, 'Charon');
}

export async function speakArabicAnnouncement(
  rawText: string,
  options?: {
    prefixChime?: boolean;
    rate?: number;
    voiceName?: 'Charon' | 'Fenrir';
    cancelPrevious?: boolean;
    onEnd?: () => void;
    onErrorFallback?: () => void;
  }
): Promise<boolean> {
  const cleanText = rawText.replace(/[·•|]+/g, '، ').replace(/\s+/g, ' ').trim();
  if (!cleanText) {
    options?.onEnd?.();
    return false;
  }

  const token = options?.cancelPrevious !== false ? ++speechToken : speechToken;

  if (options?.cancelPrevious !== false) {
    stopActiveTtsBufferSource();
    if (ttsAudioEl) {
      try {
        ttsAudioEl.onended = null;
        ttsAudioEl.onerror = null;
        ttsAudioEl.pause();
        ttsAudioEl.currentTime = 0;
        ttsAudioEl.removeAttribute('src');
      } catch {
        // ignore
      }
    }
    revokeActiveBlobUrl();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  if (options?.prefixChime !== false) {
    await playAttentionCueChime();
    await new Promise((r) => setTimeout(r, 220));
    if (token !== speechToken) return false;
  }

  // 1. Primary: Real Gemini Male Arabic Voice ('Charon' / 'Fenrir') via same-origin cached audio
  try {
    const audioBlob = await fetchOrReadCachedVoiceBlob(cleanText, options?.voiceName ?? 'Charon');
    if (token !== speechToken) return false;

    const audioEl = getTtsAudioElement();
    if (audioBlob && audioEl) {
      const objectUrl = URL.createObjectURL(audioBlob);
      revokeActiveBlobUrl();
      activeBlobUrl = objectUrl;

      let settled = false;
      const cleanupAndEnd = (failed: boolean) => {
        if (settled) return;
        settled = true;
        audioEl.onended = null;
        audioEl.onerror = null;
        if (activeBlobUrl === objectUrl) {
          revokeActiveBlobUrl();
        } else {
          try {
            URL.revokeObjectURL(objectUrl);
          } catch {
            // ignore
          }
        }
        if (token === speechToken) {
          if (failed) options?.onErrorFallback?.();
          options?.onEnd?.();
        }
      };

      const playbackPromise = await new Promise<boolean>((resolve) => {
        audioEl.onended = () => cleanupAndEnd(false);
        audioEl.onerror = () => {
          resolve(false);
          cleanupAndEnd(true);
        };
        audioEl.src = objectUrl;
        audioEl.load();
        audioEl
          .play()
          .then(() => {
            if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
              try {
                navigator.mediaSession.metadata = new MediaMetadata({
                  title: 'تذكير تطبيق الحمدلله',
                  artist: cleanText.slice(0, 80),
                  artwork: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
                });
              } catch {
                // ignore unsupported mediaSession
              }
            }
            resolve(true);
          })
          .catch(() => {
            resolve(false);
          });
      });

      if (playbackPromise) {
        return true;
      }
      // Clean up failed HTMLAudioElement blob and try Web Audio AudioContext decode fallback
      if (activeBlobUrl === objectUrl) {
        revokeActiveBlobUrl();
      }
      audioEl.onended = null;
      audioEl.onerror = null;

      const ctx = getSpeechAudioContext();
      if (ctx) {
        try {
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }
          if (token !== speechToken) return false;
          const arrBuf = await audioBlob.arrayBuffer();
          if (token !== speechToken) return false;
          const decoded = await ctx.decodeAudioData(arrBuf.slice(0));
          if (token !== speechToken) return false;
          stopActiveTtsBufferSource();
          const src = ctx.createBufferSource();
          src.buffer = decoded;
          src.connect(ctx.destination);
          activeTtsBufferSource = src;
          src.onended = () => {
            if (activeTtsBufferSource === src) activeTtsBufferSource = null;
            if (token === speechToken) options?.onEnd?.();
          };
          src.start(0);
          return true;
        } catch {
          stopActiveTtsBufferSource();
        }
      }
    }
  } catch {
    // Fall through cleanly to offline speechSynthesis fallback
  }

  if (token !== speechToken) return false;

  // 2. Fallback: Offline SpeechSynthesis filtered strictly for masculine Arabic voice + deeper male pitch
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options?.onErrorFallback?.();
    options?.onEnd?.();
    return false;
  }

  try {
    const arVoice = await resolveMaleArabicVoice();
    if (token !== speechToken) return false;

    const utter = new SpeechSynthesisUtterance(cleanText);
    if (arVoice) {
      utter.voice = arVoice;
    }
    utter.lang = arVoice?.lang || 'ar-SA';
    utter.rate = options?.rate ?? 0.9;
    utter.pitch = 0.84;
    utter.volume = 1.0;

    let finished = false;
    const safetyTimer = setTimeout(() => {
      if (!finished) {
        finished = true;
        if (token === speechToken) options?.onEnd?.();
      }
    }, Math.min(20000, Math.max(4500, cleanText.length * 145)));

    utter.onend = () => {
      if (finished) return;
      finished = true;
      clearTimeout(safetyTimer);
      if (token === speechToken) options?.onEnd?.();
    };

    utter.onerror = () => {
      if (finished) return;
      finished = true;
      clearTimeout(safetyTimer);
      if (token === speechToken) {
        options?.onErrorFallback?.();
        options?.onEnd?.();
      }
    };

    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    if (token === speechToken) {
      options?.onErrorFallback?.();
      options?.onEnd?.();
    }
    return false;
  }
}
