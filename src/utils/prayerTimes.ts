export type CalculationMethodId = 'UmmAlQura' | 'Egypt' | 'MWL' | 'ISNA' | 'Karachi';
export type AsrSchool = 'Standard' | 'Hanafi';

export interface CalculationMethod {
  id: CalculationMethodId;
  nameAr: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaMinutes?: number;
}

export const CALCULATION_METHODS: Record<CalculationMethodId, CalculationMethod> = {
  UmmAlQura: {
    id: 'UmmAlQura',
    nameAr: 'أم القرى (مكة المكرمة)',
    fajrAngle: 18.5,
    ishaMinutes: 90,
  },
  Egypt: {
    id: 'Egypt',
    nameAr: 'الهيئة المصرية العامة للمساحة',
    fajrAngle: 19.5,
    ishaAngle: 17.5,
  },
  MWL: {
    id: 'MWL',
    nameAr: 'رابطة العالم الإسلامي',
    fajrAngle: 18,
    ishaAngle: 17,
  },
  ISNA: {
    id: 'ISNA',
    nameAr: 'أمريكا الشمالية (ISNA)',
    fajrAngle: 15,
    ishaAngle: 15,
  },
  Karachi: {
    id: 'Karachi',
    nameAr: 'جامعة العلوم الإسلامية (كراتشي)',
    fajrAngle: 18,
    ishaAngle: 18,
  },
};

export interface CityLocation {
  id: string;
  nameAr: string;
  countryAr: string;
  lat: number;
  lng: number;
  timeZone: string;
  defaultMethod: CalculationMethodId;
}

export const CITIES: CityLocation[] = [
  { id: 'makkah', nameAr: 'مكة المكرمة', countryAr: 'المملكة العربية السعودية', lat: 21.4225, lng: 39.8262, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'madinah', nameAr: 'المدينة المنورة', countryAr: 'المملكة العربية السعودية', lat: 24.4672, lng: 39.6112, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'riyadh', nameAr: 'الرياض', countryAr: 'المملكة العربية السعودية', lat: 24.7136, lng: 46.6753, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'cairo', nameAr: 'القاهرة', countryAr: 'مصر', lat: 30.0444, lng: 31.2357, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'alexandria', nameAr: 'الإسكندرية', countryAr: 'مصر', lat: 31.2001, lng: 29.9187, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'jerusalem', nameAr: 'القدس الشريف', countryAr: 'فلسطين', lat: 31.7683, lng: 35.2137, timeZone: 'Asia/Jerusalem', defaultMethod: 'MWL' },
  { id: 'amman', nameAr: 'عمّان', countryAr: 'الأردن', lat: 31.9454, lng: 35.9284, timeZone: 'Asia/Amman', defaultMethod: 'MWL' },
  { id: 'dubai', nameAr: 'دبي', countryAr: 'الإمارات العربية المتحدة', lat: 25.2048, lng: 55.2708, timeZone: 'Asia/Dubai', defaultMethod: 'UmmAlQura' },
  { id: 'doha', nameAr: 'الدوحة', countryAr: 'قطر', lat: 25.2854, lng: 51.531, timeZone: 'Asia/Qatar', defaultMethod: 'UmmAlQura' },
  { id: 'kuwait', nameAr: 'مدينة الكويت', countryAr: 'الكويت', lat: 29.3759, lng: 47.9774, timeZone: 'Asia/Kuwait', defaultMethod: 'UmmAlQura' },
  { id: 'beirut', nameAr: 'بيروت', countryAr: 'لبنان', lat: 33.8938, lng: 35.5018, timeZone: 'Asia/Beirut', defaultMethod: 'MWL' },
  { id: 'damascus', nameAr: 'دمشق', countryAr: 'سوريا', lat: 33.5138, lng: 36.2765, timeZone: 'Asia/Damascus', defaultMethod: 'MWL' },
  { id: 'baghdad', nameAr: 'بغداد', countryAr: 'العراق', lat: 33.3152, lng: 44.3661, timeZone: 'Asia/Baghdad', defaultMethod: 'MWL' },
  { id: 'tunis', nameAr: 'تونس', countryAr: 'تونس', lat: 36.8065, lng: 10.1815, timeZone: 'Africa/Tunis', defaultMethod: 'MWL' },
  { id: 'algiers', nameAr: 'الجزائر', countryAr: 'الجزائر', lat: 36.7538, lng: 3.0588, timeZone: 'Africa/Algiers', defaultMethod: 'MWL' },
  { id: 'rabat', nameAr: 'الرباط', countryAr: 'المغرب', lat: 34.0209, lng: -6.8416, timeZone: 'Africa/Casablanca', defaultMethod: 'MWL' },
  { id: 'istanbul', nameAr: 'إسطنبول', countryAr: 'تركيا', lat: 41.0082, lng: 28.9784, timeZone: 'Europe/Istanbul', defaultMethod: 'MWL' },
  { id: 'london', nameAr: 'لندن', countryAr: 'المملكة المتحدة', lat: 51.5072, lng: -0.1276, timeZone: 'Europe/London', defaultMethod: 'MWL' },
];

