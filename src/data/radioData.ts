import {
  ReciterInfo,
  SURAHS_META,
  getSurahAudioUrl,
  isSurahAvailableForReciter,
  toArabicIndicDigits,
} from './quranData';

export type RadioStationCategory = 'egypt' | 'haramain' | 'classic' | 'contemporary' | 'general';

export interface RadioStation {
  id: string;
  nameAr: string;
  subtitleAr: string;
  streamUrl: string;
  category: RadioStationCategory;
  featured?: boolean;
}

export const CURATED_RADIO_STATIONS: RadioStation[] = [
  {
    id: 'radio-egypt-cairo',
    nameAr: 'إذاعة القرآن الكريم من القاهرة (الإذاعة المصرية)',
    subtitleAr: 'البث المباشر الحي من القاهرة ٩٨.٢ FM · تلاوات وبرامج على مدار الساعة',
    streamUrl: '/api/radio/egypt-cairo',
    category: 'egypt',
    featured: true,
  },
  {
    id: 'radio-abdulbasit-mujawad',
    nameAr: 'عبدالباسط عبدالصمد (المجود)',
    subtitleAr: 'إذاعة التلاوة المجودة النادرة · مدرسة التلاوة المصرية',
    streamUrl: 'https://backup.qurango.net/radio/abdulbasit_abdulsamad_mojawwad',
    category: 'egypt',
    featured: true,
  },
  {
    id: 'radio-minshawi-mujawad',
    nameAr: 'محمد صديق المنشاوي (المجود)',
    subtitleAr: 'إذاعة المصحف المجود الخاشع · مدرسة التلاوة المصرية',
    streamUrl: 'https://backup.qurango.net/radio/mohammed_siddiq_alminshawi_mojawwad',
    category: 'egypt',
    featured: true,
  },
  {
    id: 'radio-minshawi',
    nameAr: 'محمد صديق المنشاوي (مرتل)',
    subtitleAr: 'إذاعة المصحف المرتل · مدرسة التلاوة المصرية',
    streamUrl: 'https://backup.qurango.net/radio/mohammed_siddiq_alminshawi',
    category: 'egypt',
  },
  {
    id: 'radio-mustafa-ismail',
    nameAr: 'مصطفى إسماعيل',
    subtitleAr: 'إذاعة التلاوات الذهبية النادرة · الإذاعة المصرية',
    streamUrl: 'https://backup.qurango.net/radio/mustafa_ismail',
    category: 'egypt',
    featured: true,
  },
  {
    id: 'radio-husary-mujawad',
    nameAr: 'محمود خليل الحصري (المجود)',
    subtitleAr: 'إذاعة المصحف المجود المتقن · الإذاعة المصرية',
    streamUrl: 'https://backup.qurango.net/radio/mahmoud_khalil_alhussary_mojawwad',
    category: 'egypt',
  },
  {
    id: 'radio-tablawi',
    nameAr: 'محمد محمود الطبلاوي',
    subtitleAr: 'إذاعة التلاوات المصرية الأصيلة',
    streamUrl: 'https://backup.qurango.net/radio/mohammad_altablaway',
    category: 'egypt',
  },
  {
    id: 'radio-banna-mujawad',
    nameAr: 'محمود علي البنا (المجود)',
    subtitleAr: 'إذاعة المصحف المجود · الإذاعة المصرية',
    streamUrl: 'https://backup.qurango.net/radio/mahmoud_ali__albanna_mojawwad',
    category: 'egypt',
  },
  {
    id: 'radio-maher',
    nameAr: 'ماهر المعيقلي',
    subtitleAr: 'إذاعة متواصلة · تلاوات خاشعة من الحرم المكي',
    streamUrl: 'https://backup.qurango.net/radio/maher',
    category: 'haramain',
    featured: true,
  },
  {
    id: 'radio-ali-jaber',
    nameAr: 'علي جابر',
    subtitleAr: 'إذاعة تلاوات الحرم المكي التراثية',
    streamUrl: 'https://backup.qurango.net/radio/ali_jaber',
    category: 'classic',
    featured: true,
  },
  {
    id: 'radio-yasser-dosari',
    nameAr: 'ياسر الدوسري',
    subtitleAr: 'إذاعة إمام المسجد الحرام',
    streamUrl: 'https://backup.qurango.net/radio/yasser_aldosari',
    category: 'haramain',
    featured: true,
  },
  {
    id: 'radio-sudais',
    nameAr: 'عبدالرحمن السديس',
    subtitleAr: 'إذاعة إمام الحرم المكي',
    streamUrl: 'https://backup.qurango.net/radio/abdulrahman_alsudaes',
    category: 'haramain',
  },
  {
    id: 'radio-shuraim',
    nameAr: 'سعود الشريم',
    subtitleAr: 'إذاعة إمام الحرم المكي',
    streamUrl: 'https://backup.qurango.net/radio/saud_alshuraim',
    category: 'haramain',
  },
  {
    id: 'radio-alafasy',
    nameAr: 'مشاري العفاسي',
    subtitleAr: 'إذاعة المصحف المرتل',
    streamUrl: 'https://backup.qurango.net/radio/mishary_alafasi',
    category: 'contemporary',
    featured: true,
  },
  {
    id: 'radio-qatami',
    nameAr: 'ناصر القطامي',
    subtitleAr: 'إذاعة التلاوات الخاشعة',
    streamUrl: 'https://backup.qurango.net/radio/nasser_alqatami',
    category: 'contemporary',
  },
  {
    id: 'radio-ghamdi',
    nameAr: 'سعد الغامدي',
    subtitleAr: 'إذاعة المصحف المرتل',
    streamUrl: 'https://backup.qurango.net/radio/saad_alghamdi',
    category: 'contemporary',
  },
  {
    id: 'radio-idrees',
    nameAr: 'إدريس أبكر',
    subtitleAr: 'إذاعة التلاوات الندية',
    streamUrl: 'https://backup.qurango.net/radio/idrees_abkr',
    category: 'contemporary',
  },
  {
    id: 'radio-ajmi',
    nameAr: 'أحمد العجمي',
    subtitleAr: 'إذاعة المصحف المرتل',
    streamUrl: 'https://backup.qurango.net/radio/ahmad_alajmy',
    category: 'contemporary',
  },
  {
    id: 'radio-zain',
    nameAr: 'الزين محمد أحمد',
    subtitleAr: 'إذاعة التلاوة السودانية الخاشعة',
    streamUrl: 'https://backup.qurango.net/radio/alzain_mohammad_ahmad',
    category: 'contemporary',
  },
  {
    id: 'radio-zaki',
    nameAr: 'زكي داغستاني',
    subtitleAr: 'إذاعة التلاوة الحجازية التراثية',
    streamUrl: 'https://backup.qurango.net/radio/zaki_daghistani',
    category: 'classic',
  },
  {
    id: 'radio-khashia',
    nameAr: 'إذاعة التلاوات الخاشعة',
    subtitleAr: 'مختارات مؤثرة لكبار القراء على مدار الساعة',
    streamUrl: 'https://backup.qurango.net/radio/salma',
    category: 'general',
    featured: true,
  },
  {
    id: 'radio-mix',
    nameAr: 'الإذاعة العامة المتنوعة',
    subtitleAr: 'بث متواصل لمختلف القراء والروايات',
    streamUrl: 'https://backup.qurango.net/radio/mix',
    category: 'general',
  },
];

