import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MoonStar,
  Sparkles,
} from 'lucide-react';
import {
  HIJRI_MONTHS_AR,
  HijriCalendarDay,
  WEEKDAYS_AR_SHORT,
  buildHijriMonthGrid,
  getHijriDateParts,
  hijriToGregorianDate,
} from '../utils/hijriCalendar';
import { toArabicIndicDigits } from '../data/quranData';

export const HijriCalendarPanel: React.FC = () => {
  const initialToday = useMemo(() => getHijriDateParts(new Date()), []);
  const [viewYear, setViewYear] = useState(initialToday.year);
  const [viewMonth, setViewMonth] = useState(initialToday.month);
  const [selectedDay, setSelectedDay] = useState<HijriCalendarDay | null>(null);

  // Offline Hijri <-> Gregorian converter state
  const [gregInput, setGregInput] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [convHYear, setConvHYear] = useState(initialToday.year);
  const [convHMonth, setConvHMonth] = useState(initialToday.month);
  const [convHDay, setConvHDay] = useState(initialToday.day);

  const monthDays = useMemo(
    () => buildHijriMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const activeSelectedDay = useMemo(() => {
    if (
      selectedDay &&
      selectedDay.hijri.year === viewYear &&
      selectedDay.hijri.month === viewMonth
    ) {
      return selectedDay;
    }
    return monthDays.find((d) => d.isToday) ?? monthDays[0] ?? null;
  }, [selectedDay, monthDays, viewYear, viewMonth]);

  const leadingEmptyCells = monthDays[0]?.weekdayIndex ?? 0;

  const monthOccasions = useMemo(
    () => monthDays.filter((d) => Boolean(d.occasionAr)),
    [monthDays]
  );

  const stepMonth = (delta: number) => {
    let nextM = viewMonth + delta;
    let nextY = viewYear;
    if (nextM > 12) {
      nextM = 1;
      nextY += 1;
    } else if (nextM < 1) {
      nextM = 12;
      nextY -= 1;
    }
    setViewMonth(nextM);
    setViewYear(nextY);
    setSelectedDay(null);
  };

  const jumpToToday = () => {
    const todayHijri = getHijriDateParts(new Date());
    setViewYear(todayHijri.year);
    setViewMonth(todayHijri.month);
    setSelectedDay(null);
  };

  const convertedFromGregorian = useMemo(() => {
    const parsed = new Date(`${gregInput}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) return null;
    return {
      hijri: getHijriDateParts(parsed),
      weekdayAr: WEEKDAYS_AR_SHORT[parsed.getDay()] ?? '',
    };
  }, [gregInput]);

  const convertedFromHijri = useMemo(() => {
    const greg = hijriToGregorianDate(convHYear, convHMonth, convHDay);
    if (!greg) return null;
    return {
      date: greg,
      labelAr: `${WEEKDAYS_AR_SHORT[greg.getDay()] ?? ''}، ${greg.toLocaleDateString('ar-EG', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })}`,
    };
  }, [convHYear, convHMonth, convHDay]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Hijri Calendar Grid */}
        <section className="lg:col-span-8 glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
            <div>
              <p className="text-xs font-semibold text-[#B78428] dark:text-[#E3BF73]">
                التقويم الهجري · يعمل ١٠٠٪ بدون نت
              </p>
              <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] mt-0.5 tabular-nums">
                {HIJRI_MONTHS_AR[viewMonth - 1]} {toArabicIndicDigits(viewYear)} هـ
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={jumpToToday}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] whitespace-nowrap"
              >
                اليوم
              </button>
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                aria-label="الشهر الهجري السابق"
                className="w-10 h-10 min-h-[40px] min-w-[40px] rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center justify-center text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47]"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => stepMonth(1)}
                aria-label="الشهر الهجري التالي"
                className="w-10 h-10 min-h-[40px] min-w-[40px] rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center justify-center text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47]"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS_AR_SHORT.map((wd) => (
              <div
                key={wd}
                className="py-1.5 text-[11px] sm:text-xs font-bold text-[#495E55] dark:text-[#93ACA1]"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Days Matrix */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {Array.from({ length: leadingEmptyCells }).map((_, idx) => (
              <div key={`empty-${idx}`} aria-hidden="true" className="min-h-[56px] sm:min-h-[68px]" />
            ))}

            {monthDays.map((day) => {
              const isSelected = activeSelectedDay?.gregorianKey === day.gregorianKey;
              return (
                <button
                  key={day.gregorianKey}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`relative min-h-[56px] sm:min-h-[68px] p-1.5 sm:p-2 rounded-xl border flex flex-col items-center justify-between transition-all active:scale-95 tabular-nums ${
                    day.isToday
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D] shadow-sm'
                      : isSelected
                      ? 'bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 border-[#0B5D47] dark:border-[#2AD693] text-[#0E1D17] dark:text-[#EDF5F1]'
                      : day.isWhiteDay
                      ? 'bg-[#B78428]/10 dark:bg-[#E3BF73]/12 border-[#B78428]/35 dark:border-[#E3BF73]/35 text-[#0E1D17] dark:text-[#EDF5F1]'
                      : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#1A332A] text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47]/50'
                  }`}
                >
                  <span className="text-sm sm:text-base font-bold leading-none">
                    {toArabicIndicDigits(day.hijri.day)}
                  </span>

                  <span
                    className={`text-[10px] leading-none ${
                      day.isToday
                        ? 'text-white/85 dark:text-[#06110D]/80'
                        : 'text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {day.gregorianDay} {day.gregorianMonthNameAr.slice(0, 6)}
                  </span>

                  {(day.isWhiteDay || day.isSunnahFastingDay || day.occasionAr) && (
                    <span
                      className={`text-[9px] font-bold leading-none truncate max-w-full ${
                        day.isToday
                          ? 'text-white dark:text-[#06110D]'
                          : day.occasionAr || day.isWhiteDay
                          ? 'text-[#B78428] dark:text-[#E3BF73]'
                          : 'text-[#0B5D47] dark:text-[#2AD693]'
                      }`}
                    >
                      {day.occasionAr ? 'مناسبة' : day.isWhiteDay ? 'أبيض' : 'صيام'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A] flex flex-wrap items-center gap-4 text-xs text-[#495E55] dark:text-[#93ACA1]">
            <span>اليوم الحالي: مميّز بالأخضر</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#B78428] dark:text-[#E3BF73] font-medium">
              الأيام البيض (١٣، ١٤، ١٥)
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-[#0B5D47] dark:text-[#2AD693] font-medium">
              صيام الاثنين والخميس
            </span>
          </div>
        </section>

        {/* Side Column: Selected Day + Islamic Occasions + Date Converter */}
        <div className="lg:col-span-4 space-y-5">
          {activeSelectedDay && (
            <div className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#B78428] dark:text-[#E3BF73]">
                  تفاصيل اليوم المختار
                </span>
                <MoonStar className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
              </div>

              <div className="space-y-1">
                <h3 className="font-amiri text-2xl font-bold text-[#0B5D47] dark:text-[#2AD693]">
                  {activeSelectedDay.weekdayAr}، {toArabicIndicDigits(activeSelectedDay.hijri.day)}{' '}
                  {activeSelectedDay.hijri.monthNameAr} {toArabicIndicDigits(activeSelectedDay.hijri.year)} هـ
                </h3>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                  الموافق {activeSelectedDay.gregorianDay} {activeSelectedDay.gregorianMonthNameAr}{' '}
                  {activeSelectedDay.gregorianYear} م
                </p>
              </div>

              {(activeSelectedDay.isWhiteDay ||
                activeSelectedDay.isSunnahFastingDay ||
                activeSelectedDay.occasionAr) && (
                <div className="rounded-xl border border-[#0B5D47]/25 dark:border-[#2AD693]/25 bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 p-3 space-y-1 text-xs">
                  {activeSelectedDay.occasionAr && (
                    <p className="font-bold text-[#B78428] dark:text-[#E3BF73]">
                      {activeSelectedDay.occasionAr}
                    </p>
                  )}
                  {activeSelectedDay.isWhiteDay && (
                    <p className="font-semibold text-[#0B5D47] dark:text-[#2AD693]">
                      من الأيام البيض — يُستحب صيامه
                    </p>
                  )}
                  {activeSelectedDay.isSunnahFastingDay && (
                    <p className="text-[#495E55] dark:text-[#93ACA1]">
                      تُعرض فيه الأعمال — يستحب صيام {activeSelectedDay.weekdayAr}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Monthly Occasions */}
          <div className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
              <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                مناسبات {HIJRI_MONTHS_AR[viewMonth - 1]}
              </h3>
            </div>

            {monthOccasions.length === 0 ? (
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                أبرز سنن هذا الشهر: صيام الأيام البيض (١٣، ١٤، ١٥ هـ) وصيام يومي الاثنين والخميس.
              </p>
            ) : (
              <ul className="space-y-2">
                {monthOccasions.slice(0, 6).map((occ) => (
                  <li key={occ.gregorianKey}>
                    <button
                      type="button"
                      onClick={() => setSelectedDay(occ)}
                      className="w-full text-right px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47] flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                        {occ.occasionAr}
                      </span>
                      <span className="text-[#0B5D47] dark:text-[#2AD693] font-bold tabular-nums shrink-0">
                        {toArabicIndicDigits(occ.hijri.day)} {occ.hijri.monthNameAr}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Offline Date Converter */}
          <div className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
              <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                محوّل التاريخ (بدون نت)
              </h3>
            </div>

            {/* Gregorian -> Hijri */}
            <div className="space-y-1.5">
              <label
                htmlFor="conv-greg-input"
                className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]"
              >
                من ميلادي إلى هجري
              </label>
              <input
                id="conv-greg-input"
                type="date"
                value={gregInput}
                onChange={(e) => setGregInput(e.target.value)}
                className="w-full min-h-[42px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-xs sm:text-sm tabular-nums"
              />
              {convertedFromGregorian && (
                <p className="text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] pt-1">
                  {convertedFromGregorian.weekdayAr}،{' '}
                  {toArabicIndicDigits(convertedFromGregorian.hijri.day)}{' '}
                  {convertedFromGregorian.hijri.monthNameAr}{' '}
                  {toArabicIndicDigits(convertedFromGregorian.hijri.year)} هـ
                </p>
              )}
            </div>

            {/* Hijri -> Gregorian */}
            <div className="pt-3 border-t border-[#D8E3DC] dark:border-[#1A332A] space-y-2">
              <span className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                من هجري إلى ميلادي
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={convHDay}
                  onChange={(e) => setConvHDay(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  aria-label="اليوم الهجري"
                  className="min-h-[40px] px-2 py-1 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-xs text-center tabular-nums"
                />
                <select
                  value={convHMonth}
                  onChange={(e) => setConvHMonth(Number(e.target.value))}
                  aria-label="الشهر الهجري"
                  className="min-h-[40px] px-2 py-1 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-xs"
                >
                  {HIJRI_MONTHS_AR.map((mName, idx) => (
                    <option key={mName} value={idx + 1}>
                      {mName}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1350}
                  max={1550}
                  value={convHYear}
                  onChange={(e) => setConvHYear(Number(e.target.value) || initialToday.year)}
                  aria-label="السنة الهجرية"
                  className="min-h-[40px] px-2 py-1 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-xs text-center tabular-nums"
                />
              </div>
              {convertedFromHijri && (
                <p className="text-xs font-bold text-[#B78428] dark:text-[#E3BF73] flex items-center gap-1.5 pt-1">
                  <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{convertedFromHijri.labelAr}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
