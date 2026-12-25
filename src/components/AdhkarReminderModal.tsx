import React, { useEffect } from 'react';
import { Bell, Sun, Moon, X } from 'lucide-react';
import type { DhikrCategoryId } from '../data/adhkarData';

export type ReminderPeriod = 'morning' | 'evening';

interface AdhkarReminderModalProps {
  period: ReminderPeriod | null;
  remainingCount: number;
  totalCount: number;
  onStartAdhkar: (category: DhikrCategoryId) => void;
  onDismissSession: () => void;
  onDismissToday: (period: ReminderPeriod) => void;
}

export const AdhkarReminderModal: React.FC<AdhkarReminderModalProps> = ({
  period,
  remainingCount,
  totalCount,
  onStartAdhkar,
  onDismissSession,
  onDismissToday,
}) => {
  useEffect(() => {
    if (!period) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismissSession();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [period, onDismissSession]);

  if (!period) return null;

  const isMorning = period === 'morning';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onDismissSession}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="adhkar-reminder-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] p-6 sm:p-8 shadow-2xl space-y-6"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 flex items-center justify-center text-[#0B5D47] dark:text-[#2AD693] shrink-0">
              {isMorning ? (
                <Sun className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Moon className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-[#B78428] dark:text-[#E3BF73] flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تذكير بوقت الذكر</span>
              </p>
              <h2
                id="adhkar-reminder-title"
                className="font-amiri text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] mt-0.5"
              >
                {isMorning ? 'حان وقت أذكار الصباح' : 'حان وقت أذكار المساء'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismissSession}
            aria-label="إغلاق التذكير"
            className="w-9 h-9 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Sample Dhikr & Progress */}
        <div className="rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] p-5 space-y-3">
          <p className="font-amiri text-lg sm:text-xl leading-relaxed text-[#0E1D17] dark:text-[#EDF5F1]">
            {isMorning
              ? '«أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ...»'
              : '«أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ...»'}
          </p>
          <p className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums">
            {remainingCount > 0
              ? `متبقي لك ${remainingCount} من أصل ${totalCount} في هذا القسم اليوم.`
              : 'أتممت جميع أذكار هذا القسم اليوم، تقبل الله منك.'}
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onDismissToday(period);
              onStartAdhkar(period);
            }}
            className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-sm font-medium transition-colors whitespace-nowrap"
          >
            {isMorning ? 'ابدأ أذكار الصباح الآن' : 'ابدأ أذكار المساء الآن'}
          </button>
          <button
            type="button"
            onClick={() => onDismissToday(period)}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] hover:bg-[#F2F6F4] dark:hover:bg-[#132B23] text-xs sm:text-sm font-medium text-[#495E55] dark:text-[#93ACA1] transition-colors whitespace-nowrap"
          >
            لا تذكرني اليوم
          </button>
        </div>
      </div>
    </div>
  );
};
