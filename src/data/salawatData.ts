import { speakArabicAnnouncement, stopArabicAnnouncement } from '../utils/arabicAnnouncement';

export interface SalawatPhrase {
  id: string;
  title?: string;
  phrase: string;
  virtue: string;
}

export const SALAWAT_PHRASES: SalawatPhrase[] = [
  {
    id: 'salawat-salla',
    phrase: 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ · اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    virtue: 'قال ﷺ: «مَن صلَّى عليَّ صلاةً صلَّى اللهُ عليه بها عشراً» (رواه مسلم)',
  },
  {
    id: 'salawat-full',
    phrase:
      'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    virtue: 'أكمل صيغ الصلاة على النبي ﷺ كما علمنا إياها عليه الصلاة والسلام',
  },
  {
    id: 'salawat-ummi',
    phrase: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ عَبْدِكَ وَرَسُولِكَ النَّبِيِّ الْأُمِّيِّ وَعَلَى آلِ مُحَمَّدٍ وَسَلِّمْ',
    virtue: 'من صلى عليّ واحدة حطّ الله عنه عشر خطيئات ورفعه عشر درجات (رواه النسائي)',
  },
  {
    id: 'salawat-dhakireen',
    phrase: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ عَدَدَ مَا ذَكَرَهُ الذَّاكِرُونَ وَغَفَلَ عَنْ ذِكْرِهِ الْغَافِلُونَ',
    virtue: 'أكثروا من الصلاة عليّ فإن صلاتكم معروضة عليّ، وتكفى بها الهموم ويغفر الذنب',
  },
  {
    id: 'salawat-shafaah',
    phrase: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ فِي الْأَوَّلِينَ وَالْآخِرِينَ وَفِي الْمَلَإِ الْأَعْلَى إِلَى يَوْمِ الدِّينِ',
    virtue: 'أولى الناس بي يوم القيامة أكثرهم عليّ صلاة (رواه الترمذي)',
  },
];

export const SALAWAT_INTERVAL_OPTIONS: { minutes: number; label: string }[] = [
  { minutes: 15, label: 'مكثف · كل ١٥ دقيقة' },
  { minutes: 30, label: 'عالي · كل ٣٠ دقيقة' },
  { minutes: 60, label: 'متوسط · كل ساعة' },
  { minutes: 120, label: 'منخفض · كل ساعتين' },
  { minutes: 240, label: 'نادر · ١-٣ يومياً' },
];

export type SalawatVoiceId =
  | 'tts-salla'
  | 'tts-ibrahimiyyah'
  | 'tts-salawat'
  | 'maher-salawat'
  | 'minshawi-salawat'
  | 'minshawi-mujawad-salawat'
  | 'abdulbasit-mujawad-salawat'
  | 'abdulbasit-murattal-salawat'
  | 'alafasy-salawat'
  | 'dosari-salawat'
  | 'husary-salawat'
  | 'sudais-salawat'
  | 'shuraim-salawat'
  | 'qatami-salawat'
  | 'ghamdi-salawat'
  | 'chime-soft'
  | 'chime-double';

export interface SalawatVoiceOption {
  id: SalawatVoiceId;
  nameAr: string;
  subtitleAr: string;
  url?: string;
  speechText?: string;
  type: 'recitation' | 'speech' | 'chime';
}

