import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Image as ImageIcon,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import {
  DAILY_HADITHS,
  getDailyHadithForDateKey,
  getDailyHadithIndex,
} from '../data/dailySunnahData';
import { toArabicIndicDigits } from '../data/quranData';
import type { ShareCardPayload } from './ShareCardModal';

interface DailyHadithSectionProps {
  dateKey: string;
  hijriDate: string;
  gregorianDate: string;
  onShareCard: (payload: ShareCardPayload) => void;
}

const READ_STORAGE_KEY = 'alhamdulillah_daily_hadith_read_v1';

function loadReadMap(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(READ_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, boolean>;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export const DailyHadithSection: React.FC<DailyHadithSectionProps> = ({
  dateKey,
  hijriDate,
  gregorianDate,
  onShareCard,
}) => {
  const [dayOffset, setDayOffset] = useState(0);
  const [copied, setCopied] = useState(false);
  const [readMap, setReadMap] = useState<Record<string, boolean>>(() => loadReadMap());

  useEffect(() => {
    setDayOffset(0);
  }, [dateKey]);

  const hadith = getDailyHadithForDateKey(dateKey, dayOffset);
  const hadithNumber = getDailyHadithIndex(dateKey, dayOffset) + 1;
  const readKey = `${dateKey}:${hadith.id}`;
  const isMarkedRead = Boolean(readMap[readKey]);

  const toggleMarkRead = () => {
    setReadMap((prev) => {
      const next = { ...prev, [readKey]: !prev[readKey] };
      try {
        localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleCopy = async () => {
    const text = [
      'حديث كل يوم:',
      hadith.text,
      `(${hadith.narrator} · ${hadith.source})`,
      '',
      `الشرح البسيط: ${hadith.simpleExplanation}`,
      `عمل اليوم: ${hadith.todayAction}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const dayLabel =
    dayOffset === 0
      ? `حديث اليوم · ${hijriDate || gregorianDate}`
      : dayOffset === -1
      ? 'حديث الأمس'
      : `حديث قبل ${toArabicIndicDigits(Math.abs(dayOffset))} أيام`;

  return (
    <section
      id="daily-hadith-section"
      aria-labelledby="daily-hadith-heading"
      className="rounded-2xl sm:rounded-3xl glass-surface border border-[#B78428]/45 dark:border-[#D4AF5A]/35 bg-gradient-to-br from-white/90 via-[#F8FBF9]/85 to-[#FBF6EA]/75 dark:from-[#042A22]/80 dark:via-[#04221B]/75 dark:to-[#0A251B]/78 p-5 sm:p-7 space-y-5 shadow-md shadow-[#0B5D47]/8 dark:shadow-black/30"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#D4AF5A]/22 pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#B78428] dark:text-[#E7C97E]">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{dayLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{hadith.topic}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {toArabicIndicDigits(hadithNumber)} / {toArabicIndicDigits(DAILY_HADITHS.length)}
            </span>
          </div>
          <h2
            id="daily-hadith-heading"
            className="font-amiri text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
          >
            حديث كل يوم
          </h2>
          <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#BFD3CB]">
            يتجدد تلقائياً كل يوم بحديث نبوي صحيح وشرح بسيط يسهل فهمه والعمل به
          </p>
        </div>

        {/* Previous / Today Navigation */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setDayOffset((d) => Math.max(-(DAILY_HADITHS.length - 1), d - 1))}
            disabled={dayOffset <= -(DAILY_HADITHS.length - 1)}
            aria-label="حديث اليوم السابق"
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47] disabled:opacity-40 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>السابق</span>
          </button>

          {dayOffset !== 0 && (
            <button
              type="button"
              onClick={() => setDayOffset(0)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>عودة لليوم</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDayOffset((d) => Math.min(0, d + 1))}
            disabled={dayOffset >= 0}
            aria-label="الحديث التالي"
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47] disabled:opacity-40 inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>التالي</span>
            <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Hadith Text */}
      <div className="rounded-2xl border border-[#0B5D47]/20 dark:border-[#2AD693]/25 bg-white/85 dark:bg-[#031F18]/75 p-4 sm:p-6 space-y-3">
        <blockquote className="font-amiri text-xl sm:text-2xl lg:text-[27px] leading-[1.9] text-[#0E1D17] dark:text-[#EDF5F1]">
          {hadith.text}
        </blockquote>
        <p className="text-xs sm:text-sm font-semibold text-[#B78428] dark:text-[#E7C97E]">
          {hadith.narrator} · {hadith.source}
        </p>
      </div>

      {/* Simple Explanation + Today's Action */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4">
        <div className="lg:col-span-8 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4]/85 dark:bg-[#06110D]/75 p-4 sm:p-5 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5D47] dark:text-[#2AD693]">
            <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الشرح البسيط للحديث</span>
          </div>
          <p className="text-sm sm:text-base text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed">
            {hadith.simpleExplanation}
          </p>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-[#B78428]/35 dark:border-[#D4AF5A]/30 bg-[#B78428]/10 dark:bg-[#D4AF5A]/10 p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#996B1D] dark:text-[#E7C97E]">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>تطبيق عملي اليوم</span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed">
              {hadith.todayAction}
            </p>
          </div>
        </div>
      </div>

      {/* Actions Row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
        <button
          type="button"
          onClick={toggleMarkRead}
          aria-pressed={isMarkedRead}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
            isMarkedRead
              ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
              : 'border border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#0B5D47]/8 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693] hover:bg-[#0B5D47]/15'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{isMarkedRead ? 'قرأت حديث اليوم وفهمته' : 'تسجيل قراءة حديث اليوم'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                <span>تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#B78428] dark:text-[#E7C97E]" aria-hidden="true" />
                <span>نسخ الحديث والشرح</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              onShareCard({
                kindLabel: `حديث كل يوم · ${hadith.topic}`,
                title: hadith.simpleExplanation,
                bodyText: hadith.text,
                reference: `${hadith.narrator} · ${hadith.source}`,
              })
            }
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#B78428] hover:bg-[#996B1D] dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-white dark:text-[#04221B] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ImageIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>بطاقة مشاركة</span>
          </button>
        </div>
      </div>
    </section>
  );
};
