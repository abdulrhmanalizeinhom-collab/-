export type QuranFontType = 'default' | 'uthmani';

export type MushafTagColorId = 'emerald' | 'gold' | 'teal' | 'rose';

export interface MushafTag {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  label: string;
  colorId: MushafTagColorId;
  createdAt: number;
}

export interface MushafTagStyle {
  id: MushafTagColorId;
  nameAr: string;
  defaultLabel: string;
  dotClass: string;
  badgeClass: string;
  ayahHighlightClass: string;
}

export const MUSHAF_TAG_STYLES: MushafTagStyle[] = [
  {
    id: 'emerald',
    nameAr: 'علامة القراءة',
    defaultLabel: 'موضع القراءة',
    dotClass: 'bg-[#0B5D47] dark:bg-[#2AD693]',
    badgeClass:
      'bg-[#0B5D47]/12 text-[#0B5D47] border-[#0B5D47]/30 dark:bg-[#2AD693]/15 dark:text-[#2AD693] dark:border-[#2AD693]/30',
    ayahHighlightClass:
      'bg-[#0B5D47]/12 dark:bg-[#2AD693]/14 ring-1 ring-[#0B5D47]/30 dark:ring-[#2AD693]/35',
  },
  {
    id: 'gold',
    nameAr: 'علامة الحفظ',
    defaultLabel: 'للحفظ',
    dotClass: 'bg-[#B78428] dark:bg-[#E3BF73]',
    badgeClass:
      'bg-[#B78428]/12 text-[#B78428] border-[#B78428]/30 dark:bg-[#E3BF73]/15 dark:text-[#E3BF73] dark:border-[#E3BF73]/30',
    ayahHighlightClass:
      'bg-[#B78428]/14 dark:bg-[#E3BF73]/16 ring-1 ring-[#B78428]/35 dark:ring-[#E3BF73]/40',
  },
  {
    id: 'teal',
    nameAr: 'علامة التدبر',
    defaultLabel: 'وقفة تدبر',
    dotClass: 'bg-teal-700 dark:bg-teal-400',
    badgeClass:
      'bg-teal-700/12 text-teal-800 border-teal-700/30 dark:bg-teal-400/15 dark:text-teal-300 dark:border-teal-400/30',
    ayahHighlightClass:
      'bg-teal-700/12 dark:bg-teal-400/15 ring-1 ring-teal-700/30 dark:ring-teal-400/35',
  },
  {
    id: 'rose',
    nameAr: 'علامة المراجعة',
    defaultLabel: 'للمراجعة',
    dotClass: 'bg-rose-700 dark:bg-rose-400',
    badgeClass:
      'bg-rose-700/12 text-rose-800 border-rose-700/30 dark:bg-rose-400/15 dark:text-rose-300 dark:border-rose-400/30',
    ayahHighlightClass:
      'bg-rose-700/10 dark:bg-rose-400/14 ring-1 ring-rose-700/30 dark:ring-rose-400/35',
  },
];

export interface WirdReminderSettings {
  enabled: boolean;
  reminderTime: string; // HH:MM (24-hour)
  dailyPagesTarget: number;
  lastNotifiedDateKey: string;
  lastCompletedDateKey: string;
  streakDays: number;
}

export const DEFAULT_WIRD_SETTINGS: WirdReminderSettings = {
  enabled: true,
  reminderTime: '20:00',
  dailyPagesTarget: 4,
  lastNotifiedDateKey: '',
  lastCompletedDateKey: '',
  streakDays: 0,
};

const QURAN_FONT_TYPE_KEY = 'alhamdulillah_quran_font_type';
const MUSHAF_TAGS_KEY = 'alhamdulillah_quran_tags_v1';
const WIRD_SETTINGS_KEY = 'alhamdulillah_wird_settings_v1';

export function loadQuranFontType(): QuranFontType {
  try {
    const raw = localStorage.getItem(QURAN_FONT_TYPE_KEY);
    if (raw === 'uthmani' || raw === 'default') return raw;
  } catch {
    // ignore
  }
  return 'uthmani';
}

export function saveQuranFontType(fontType: QuranFontType): void {
  try {
    localStorage.setItem(QURAN_FONT_TYPE_KEY, fontType);
  } catch {
    // ignore
  }
}