export const OFFLINE_RADIO_PACKS: {
  id: string;
  label: string;
  description: string;
  surahs: number[];
}[] = [
  {
    id: 'selected',
    label: 'باقة السور المختارة للراديو',
    description: 'الفاتحة، الكهف، يس، الرحمن، الواقعة، الملك، والمعوذات (٩ سور)',
    surahs: [1, 18, 36, 55, 56, 67, 112, 113, 114],
  },
  {
    id: 'juz_amma',
    label: 'جزء عمّ كاملاً للراديو',
    description: 'سورة الفاتحة وجميع سور جزء عمّ (٣٨ سورة)',
    surahs: [
      1, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99,
      100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114,
    ],
  },
];

const RADIOS_CACHE_KEY = 'alhamdulillah_radios_catalog_v2';
const RADIOS_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface ApiRadioItem {
  id: number;
  name: string;
  url: string;
}

function classifyRadioCategory(name: string): RadioStationCategory {
  if (
    ['القاهرة', 'مصر', 'المنشاوي', 'عبدالباسط', 'الحصري', 'مصطفى إسماعيل', 'رفعت', 'البنا', 'الطبلاوي', 'الشحات', 'شعيشع', 'نعينع'].some(
      (k) => name.includes(k)
    )
  ) {
    return 'egypt';
  }
  if (['المعيقلي', 'السديس', 'الشريم', 'الدوسري', 'الحذيفي', 'الجهني'].some((k) => name.includes(k))) {
    return 'haramain';
  }
  if (['علي جابر', 'داغستاني', 'مجود'].some((k) => name.includes(k))) {
    return 'classic';
  }
  if (['العامة', 'تلاوات', 'الرقية', 'الفتاوى', 'إذاعة', 'ترجمة', 'تفسير'].some((k) => name.includes(k))) {
    return 'general';
  }
  return 'contemporary';
}

