/**
 * Taahad Al-Quran (تعاهد القرآن) offline-first tracker.
 * - Counts real Arabic Quranic letters (excluding tashkeel, waqf marks, tatweel, whitespace)
 *   and estimates hasanat (×10 per letter).
 * - Tracks configurable daily letter goals, 7-day reading analytics, and dynamic badges.
 * - Tracks per-surah memorization mastery % and spaced-repetition review intervals
 *   (مراجعة قريبة ومراجعة بعيدة).
 * - Persists cleanly in localStorage so it works 100% offline.
 */

export type SurahMasteryLevel = 'new' | 'learning' | 'firm' | 'mastered';
export type ReviewOutcome = 'hard' | 'good' | 'mastered';

export interface TaahadDailyEntry {
  letters: number;
  ayahs: number;
  sessions: number;
}

export interface SurahMasteryRecord {
  surahNumber: number;
  level: SurahMasteryLevel;
  masteryPct: number;
  reviewCount: number;
  intervalDays: number;
  lastReviewedMs: number;
  nextReviewMs: number;
  lastAyah?: number;
}

export interface TaahadState {
  totalLetters: number;
  totalAyahs: number;
  totalSessions: number;
  streakDays: number;
  dailyLetterGoal: number;
  lastActiveDateKey: string;
  dailyLogs: Record<string, TaahadDailyEntry>;
  surahMastery: Record<number, SurahMasteryRecord>;
}

export interface TaahadBadge {
  id: string;
  title: string;
  requirement: string;
  unlocked: boolean;
}

export interface TaahadDayPoint {
  dateKey: string;
  label: string;
  letters: number;
  hasanat: number;
  sessions: number;
}

const STORAGE_KEY = 'alhamdulillah_taahad_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_TAAHAD_STATE: TaahadState = {
  totalLetters: 0,
  totalAyahs: 0,
  totalSessions: 0,
  streakDays: 0,
  dailyLetterGoal: 1000,
  lastActiveDateKey: '',
  dailyLogs: {},
  surahMastery: {},
};

export function countQuranLetters(text: string): number {
  if (!text) return 0;
  const cleaned = text.replace(
    /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200B-\u200F\uFEFF]/g,
    ''
  );
  const matches = cleaned.match(/[\u0621-\u063A\u0641-\u064A\u0671]/g);
  return matches ? matches.length : 0;
}

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(date = new Date()): string {
  return getTodayKey(new Date(date.getTime() - DAY_MS));
}

export function loadTaahadState(): TaahadState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_TAAHAD_STATE;
    const parsed = JSON.parse(raw) as Partial<TaahadState>;
    const rawGoal = Number(parsed.dailyLetterGoal);
    return {
      totalLetters: Math.max(0, Number(parsed.totalLetters) || 0),
      totalAyahs: Math.max(0, Number(parsed.totalAyahs) || 0),
      totalSessions: Math.max(0, Number(parsed.totalSessions) || 0),
      streakDays: Math.max(0, Number(parsed.streakDays) || 0),
      dailyLetterGoal:
        Number.isFinite(rawGoal) && rawGoal >= 100 ? Math.min(50000, Math.round(rawGoal)) : 1000,
      lastActiveDateKey: typeof parsed.lastActiveDateKey === 'string' ? parsed.lastActiveDateKey : '',
      dailyLogs:
        parsed.dailyLogs && typeof parsed.dailyLogs === 'object' ? parsed.dailyLogs : {},
      surahMastery:
        parsed.surahMastery && typeof parsed.surahMastery === 'object'
          ? parsed.surahMastery
          : {},
    };
  } catch {
    return DEFAULT_TAAHAD_STATE;
  }
}

