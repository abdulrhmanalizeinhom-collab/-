export type ObligatoryPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export interface QadaPrayerCounts {
  fajr: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
}

export interface QadaTrackerState {
  remaining: QadaPrayerCounts;
  completedTotal: number;
  updatedAtIso: string;
}

export const QADA_PRAYER_LABELS: { id: ObligatoryPrayerKey; nameAr: string }[] = [
  { id: 'fajr', nameAr: 'الفجر' },
  { id: 'dhuhr', nameAr: 'الظهر' },
  { id: 'asr', nameAr: 'العصر' },
  { id: 'maghrib', nameAr: 'المغرب' },
  { id: 'isha', nameAr: 'العشاء' },
];

export const QADA_STORAGE_KEY = 'alhamdulillah_qada_tracker_v1';

export const DEFAULT_QADA_STATE: QadaTrackerState = {
  remaining: {
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  },
  completedTotal: 0,
  updatedAtIso: '',
};

export function loadQadaTrackerState(): QadaTrackerState {
  try {
    const raw = localStorage.getItem(QADA_STORAGE_KEY);
    if (!raw) return DEFAULT_QADA_STATE;
    const parsed = JSON.parse(raw) as Partial<QadaTrackerState>;
    const rem = parsed.remaining;
    return {
      remaining: {
        fajr: Math.max(0, Number(rem?.fajr ?? 0) || 0),
        dhuhr: Math.max(0, Number(rem?.dhuhr ?? 0) || 0),
        asr: Math.max(0, Number(rem?.asr ?? 0) || 0),
        maghrib: Math.max(0, Number(rem?.maghrib ?? 0) || 0),
        isha: Math.max(0, Number(rem?.isha ?? 0) || 0),
      },
      completedTotal: Math.max(0, Number(parsed.completedTotal ?? 0) || 0),
      updatedAtIso: typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : '',
    };
  } catch {
    return DEFAULT_QADA_STATE;
  }
}

export function saveQadaTrackerState(state: QadaTrackerState): void {
  try {
    localStorage.setItem(QADA_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getTotalRemainingQada(state: QadaTrackerState): number {
  return (
    state.remaining.fajr +
    state.remaining.dhuhr +
    state.remaining.asr +
    state.remaining.maghrib +
    state.remaining.isha
  );
}
