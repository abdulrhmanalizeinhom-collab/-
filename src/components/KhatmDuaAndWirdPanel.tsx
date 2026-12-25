import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  Play,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  KHATM_QURAN_DUA_PARAGRAPHS,
  QuranFontType,
  WirdReminderSettings,
} from '../data/wirdAndDuaData';
import { toArabicIndicDigits } from '../data/quranData';
import { speakArabicTafsir, stopArabicSpeech } from '../data/tafsirData';

interface KhatmDuaAndWirdPanelProps {
  wirdSettings: WirdReminderSettings;
  todayDateKey: string;
  quranFontType?: QuranFontType;
  onUpdateWirdSettings: (patch: Partial<WirdReminderSettings>) => void;
  onCompleteTodayWird: () => void;
  onPreviewWirdReminder: () => void;
  onOpenMushafForWird?: () => void;
}

const TIME_PRESETS = [
  { label: 'الفجر (٠٥:٣٠)', time: '05:30' },
  { label: 'الضحى (٠٩:٠٠)', time: '09:00' },
  { label: 'العصر (١٦:٠٠)', time: '16:00' },
  { label: 'المساء (٢٠:٠٠)', time: '20:00' },
  { label: 'قبل النوم (٢٢:٠٠)', time: '22:00' },
];

const PAGES_TARGETS = [2, 4, 8, 10, 20];

