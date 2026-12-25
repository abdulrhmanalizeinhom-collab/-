import React, { useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Flame,
  HeartHandshake,
  Repeat,
  TrendingUp,
} from 'lucide-react';
import { toArabicIndicDigits } from '../data/quranData';

interface WorshipPerformanceCardProps {
  completedObligatoryCount: number;
  completedAdhkarCount: number;
  totalAdhkarCount: number;
  completedSunnahCount: number;
  totalSunnahCount: number;
  todayTasbihCount: number;
  todaySalawatCount: number;
  wirdCompletedToday: boolean;
  wirdStreakDays: number;
  khatmaPagesRead: number;
  qadaRemainingCount: number;
  qadaCompletedTotal: number;
  onOpenPrayers: () => void;
  onOpenAdhkar: () => void;
  onOpenQuran: () => void;
  onOpenTasbih: () => void;
}

export const WorshipPerformanceCard: React.FC<WorshipPerformanceCardProps> = ({
  completedObligatoryCount,
  completedAdhkarCount,
  totalAdhkarCount,
  completedSunnahCount,
  totalSunnahCount,
  todayTasbihCount,
  todaySalawatCount,
  wirdCompletedToday,
  wirdStreakDays,
  khatmaPagesRead,
  qadaRemainingCount,
  qadaCompletedTotal,
  onOpenPrayers,
  onOpenAdhkar,
  onOpenQuran,
  onOpenTasbih,
}) => {
  const performance = useMemo(() => {
    const prayerRatio = Math.min(1, completedObligatoryCount / 5);
    const adhkarRatio = totalAdhkarCount > 0 ? Math.min(1, completedAdhkarCount / Math.min(10, totalAdhkarCount)) : 0;
    const sunnahRatio = totalSunnahCount > 0 ? Math.min(1, completedSunnahCount / totalSunnahCount) : 0;
    const tasbihTarget = 100;
    const tasbihRatio = Math.min(1, todayTasbihCount / tasbihTarget);
    const wirdRatio = wirdCompletedToday ? 1 : 0;

    // Weighted daily performance out of 100%
    const scorePct = Math.round(
      prayerRatio * 40 +
        adhkarRatio * 20 +
        sunnahRatio * 15 +
        tasbihRatio * 15 +
        wirdRatio * 10
    );

    let levelLabel = 'ابدأ بخطوة مباركة اليوم';
    if (scorePct >= 85) levelLabel = 'أداء إيماني متميز ما شاء الله';
    else if (scorePct >= 55) levelLabel = 'تقدّم طيب وثبات مستمر';
    else if (scorePct >= 25) levelLabel = 'بداية موفقة — واصل عباداتك';

    return {
      scorePct,
      levelLabel,
      tasbihTarget,
    };
  }, [
    completedObligatoryCount,
    completedAdhkarCount,
    totalAdhkarCount,
    completedSunnahCount,
    totalSunnahCount,
    todayTasbihCount,
    wirdCompletedToday,
  ]);

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (performance.scorePct / 100) * circumference;

  const trackRows = [
    {
      id: 'perf-prayers',
      label: 'الصلوات المفروضة اليوم',
      valueText: `${toArabicIndicDigits(completedObligatoryCount)} / ٥`,
      pct: Math.min(100, Math.round((completedObligatoryCount / 5) * 100)),
      icon: Clock,
      barClass: 'bg-[#0B5D47] dark:bg-[#2AD693]',
      onClick: onOpenPrayers,
    },
    {
      id: 'perf-adhkar',
      label: 'الأذكار اليومية المنجزة',
      valueText: `${toArabicIndicDigits(completedAdhkarCount)} من ${toArabicIndicDigits(totalAdhkarCount)}`,
      pct:
        totalAdhkarCount > 0
          ? Math.min(100, Math.round((completedAdhkarCount / Math.min(12, totalAdhkarCount)) * 100))
          : 0,
      icon: HeartHandshake,
      barClass: 'bg-emerald-600 dark:bg-emerald-400',
      onClick: onOpenAdhkar,
    },
    {
      id: 'perf-tasbih',
      label: 'التسبيح والصلاة على النبي ﷺ اليوم',
      valueText: `${toArabicIndicDigits(todayTasbihCount)} تسبيحة · ${toArabicIndicDigits(todaySalawatCount)} صلاة`,
      pct: Math.min(100, Math.round((todayTasbihCount / performance.tasbihTarget) * 100)),
      icon: Repeat,
      barClass: 'bg-[#B78428] dark:bg-[#E3BF73]',
      onClick: onOpenTasbih,
    },
    {
      id: 'perf-quran',
      label: 'الورد القرآني والختمة',
      valueText: wirdCompletedToday
        ? `تم ورد اليوم · ${toArabicIndicDigits(khatmaPagesRead)} صفحة`
        : `${toArabicIndicDigits(khatmaPagesRead)} / ٦٠٤ صفحة`,
      pct: wirdCompletedToday
        ? 100
        : Math.min(100, Math.round((khatmaPagesRead / 604) * 100)),
      icon: BookOpen,
      barClass: 'bg-teal-600 dark:bg-teal-400',
      onClick: onOpenQuran,
    },
  ];

  return (
    <section
      aria-labelledby="worship-performance-heading"
      className="rounded-2xl glass-surface border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] p-4 sm:p-6 space-y-4 sm:space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5D47] dark:text-[#2AD693]">
            <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>متابعة الأداء اليومي · يعمل تلقائياً بدون نت</span>
          </div>
          <h2
            id="worship-performance-heading"
            className="font-amiri text-xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
          >
            لوحة الأداء والإنجاز الشخصي
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 w-full lg:w-auto">
          <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] px-3 py-2 flex items-center justify-center sm:justify-start gap-1.5 text-xs">
            <Flame className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
            <span className="text-[#495E55] dark:text-[#93ACA1] truncate">سلسلة الورد:</span>
            <strong className="font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums shrink-0">
              {toArabicIndicDigits(wirdStreakDays)} يوم
            </strong>
          </div>

          <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] px-3 py-2 flex items-center justify-center sm:justify-start gap-1.5 text-xs">
            <CalendarCheck2 className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
            <span className="text-[#495E55] dark:text-[#93ACA1] truncate">قضاء منجز:</span>
            <strong className="font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums shrink-0">
              {toArabicIndicDigits(qadaCompletedTotal)} صلاة
            </strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-center">
        {/* Left/Right Radial Performance Ring */}
        <div className="lg:col-span-4 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4">
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 sm:w-24 sm:h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-[#D8E3DC] dark:text-[#1A332A]"
                strokeWidth="8"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-[#0B5D47] dark:text-[#2AD693] transition-all duration-500"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
              />
            </svg>
            <span className="absolute text-base sm:text-lg font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
              {toArabicIndicDigits(performance.scorePct)}٪
            </span>
          </div>

          <div className="min-w-0 space-y-1">
            <p className="text-xs font-semibold text-[#B78428] dark:text-[#E3BF73]">
              مؤشر الالتزام اليومي
            </p>
            <p className="font-amiri text-lg sm:text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] leading-snug">
              {performance.levelLabel}
            </p>
            <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1] tabular-nums">
              سنن اليوم: {toArabicIndicDigits(completedSunnahCount)}/{toArabicIndicDigits(totalSunnahCount)}
              {qadaRemainingCount > 0 ? ` · قضاء متبقي: ${toArabicIndicDigits(qadaRemainingCount)}` : ''}
            </p>
          </div>
        </div>

        {/* Interactive Progress Bars */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {trackRows.map((row) => {
            const Icon = row.icon;
            return (
              <button
                key={row.id}
                type="button"
                onClick={row.onClick}
                className="text-right rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47]/50 dark:hover:border-[#2AD693]/50 p-4 space-y-2.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] min-w-0 truncate">
                    <Icon className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                    <span className="truncate">{row.label}</span>
                  </span>
                  <ArrowLeft className="w-3.5 h-3.5 text-[#495E55] dark:text-[#93ACA1] shrink-0" aria-hidden="true" />
                </div>

                <div className="h-2 rounded-full bg-[#D8E3DC] dark:bg-[#1A332A] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${row.barClass}`}
                    style={{ width: `${Math.max(4, row.pct)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-[11px] text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                  <span>{row.valueText}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0B5D47] dark:text-[#2AD693]">
                    {row.pct >= 100 && <CheckCircle2 className="w-3 h-3" aria-hidden="true" />}
                    <span>{toArabicIndicDigits(row.pct)}٪</span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
