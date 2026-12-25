import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  Clock,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DHIKR_FREQUENCY_TIERS,
  PRE_PRAYER_OPTIONS,
  PRESET_DHIKR_REMINDERS,
  PersonalCompanionSettings,
  PrePrayerLeadMinutes,
  getActiveNotificationDhikrList,
} from '../utils/personalCompanion';
import { toArabicIndicDigits } from '../data/quranData';

interface DhikrAndPrePrayerPanelProps {
  companionSettings: PersonalCompanionSettings;
  onUpdateCompanionSettings: (patch: Partial<PersonalCompanionSettings>) => void;
  salawatEnabled: boolean;
  onToggleSalawat: () => void;
  salawatIntervalMinutes: number;
  onChangeSalawatInterval: (minutes: number) => void;
  salawatSoundEnabled: boolean;
  onToggleSalawatSound: () => void;
  nextPrayerNameAr?: string;
  nextPrayerFormattedTime?: string;
  onPreviewPrePrayer?: () => void;
  onPreviewDhikr?: () => void;
  compact?: boolean;
}

export const DhikrAndPrePrayerPanel: React.FC<DhikrAndPrePrayerPanelProps> = ({
  companionSettings,
  onUpdateCompanionSettings,
  salawatEnabled,
  onToggleSalawat,
  salawatIntervalMinutes,
  onChangeSalawatInterval,
  salawatSoundEnabled,
  onToggleSalawatSound,
  nextPrayerNameAr = 'العصر',
  nextPrayerFormattedTime = '',
  onPreviewPrePrayer,
  onPreviewDhikr,
  compact = false,
}) => {
  const [customPhraseInput, setCustomPhraseInput] = useState('');
  const [showDhikrPicker, setShowDhikrPicker] = useState(false);

  const activeTier = useMemo(() => {
    if (!salawatEnabled) return DHIKR_FREQUENCY_TIERS[0];
    const exact = DHIKR_FREQUENCY_TIERS.find(
      (t) => t.enabled && t.minutes === salawatIntervalMinutes
    );
    if (exact) return exact;
    if (salawatIntervalMinutes >= 180) return DHIKR_FREQUENCY_TIERS[1];
    if (salawatIntervalMinutes >= 90) return DHIKR_FREQUENCY_TIERS[2];
    if (salawatIntervalMinutes >= 45) return DHIKR_FREQUENCY_TIERS[3];
    if (salawatIntervalMinutes >= 20) return DHIKR_FREQUENCY_TIERS[4];
    return DHIKR_FREQUENCY_TIERS[5];
  }, [salawatEnabled, salawatIntervalMinutes]);

  const activeDhikrList = useMemo(
    () => getActiveNotificationDhikrList(companionSettings),
    [companionSettings]
  );

  const handleSelectFrequencyTier = (tierId: string) => {
    const tier = DHIKR_FREQUENCY_TIERS.find((t) => t.id === tierId);
    if (!tier) return;
    if (!tier.enabled) {
      if (salawatEnabled) onToggleSalawat();
      return;
    }
    if (!salawatEnabled) {
      onToggleSalawat();
    }
    onChangeSalawatInterval(tier.minutes);
  };

  const handleTogglePresetDhikr = (presetId: string) => {
    const current = Array.isArray(companionSettings.selectedDhikrReminderIds)
      ? companionSettings.selectedDhikrReminderIds
      : [];
    const exists = current.includes(presetId);
    if (exists) {
      // Keep at least 1 preset or custom dhikr active
      if (current.length <= 1 && companionSettings.customDhikrReminders.length === 0) {
        return;
      }
      onUpdateCompanionSettings({
        selectedDhikrReminderIds: current.filter((id) => id !== presetId),
      });
    } else {
      onUpdateCompanionSettings({
        selectedDhikrReminderIds: [...current, presetId],
      });
    }
  };

  const handleAddCustomDhikr = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = customPhraseInput.trim().slice(0, 220);
    if (!clean) return;
    const current = Array.isArray(companionSettings.customDhikrReminders)
      ? companionSettings.customDhikrReminders
      : [];
    if (current.includes(clean)) {
      setCustomPhraseInput('');
      return;
    }
    onUpdateCompanionSettings({
      customDhikrReminders: [clean, ...current].slice(0, 15),
    });
    setCustomPhraseInput('');
  };

  const handleRemoveCustomDhikr = (indexToRemove: number) => {
    const current = Array.isArray(companionSettings.customDhikrReminders)
      ? companionSettings.customDhikrReminders
      : [];
    onUpdateCompanionSettings({
      customDhikrReminders: current.filter((_, idx) => idx !== indexToRemove),
    });
  };

  return (
    <div className={compact ? 'space-y-3.5' : 'space-y-4'}>
      {/* Section A: Pre-Prayer Alert ("اقتربت صلاة كذا") */}
      <section className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-amiri text-lg sm:text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                تنبيه الاستعداد قبل الصلاة («اقتربت صلاة {nextPrayerNameAr}»)
              </h3>
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
                {companionSettings.prePrayerReminderMinutes > 0
                  ? `قبل الأذان بـ ${toArabicIndicDigits(
                      companionSettings.prePrayerReminderMinutes
                    )} دقائق صوتياً وعلى الشاشة`
                  : 'التنبيه قبل الصلاة متوقف حالياً'}
                {nextPrayerFormattedTime ? ` · التالية (${nextPrayerFormattedTime})` : ''}
              </p>
            </div>
          </div>

          {onPreviewPrePrayer && (
            <button
              type="button"
              onClick={onPreviewPrePrayer}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#B78428]/45 dark:border-[#E3BF73]/45 bg-[#B78428]/10 dark:bg-[#E3BF73]/12 text-xs font-bold text-[#996B1D] dark:text-[#E3BF73] hover:bg-[#B78428]/20 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>تجربة: اقتربت الصلاة</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D]">
          {PRE_PRAYER_OPTIONS.map((opt) => {
            const active = companionSettings.prePrayerReminderMinutes === opt.val;
            return (
              <button
                key={opt.val}
                type="button"
                onClick={() =>
                  onUpdateCompanionSettings({
                    prePrayerReminderMinutes: opt.val as PrePrayerLeadMinutes,
                  })
                }
                className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0B5D47] text-white dark:bg-[#2AD693] dark:text-[#06110D] shadow-sm'
                    : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      </section>

      {/* Section B: Dhikr Appearance Rate + Expandable Custom Phrases Selector */}
      <section className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#B78428]/14 dark:bg-[#E3BF73]/16 text-[#996B1D] dark:text-[#E3BF73] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="font-amiri text-lg sm:text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  معدل ظهور الأذكار
                </h3>
                <span className="text-xs font-extrabold text-[#B78428] dark:text-[#E3BF73]">
                  · {activeTier.rateLabel}
                </span>
              </div>
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                {toArabicIndicDigits(activeDhikrList.length)} أذكار نشطة تظهر تلقائياً
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSalawatSound}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {salawatSoundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#62776E]" aria-hidden="true" />
              )}
              <span>{salawatSoundEnabled ? 'بصوت' : 'صامت'}</span>
            </button>

            {onPreviewDhikr && (
              <button
                type="button"
                onClick={onPreviewDhikr}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#2AD693] dark:hover:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>تجربة ذكر</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowDhikrPicker((v) => !v)}
              aria-expanded={showDhikrPicker}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#B78428]/45 dark:border-[#E3BF73]/45 bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-bold text-[#996B1D] dark:text-[#E3BF73] whitespace-nowrap"
            >
              {showDhikrPicker ? 'إخفاء القائمة' : `تخصيص الأذكار (${toArabicIndicDigits(activeDhikrList.length)})`}
            </button>
          </div>
        </div>

        {/* Visual Frequency Bar */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#E9F0EC] dark:bg-[#06110D]">
          {DHIKR_FREQUENCY_TIERS.map((tier) => {
            const isSelected = activeTier.id === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => handleSelectFrequencyTier(tier.id)}
                className={`min-h-[38px] px-2 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#B78428] text-white dark:bg-[#E3BF73] dark:text-[#06110D] shadow-sm'
                    : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                }`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>

        {/* Expandable Preset Checkable Adhkar Phrases */}
        {showDhikrPicker && (
        <>
        <div className="space-y-2 pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A]">
          <p className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
            اختر الأذكار التي تظهر لك في الإشعارات:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[260px] overflow-y-auto pr-0.5">
            {PRESET_DHIKR_REMINDERS.map((item) => {
              const checked = companionSettings.selectedDhikrReminderIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTogglePresetDhikr(item.id)}
                  aria-pressed={checked}
                  className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-right flex items-start justify-between gap-2.5 transition-colors ${
                    checked
                      ? 'border-[#0B5D47] dark:border-[#2AD693] bg-[#0B5D47]/8 dark:bg-[#2AD693]/12'
                      : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`text-xs font-bold block ${
                        checked
                          ? 'text-[#0B5D47] dark:text-[#2AD693]'
                          : 'text-[#0E1D17] dark:text-[#EDF5F1]'
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1] line-clamp-1 mt-0.5">
                      {item.phrase}
                    </span>
                  </div>
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                      checked
                        ? 'bg-[#0B5D47] dark:bg-[#2AD693] text-white dark:text-[#06110D]'
                        : 'border border-[#C4D4CA] dark:border-[#254439] text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Add Custom User Dhikr for Notifications */}
        <div className="space-y-2.5 pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A]">
          <p className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
            أو اكتب ذكراً خاصاً يظهر لك تلقائياً حتى والهاتف مغلق:
          </p>
          <form onSubmit={handleAddCustomDhikr} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={customPhraseInput}
              onChange={(e) => setCustomPhraseInput(e.target.value)}
              maxLength={220}
              placeholder="مثال: يا حي يا قيوم برحمتك أستغيث · الحمدلله على كل حال"
              aria-label="أضف ذكراً مخصصاً للتنبيهات"
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] placeholder:text-[#62776E] focus:outline-none focus:border-[#0B5D47] dark:focus:border-[#2AD693]"
            />
            <button
              type="submit"
              disabled={!customPhraseInput.trim()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#2AD693] dark:hover:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50 transition-colors"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>إضافة للتنبيهات</span>
            </button>
          </form>

          {companionSettings.customDhikrReminders.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {companionSettings.customDhikrReminders.map((phrase, idx) => (
                <div
                  key={`${idx}-${phrase.slice(0, 12)}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#B78428]/40 dark:border-[#E3BF73]/40 bg-[#B78428]/10 dark:bg-[#E3BF73]/12 px-3 py-1.5 text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  <span className="font-amiri text-sm font-bold">{phrase}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomDhikr(idx)}
                    aria-label="حذف الذكر المخصص"
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-red-700 dark:text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        </>
        )}
      </section>
    </div>
  );
};
