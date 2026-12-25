import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Globe,
  LocateFixed,
  MapPin,
  Play,
  Search,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AsrSchool,
  CALCULATION_METHODS,
  CalculationMethodId,
  CityLocation,
  PrayerItem,
  PrayerKey,
  PrayerOffsets,
  PrayerTimesResult,
  formatPrayerHour,
} from '../utils/prayerTimes';
import type { PushServerStatus } from '../utils/prayerNotifications';
import {
  ADHAN_VOICES,
  AdhanCategory,
  AdhanVoiceId,
  cacheAllAdhanVoicesOffline,
  getCachedAdhanVoiceIds,
} from '../utils/adhanAudio';
import { QadaTrackerState, getTotalRemainingQada } from '../utils/qadaTracker';
import { InlineResetButton } from './InlineResetButton';
import { QadaTrackerPanel } from './QadaTrackerPanel';
import { GlobalLocationPicker } from './GlobalLocationPicker';
import { LivePrayerCountdown } from './LivePrayerCountdown';
import { DhikrAndPrePrayerPanel } from './DhikrAndPrePrayerPanel';
import type { PersonalCompanionSettings } from '../utils/personalCompanion';
import { toArabicIndicDigits } from '../data/quranData';

interface PrayerViewProps {
  city: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  onAutoDetectLocation: () => Promise<boolean>;
  methodId: CalculationMethodId;
  onSelectMethod: (method: CalculationMethodId) => void;
  asrSchool: AsrSchool;
  onSelectAsrSchool: (school: AsrSchool) => void;
  prayerResult: PrayerTimesResult;
  prayerItems: PrayerItem[];
  nextPrayer: { next: PrayerItem; currentKey: PrayerKey; remainingSeconds: number };
  dates: { hijri: string; gregorian: string; weekday: string; dateKey: string };
  completedPrayers: Record<string, boolean>;
  onTogglePrayerComplete: (key: PrayerKey) => void;
  prayerNotificationsEnabled: boolean;
  adhanChimeEnabled: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  hasFcmToken: boolean;
  pushServerStatus: PushServerStatus | null;
  onTogglePrayerNotifications: () => Promise<void>;
  onToggleAdhanChime: () => void;
  onTestPrayerNotification: () => Promise<{ ok: boolean; mode: string; reason?: string }>;
  adhanVoiceId: AdhanVoiceId;
  onSelectAdhanVoice: (voiceId: AdhanVoiceId) => void;
  adhanPlaying: boolean;
  playingAdhanVoiceId: AdhanVoiceId | null;
  onPreviewAdhanVoice: () => void;
  onPreviewAdhanVoiceById: (voiceId: AdhanVoiceId) => void;
  onStopAdhanVoice: () => void;
  onResetPrayerSection?: () => void | Promise<void>;
  qadaState: QadaTrackerState;
  onChangeQadaState: (next: QadaTrackerState) => void;
  companionSettings?: PersonalCompanionSettings;
  onUpdateCompanionSettings?: (patch: Partial<PersonalCompanionSettings>) => void;
  salawatEnabled?: boolean;
  onToggleSalawat?: () => void;
  salawatIntervalMinutes?: number;
  onChangeSalawatInterval?: (minutes: number) => void;
  salawatSoundEnabled?: boolean;
  onToggleSalawatSound?: () => void;
  onPreviewPrePrayerNotification?: () => void;
  onPreviewDhikrNotification?: () => void;
  prayerOffsets?: PrayerOffsets;
  onChangePrayerOffsets?: (next: PrayerOffsets) => void;
}

type PrayerSubTab = 'timetable' | 'settings' | 'adhan' | 'qada';