export interface PrayerTimesResult {
  fajr: number;    // fractional hours in city local time [0..24)
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
  midnight: number;
  lastThird: number;
}

export type PrayerKey = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface PrayerItem {
  key: PrayerKey;
  nameAr: string;
  timeHours: number;
  formattedTime: string;
  isObligatory: boolean;
}

const dtr = (d: number) => (d * Math.PI) / 180;
const rtd = (r: number) => (r * 180) / Math.PI;
const dsin = (d: number) => Math.sin(dtr(d));
const dcos = (d: number) => Math.cos(dtr(d));
const dtan = (d: number) => Math.tan(dtr(d));
const darcsin = (x: number) => rtd(Math.asin(Math.max(-1, Math.min(1, x))));
const darccos = (x: number) => rtd(Math.acos(Math.max(-1, Math.min(1, x))));
const darctan2 = (y: number, x: number) => rtd(Math.atan2(y, x));
const darccot = (x: number) => rtd(Math.atan(1 / x));

const fix = (a: number, b: number) => {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return 0;
  const res = a - b * Math.floor(a / b);
  return res < 0 ? res + b : res;
};
const fixAngle = (a: number) => fix(a, 360);
const fixHour = (h: number) => fix(h, 24);

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
}

/**
 * High-precision solar declination (degrees) & equation of time (hours)
 * based on Jean Meeus, Astronomical Algorithms (Chapter 25).
 */
function sunPosition(jd: number): { decl: number; eqt: number } {
  const t = (jd - 2451545.0) / 36525.0;
  const l0 = fixAngle(280.46646 + 36000.76983 * t + 0.0003032 * t * t);
  const m = fixAngle(357.52911 + 35999.05029 * t - 0.0001537 * t * t);
  const e = 0.016708634 - 0.000042037 * t - 0.0000001267 * t * t;
  const c =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * dsin(m) +
    (0.019993 - 0.000101 * t) * dsin(2 * m) +
    0.000289 * dsin(3 * m);
  const trueLong = l0 + c;
  const omega = 125.04 - 1934.136 * t;
  const lambda = trueLong - 0.00569 - 0.00478 * dsin(omega);
  const eps0 =
    23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * dcos(omega);
  const decl = darcsin(dsin(eps) * dsin(lambda));
  const y = Math.tan(dtr(eps / 2)) ** 2;
  const eqtRad =
    y * dsin(2 * l0) -
    2 * e * dsin(m) +
    4 * e * y * dsin(m) * dcos(2 * l0) -
    0.5 * y * y * dsin(4 * l0) -
    1.25 * e * e * dsin(2 * m);
  const eqt = (4 * rtd(eqtRad)) / 60; // in hours
  return { decl, eqt };
}

