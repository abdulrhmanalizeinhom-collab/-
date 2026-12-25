import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { toArabicIndicDigits } from '../data/quranData';

export interface WeeklyDayStats {
  dateKey: string;
  weekdayShort: string;
  fullDateAr: string;
  isToday: boolean;
  prayersCount: number;
  adhkarCompleted: number;
  tasbihCount: number;
  consistencyPct: number;
}

interface WeeklyWorshipChartProps {
  daysData: WeeklyDayStats[];
  loading: boolean;
  isDark: boolean;
  onStartAdhkar: () => void;
  onOpenPrayers: () => void;
}

type ChartViewMode = 'bars' | 'trend';

interface TooltipPayloadItem {
  payload?: WeeklyDayStats;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}

const WorshipTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }
  const d = payload[0].payload;

  return (
    <div
      dir="rtl"
      className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] px-3.5 py-2.5 shadow-md text-xs space-y-1.5 min-w-[165px]"
    >
      <div className="font-semibold text-[#0E1D17] dark:text-[#EDF5F1] border-b border-[#D8E3DC] dark:border-[#1A332A] pb-1">
        {d.weekdayShort} · {d.fullDateAr}
      </div>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="text-[#495E55] dark:text-[#93ACA1]">الصلوات المكتوبة</span>
        <span className="font-semibold text-[#0B5D47] dark:text-[#2AD693]">
          {toArabicIndicDigits(d.prayersCount)} / ٥
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="text-[#495E55] dark:text-[#93ACA1]">الأذكار المنجزة</span>
        <span className="font-semibold text-[#B78428] dark:text-[#E3BF73]">
          {toArabicIndicDigits(d.adhkarCompleted)} ذِكر
        </span>
      </div>
      {d.tasbihCount > 0 && (
        <div className="flex items-center justify-between gap-4 tabular-nums">
          <span className="text-[#495E55] dark:text-[#93ACA1]">التسبيح اليومي</span>
          <span className="font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
            {toArabicIndicDigits(d.tasbihCount)}
          </span>
        </div>
      )}
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-[#D8E3DC] dark:border-[#1A332A] tabular-nums">
        <span className="text-[#495E55] dark:text-[#93ACA1]">مؤشر الالتزام</span>
        <span className="font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
          {toArabicIndicDigits(d.consistencyPct)}%
        </span>
      </div>
    </div>
  );
};

