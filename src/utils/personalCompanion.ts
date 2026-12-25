import { getHijriDateParts } from './hijriCalendar';
import { toArabicIndicDigits } from '../data/quranData';

export type PrePrayerLeadMinutes = 0 | 5 | 10 | 15 | 20 | 30;

export const VALID_PRE_PRAYER_MINUTES: PrePrayerLeadMinutes[] = [0, 5, 10, 15, 20, 30];

export const PRE_PRAYER_OPTIONS: { val: PrePrayerLeadMinutes; label: string; shortLabel: string }[] = [
  { val: 0, label: 'متوقف', shortLabel: 'متوقف' },
  { val: 5, label: '٥ دقائق', shortLabel: '٥ د' },
  { val: 10, label: '١٠ دقائق', shortLabel: '١٠ د' },
  { val: 15, label: '١٥ دقيقة', shortLabel: '١٥ د' },
  { val: 20, label: '٢٠ دقيقة', shortLabel: '٢٠ د' },
  { val: 30, label: '٣٠ دقيقة', shortLabel: '٣٠ د' },
];

export interface DhikrFrequencyTier {
  id: 'off' | 'rare' | 'low' | 'medium' | 'high' | 'intensive';
  label: string;
  rateLabel: string;
  enabled: boolean;
  minutes: number;
}

export const DHIKR_FREQUENCY_TIERS: DhikrFrequencyTier[] = [
  { id: 'off', label: 'متوقف', rateLabel: 'الإشعارات الدورية متوقفة', enabled: false, minutes: 60 },
  { id: 'rare', label: 'نادر', rateLabel: '١-٣ يومياً (كل ٤ ساعات)', enabled: true, minutes: 240 },
  { id: 'low', label: 'منخفض', rateLabel: 'كل ساعتين', enabled: true, minutes: 120 },
  { id: 'medium', label: 'متوسط', rateLabel: 'كل ساعة', enabled: true, minutes: 60 },
  { id: 'high', label: 'عالي', rateLabel: 'كل ٣٠ دقيقة', enabled: true, minutes: 30 },
  { id: 'intensive', label: 'مكثف', rateLabel: 'كل ١٥ دقيقة', enabled: true, minutes: 15 },
];

export interface NotificationDhikrPreset {
  id: string;
  title: string;
  phrase: string;
  virtue: string;
}

export const PRESET_DHIKR_REMINDERS: NotificationDhikrPreset[] = [
  {
    id: 'dhikr_alhamdulillah',
    title: 'الحمدلله',
    phrase: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ · الْحَمْدُ لِلَّهِ حَمْداً كَثِيراً طَيِّباً مُبَارَكاً فِيهِ',
    virtue: 'تملأ الميزان وتجلب البركة والرضا في كل وقت',
  },
  {
    id: 'dhikr_salawat',
    title: 'الصلاة على النبي ﷺ',
    phrase: 'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ',
    virtue: 'قال ﷺ: «مَن صلَّى عليَّ صلاةً صلَّى اللهُ عليه بها عشراً»',
  },
  {
    id: 'dhikr_baqiyat',
    title: 'الباقيات الصالحات',
    phrase: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
    virtue: 'أحب الكلام إلى الله وأثقل الذكر في الميزان',
  },
  {
    id: 'dhikr_tasbih',
    title: 'سبحان الله وبحمده',
    phrase: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    virtue: 'كلمتان خفيفتان على اللسان ثقيلتان في الميزان حبيبتان إلى الرحمن',
  },
  {
    id: 'dhikr_istighfar',
    title: 'الاستغفار والتوبة',
    phrase: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ',
    virtue: 'يفرّج الهموم ويجلب الرزق ويغفر الذنوب',
  },
  {
    id: 'dhikr_hawqala',
    title: 'لا حول ولا قوة إلا بالله',
    phrase: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ',
    virtue: 'كنز من كنوز الجنة وسبب لتيسير الأمور كلها',
  },
  {
    id: 'dhikr_tawhid',
    title: 'كلمة التوحيد',
    phrase: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    virtue: 'حرزٌ عظيم وذكر يجدد الإيمان طوال اليوم',
  },
  {
    id: 'dhikr_hasbi',
    title: 'التفويض والسكينة',
    phrase: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    virtue: 'يكفي الله العبد بها ما أهمّه من أمر دينه ودنياه',
  },
  {
    id: 'dhikr_karb',
    title: 'دعاء الفرج والاطمئنان',
    phrase: 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
    virtue: 'دعوة ذي النون ما دعا بها مسلم إلا استجاب الله له',
  },
];