export function getTimeZoneOffsetHours(date: Date, timeZone: string): number {
  try {
    const parts = getCityDateParts(date, timeZone);
    const asUtcMs = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hours,
      parts.minutes,
      parts.seconds
    );
    const actualUtcMs = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds()
    );
    return (asUtcMs - actualUtcMs) / 3600000;
  } catch {
    return -date.getTimezoneOffset() / 60;
  }
}

export function getCityDateParts(date: Date, timeZone: string): { year: number; month: number; day: number; hours: number; minutes: number; seconds: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
    }).formatToParts(date);

    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    let h = get('hour');
    if (h === 24) h = 0;
    return {
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hours: h,
      minutes: get('minute'),
      seconds: get('second'),
    };
  } catch {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hours: date.getHours(),
      minutes: date.getMinutes(),
      seconds: date.getSeconds(),
    };
  }
}

/**
 * Converts a local wall-clock time (seconds from midnight on year/month/day in timeZone)
 * to an exact UTC epoch timestamp in milliseconds (DST-accurate).
 */
export function getCityWallTimeUtcMs(
  year: number,
  month: number,
  day: number,
  secondsFromMidnight: number,
  timeZone: string
): number {
  const approxUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0) + secondsFromMidnight * 1000;
  const offsetHours1 = getTimeZoneOffsetHours(new Date(approxUtcMs), timeZone);
  const candidateMs = approxUtcMs - offsetHours1 * 3600_000;
  const offsetHours2 = getTimeZoneOffsetHours(new Date(candidateMs), timeZone);
  return approxUtcMs - offsetHours2 * 3600_000;
}

export function computePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  timeZone: string,
  methodId: CalculationMethodId = 'UmmAlQura',
  asrSchool: AsrSchool = 'Standard'
): PrayerTimesResult {
  const safeDate = date instanceof Date && Number.isFinite(date.getTime()) ? date : new Date();
  // Clamp extreme polar latitudes gently so trigonometric denominator never hits zero
  const safeLat = Math.max(-66, Math.min(66, Number.isFinite(lat) ? lat : 21.4225));
  const safeLng = Math.max(-180, Math.min(180, Number.isFinite(lng) ? lng : 39.8262));
  const { year, month, day } = getCityDateParts(safeDate, timeZone);
  const tzOffset = getTimeZoneOffsetHours(safeDate, timeZone);
  const jd = julianDate(year, month, day) - safeLng / (15 * 24);
  const method = CALCULATION_METHODS[methodId] ?? CALCULATION_METHODS.MWL;

  const computeMidDay = (timeFraction: number) => {
    const { eqt } = sunPosition(jd + timeFraction);
    return fixHour(12 - eqt);
  };

  const sunAngleTime = (angle: number, timeFraction: number, ccw: boolean): number => {
    const { decl } = sunPosition(jd + timeFraction);
    const noon = computeMidDay(timeFraction);
    const num = -dsin(angle) - dsin(decl) * dsin(safeLat);
    const den = dcos(decl) * dcos(safeLat);
    const safeDen = Math.abs(den) < 1e-6 ? 1e-6 : den;
    const cosVal = Math.max(-0.999, Math.min(0.999, num / safeDen));
    const t = darccos(cosVal) / 15;
    return noon + (ccw ? -t : t);
  };

  const asrTime = (factor: number, timeFraction: number): number => {
    const { decl } = sunPosition(jd + timeFraction);
    const angle = -darccot(factor + dtan(Math.abs(safeLat - decl)));
    return sunAngleTime(angle, timeFraction, false);
  };

  // Iterative refinement in local solar hours (3 passes -> sub-second convergence)
  let fajr = 5;
  let sunrise = 6;
  let dhuhr = 12;
  let asr = 15;
  let maghrib = 18;
  let isha = 19.5;

  for (let i = 0; i < 3; i++) {
    fajr = sunAngleTime(method.fajrAngle, fajr / 24, true);
    sunrise = sunAngleTime(0.8333, sunrise / 24, true);
    dhuhr = computeMidDay(dhuhr / 24);
    asr = asrTime(asrSchool === 'Hanafi' ? 2 : 1, asr / 24);
    maghrib = sunAngleTime(0.8333, maghrib / 24, false);
    if (method.ishaMinutes) {
      isha = maghrib + method.ishaMinutes / 60;
    } else {
      isha = sunAngleTime(method.ishaAngle ?? 17, isha / 24, false);
    }
  }

  const shift = tzOffset - safeLng / 15;
  const f = fixHour(fajr + shift);
  const sr = fixHour(sunrise + shift);
  const dh = fixHour(dhuhr + shift);
  const as = fixHour(asr + shift);
  const mg = fixHour(maghrib + shift);
  const is = fixHour(isha + shift);

  // Night duration from Maghrib to next Fajr
  const nightDuration = fixHour(f - mg);
  const midnight = fixHour(mg + nightDuration / 2);
  const lastThird = fixHour(f - nightDuration / 3);

  return {
    fajr: f,
    sunrise: sr,
    dhuhr: dh,
    asr: as,
    maghrib: mg,
    isha: is,
    midnight,
    lastThird,
  };
}