export const WeeklyWorshipChart: React.FC<WeeklyWorshipChartProps> = ({
  daysData,
  loading,
  isDark,
  onStartAdhkar,
  onOpenPrayers,
}) => {
  const [chartMode, setChartMode] = useState<ChartViewMode>('bars');

  const summary = useMemo(() => {
    const totalPrayers = daysData.reduce((acc, d) => acc + d.prayersCount, 0);
    const totalAdhkar = daysData.reduce((acc, d) => acc + d.adhkarCompleted, 0);
    const fullPrayerDays = daysData.filter((d) => d.prayersCount >= 5).length;
    const avgConsistency =
      daysData.length > 0
        ? Math.round(daysData.reduce((acc, d) => acc + d.consistencyPct, 0) / daysData.length)
        : 0;
    const today = daysData[daysData.length - 1];
    return {
      totalPrayers,
      totalAdhkar,
      fullPrayerDays,
      avgConsistency,
      todayPrayers: today?.prayersCount ?? 0,
      todayAdhkar: today?.adhkarCompleted ?? 0,
      isEmpty: totalPrayers === 0 && totalAdhkar === 0,
    };
  }, [daysData]);

  const colors = useMemo(
    () => ({
      prayers: isDark ? '#2AD693' : '#0B5D47',
      adhkar: isDark ? '#E3BF73' : '#B78428',
      grid: isDark ? '#1A332A' : '#D8E3DC',
      axisText: isDark ? '#93ACA1' : '#495E55',
    }),
    [isDark]
  );

  return (
    <section
      aria-labelledby="weekly-worship-heading"
      className="rounded-2xl glass-surface border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] p-4 sm:p-8 space-y-5 sm:space-y-6"
    >
      {/* Header + View Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div>
          <p className="text-xs font-medium text-[#B78428] dark:text-[#E3BF73]">
            لوحة المتابعة الأسبوعية · آخر ٧ أيام
          </p>
          <h2
            id="weekly-worship-heading"
            className="font-amiri text-xl sm:text-[28px] font-bold text-[#0E1D17] dark:text-[#EDF5F1] mt-0.5"
          >
            ملخص إنجازات العبادات الأسبوعي
          </h2>
        </div>

        <div className="w-full sm:w-auto grid grid-cols-2 gap-1 p-1 bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] rounded-xl">
          <button
            type="button"
            onClick={() => setChartMode('bars')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              chartMode === 'bars'
                ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>الصلوات والأذكار</span>
          </button>
          <button
            type="button"
            onClick={() => setChartMode('trend')}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              chartMode === 'trend'
                ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>منحنى الالتزام</span>
          </button>
        </div>
      </div>

      {/* 4-Column Weekly KPI Strip separated cleanly by hairline dividers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-4 border-y border-[#D8E3DC] dark:border-[#1A332A]">
        <div>
          <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">الصلوات المفروضة (٧ أيام)</p>
          <p className="mt-1 text-2xl font-semibold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
            {toArabicIndicDigits(summary.totalPrayers)}{' '}
            <span className="text-sm font-normal text-[#495E55] dark:text-[#93ACA1]">/ ٣٥</span>
          </p>
        </div>

        <div>
          <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">الأذكار المنجزة (٧ أيام)</p>
          <p className="mt-1 text-2xl font-semibold text-[#B78428] dark:text-[#E3BF73] tabular-nums">
            {toArabicIndicDigits(summary.totalAdhkar)}{' '}
            <span className="text-sm font-normal text-[#495E55] dark:text-[#93ACA1]">ذِكر</span>
          </p>
        </div>

        <div>
          <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">أيام إتمام الصلوات الخمس</p>
          <p className="mt-1 text-2xl font-semibold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {toArabicIndicDigits(summary.fullPrayerDays)}{' '}
            <span className="text-sm font-normal text-[#495E55] dark:text-[#93ACA1]">/ ٧ أيام</span>
          </p>
        </div>

        <div>
          <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">معدل الالتزام الأسبوعي</p>
          <p className="mt-1 text-2xl font-semibold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {toArabicIndicDigits(summary.avgConsistency)}%
          </p>
        </div>
      </div>

      {/* Chart Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#495E55] dark:text-[#93ACA1]">
        <div className="flex flex-wrap items-center gap-5">
          {chartMode === 'bars' ? (
            <>
              <span className="inline-flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: colors.prayers }}
                  aria-hidden="true"
                />
                <span>الصلوات المفروضة (من ٥)</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: colors.adhkar }}
                  aria-hidden="true"
                />
                <span>الأذكار المنجزة يومياً</span>
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-sm inline-block"
                style={{ backgroundColor: colors.prayers }}
                aria-hidden="true"
              />
              <span>نسبة الالتزام اليومي بالصلوات والأذكار (%)</span>
            </span>
          )}
        </div>
        <span className="tabular-nums">
          إنجاز اليوم: {toArabicIndicDigits(summary.todayPrayers)} صلوات ·{' '}
          {toArabicIndicDigits(summary.todayAdhkar)} ذِكر
        </span>
      </div>

      {/* Recharts Canvas */}
      {loading ? (
        <div
          aria-label="جاري تحميل الرسم البياني الأسبوعي"
          className="h-[215px] sm:h-[250px] w-full rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] animate-pulse"
        />
      ) : (
        <div dir="ltr" className="w-full h-[215px] sm:h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'bars' ? (
              <BarChart
                data={daysData}
                margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
                barGap={4}
              >
                <CartesianGrid
                  stroke={colors.grid}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="weekdayShort"
                  tick={{ fill: colors.axisText, fontSize: 12 }}
                  axisLine={{ stroke: colors.grid }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="prayers"
                  domain={[0, 5]}
                  ticks={[0, 1, 2, 3, 4, 5]}
                  allowDecimals={false}
                  tick={{ fill: colors.axisText, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="adhkar"
                  orientation="right"
                  allowDecimals={false}
                  tick={{ fill: colors.adhkar, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(52,211,153,0.06)' : 'rgba(17,94,70,0.05)' }}
                  content={<WorshipTooltip />}
                />
                <Bar
                  yAxisId="prayers"
                  dataKey="prayersCount"
                  name="الصلوات"
                  fill={colors.prayers}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  yAxisId="adhkar"
                  dataKey="adhkarCompleted"
                  name="الأذكار"
                  fill={colors.adhkar}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            ) : (
              <AreaChart
                data={daysData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="worshipAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={colors.prayers} stopOpacity={0.32} />
                    <stop offset="95%" stopColor={colors.prayers} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke={colors.grid}
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="weekdayShort"
                  tick={{ fill: colors.axisText, fontSize: 12 }}
                  axisLine={{ stroke: colors.grid }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: colors.axisText, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<WorshipTooltip />} />
                <Area
                  type="monotone"
                  dataKey="consistencyPct"
                  name="مؤشر الالتزام"
                  stroke={colors.prayers}
                  strokeWidth={2.5}
                  fill="url(#worshipAreaFill)"
                  activeDot={{ r: 5, fill: colors.prayers }}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      {/* Helpful Empty State Guidance when no worship activity logged yet */}
      {!loading && summary.isEmpty && (
        <div className="pt-4 border-t border-[#D8E3DC] dark:border-[#1A332A] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1]">
            سجّل أولى صلواتك بالأعلى أو اقرأ وردك من الأذكار ليظهر تطور عباداتك الأسبوعي مباشرة في الرسم البياني.
          </p>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={onStartAdhkar}
              className="min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs font-medium whitespace-nowrap transition-colors text-center"
            >
              ابدأ أذكار اليوم
            </button>
            <button
              type="button"
              onClick={onOpenPrayers}
              className="min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] whitespace-nowrap transition-colors text-center"
            >
              عرض جدول الصلوات
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
