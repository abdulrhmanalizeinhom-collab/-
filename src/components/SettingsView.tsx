import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bell,
  BellRing,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Download,
  Eye,
  Film,
  Heart,
  Layers,
  LocateFixed,
  MessageSquareHeart,
  Moon,
  Palette,
  Quote,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Type,
  Upload,
  Users,
  Vibrate,
  Volume2,
  Waves,
} from 'lucide-react';
import type { AppTab } from './TopBar';
import { CloudAuthButton } from './CloudAuthButton';
import { AppLinkShareCard } from './AppLinkShareCard';
import { IslamicQuotesHub } from './IslamicQuotesHub';
import { ClearFeaturesMatrix, LiveAppFeatureStatus } from './ClearFeaturesMatrix';
import { AppRatingHub } from './AppRatingHub';
import { PromoVideoStudio } from './PromoVideoStudio';
import { AdminUsagePanel } from './AdminUsagePanel';
import { OwnerCreatorStudio } from './OwnerCreatorStudio';
import { WhatsAppChannelCard } from './WhatsAppChannelCard';
import { EndlessThemesWallpapersPanel } from './EndlessThemesWallpapersPanel';
import { DeveloperCreditSection } from './DeveloperCreditSection';
import { InlineResetButton } from './InlineResetButton';
import { AppSupervisorRecord, OWNER_ANALYTICS_EMAIL } from '../services/firestoreSync';
import {
  RESET_SECTIONS_META,
  ResetScopeId,
  getLocalResetCounts,
} from '../utils/appReset';
import { toArabicIndicDigits } from '../data/quranData';
import {
  QuranFontType,
  WirdReminderSettings,
  loadMushafTags,
  loadQuranFontType,
  saveMushafTags,
  saveQuranFontType,
} from '../data/wirdAndDuaData';
import { SALAWAT_INTERVAL_OPTIONS } from '../data/salawatData';
import { ADHAN_VOICES, AdhanVoiceId } from '../utils/adhanAudio';
import type { CityLocation } from '../utils/prayerTimes';
import {
  AppEffectsSettings,
  BACKDROP_PRESETS,
  TextComfortScale,
  playSoftTapChime,
  triggerGentleHaptic,
} from '../utils/tactileFeedback';
import {
  OfflineReadinessSnapshot,
  inspectOfflineReadiness,
  prepareAllAudioOffline,
  prepareFullOfflineReady,
} from '../utils/offlineReadiness';

import { DhikrAndPrePrayerPanel } from './DhikrAndPrePrayerPanel';
import type { PersonalCompanionSettings } from '../utils/personalCompanion';

export type SettingsTab = 'experience' | 'reminders' | 'showcase' | 'backup' | 'owner' | 'supervisor';
export type ShowcaseFocus = 'quotes' | 'ratings' | 'features' | 'promo';