export const DEFAULT_SELECTED_DHIKR_IDS: string[] = [
  'dhikr_alhamdulillah',
  'dhikr_salawat',
  'dhikr_tasbih',
  'dhikr_istighfar',
];

export interface PersonalCompanionSettings {
  preferredName: string;
  prePrayerReminderMinutes: PrePrayerLeadMinutes;
  ongoingPrayerNotificationEnabled: boolean;
  adhkarPushEnabled: boolean;
  fridayKahfReminderEnabled: boolean;
  whiteDaysAndFastingEnabled: boolean;
  sleepAndWitrReminderEnabled: boolean;
  witrReminderTime: string;
  permissionBannerDismissed: boolean;
  selectedDhikrReminderIds: string[];
  customDhikrReminders: string[];
}

export const DEFAULT_COMPANION_SETTINGS: PersonalCompanionSettings = {
  preferredName: '',
  prePrayerReminderMinutes: 10,
  ongoingPrayerNotificationEnabled: true,
  adhkarPushEnabled: true,
  fridayKahfReminderEnabled: true,
  whiteDaysAndFastingEnabled: true,
  sleepAndWitrReminderEnabled: true,
  witrReminderTime: '22:00',
  permissionBannerDismissed: false,
  selectedDhikrReminderIds: DEFAULT_SELECTED_DHIKR_IDS,
  customDhikrReminders: [],
};

const COMPANION_STORAGE_KEY = 'alhamdulillah_companion_v1';

export function sanitizePrePrayerMinutes(val: unknown): PrePrayerLeadMinutes {
  const num = Number(val);
  return VALID_PRE_PRAYER_MINUTES.includes(num as PrePrayerLeadMinutes)
    ? (num as PrePrayerLeadMinutes)
    : 10;
}

export function getActiveNotificationDhikrList(
  settings: Pick<PersonalCompanionSettings, 'selectedDhikrReminderIds' | 'customDhikrReminders'>
): NotificationDhikrPreset[] {
  const selectedIds = Array.isArray(settings.selectedDhikrReminderIds)
    ? settings.selectedDhikrReminderIds
    : DEFAULT_SELECTED_DHIKR_IDS;

  const selectedPresets = PRESET_DHIKR_REMINDERS.filter((item) => selectedIds.includes(item.id));
  const customList: NotificationDhikrPreset[] = (
    Array.isArray(settings.customDhikrReminders) ? settings.customDhikrReminders : []
  )
    .map((phrase, index) => {
      const clean = String(phrase || '').trim().slice(0, 220);
      if (!clean) return null;
      return {
        id: `custom_notif_dhikr_${index}`,
        title: 'ذكر مخصّص لك',
        phrase: clean,
        virtue: 'من الأذكار التي اخترت التذكير بها باستمرار',
      };
    })
    .filter((item): item is NotificationDhikrPreset => Boolean(item));

  const combined = [...customList, ...selectedPresets];
  if (combined.length > 0) return combined;
  return PRESET_DHIKR_REMINDERS.slice(0, 3);
}

export function loadCompanionSettings(): PersonalCompanionSettings {
  try {
    const raw = localStorage.getItem(COMPANION_STORAGE_KEY);
    if (!raw) return DEFAULT_COMPANION_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PersonalCompanionSettings>;
    const validPresetIds = new Set(PRESET_DHIKR_REMINDERS.map((p) => p.id));
    const selectedIds = Array.isArray(parsed.selectedDhikrReminderIds)
      ? parsed.selectedDhikrReminderIds.filter((id) => typeof id === 'string' && validPresetIds.has(id))
      : DEFAULT_SELECTED_DHIKR_IDS;
    const customDhikrs = Array.isArray(parsed.customDhikrReminders)
      ? parsed.customDhikrReminders
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .map((s) => s.trim().slice(0, 220))
          .slice(0, 15)
      : [];

    return {
      ...DEFAULT_COMPANION_SETTINGS,
      ...parsed,
      preferredName: typeof parsed.preferredName === 'string' ? parsed.preferredName.slice(0, 40) : '',
      prePrayerReminderMinutes: sanitizePrePrayerMinutes(parsed.prePrayerReminderMinutes),
      ongoingPrayerNotificationEnabled: parsed.ongoingPrayerNotificationEnabled !== false,
      witrReminderTime:
        typeof parsed.witrReminderTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.witrReminderTime)
          ? parsed.witrReminderTime
          : '22:00',
      selectedDhikrReminderIds: selectedIds,
      customDhikrReminders: customDhikrs,
    };
  } catch {
    return DEFAULT_COMPANION_SETTINGS;
  }
}