export const PrayerView: React.FC<PrayerViewProps> = ({
  city,
  onSelectCity,
  onAutoDetectLocation,
  methodId,
  onSelectMethod,
  asrSchool,
  onSelectAsrSchool,
  prayerResult,
  prayerItems,
  nextPrayer,
  dates,
  completedPrayers,
  onTogglePrayerComplete,
  prayerNotificationsEnabled,
  adhanChimeEnabled,
  notificationPermission,
  hasFcmToken,
  pushServerStatus,
  onTogglePrayerNotifications,
  onToggleAdhanChime,
  onTestPrayerNotification,
  adhanVoiceId,
  onSelectAdhanVoice,
  adhanPlaying,
  playingAdhanVoiceId,
  onPreviewAdhanVoice,
  onPreviewAdhanVoiceById,
  onStopAdhanVoice,
  onResetPrayerSection,
  qadaState,
  onChangeQadaState,
  companionSettings,
  onUpdateCompanionSettings,
  salawatEnabled,
  onToggleSalawat,
  salawatIntervalMinutes,
  onChangeSalawatInterval,
  salawatSoundEnabled,
  onToggleSalawatSound,
  onPreviewPrePrayerNotification,
  onPreviewDhikrNotification,
  prayerOffsets = {},
  onChangePrayerOffsets,
}) => {
  const [subTab, setSubTab] = useState<PrayerSubTab>('timetable');
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const [settingsLocationOpen, setSettingsLocationOpen] = useState(false);
  const totalQadaRemaining = getTotalRemainingQada(qadaState);
  const [locLoading, setLocLoading] = useState(false);
  const [locStatus, setLocStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [notifBusy, setNotifBusy] = useState(false);
  const [testStatus, setTestStatus] = useState<string | null>(null);
  const [adhanCategory, setAdhanCategory] = useState<'all' | AdhanCategory>('all');
  const [adhanSearch, setAdhanSearch] = useState('');
  const [showAllAdhanVoices, setShowAllAdhanVoices] = useState(true);
  const [cachedAdhanIds, setCachedAdhanIds] = useState<AdhanVoiceId[]>(['chime']);
  const [downloadingAllAdhan, setDownloadingAllAdhan] = useState(false);
  const [adhanBatchProgress, setAdhanBatchProgress] = useState<{ done: number; total: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCachedAdhanVoiceIds()
      .then((ids) => {
        if (!cancelled) setCachedAdhanIds(ids);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [subTab, adhanVoiceId]);

  const handleDownloadAllAdhanOffline = async () => {
    if (downloadingAllAdhan) return;
    setDownloadingAllAdhan(true);
    setAdhanBatchProgress({ done: 0, total: ADHAN_VOICES.length - 1 });
    try {
      await cacheAllAdhanVoicesOffline((done, total) => {
        setAdhanBatchProgress({ done, total });
      });
      const updated = await getCachedAdhanVoiceIds();
      setCachedAdhanIds(updated);
    } finally {
      setDownloadingAllAdhan(false);
      setAdhanBatchProgress(null);
    }
  };

  const selectedAdhanVoice = useMemo(
    () => ADHAN_VOICES.find((v) => v.id === adhanVoiceId) ?? ADHAN_VOICES[0],
    [adhanVoiceId]
  );

  const filteredAdhanVoices = useMemo(() => {
    const q = adhanSearch.trim();
    return ADHAN_VOICES.filter((v) => {
      if (adhanCategory !== 'all' && v.category !== adhanCategory) return false;
      if (!q) return true;
      return v.nameAr.includes(q) || v.subtitleAr.includes(q);
    });
  }, [adhanCategory, adhanSearch]);

  const isFilteringAdhan = adhanCategory !== 'all' || adhanSearch.trim().length > 0;
  const displayedAdhanVoices = useMemo(() => {
    if (showAllAdhanVoices || isFilteringAdhan) {
      return filteredAdhanVoices;
    }
    return filteredAdhanVoices.slice(0, 12);
  }, [filteredAdhanVoices, showAllAdhanVoices, isFilteringAdhan]);

  const completedObligatoryCount = prayerItems.filter(
    (p) => p.isObligatory && completedPrayers[p.key]
  ).length;

  const handleUseCurrentLocation = async () => {
    setLocLoading(true);
    setLocStatus(null);
    const ok = await onAutoDetectLocation();
    if (ok) {
      setLocStatus({ ok: true, text: 'تم تحديد موقعك وتحديث المواقيت بنجاح.' });
    } else {
      setLocStatus({
        ok: false,
        text: 'تعذر الوصول للموقع التلقائي — يمكنك اختيار أي دولة أو محافظة يدوياً من زر «تغيير الدولة والمحافظة».',
      });
      setLocationPickerOpen(true);
    }
    setLocLoading(false);
  };

  const handlePickCityWithMethod = (picked: CityLocation) => {
    onSelectCity(picked);
    onSelectMethod(picked.defaultMethod);
    setLocStatus({
      ok: true,
      text: `تم ضبط المواقيت على ${picked.nameAr} (${picked.countryAr})`,
    });
  };

  const handleToggleNotif = async () => {
    setNotifBusy(true);
    setTestStatus(null);
    await onTogglePrayerNotifications();
    setNotifBusy(false);
  };

  const handleTestNotif = async () => {
    setNotifBusy(true);
    setTestStatus(null);
    const res = await onTestPrayerNotification();
    if (res.ok) {
      setTestStatus(
        res.mode === 'web-push'
          ? 'تم إرسال تنبيه خلفي عبر Web Push (يعمل حتى مع إغلاق التطبيق وقفل الهاتف).'
          : res.mode === 'fcm-server'
          ? 'تم إرسال تنبيه تجريبي عبر خادم Firebase Cloud Messaging.'
          : 'تم إرسال تنبيه تجريبي عبر المتصفح بنجاح.'
      );
    } else if (res.reason === 'denied') {
      setTestStatus('يرجى السماح بصلاحية الإشعارات من إعدادات المتصفح أولاً.');
    } else if (res.reason === 'unsupported') {
      setTestStatus('هذا المتصفح لا يدعم إشعارات النظام.');
    } else {
      setTestStatus('تعذر إرسال التنبيه التجريبي.');
    }
    setNotifBusy(false);
  };

  const backgroundPushReady = Boolean(
    (pushServerStatus?.webPushConfigured && pushServerStatus?.hasWebPushSubscription) ||
      (pushServerStatus?.fcmConfigured && hasFcmToken)
  );

  return (
    <div className="space-y-6">
      {/* Unified Top Focal Card: Live Prayer Countdown + Prominent Global Location Bar + Clean Sub-Tabs */}
      <div className="rounded-2xl border border-[#D4AF5A]/35 dark:border-[#D4AF5A]/30 bg-[#FAF6EE] dark:bg-[#0B2D24] overflow-hidden shadow-sm">
        {/* Emerald Next-Prayer Focal Band */}
        <div className="px-5 py-6 sm:px-7 bg-gradient-to-br from-[#143D31] via-[#0F3128] to-[#0A241D] text-[#FAF6EE] flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-[#D4AF5A]/35">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs sm:text-sm text-[#E7C97E]">
              {dates.weekday} · {dates.hijri} · {dates.gregorian}
            </p>
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-balance">
                الصلاة القادمة: {nextPrayer.next.nameAr}
              </h1>
              <span className="text-xl sm:text-2xl font-bold text-[#E7C97E] tabular-nums whitespace-nowrap">
                {nextPrayer.next.formattedTime}
              </span>
            </div>
          </div>

          <div className="bg-[#D4AF5A]/18 border border-[#D4AF5A]/45 rounded-xl px-5 py-3.5 text-right md:text-left shrink-0 self-start md:self-auto">
            <span className="text-xs text-[#E7C97E] block">المتبقي على الأذان</span>
            <LivePrayerCountdown
              prayerItems={prayerItems}
              timeZone={city.timeZone}
              className="text-3xl sm:text-4xl font-bold tabular-nums tracking-tight block mt-0.5 text-[#FAF6EE]"
            />
          </div>
        </div>

        {/* Always-Visible Location Control Strip */}
        <div className="px-5 py-4 sm:px-7 border-b border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 flex items-center justify-center text-[#0B5D47] dark:text-[#2AD693] shrink-0">
              <MapPin className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">الموقع المعتمد للمواقيت والقبلة</p>
              <p className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                {city.nameAr} — {city.countryAr}
              </p>
              <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                {CALCULATION_METHODS[methodId].nameAr} · مذهب {asrSchool === 'Hanafi' ? 'الحنفي' : 'الجمهور'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setLocationPickerOpen((prev) => !prev)}
              aria-expanded={locationPickerOpen}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>تغيير الدولة والمحافظة</span>
              {locationPickerOpen ? (
                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locLoading}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47] dark:hover:border-[#2AD693] text-xs sm:text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-2 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <LocateFixed className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
              <span>{locLoading ? 'جاري التحديد...' : 'تحديد موقعي التلقائي'}</span>
            </button>
          </div>
        </div>

        {/* Location Status Feedback */}
        {locStatus && (
          <div
            className={`px-5 sm:px-7 py-2.5 text-xs border-b border-[#D8E3DC] dark:border-[#1A332A] ${
              locStatus.ok
                ? 'bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 text-[#0B5D47] dark:text-[#2AD693]'
                : 'bg-red-500/8 text-red-700 dark:text-red-400'
            }`}
          >
            {locStatus.text}
          </div>
        )}

        {/* Expandable Global Country + Governorate Picker */}
        {locationPickerOpen && (
          <div className="p-5 sm:p-7 border-b border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4]/70 dark:bg-[#06110D]/70">
            <GlobalLocationPicker
              currentCity={city}
              onSelectCity={handlePickCityWithMethod}
              onAutoDetectLocation={onAutoDetectLocation}
              onClose={() => setLocationPickerOpen(false)}
            />
          </div>
        )}

        {/* Clean Segmented Navigation Tabs */}
        <div className="p-2 glass-surface-soft bg-[#F2F6F4] dark:bg-[#06110D] grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('timetable')}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              subTab === 'timetable'
                ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm border border-[#D8E3DC] dark:border-[#1A332A]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مواقيت اليوم</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('settings')}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              subTab === 'settings'
                ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm border border-[#D8E3DC] dark:border-[#1A332A]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الحساب والتنبيهات</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('adhan')}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              subTab === 'adhan'
                ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm border border-[#D8E3DC] dark:border-[#1A332A]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              أصوات الأذان ({toArabicIndicDigits(ADHAN_VOICES.length)})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('qada')}
            className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              subTab === 'qada'
                ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm border border-[#D8E3DC] dark:border-[#1A332A]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <CalendarCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              قضاء الصلوات{totalQadaRemaining > 0 ? ` (${toArabicIndicDigits(totalQadaRemaining)})` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Sub-Tab 1: Daily Prayer Timetable */}
      {subTab === 'timetable' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-[#D8E3DC] dark:border-[#1A332A] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  مواقيت الصلاة في {city.nameAr}
                </h2>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums mt-0.5">
                  أتممت {toArabicIndicDigits(completedObligatoryCount)} من ٥ صلوات مفروضة اليوم
                </p>
              </div>
              {onResetPrayerSection && (
                <InlineResetButton
                  label="إعادة ضبط اليوم"
                  confirmLabel="تصفير صلوات اليوم والموقع؟"
                  onConfirmReset={onResetPrayerSection}
                />
              )}
            </div>

            <div className="divide-y divide-[#D8E3DC] dark:divide-[#1A332A]">
              {prayerItems.map((item) => {
                const isNext = nextPrayer.next.key === item.key;
                const isDone = item.isObligatory && Boolean(completedPrayers[item.key]);
                return (
                  <div
                    key={item.key}
                    className={`px-5 sm:px-6 py-4 flex items-center justify-between gap-4 transition-colors ${
                      isNext ? 'bg-[#0B5D47]/8 dark:bg-[#2AD693]/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {item.isObligatory ? (
                        <button
                          type="button"
                          onClick={() => onTogglePrayerComplete(item.key)}
                          aria-label={`تسجيل صلاة ${item.nameAr}`}
                          aria-pressed={isDone}
                          className={`w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                            isDone
                              ? 'bg-[#0B5D47] text-white dark:bg-[#2AD693] dark:text-[#06110D]'
                              : 'border border-[#C4D4CA] dark:border-[#254439] hover:bg-[#F2F6F4] dark:hover:bg-[#132B23] text-transparent'
                          }`}
                        >
                          <Check className="w-5 h-5" aria-hidden="true" />
                        </button>
                      ) : (
                        <div className="w-11 h-11 flex items-center justify-center text-sm text-[#62776E] dark:text-[#758E83] shrink-0">
                          —
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="text-lg sm:text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                          {item.nameAr}
                        </p>
                        <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                          {isNext
                            ? 'الصلاة القادمة'
                            : isDone
                            ? 'تم أداؤها بحمد الله'
                            : item.isObligatory
                            ? 'صلاة مفروضة'
                            : 'وقت الشروق'}
                        </p>
                      </div>
                    </div>

                    <p
                      className={`text-xl sm:text-2xl font-bold tabular-nums whitespace-nowrap shrink-0 ${
                        isNext
                          ? 'text-[#0B5D47] dark:text-[#2AD693]'
                          : 'text-[#0E1D17] dark:text-[#EDF5F1]'
                      }`}
                    >
                      {item.formattedTime}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Side Summary Column */}
          <div className="lg:col-span-4 space-y-5">
            {/* Qiyam Night Times */}
            <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 space-y-3.5">
              <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                أوقات قيام الليل
              </h3>
              <div className="divide-y divide-[#D8E3DC] dark:divide-[#1A332A]">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs text-[#495E55] dark:text-[#93ACA1]">منتصف الليل الشرعي</span>
                  <span className="text-base font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                    {formatPrayerHour(prayerResult.midnight)}
                  </span>
                </div>
                <div className="pt-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs text-[#495E55] dark:text-[#93ACA1]">بداية الثلث الأخير</span>
                  <span className="text-base font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                    {formatPrayerHour(prayerResult.lastThird)}
                  </span>
                </div>
              </div>
            </div>

            {/* Active Adhan & Quick Notification Toggle */}
            <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    المؤذن وتنبيهات الأذان
                  </h3>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 truncate">
                    {selectedAdhanVoice.nameAr}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={adhanPlaying ? onStopAdhanVoice : onPreviewAdhanVoice}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    adhanPlaying
                      ? 'bg-red-700 text-white'
                      : 'bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693]'
                  }`}
                >
                  {adhanPlaying ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>إيقاف</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>سماع الأذان</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggleNotif}
                disabled={notifBusy || notificationPermission === 'unsupported'}
                className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  prayerNotificationsEnabled && notificationPermission === 'granted'
                    ? 'bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] border border-[#0B5D47]/30 dark:border-[#2AD693]/30'
                    : 'bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D]'
                }`}
              >
                {prayerNotificationsEnabled && notificationPermission === 'granted' ? (
                  <>
                    <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>إشعارات الصلاة مفعّلة</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>تفعيل تنبيهات الأذان الآن</span>
                  </>
                )}
              </button>

              <div className="space-y-1.5">
                <label
                  htmlFor="timetable-adhan-voice-select"
                  className="block text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1]"
                >
                  تبديل سريع للمؤذن ({toArabicIndicDigits(ADHAN_VOICES.length)} صوتاً):
                </label>
                <select
                  id="timetable-adhan-voice-select"
                  value={adhanVoiceId}
                  onChange={(e) => onSelectAdhanVoice(e.target.value as AdhanVoiceId)}
                  className="w-full min-h-[42px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  {ADHAN_VOICES.map((voice) => (
                    <option key={voice.id} value={voice.id}>
                      {voice.nameAr} — {voice.subtitleAr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSubTab('adhan')}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47] transition-colors whitespace-nowrap"
                >
                  كل الأصوات ({toArabicIndicDigits(ADHAN_VOICES.length)})
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('settings')}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] hover:border-[#B78428] transition-colors whitespace-nowrap"
                >
                  ضبط الهيئة والمواقيت
                </button>
              </div>
            </div>

            {/* Qada Tracker Summary */}
            <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  متتبع قضاء الفوائت
                </h3>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums mt-0.5">
                  {totalQadaRemaining > 0
                    ? `متبقي ${toArabicIndicDigits(totalQadaRemaining)} صلاة`
                    : `قضيت ${toArabicIndicDigits(qadaState.completedTotal)} صلاة`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('qada')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] whitespace-nowrap"
              >
                فتح المتتبع
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: Location (Collapsible) + Calculation Method + Prayer Notifications + Timing Panel */}
      {subTab === 'settings' && (
        <div className="space-y-5">
          {/* Collapsible Location Selector Summary */}
          <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">الموقع المعتمد للحساب</p>
                <p className="font-amiri text-lg font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                  {city.nameAr} — {city.countryAr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSettingsLocationOpen((v) => !v)}
                aria-expanded={settingsLocationOpen}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{settingsLocationOpen ? 'إخفاء قائمة الدول' : 'اختيار دولة أو محافظة أخرى'}</span>
                {settingsLocationOpen ? (
                  <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>
            {settingsLocationOpen && (
              <div className="p-5 sm:p-6 border-t border-[#D8E3DC] dark:border-[#1A332A]">
                <GlobalLocationPicker
                  currentCity={city}
                  onSelectCity={handlePickCityWithMethod}
                  onAutoDetectLocation={onAutoDetectLocation}
                  onClose={() => setSettingsLocationOpen(false)}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 space-y-5">
            {/* Calculation Method & Asr School */}
            <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-3.5">
                <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  طريقة الحساب الفلكي ومذهب العصر
                </h2>
                {onResetPrayerSection && (
                  <InlineResetButton
                    label="إعادة ضبط القسم"
                    confirmLabel="إرجاع الموقع والصلوات للافتراضي؟"
                    onConfirmReset={onResetPrayerSection}
                  />
                )}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="method-select"
                  className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]"
                >
                  الهيئة الفلكية للحساب
                </label>
                <select
                  id="method-select"
                  value={methodId}
                  onChange={(e) => onSelectMethod(e.target.value as CalculationMethodId)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5D47]"
                >
                  {Object.values(CALCULATION_METHODS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nameAr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  مذهب وقت صلاة العصر
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] rounded-xl">
                  <button
                    type="button"
                    onClick={() => onSelectAsrSchool('Standard')}
                    className={`min-h-[44px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      asrSchool === 'Standard'
                        ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm'
                        : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                    }`}
                  >
                    مذهب الجمهور
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectAsrSchool('Hanafi')}
                    className={`min-h-[44px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      asrSchool === 'Hanafi'
                        ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm'
                        : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                    }`}
                  >
                    المذهب الحنفي
                  </button>
                </div>
              </div>

              {onChangePrayerOffsets && (
                <div className="space-y-2.5 pt-3 border-t border-[#D8E3DC] dark:border-[#1A332A]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="block text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                        معايرة دقائق الأذان (± دقيقة حسب تقويم بلدك)
                      </span>
                      <span className="block text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                        تُطبَّق تلقائياً على المواقيت وإشعارات الهاتف المقفول
                      </span>
                    </div>
                    {Object.values(prayerOffsets).some((v) => Number(v) !== 0) && (
                      <button
                        type="button"
                        onClick={() => onChangePrayerOffsets({})}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73] whitespace-nowrap"
                      >
                        تصفير الكل
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {prayerItems.map((item) => {
                      const val = Number(prayerOffsets[item.key] ?? 0);
                      const updateOffset = (delta: number) => {
                        const nextVal = Math.max(-60, Math.min(60, val + delta));
                        const nextOffsets: PrayerOffsets = { ...prayerOffsets };
                        if (nextVal === 0) {
                          delete nextOffsets[item.key];
                        } else {
                          nextOffsets[item.key] = nextVal;
                        }
                        onChangePrayerOffsets(nextOffsets);
                      };
                      return (
                        <div
                          key={item.key}
                          className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] block">
                              {item.nameAr}
                            </span>
                            <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                              {item.formattedTime}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateOffset(-1)}
                              aria-label={`إنقاص دقيقة لـ ${item.nameAr}`}
                              className="w-8 h-8 min-h-[34px] rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
                            >
                              -
                            </button>
                            <span
                              dir="ltr"
                              className={`min-w-[42px] text-center text-xs font-bold tabular-nums ${
                                val === 0
                                  ? 'text-[#495E55] dark:text-[#93ACA1]'
                                  : 'text-[#0B5D47] dark:text-[#2AD693]'
                              }`}
                            >
                              {val > 0 ? `+${val}` : val} د
                            </span>
                            <button
                              type="button"
                              onClick={() => updateOffset(1)}
                              aria-label={`زيادة دقيقة لـ ${item.nameAr}`}
                              className="w-8 h-8 min-h-[34px] rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Prayer Notifications */}
            <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-3.5">
                <div>
                  <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    تنبيهات مواقيت الصلاة والأذان
                  </h2>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                    تنبيه تلقائي عند دخول وقت كل صلاة والشروق
                  </p>
                </div>
                {prayerNotificationsEnabled && notificationPermission === 'granted' ? (
                  <Bell className="w-5 h-5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                ) : (
                  <BellOff className="w-5 h-5 text-[#62776E] dark:text-[#758E83] shrink-0" aria-hidden="true" />
                )}
              </div>

              <div className="text-xs text-[#495E55] dark:text-[#93ACA1] flex items-center justify-between gap-2 bg-[#F2F6F4] dark:bg-[#06110D] px-4 py-3 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A]">
                <span>حالة الإشعارات الحالية</span>
                <span className="font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                  {notificationPermission === 'unsupported'
                    ? 'غير مدعومة في هذا المتصفح'
                    : notificationPermission === 'denied'
                    ? 'محظورة من إعدادات المتصفح'
                    : prayerNotificationsEnabled
                    ? backgroundPushReady
                      ? 'مفعّلة (إشعارات الخلفية للشاشة المغلقة)'
                      : 'مفعّلة (إشعارات المتصفح)'
                    : 'غير مفعّلة'}
                </span>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleToggleNotif}
                  disabled={notifBusy || notificationPermission === 'unsupported'}
                  aria-pressed={prayerNotificationsEnabled && notificationPermission === 'granted'}
                  className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap disabled:opacity-60 ${
                    prayerNotificationsEnabled && notificationPermission === 'granted'
                      ? 'border border-[#0B5D47]/40 bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693]/40 dark:bg-[#2AD693]/10 dark:text-[#2AD693]'
                      : 'bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D]'
                  }`}
                >
                  <Bell className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {prayerNotificationsEnabled && notificationPermission === 'granted'
                      ? 'إيقاف تنبيهات الصلاة'
                      : 'تفعيل تنبيهات الصلوات والشروق'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onToggleAdhanChime}
                  aria-pressed={adhanChimeEnabled}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:bg-[#E6EFEA] dark:hover:bg-[#132B23] text-xs sm:text-sm font-medium text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    {adhanChimeEnabled ? (
                      <Volume2 className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                    ) : (
                      <VolumeX className="w-4 h-4 text-[#62776E]" aria-hidden="true" />
                    )}
                    <span>تشغيل صوت الأذان عند دخول الوقت</span>
                  </span>
                  <span className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                    {adhanChimeEnabled ? 'مفعّل' : 'صامت'}
                  </span>
                </button>

                <div className="space-y-2 pt-1">
                  <label
                    htmlFor="adhan-voice-select"
                    className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]"
                  >
                    صوت المؤذن المختار
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      id="adhan-voice-select"
                      value={adhanVoiceId}
                      onChange={(e) => onSelectAdhanVoice(e.target.value as AdhanVoiceId)}
                      className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                    >
                      {ADHAN_VOICES.map((voice) => (
                        <option key={voice.id} value={voice.id}>
                          {voice.nameAr} — {voice.subtitleAr}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={adhanPlaying ? onStopAdhanVoice : onPreviewAdhanVoice}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        adhanPlaying
                          ? 'border-red-700 bg-red-700 text-white'
                          : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#0B5D47] dark:text-[#2AD693]'
                      }`}
                    >
                      {adhanPlaying ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>إيقاف</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>سماع</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleTestNotif}
                  disabled={notifBusy || notificationPermission === 'unsupported'}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#D4AF5A]/50 bg-[#D4AF5A]/12 dark:bg-[#D4AF5A]/15 text-xs sm:text-sm font-bold text-[#7C5613] dark:text-[#F5D996] hover:bg-[#D4AF5A]/22 transition-colors disabled:opacity-60"
                >
                  {notifBusy ? 'جاري الاختبار...' : 'اختبار إشعار الأذان خارج التطبيق الآن'}
                </button>
              </div>

              {testStatus && (
                <p className="text-xs text-[#0B5D47] dark:text-[#2AD693] leading-relaxed">
                  {testStatus}
                </p>
              )}

              {notificationPermission === 'denied' && (
                <p className="text-xs text-red-700 dark:text-red-400 leading-relaxed">
                  الإشعارات محظورة حالياً في متصفحك. اضغط على أيقونة القفل بجانب رابط الموقع في شريط العنوان وامنح صلاحية الإشعارات ثم أعد المحاولة.
                </p>
              )}
            </div>
            </div>

            {companionSettings &&
              onUpdateCompanionSettings &&
              typeof salawatEnabled === 'boolean' &&
              onToggleSalawat &&
              typeof salawatIntervalMinutes === 'number' &&
              onChangeSalawatInterval &&
              typeof salawatSoundEnabled === 'boolean' &&
              onToggleSalawatSound && (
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
                    nextPrayerNameAr={nextPrayer.next.nameAr}
                    nextPrayerFormattedTime={nextPrayer.next.formattedTime}
                    onPreviewPrePrayer={onPreviewPrePrayerNotification}
                    onPreviewDhikr={onPreviewDhikrNotification}
                  />
                </div>
              )}
          </div>
        </div>
      )}

      {/* Sub-Tab 3: Full Categorized Adhan Voices Library */}
      {subTab === 'adhan' && (
        <section
          aria-label="مكتبة أصوات الأذان والمؤذنين"
          className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D4AF5A]/25 pb-4">
            <div className="space-y-1">
              <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-[#123A2E] dark:text-[#FBF7EE]">
                مكتبة أصوات الأذان والمؤذنين ({toArabicIndicDigits(ADHAN_VOICES.length)} صوتاً)
              </h2>
              <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#C5D8D0]">
                الصوت المعتمد حالياً:{' '}
                <strong className="text-[#123A2E] dark:text-[#E7C97E]">
                  {selectedAdhanVoice.nameAr}
                </strong>{' '}
                · محفوظ بدون نت: {toArabicIndicDigits(cachedAdhanIds.length)} من{' '}
                {toArabicIndicDigits(ADHAN_VOICES.length)} صوتاً
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadAllAdhanOffline}
                disabled={downloadingAllAdhan}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#123A2E] hover:bg-[#0D2B22] border border-[#D4AF5A]/50 dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-[#FAF6EE] dark:text-[#08221B] text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap disabled:opacity-65"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {downloadingAllAdhan && adhanBatchProgress
                    ? `جاري حفظ الأصوات (${toArabicIndicDigits(adhanBatchProgress.done)}/${toArabicIndicDigits(adhanBatchProgress.total)})`
                    : 'حفظ كل أصوات الأذان بدون نت'}
                </span>
              </button>

              {adhanPlaying && (
                <button
                  type="button"
                  onClick={onStopAdhanVoice}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                  <span>إيقاف الأذان المشغّل</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  { id: 'all', label: `الكل (${toArabicIndicDigits(ADHAN_VOICES.length)})` },
                  { id: 'haramain', label: 'الحرمين والأقصى والفجر' },
                  { id: 'reciters', label: 'قراء ومؤذنون' },
                  { id: 'classic', label: 'مقامات وتراثية' },
                  { id: 'offline', label: 'نغمة بدون نت' },
                ] as { id: 'all' | AdhanCategory; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAdhanCategory(tab.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap transition-colors ${
                    adhanCategory === tab.id
                      ? 'bg-[#0B5D47] dark:bg-[#1EC987] border-[#0B5D47] dark:border-[#1EC987] text-white dark:text-[#06110D]'
                      : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#1A332A] text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search
                className="w-4 h-4 text-[#62776E] dark:text-[#758E83] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={adhanSearch}
                onChange={(e) => setAdhanSearch(e.target.value)}
                placeholder="ابحث باسم المؤذن أو المقام..."
                aria-label="ابحث عن صوت أذان"
                className="w-full min-h-[44px] pr-9 pl-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] placeholder:text-[#62776E]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[520px] overflow-y-auto pr-1">
            {displayedAdhanVoices.map((voice) => {
              const isSelected = voice.id === adhanVoiceId;
              const isThisPlaying = adhanPlaying && playingAdhanVoiceId === voice.id;
              const isCachedOffline = cachedAdhanIds.includes(voice.id);
              return (
                <div
                  key={voice.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'border-[#D4AF5A] dark:border-[#E7C97E] bg-[#123A2E]/6 dark:bg-[#D4AF5A]/12'
                      : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-amiri text-lg font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                        {voice.nameAr}
                      </h3>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isCachedOffline && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#0B5D47] dark:text-[#2AD693] whitespace-nowrap">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            <span>بدون نت</span>
                          </span>
                        )}
                        {isSelected && (
                          <span className="text-[11px] font-semibold text-[#8C6416] dark:text-[#E7C97E] whitespace-nowrap">
                            ✓ المختار
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">{voice.subtitleAr}</p>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        isThisPlaying ? onStopAdhanVoice() : onPreviewAdhanVoiceById(voice.id)
                      }
                      className={`flex-1 min-h-[44px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        isThisPlaying
                          ? 'border-red-700 bg-red-700 text-white'
                          : 'border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47]'
                      }`}
                    >
                      {isThisPlaying ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>إيقاف التجربة</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                          <span>تجربة الصوت</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectAdhanVoice(voice.id)}
                      className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D]'
                          : 'bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] hover:bg-[#0B5D47] hover:text-white dark:hover:bg-[#1EC987] dark:hover:text-[#06110D]'
                      }`}
                    >
                      {isSelected ? 'معتمد' : 'اختيار'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {!isFilteringAdhan && filteredAdhanVoices.length > 12 && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setShowAllAdhanVoices((prev) => !prev)}
                className="min-h-[44px] px-6 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47] dark:hover:border-[#2AD693] text-xs sm:text-sm font-semibold text-[#0B5D47] dark:text-[#2AD693] transition-colors whitespace-nowrap"
              >
                {showAllAdhanVoices
                  ? 'تقليص قائمة الأصوات'
                  : `عرض جميع أصوات المؤذنين (${toArabicIndicDigits(filteredAdhanVoices.length)} صوتاً)`}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Sub-Tab 4: Qada Tracker */}
      {subTab === 'qada' && (
        <QadaTrackerPanel qadaState={qadaState} onChangeQadaState={onChangeQadaState} />
      )}
    </div>
  );
};