interface SettingsViewProps {
  effectsSettings: AppEffectsSettings;
  onUpdateEffectsSettings: (patch: Partial<AppEffectsSettings>) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  city: CityLocation;
  onAutoDetectLocation: () => Promise<boolean>;
  prayerNotificationsEnabled: boolean;
  adhanChimeEnabled: boolean;
  adhanVoiceId: AdhanVoiceId;
  onTogglePrayerNotifications: () => Promise<void>;
  onToggleAdhanChime: () => void;
  remindersEnabled: boolean;
  onToggleReminders: () => void;
  salawatEnabled: boolean;
  onToggleSalawat: () => void;
  salawatIntervalMinutes: number;
  onChangeSalawatInterval: (minutes: number) => void;
  salawatSoundEnabled: boolean;
  onToggleSalawatSound: () => void;
  wirdSettings: WirdReminderSettings;
  onUpdateWirdSettings: (patch: Partial<WirdReminderSettings>) => void;
  cachedAudioCount: number;
  user: User | null;
  authReady: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onNavigate: (tab: AppTab) => void;
  initialSubTab?: SettingsTab;
  initialShowcaseFocus?: ShowcaseFocus;
  liveFeatureStatus: LiveAppFeatureStatus;
  onResetSection: (scope: ResetScopeId) => Promise<void>;
  onOpenFullResetSheet: () => void;
  companionSettings: PersonalCompanionSettings;
  onUpdateCompanionSettings: (patch: Partial<PersonalCompanionSettings>) => void;
  notificationPermission: NotificationPermission | 'unsupported';
  backgroundPushReady?: boolean;
  onEnableAllNotifications: () => Promise<void>;
  onSendSampleNotification: () => Promise<void>;
  onOpenFirstOpenSetup?: () => void;
  todayDateKey: string;
  nextPrayerNameAr?: string;
  nextPrayerFormattedTime?: string;
  onPreviewPrePrayerNotification?: () => void;
  onPreviewDhikrNotification?: () => void;
  onToggleOngoingPrayerNotification?: () => Promise<void>;
  onPinOngoingPrayerNotification?: () => Promise<void>;
  onCheckForUpdates?: () => Promise<boolean> | void;
  checkingUpdates?: boolean;
  onOpenSearch?: () => void;
  onOpenInbox?: () => void;
  unreadInboxCount?: number;
  supervisorRecord?: AppSupervisorRecord | null;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  effectsSettings,
  onUpdateEffectsSettings,
  isDark,
  onToggleTheme,
  city,
  onAutoDetectLocation,
  prayerNotificationsEnabled,
  adhanChimeEnabled,
  adhanVoiceId,
  onTogglePrayerNotifications,
  onToggleAdhanChime,
  remindersEnabled,
  onToggleReminders,
  salawatEnabled,
  onToggleSalawat,
  salawatIntervalMinutes,
  onChangeSalawatInterval,
  salawatSoundEnabled,
  onToggleSalawatSound,
  wirdSettings,
  onUpdateWirdSettings,
  cachedAudioCount,
  user,
  authReady,
  onSignIn,
  onSignOut,
  onNavigate,
  initialSubTab,
  initialShowcaseFocus,
  liveFeatureStatus,
  onResetSection,
  onOpenFullResetSheet,
  companionSettings,
  onUpdateCompanionSettings,
  notificationPermission,
  backgroundPushReady,
  onEnableAllNotifications,
  onSendSampleNotification,
  onOpenFirstOpenSetup,
  todayDateKey,
  nextPrayerNameAr,
  nextPrayerFormattedTime,
  onPreviewPrePrayerNotification,
  onPreviewDhikrNotification,
  onToggleOngoingPrayerNotification,
  onPinOngoingPrayerNotification,
  onCheckForUpdates,
  checkingUpdates = false,
  onOpenSearch,
  onOpenInbox,
  unreadInboxCount = 0,
  supervisorRecord = null,
}) => {
  const isOwnerAdmin =
    Boolean(user?.emailVerified) && user?.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL;
  const isSupervisorActive = Boolean(
    !isOwnerAdmin && user?.emailVerified && supervisorRecord?.isActive
  );
  const [activeSubTab, setActiveSubTab] = useState<SettingsTab>(initialSubTab ?? 'experience');
  const [showcaseFocus, setShowcaseFocus] = useState<ShowcaseFocus>(
    initialShowcaseFocus ?? 'quotes'
  );
  const [fontType, setFontType] = useState<QuranFontType>(() => loadQuranFontType());
  const [resetCountsNonce, setResetCountsNonce] = useState(0);
  const [locating, setLocating] = useState(false);
  const [testMessage, setTestMessage] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [offlineSnapshot, setOfflineSnapshot] = useState<OfflineReadinessSnapshot | null>(null);
  const [preparingOffline, setPreparingOffline] = useState(false);
  const [preparingAllAudio, setPreparingAllAudio] = useState(false);
  const [audioPrepProgress, setAudioPrepProgress] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialSubTab) {
      if (initialSubTab === 'owner' && !isOwnerAdmin) {
        setActiveSubTab(isSupervisorActive ? 'supervisor' : 'experience');
      } else if (initialSubTab === 'supervisor' && !isSupervisorActive) {
        setActiveSubTab(isOwnerAdmin ? 'owner' : 'experience');
      } else {
        setActiveSubTab(initialSubTab);
      }
    }
  }, [initialSubTab, isOwnerAdmin, isSupervisorActive]);

  useEffect(() => {
    if (!isOwnerAdmin && activeSubTab === 'owner') {
      setActiveSubTab(isSupervisorActive ? 'supervisor' : 'experience');
    } else if (!isSupervisorActive && activeSubTab === 'supervisor') {
      setActiveSubTab(isOwnerAdmin ? 'owner' : 'experience');
    }
  }, [isOwnerAdmin, isSupervisorActive, activeSubTab]);

  useEffect(() => {
    if (initialShowcaseFocus) {
      setShowcaseFocus(initialShowcaseFocus);
    }
  }, [initialShowcaseFocus]);

  useEffect(() => {
    if (activeSubTab !== 'backup') return;
    let cancelled = false;
    inspectOfflineReadiness()
      .then((snap) => {
        if (!cancelled) setOfflineSnapshot(snap);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeSubTab, cachedAudioCount]);

  const localResetCounts = getLocalResetCounts();
  void resetCountsNonce;

  const handleSectionReset = async (scope: ResetScopeId, successMsg: string) => {
    await onResetSection(scope);
    setFontType(loadQuranFontType());
    setResetCountsNonce((n) => n + 1);
    setBackupNotice(successMsg);
  };

  const selectedAdhanVoice =
    ADHAN_VOICES.find((v) => v.id === adhanVoiceId) ?? ADHAN_VOICES[0];

  const handleChangeFont = (next: QuranFontType) => {
    setFontType(next);
    saveQuranFontType(next);
  };

  const applyComfortPreset = (preset: 'khushu' | 'easy_read' | 'vivid') => {
    if (preset === 'khushu') {
      if (!isDark) onToggleTheme();
      onUpdateEffectsSettings({
        warmEyeComfort: true,
        tapAnimationEnabled: true,
        pageTransitionEnabled: true,
        tapSoundEnabled: false,
        hapticEnabled: true,
      });
      setTestMessage('تم تفعيل «وضع الخشوع والسكينة» الليلي الهادئ.');
    } else if (preset === 'easy_read') {
      onUpdateEffectsSettings({
        warmEyeComfort: true,
        textComfortScale: 'large',
        tapAnimationEnabled: true,
        pageTransitionEnabled: true,
      });
      setTestMessage('تم تفعيل «وضع القراءة المريحة» بخط أكبر وإضاءة دافئة للعين.');
    } else {
      if (isDark) onToggleTheme();
      onUpdateEffectsSettings({
        warmEyeComfort: false,
        textComfortScale: 'normal',
        tapAnimationEnabled: true,
        tapSoundEnabled: true,
        hapticEnabled: true,
        pageTransitionEnabled: true,
      });
      setTestMessage('تم تفعيل «الوضع التفاعلي الكامل» بأصوات وتأثيرات واضحة.');
    }
  };

  const handleExportBackup = () => {
    try {
      const payload = {
        app: 'Alhamdulillah',
        exportedAt: new Date().toISOString(),
        data: {
          theme: isDark ? 'dark' : 'light',
          quranFontType: fontType,
          effectsSettings,
          wirdSettings,
          mushafTags: loadMushafTags(),
          city: localStorage.getItem('alhamdulillah_city'),
          bookmark: localStorage.getItem('alhamdulillah_quran_bookmark'),
          khatmaDays: localStorage.getItem('alhamdulillah_khatma_days'),
          khatmaPages: localStorage.getItem('alhamdulillah_khatma_pages'),
          tasbihTotal: localStorage.getItem('alhamdulillah_tasbih_total'),
          customAdhkar: localStorage.getItem('alhamdulillah_custom_adhkar'),
          qadaTracker: localStorage.getItem('alhamdulillah_qada_tracker_v1'),
        },
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `alhamdulillah-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBackupNotice('تم تصدير النسخة الاحتياطية لبياناتك بنجاح.');
    } catch {
      setBackupNotice('تعذر تصدير النسخة الاحتياطية حالياً.');
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as {
        app?: string;
        data?: {
          quranFontType?: QuranFontType;
          effectsSettings?: Partial<AppEffectsSettings>;
          wirdSettings?: Partial<WirdReminderSettings>;
          mushafTags?: ReturnType<typeof loadMushafTags>;
          city?: string | null;
          bookmark?: string | null;
          khatmaDays?: string | null;
          khatmaPages?: string | null;
          tasbihTotal?: string | null;
          customAdhkar?: string | null;
          qadaTracker?: string | null;
        };
      };
      if (parsed?.app !== 'Alhamdulillah' || !parsed.data) {
        setBackupNotice('الملف المختار لا يطابق صيغة النسخة الاحتياطية للتطبيق.');
        return;
      }

      const d = parsed.data;
      if (d.quranFontType === 'uthmani' || d.quranFontType === 'default') {
        handleChangeFont(d.quranFontType);
      }
      if (d.effectsSettings) {
        onUpdateEffectsSettings(d.effectsSettings);
      }
      if (d.wirdSettings) {
        onUpdateWirdSettings(d.wirdSettings);
      }
      if (Array.isArray(d.mushafTags)) {
        saveMushafTags(d.mushafTags);
      }
      if (d.city) localStorage.setItem('alhamdulillah_city', d.city);
      if (d.bookmark) localStorage.setItem('alhamdulillah_quran_bookmark', d.bookmark);
      if (d.khatmaDays) localStorage.setItem('alhamdulillah_khatma_days', d.khatmaDays);
      if (d.khatmaPages) localStorage.setItem('alhamdulillah_khatma_pages', d.khatmaPages);
      if (d.tasbihTotal) localStorage.setItem('alhamdulillah_tasbih_total', d.tasbihTotal);
      if (d.customAdhkar) localStorage.setItem('alhamdulillah_custom_adhkar', d.customAdhkar);
      if (d.qadaTracker) localStorage.setItem('alhamdulillah_qada_tracker_v1', d.qadaTracker);

      setBackupNotice('تمت استعادة النسخة الاحتياطية بنجاح. أعد تحديث الصفحة أو افتح الأقسام لتظهر التحديثات.');
    } catch {
      setBackupNotice('تعذر قراءة ملف النسخة الاحتياطية.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact Header */}
      <div className="border-b border-[#D4AF5A]/30 dark:border-[#D4AF5A]/25 pb-4">
        <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#123A2E] dark:text-[#FBF7EE]">
          إعدادات التطبيق
        </h1>
        <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#C5D8D0] mt-0.5">
          تنظيم المظهر والخلفيات، التنبيهات، الاقتباسات والتقييم، والتثبيت وإعادة الضبط
        </p>
      </div>

      {/* Organized Top Segmented Tabs */}
      <nav
        aria-label="أقسام الإعدادات"
        className={`grid gap-1.5 p-1 glass-surface bg-[#FAF6EE]/95 dark:bg-[#0B2D24]/85 border border-[#D4AF5A]/35 dark:border-[#D4AF5A]/25 rounded-2xl ${
          isOwnerAdmin || isSupervisorActive
            ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
            : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        {(
          [
            { id: 'experience', label: 'المظهر والخط', icon: Palette },
            { id: 'reminders', label: 'التنبيهات', icon: Bell },
            { id: 'backup', label: 'الحساب والضبط', icon: Cloud },
            { id: 'showcase', label: 'التقييم والاقتباسات', icon: Film },
            ...(isOwnerAdmin
              ? [{ id: 'owner' as const, label: 'لوحة المالك', icon: ShieldCheck }]
              : isSupervisorActive
              ? [{ id: 'supervisor' as const, label: 'بوابة المشرف والمراسلات', icon: Users }]
              : []),
          ] as { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`min-h-[44px] px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                tab.id === 'owner' || tab.id === 'supervisor' ? 'col-span-2 sm:col-span-1' : ''
              } ${
                active
                  ? 'bg-[#123A2E] text-[#FBF7EE] border border-[#D4AF5A]/45 dark:bg-[#D4AF5A] dark:text-[#08221B]'
                  : 'text-[#495E55] dark:text-[#C5D8D0] hover:text-[#123A2E] dark:hover:text-[#FBF7EE] hover:bg-[#EFE7D5]/60 dark:hover:bg-[#123A2E]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Sub-Tab 1: Appearance & Tactile Effects (Clean, No Promo Clutter) */}
      {activeSubTab === 'experience' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Tactile Effects & Transitions Card */}
          <section className="lg:col-span-7 glass-surface bg-white/75 dark:bg-[#04221B]/52 border border-[#D8E3DC] dark:border-[#D4AF5A]/22 rounded-2xl p-4 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
              <div>
                <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  تأثيرات اللمس والانتقال بين الأقسام
                </h2>
                <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                  تجاوب حركي وصوتي لطيف عند لمس الأزرار والانتقال بين الأقسام
                </p>
              </div>
              <Waves className="w-5 h-5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
            </div>

            <div className="space-y-3">
              {[
                {
                  key: 'tapAnimationEnabled' as const,
                  title: 'انضغاط ناعم وخفيف للأزرار',
                  desc: 'يُظهر استجابة سريعة وهادئة عند الضغط على أي زر دون دوائر مشتتة',
                  icon: Sparkles,
                  enabled: effectsSettings.tapAnimationEnabled,
                },
                {
                  key: 'pageTransitionEnabled' as const,
                  title: 'تأثير الانتقال السلس بين الأقسام',
                  desc: 'حركة ناعمة وسريعة عند فتح القرآن أو المواقيت أو الأذكار أو الراديو',
                  icon: Sliders,
                  enabled: effectsSettings.pageTransitionEnabled,
                },
                {
                  key: 'tapSoundEnabled' as const,
                  title: 'صوت النقرة اللطيف والتسبيح (بدون نت)',
                  desc: 'نغمة خفيفة مريحة للأذن عند الضغط على الأزرار وإتمام الذكر أو الورد',
                  icon: Volume2,
                  enabled: effectsSettings.tapSoundEnabled,
                },
                {
                  key: 'hapticEnabled' as const,
                  title: 'الاهتزاز اللمسي الخفيف',
                  desc: 'نبضة اهتزاز لطيفة على الهواتف الداعمة عند التسبيح والضغط',
                  icon: Vibrate,
                  enabled: effectsSettings.hapticEnabled,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.key}
                    className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.enabled}
                      onClick={() => onUpdateEffectsSettings({ [item.key]: !item.enabled })}
                      className={`min-h-[40px] px-4 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        item.enabled
                          ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                          : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                      }`}
                    >
                      {item.enabled ? 'مفعّل' : 'متوقف'}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Interactive Feedback Tester */}
            <div className="pt-4 border-t border-[#D8E3DC] dark:border-[#1A332A] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#B78428] dark:text-[#E3BF73]">
                  جرّب التأثيرات الآن بضغطة واحدة
                </span>
                {testMessage && (
                  <span className="text-xs font-medium text-[#0B5D47] dark:text-[#2AD693]">
                    {testMessage}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (effectsSettings.tapSoundEnabled) playSoftTapChime('tap');
                    if (effectsSettings.hapticEnabled) triggerGentleHaptic(12);
                    setTestMessage('تمت تجربة النقرة اللطيفة والتموج');
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] whitespace-nowrap text-center"
                >
                  تجربة نقرة اللمس
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (effectsSettings.tapSoundEnabled) playSoftTapChime('success');
                    if (effectsSettings.hapticEnabled) triggerGentleHaptic(20);
                    setTestMessage('تمت تجربة نغمة الإتمام المباركة');
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#B78428] hover:bg-[#996B1D] text-white text-xs font-semibold whitespace-nowrap text-center"
                >
                  تجربة نغمة الإتمام
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('quran')}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:text-[#06110D] text-white text-xs font-semibold whitespace-nowrap text-center"
                >
                  انتقال تجريبي للمصحف
                </button>
              </div>
            </div>
          </section>

          {/* Theme, Animated Backdrops & Quran Font Card */}
          <section className="lg:col-span-5 glass-surface bg-white/75 dark:bg-[#04221B]/52 border border-[#D8E3DC] dark:border-[#D4AF5A]/22 rounded-2xl p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
              <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                المظهر وخط المصحف
              </h2>
              <InlineResetButton
                label="إعادة ضبط المظهر"
                confirmLabel="إرجاع السمة والخط للافتراضي؟"
                onConfirmReset={() =>
                  handleSectionReset('appearance', 'تمت إعادة ضبط المظهر والتأثيرات والخط إلى الوضع الافتراضي.')
                }
              />
            </div>

            <div className="space-y-3">
              <span className="text-xs font-bold text-[#495E55] dark:text-[#93ACA1] block">
                أوضاع الراحة الجاهزة بلمسة واحدة
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => applyComfortPreset('khushu')}
                  className="min-h-[44px] px-2 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47] text-[11px] font-semibold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  وضع الخشوع
                </button>
                <button
                  type="button"
                  onClick={() => applyComfortPreset('easy_read')}
                  className="min-h-[44px] px-2 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47] text-[11px] font-semibold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  قراءة مريحة
                </button>
                <button
                  type="button"
                  onClick={() => applyComfortPreset('vivid')}
                  className="min-h-[44px] px-2 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47] text-[11px] font-semibold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  تفاعلي كامل
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-[#D8E3DC] dark:border-[#1A332A]">
              <span className="text-xs font-bold text-[#495E55] dark:text-[#93ACA1] block">
                سمة الألوان وراحة العين
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (isDark) onToggleTheme();
                  }}
                  className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    !isDark
                      ? 'border-[#0B5D47] bg-[#0B5D47]/10 text-[#0B5D47]'
                      : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span>نهاري دافئ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!isDark) onToggleTheme();
                  }}
                  className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                    isDark
                      ? 'border-[#2AD693] bg-[#2AD693]/15 text-[#2AD693]'
                      : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span>ليلي مريح</span>
                </button>
              </div>

              <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Eye className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                      فلتر راحة العين الدافئ
                    </p>
                    <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                      يخفف الضوء الأزرق أثناء القراءة الطويلة
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(effectsSettings.warmEyeComfort)}
                  onClick={() =>
                    onUpdateEffectsSettings({ warmEyeComfort: !effectsSettings.warmEyeComfort })
                  }
                  className={`min-h-[36px] px-3.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                    effectsSettings.warmEyeComfort
                      ? 'bg-[#B78428] border-[#B78428] text-white dark:bg-[#E3BF73] dark:border-[#E3BF73] dark:text-[#06110D]'
                      : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  {effectsSettings.warmEyeComfort ? 'مفعّل' : 'متوقف'}
                </button>
              </div>
            </div>

            {/* Animated Soft Backdrops & Glassmorphism */}
            <div className="space-y-3 pt-4 border-t border-[#D8E3DC] dark:border-[#1A332A]">
              <span className="text-xs font-bold text-[#495E55] dark:text-[#93ACA1] inline-flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                <span>الخلفيات المتحركة الناعمة</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BACKDROP_PRESETS.map((preset) => {
                  const active =
                    !effectsSettings.customWallpaper && effectsSettings.backdropPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateEffectsSettings({
                          backdropPreset: preset.id,
                          customWallpaper: null,
                        })
                      }
                      className={`min-h-[58px] p-2 rounded-xl border text-right flex items-center gap-3 transition-all ${
                        active
                          ? 'border-[#0B5D47] dark:border-[#2AD693] bg-[#0B5D47]/10 dark:bg-[#2AD693]/14 ring-1 ring-[#0B5D47]/30 dark:ring-[#2AD693]/35'
                          : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47]/45'
                      }`}
                    >
                      {preset.thumbnailUrl ? (
                        <img
                          src={preset.thumbnailUrl}
                          alt={preset.nameAr}
                          className="w-14 h-11 rounded-lg object-cover object-center border border-black/15 dark:border-white/20 shrink-0"
                        />
                      ) : (
                        <span
                          className="w-14 h-11 rounded-lg border border-black/15 dark:border-white/20 shrink-0"
                          style={{ background: isDark ? preset.swatchDark : preset.swatchLight }}
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <span className="block text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                          {preset.nameAr}
                        </span>
                        <span className="block text-[10px] text-[#495E55] dark:text-[#93ACA1] truncate">
                          {preset.subtitleAr}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Layers className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                      التأثير الزجاجي للبطاقات
                    </p>
                    <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                      شفافية ناعمة تُبرز الخلفية المتحركة بوضوح مريح
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(effectsSettings.glassCardsEnabled)}
                  onClick={() =>
                    onUpdateEffectsSettings({ glassCardsEnabled: !effectsSettings.glassCardsEnabled })
                  }
                  className={`min-h-[36px] px-3.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                    effectsSettings.glassCardsEnabled
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  {effectsSettings.glassCardsEnabled ? 'مفعّل' : 'متوقف'}
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-[#D8E3DC] dark:border-[#1A332A]">
              <span className="text-xs font-bold text-[#495E55] dark:text-[#93ACA1] inline-flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                <span>مقاس خط التطبيق العام (للسهولة والوضوح)</span>
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'normal', label: 'عادي' },
                    { id: 'comfortable', label: 'مريح' },
                    { id: 'large', label: 'كبير واضح' },
                  ] as { id: TextComfortScale; label: string }[]
                ).map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => onUpdateEffectsSettings({ textComfortScale: sz.id })}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                      effectsSettings.textComfortScale === sz.id
                        ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                        : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#1A332A] text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#D8E3DC] dark:border-[#1A332A]">
              <span className="text-xs font-bold text-[#495E55] dark:text-[#93ACA1] block">
                خط المصحف المعتمد
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleChangeFont('uthmani')}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    fontType === 'uthmani'
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#1A332A] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  الخط العثماني
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeFont('default')}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    fontType === 'default'
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#1A332A] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  الخط الافتراضي
                </button>
              </div>

              <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 space-y-1">
                <span className="text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73]">
                  معاينة الخط الحالي
                </span>
                <p
                  className={`${
                    fontType === 'uthmani' ? 'font-uthmani' : 'font-quran-default'
                  } text-2xl leading-[2.2] text-[#0E1D17] dark:text-[#EDF5F1]`}
                >
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿١﴾
                </p>
              </div>
            </div>
          </section>
          <div className="lg:col-span-12">
            <EndlessThemesWallpapersPanel
              effectsSettings={effectsSettings}
              isDark={isDark}
              onUpdateEffectsSettings={onUpdateEffectsSettings}
            />
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Unified Notifications Workspace (2-Column Desktop Split, Zero Long Stack) */}
      {activeSubTab === 'reminders' && (
        <div className="space-y-5">
          {/* 1. Compact Permission & Personalization Bar */}
          <section className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
                  <Heart className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    إعداد التنبيهات والأوقات
                  </h2>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                    حالة الإشعارات:{' '}
                    <strong className="text-[#0B5D47] dark:text-[#2AD693]">
                      {notificationPermission === 'granted'
                        ? backgroundPushReady
                          ? 'مفعّلة في الخلفية (حتى والشاشة مغلقة)'
                          : 'مفعّلة ومسموح بها'
                        : notificationPermission === 'denied'
                        ? 'محظورة من المتصفح'
                        : notificationPermission === 'unsupported'
                        ? 'التنبيهات الداخلية نشطة'
                        : 'تحتاج موافقتك'}
                    </strong>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                {notificationPermission !== 'unsupported' && notificationPermission !== 'denied' && (
                  <button
                    type="button"
                    onClick={onEnableAllNotifications}
                    className="min-h-[44px] px-3 sm:px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>تفعيل الكل</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onSendSampleNotification}
                  className={`min-h-[44px] px-3 sm:px-4 py-2 rounded-xl border border-[#B78428]/45 dark:border-[#E3BF73]/45 bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                    notificationPermission === 'unsupported' || notificationPermission === 'denied'
                      ? 'col-span-2 sm:col-span-1'
                      : ''
                  }`}
                >
                  <BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>تجربة إشعار</span>
                </button>

                {onOpenFirstOpenSetup && (
                  <button
                    type="button"
                    onClick={onOpenFirstOpenSetup}
                    className="col-span-2 sm:col-span-1 min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <LocateFixed className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                    <span>معالج الأذونات</span>
                  </button>
                )}

                {onOpenInbox && (
                  <button
                    type="button"
                    onClick={onOpenInbox}
                    className="col-span-2 sm:col-span-1 min-h-[44px] px-3 py-2 rounded-xl border border-[#D4AF5A]/50 bg-[#FAF6EE] dark:bg-[#06231C] text-xs font-bold text-[#123A2E] dark:text-[#E7C97E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>صندوق الإشعارات</span>
                    {unreadInboxCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold tabular-nums">
                        {unreadInboxCount}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>

            {notificationPermission === 'denied' && (
              <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 rounded-xl px-3.5 py-2.5 leading-relaxed">
                لتفعيل إشعارات الجهاز: اضغط على رمز القفل بجانب رابط الموقع في المتصفح واختر «السماح» للإشعارات ثم حدّث الصفحة.
              </p>
            )}

            {/* Personal Name Bar */}
            <div className="pt-3.5 border-t border-[#D8E3DC] dark:border-[#1A332A]">
              <label
                htmlFor="companion-preferred-name"
                className="block text-xs font-semibold text-[#495E55] dark:text-[#93ACA1] mb-1.5"
              >
                الاسم الشخصي في الإشعارات
              </label>
              <input
                id="companion-preferred-name"
                type="text"
                value={companionSettings.preferredName}
                onChange={(e) =>
                  onUpdateCompanionSettings({ preferredName: e.target.value.slice(0, 40) })
                }
                placeholder="اكتب اسمك هنا..."
                maxLength={40}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1] focus:outline-none focus:border-[#0B5D47] dark:focus:border-[#2AD693]"
              />
            </div>
          </section>

          {/* 2-Column Split: Daily Toggles List + Timing & Frequency Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6">
              <DhikrAndPrePrayerPanel
                compact
                companionSettings={companionSettings}
                onUpdateCompanionSettings={onUpdateCompanionSettings}
                salawatEnabled={salawatEnabled}
                onToggleSalawat={onToggleSalawat}
                salawatIntervalMinutes={salawatIntervalMinutes}
                onChangeSalawatInterval={onChangeSalawatInterval}
                salawatSoundEnabled={salawatSoundEnabled}
                onToggleSalawatSound={onToggleSalawatSound}
                nextPrayerNameAr={nextPrayerNameAr}
                nextPrayerFormattedTime={nextPrayerFormattedTime}
                onPreviewPrePrayer={onPreviewPrePrayerNotification}
                onPreviewDhikr={onPreviewDhikrNotification}
              />
            </div>

            {/* 2. Unified Single-Column Notification Rows */}
            <section className="lg:col-span-6 glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl overflow-hidden">
            {/* List Header with Location & Voice Link */}
            <div className="px-4 sm:px-6 py-4 border-b border-[#D8E3DC] dark:border-[#1A332A] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  قائمة التنبيهات اليومية
                </h3>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                  المدينة الحالية: {city.nameAr} · {city.countryAr}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={locating}
                  onClick={async () => {
                    setLocating(true);
                    await onAutoDetectLocation();
                    setLocating(false);
                  }}
                  className="min-h-[42px] px-2.5 sm:px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <LocateFixed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{locating ? 'جاري التحديد...' : 'تحديث الموقع'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('prayers')}
                  className="min-h-[42px] px-2.5 sm:px-3 py-1.5 rounded-xl border border-[#B78428]/40 dark:border-[#E3BF73]/40 bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>المدن والأذان</span>
                </button>
              </div>
            </div>

            {/* Uniform Hairline-Separated Rows */}
            <div className="divide-y divide-[#D8E3DC] dark:divide-[#1A332A]">
              {/* Row 1: Five Daily Prayers */}
              <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                    تنبيهات أوقات الصلاة الخمس
                  </p>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                    إشعار فوري منضبط عند دخول وقت كل صلاة
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prayerNotificationsEnabled}
                  onClick={onTogglePrayerNotifications}
                  className={`min-h-[44px] w-20 sm:w-24 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold text-center whitespace-nowrap shrink-0 transition-colors ${
                    prayerNotificationsEnabled
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  {prayerNotificationsEnabled ? 'مفعّل' : 'متوقف'}
                </button>
              </div>

              {/* Row 1.5: Persistent Ongoing Next-Prayer Notification */}
              <div className="px-4 sm:px-5 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                    إشعار الصلاة القادمة الدائم («التالي {nextPrayerNameAr || 'العصر'}»)
                  </p>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
                    يثبّت الصلاة القادمة والوقت المتبقي في لوحة الإشعارات باستمرار دون رنين كل دقيقة
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {onPinOngoingPrayerNotification && (
                    <button
                      type="button"
                      onClick={onPinOngoingPrayerNotification}
                      className="min-h-[44px] px-3 rounded-xl border border-[#B78428]/45 dark:border-[#E3BF73]/45 bg-[#B78428]/10 dark:bg-[#E3BF73]/12 text-xs font-bold text-[#996B1D] dark:text-[#E3BF73] hover:bg-[#B78428]/20 whitespace-nowrap transition-colors"
                    >
                      تثبيت الآن
                    </button>
                  )}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={companionSettings.ongoingPrayerNotificationEnabled}
                    onClick={() => {
                      if (onToggleOngoingPrayerNotification) {
                        onToggleOngoingPrayerNotification();
                      } else {
                        onUpdateCompanionSettings({
                          ongoingPrayerNotificationEnabled:
                            !companionSettings.ongoingPrayerNotificationEnabled,
                        });
                      }
                    }}
                    className={`min-h-[44px] w-20 sm:w-24 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold text-center whitespace-nowrap shrink-0 transition-colors ${
                      companionSettings.ongoingPrayerNotificationEnabled
                        ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                        : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {companionSettings.ongoingPrayerNotificationEnabled ? 'مفعّل' : 'متوقف'}
                  </button>
                </div>
              </div>

              {/* Row 2: Auto Adhan Chime */}
              <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                    تشغيل صوت الأذان تلقائياً
                  </p>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 truncate">
                    المؤذن المختار: {selectedAdhanVoice.nameAr}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={adhanChimeEnabled}
                  onClick={onToggleAdhanChime}
                  className={`min-h-[44px] w-20 sm:w-24 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold text-center whitespace-nowrap shrink-0 transition-colors ${
                    adhanChimeEnabled
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  {adhanChimeEnabled ? 'مفعّل' : 'متوقف'}
                </button>
              </div>

              {/* Row 3: Morning & Evening Adhkar */}
              <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                    أذكار الصباح والمساء
                  </p>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                    تنبيه تلقائي بعد الفجر وبعد العصر مع إشعار الجهاز
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={remindersEnabled && companionSettings.adhkarPushEnabled}
                  onClick={() => {
                    const next = !(remindersEnabled && companionSettings.adhkarPushEnabled);
                    if (remindersEnabled !== next) onToggleReminders();
                    onUpdateCompanionSettings({ adhkarPushEnabled: next });
                  }}
                  className={`min-h-[44px] w-20 sm:w-24 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold text-center whitespace-nowrap shrink-0 transition-colors ${
                    remindersEnabled && companionSettings.adhkarPushEnabled
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  {remindersEnabled && companionSettings.adhkarPushEnabled ? 'مفعّل' : 'متوقف'}
                </button>
              </div>

              {/* Row 4: Daily Quran Wird */}
              <div className="px-4 sm:px-6 py-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                      الورد القرآني اليومي
                    </p>
                    <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                      تذكير يومي بموعد قراءة وردك من المصحف
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={wirdSettings.enabled}
                    onClick={() => onUpdateWirdSettings({ enabled: !wirdSettings.enabled })}
                    className={`min-h-[44px] w-20 sm:w-24 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold text-center whitespace-nowrap shrink-0 transition-colors ${
                      wirdSettings.enabled
                        ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                        : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {wirdSettings.enabled ? 'مفعّل' : 'متوقف'}
                  </button>
                </div>

                {wirdSettings.enabled && (
                  <div className="flex items-center justify-between sm:justify-start gap-3">
                    <span className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                      ساعة تذكير الورد:
                    </span>
                    <input
                      type="time"
                      aria-label="ساعة تذكير الورد اليومي"
                      value={wirdSettings.reminderTime}
                      onChange={(e) => onUpdateWirdSettings({ reminderTime: e.target.value })}
                      className="min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] tabular-nums"
                    />
                  </div>
                )}
              </div>

              {/* Row 5: Periodic Salawat */}
              <div className="px-4 sm:px-6 py-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                      الصلاة على النبي ﷺ دورياً
                    </p>
                    <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                      تذكير هادئ بالصلاة على الحبيب طوال اليوم
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={salawatEnabled}
                    onClick={onToggleSalawat}
                    className={`min-h-[44px] w-20 sm:w-24 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold text-center whitespace-nowrap shrink-0 transition-colors ${
                      salawatEnabled
                        ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                        : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {salawatEnabled ? 'مفعّل' : 'متوقف'}
                  </button>
                </div>

                {salawatEnabled && (
                  <div className="grid grid-cols-2 sm:flex items-center gap-2">
                    <select
                      value={salawatIntervalMinutes}
                      onChange={(e) => onChangeSalawatInterval(Number(e.target.value))}
                      aria-label="الفاصل الزمني للتذكير بالصلاة على النبي"
                      className="min-h-[40px] px-2.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] w-full sm:w-auto"
                    >
                      {SALAWAT_INTERVAL_OPTIONS.map((opt) => (
                        <option key={opt.minutes} value={opt.minutes}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={onToggleSalawatSound}
                      className="min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] whitespace-nowrap text-center"
                    >
                      {salawatSoundEnabled ? 'تنبيه بصوت' : 'تنبيه صامت'}
                    </button>
                  </div>
                )}
              </div>

              {/* Row 6: Friday Kahf */}
              <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                    سنن الجمعة وسورة الكهف
                  </p>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                    تذكير أسبوعي كل يوم جمعة صباحاً
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={companionSettings.fridayKahfReminderEnabled}
                  onClick={() =>
                    onUpdateCompanionSettings({
                      fridayKahfReminderEnabled: !companionSettings.fridayKahfReminderEnabled,
                    })
                  }
                  className={`min-h-[44px] w-20 sm:w-24 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold text-center whitespace-nowrap shrink-0 transition-colors ${
                    companionSettings.fridayKahfReminderEnabled
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  {companionSettings.fridayKahfReminderEnabled ? 'مفعّل' : 'متوقف'}
                </button>
              </div>

              {/* Row 7: Sunnah Fasting */}
              <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                    صيام الأيام البيض والسنة
                  </p>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                    تنبيه عشية الإثنين والخميس والأيام البيض
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={companionSettings.whiteDaysAndFastingEnabled}
                  onClick={() =>
                    onUpdateCompanionSettings({
                      whiteDaysAndFastingEnabled: !companionSettings.whiteDaysAndFastingEnabled,
                    })
                  }
                  className={`min-h-[44px] w-20 sm:w-24 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold text-center whitespace-nowrap shrink-0 transition-colors ${
                    companionSettings.whiteDaysAndFastingEnabled
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  {companionSettings.whiteDaysAndFastingEnabled ? 'مفعّل' : 'متوقف'}
                </button>
              </div>

              {/* Row 8: Sleep Adhkar & Witr */}
              <div className="px-4 sm:px-6 py-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                      أذكار النوم وصلاة الوتر
                    </p>
                    <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                      ختام اليوم بسورة الملك والوتر قبل النوم
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={companionSettings.sleepAndWitrReminderEnabled}
                    onClick={() =>
                      onUpdateCompanionSettings({
                        sleepAndWitrReminderEnabled: !companionSettings.sleepAndWitrReminderEnabled,
                      })
                    }
                    className={`min-h-[44px] w-20 sm:w-24 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold text-center whitespace-nowrap shrink-0 transition-colors ${
                      companionSettings.sleepAndWitrReminderEnabled
                        ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                        : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {companionSettings.sleepAndWitrReminderEnabled ? 'مفعّل' : 'متوقف'}
                  </button>
                </div>

                {companionSettings.sleepAndWitrReminderEnabled && (
                  <div className="flex items-center justify-between sm:justify-start gap-3">
                    <span className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                      موعد أذكار النوم والوتر:
                    </span>
                    <input
                      type="time"
                      aria-label="موعد تذكير أذكار النوم والوتر"
                      value={companionSettings.witrReminderTime}
                      onChange={(e) =>
                        onUpdateCompanionSettings({ witrReminderTime: e.target.value })
                      }
                      className="min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] tabular-nums"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Quiet List Footer Reset Actions */}
            <div className="px-4 sm:px-6 py-3.5 border-t border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4]/70 dark:bg-[#06110D]/60 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                إدارة افتراضية للتنبيهات
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <InlineResetButton
                  label="إعادة ضبط المواقيت"
                  confirmLabel="تصفير المواقيت والموقع؟"
                  onConfirmReset={() =>
                    handleSectionReset('prayers', 'تمت إعادة ضبط مواقيت الصلاة والموقع والأذان.')
                  }
                />
                <InlineResetButton
                  label="إعادة ضبط الأذكار"
                  confirmLabel="إعادة ضبط الأذكار والسنن؟"
                  onConfirmReset={() =>
                    handleSectionReset('adhkar', 'تمت إعادة ضبط الأذكار والسنن وتنبيهات الصلاة على النبي ﷺ.')
                  }
                />
              </div>
            </div>
          </section>
          </div>
        </div>
      )}

      {/* Sub-Tab 3: WhatsApp Channel, Promo Video Studio, Quotes, Ratings & Features */}
      {activeSubTab === 'showcase' && (
        <div className="space-y-5">
          <WhatsAppChannelCard compact />

          {/* Clean 4-Tab Sub-Switcher */}
          <div
            role="tablist"
            aria-label="أقسام الفيديو والاقتباسات والتقييم والمميزات"
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={showcaseFocus === 'promo'}
              onClick={() => setShowcaseFocus('promo')}
              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                showcaseFocus === 'promo'
                  ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
              }`}
            >
              <Film className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>فيديو الإعلان</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={showcaseFocus === 'quotes'}
              onClick={() => setShowcaseFocus('quotes')}
              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                showcaseFocus === 'quotes'
                  ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
              }`}
            >
              <Quote className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>مكتبة الاقتباسات</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={showcaseFocus === 'ratings'}
              onClick={() => setShowcaseFocus('ratings')}
              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                showcaseFocus === 'ratings'
                  ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
              }`}
            >
              <MessageSquareHeart className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>التقييم والآراء</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={showcaseFocus === 'features'}
              onClick={() => setShowcaseFocus('features')}
              className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                showcaseFocus === 'features'
                  ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>مميزات التطبيق</span>
            </button>
          </div>

          {showcaseFocus === 'promo' && <PromoVideoStudio />}

          {showcaseFocus === 'quotes' && <IslamicQuotesHub />}

          {showcaseFocus === 'ratings' && (
            <AppRatingHub user={user} authReady={authReady} onSignIn={onSignIn} />
          )}

          {showcaseFocus === 'features' && (
            <ClearFeaturesMatrix
              status={liveFeatureStatus}
              onNavigate={onNavigate}
              onOpenResetCenter={() => setActiveSubTab('backup')}
            />
          )}
        </div>
      )}

      {/* Sub-Tab 4: Clean Account, Cloud Sync, Offline & Device Reset (Separated from Owner Studio) */}
      {activeSubTab === 'backup' && (
        <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6">
          <AppLinkShareCard />
          {/* 1. Google Account & Cloud Sync Overview Card */}
          <section className="glass-surface bg-white/75 dark:bg-[#04221B]/52 border border-[#0B5D47]/35 dark:border-[#D4AF5A]/30 rounded-2xl p-4 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'صورة الحساب'}
                    className="w-12 h-12 rounded-2xl object-cover border border-[#0B5D47]/30 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
                    <Cloud className="w-6 h-6" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 space-y-0.5">
                  <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                    {user ? user.displayName || 'حسابك السحابي المتصل' : 'الحساب السحابي والمزامنة'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1] truncate">
                    {user
                      ? `${user.email || 'متزامن مع Google'} · ${
                          user.emailVerified ? 'حساب موثّق ومزامن تلقائياً' : 'متصل'
                        }`
                      : 'سجّل الدخول بحساب Google لحفظ عباداتك واسترجاعها تلقائياً على أي جهاز.'}
                  </p>
                </div>
              </div>

              <div className="w-full sm:w-auto shrink-0">
                <CloudAuthButton
                  user={user}
                  authReady={authReady}
                  onSignIn={onSignIn}
                  onSignOut={onSignOut}
                  className="w-full sm:w-auto"
                />
              </div>
            </div>

            {/* Quiet Unboxed Sync Scope Summary */}
            <div className="pt-3 border-t border-[#D8E3DC] dark:border-[#1A332A] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#495E55] dark:text-[#93ACA1]">
              <span className="font-semibold text-[#0B5D47] dark:text-[#2AD693]">
                {user ? 'يتم حفظه سحابياً الآن:' : 'متاح للمزامنة عند الدخول:'}
              </span>
              <span>الصلوات والقضاء</span>
              <span aria-hidden="true">·</span>
              <span>الختمة والورد والعلامات</span>
              <span aria-hidden="true">·</span>
              <span>الأذكار والمسبحة</span>
              <span aria-hidden="true">·</span>
              <span>التقييمات والإعجابات</span>
            </div>
          </section>

          {/* Quick Owner Access Card inside Account & Sync when verified owner */}
          {isOwnerAdmin && (
            <section className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#B78428]/45 dark:border-[#E3BF73]/45 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#B78428]/15 dark:bg-[#E3BF73]/15 text-[#B78428] dark:text-[#E3BF73] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    صلاحيات المالك مفعّلة على هذا الحساب
                  </h3>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
                    يمكنك متابعة عدد المستخدمين الحقيقي، نشر رسائل وأذكار لجميع المستخدمين، وإطلاق التحديات الجماعية.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab('owner')}
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl bg-[#B78428] hover:bg-[#996B1D] dark:bg-[#E3BF73] dark:hover:bg-[#E5C98E] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>فتح لوحة المالك</span>
              </button>
            </section>
          )}

          {/* Quick Supervisor Access Card inside Account & Sync when verified active supervisor */}
          {isSupervisorActive && supervisorRecord && (
            <section className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#0B5D47]/45 dark:border-[#2AD693]/45 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#0B5D47]/15 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    صلاحيات المشرف مفعّلة: {supervisorRecord.roleTitle}
                  </h3>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
                    يمكنك الدخول لبوابة المشرف لإدارة الأقسام المرتبطة بك والتواصل الخاص أو الجماعي مع المالك.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab('supervisor')}
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>فتح بوابة المشرف</span>
              </button>
            </section>
          )}

          {/* 2. Balanced 2-Column Split: Offline Readiness + Local Backup */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 items-stretch">
            <section className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-4 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-3.5">
                  <h3 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    العمل بدون إنترنت
                  </h3>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693]">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>{offlineSnapshot?.serviceWorkerActive ? 'جاهز' : 'قيد التجهيز'}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                  <span>
                    ملفات مخزنة:{' '}
                    <strong className="text-[#0E1D17] dark:text-[#EDF5F1]">
                      {toArabicIndicDigits(offlineSnapshot?.cachedUrlsCount ?? 0)}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    صوتيات محفوظة:{' '}
                    <strong className="text-[#B78428] dark:text-[#E3BF73]">
                      {toArabicIndicDigits(offlineSnapshot?.cachedAudioCount ?? cachedAudioCount)}
                    </strong>
                  </span>
                </div>

                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                  المصحف والتفسير والأذكار والتقويم الهجري والمواقيت والقبلة والأذان تعمل كاملة بدون نت، ويمكنك حفظ كل أصوات الأذان والتذكير والسور بضغطة واحدة.
                </p>

                {audioPrepProgress && (
                  <p className="text-xs font-semibold text-[#123A2E] dark:text-[#E7C97E] tabular-nums">
                    جاري الحفظ بدون نت: {audioPrepProgress}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={preparingOffline}
                  onClick={async () => {
                    setPreparingOffline(true);
                    const snap = await prepareFullOfflineReady();
                    setOfflineSnapshot(snap);
                    setPreparingOffline(false);
                    setBackupNotice('تم تجهيز ملفات القرآن والنصوص والواجهة للعمل بدون إنترنت.');
                  }}
                  className="sm:flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#123A2E] hover:bg-[#0D2B22] border border-[#D4AF5A]/45 dark:bg-[#D4AF5A] text-[#FAF6EE] dark:text-[#08221B] text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw className={`w-4 h-4 ${preparingOffline ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>{preparingOffline ? 'جاري التجهيز...' : 'تحديث ملفات بدون نت'}</span>
                </button>

                <button
                  type="button"
                  disabled={preparingAllAudio}
                  onClick={async () => {
                    setPreparingAllAudio(true);
                    setAudioPrepProgress('بدء حفظ الأذان والتذكير...');
                    try {
                      const res = await prepareAllAudioOffline([], (stage, done, total) => {
                        setAudioPrepProgress(
                          `${stage}: ${toArabicIndicDigits(done)}/${toArabicIndicDigits(total)}`
                        );
                      });
                      const snap = await inspectOfflineReadiness();
                      setOfflineSnapshot(snap);
                      setBackupNotice(
                        `تم حفظ ${toArabicIndicDigits(res.adhanCached)} صوت أذان و${toArabicIndicDigits(res.salawatCached)} تلاوة و${toArabicIndicDigits(res.ttsCached)} تنبيه صوتي بدون نت.`
                      );
                    } finally {
                      setPreparingAllAudio(false);
                      setAudioPrepProgress(null);
                    }
                  }}
                  className="sm:flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-[#D4AF5A]/45 bg-[#FAF6EE] dark:bg-[#06231C] text-[#123A2E] dark:text-[#E7C97E] text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{preparingAllAudio ? 'جاري الحفظ...' : 'حفظ كل الأذان والأذكار بدون نت'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('radio')}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  <span>باقات الصوت</span>
                </button>

                {onCheckForUpdates && (
                  <button
                    type="button"
                    disabled={checkingUpdates}
                    onClick={() => {
                      void onCheckForUpdates();
                    }}
                    className="sm:w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#08221B] text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
                  >
                    <RefreshCw className={`w-4 h-4 ${checkingUpdates ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>{checkingUpdates ? 'جاري فحص التحديثات والصور...' : 'فحص وتحديث التطبيق والصور الآن'}</span>
                  </button>
                )}

                {onOpenSearch && (
                  <button
                    type="button"
                    onClick={onOpenSearch}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4AF5A]/45 bg-white dark:bg-[#06231C] text-xs font-bold text-[#123A2E] dark:text-[#E7C97E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>البحث الشامل بدون نت</span>
                  </button>
                )}
              </div>
            </section>

            <section className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-4 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <h3 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] border-b border-[#D8E3DC] dark:border-[#1A332A] pb-3.5">
                  نسخة احتياطية على جهازك
                </h3>
                <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                  صدّر جميع تفضيلاتك وعلامات المصحف وأذكارك الخاصة ومقدار الختمة في ملف واحد، أو استعدها على جهاز آخر بدون نت.
                </p>

                {backupNotice && (
                  <div className="rounded-xl border border-[#0B5D47]/30 bg-[#0B5D47]/10 dark:border-[#2AD693]/30 dark:bg-[#2AD693]/10 px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-[#0B5D47] dark:text-[#2AD693]">
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{backupNotice}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="sm:flex-1 min-h-[44px] px-3 sm:px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:text-[#06110D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>تصدير نسخة</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="sm:flex-1 min-h-[44px] px-3 sm:px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Upload className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
                  <span>استيراد نسخة</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportBackup}
                  className="hidden"
                  aria-label="اختر ملف النسخة الاحتياطية"
                />
              </div>
            </section>
          </div>

          {/* 3. Unified Device-Only Reset List (Clean Hairline Rows) */}
          <section className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-[#D8E3DC] dark:border-[#1A332A] flex flex-wrap items-center justify-between gap-3 sm:gap-4">
              <div>
                <h3 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  إعادة ضبط بيانات الجهاز
                </h3>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 tabular-nums">
                  يمسح السجلات المحلية فقط ({toArabicIndicDigits(localResetCounts.all)} سجل) وتبقى السحابة وتقييماتك بأمان
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenFullResetSheet}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>ضبط التطبيق كله</span>
              </button>
            </div>

            <div className="divide-y divide-[#D8E3DC] dark:divide-[#1A332A]">
              {RESET_SECTIONS_META.map((sec) => {
                const count = localResetCounts[sec.id];
                return (
                  <div
                    key={sec.id}
                    className="px-4 sm:px-6 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                          {sec.title}
                        </span>
                        <span className="text-[11px] text-[#B78428] dark:text-[#E3BF73] tabular-nums">
                          · {count > 0 ? `${toArabicIndicDigits(count)} عنصر` : 'افتراضي'}
                        </span>
                      </div>
                      <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                        {sec.description}
                      </p>
                    </div>

                    <div className="shrink-0">
                      <InlineResetButton
                        label="إعادة ضبط"
                        confirmLabel={`تصفير ${sec.title}؟`}
                        onConfirmReset={() =>
                          handleSectionReset(sec.id, `تمت إعادة ضبط قسم «${sec.title}» محلياً بنجاح.`)
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Sub-Tab 5: Dedicated Owner Analytics & Creative Studio (Owner Only) */}
      {activeSubTab === 'owner' && isOwnerAdmin && (
        <div className="space-y-6">
          <AdminUsagePanel
            user={user}
            todayDateKey={todayDateKey}
            cityNameAr={city.nameAr}
            notificationsGranted={notificationPermission === 'granted'}
            onSignIn={onSignIn}
          />
          <OwnerCreatorStudio user={user} />
        </div>
      )}

      {/* Sub-Tab 6: Linked Supervisor Portal & Private/Group Messaging (Active Supervisors Only) */}
      {activeSubTab === 'supervisor' && isSupervisorActive && (
        <OwnerCreatorStudio user={user} supervisorRecord={supervisorRecord} />
      )}

      {/* Developer Credit & Direct WhatsApp/TikTok/Gmail Support Card */}
      <DeveloperCreditSection />
    </div>
  );
};
