import React, { useState } from 'react';
import { Check, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  DEFAULT_QADA_STATE,
  ObligatoryPrayerKey,
  QADA_PRAYER_LABELS,
  QadaTrackerState,
  getTotalRemainingQada,
} from '../utils/qadaTracker';
import { toArabicIndicDigits } from '../data/quranData';
import { InlineResetButton } from './InlineResetButton';

interface QadaTrackerPanelProps {
  qadaState: QadaTrackerState;
  onChangeQadaState: (next: QadaTrackerState) => void;
}

export const QadaTrackerPanel: React.FC<QadaTrackerPanelProps> = ({
  qadaState,
  onChangeQadaState,
}) => {
  const [daysInput, setDaysInput] = useState('1');
  const [feedback, setFeedback] = useState<string | null>(null);

  const totalRemaining = getTotalRemainingQada(qadaState);
  const completedTotal = qadaState.completedTotal;
  const totalTracked = totalRemaining + completedTotal;
  const completionPct =
    totalTracked > 0 ? Math.round((completedTotal / totalTracked) * 100) : 0;

  const updateSinglePrayer = (key: ObligatoryPrayerKey, delta: number) => {
    const current = qadaState.remaining[key];
    const nextVal = Math.max(0, current + delta);
    const prayedCount = delta < 0 ? Math.min(current, Math.abs(delta)) : 0;

    onChangeQadaState({
      remaining: {
        ...qadaState.remaining,
        [key]: nextVal,
      },
      completedTotal: qadaState.completedTotal + prayedCount,
      updatedAtIso: new Date().toISOString(),
    });
    if (prayedCount > 0) {
      setFeedback('تقبل الله منك قضاء الصلاة وأعانك على الثبات.');
    }
  };

  const applyDaysBatch = (direction: 'add' | 'complete') => {
    const count = Math.max(1, Math.min(3650, Math.round(Number(daysInput) || 1)));
    const nextRemaining = { ...qadaState.remaining };
    let completedIncrement = 0;

    for (const item of QADA_PRAYER_LABELS) {
      if (direction === 'add') {
        nextRemaining[item.id] += count;
      } else {
        const deduct = Math.min(nextRemaining[item.id], count);
        nextRemaining[item.id] -= deduct;
        completedIncrement += deduct;
      }
    }

    onChangeQadaState({
      remaining: nextRemaining,
      completedTotal: qadaState.completedTotal + completedIncrement,
      updatedAtIso: new Date().toISOString(),
    });
    setFeedback(
      direction === 'add'
        ? `تمت إضافة قضاء ${toArabicIndicDigits(count)} يوم (٥ صلوات لكل يوم).`
        : completedIncrement > 0
        ? `تقبل الله! تم خصم ${toArabicIndicDigits(completedIncrement)} صلاة مقضية.`
        : 'لا توجد صلوات فائتة مسجلة للخصم.'
    );
  };

  const handleResetQada = () => {
    onChangeQadaState(DEFAULT_QADA_STATE);
    setFeedback('تم تصفير عدادات قضاء الصلوات على هذا الجهاز.');
  };

  return (
    <div className="space-y-6">
      {/* Top Overview & Batch Controls */}
      <section className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
          <div className="space-y-1">
            <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              متتبع قضاء الصلوات الفائتة
            </h2>
            <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1]">
              نظم قضاء الفوائت بمرونة وهدوء · محفوظ محلياً على جهازك ويعمل دائماً بدون نت
            </p>
          </div>

          <InlineResetButton
            label="تصفير سجل القضاء"
            confirmLabel="تصفير جميع أرقام القضاء؟"
            onConfirmReset={handleResetQada}
          />
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4">
            <span className="text-xs text-[#495E55] dark:text-[#93ACA1] block">
              المتبقي للقضاء
            </span>
            <span className="mt-1 block text-2xl sm:text-3xl font-bold text-[#B78428] dark:text-[#E3BF73] tabular-nums">
              {totalRemaining.toLocaleString('ar-EG')} صلاة
            </span>
          </div>

          <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4">
            <span className="text-xs text-[#495E55] dark:text-[#93ACA1] block">
              تم قضاؤها بحمد الله
            </span>
            <span className="mt-1 block text-2xl sm:text-3xl font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
              {completedTotal.toLocaleString('ar-EG')} صلاة
            </span>
          </div>

          <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#495E55] dark:text-[#93ACA1]">نسبة الإنجاز</span>
              <span className="font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                {completionPct}%
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#254439] overflow-hidden">
              <div
                className="h-full bg-[#0B5D47] dark:bg-[#2AD693] transition-all duration-200"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Batch by Days */}
        <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="qada-days-batch" className="text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
              تعديل سريع بعدد الأيام (٥ صلوات/يوم):
            </label>
            <input
              id="qada-days-batch"
              type="number"
              min={1}
              max={3650}
              value={daysInput}
              onChange={(e) => setDaysInput(e.target.value)}
              className="w-24 min-h-[40px] px-3 py-1 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-sm font-bold text-center tabular-nums"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyDaysBatch('add')}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#B78428]/40 dark:border-[#E3BF73]/40 bg-white dark:bg-[#0D1E18] text-xs font-bold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>إضافة فوائت</span>
            </button>
            <button
              type="button"
              onClick={() => applyDaysBatch('complete')}
              disabled={totalRemaining === 0}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:text-[#06110D] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>سجّل قضاء يوم كامل</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div className="rounded-xl border border-[#0B5D47]/30 bg-[#0B5D47]/10 dark:border-[#2AD693]/30 dark:bg-[#2AD693]/10 px-4 py-2.5 flex items-center gap-2 text-xs font-medium text-[#0B5D47] dark:text-[#2AD693]">
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}
      </section>

      {/* 5 Obligatory Prayers Counter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {QADA_PRAYER_LABELS.map((prayer) => {
          const count = qadaState.remaining[prayer.id];
          return (
            <div
              key={prayer.id}
              className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="text-center space-y-1">
                <h3 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  {prayer.nameAr}
                </h3>
                <p className="text-3xl font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                  {count.toLocaleString('ar-EG')}
                </p>
                <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                  {count === 0 ? 'لا توجد فوائت مسجلة' : 'صلاة متبقية للقضاء'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateSinglePrayer(prayer.id, -1)}
                  disabled={count === 0}
                  aria-label={`تسجيل قضاء صلاة ${prayer.nameAr}`}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:text-[#06110D] text-white text-xs font-bold inline-flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap"
                >
                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>صليتها</span>
                </button>

                <button
                  type="button"
                  onClick={() => updateSinglePrayer(prayer.id, 1)}
                  aria-label={`إضافة صلاة فائتة لـ ${prayer.nameAr}`}
                  className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-[#B78428] dark:text-[#E3BF73] font-bold inline-flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Helpful gentle note */}
      <div className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3 text-xs text-[#495E55] dark:text-[#93ACA1]">
        <span>
          نصيحة عملية: قضاء فرض واحد إضافي مع كل صلاة حاضرة يُنهي قضاء سنة كاملة خلال عام واحد بيسر دون مشقة.
        </span>
        <button
          type="button"
          onClick={() => onChangeQadaState({ ...qadaState, completedTotal: 0 })}
          className="text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] hover:underline whitespace-nowrap shrink-0 inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>تصفير عداد المنجز</span>
        </button>
      </div>
    </div>
  );
};