export function loadMushafTags(): MushafTag[] {
  try {
    const raw = localStorage.getItem(MUSHAF_TAGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as MushafTag[];
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveMushafTags(tags: MushafTag[]): void {
  try {
    localStorage.setItem(MUSHAF_TAGS_KEY, JSON.stringify(tags));
  } catch {
    // ignore
  }
}

export function loadWirdSettings(): WirdReminderSettings {
  try {
    const raw = localStorage.getItem(WIRD_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WirdReminderSettings>;
      return {
        ...DEFAULT_WIRD_SETTINGS,
        ...parsed,
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_WIRD_SETTINGS;
}

export function saveWirdSettings(settings: WirdReminderSettings): void {
  try {
    localStorage.setItem(WIRD_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export interface KhatmDuaParagraph {
  id: string;
  title: string;
  text: string;
}

export const KHATM_QURAN_DUA_PARAGRAPHS: KhatmDuaParagraph[] = [
  {
    id: 'khatm-1',
    title: 'الثناء على الله والاعتراف بنعمة القرآن',
    text: 'اللَّهُمَّ لَكَ الْحَمْدُ كَمَا يَنْبَغِي لِجَلَالِ وَجْهِكَ وَعَظِيمِ سُلْطَانِكَ، اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ. صَدَقَ اللَّهُ الْعَظِيمُ الَّذِي أَنْزَلَ الْقُرْآنَ هُدًى لِلنَّاسِ وَبَيِّنَاتٍ مِنَ الْهُدَى وَالْفُرْقَانِ.',
  },
  {
    id: 'khatm-2',
    title: 'سؤال الله أن يجعل القرآن ربيع القلوب',
    text: 'اللَّهُمَّ ارْحَمْنَا بِالْقُرْآنِ، وَاجْعَلْهُ لَنَا إِمَاماً وَنُوراً وَهُدًى وَرَحْمَةً. اللَّهُمَّ ذَكِّرْنَا مِنْهُ مَا نُسِّينَا، وَعَلِّمْنَا مِنْهُ مَا جَهِلْنَا، وَارْزُقْنَا تِلَاوَتَهُ آنَاءَ اللَّيْلِ وَأَطْرَافَ النَّهَارِ، وَاجْعَلْهُ حُجَّةً لَنَا لَا عَلَيْنَا يَا رَبَّ الْعَالَمِينَ.',
  },
  {
    id: 'khatm-3',
    title: 'صلاح الدين والدنيا والآخرة',
    text: 'اللَّهُمَّ أَصْلِحْ لَنَا دِينَنَا الَّذِي هُوَ عِصْمَةُ أَمْرِنَا، وَأَصْلِحْ لَنَا دُنْيَانَا الَّتِي فِيهَا مَعَاشُنَا، وَأَصْلِحْ لَنَا آخِرَتَنَا الَّتِي فِيهَا مَعَادُنَا، وَاجْعَلِ الْحَيَاةَ زِيَادَةً لَنَا فِي كُلِّ خَيْرٍ، وَاجْعَلِ الْمَوْتَ رَاحَةً لَنَا مِنْ كُلِّ شَرٍّ.',
  },
  {
    id: 'khatm-4',
    title: 'طلب البركة والرحمة والأنس بالقرآن',
    text: 'اللَّهُمَّ انْفَعْنَا وَارْفَعْنَا بِالْقُرْآنِ الْعَظِيمِ، وَبَارِكْ لَنَا فِي الْآيَاتِ وَالذِّكْرِ الْحَكِيمِ. اللَّهُمَّ أَلْبِسْنَا بِهِ الْحُلَلَ، وَأَسْكِنَّا بِهِ الظُّلَلَ، وَأَسْبِغْ عَلَيْنَا بِهِ النِّعَمَ، وَادْفَعْ عَنَّا بِهِ النِّقَمَ.',
  },
  {
    id: 'khatm-5',
    title: 'الدعاء بالقبول والخاتمة الحسنة',
    text: 'اللَّهُمَّ اجْعَلْ خَيْرَ أَعْمَارِنَا أَوَاخِرَهَا، وَخَيْرَ أَعْمَالِنَا خَوَاتِمَهَا، وَخَيْرَ أَيَّامِنَا يَوْمَ نَلْقَاكَ فِيهِ. اللَّهُمَّ إِنَّا نَسْأَلُكَ عِيشَةً هَنِيَّةً، وَمِيتَةً سَوِيَّةً، وَمَرَدّاً غَيْرَ مُخْزٍ وَلَا فَاضِحٍ.',
  },
  {
    id: 'khatm-6',
    title: 'جوامع الدعاء للوالدين والمسلمين',
    text: 'اللَّهُمَّ اغْفِرْ لَنَا وَلِوَالِدِينَا وَلِمَنْ لَهُ حَقٌّ عَلَيْنَا وَلِجَمِيعِ الْمُسْلِمِينَ وَالْمُسْلِمَاتِ الْأَحْيَاءِ مِنْهُمْ وَالْأَمْوَاتِ. رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ، وَصَلَّى اللَّهُ عَلَى نَبِيِّنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ.',
  },
];
