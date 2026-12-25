export interface HijriDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..30
  monthNameAr: string;
}

export interface HijriCalendarDay {
  gregorianDate: Date;
  gregorianKey: string; // YYYY-MM-DD
  gregorianDay: number;
  gregorianMonthNameAr: string;
  gregorianYear: number;
  weekdayIndex: number; // 0=Sunday .. 6=Saturday
  weekdayAr: string;
  hijri: HijriDateParts;
  isToday: boolean;
  isWhiteDay: boolean; // 13, 14, 15
  isSunnahFastingDay: boolean; // Monday (1) or Thursday (4)
  occasionAr?: string;
}

export const HIJRI_MONTHS_AR = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الآخر',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
];

const GREGORIAN_MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const WEEKDAYS_AR_SHORT = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatGregorianKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/**
 * Deterministic astronomical Kuwaiti/Tabular fallback when Intl Islamic calendar is unavailable.
 */
function gregorianToHijriFallback(date: Date): HijriDateParts {
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();

  let m = month;
  let y = year;
  if (m < 3) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;
  if (y === 1582) {
    if (m > 10) b = -10;
    if (m === 10) {
      b = 0;
      if (day > 4) b = -10;
    }
  }
  const jd =
    Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524;
  const iyear = 10631 / 30;
  const epochastro = 1948084;
  const shift1 = 8.01 / 60;
  let z = jd - epochastro;
  const cyc = Math.floor(z / 10631);
  z -= 10631 * cyc;
  const j = Math.floor((z - shift1) / iyear);
  const iy = 30 * cyc + j;
  z -= Math.floor(j * iyear + shift1);
  let im = Math.floor((z + 28.5001) / 29.5);
  if (im === 13) im = 12;
  const id = Math.max(1, Math.min(30, Math.floor(z - Math.floor(29.5001 * im - 29))));
  return {
    year: iy,
    month: im,
    day: id,
    monthNameAr: HIJRI_MONTHS_AR[im - 1] ?? 'محرم',
  };
}

let cachedUmmAlQuraFmt: Intl.DateTimeFormat | null | undefined;

function getUmmAlQuraFormatter(): Intl.DateTimeFormat | null {
  if (cachedUmmAlQuraFmt !== undefined) return cachedUmmAlQuraFmt;
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = fmt.formatToParts(new Date(2025, 0, 1));
    const hasYear = parts.some((p) => p.type === 'year');
    cachedUmmAlQuraFmt = hasYear ? fmt : null;
  } catch {
    cachedUmmAlQuraFmt = null;
  }
  return cachedUmmAlQuraFmt;
}

/**
 * Computes Hijri date completely offline using Umm al-Qura calendar (with algorithmic fallback).
 */
export function getHijriDateParts(date: Date): HijriDateParts {
  const fmt = getUmmAlQuraFormatter();
  if (fmt) {
    try {
      const parts = fmt.formatToParts(date);
      const dayNum = Number(parts.find((p) => p.type === 'day')?.value ?? NaN);
      const monthNum = Number(parts.find((p) => p.type === 'month')?.value ?? NaN);
      const yearNum = Number(parts.find((p) => p.type === 'year')?.value ?? NaN);
      if (
        Number.isFinite(dayNum) &&
        Number.isFinite(monthNum) &&
        Number.isFinite(yearNum) &&
        monthNum >= 1 &&
        monthNum <= 12
      ) {
        return {
          year: yearNum,
          month: monthNum,
          day: dayNum,
          monthNameAr: HIJRI_MONTHS_AR[monthNum - 1] ?? 'محرم',
        };
      }
    } catch {
      // fall through to deterministic math fallback
    }
  }
  return gregorianToHijriFallback(date);
}

export function getIslamicOccasion(month: number, day: number): string | undefined {
  if (month === 1 && day === 1) return 'رأس السنة الهجرية';
  if (month === 1 && day === 9) return 'تاسوعاء';
  if (month === 1 && day === 10) return 'يوم عاشوراء (صيام سنة)';
  if (month === 7 && day === 27) return 'ذكرى الإسراء والمعراج';
  if (month === 8 && day === 15) return 'ليلة النصف من شعبان';
  if (month === 9 && day === 1) return 'غرة شهر رمضان المبارك';
  if (month === 9 && day >= 21 && day <= 29 && day % 2 === 1) return 'ليلة وترية (تحرّي ليلة القدر)';
  if (month === 10 && day === 1) return 'عيد الفطر المبارك';
  if (month === 12 && day >= 1 && day <= 8) return 'العشر الأوائل من ذي الحجة';
  if (month === 12 && day === 9) return 'يوم عرفة (صيام سنة)';
  if (month === 12 && day === 10) return 'عيد الأضحى المبارك';
  if (month === 12 && day >= 11 && day <= 13) return 'أيام التشريق';
  return undefined;
}

function approxGregorianFromHijri(hYear: number, hMonth: number, hDay: number): Date {
  // Kuwaity/Islamic epoch offset (~1948085 JD => ~354.367 days/year)
  const jd =
    Math.floor((11 * hYear + 3) / 30) +
    354 * hYear +
    30 * hMonth -
    Math.floor((hMonth - 1) / 2) +
    hDay +
    1948440 -
    385;
  const utcMs = (jd - 2440587.5) * 86400000;
  const d = new Date(utcMs);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
}

/**
 * Generates all 29 or 30 days of a given Hijri month & year (100% offline).
 */
export function buildHijriMonthGrid(targetYear: number, targetMonth: number): HijriCalendarDay[] {
  const today = new Date();
  const todayKey = formatGregorianKey(today);

  const anchor = approxGregorianFromHijri(targetYear, targetMonth, 15);
  const days: HijriCalendarDay[] = [];

  for (let offset = -32; offset <= 32; offset += 1) {
    const candidate = new Date(
      anchor.getFullYear(),
      anchor.getMonth(),
      anchor.getDate() + offset,
      12,
      0,
      0
    );
    const hijri = getHijriDateParts(candidate);
    if (hijri.year === targetYear && hijri.month === targetMonth) {
      const weekdayIndex = candidate.getDay();
      const gregorianKey = formatGregorianKey(candidate);
      days.push({
        gregorianDate: candidate,
        gregorianKey,
        gregorianDay: candidate.getDate(),
        gregorianMonthNameAr: GREGORIAN_MONTHS_AR[candidate.getMonth()] ?? '',
        gregorianYear: candidate.getFullYear(),
        weekdayIndex,
        weekdayAr: WEEKDAYS_AR_SHORT[weekdayIndex] ?? '',
        hijri,
        isToday: gregorianKey === todayKey,
        isWhiteDay: hijri.day === 13 || hijri.day === 14 || hijri.day === 15,
        isSunnahFastingDay: weekdayIndex === 1 || weekdayIndex === 4,
        occasionAr: getIslamicOccasion(hijri.month, hijri.day),
      });
    }
  }

  days.sort((a, b) => a.hijri.day - b.hijri.day);
  return days;
}

/**
 * Converts a specific Hijri (year, month, day) to exact Gregorian Date completely offline.
 */
export function hijriToGregorianDate(hYear: number, hMonth: number, hDay: number): Date | null {
  if (hYear < 1300 || hYear > 1600 || hMonth < 1 || hMonth > 12 || hDay < 1 || hDay > 30) {
    return null;
  }
  const monthDays = buildHijriMonthGrid(hYear, hMonth);
  const exact = monthDays.find((d) => d.hijri.day === hDay);
  if (exact) return exact.gregorianDate;
  return monthDays[monthDays.length - 1]?.gregorianDate ?? null;
}
