export interface SurahMeta {
  number: number;
  name: string;
  revelationType: 'مكية' | 'مدنية';
  ayahCount: number;
}

export interface AyahItem {
  numberInSurah: number;
  text: string;
}

export const SURAHS_META: SurahMeta[] = [
  { number: 1, name: 'الفاتحة', revelationType: 'مكية', ayahCount: 7 },
  { number: 2, name: 'البقرة', revelationType: 'مدنية', ayahCount: 286 },
  { number: 3, name: 'آل عمران', revelationType: 'مدنية', ayahCount: 200 },
  { number: 4, name: 'النساء', revelationType: 'مدنية', ayahCount: 176 },
  { number: 5, name: 'المائدة', revelationType: 'مدنية', ayahCount: 120 },
  { number: 6, name: 'الأنعام', revelationType: 'مكية', ayahCount: 165 },
  { number: 7, name: 'الأعراف', revelationType: 'مكية', ayahCount: 206 },
  { number: 8, name: 'الأنفال', revelationType: 'مدنية', ayahCount: 75 },
  { number: 9, name: 'التوبة', revelationType: 'مدنية', ayahCount: 129 },
  { number: 10, name: 'يونس', revelationType: 'مكية', ayahCount: 109 },
  { number: 11, name: 'هود', revelationType: 'مكية', ayahCount: 123 },
  { number: 12, name: 'يوسف', revelationType: 'مكية', ayahCount: 111 },
  { number: 13, name: 'الرعد', revelationType: 'مدنية', ayahCount: 43 },
  { number: 14, name: 'إبراهيم', revelationType: 'مكية', ayahCount: 52 },
  { number: 15, name: 'الحجر', revelationType: 'مكية', ayahCount: 99 },
  { number: 16, name: 'النحل', revelationType: 'مكية', ayahCount: 128 },
  { number: 17, name: 'الإسراء', revelationType: 'مكية', ayahCount: 111 },
  { number: 18, name: 'الكهف', revelationType: 'مكية', ayahCount: 110 },
  { number: 19, name: 'مريم', revelationType: 'مكية', ayahCount: 98 },
  { number: 20, name: 'طه', revelationType: 'مكية', ayahCount: 135 },
  { number: 21, name: 'الأنبياء', revelationType: 'مكية', ayahCount: 112 },
  { number: 22, name: 'الحج', revelationType: 'مدنية', ayahCount: 78 },
  { number: 23, name: 'المؤمنون', revelationType: 'مكية', ayahCount: 118 },
  { number: 24, name: 'النور', revelationType: 'مدنية', ayahCount: 64 },
  { number: 25, name: 'الفرقان', revelationType: 'مكية', ayahCount: 77 },
  { number: 26, name: 'الشعراء', revelationType: 'مكية', ayahCount: 227 },
  { number: 27, name: 'النمل', revelationType: 'مكية', ayahCount: 93 },
  { number: 28, name: 'القصص', revelationType: 'مكية', ayahCount: 88 },
  { number: 29, name: 'العنكبوت', revelationType: 'مكية', ayahCount: 69 },
  { number: 30, name: 'الروم', revelationType: 'مكية', ayahCount: 60 },
  { number: 31, name: 'لقمان', revelationType: 'مكية', ayahCount: 34 },
  { number: 32, name: 'السجدة', revelationType: 'مكية', ayahCount: 30 },
  { number: 33, name: 'الأحزاب', revelationType: 'مدنية', ayahCount: 73 },
  { number: 34, name: 'سبأ', revelationType: 'مكية', ayahCount: 54 },
  { number: 35, name: 'فاطر', revelationType: 'مكية', ayahCount: 45 },
  { number: 36, name: 'يس', revelationType: 'مكية', ayahCount: 83 },
  { number: 37, name: 'الصافات', revelationType: 'مكية', ayahCount: 182 },
  { number: 38, name: 'ص', revelationType: 'مكية', ayahCount: 88 },
  { number: 39, name: 'الزمر', revelationType: 'مكية', ayahCount: 75 },
  { number: 40, name: 'غافر', revelationType: 'مكية', ayahCount: 85 },
  { number: 41, name: 'فصلت', revelationType: 'مكية', ayahCount: 54 },
  { number: 42, name: 'الشورى', revelationType: 'مكية', ayahCount: 53 },
  { number: 43, name: 'الزخرف', revelationType: 'مكية', ayahCount: 89 },
  { number: 44, name: 'الدخان', revelationType: 'مكية', ayahCount: 59 },
  { number: 45, name: 'الجاثية', revelationType: 'مكية', ayahCount: 37 },
  { number: 46, name: 'الأحقاف', revelationType: 'مكية', ayahCount: 35 },
  { number: 47, name: 'محمد', revelationType: 'مدنية', ayahCount: 38 },
  { number: 48, name: 'الفتح', revelationType: 'مدنية', ayahCount: 29 },
  { number: 49, name: 'الحجرات', revelationType: 'مدنية', ayahCount: 18 },
  { number: 50, name: 'ق', revelationType: 'مكية', ayahCount: 45 },
  { number: 51, name: 'الذاريات', revelationType: 'مكية', ayahCount: 60 },
  { number: 52, name: 'الطور', revelationType: 'مكية', ayahCount: 49 },
  { number: 53, name: 'النجم', revelationType: 'مكية', ayahCount: 62 },
  { number: 54, name: 'القمر', revelationType: 'مكية', ayahCount: 55 },
  { number: 55, name: 'الرحمن', revelationType: 'مدنية', ayahCount: 78 },
  { number: 56, name: 'الواقعة', revelationType: 'مكية', ayahCount: 96 },
  { number: 57, name: 'الحديد', revelationType: 'مدنية', ayahCount: 29 },
  { number: 58, name: 'المجادلة', revelationType: 'مدنية', ayahCount: 22 },
  { number: 59, name: 'الحشر', revelationType: 'مدنية', ayahCount: 24 },
  { number: 60, name: 'الممتحنة', revelationType: 'مدنية', ayahCount: 13 },
  { number: 61, name: 'الصف', revelationType: 'مدنية', ayahCount: 14 },
  { number: 62, name: 'الجمعة', revelationType: 'مدنية', ayahCount: 11 },
  { number: 63, name: 'المنافقون', revelationType: 'مدنية', ayahCount: 11 },
  { number: 64, name: 'التغابن', revelationType: 'مدنية', ayahCount: 18 },
  { number: 65, name: 'الطلاق', revelationType: 'مدنية', ayahCount: 12 },
  { number: 66, name: 'التحريم', revelationType: 'مدنية', ayahCount: 12 },
  { number: 67, name: 'الملك', revelationType: 'مكية', ayahCount: 30 },
  { number: 68, name: 'القلم', revelationType: 'مكية', ayahCount: 52 },
  { number: 69, name: 'الحاقة', revelationType: 'مكية', ayahCount: 52 },
  { number: 70, name: 'المعارج', revelationType: 'مكية', ayahCount: 44 },
  { number: 71, name: 'نوح', revelationType: 'مكية', ayahCount: 28 },
  { number: 72, name: 'الجن', revelationType: 'مكية', ayahCount: 28 },
  { number: 73, name: 'المزمل', revelationType: 'مكية', ayahCount: 20 },
  { number: 74, name: 'المدثر', revelationType: 'مكية', ayahCount: 56 },
  { number: 75, name: 'القيامة', revelationType: 'مكية', ayahCount: 40 },
  { number: 76, name: 'الإنسان', revelationType: 'مدنية', ayahCount: 31 },
  { number: 77, name: 'المرسلات', revelationType: 'مكية', ayahCount: 50 },
  { number: 78, name: 'النبأ', revelationType: 'مكية', ayahCount: 40 },
  { number: 79, name: 'النازعات', revelationType: 'مكية', ayahCount: 46 },
  { number: 80, name: 'عبس', revelationType: 'مكية', ayahCount: 42 },
  { number: 81, name: 'التكوير', revelationType: 'مكية', ayahCount: 29 },
  { number: 82, name: 'الانفطار', revelationType: 'مكية', ayahCount: 19 },
  { number: 83, name: 'المطففين', revelationType: 'مكية', ayahCount: 36 },
  { number: 84, name: 'الانشقاق', revelationType: 'مكية', ayahCount: 25 },
  { number: 85, name: 'البروج', revelationType: 'مكية', ayahCount: 22 },
  { number: 86, name: 'الطارق', revelationType: 'مكية', ayahCount: 17 },
  { number: 87, name: 'الأعلى', revelationType: 'مكية', ayahCount: 19 },
  { number: 88, name: 'الغاشية', revelationType: 'مكية', ayahCount: 26 },
  { number: 89, name: 'الفجر', revelationType: 'مكية', ayahCount: 30 },
  { number: 90, name: 'البلد', revelationType: 'مكية', ayahCount: 20 },
  { number: 91, name: 'الشمس', revelationType: 'مكية', ayahCount: 15 },
  { number: 92, name: 'الليل', revelationType: 'مكية', ayahCount: 21 },
  { number: 93, name: 'الضحى', revelationType: 'مكية', ayahCount: 11 },
  { number: 94, name: 'الشرح', revelationType: 'مكية', ayahCount: 8 },
  { number: 95, name: 'التين', revelationType: 'مكية', ayahCount: 8 },
  { number: 96, name: 'العلق', revelationType: 'مكية', ayahCount: 19 },
  { number: 97, name: 'القدر', revelationType: 'مكية', ayahCount: 5 },
  { number: 98, name: 'البينة', revelationType: 'مدنية', ayahCount: 8 },
  { number: 99, name: 'الزلزلة', revelationType: 'مدنية', ayahCount: 8 },
  { number: 100, name: 'العاديات', revelationType: 'مكية', ayahCount: 11 },
  { number: 101, name: 'القارعة', revelationType: 'مكية', ayahCount: 11 },
  { number: 102, name: 'التكاثر', revelationType: 'مكية', ayahCount: 8 },
  { number: 103, name: 'العصر', revelationType: 'مكية', ayahCount: 3 },
  { number: 104, name: 'الهمزة', revelationType: 'مكية', ayahCount: 9 },
  { number: 105, name: 'الفيل', revelationType: 'مكية', ayahCount: 5 },
  { number: 106, name: 'قريش', revelationType: 'مكية', ayahCount: 4 },
  { number: 107, name: 'الماعون', revelationType: 'مكية', ayahCount: 7 },
  { number: 108, name: 'الكوثر', revelationType: 'مكية', ayahCount: 3 },
  { number: 109, name: 'الكافرون', revelationType: 'مكية', ayahCount: 6 },
  { number: 110, name: 'النصر', revelationType: 'مدنية', ayahCount: 3 },
  { number: 111, name: 'المسد', revelationType: 'مكية', ayahCount: 5 },
  { number: 112, name: 'الإخلاص', revelationType: 'مكية', ayahCount: 4 },
  { number: 113, name: 'الفلق', revelationType: 'مكية', ayahCount: 5 },
  { number: 114, name: 'الناس', revelationType: 'مكية', ayahCount: 6 },
];