// Spoken "صلى الله عليه وسلم" default voice + verified 200 OK recitations of Surah Al-Ahzab 33:56
export const SALAWAT_VOICES: SalawatVoiceOption[] = [
  {
    id: 'tts-salla',
    nameAr: 'صوت ناطق: صلى الله عليه وسلم (الافتراضي)',
    subtitleAr: 'ينطق «صلى الله عليه وسلم · اللهم صلِّ وسلم على نبينا محمد» أو الذكر المختار بالصوت',
    speechText: 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    type: 'speech',
  },
  {
    id: 'tts-ibrahimiyyah',
    nameAr: 'صوت ناطق: الصلاة الإبراهيمية كاملة',
    subtitleAr: 'ينطق الصلاة الإبراهيمية كاملة بالعربية حتى بدون إنترنت',
    speechText:
      'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    type: 'speech',
  },
  {
    id: 'tts-salawat',
    nameAr: 'نطق صيغة الذكر المحددة بالصوت العربي',
    subtitleAr: 'يقرأ صيغة الذكر أو الصلاة على النبي ﷺ صوتياً فور ظهور التنبيه',
    type: 'speech',
  },
  {
    id: 'maher-salawat',
    nameAr: 'الشيخ ماهر المعيقلي',
    subtitleAr: 'تلاوة: ﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ...﴾',
    url: 'https://everyayah.com/data/MaherAlMuaiqly128kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'minshawi-salawat',
    nameAr: 'الشيخ محمد صديق المنشاوي (مرتل)',
    subtitleAr: 'تلاوة آية الصلاة على النبي ﷺ بصوت خاشع',
    url: 'https://everyayah.com/data/Minshawy_Murattal_128kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'minshawi-mujawad-salawat',
    nameAr: 'الشيخ محمد صديق المنشاوي (مجود)',
    subtitleAr: 'تسجيل مجود نادر لآية الصلاة على النبي ﷺ',
    url: 'https://everyayah.com/data/Minshawy_Mujawwad_192kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'abdulbasit-mujawad-salawat',
    nameAr: 'الشيخ عبدالباسط عبدالصمد (مجود)',
    subtitleAr: 'تلاوة مجودة خالدة لآية الصلاة على النبي ﷺ',
    url: 'https://everyayah.com/data/Abdul_Basit_Mujawwad_128kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'abdulbasit-murattal-salawat',
    nameAr: 'الشيخ عبدالباسط عبدالصمد (مرتل)',
    subtitleAr: 'تلاوة مرتلة لآية الصلاة على النبي ﷺ',
    url: 'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'alafasy-salawat',
    nameAr: 'الشيخ مشاري راشد العفاسي',
    subtitleAr: 'تلاوة عذبة لآية الصلاة على النبي ﷺ',
    url: 'https://everyayah.com/data/Alafasy_128kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'dosari-salawat',
    nameAr: 'الشيخ ياسر الدوسري',
    subtitleAr: 'أداء مؤثر من المسجد الحرام',
    url: 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'husary-salawat',
    nameAr: 'الشيخ محمود خليل الحصري',
    subtitleAr: 'تلاوة متقنة لآية الصلاة على النبي ﷺ',
    url: 'https://everyayah.com/data/Husary_128kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'sudais-salawat',
    nameAr: 'الشيخ عبدالرحمن السديس',
    subtitleAr: 'إمام المسجد الحرام بمكة المكرمة',
    url: 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'shuraim-salawat',
    nameAr: 'الشيخ سعود الشريم',
    subtitleAr: 'تلاوة خاشعة لآية الصلاة على النبي ﷺ',
    url: 'https://everyayah.com/data/Saood_ash-Shuraym_128kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'qatami-salawat',
    nameAr: 'الشيخ ناصر القطامي',
    subtitleAr: 'تلاوة ندية لآية الصلاة على النبي ﷺ',
    url: 'https://everyayah.com/data/Nasser_Alqatami_128kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'ghamdi-salawat',
    nameAr: 'الشيخ سعد الغامدي',
    subtitleAr: 'تلاوة هادئة لآية الصلاة على النبي ﷺ',
    url: 'https://everyayah.com/data/Ghamadi_40kbps/033056.mp3',
    type: 'recitation',
  },
  {
    id: 'chime-soft',
    nameAr: 'نغمة روحانية هادئة',
    subtitleAr: 'تعمل دائماً بدون اتصال بالإنترنت',
    type: 'chime',
  },
  {
    id: 'chime-double',
    nameAr: 'نغمة تسبيح مزدوجة',
    subtitleAr: 'رنة خفيفة للتذكير بالصلاة على النبي ﷺ بدون نت',
    type: 'chime',
  },
];

