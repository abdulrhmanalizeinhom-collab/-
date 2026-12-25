export type TafsirEditionId =
  | 'ar.muyassar'
  | 'ar.jalalayn'
  | 'ar.qurtubi'
  | 'ar.waseet'
  | 'ar.baghawi'
  | 'ar.miqbas';

export interface TafsirEdition {
  id: TafsirEditionId;
  nameAr: string;
  authorAr: string;
}

export const TAFSIR_EDITIONS: TafsirEdition[] = [
  { id: 'ar.muyassar', nameAr: 'التفسير الميسر', authorAr: 'مجمع الملك فهد لطباعة المصحف' },
  { id: 'ar.jalalayn', nameAr: 'تفسير الجلالين', authorAr: 'جلال الدين المحلي والسيوطي' },
  { id: 'ar.qurtubi', nameAr: 'تفسير القرطبي', authorAr: 'الجامع لأحكام القرآن' },
  { id: 'ar.waseet', nameAr: 'التفسير الوسيط', authorAr: 'الشيخ محمد سيد طنطاوي' },
  { id: 'ar.baghawi', nameAr: 'تفسير البغوي', authorAr: 'معالم التنزيل' },
  { id: 'ar.miqbas', nameAr: 'تنوير المقباس (ابن عباس)', authorAr: 'تفسير ابن عباس رضي الله عنهما' },
];

export interface AyahTafsirItem {
  numberInSurah: number;
  text: string;
}

const TAFSIR_CACHE_PREFIX = 'alhamdulillah_tafsir_v1_';

export async function fetchSurahTafsir(
  surahNumber: number,
  editionId: TafsirEditionId
): Promise<AyahTafsirItem[]> {
  const cacheKey = `${TAFSIR_CACHE_PREFIX}${editionId}_${surahNumber}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached) as AyahTafsirItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore cache errors
  }

  const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/${editionId}`);
  if (!res.ok) {
    throw new Error('تعذر تحميل التفسير في الوقت الحالي');
  }
  const json = (await res.json()) as {
    data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
  };
  const rawAyahs = json?.data?.ayahs;
  if (!Array.isArray(rawAyahs) || rawAyahs.length === 0) {
    throw new Error('نصوص التفسير غير متوفرة حالياً');
  }

  const list: AyahTafsirItem[] = rawAyahs.map((a) => ({
    numberInSurah: a.numberInSurah,
    text: String(a.text || '').trim(),
  }));

  try {
    localStorage.setItem(cacheKey, JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }

  return list;
}

export interface TabariTafsirTrack {
  id: number;
  nameAr: string;
  url: string;
  suraId: number;
  ayahStart: number;
  ayahEnd: number;
}

const TABARI_CATALOG_KEY = 'alhamdulillah_tabari_tafsir_catalog_v1';
const TABARI_CATALOG_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function parseAyahRangeFromTrack(name: string, url: string): { start: number; end: number } {
  const urlMatch = url.match(/\/\d{3}-(\d+)-(\d+)\.mp3$/i);
  if (urlMatch) {
    return { start: Number(urlMatch[1]), end: Number(urlMatch[2]) };
  }
  const arMatch = name.match(/من\s+(\d+)\s+ال[يى]\s+(\d+)/);
  if (arMatch) {
    return { start: Number(arMatch[1]), end: Number(arMatch[2]) };
  }
  return { start: 1, end: 999 };
}