export function saveCompanionSettings(settings: PersonalCompanionSettings) {
  try {
    localStorage.setItem(COMPANION_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function formatPersonalAddress(preferredName: string): string {
  const clean = preferredName.trim();
  return clean ? `يا ${clean}` : '';
}

export function getTimeAwareGreeting(hours: number, preferredName: string): string {
  const name = preferredName.trim();
  if (hours >= 4 && hours < 12) {
    return name
      ? `أصبحنا وأصبح الملك لله، طاب صباحك يا ${name}`
      : 'أصبحنا وأصبح الملك لله، طاب صباحك بالخير والبركة';
  }
  if (hours >= 12 && hours < 16) {
    return name
      ? `بارك الله في يومك يا ${name} ويسّر لك كل خير`
      : 'بارك الله في يومك، ذكرك للّٰه يملأ وقتك طمأنينة';
  }
  if (hours >= 16 && hours < 21) {
    return name
      ? `أمسينا وأمسى الملك لله، طاب مساؤك يا ${name}`
      : 'أمسينا وأمسى الملك لله، مساء السكينة والاطمئنان';
  }
  return name
    ? `عمّرت ليلتك بالسكينة والطمأنينة يا ${name}`
    : 'ليلة هادئة عامرة بذكر الله، لا تنسَ الوتر وأذكار النوم';
}

export interface TomorrowFastingCue {
  isWhiteDay: boolean;
  isMonOrThu: boolean;
  occasionAr?: string;
  labelAr: string;
}

export function getTomorrowFastingCue(now: Date): TomorrowFastingCue | null {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0, 0);
  const hijri = getHijriDateParts(tomorrow);
  const wd = tomorrow.getDay(); // 1 = Monday, 4 = Thursday
  const isWhiteDay = hijri.day === 13 || hijri.day === 14 || hijri.day === 15;
  const isMonOrThu = wd === 1 || wd === 4;

  if (!isWhiteDay && !isMonOrThu) return null;

  const weekdayName = wd === 1 ? 'الإثنين' : wd === 4 ? 'الخميس' : '';
  const parts: string[] = [];
  if (isWhiteDay) {
    parts.push(`${toArabicIndicDigits(hijri.day)} ${hijri.monthNameAr} (الأيام البيض)`);
  }
  if (isMonOrThu) {
    parts.push(`صيام سنة ${weekdayName}`);
  }

  return {
    isWhiteDay,
    isMonOrThu,
    labelAr: parts.join(' · '),
  };
}

export type CompanionActionTarget =
  | 'prayers'
  | 'adhkar-morning'
  | 'adhkar-evening'
  | 'adhkar-sleep'
  | 'quran-kahf'
  | 'quran'
  | 'tasbih'
  | 'hijri'
  | 'settings';

export interface CompanionCareTip {
  contextLabel: string;
  title: string;
  message: string;
  actionLabel: string;
  actionTarget: CompanionActionTarget;
}

export function getSmartCompanionCareTip(params: {
  now: Date;
  hours: number;
  preferredName: string;
  isFriday: boolean;
  completedObligatoryCount: number;
  completedAdhkarCount: number;
  wirdCompletedToday: boolean;
  wirdStreakDays: number;
  todayTasbihCount: number;
  qadaRemainingCount: number;
  nextPrayerNameAr: string;
  nextPrayerFormattedTime: string;
}): CompanionCareTip {
  const addr = formatPersonalAddress(params.preferredName);
  const prefix = addr ? `${addr}، ` : '';
  const fastingTomorrow = params.hours >= 18 ? getTomorrowFastingCue(params.now) : null;

  if (fastingTomorrow) {
    return {
      contextLabel: 'تذكير صيام مستحب غداً',
      title: `غداً فرصة أجر: ${fastingTomorrow.labelAr}`,
      message: `${prefix}تذكير محبّ لتنوي الصيام غداً تقرباً إلى الله؛ فمن صام يوماً في سبيل الله باعد الله وجهه عن النار سبعين خريفاً.`,
      actionLabel: 'عرض التقويم الهجري',
      actionTarget: 'hijri',
    };
  }

  if (params.isFriday && params.hours >= 7 && params.hours < 18) {
    return {
      contextLabel: 'نور ما بين الجمعتين',
      title: 'يوم الجمعة: سورة الكهف والإكثار من الصلاة على النبي ﷺ',
      message: `${prefix}لا تفوّت قراءة سورة الكهف اليوم وساعة الاستجابة قبل الغروب، نسأل الله لك القبول والتيسير.`,
      actionLabel: 'اقرأ سورة الكهف الآن',
      actionTarget: 'quran-kahf',
    };
  }

  if (params.hours >= 21 || params.hours < 3) {
    return {
      contextLabel: 'ختام اليوم بأمان',
      title: 'أذكار النوم وصلاة الوتر قبل أن تغفو',
      message: `${prefix}اختم يومك بركعة وتر وأذكار النوم لتنام في حفظ الله ورعايته${
        params.wirdStreakDays > 0
          ? ` (سلسلة وردك: ${toArabicIndicDigits(params.wirdStreakDays)} يوم)`
          : ''
      }.`,
      actionLabel: 'افتح أذكار النوم',
      actionTarget: 'adhkar-sleep',
    };
  }

  if (params.completedObligatoryCount >= 5 && params.wirdCompletedToday) {
    return {
      contextLabel: 'إنجاز إيماني مميز اليوم',
      title: 'ما شاء الله! أتممت فرائضك ووردك اليوم',
      message: `${prefix}ثبّت الله خطاك وتقبل طاعتك. يمكنك الآن زيادة رصيدك بالتسبيح أو قضاء صلاة فائتة إن وجدت.`,
      actionLabel: params.qadaRemainingCount > 0 ? 'مراجعة متتبع القضاء' : 'افتح المسبحة',
      actionTarget: params.qadaRemainingCount > 0 ? 'prayers' : 'tasbih',
    };
  }

  if (!params.wirdCompletedToday && params.hours >= 10) {
    return {
      contextLabel: 'رفيق المداومة',
      title: 'وردك القرآني ينتظرك بصفحات يسيرة',
      message: `${prefix}خير الأعمال إلى الله أدومها وإن قلّ. خصّص بضع دقائق الآن لوردك قبل صلاة ${params.nextPrayerNameAr} (${params.nextPrayerFormattedTime}).`,
      actionLabel: 'قراءة الورد اليومي',
      actionTarget: 'quran',
    };
  }

  if (params.completedAdhkarCount < 5) {
    const isMorning = params.hours >= 4 && params.hours < 14;
    return {
      contextLabel: isMorning ? 'حصن الصباح' : 'حصن المساء',
      title: isMorning ? 'حصّن يومك بأذكار الصباح' : 'احفظ مساءك بأذكار المساء',
      message: `${prefix}دقائق معدودة من الأذكار تبعث السكينة في قلبك وتكون لك حرزاً بإذن الله طوال يومك.`,
      actionLabel: isMorning ? 'ابدأ أذكار الصباح' : 'ابدأ أذكار المساء',
      actionTarget: isMorning ? 'adhkar-morning' : 'adhkar-evening',
    };
  }

  return {
    contextLabel: 'تذكير لطيف مستمر',
    title: `الصلاة القادمة: ${params.nextPrayerNameAr} (${params.nextPrayerFormattedTime})`,
    message: `${prefix}واصل رصيدك اليومي بالذكر والاستغفار${
      params.todayTasbihCount > 0
        ? ` — أنجزت ${toArabicIndicDigits(params.todayTasbihCount)} تسبيحة اليوم`
        : ''
    }.`,
    actionLabel: 'التسبيح والذكر',
    actionTarget: 'tasbih',
  };
}
