export type ResetScopeId =
  | 'appearance'
  | 'prayers'
  | 'quran'
  | 'adhkar'
  | 'tasbih'
  | 'radio'
  | 'cache'
  | 'all';

export interface ResetSectionMeta {
  id: Exclude<ResetScopeId, 'all'>;
  title: string;
  description: string;
}

export const RESET_SECTIONS_META: ResetSectionMeta[] = [
  {
    id: 'appearance',
    title: 'المظهر والتأثيرات والخط',
    description: 'العودة للوضع النهاري الدافئ، إعادة تأثيرات اللمس الافتراضية، مقاس الخط العادي، وخط المصحف العثماني.',
  },
  {
    id: 'prayers',
    title: 'مواقيت الصلاة والأذان والموقع',
    description: 'إعادة المدينة الافتراضية، طريقة الحساب، صوت المؤذن الأول، وتصفير سجل صلوات اليوم على الجهاز.',
  },
  {
    id: 'quran',
    title: 'المصحف والعلامات والختمة والورد',
    description: 'حذف العلامات الملونة 🏷، موضع التوقف، تقدم الختمة، إعدادات الورد اليومي، وتفضيل القارئ والتفسير.',
  },
  {
    id: 'adhkar',
    title: 'الأذكار والسنن والصلاة على النبي ﷺ',
    description: 'تصفير عدادات أذكار اليوم والسنن اليومية، مسح الأذكار المخصصة محلياً، وإرجاع الفاصل الزمني الافتراضي.',
  },
  {
    id: 'tasbih',
    title: 'المسبحة الإلكترونية',
    description: 'تصفير مجموع التسبيح الكلي واليومي على الجهاز وإعادة قائمة أذكار المسبحة إلى الافتراضية.',
  },
  {
    id: 'radio',
    title: 'الراديو وإعدادات الصوت',
    description: 'إرجاع وضع التشغيل المتواصل، الإذاعة الافتراضية، مستوى الصوت، وإيقاف التشغيل العشوائي.',
  },
  {
    id: 'cache',
    title: 'الذاكرة المؤقتة للسور والتلاوات',
    description: 'حذف نصوص السور والتفسير وفهارس القراء والتلاوات المحفوظة بدون نت من هذا الجهاز.',
  },
];

const EXACT_KEYS_BY_SCOPE: Record<Exclude<ResetScopeId, 'all'>, string[]> = {
  appearance: [
    'alhamdulillah_theme',
    'alhamdulillah_app_fx_v1',
    'alhamdulillah_quran_font_type',
  ],
  prayers: [
    'alhamdulillah_city',
    'alhamdulillah_method',
    'alhamdulillah_asr',
    'alhamdulillah_prayer_notif_enabled',
    'alhamdulillah_adhan_chime_enabled',
    'alhamdulillah_adhan_voice_id',
    'alhamdulillah_qada_tracker_v1',
  ],
  quran: [
    'alhamdulillah_quran_bookmark',
    'alhamdulillah_quran_tags_v1',
    'alhamdulillah_khatma_days',
    'alhamdulillah_khatma_pages',
    'alhamdulillah_wird_settings_v1',
    'alhamdulillah_reciter_id',
    'alhamdulillah_reciter_obj',
    'alhamdulillah_tafsir_edition',
  ],
  adhkar: [
    'alhamdulillah_custom_adhkar',
    'alhamdulillah_reminders_enabled',
    'alhamdulillah_salawat_enabled',
    'alhamdulillah_salawat_interval',
    'alhamdulillah_salawat_sound',
    'alhamdulillah_salawat_voice_id',
  ],
  tasbih: [
    'alhamdulillah_tasbih_total',
    'alhamdulillah_tasbih_presets',
  ],
  radio: [
    'alhamdulillah_radio_mode',
    'alhamdulillah_radio_reciter',
    'alhamdulillah_radio_surah',
    'alhamdulillah_radio_station_id',
    'alhamdulillah_radio_shuffle',
    'alhamdulillah_radio_volume',
  ],
  cache: [
    'alhamdulillah_reciters_catalog_v1',
    'alhamdulillah_radios_catalog_v2',
    'alhamdulillah_tabari_tafsir_catalog_v1',
  ],
};

const PREFIXES_BY_SCOPE: Record<Exclude<ResetScopeId, 'all'>, string[]> = {
  appearance: [],
  prayers: ['alhamdulillah_prayers_', 'alhamdulillah_notified_'],
  quran: [],
  adhkar: [
    'alhamdulillah_adhkar_',
    'alhamdulillah_reminder_dismissed_',
    'alhamdulillah_salawat_daily_',
    'alhamdulillah_sunnah_',
  ],
  tasbih: ['alhamdulillah_tasbih_daily_'],
  radio: [],
  cache: ['alhamdulillah_surah_v1_', 'alhamdulillah_tafsir_v1_'],
};

function matchesScope(key: string, scope: ResetScopeId): boolean {
  if (!key.startsWith('alhamdulillah_')) return false;
  if (scope === 'all') {
    return key !== 'alhamdulillah_device_id';
  }
  if (EXACT_KEYS_BY_SCOPE[scope].includes(key)) return true;
  return PREFIXES_BY_SCOPE[scope].some((prefix) => key.startsWith(prefix));
}

/**
 * Counts stored local entries per reset scope so the user can inspect
 * exactly what resides on their device before resetting.
 */
export function getLocalResetCounts(): Record<ResetScopeId, number> {
  const counts: Record<ResetScopeId, number> = {
    appearance: 0,
    prayers: 0,
    quran: 0,
    adhkar: 0,
    tasbih: 0,
    radio: 0,
    cache: 0,
    all: 0,
  };

  if (typeof window === 'undefined') return counts;
  try {
    const scopes: Exclude<ResetScopeId, 'all'>[] = [
      'appearance',
      'prayers',
      'quran',
      'adhkar',
      'tasbih',
      'radio',
      'cache',
    ];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('alhamdulillah_') || k === 'alhamdulillah_device_id') {
        continue;
      }
      counts.all += 1;
      for (const s of scopes) {
        if (matchesScope(k, s)) {
          counts[s] += 1;
          break;
        }
      }
    }
  } catch {
    // ignore storage read error
  }
  return counts;
}

/**
 * Clears ONLY local device storage (never deletes Firestore cloud backups).
 */
export async function clearLocalSectionData(scope: ResetScopeId): Promise<number> {
  let removed = 0;
  if (typeof window !== 'undefined') {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && matchesScope(k, scope)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => {
        localStorage.removeItem(k);
        removed += 1;
      });
    } catch {
      // ignore storage error
    }

    if ((scope === 'cache' || scope === 'all') && 'caches' in window) {
      try {
        await window.caches.delete('alhamdulillah-quran-audio-v1');
      } catch {
        // ignore cache error
      }
    }
  }
  return removed;
}