export type PrayerOffsets = Partial<Record<PrayerKey, number>>;
const PRAYER_OFFSETS_STORAGE_KEY = 'alhamdulillah_prayer_offsets_v1';
const VALID_PRAYER_KEYS: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];

export function sanitizePrayerOffsets(raw: unknown): PrayerOffsets {
  if (!raw || typeof raw !== 'object') return {};
  const out: PrayerOffsets = {};
  const obj = raw as Record<string, unknown>;
  for (const key of VALID_PRAYER_KEYS) {
    const val = Number(obj[key]);
    if (Number.isFinite(val) && val !== 0) {
      out[key] = Math.max(-60, Math.min(60, Math.round(val)));
    }
  }
  return out;
}

export function loadPrayerOffsets(): PrayerOffsets {
  try {
    const raw = localStorage.getItem(PRAYER_OFFSETS_STORAGE_KEY);
    if (raw) return sanitizePrayerOffsets(JSON.parse(raw));
  } catch {
    // ignore
  }
  return {};
}

export function savePrayerOffsets(offsets: PrayerOffsets): PrayerOffsets {
  const clean = sanitizePrayerOffsets(offsets);
  try {
    localStorage.setItem(PRAYER_OFFSETS_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore
  }
  return clean;
}

export function applyPrayerOffsets(
  res: PrayerTimesResult,
  offsets?: PrayerOffsets
): PrayerTimesResult {
  if (!offsets) return res;
  const shift = (hours: number, mins?: number) =>
    mins && Number.isFinite(mins) ? fixHour(hours + mins / 60) : hours;
  const f = shift(res.fajr, offsets.fajr);
  const sr = shift(res.sunrise, offsets.sunrise);
  const dh = shift(res.dhuhr, offsets.dhuhr);
  const as = shift(res.asr, offsets.asr);
  const mg = shift(res.maghrib, offsets.maghrib);
  const is = shift(res.isha, offsets.isha);
  const nightDuration = fixHour(f - mg);
  return {
    fajr: f,
    sunrise: sr,
    dhuhr: dh,
    asr: as,
    maghrib: mg,
    isha: is,
    midnight: fixHour(mg + nightDuration / 2),
    lastThird: fixHour(f - nightDuration / 3),
  };
}

export function getPrayerRoundedMinuteOfDay(hours: number): number {
  return Math.round(fixHour(hours) * 60) % (24 * 60);
}

export function getPrayerTargetSeconds(hours: number): number {
  return getPrayerRoundedMinuteOfDay(hours) * 60;
}

export function formatPrayerHour(hours: number): string {
  const totalMinutes = getPrayerRoundedMinuteOfDay(hours);
  const h24 = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const period = h24 >= 12 ? 'م' : 'ص';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

export function toPrayerItems(res: PrayerTimesResult): PrayerItem[] {
  return [
    { key: 'fajr', nameAr: 'الفجر', timeHours: res.fajr, formattedTime: formatPrayerHour(res.fajr), isObligatory: true },
    { key: 'sunrise', nameAr: 'الشروق', timeHours: res.sunrise, formattedTime: formatPrayerHour(res.sunrise), isObligatory: false },
    { key: 'dhuhr', nameAr: 'الظهر', timeHours: res.dhuhr, formattedTime: formatPrayerHour(res.dhuhr), isObligatory: true },
    { key: 'asr', nameAr: 'العصر', timeHours: res.asr, formattedTime: formatPrayerHour(res.asr), isObligatory: true },
    { key: 'maghrib', nameAr: 'المغرب', timeHours: res.maghrib, formattedTime: formatPrayerHour(res.maghrib), isObligatory: true },
    { key: 'isha', nameAr: 'العشاء', timeHours: res.isha, formattedTime: formatPrayerHour(res.isha), isObligatory: true },
  ];
}

export function getNextPrayerInfo(
  now: Date,
  timeZone: string,
  items: PrayerItem[]
): { next: PrayerItem; currentKey: PrayerKey; remainingSeconds: number } {
  const parts = getCityDateParts(now, timeZone);
  const nowSeconds = parts.hours * 3600 + parts.minutes * 60 + parts.seconds;

  for (let i = 0; i < items.length; i++) {
    const itemSec = getPrayerTargetSeconds(items[i].timeHours);
    if (itemSec > nowSeconds) {
      const prevIdx = i === 0 ? items.length - 1 : i - 1;
      return {
        next: items[i],
        currentKey: items[prevIdx].key,
        remainingSeconds: itemSec - nowSeconds,
      };
    }
  }

  // After Isha -> next is Fajr tomorrow
  const fajrSec = getPrayerTargetSeconds(items[0].timeHours) + 24 * 3600;
  return {
    next: items[0],
    currentKey: 'isha',
    remainingSeconds: fajrSec - nowSeconds,
  };
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getFormattedDates(date: Date, timeZone: string): {
  hijri: string;
  gregorian: string;
  weekday: string;
  dateKey: string;
} {
  const parts = getCityDateParts(date, timeZone);
  const dateKey = `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;

  let hijri = '';
  try {
    hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      timeZone,
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    hijri = '';
  }

  const gregorian = new Intl.DateTimeFormat('ar-EG', {
    timeZone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);

  const weekday = new Intl.DateTimeFormat('ar-EG', {
    timeZone,
    weekday: 'long',
  }).format(date);

  return { hijri, gregorian, weekday, dateKey };
}

export interface CalendarDayMeta {
  dateKey: string;
  weekdayShort: string;
  fullDateAr: string;
  isToday: boolean;
}

export function getRecentDaysWindow(
  now: Date,
  timeZone: string,
  daysCount = 7
): CalendarDayMeta[] {
  const parts = getCityDateParts(now, timeZone);
  const result: CalendarDayMeta[] = [];

  for (let offset = daysCount - 1; offset >= 0; offset--) {
    const d = new Date(Date.UTC(parts.year, parts.month - 1, parts.day - offset, 12, 0, 0));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${day}`;

    const weekdayShort = new Intl.DateTimeFormat('ar-EG', {
      timeZone: 'UTC',
      weekday: 'long',
    }).format(d);

    const fullDateAr = new Intl.DateTimeFormat('ar-EG', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'short',
    }).format(d);

    result.push({
      dateKey,
      weekdayShort: offset === 0 ? 'اليوم' : weekdayShort,
      fullDateAr,
      isToday: offset === 0,
    });
  }

  return result;
}