const SALAWAT_VOICE_STORAGE_KEY = 'alhamdulillah_salawat_voice_id';
const SALAWAT_VOICE_V2_KEY = 'alhamdulillah_salawat_voice_v2';
export const SALAWAT_OFFLINE_CACHE = 'alhamdulillah-salawat-offline-v1';

export function getSalawatProxyUrl(voiceId: SalawatVoiceId): string {
  return `/api/audio/salawat/${encodeURIComponent(voiceId)}`;
}

export async function isSalawatVoiceCachedOffline(voiceId: SalawatVoiceId): Promise<boolean> {
  const opt = SALAWAT_VOICES.find((v) => v.id === voiceId);
  if (!opt || opt.type === 'chime') return true;
  if (opt.type === 'speech') return true;
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await caches.open(SALAWAT_OFFLINE_CACHE);
    const hit = await cache.match(getSalawatProxyUrl(voiceId));
    return Boolean(hit && hit.ok);
  } catch {
    return false;
  }
}

export async function cacheSalawatVoiceOffline(voiceId: SalawatVoiceId): Promise<boolean> {
  const opt = SALAWAT_VOICES.find((v) => v.id === voiceId);
  if (!opt || opt.type !== 'recitation' || typeof window === 'undefined' || !('caches' in window)) {
    return false;
  }
  const proxyUrl = getSalawatProxyUrl(voiceId);
  try {
    const cache = await caches.open(SALAWAT_OFFLINE_CACHE);
    const existing = await cache.match(proxyUrl);
    if (existing && existing.ok) return true;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return false;

    const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return false;
    const cType = res.headers.get('content-type') || '';
    if (!cType.startsWith('audio/') && !cType.includes('octet-stream')) return false;
    const clone = res.clone();
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 4096) return false;
    await cache.put(proxyUrl, clone);
    return true;
  } catch {
    return false;
  }
}

export async function getCachedSalawatVoiceIds(): Promise<SalawatVoiceId[]> {
  if (typeof window === 'undefined' || !('caches' in window)) return [];
  try {
    const cache = await caches.open(SALAWAT_OFFLINE_CACHE);
    const keys = await cache.keys();
    const cachedSet = new Set<string>();
    for (const req of keys) {
      try {
        const u = new URL(req.url);
        const parts = u.pathname.split('/');
        const id = decodeURIComponent(parts[parts.length - 1] || '');
        if (id) cachedSet.add(id);
      } catch {
        // ignore
      }
    }
    return SALAWAT_VOICES.filter((v) => v.type === 'recitation' && cachedSet.has(v.id)).map((v) => v.id);
  } catch {
    return [];
  }
}

export async function cacheAllSalawatVoicesOffline(
  onProgress?: (completed: number, total: number, lastVoiceId?: SalawatVoiceId) => void
): Promise<{ cachedCount: number; total: number }> {
  const recitations = SALAWAT_VOICES.filter((v) => v.type === 'recitation');
  const total = recitations.length;
  let completed = 0;

  for (const voice of recitations) {
    const already = await isSalawatVoiceCachedOffline(voice.id);
    if (!already && (typeof navigator === 'undefined' || navigator.onLine)) {
      await cacheSalawatVoiceOffline(voice.id);
      await new Promise((r) => setTimeout(r, 80));
    }
    if (already || (await isSalawatVoiceCachedOffline(voice.id))) {
      completed += 1;
    }
    onProgress?.(completed, total, voice.id);
  }

  const cachedIds = await getCachedSalawatVoiceIds();
  return { cachedCount: cachedIds.length, total };
}

export function getSavedSalawatVoiceId(): SalawatVoiceId {
  try {
    const saved = localStorage.getItem(SALAWAT_VOICE_STORAGE_KEY);
    const migrated = localStorage.getItem(SALAWAT_VOICE_V2_KEY) === '1';
    if (!migrated) {
      localStorage.setItem(SALAWAT_VOICE_V2_KEY, '1');
      if (!saved || saved === 'maher-salawat') {
        localStorage.setItem(SALAWAT_VOICE_STORAGE_KEY, 'tts-salla');
        return 'tts-salla';
      }
    }
    if (saved && SALAWAT_VOICES.some((v) => v.id === saved)) {
      return saved as SalawatVoiceId;
    }
  } catch {
    // ignore
  }
  return 'tts-salla';
}