export async function fetchTabariAudioTafsir(): Promise<TabariTafsirTrack[]> {
  let staleCached: TabariTafsirTrack[] | null = null;
  try {
    const raw = localStorage.getItem(TABARI_CATALOG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { savedAt: number; items: TabariTafsirTrack[] };
      if (Array.isArray(parsed?.items) && parsed.items.length > 0) {
        staleCached = parsed.items;
        if (
          Date.now() - parsed.savedAt < TABARI_CATALOG_TTL_MS ||
          (typeof navigator !== 'undefined' && !navigator.onLine)
        ) {
          return parsed.items;
        }
      }
    }
  } catch {
    // ignore storage read error
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return staleCached ?? [];
  }

  try {
    const res = await fetch('https://www.mp3quran.net/api/v3/tafsir?tafsir=1&language=ar');
    if (!res.ok) return staleCached ?? [];
    const json = (await res.json()) as {
      tafasir?: {
        soar?: Array<{ id: number; name: string; url: string; sura_id: number }>;
      };
    };
    const soar = json?.tafasir?.soar;
    if (!Array.isArray(soar)) return staleCached ?? [];

    const tracks: TabariTafsirTrack[] = soar
      .filter((t) => Boolean(t.url && t.sura_id))
      .map((t) => {
        const cleanUrl = t.url.trim().replace(/^http:\/\//i, 'https://');
        const range = parseAyahRangeFromTrack(t.name, cleanUrl);
        return {
          id: t.id,
          nameAr: t.name.trim(),
          url: cleanUrl,
          suraId: Number(t.sura_id),
          ayahStart: range.start,
          ayahEnd: range.end,
        };
      });

    try {
      localStorage.setItem(TABARI_CATALOG_KEY, JSON.stringify({ savedAt: Date.now(), items: tracks }));
    } catch {
      // ignore quota errors
    }

    return tracks;
  } catch {
    return staleCached ?? [];
  }
}

export function findTabariTracksForSurah(
  tracks: TabariTafsirTrack[],
  surahNumber: number
): TabariTafsirTrack[] {
  return tracks.filter((t) => t.suraId === surahNumber);
}

export function pickTabariTrackForAyah(
  surahTracks: TabariTafsirTrack[],
  ayahNumber: number
): TabariTafsirTrack | null {
  if (surahTracks.length === 0) return null;
  const exact = surahTracks.find((t) => ayahNumber >= t.ayahStart && ayahNumber <= t.ayahEnd);
  return exact ?? surahTracks[0];
}

export interface AyahReciterInfo {
  id: string;
  nameAr: string;
  styleAr: string;
  folder: string;
}

export const AYAH_RECITERS: AyahReciterInfo[] = [
  { id: 'maher', nameAr: 'ماهر المعيقلي', styleAr: 'مرتل', folder: 'MaherAlMuaiqly128kbps' },
  { id: 'minshawi-murattal', nameAr: 'محمد صديق المنشاوي', styleAr: 'مرتل', folder: 'Minshawy_Murattal_128kbps' },
  { id: 'minshawi-mujawad', nameAr: 'محمد صديق المنشاوي', styleAr: 'مجود نادر', folder: 'Minshawy_Mujawwad_192kbps' },
  { id: 'abdulbasit-murattal', nameAr: 'عبدالباسط عبدالصمد', styleAr: 'مرتل', folder: 'Abdul_Basit_Murattal_192kbps' },
  { id: 'abdulbasit-mujawad', nameAr: 'عبدالباسط عبدالصمد', styleAr: 'مجود نادر', folder: 'Abdul_Basit_Mujawwad_128kbps' },
  { id: 'mustafa-ismail', nameAr: 'مصطفى إسماعيل', styleAr: 'مرتل نادر', folder: 'Mustafa_Ismail_48kbps' },
  { id: 'husary', nameAr: 'محمود خليل الحصري', styleAr: 'مرتل متقن', folder: 'Husary_128kbps' },
  { id: 'husary-muallim', nameAr: 'محمود خليل الحصري', styleAr: 'المصحف المعلم', folder: 'Husary_Muallim_128kbps' },
  { id: 'alafasy', nameAr: 'مشاري العفاسي', styleAr: 'مرتل', folder: 'Alafasy_128kbps' },
  { id: 'dosari', nameAr: 'ياسر الدوسري', styleAr: 'مرتل', folder: 'Yasser_Ad-Dussary_128kbps' },
  { id: 'sudais', nameAr: 'عبدالرحمن السديس', styleAr: 'مرتل', folder: 'Abdurrahmaan_As-Sudais_192kbps' },
  { id: 'shuraim', nameAr: 'سعود الشريم', styleAr: 'مرتل', folder: 'Saood_ash-Shuraym_128kbps' },
  { id: 'qatami', nameAr: 'ناصر القطامي', styleAr: 'مرتل', folder: 'Nasser_Alqatami_128kbps' },
  { id: 'ghamdi', nameAr: 'سعد الغامدي', styleAr: 'مرتل', folder: 'Ghamadi_40kbps' },
];

export function inferAyahReciterFromFullReciter(reciterId: string, reciterNameAr: string): AyahReciterInfo {
  const idLower = reciterId.toLowerCase();
  if (idLower.includes('minshawi') && idLower.includes('mujawad')) return AYAH_RECITERS[2];
  if (idLower.includes('minshawi') || reciterNameAr.includes('المنشاوي')) return AYAH_RECITERS[1];
  if (idLower.includes('abdulbasit') && idLower.includes('mujawad')) return AYAH_RECITERS[4];
  if (idLower.includes('abdulbasit') || reciterNameAr.includes('عبدالباسط')) return AYAH_RECITERS[3];
  if (idLower.includes('mustafa-ismail') || reciterNameAr.includes('مصطفى إسماعيل')) return AYAH_RECITERS[5];
  if (idLower.includes('husary') || reciterNameAr.includes('الحصري')) return AYAH_RECITERS[6];
  if (idLower.includes('alafasy') || reciterNameAr.includes('العفاسي')) return AYAH_RECITERS[8];
  if (idLower.includes('dosari') || reciterNameAr.includes('الدوسري')) return AYAH_RECITERS[9];
  if (idLower.includes('sudais') || reciterNameAr.includes('السديس')) return AYAH_RECITERS[10];
  if (idLower.includes('shuraim') || reciterNameAr.includes('الشريم')) return AYAH_RECITERS[11];
  if (idLower.includes('qatami') || reciterNameAr.includes('القطامي')) return AYAH_RECITERS[12];
  if (idLower.includes('ghamdi') || reciterNameAr.includes('الغامدي')) return AYAH_RECITERS[13];
  return AYAH_RECITERS[0];
}

export function getAyahAudioUrl(
  surahNumber: number,
  ayahNumberInSurah: number,
  folder: string
): string {
  const s = String(surahNumber).padStart(3, '0');
  const a = String(ayahNumberInSurah).padStart(3, '0');
  return `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
}

export function hasArabicSpeechVoice(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    const voices = window.speechSynthesis.getVoices();
    return voices.some((v) => v.lang.toLowerCase().startsWith('ar'));
  } catch {
    return false;
  }
}

export function speakArabicTafsir(
  text: string,
  onStart?: () => void,
  onEnd?: () => void,
  onError?: () => void
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onError?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
    if (!arVoice) {
      onError?.();
      return false;
    }
    utter.voice = arVoice;
    utter.lang = arVoice.lang || 'ar-SA';
    utter.rate = 0.92;
    utter.pitch = 1.0;
    utter.onstart = () => onStart?.();
    utter.onend = () => onEnd?.();
    utter.onerror = () => onError?.();
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    onError?.();
    return false;
  }
}

export function stopArabicSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