export async function fetchAllRadioStations(): Promise<RadioStation[]> {
  let staleCached: RadioStation[] | null = null;
  try {
    const raw = localStorage.getItem(RADIOS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { savedAt: number; items: RadioStation[] };
      if (parsed?.items?.length > CURATED_RADIO_STATIONS.length) {
        staleCached = parsed.items;
        if (
          Date.now() - parsed.savedAt < RADIOS_CACHE_TTL_MS ||
          (typeof navigator !== 'undefined' && !navigator.onLine)
        ) {
          return parsed.items;
        }
      }
    }
  } catch {
    // ignore storage errors
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return staleCached ?? CURATED_RADIO_STATIONS;
  }

  try {
    const res = await fetch('https://www.mp3quran.net/api/v3/radios?language=ar');
    if (!res.ok) return staleCached ?? CURATED_RADIO_STATIONS;
    const json = (await res.json()) as { radios?: ApiRadioItem[] };
    if (!Array.isArray(json.radios)) return staleCached ?? CURATED_RADIO_STATIONS;

    const seenUrls = new Set(CURATED_RADIO_STATIONS.map((s) => s.streamUrl.replace(/\/+$/, '').toLowerCase()));
    const extras: RadioStation[] = [];

    for (const item of json.radios) {
      if (!item.url || !item.name) continue;
      const cleanUrl = item.url.trim().replace(/^http:\/\//i, 'https://');
      const key = cleanUrl.replace(/\/+$/, '').toLowerCase();
      if (seenUrls.has(key)) continue;
      seenUrls.add(key);

      extras.push({
        id: `radio-api-${item.id}`,
        nameAr: item.name.trim(),
        subtitleAr: `بث إذاعي مباشر · رقم ${toArabicIndicDigits(item.id)}`,
        streamUrl: cleanUrl,
        category: classifyRadioCategory(item.name),
      });
    }

    const combined = [...CURATED_RADIO_STATIONS, ...extras];
    try {
      localStorage.setItem(RADIOS_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), items: combined }));
    } catch {
      // ignore quota errors
    }
    return combined;
  } catch {
    return staleCached ?? CURATED_RADIO_STATIONS;
  }
}

export type RadioMode = 'continuous' | 'live';

export function normalizeRadioSearch(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

export function getReciterPlayableSurahs(
  reciter: ReciterInfo,
  cachedAudioSet: Set<string>,
  offlineOnly: boolean
): number[] {
  const allForReciter = SURAHS_META.map((s) => s.number).filter((num) =>
    isSurahAvailableForReciter(num, reciter)
  );
  if (!offlineOnly) {
    return allForReciter;
  }
  return allForReciter.filter((num) =>
    cachedAudioSet.has(getSurahAudioUrl(num, reciter))
  );
}

export function findCachedReciterWithSurahs(
  reciters: ReciterInfo[],
  cachedAudioSet: Set<string>,
  preferredReciterId?: string
): { reciter: ReciterInfo; surahs: number[] } | null {
  if (cachedAudioSet.size === 0) return null;

  if (preferredReciterId) {
    const preferred = reciters.find((r) => r.id === preferredReciterId);
    if (preferred) {
      const surahs = getReciterPlayableSurahs(preferred, cachedAudioSet, true);
      if (surahs.length > 0) {
        return { reciter: preferred, surahs };
      }
    }
  }

  for (const reciter of reciters) {
    const surahs = getReciterPlayableSurahs(reciter, cachedAudioSet, true);
    if (surahs.length > 0) {
      return { reciter, surahs };
    }
  }

  return null;
}

export function pickNextRadioSurah(
  queue: number[],
  currentSurah: number,
  shuffle: boolean,
  direction: 1 | -1 = 1
): number | null {
  if (queue.length === 0) return null;
  if (queue.length === 1) return queue[0];

  if (shuffle) {
    const candidates = queue.filter((n) => n !== currentSurah);
    if (candidates.length === 0) return queue[0];
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  const idx = queue.indexOf(currentSurah);
  if (idx === -1) return queue[0];
  const nextIdx = (idx + direction + queue.length) % queue.length;
  return queue[nextIdx];
}