export function saveSalawatVoiceId(id: SalawatVoiceId): void {
  try {
    localStorage.setItem(SALAWAT_VOICE_V2_KEY, '1');
    localStorage.setItem(SALAWAT_VOICE_STORAGE_KEY, id);
  } catch {
    // ignore
  }
}

let singletonSalawatAudio: HTMLAudioElement | null = null;
let activeSalawatBlobUrl: string | null = null;
let playingSalawatVoiceId: SalawatVoiceId | null = null;
let salawatRequestToken = 0;
let activeSalawatChimeGain: GainNode | null = null;
let salawatChimeTimer: ReturnType<typeof setTimeout> | null = null;
let salawatAudioCtx: AudioContext | null = null;
const salawatListeners = new Set<(playing: boolean, voiceId: SalawatVoiceId | null) => void>();

function revokeSalawatBlobUrl() {
  if (activeSalawatBlobUrl) {
    try {
      URL.revokeObjectURL(activeSalawatBlobUrl);
    } catch {
      // ignore
    }
    activeSalawatBlobUrl = null;
  }
}

function notifySalawatListeners(playing: boolean, voiceId: SalawatVoiceId | null) {
  playingSalawatVoiceId = playing ? voiceId : null;
  salawatListeners.forEach((cb) => {
    try {
      cb(playing, playingSalawatVoiceId);
    } catch {
      // ignore
    }
  });
}

function stopSalawatChime(): void {
  if (salawatChimeTimer) {
    clearTimeout(salawatChimeTimer);
    salawatChimeTimer = null;
  }
  if (activeSalawatChimeGain) {
    try {
      activeSalawatChimeGain.disconnect();
    } catch {
      // ignore
    }
    activeSalawatChimeGain = null;
  }
}

function getSingletonSalawatAudio(): HTMLAudioElement {
  if (!singletonSalawatAudio) {
    const audio = new Audio();
    audio.loop = false;
    audio.preload = 'none';
    audio.addEventListener('ended', () => {
      revokeSalawatBlobUrl();
      if (playingSalawatVoiceId && playingSalawatVoiceId !== 'chime-soft' && playingSalawatVoiceId !== 'chime-double') {
        notifySalawatListeners(false, null);
      }
    });
    audio.addEventListener('error', () => {
      if (
        !audio.getAttribute('src') ||
        playingSalawatVoiceId === 'chime-soft' ||
        playingSalawatVoiceId === 'chime-double'
      ) {
        return;
      }
      revokeSalawatBlobUrl();
      notifySalawatListeners(false, null);
    });
    singletonSalawatAudio = audio;
  }
  return singletonSalawatAudio;
}

export function subscribeSalawatPlayback(
  cb: (playing: boolean, voiceId: SalawatVoiceId | null) => void
): () => void {
  salawatListeners.add(cb);
  cb(Boolean(playingSalawatVoiceId), playingSalawatVoiceId);
  return () => {
    salawatListeners.delete(cb);
  };
}

export function stopSalawatVoice(): void {
  salawatRequestToken += 1;
  stopSalawatChime();
  if (singletonSalawatAudio) {
    try {
      singletonSalawatAudio.pause();
      singletonSalawatAudio.currentTime = 0;
      singletonSalawatAudio.removeAttribute('src');
      singletonSalawatAudio.load();
    } catch {
      // ignore
    }
  }
  revokeSalawatBlobUrl();
  stopArabicAnnouncement();
  notifySalawatListeners(false, null);
}