export const KhatmDuaAndWirdPanel: React.FC<KhatmDuaAndWirdPanelProps> = ({
  wirdSettings,
  todayDateKey,
  quranFontType = 'uthmani',
  onUpdateWirdSettings,
  onCompleteTodayWird,
  onPreviewWirdReminder,
  onOpenMushafForWird,
}) => {
  const [innerTab, setInnerTab] = useState<'wird' | 'dua'>('wird');
  const [copiedDua, setCopiedDua] = useState(false);
  const [speakingDua, setSpeakingDua] = useState(false);

  const isDoneToday = wirdSettings.lastCompletedDateKey === todayDateKey;

  const fullDuaText = useMemo(
    () => KHATM_QURAN_DUA_PARAGRAPHS.map((p) => p.text).join('\n\n'),
    []
  );

  const handleCopyDua = async () => {
    try {
      await navigator.clipboard.writeText(`دعاء ختم القرآن الكريم\n\n${fullDuaText}`);
      setCopiedDua(true);
      setTimeout(() => setCopiedDua(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleToggleSpeakDua = () => {
    if (speakingDua) {
      stopArabicSpeech();
      setSpeakingDua(false);
      return;
    }
    const ok = speakArabicTafsir(
      fullDuaText,
      () => setSpeakingDua(true),
      () => setSpeakingDua(false),
      () => setSpeakingDua(false)
    );
    if (ok) {
      setSpeakingDua(true);
    }
  };

  return (
    <div className="space-y-5">
      {/* Segmented Inner Switcher: Daily Wird Reminder | Khatm Al-Quran Dua */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] rounded-xl">
        <button
          type="button"
          onClick={() => setInnerTab('wird')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
            innerTab === 'wird'
              ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
              : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
          }`}
        >
          <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>التذكير بالورد اليومي</span>
        </button>

        <button
          type="button"
          onClick={() => setInnerTab('dua')}
          className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
            innerTab === 'dua'
              ? 'bg-[#B78428] text-white dark:bg-[#E3BF73] dark:text-[#06110D]'
              : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>دعاء ختم القرآن</span>
        </button>
      </div>

      {innerTab === 'wird' ? (
        <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
            <div className="space-y-1">
              <h3 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                التذكير اليومي لقراءة الورد القرآني
              </h3>
              <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1]">
                حدد موعدك اليومي وهدف الصفحات لتبقى على صلة دائمة بكتاب الله
              </p>
            </div>

            <div className="flex items-center gap-2">
              {wirdSettings.streakDays > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#B78428]/12 dark:bg-[#E3BF73]/15 text-xs font-bold text-[#B78428] dark:text-[#E3BF73] tabular-nums">
                  <Flame className="w-4 h-4" aria-hidden="true" />
                  <span>سلسلة {toArabicIndicDigits(wirdSettings.streakDays)} يوم</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => onUpdateWirdSettings({ enabled: !wirdSettings.enabled })}
                aria-pressed={wirdSettings.enabled}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  wirdSettings.enabled
                    ? 'border-[#0B5D47]/35 bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693]/35 dark:bg-[#2AD693]/10 dark:text-[#2AD693]'
                    : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                {wirdSettings.enabled ? (
                  <>
                    <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>التذكير مفعّل</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>التذكير متوقف</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Reminder Time */}
            <div className="space-y-3 p-4 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A]">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="wird-reminder-time"
                  className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  موعد التنبيه اليومي
                </label>
                <input
                  id="wird-reminder-time"
                  type="time"
                  value={wirdSettings.reminderTime}
                  onChange={(e) => onUpdateWirdSettings({ reminderTime: e.target.value })}
                  className="min-h-[38px] px-3 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm font-semibold text-[#0B5D47] dark:text-[#2AD693] tabular-nums"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset.time}
                    type="button"
                    onClick={() => onUpdateWirdSettings({ reminderTime: preset.time })}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
                      wirdSettings.reminderTime === preset.time
                        ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                        : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Daily Pages Target */}
            <div className="space-y-3 p-4 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  مقدار الورد اليومي
                </span>
                <span className="text-xs font-bold text-[#B78428] dark:text-[#E3BF73] tabular-nums">
                  {toArabicIndicDigits(wirdSettings.dailyPagesTarget)} صفحات / يوم
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PAGES_TARGETS.map((pages) => (
                  <button
                    key={pages}
                    type="button"
                    onClick={() => onUpdateWirdSettings({ dailyPagesTarget: pages })}
                    className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-semibold tabular-nums transition-colors whitespace-nowrap ${
                      wirdSettings.dailyPagesTarget === pages
                        ? 'bg-[#B78428] border-[#B78428] text-white dark:bg-[#E3BF73] dark:border-[#E3BF73] dark:text-[#06110D]'
                        : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {pages === 20
                      ? 'جزء (٢٠ صفحة)'
                      : `${toArabicIndicDigits(pages)} صفحات`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A]">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onCompleteTodayWird}
                disabled={isDoneToday}
                className={`min-h-[44px] px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                  isDoneToday
                    ? 'bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] cursor-default'
                    : 'bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isDoneToday
                    ? 'تمت قراءة ورد اليوم بحمد الله'
                    : `أتممت وردي اليوم (+${toArabicIndicDigits(wirdSettings.dailyPagesTarget)} صفحات)`}
                </span>
              </button>

              {onOpenMushafForWird && (
                <button
                  type="button"
                  onClick={onOpenMushafForWird}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs sm:text-sm font-medium text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                  <span>فتح المصحف للقراءة</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onPreviewWirdReminder}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#B78428]/40 dark:border-[#E3BF73]/40 text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] hover:bg-[#B78428]/10 transition-colors whitespace-nowrap"
            >
              معاينة تذكير الورد الآن
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
            <div>
              <h3 className="font-amiri text-2xl sm:text-3xl font-bold text-[#0B5D47] dark:text-[#2AD693]">
                دعاء ختم القرآن الكريم
              </h3>
              <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                دعاء جامع مبارك يُقرأ عند إتمام تلاوة كتاب الله الكريم
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSpeakDua}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  speakingDua
                    ? 'bg-red-700 text-white'
                    : 'bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D]'
                }`}
              >
                {speakingDua ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>إيقاف القراءة</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>استماع للدعاء</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyDua}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {copiedDua ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                    <span>تم نسخ الدعاء</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>نسخ الدعاء كاملاً</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {KHATM_QURAN_DUA_PARAGRAPHS.map((para, idx) => (
              <article
                key={para.id}
                className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4]/70 dark:bg-[#06110D]/70 p-4 sm:p-5 space-y-2"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#B78428] dark:text-[#E3BF73]">
                  <span className="tabular-nums">{toArabicIndicDigits(idx + 1)}.</span>
                  <span>{para.title}</span>
                </div>
                <p
                  className={`${
                    quranFontType === 'uthmani' ? 'font-uthmani' : 'font-quran-default'
                  } text-xl sm:text-2xl leading-[2.2] text-[#0E1D17] dark:text-[#EDF5F1]`}
                >
                  {para.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
