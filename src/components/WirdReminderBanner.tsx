import React from 'react';
import { BookOpen, CheckCircle2, X } from 'lucide-react';
import { toArabicIndicDigits } from '../data/quranData';

interface WirdReminderBannerProps {
  visible: boolean;
  dailyPagesTarget: number;
  streakDays: number;
  onStartReading: () => void;
  onCompleteWird: () => void;
  onDismiss: () => void;
}

export const WirdReminderBanner: React.FC<WirdReminderBannerProps> = ({
  visible,
  dailyPagesTarget,
  streakDays,
  onStartReading,
  onCompleteWird,
  onDismiss,
}) => {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-[#0B5D47]/40 dark:border-[#2AD693]/40 bg-white/95 dark:bg-[#0D1E18]/95 backdrop-blur-md px-4 sm:px-5 py-3.5 shadow-xl shadow-[#0E1D17]/10 dark:shadow-black/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 flex items-center justify-center text-[#0B5D47] dark:text-[#2AD693] shrink-0">
          <BookOpen className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[#0B5D47] dark:text-[#2AD693]">
              موعد الورد القرآني اليومي
            </span>
            <span className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums">
              · الهدف: {toArabicIndicDigits(dailyPagesTarget)} صفحات
              {streakDays > 0 ? ` · سلسلة ${toArabicIndicDigits(streakDays)} يوم` : ''}
            </span>
          </div>
          <p className="font-amiri text-lg sm:text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] leading-snug">
            اقرأ وردك اليومي من كتاب الله، فخير الأعمال أدومها وإن قلّ
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onStartReading}
          className="min-h-[42px] px-4 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#2AD693] dark:hover:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>قراءة الورد الآن</span>
        </button>

        <button
          type="button"
          onClick={onCompleteWird}
          className="min-h-[42px] px-3.5 py-1.5 rounded-xl border border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 text-[#0B5D47] dark:text-[#2AD693] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>أتممت وردي</span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="إغلاق تذكير الورد"
          className="w-10 h-10 min-h-[42px] min-w-[42px] rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