export const BUILTIN_SURAHS: Record<number, AyahItem[]> = {
  1: [
    { numberInSurah: 1, text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
    { numberInSurah: 2, text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' },
    { numberInSurah: 3, text: 'الرَّحْمَٰنِ الرَّحِيمِ' },
    { numberInSurah: 4, text: 'مَالِكِ يَوْمِ الدِّينِ' },
    { numberInSurah: 5, text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
    { numberInSurah: 6, text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ' },
    { numberInSurah: 7, text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ' },
  ],
  87: [
    { numberInSurah: 1, text: 'سَبِّحِ اسْمَ رَبِّكَ الْأَعْلَى' },
    { numberInSurah: 2, text: 'الَّذِي خَلَقَ فَسَوَّىٰ' },
    { numberInSurah: 3, text: 'وَالَّذِي قَدَّرَ فَهَدَىٰ' },
    { numberInSurah: 4, text: 'وَالَّذِي أَخْرَجَ الْمَرْعَىٰ' },
    { numberInSurah: 5, text: 'فَجَعَلَهُ غُثَاءً أَحْوَىٰ' },
    { numberInSurah: 6, text: 'سَنُقْرِئُكَ فَلَا تَنسَىٰ' },
    { numberInSurah: 7, text: 'إِلَّا مَا شَاءَ اللَّهُ ۚ إِنَّهُ يَعْلَمُ الْجَهْرَ وَمَا يَخْفَىٰ' },
    { numberInSurah: 8, text: 'وَنُيَسِّرُكَ لِلْيُسْرَىٰ' },
    { numberInSurah: 9, text: 'فَذَكِّرْ إِن نَّفَعَتِ الذِّكْرَىٰ' },
    { numberInSurah: 10, text: 'سَيَذَّكَّرُ مَن يَخْشَىٰ' },
    { numberInSurah: 11, text: 'وَيَتَجَنَّبُهَا الْأَشْقَى' },
    { numberInSurah: 12, text: 'الَّذِي يَصْلَى النَّارَ الْكُبْرَىٰ' },
    { numberInSurah: 13, text: 'ثُمَّ لَا يَمُوتُ فِيهَا وَلَا يَحْيَىٰ' },
    { numberInSurah: 14, text: 'قَدْ أَفْلَحَ مَن تَزَكَّىٰ' },
    { numberInSurah: 15, text: 'وَذَكَرَ اسْمَ رَبِّهِ فَصَلَّىٰ' },
    { numberInSurah: 16, text: 'بَلْ تُؤْثِرُونَ الْحَيَاةَ الدُّنْيَا' },
    { numberInSurah: 17, text: 'وَالْآخِرَةُ خَيْرٌ وَأَبْقَىٰ' },
    { numberInSurah: 18, text: 'إِنَّ هَٰذَا لَفِي الصُّحُفِ الْأُولَىٰ' },
    { numberInSurah: 19, text: 'صُحُفِ إِبْرَاهِيمَ وَمُوسَىٰ' },
  ],
  93: [
    { numberInSurah: 1, text: 'وَالضُّحَىٰ' },
    { numberInSurah: 2, text: 'وَاللَّيْلِ إِذَا سَجَىٰ' },
    { numberInSurah: 3, text: 'مَا وَدَّعَكَ رَبُّكَ وَمَا قَلَىٰ' },
    { numberInSurah: 4, text: 'وَلَلْآخِرَةُ خَيْرٌ لَّكَ مِنَ الْأُولَىٰ' },
    { numberInSurah: 5, text: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ' },
    { numberInSurah: 6, text: 'أَلَمْ يَجِدْكَ يَتِيمًا فَآوَىٰ' },
    { numberInSurah: 7, text: 'وَوَجَدَكَ ضَالًّا فَهَدَىٰ' },
    { numberInSurah: 8, text: 'وَوَجَدَكَ عَائِلًا فَأَغْنَىٰ' },
    { numberInSurah: 9, text: 'فَأَمَّا الْيَتِيمَ فَلَا تَقْهَرْ' },
    { numberInSurah: 10, text: 'وَأَمَّا السَّائِلَ فَلَا تَنْهَرْ' },
    { numberInSurah: 11, text: 'وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ' },
  ],
  94: [
    { numberInSurah: 1, text: 'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ' },
    { numberInSurah: 2, text: 'وَوَضَعْنَا عَنكَ وِزْرَكَ' },
    { numberInSurah: 3, text: 'الَّذِي أَنقَضَ ظَهْرَكَ' },
    { numberInSurah: 4, text: 'وَرَفَعْنَا لَكَ ذِكْرَكَ' },
    { numberInSurah: 5, text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا' },
    { numberInSurah: 6, text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا' },
    { numberInSurah: 7, text: 'فَإِذَا فَرَغْتَ فَانصَبْ' },
    { numberInSurah: 8, text: 'وَإِلَىٰ رَبِّكَ فَارْغَب' },
  ],
  97: [
    { numberInSurah: 1, text: 'إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ' },
    { numberInSurah: 2, text: 'وَمَا أَدْرَاكَ مَا لَيْلَةُ الْقَدْرِ' },
    { numberInSurah: 3, text: 'لَيْلَةُ الْقَدْرِ خَيْرٌ مِّنْ أَلْفِ شَهْرٍ' },
    { numberInSurah: 4, text: 'تَنَزَّلُ الْمَلَائِكَةُ وَالرُّوحُ فِيهَا بِإِذْنِ رَبِّهِم مِّن كُلِّ أَمْرٍ' },
    { numberInSurah: 5, text: 'سَلَامٌ هِيَ حَتَّىٰ مَطْلَعِ الْفَجْرِ' },
  ],
  103: [
    { numberInSurah: 1, text: 'وَالْعَصْرِ' },
    { numberInSurah: 2, text: 'إِنَّ الْإِنسَانَ لَفِي خُسْرٍ' },
    { numberInSurah: 3, text: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ' },
  ],
  108: [
    { numberInSurah: 1, text: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ' },
    { numberInSurah: 2, text: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ' },
    { numberInSurah: 3, text: 'إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ' },
  ],
  112: [
    { numberInSurah: 1, text: 'قُلْ هُوَ اللَّهُ أَحَدٌ' },
    { numberInSurah: 2, text: 'اللَّهُ الصَّمَدُ' },
    { numberInSurah: 3, text: 'لَمْ يَلِدْ وَلَمْ يُولَدْ' },
    { numberInSurah: 4, text: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ' },
  ],
  113: [
    { numberInSurah: 1, text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ' },
    { numberInSurah: 2, text: 'مِن شَرِّ مَا خَلَقَ' },
    { numberInSurah: 3, text: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ' },
    { numberInSurah: 4, text: 'وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ' },
    { numberInSurah: 5, text: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ' },
  ],
  114: [
    { numberInSurah: 1, text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ' },
    { numberInSurah: 2, text: 'مَلِكِ النَّاسِ' },
    { numberInSurah: 3, text: 'إِلَٰهِ النَّاسِ' },
    { numberInSurah: 4, text: 'مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ' },
    { numberInSurah: 5, text: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ' },
    { numberInSurah: 6, text: 'مِنَ الْجِنَّةِ وَالنَّاسِ' },
  ],
};

export function toArabicIndicDigits(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((ch) => digits[Number(ch)] ?? ch)
    .join('');
}

const SURAH_CACHE_PREFIX = 'alhamdulillah_surah_v1_';
type CompactQuranMap = Record<string, Array<[number, string]>>;
let bundledQuranPromise: Promise<CompactQuranMap | null> | null = null;

async function loadBundledQuran(): Promise<CompactQuranMap | null> {
  if (!bundledQuranPromise) {
    bundledQuranPromise = import('./quranFull.json')
      .then((mod) => (mod.default ?? mod) as unknown as CompactQuranMap)
      .catch(() => null);
  }
  return bundledQuranPromise;
}

export async function preloadFullQuranOffline(): Promise<boolean> {
  const data = await loadBundledQuran();
  return Boolean(data && Object.keys(data).length === 114);
}

export async function fetchSurahAyahs(surahNumber: number): Promise<AyahItem[]> {
  if (BUILTIN_SURAHS[surahNumber]) {
    return BUILTIN_SURAHS[surahNumber];
  }

  // Primary 100%-offline bundled complete Mushaf (114 surahs, 6236 ayahs)
  const bundled = await loadBundledQuran();
  const compactRows = bundled?.[String(surahNumber)];
  if (Array.isArray(compactRows) && compactRows.length > 0) {
    return compactRows.map(([numberInSurah, text]) => ({
      numberInSurah,
      text,
    }));
  }

  try {
    const cached = localStorage.getItem(`${SURAH_CACHE_PREFIX}${surahNumber}`);
    if (cached) {
      const parsed = JSON.parse(cached) as AyahItem[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }

  const response = await fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`);
  if (!response.ok) {
    throw new Error('تعذر تحميل السورة');
  }
  const json = await response.json();
  if (!json?.data?.ayahs || !Array.isArray(json.data.ayahs)) {
    throw new Error('بيانات السورة غير متاحة');
  }

  const ayahs: AyahItem[] = json.data.ayahs.map((a: { numberInSurah: number; text: string }, idx: number) => {
    let text = a.text;
    if (surahNumber !== 1 && surahNumber !== 9 && idx === 0) {
      const bismillahVariants = [
        'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ',
        'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ',
      ];
      for (const b of bismillahVariants) {
        if (text.startsWith(b)) {
          text = text.slice(b.length).trim();
          break;
        }
      }
    }
    return {
      numberInSurah: a.numberInSurah,
      text,
    };
  });

  try {
    localStorage.setItem(`${SURAH_CACHE_PREFIX}${surahNumber}`, JSON.stringify(ayahs));
  } catch {
    // ignore quota errors
  }

  return ayahs;
}

export type ReciterCategory = 'haramain' | 'rare_classic' | 'contemporary';

export interface ReciterInfo {
  id: string;
  nameAr: string;
  styleAr: string;
  category: ReciterCategory;
  serverUrl: string;
  /** Undefined means all 114 surahs are available */
  availableSurahs?: number[];
  featured?: boolean;
  isRare?: boolean;
}

export const DEFAULT_RECITER_ID = 'maher-muaiqly-r1';

export const CURATED_RECITERS: ReciterInfo[] = [
  // === الشيخ ماهر المعيقلي وأئمة الحرمين الشريفين ===
  {
    id: 'maher-muaiqly-r1',
    nameAr: 'ماهر المعيقلي',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'haramain',
    serverUrl: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/',
    featured: true,
  },
  {
    id: 'maher-muaiqly-r3',
    nameAr: 'ماهر المعيقلي',
    styleAr: 'المصحف المجود · تلاوة نادرة',
    category: 'haramain',
    serverUrl: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r3/',
    featured: true,
    isRare: true,
  },
  {
    id: 'maher-muaiqly-r2',
    nameAr: 'ماهر المعيقلي',
    styleAr: 'المصحف المعلم (الفاتحة وجزء عمّ)',
    category: 'haramain',
    serverUrl: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r2/',
    availableSurahs: [
      1, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99,
      100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114,
    ],
  },

  // === أصوات نادرة وتراثية خالدة (المدرسة المصرية والحجازية) ===
  {
    id: 'minshawi-1967-r4',
    nameAr: 'محمد صديق المنشاوي',
    styleAr: 'تسجيل نادر عام ١٣٨٧ هـ / ١٩٦٧م',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r4/',
    availableSurahs: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 25, 26, 27, 28,
      29, 30, 31, 32, 33, 34, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52,
      53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75,
      76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98,
      99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114,
    ],
    featured: true,
    isRare: true,
  },
  {
    id: 'minshawi-mujawad-r2',
    nameAr: 'محمد صديق المنشاوي',
    styleAr: 'المصحف المجود · تراث نادر',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r2/',
    featured: true,
    isRare: true,
  },
  {
    id: 'minshawi-murattal-r1',
    nameAr: 'محمد صديق المنشاوي',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/',
    isRare: true,
  },
  {
    id: 'abdulbasit-mujawad-r1',
    nameAr: 'عبدالباسط عبدالصمد',
    styleAr: 'المصحف المجود · تسجيلات ذهبية',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r1/',
    featured: true,
    isRare: true,
  },
  {
    id: 'abdulbasit-murattal-r3',
    nameAr: 'عبدالباسط عبدالصمد',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/',
    isRare: true,
  },
  {
    id: 'abdulbasit-warsh-r2',
    nameAr: 'عبدالباسط عبدالصمد',
    styleAr: 'برواية ورش عن نافع · نادر',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r2/',
    isRare: true,
  },
  {
    id: 'muhammad-refaat-r1',
    nameAr: 'محمد رفعت',
    styleAr: 'تسجيلات إذاعية نادرة (٣١ سورة)',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/muhammad-refaat/r1/',
    availableSurahs: [
      1, 10, 11, 12, 17, 18, 19, 20, 48, 54, 55, 56, 69, 72, 73, 75, 76, 77, 78, 79, 81, 82, 83,
      85, 86, 87, 88, 89, 96, 98, 100,
    ],
    featured: true,
    isRare: true,
  },
  {
    id: 'mustafa-ismail-mujawad-r2',
    nameAr: 'مصطفى إسماعيل',
    styleAr: 'المصحف المجود · تراث نادر',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/mustafa-ismail/r2/',
    featured: true,
    isRare: true,
  },
  {
    id: 'mustafa-ismail-murattal-r1',
    nameAr: 'مصطفى إسماعيل',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/mustafa-ismail/r1/',
    isRare: true,
  },
  {
    id: 'husary-mujawad-r2',
    nameAr: 'محمود خليل الحصري',
    styleAr: 'المصحف المجود · تراث نادر',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r2/',
    isRare: true,
  },
  {
    id: 'husary-murattal-r1',
    nameAr: 'محمود خليل الحصري',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/',
    isRare: true,
  },
  {
    id: 'banna-mujawad-r2',
    nameAr: 'محمود علي البنا',
    styleAr: 'المصحف المجود · تراث نادر',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/mahmoud-banna/r2/',
    isRare: true,
  },
  {
    id: 'banna-murattal-r1',
    nameAr: 'محمود علي البنا',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/mahmoud-banna/r1/',
    isRare: true,
  },
  {
    id: 'tablawi-mujawad-r2',
    nameAr: 'محمد الطبلاوي',
    styleAr: 'المصحف المجود · تلاوة نادرة',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/muhammad-tablawi/r2/',
    isRare: true,
  },
  {
    id: 'ahmad-naina-r1',
    nameAr: 'أحمد نعينع',
    styleAr: 'حفص عن عاصم · مدرسة مصرية',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/ahmad-naina/r1/',
    isRare: true,
  },
  {
    id: 'ali-jaber-r1',
    nameAr: 'علي جابر',
    styleAr: 'تلاوة الحرم المكي التراثية الخاشعة',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/ali-jaber/r1/',
    featured: true,
    isRare: true,
  },
  {
    id: 'muhammad-ayyub-special-r2',
    nameAr: 'محمد أيوب',
    styleAr: 'تلاوة حجازية مميزة · نادرة',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/muhammad-ayyub/r2/',
    isRare: true,
  },
  {
    id: 'zaki-daghistani-r1',
    nameAr: 'زكي داغستاني',
    styleAr: 'التلاوة الحجازية التراثية النادرة',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/zaki-daghistani/r1/',
    isRare: true,
  },
  {
    id: 'noreen-siddiq-r1',
    nameAr: 'نورين محمد صديق',
    styleAr: 'الدوري عن أبي عمرو · تلاوة سودانية نادرة',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/noreen-siddiq/r1/',
    isRare: true,
  },
  {
    id: 'saber-abdulhakam-mujawad-r5',
    nameAr: 'صابر عبدالحكم',
    styleAr: 'المصحف المجود بالتوسط · نادر',
    category: 'rare_classic',
    serverUrl: 'https://cdn.mp3quran.net/audio/saber-abdulhakam/r5/',
    isRare: true,
  },

  // === أئمة الحرمين الشريفين ===
  {
    id: 'yasser-dosari-r1',
    nameAr: 'ياسر الدوسري',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'haramain',
    serverUrl: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/',
    featured: true,
  },
  {
    id: 'sudais-r1',
    nameAr: 'عبدالرحمن السديس',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'haramain',
    serverUrl: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/',
  },
  {
    id: 'shuraim-r1',
    nameAr: 'سعود الشريم',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'haramain',
    serverUrl: 'https://cdn.mp3quran.net/audio/saud-shuraim/r1/',
  },
  {
    id: 'hudhaifi-r1',
    nameAr: 'علي بن عبدالرحمن الحذيفي',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'haramain',
    serverUrl: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/',
  },
  {
    id: 'juhani-r1',
    nameAr: 'عبدالله عواد الجهني',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'haramain',
    serverUrl: 'https://cdn.mp3quran.net/audio/abdullah-juhani/r1/',
  },

  // === كبار القراء والتلاوات المعاصرة ===
  {
    id: 'mishary-alafasy-r1',
    nameAr: 'مشاري العفاسي',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/',
  },
  {
    id: 'nasser-qatami-r1',
    nameAr: 'ناصر القطامي',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/nasser-qatami/r1/',
  },
  {
    id: 'saad-ghamdi-r1',
    nameAr: 'سعد الغامدي',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/saad-ghamdi/r1/',
  },
  {
    id: 'fares-abbad-r1',
    nameAr: 'فارس عباد',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/fares-abbad/r1/',
  },
  {
    id: 'idrees-abkar-r1',
    nameAr: 'إدريس أبكر',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/idrees-abkar/r1/',
  },
  {
    id: 'ahmad-ajmi-r1',
    nameAr: 'أحمد بن علي العجمي',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/',
  },
  {
    id: 'khalid-jalil-r1',
    nameAr: 'خالد الجليل',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/khalid-jalil/r1/',
  },
  {
    id: 'salah-bukhatir-r1',
    nameAr: 'صلاح بو خاطر',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/salah-bukhatir/r1/',
  },
  {
    id: 'islam-sobhi-r1',
    nameAr: 'إسلام صبحي',
    styleAr: 'تلاوة خاشعة (١٠٩ سورة)',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/islam-sobhi/r1/',
    availableSurahs: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
      26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 38, 41, 42, 43, 44, 46, 47, 48, 49, 50, 51, 52,
      53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76,
      77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99,
      100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114,
    ],
  },
  {
    id: 'hazza-balushi-r1',
    nameAr: 'هزاع البلوشي',
    styleAr: 'تلاوة عذبة (٩١ سورة)',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/hazza-balushi/r1/',
    availableSurahs: [
      1, 6, 8, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 25, 29, 30, 31, 32, 34, 35, 36, 37, 38, 39,
      40, 41, 42, 43, 44, 45, 46, 47, 49, 50, 51, 52, 53, 54, 55, 56, 57, 61, 63, 67, 68, 69, 70,
      71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93,
      94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112,
      113, 114,
    ],
  },
  {
    id: 'raad-kurdi-r1',
    nameAr: 'رعد محمد الكردي',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/raad-kurdi/r1/',
  },
  {
    id: 'mansour-salimi-r1',
    nameAr: 'منصور السالمي',
    styleAr: 'حفص عن عاصم · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/mansour-salimi/r1/',
  },
  {
    id: 'omar-kazabri-r1',
    nameAr: 'عمر القزابري',
    styleAr: 'برواية ورش عن نافع · مرتل',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/omar-kazabri/r1/',
  },
  {
    id: 'zain-ahmad-r1',
    nameAr: 'الزين محمد أحمد',
    styleAr: 'تلاوة سودانية خاشعة',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/zain-ahmad/r1/',
  },
  {
    id: 'haitham-dukhain-r1',
    nameAr: 'هيثم الدخين',
    styleAr: 'حفص عن عاصم · تلاوة مميزة',
    category: 'contemporary',
    serverUrl: 'https://cdn.mp3quran.net/audio/haitham-dukhain/r1/',
  },
];

export function isSurahAvailableForReciter(surahNumber: number, reciter?: ReciterInfo): boolean {
  if (!reciter || !reciter.availableSurahs) return true;
  return reciter.availableSurahs.includes(surahNumber);
}

export function getFirstAvailableSurahForReciter(reciter?: ReciterInfo): number {
  if (!reciter || !reciter.availableSurahs || reciter.availableSurahs.length === 0) return 1;
  return reciter.availableSurahs[0];
}

export function getSurahAudioUrl(surahNumber: number, reciter?: ReciterInfo): string {
  const padded = String(surahNumber).padStart(3, '0');
  const base = reciter?.serverUrl || CURATED_RECITERS[0].serverUrl;
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${padded}.mp3`;
}

const RECITERS_CATALOG_CACHE_KEY = 'alhamdulillah_reciters_catalog_v1';
const RECITERS_CATALOG_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface ApiMoshaf {
  id: number;
  name: string;
  server: string;
  surah_total: number;
  surah_list?: string;
}

interface ApiReciter {
  id: number;
  name: string;
  moshaf?: ApiMoshaf[];
}

function normalizeServerKey(url: string): string {
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

function classifyApiReciter(reciterName: string, moshafName: string): {
  category: ReciterCategory;
  isRare: boolean;
} {
  const rareKeywords = [
    'مجود',
    'تسجيل',
    'مميزة',
    'رفعت',
    'المنشاوي',
    'عبدالباسط',
    'الحصري',
    'مصطفى إسماعيل',
    'البنا',
    'الطبلاوي',
    'نعينع',
    'داغستاني',
    'علي جابر',
    'البهتيمي',
    'شعيشع',
    'ورش',
    'قالون',
    'الدوري',
    'السوسي',
    'شعبة',
    'خلف',
    'البزي',
    'قنبل',
  ];
  const haramainKeywords = ['المعيقلي', 'السديس', 'الشريم', 'الحذيفي', 'الجهني', 'الدوسري', 'بليلة'];
  const combined = `${reciterName} ${moshafName}`;

  if (rareKeywords.some((k) => combined.includes(k))) {
    return { category: 'rare_classic', isRare: true };
  }
  if (haramainKeywords.some((k) => reciterName.includes(k))) {
    return { category: 'haramain', isRare: false };
  }
  return { category: 'contemporary', isRare: false };
}

export async function fetchAllQuranReciters(): Promise<ReciterInfo[]> {
  let staleCached: ReciterInfo[] | null = null;
  try {
    const cachedRaw = localStorage.getItem(RECITERS_CATALOG_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw) as { savedAt: number; items: ReciterInfo[] };
      if (cached?.items?.length > CURATED_RECITERS.length) {
        staleCached = cached.items;
        if (
          Date.now() - cached.savedAt < RECITERS_CATALOG_TTL_MS ||
          (typeof navigator !== 'undefined' && !navigator.onLine)
        ) {
          return cached.items;
        }
      }
    }
  } catch {
    // ignore storage read errors
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return staleCached ?? CURATED_RECITERS;
  }

  let response: Response;
  try {
    response = await fetch('https://www.mp3quran.net/api/v3/reciters?language=ar');
  } catch {
    return staleCached ?? CURATED_RECITERS;
  }

  if (!response.ok) {
    return staleCached ?? CURATED_RECITERS;
  }
  const json = (await response.json()) as { reciters?: ApiReciter[] };
  if (!Array.isArray(json.reciters)) {
    return staleCached ?? CURATED_RECITERS;
  }

  const seenServers = new Set(CURATED_RECITERS.map((r) => normalizeServerKey(r.serverUrl)));
  const extras: ReciterInfo[] = [];

  for (const r of json.reciters) {
    for (const m of r.moshaf || []) {
      if (!m.server || !m.surah_total) continue;
      const serverKey = normalizeServerKey(m.server);
      if (seenServers.has(serverKey)) continue;
      seenServers.add(serverKey);

      const availableSurahs =
        m.surah_total < 114 && m.surah_list
          ? m.surah_list
              .split(',')
              .map((n) => Number(n.trim()))
              .filter((n) => n >= 1 && n <= 114)
          : undefined;

      const { category, isRare } = classifyApiReciter(r.name, m.name);
      const countNote = m.surah_total < 114 ? ` (${toArabicIndicDigits(m.surah_total)} سورة)` : '';

      extras.push({
        id: `mp3quran-${r.id}-${m.id}`,
        nameAr: r.name,
        styleAr: `${m.name}${countNote}`,
        category,
        serverUrl: m.server.endsWith('/') ? m.server : `${m.server}/`,
        availableSurahs,
        isRare,
      });
    }
  }

  extras.sort((a, b) => {
    const aCount = a.availableSurahs ? a.availableSurahs.length : 114;
    const bCount = b.availableSurahs ? b.availableSurahs.length : 114;
    if (a.isRare !== b.isRare) return a.isRare ? -1 : 1;
    if (aCount !== bCount) return bCount - aCount;
    return a.nameAr.localeCompare(b.nameAr, 'ar');
  });

  const combined = [...CURATED_RECITERS, ...extras];
  try {
    localStorage.setItem(
      RECITERS_CATALOG_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), items: combined })
    );
  } catch {
    // ignore storage quota errors
  }

  return combined;
}

export const QURAN_AUDIO_CACHE_NAME = 'quran-audio-cache';

export async function isSurahAudioCached(audioUrl: string): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(QURAN_AUDIO_CACHE_NAME);
    const match = await cache.match(audioUrl);
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function listCachedAudioUrls(): Promise<string[]> {
  if (typeof caches === 'undefined') return [];
  try {
    const cache = await caches.open(QURAN_AUDIO_CACHE_NAME);
    const keys = await cache.keys();
    return keys.map((req) => req.url);
  } catch {
    return [];
  }
}

export async function downloadSurahAudioOffline(audioUrl: string): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  const response = await fetch(audioUrl, { mode: 'cors' });
  if (!response.ok) {
    throw new Error('تعذر تحميل الملف الصوتي');
  }
  const cache = await caches.open(QURAN_AUDIO_CACHE_NAME);
  await cache.put(audioUrl, response);
  return true;
}

export async function removeSurahAudioOffline(audioUrl: string): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(QURAN_AUDIO_CACHE_NAME);
    await cache.delete(audioUrl);
  } catch {
    // ignore cache deletion errors
  }
}

export const DAILY_VERSES = [
  {
    text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ',
    surah: 'سورة البقرة',
    ayah: '٢٥٥',
    surahNumber: 2,
    ayahNumber: 255,
    titleHint: 'آية الكرسي · اضغط للقراءة والتفسير',
  },
  {
    text: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    surah: 'سورة البقرة',
    ayah: '١٥٢',
    surahNumber: 2,
    ayahNumber: 152,
    titleHint: 'آية الذكر والشكر · اضغط للقراءة والتفسير',
  },
  {
    text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    surah: 'سورة الرعد',
    ayah: '٢٨',
    surahNumber: 13,
    ayahNumber: 28,
    titleHint: 'طمأنينة القلوب · اضغط للقراءة والتفسير',
  },
  {
    text: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ',
    surah: 'سورة الطلاق',
    ayah: '٣',
    surahNumber: 65,
    ayahNumber: 3,
    titleHint: 'التوكل على الله · اضغط للقراءة والتفسير',
  },
  {
    text: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    surah: 'سورة إبراهيم',
    ayah: '٧',
    surahNumber: 14,
    ayahNumber: 7,
    titleHint: 'بركة الشكر · اضغط للقراءة والتفسير',
  },
  {
    text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا * إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    surah: 'سورة الشرح',
    ayah: '٥–٦',
    surahNumber: 94,
    ayahNumber: 5,
    titleHint: 'بشارة اليسر · اضغط للقراءة والتفسير',
  },
];