export async function playSalawatGentleChime(
  variant: 'soft' | 'double' = 'soft',
  expectedToken?: number
): Promise<void> {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  stopSalawatChime();

  try {
    if (!salawatAudioCtx) {
      salawatAudioCtx = new AudioCtx();
    }
    const ctx = salawatAudioCtx;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (expectedToken !== undefined && expectedToken !== salawatRequestToken) {
      return;
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(1, ctx.currentTime);
    masterGain.connect(ctx.destination);
    activeSalawatChimeGain = masterGain;

    const now = ctx.currentTime;
    const notes =
      variant === 'double'
        ? [
            { freq: 440, start: 0, dur: 0.22 },
            { freq: 587.33, start: 0.14, dur: 0.24 },
            { freq: 659.25, start: 0.34, dur: 0.45 },
          ]
        : [
            { freq: 523.25, start: 0, dur: 0.25 },
            { freq: 659.25, start: 0.16, dur: 0.45 },
          ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      gain.gain.setValueAtTime(0.0001, now + n.start);
      gain.gain.exponentialRampToValueAtTime(0.11, now + n.start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.04);
    }

    const tokenAtStart = expectedToken ?? salawatRequestToken;
    salawatChimeTimer = setTimeout(() => {
      stopSalawatChime();
      if (tokenAtStart === salawatRequestToken) {
        notifySalawatListeners(false, null);
      }
    }, 950);
  } catch {
    stopSalawatChime();
  }
}

export function isSalawatPhraseText(phraseText: string): boolean {
  const trimmed = phraseText.trim();
  if (!trimmed) return false;
  return /مُحَمَّد|محمد|صَلِّ|صلَّى|صَلَّ|نَبِيِّنَا|رسول\s*الله|الإبراهيمية|ﷺ/.test(trimmed);
}

export async function playSalawatVoice(
  voiceId?: SalawatVoiceId,
  phraseText = 'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ'
): Promise<void> {
  const chosenId = voiceId ?? getSavedSalawatVoiceId();
  const option = SALAWAT_VOICES.find((v) => v.id === chosenId) ?? SALAWAT_VOICES[0];

  const token = ++salawatRequestToken;
  stopSalawatChime();

  const audio = getSingletonSalawatAudio();
  try {
    audio.pause();
    audio.currentTime = 0;
  } catch {
    // ignore
  }
  stopArabicAnnouncement();

  if (option.type === 'chime') {
    try {
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // ignore
    }
    notifySalawatListeners(true, option.id);
    await playSalawatGentleChime(option.id === 'chime-double' ? 'double' : 'soft', token);
    return;
  }

  const trimmedPhrase = phraseText.trim();
  const isSalawatText = trimmedPhrase.length === 0 ? true : isSalawatPhraseText(trimmedPhrase);

  // If the triggered reminder is a distinct dhikr (e.g. "الحمدلله" or "سبحان الله"),
  // ALWAYS speak its own exact phrase in a real male voice—never mix it with Surah Al-Ahzab or Salawat!
  if (!isSalawatText) {
    try {
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // ignore
    }
    notifySalawatListeners(true, option.id);
    const spoken = await speakArabicAnnouncement(trimmedPhrase, {
      prefixChime: true,
      rate: 0.9,
      voiceName: 'Charon',
      onEnd: () => {
        if (token === salawatRequestToken) {
          notifySalawatListeners(false, null);
        }
      },
      onErrorFallback: () => {
        if (token === salawatRequestToken) {
          playSalawatGentleChime('soft', token);
        }
      },
    });
    if (!spoken && token === salawatRequestToken) {
      await playSalawatGentleChime('soft', token);
    }
    return;
  }

  const defaultSalawatSpeech =
    'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ';
  const speechToSpeak =
    option.id === 'tts-salla'
      ? option.speechText || trimmedPhrase || defaultSalawatSpeech
      : option.id === 'tts-ibrahimiyyah'
      ? option.speechText || trimmedPhrase || defaultSalawatSpeech
      : trimmedPhrase || defaultSalawatSpeech;

  if (option.type === 'speech') {
    try {
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // ignore
    }
    notifySalawatListeners(true, option.id);
    const spoken = await speakArabicAnnouncement(speechToSpeak, {
      prefixChime: true,
      rate: 0.9,
      voiceName: 'Charon',
      onEnd: () => {
        if (token === salawatRequestToken) {
          notifySalawatListeners(false, null);
        }
      },
      onErrorFallback: () => {
        if (token === salawatRequestToken) {
          playSalawatGentleChime('soft', token);
        }
      },
    });
    if (!spoken && token === salawatRequestToken) {
      await playSalawatGentleChime('soft', token);
    }
    return;
  }

  revokeSalawatBlobUrl();

  const proxyUrl = getSalawatProxyUrl(option.id);

  // 1. Offline/Instant CacheStorage Playback for Qari recitations
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cache = await caches.open(SALAWAT_OFFLINE_CACHE);
      const cached = await cache.match(proxyUrl);
      if (token !== salawatRequestToken) return;
      if (cached && cached.ok) {
        const blob = await cached.blob();
        if (token !== salawatRequestToken) return;
        if (blob.size > 4096) {
          const objectUrl = URL.createObjectURL(blob);
          activeSalawatBlobUrl = objectUrl;
          audio.loop = false;
          audio.src = objectUrl;
          audio.load();
          notifySalawatListeners(true, option.id);
          await audio.play();
          return;
        }
      }
    }
  } catch (err) {
    if (token !== salawatRequestToken) return;
    if (err instanceof DOMException && err.name === 'AbortError') return;
    revokeSalawatBlobUrl();
  }

  // 2. Offline fallback if chosen recitation is not cached yet -> try another cached recitation first, then male Arabic speech
  if (!option.url || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    try {
      if (typeof window !== 'undefined' && 'caches' in window) {
        const cache = await caches.open(SALAWAT_OFFLINE_CACHE);
        const cachedIds = await getCachedSalawatVoiceIds();
        const fallbackId = cachedIds[0];
        if (fallbackId) {
          const hit = await cache.match(getSalawatProxyUrl(fallbackId));
          if (hit && hit.ok) {
            const blob = await hit.blob();
            if (token !== salawatRequestToken) return;
            if (blob.size > 4096) {
              const objectUrl = URL.createObjectURL(blob);
              activeSalawatBlobUrl = objectUrl;
              audio.loop = false;
              audio.src = objectUrl;
              audio.load();
              notifySalawatListeners(true, fallbackId);
              await audio.play();
              return;
            }
          }
        }
      }
    } catch {
      revokeSalawatBlobUrl();
    }

    try {
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // ignore
    }
    notifySalawatListeners(true, option.id);
    await speakArabicAnnouncement(defaultSalawatSpeech, {
      prefixChime: true,
      voiceName: 'Charon',
      onEnd: () => {
        if (token === salawatRequestToken) notifySalawatListeners(false, null);
      },
      onErrorFallback: () => {
        if (token === salawatRequestToken) playSalawatGentleChime('soft', token);
      },
    });
    return;
  }

  // 3. Online: try same-origin proxy first (and cache for offline), then direct URL fallback
  try {
    audio.loop = false;
    audio.src = proxyUrl;
    audio.load();
    notifySalawatListeners(true, option.id);
    await audio.play();
    if (token !== salawatRequestToken) {
      return;
    }
    cacheSalawatVoiceOffline(option.id).catch(() => {});
  } catch (err) {
    if (token !== salawatRequestToken) {
      return;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      return;
    }
    try {
      audio.loop = false;
      audio.src = option.url;
      audio.load();
      notifySalawatListeners(true, option.id);
      await audio.play();
      if (token !== salawatRequestToken) {
        return;
      }
      cacheSalawatVoiceOffline(option.id).catch(() => {});
    } catch (err2) {
      if (token !== salawatRequestToken) {
        return;
      }
      if (err2 instanceof DOMException && err2.name === 'AbortError') {
        return;
      }
      try {
        audio.removeAttribute('src');
        audio.load();
      } catch {
        // ignore
      }
      notifySalawatListeners(true, option.id);
      await speakArabicAnnouncement(defaultSalawatSpeech, {
        prefixChime: true,
        voiceName: 'Charon',
        onEnd: () => {
          if (token === salawatRequestToken) notifySalawatListeners(false, null);
        },
        onErrorFallback: () => {
          if (token === salawatRequestToken) playSalawatGentleChime('soft', token);
        },
      });
    }
  }
}