export function saveTaahadState(state: TaahadState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function updateTaahadDailyGoal(prev: TaahadState, goal: number): TaahadState {
  const safeGoal = Math.max(100, Math.min(50000, Math.round(goal)));
  const next: TaahadState = { ...prev, dailyLetterGoal: safeGoal };
  saveTaahadState(next);
  return next;
}

export function computeUpdatedStreak(prev: TaahadState, todayKey: string): number {
  if (prev.lastActiveDateKey === todayKey) {
    return Math.max(1, prev.streakDays);
  }
  if (prev.lastActiveDateKey === getYesterdayKey()) {
    return prev.streakDays + 1;
  }
  return 1;
}

export function logTaahadReading(
  prev: TaahadState,
  params: { letters: number; ayahsCount: number }
): TaahadState {
  const addLetters = Math.max(0, Math.round(params.letters));
  const addAyahs = Math.max(0, Math.round(params.ayahsCount));
  if (addLetters === 0 && addAyahs === 0) return prev;

  const todayKey = getTodayKey();
  const prevToday = prev.dailyLogs[todayKey] ?? { letters: 0, ayahs: 0, sessions: 0 };
  const next: TaahadState = {
    ...prev,
    totalLetters: prev.totalLetters + addLetters,
    totalAyahs: prev.totalAyahs + addAyahs,
    totalSessions: prev.totalSessions + 1,
    streakDays: computeUpdatedStreak(prev, todayKey),
    lastActiveDateKey: todayKey,
    dailyLogs: {
      ...prev.dailyLogs,
      [todayKey]: {
        letters: prevToday.letters + addLetters,
        ayahs: prevToday.ayahs + addAyahs,
        sessions: prevToday.sessions + 1,
      },
    },
  };
  saveTaahadState(next);
  return next;
}

export function recordSurahReview(
  prev: TaahadState,
  surahNumber: number,
  outcome: ReviewOutcome,
  lettersRead = 0,
  ayahsCount = 0
): TaahadState {
  const nowMs = Date.now();
  const todayKey = getTodayKey();
  const existing = prev.surahMastery[surahNumber];
  const prevPct = existing?.masteryPct ?? 0;
  const prevInterval = existing?.intervalDays ?? 0;
  const prevReviews = existing?.reviewCount ?? 0;

  let nextInterval = 1;
  let nextPct = 30;
  let nextLevel: SurahMasteryLevel = 'learning';

  if (outcome === 'hard') {
    nextInterval = 1;
    nextPct = Math.max(20, Math.min(75, prevPct + 5));
    nextLevel = 'learning';
  } else if (outcome === 'good') {
    if (prevInterval < 3) nextInterval = 3;
    else if (prevInterval < 7) nextInterval = 7;
    else nextInterval = 14;
    nextPct = Math.min(92, Math.max(60, prevPct + 18));
    nextLevel = nextPct >= 80 ? 'firm' : 'learning';
  } else {
    nextInterval = prevInterval >= 14 ? 30 : 14;
    nextPct = 100;
    nextLevel = 'mastered';
  }

  const record: SurahMasteryRecord = {
    surahNumber,
    level: nextLevel,
    masteryPct: nextPct,
    reviewCount: prevReviews + 1,
    intervalDays: nextInterval,
    lastReviewedMs: nowMs,
    nextReviewMs: nowMs + nextInterval * DAY_MS,
  };

  const prevToday = prev.dailyLogs[todayKey] ?? { letters: 0, ayahs: 0, sessions: 0 };
  const addLetters = Math.max(0, Math.round(lettersRead));
  const addAyahs = Math.max(0, Math.round(ayahsCount));

  const next: TaahadState = {
    ...prev,
    totalLetters: prev.totalLetters + addLetters,
    totalAyahs: prev.totalAyahs + addAyahs,
    totalSessions: prev.totalSessions + 1,
    streakDays: computeUpdatedStreak(prev, todayKey),
    lastActiveDateKey: todayKey,
    dailyLogs: {
      ...prev.dailyLogs,
      [todayKey]: {
        letters: prevToday.letters + addLetters,
        ayahs: prevToday.ayahs + addAyahs,
        sessions: prevToday.sessions + 1,
      },
    },
    surahMastery: {
      ...prev.surahMastery,
      [surahNumber]: record,
    },
  };

  saveTaahadState(next);
  return next;
}

export function resetTaahadState(): TaahadState {
  saveTaahadState(DEFAULT_TAAHAD_STATE);
  return DEFAULT_TAAHAD_STATE;
}

export function getMasteryLevelLabel(level: SurahMasteryLevel): string {
  switch (level) {
    case 'mastered':
      return 'متقنة';
    case 'firm':
      return 'راسخة';
    case 'learning':
      return 'قيد التثبيت';
    default:
      return 'جديدة';
  }
}

export function formatRelativeReviewDate(nextReviewMs: number, nowMs = Date.now()): string {
  const diffDays = Math.ceil((nextReviewMs - nowMs) / DAY_MS);
  if (diffDays <= 0) return 'مستحقة اليوم';
  if (diffDays === 1) return 'غداً';
  if (diffDays === 2) return 'بعد يومين';
  return `بعد ${diffDays.toLocaleString('ar-EG')} أيام`;
}

export function getLast7DaysStats(state: TaahadState): TaahadDayPoint[] {
  const weekdays = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const now = new Date();
  const points: TaahadDayPoint[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * DAY_MS);
    const key = getTodayKey(d);
    const entry = state.dailyLogs[key];
    const letters = entry?.letters ?? 0;
    points.push({
      dateKey: key,
      label: i === 0 ? 'اليوم' : weekdays[d.getDay()],
      letters,
      hasanat: letters * 10,
      sessions: entry?.sessions ?? 0,
    });
  }
  return points;
}

export function getEarnedBadges(state: TaahadState): TaahadBadge[] {
  const masteredCount = Object.values(state.surahMastery).filter((r) => r.level === 'mastered').length;
  const totalHasanat = state.totalLetters * 10;

  return [
    {
      id: 'first-session',
      title: 'بداية التعاهد',
      requirement: 'أول جلسة قراءة أو مراجعة',
      unlocked: state.totalSessions >= 1,
    },
    {
      id: 'streak-3',
      title: 'مثابرة ٣ أيام',
      requirement: 'الاستمرار ٣ أيام متتالية',
      unlocked: state.streakDays >= 3,
    },
    {
      id: 'streak-7',
      title: 'أسبوع القرآن',
      requirement: 'الاستمرار ٧ أيام متتالية',
      unlocked: state.streakDays >= 7,
    },
    {
      id: 'hasanat-10k',
      title: '١٠٬٠٠٠ حسنة',
      requirement: 'قراءة ١٬٠٠٠ حرف قرآني',
      unlocked: totalHasanat >= 10000,
    },
    {
      id: 'first-mastered',
      title: 'أول سورة متقنة',
      requirement: 'تقييم سورة واحدة كمتقنة',
      unlocked: masteredCount >= 1,
    },
    {
      id: 'five-mastered',
      title: 'حافظ متميز',
      requirement: 'إتقان ٥ سور كاملة',
      unlocked: masteredCount >= 5,
    },
  ];
}
