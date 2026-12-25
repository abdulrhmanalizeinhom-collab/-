import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError, isTransientFirestoreError } from '../firebase';
import type { AsrSchool, CalculationMethodId, CityLocation } from '../utils/prayerTimes';
import type { DhikrCategoryId, DhikrItem } from '../data/adhkarData';
import type { QadaTrackerState } from '../utils/qadaTracker';
import type { MushafTag, QuranFontType, WirdReminderSettings } from '../data/wirdAndDuaData';
import {
  DEFAULT_SELECTED_DHIKR_IDS,
  PRESET_DHIKR_REMINDERS,
  sanitizePrePrayerMinutes,
  type PersonalCompanionSettings,
} from '../utils/personalCompanion';
import type { BackdropPresetId, TextComfortScale } from '../utils/tactileFeedback';

export interface CloudAppPrefs {
  isDark?: boolean;
  quranFontType?: QuranFontType;
  backdropPreset?: BackdropPresetId;
  warmEyeComfort?: boolean;
  glassCardsEnabled?: boolean;
  textComfortScale?: TextComfortScale;
  salawatEnabled?: boolean;
  salawatIntervalMinutes?: number;
  salawatSoundEnabled?: boolean;
  salawatVoiceId?: string;
  adhanVoiceId?: string;
  prefsVersion?: number;
}

export interface CloudUserSettings {
  city: CityLocation;
  methodId: CalculationMethodId;
  asrSchool: AsrSchool;
  totalTasbihCount: number;
  khatmaDays: number;
  khatmaPagesRead: number;
  bookmark: { surahNumber: number; ayahNumber: number } | null;
  remindersEnabled: boolean;
  prayerNotificationsEnabled: boolean;
  adhanChimeEnabled: boolean;
  qadaState?: QadaTrackerState;
  wirdSettings?: WirdReminderSettings;
  companionSettings?: PersonalCompanionSettings;
  appPrefs?: CloudAppPrefs;
  mushafTags?: MushafTag[];
}

export interface DailyWorshipLogRecord {
  completedPrayers: Record<string, boolean>;
  adhkarCounts: Record<string, number>;
  sunnahCompleted?: Record<string, boolean>;
  tasbihCount?: number;
  salawatCount?: number;
}

export const OWNER_ANALYTICS_EMAIL = 'abdulrhmanalizeinhom@gmail.com';

const VALID_METHODS: CalculationMethodId[] = ['UmmAlQura', 'Egypt', 'MWL', 'ISNA', 'Karachi'];
const VALID_ASR: AsrSchool[] = ['Standard', 'Hanafi'];
const VALID_CATEGORIES: DhikrCategoryId[] = [
  'morning',
  'evening',
  'after_prayer',
  'sleep',
  'hisn_selected',
  'duas',
];

function clampStr(val: string, maxLen: number): string {
  return String(val || '').slice(0, maxLen);
}

function sanitizeQadaState(raw: unknown): QadaTrackerState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  return {
    remaining: {
      fajr: Math.max(0, Math.min(100000, Math.floor(Number(r.fajr) || 0))),
      dhuhr: Math.max(0, Math.min(100000, Math.floor(Number(r.dhuhr) || 0))),
      asr: Math.max(0, Math.min(100000, Math.floor(Number(r.asr) || 0))),
      maghrib: Math.max(0, Math.min(100000, Math.floor(Number(r.maghrib) || 0))),
      isha: Math.max(0, Math.min(100000, Math.floor(Number(r.isha) || 0))),
    },
    completedTotal: Math.max(0, Math.min(500000, Math.floor(Number(r.completedTotal) || 0))),
    updatedAtIso: typeof r.updatedAtIso === 'string' ? r.updatedAtIso.slice(0, 40) : '',
  };
}

function serializeQadaState(state: QadaTrackerState): Record<string, unknown> {
  return {
    fajr: Math.max(0, Math.min(100000, Math.floor(state.remaining.fajr || 0))),
    dhuhr: Math.max(0, Math.min(100000, Math.floor(state.remaining.dhuhr || 0))),
    asr: Math.max(0, Math.min(100000, Math.floor(state.remaining.asr || 0))),
    maghrib: Math.max(0, Math.min(100000, Math.floor(state.remaining.maghrib || 0))),
    isha: Math.max(0, Math.min(100000, Math.floor(state.remaining.isha || 0))),
    completedTotal: Math.max(0, Math.min(500000, Math.floor(state.completedTotal || 0))),
    updatedAtIso: clampStr(state.updatedAtIso || '', 40),
  };
}

function sanitizeWirdSettings(raw: unknown): WirdReminderSettings | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  return {
    enabled: Boolean(r.enabled ?? true),
    reminderTime:
      typeof r.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(r.reminderTime)
        ? r.reminderTime
        : '20:00',
    dailyPagesTarget: Math.max(1, Math.min(60, Math.floor(Number(r.dailyPagesTarget) || 4))),
    lastNotifiedDateKey: typeof r.lastNotifiedDateKey === 'string' ? r.lastNotifiedDateKey.slice(0, 16) : '',
    lastCompletedDateKey: typeof r.lastCompletedDateKey === 'string' ? r.lastCompletedDateKey.slice(0, 16) : '',
    streakDays: Math.max(0, Math.min(10000, Math.floor(Number(r.streakDays) || 0))),
  };
}

function sanitizeCompanionSettings(raw: unknown): PersonalCompanionSettings | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const validPresetIds = new Set(PRESET_DHIKR_REMINDERS.map((p) => p.id));
  const selectedIds = Array.isArray(r.selectedDhikrReminderIds)
    ? r.selectedDhikrReminderIds
        .filter((id): id is string => typeof id === 'string' && validPresetIds.has(id))
        .slice(0, 20)
    : DEFAULT_SELECTED_DHIKR_IDS;
  const customDhikrs = Array.isArray(r.customDhikrReminders)
    ? r.customDhikrReminders
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 220))
        .slice(0, 15)
    : [];

  return {
    preferredName: typeof r.preferredName === 'string' ? r.preferredName.slice(0, 40) : '',
    prePrayerReminderMinutes: sanitizePrePrayerMinutes(r.prePrayerReminderMinutes),
    ongoingPrayerNotificationEnabled: r.ongoingPrayerNotificationEnabled !== false,
    adhkarPushEnabled: Boolean(r.adhkarPushEnabled ?? true),
    fridayKahfReminderEnabled: Boolean(r.fridayKahfReminderEnabled ?? true),
    whiteDaysAndFastingEnabled: Boolean(r.whiteDaysAndFastingEnabled ?? true),
    sleepAndWitrReminderEnabled: Boolean(r.sleepAndWitrReminderEnabled ?? true),
    witrReminderTime:
      typeof r.witrReminderTime === 'string' && /^\d{2}:\d{2}$/.test(r.witrReminderTime)
        ? r.witrReminderTime
        : '22:00',
    permissionBannerDismissed: Boolean(r.permissionBannerDismissed ?? false),
    selectedDhikrReminderIds: selectedIds,
    customDhikrReminders: customDhikrs,
  };
}

function sanitizeMushafTags(raw: unknown): MushafTag[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const validColors = new Set(['emerald', 'gold', 'teal', 'rose']);
  return raw.slice(0, 100).flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const t = item as Record<string, unknown>;
    const surahNumber = Number(t.surahNumber);
    const ayahNumber = Number(t.ayahNumber);
    if (
      !Number.isFinite(surahNumber) ||
      surahNumber < 1 ||
      surahNumber > 114 ||
      !Number.isFinite(ayahNumber) ||
      ayahNumber < 1 ||
      ayahNumber > 286
    ) {
      return [];
    }
    return [
      {
        id: typeof t.id === 'string' ? t.id.slice(0, 64) : `tag_${surahNumber}_${ayahNumber}`,
        surahNumber: Math.floor(surahNumber),
        ayahNumber: Math.floor(ayahNumber),
        label: typeof t.label === 'string' ? t.label.slice(0, 60) : 'علامة',
        colorId: validColors.has(String(t.colorId)) ? (t.colorId as MushafTag['colorId']) : 'emerald',
        createdAt: Number(t.createdAt) || Date.now(),
      },
    ];
  });
}

export function subscribeUserSettings(
  uid: string,
  onData: (settings: Partial<CloudUserSettings>, exists: boolean) => void
): () => void {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData({}, false);
        return;
      }
      const d = snap.data();
      const parsed: Partial<CloudUserSettings> = {};
      if (
        typeof d.cityId === 'string' &&
        typeof d.cityNameAr === 'string' &&
        typeof d.lat === 'number' &&
        typeof d.lng === 'number' &&
        typeof d.timeZone === 'string'
      ) {
        parsed.city = {
          id: d.cityId,
          nameAr: d.cityNameAr,
          countryAr: typeof d.countryAr === 'string' ? d.countryAr : '',
          lat: d.lat,
          lng: d.lng,
          timeZone: d.timeZone,
          defaultMethod: VALID_METHODS.includes(d.methodId) ? d.methodId : 'UmmAlQura',
        };
      }
      if (VALID_METHODS.includes(d.methodId)) parsed.methodId = d.methodId;
      if (VALID_ASR.includes(d.asrSchool)) parsed.asrSchool = d.asrSchool;
      if (typeof d.totalTasbihCount === 'number') parsed.totalTasbihCount = d.totalTasbihCount;
      if (typeof d.khatmaDays === 'number') parsed.khatmaDays = d.khatmaDays;
      if (typeof d.khatmaPagesRead === 'number') parsed.khatmaPagesRead = d.khatmaPagesRead;
      if (typeof d.remindersEnabled === 'boolean') parsed.remindersEnabled = d.remindersEnabled;
      if (typeof d.prayerNotificationsEnabled === 'boolean') {
        parsed.prayerNotificationsEnabled = d.prayerNotificationsEnabled;
      }
      if (typeof d.adhanChimeEnabled === 'boolean') {
        parsed.adhanChimeEnabled = d.adhanChimeEnabled;
      }
      if (typeof d.bookmarkSurah === 'number' && typeof d.bookmarkAyah === 'number') {
        parsed.bookmark = { surahNumber: d.bookmarkSurah, ayahNumber: d.bookmarkAyah };
      }

      const qada = sanitizeQadaState(d.qadaState);
      if (qada) parsed.qadaState = qada;

      const wird = sanitizeWirdSettings(d.wirdSettings);
      if (wird) parsed.wirdSettings = wird;

      const comp = sanitizeCompanionSettings(d.companionSettings);
      if (comp) parsed.companionSettings = comp;

      if (d.appPrefs && typeof d.appPrefs === 'object') {
        parsed.appPrefs = d.appPrefs as CloudAppPrefs;
      }

      const tags = sanitizeMushafTags(d.mushafTags);
      if (tags) parsed.mushafTags = tags;

      onData(parsed, true);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveUserSettings(
  uid: string,
  settings: CloudUserSettings
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const payload: Record<string, unknown> = {
    uid,
    cityId: clampStr(settings.city.id || 'custom', 64),
    cityNameAr: clampStr(settings.city.nameAr || 'موقعي', 120),
    countryAr: clampStr(settings.city.countryAr || '', 120),
    lat: Math.max(-90, Math.min(90, Number(settings.city.lat) || 0)),
    lng: Math.max(-180, Math.min(180, Number(settings.city.lng) || 0)),
    timeZone: clampStr(settings.city.timeZone || 'UTC', 80),
    methodId: VALID_METHODS.includes(settings.methodId) ? settings.methodId : 'UmmAlQura',
    asrSchool: VALID_ASR.includes(settings.asrSchool) ? settings.asrSchool : 'Standard',
    totalTasbihCount: Math.max(0, Math.min(100000000, Math.floor(settings.totalTasbihCount))),
    khatmaDays: Math.max(1, Math.min(3650, Math.floor(settings.khatmaDays))),
    khatmaPagesRead: Math.max(0, Math.min(604, Math.floor(settings.khatmaPagesRead))),
    remindersEnabled: Boolean(settings.remindersEnabled),
    prayerNotificationsEnabled: Boolean(settings.prayerNotificationsEnabled),
    adhanChimeEnabled: Boolean(settings.adhanChimeEnabled),
    updatedAt: serverTimestamp(),
  };

  if (settings.bookmark) {
    payload.bookmarkSurah = Math.max(1, Math.min(114, Math.floor(settings.bookmark.surahNumber)));
    payload.bookmarkAyah = Math.max(1, Math.min(286, Math.floor(settings.bookmark.ayahNumber)));
  }

  if (settings.qadaState) {
    payload.qadaState = serializeQadaState(settings.qadaState);
  }

  if (settings.wirdSettings) {
    payload.wirdSettings = {
      enabled: Boolean(settings.wirdSettings.enabled),
      reminderTime: clampStr(settings.wirdSettings.reminderTime || '20:00', 8),
      dailyPagesTarget: Math.max(1, Math.min(60, Math.floor(settings.wirdSettings.dailyPagesTarget || 4))),
      lastNotifiedDateKey: clampStr(settings.wirdSettings.lastNotifiedDateKey || '', 16),
      lastCompletedDateKey: clampStr(settings.wirdSettings.lastCompletedDateKey || '', 16),
      streakDays: Math.max(0, Math.min(10000, Math.floor(settings.wirdSettings.streakDays || 0))),
    };
  }

  if (settings.companionSettings) {
    payload.companionSettings = {
      preferredName: clampStr(settings.companionSettings.preferredName || '', 40),
      prePrayerReminderMinutes: settings.companionSettings.prePrayerReminderMinutes,
      adhkarPushEnabled: Boolean(settings.companionSettings.adhkarPushEnabled),
      fridayKahfReminderEnabled: Boolean(settings.companionSettings.fridayKahfReminderEnabled),
      whiteDaysAndFastingEnabled: Boolean(settings.companionSettings.whiteDaysAndFastingEnabled),
      sleepAndWitrReminderEnabled: Boolean(settings.companionSettings.sleepAndWitrReminderEnabled),
      witrReminderTime: clampStr(settings.companionSettings.witrReminderTime || '22:00', 8),
      permissionBannerDismissed: Boolean(settings.companionSettings.permissionBannerDismissed),
      selectedDhikrReminderIds: Array.isArray(settings.companionSettings.selectedDhikrReminderIds)
        ? settings.companionSettings.selectedDhikrReminderIds.slice(0, 20).map((id) => clampStr(id, 48))
        : DEFAULT_SELECTED_DHIKR_IDS,
      customDhikrReminders: Array.isArray(settings.companionSettings.customDhikrReminders)
        ? settings.companionSettings.customDhikrReminders.slice(0, 15).map((s) => clampStr(s, 220))
        : [],
    };
  }

  if (settings.appPrefs) {
    const p = settings.appPrefs;
    const cleanedPrefs: Record<string, unknown> = {};
    if (typeof p.isDark === 'boolean') cleanedPrefs.isDark = p.isDark;
    if (p.quranFontType === 'uthmani' || p.quranFontType === 'default') {
      cleanedPrefs.quranFontType = p.quranFontType;
    }
    if (typeof p.backdropPreset === 'string') cleanedPrefs.backdropPreset = clampStr(p.backdropPreset, 32);
    if (typeof p.warmEyeComfort === 'boolean') cleanedPrefs.warmEyeComfort = p.warmEyeComfort;
    if (typeof p.glassCardsEnabled === 'boolean') cleanedPrefs.glassCardsEnabled = p.glassCardsEnabled;
    if (typeof p.textComfortScale === 'string') cleanedPrefs.textComfortScale = clampStr(p.textComfortScale, 24);
    if (typeof p.salawatEnabled === 'boolean') cleanedPrefs.salawatEnabled = p.salawatEnabled;
    if (typeof p.salawatIntervalMinutes === 'number') {
      cleanedPrefs.salawatIntervalMinutes = Math.max(5, Math.min(240, Math.floor(p.salawatIntervalMinutes)));
    }
    if (typeof p.salawatSoundEnabled === 'boolean') cleanedPrefs.salawatSoundEnabled = p.salawatSoundEnabled;
    if (typeof p.salawatVoiceId === 'string') cleanedPrefs.salawatVoiceId = clampStr(p.salawatVoiceId, 48);
    if (typeof p.adhanVoiceId === 'string') cleanedPrefs.adhanVoiceId = clampStr(p.adhanVoiceId, 48);
    if (typeof p.prefsVersion === 'number' && Number.isFinite(p.prefsVersion)) {
      cleanedPrefs.prefsVersion = Math.max(1, Math.floor(p.prefsVersion));
    }
    payload.appPrefs = cleanedPrefs;
  }

  if (Array.isArray(settings.mushafTags)) {
    payload.mushafTags = settings.mushafTags.slice(0, 100).map((t) => ({
      id: clampStr(t.id, 64),
      surahNumber: Math.max(1, Math.min(114, Math.floor(t.surahNumber))),
      ayahNumber: Math.max(1, Math.min(286, Math.floor(t.ayahNumber))),
      label: clampStr(t.label, 60),
      colorId: clampStr(t.colorId, 16),
      createdAt: Number(t.createdAt) || Date.now(),
    }));
  }

  try {
    await setDoc(ref, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePushSubscriptionToCloud(
  uid: string,
  params: {
    deviceId: string;
    token: string;
    city: CityLocation;
    methodId: CalculationMethodId;
    asrSchool: AsrSchool;
    enabled: boolean;
  }
): Promise<void> {
  const safeDeviceId = clampStr(params.deviceId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeDeviceId) return;

  const path = `users/${uid}/pushSubscriptions/${safeDeviceId}`;
  const ref = doc(db, 'users', uid, 'pushSubscriptions', safeDeviceId);

  try {
    await setDoc(
      ref,
      {
        uid,
        deviceId: safeDeviceId,
        token: clampStr(params.token || 'local-only', 512),
        cityNameAr: clampStr(params.city.nameAr || 'موقعي', 120),
        lat: Math.max(-90, Math.min(90, Number(params.city.lat) || 0)),
        lng: Math.max(-180, Math.min(180, Number(params.city.lng) || 0)),
        timeZone: clampStr(params.city.timeZone || 'UTC', 80),
        methodId: VALID_METHODS.includes(params.methodId) ? params.methodId : 'UmmAlQura',
        asrSchool: VALID_ASR.includes(params.asrSchool) ? params.asrSchool : 'Standard',
        enabled: Boolean(params.enabled),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePushSubscriptionFromCloud(
  uid: string,
  deviceId: string
): Promise<void> {
  const safeDeviceId = clampStr(deviceId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeDeviceId) return;

  const path = `users/${uid}/pushSubscriptions/${safeDeviceId}`;
  const ref = doc(db, 'users', uid, 'pushSubscriptions', safeDeviceId);

  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeDailyLog(
  uid: string,
  dateKey: string,
  onData: (log: DailyWorshipLogRecord, exists: boolean) => void
): () => void {
  const path = `users/${uid}/dailyLogs/${dateKey}`;
  const ref = doc(db, 'users', uid, 'dailyLogs', dateKey);

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData({ completedPrayers: {}, adhkarCounts: {} }, false);
        return;
      }
      const d = snap.data();
      onData(
        {
          completedPrayers:
            d.completedPrayers && typeof d.completedPrayers === 'object' ? d.completedPrayers : {},
          adhkarCounts:
            d.adhkarCounts && typeof d.adhkarCounts === 'object' ? d.adhkarCounts : {},
          sunnahCompleted:
            d.sunnahCompleted && typeof d.sunnahCompleted === 'object'
              ? d.sunnahCompleted
              : undefined,
          tasbihCount: typeof d.tasbihCount === 'number' ? d.tasbihCount : undefined,
          salawatCount: typeof d.salawatCount === 'number' ? d.salawatCount : undefined,
        },
        true
      );
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveDailyLog(
  uid: string,
  dateKey: string,
  completedPrayers: Record<string, boolean>,
  adhkarCounts: Record<string, number>,
  extras?: {
    sunnahCompleted?: Record<string, boolean>;
    tasbihCount?: number;
    salawatCount?: number;
  }
): Promise<void> {
  const path = `users/${uid}/dailyLogs/${dateKey}`;
  const ref = doc(db, 'users', uid, 'dailyLogs', dateKey);

  const boundedPrayers: Record<string, boolean> = {};
  for (const key of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
    if (typeof completedPrayers[key] === 'boolean') {
      boundedPrayers[key] = completedPrayers[key];
    }
  }

  const boundedCounts: Record<string, number> = {};
  const entries = Object.entries(adhkarCounts).slice(0, 200);
  for (const [k, v] of entries) {
    if (typeof v === 'number' && v >= 0) {
      boundedCounts[k.slice(0, 64)] = Math.floor(v);
    }
  }

  const payload: Record<string, unknown> = {
    uid,
    dateKey,
    completedPrayers: boundedPrayers,
    adhkarCounts: boundedCounts,
    updatedAt: serverTimestamp(),
  };

  if (extras?.sunnahCompleted) {
    const boundedSunnah: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(extras.sunnahCompleted).slice(0, 30)) {
      if (typeof v === 'boolean') {
        boundedSunnah[k.slice(0, 48)] = v;
      }
    }
    payload.sunnahCompleted = boundedSunnah;
  }

  if (typeof extras?.tasbihCount === 'number') {
    payload.tasbihCount = Math.max(0, Math.min(1000000, Math.floor(extras.tasbihCount)));
  }

  if (typeof extras?.salawatCount === 'number') {
    payload.salawatCount = Math.max(0, Math.min(1000000, Math.floor(extras.salawatCount)));
  }

  try {
    await setDoc(ref, payload, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchRecentDailyLogs(
  uid: string,
  dateKeys: string[]
): Promise<Record<string, DailyWorshipLogRecord>> {
  const result: Record<string, DailyWorshipLogRecord> = {};
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return result;
  }

  await Promise.all(
    dateKeys.map(async (dateKey) => {
      const path = `users/${uid}/dailyLogs/${dateKey}`;
      const ref = doc(db, 'users', uid, 'dailyLogs', dateKey);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const d = snap.data();
          result[dateKey] = {
            completedPrayers:
              d.completedPrayers && typeof d.completedPrayers === 'object'
                ? d.completedPrayers
                : {},
            adhkarCounts:
              d.adhkarCounts && typeof d.adhkarCounts === 'object' ? d.adhkarCounts : {},
            sunnahCompleted:
              d.sunnahCompleted && typeof d.sunnahCompleted === 'object'
                ? d.sunnahCompleted
                : undefined,
            tasbihCount: typeof d.tasbihCount === 'number' ? d.tasbihCount : undefined,
            salawatCount: typeof d.salawatCount === 'number' ? d.salawatCount : undefined,
          };
        }
      } catch (error) {
        if (isTransientFirestoreError(error)) {
          return;
        }
        handleFirestoreError(error, OperationType.GET, path);
      }
    })
  );

  return result;
}

export function subscribeCustomAdhkar(
  uid: string,
  onData: (items: DhikrItem[]) => void
): () => void {
  const path = `users/${uid}/customAdhkar`;
  const q = query(collection(db, 'users', uid, 'customAdhkar'), where('uid', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: DhikrItem[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (typeof d.text === 'string' && VALID_CATEGORIES.includes(d.category)) {
          list.push({
            id: docSnap.id,
            category: d.category,
            title: typeof d.title === 'string' ? d.title : '',
            text: d.text,
            target: typeof d.target === 'number' ? d.target : 1,
            reference: typeof d.reference === 'string' ? d.reference : 'إضافة شخصية',
            isCustom: true,
          });
        }
      });
      onData(list);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addCustomDhikrToCloud(
  uid: string,
  dhikrId: string,
  item: Omit<DhikrItem, 'id' | 'isCustom'>
): Promise<void> {
  const path = `users/${uid}/customAdhkar/${dhikrId}`;
  const ref = doc(db, 'users', uid, 'customAdhkar', dhikrId);

  try {
    await setDoc(ref, {
      uid,
      category: VALID_CATEGORIES.includes(item.category) ? item.category : 'hisn_selected',
      title: clampStr(item.title || 'ذكر مضاف', 120),
      text: clampStr(item.text.trim(), 2000),
      target: Math.max(1, Math.min(10000, Math.floor(item.target || 1))),
      reference: clampStr(item.reference || 'إضافة شخصية', 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCustomDhikrFromCloud(
  uid: string,
  dhikrId: string
): Promise<void> {
  const path = `users/${uid}/customAdhkar/${dhikrId}`;
  const ref = doc(db, 'users', uid, 'customAdhkar', dhikrId);

  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export type ReviewHighlightCategory =
  | 'quran'
  | 'prayers'
  | 'radio'
  | 'adhkar'
  | 'tasbih'
  | 'comfort';

export interface AppReviewRecord {
  uid: string;
  authorName: string;
  rating: number;
  highlightCategory: ReviewHighlightCategory;
  comment: string;
  likesCount: number;
  commitmentStageId?: string;
  commitmentPoints?: number;
  commitmentStreakDays?: number;
  isVerifiedAccount?: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

const VALID_REVIEW_CATEGORIES: ReviewHighlightCategory[] = [
  'quran',
  'prayers',
  'radio',
  'adhkar',
  'tasbih',
  'comfort',
];

function extractTimestampMs(val: unknown): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export function subscribePublicAppReviews(
  onData: (reviews: AppReviewRecord[]) => void
): () => void {
  const path = 'appReviews';
  const q = query(
    collection(db, 'appReviews'),
    where('isPublic', '==', true),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: AppReviewRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const cat = VALID_REVIEW_CATEGORIES.includes(d.highlightCategory)
          ? (d.highlightCategory as ReviewHighlightCategory)
          : 'comfort';
        const ratingNum = typeof d.rating === 'number' ? Math.max(1, Math.min(5, Math.round(d.rating))) : 5;
        if (typeof d.comment === 'string' && d.comment.trim().length > 0) {
          items.push({
            uid: typeof d.uid === 'string' ? d.uid : docSnap.id,
            authorName:
              typeof d.authorName === 'string' && d.authorName.trim()
                ? d.authorName.trim().slice(0, 60)
                : 'مستخدم كريم',
            rating: ratingNum,
            highlightCategory: cat,
            comment: d.comment.trim().slice(0, 400),
            likesCount:
              typeof d.likesCount === 'number' && Number.isFinite(d.likesCount) && d.likesCount >= 0
                ? Math.floor(d.likesCount)
                : 0,
            commitmentStageId:
              typeof d.commitmentStageId === 'string' ? d.commitmentStageId : 'seed',
            commitmentPoints:
              typeof d.commitmentPoints === 'number' && Number.isFinite(d.commitmentPoints) && d.commitmentPoints >= 0
                ? Math.min(1000000, Math.floor(d.commitmentPoints))
                : 0,
            commitmentStreakDays:
              typeof d.commitmentStreakDays === 'number' &&
              Number.isFinite(d.commitmentStreakDays) &&
              d.commitmentStreakDays >= 0
                ? Math.min(10000, Math.floor(d.commitmentStreakDays))
                : 0,
            isVerifiedAccount: d.isVerifiedAccount !== false,
            createdAtMs: extractTimestampMs(d.createdAt),
            updatedAtMs: extractTimestampMs(d.updatedAt),
          });
        }
      });
      items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

const VALID_STAGE_IDS = new Set([
  'seed',
  'steady',
  'consistent',
  'perseverant',
  'radiant',
  'exemplar',
]);

export async function saveAppReview(
  uid: string,
  input: {
    authorName: string;
    rating: number;
    highlightCategory: ReviewHighlightCategory;
    comment: string;
    commitmentStageId?: string;
    commitmentPoints?: number;
    commitmentStreakDays?: number;
    isVerifiedAccount?: boolean;
  }
): Promise<void> {
  const path = `appReviews/${uid}`;
  const ref = doc(db, 'appReviews', uid);

  const authorName = clampStr(input.authorName.trim() || 'مستخدم كريم', 60);
  const rating = Math.max(1, Math.min(5, Math.round(input.rating)));
  const highlightCategory: ReviewHighlightCategory = VALID_REVIEW_CATEGORIES.includes(
    input.highlightCategory
  )
    ? input.highlightCategory
    : 'comfort';
  const comment = clampStr(input.comment.trim(), 400);
  if (!comment) return;

  const commitmentStageId =
    input.commitmentStageId && VALID_STAGE_IDS.has(input.commitmentStageId)
      ? input.commitmentStageId
      : 'seed';
  const commitmentPoints = Math.max(
    0,
    Math.min(1000000, Math.round(Number(input.commitmentPoints) || 0))
  );
  const commitmentStreakDays = Math.max(
    0,
    Math.min(10000, Math.round(Number(input.commitmentStreakDays) || 0))
  );
  const isVerifiedAccount = Boolean(input.isVerifiedAccount ?? true);

  let exists = false;
  try {
    const existingSnap = await getDoc(ref);
    exists = existingSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (exists) {
      await updateDoc(ref, {
        authorName,
        rating,
        highlightCategory,
        comment,
        commitmentStageId,
        commitmentPoints,
        commitmentStreakDays,
        isVerifiedAccount,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        authorName,
        rating,
        highlightCategory,
        comment,
        isPublic: true,
        likesCount: 0,
        commitmentStageId,
        commitmentPoints,
        commitmentStreakDays,
        isVerifiedAccount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteAppReview(uid: string): Promise<void> {
  const path = `appReviews/${uid}`;
  const ref = doc(db, 'appReviews', uid);

  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchMyLikedReviewIds(
  likerUid: string,
  reviewOwnerUids: string[]
): Promise<Record<string, boolean>> {
  const result: Record<string, boolean> = {};
  const uniqueIds = Array.from(new Set(reviewOwnerUids)).slice(0, 50);
  await Promise.all(
    uniqueIds.map(async (reviewUid) => {
      const safeReviewUid = clampStr(reviewUid.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
      if (!safeReviewUid) return;
      try {
        const snap = await getDoc(doc(db, 'appReviews', safeReviewUid, 'likes', likerUid));
        if (snap.exists()) {
          result[safeReviewUid] = true;
        }
      } catch {
        // ignore transient offline fetch errors
      }
    })
  );
  return result;
}

export async function toggleAppReviewLike(params: {
  reviewOwnerUid: string;
  likerUid: string;
  currentlyLiked: boolean;
}): Promise<number> {
  const safeReviewUid = clampStr(params.reviewOwnerUid.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  const safeLikerUid = clampStr(params.likerUid.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeReviewUid || !safeLikerUid) return 0;

  const reviewPath = `appReviews/${safeReviewUid}`;
  const reviewRef = doc(db, 'appReviews', safeReviewUid);
  const likeRef = doc(db, 'appReviews', safeReviewUid, 'likes', safeLikerUid);

  try {
    const [reviewSnap, likeSnap] = await Promise.all([getDoc(reviewRef), getDoc(likeRef)]);
    if (!reviewSnap.exists()) return 0;
    const d = reviewSnap.data();
    const curLikes =
      typeof d.likesCount === 'number' && Number.isFinite(d.likesCount) && d.likesCount >= 0
        ? Math.floor(d.likesCount)
        : 0;
    const actuallyLiked = likeSnap.exists();

    const batch = writeBatch(db);
    if (actuallyLiked) {
      const nextLikes = Math.max(0, curLikes - 1);
      batch.delete(likeRef);
      batch.update(reviewRef, { likesCount: nextLikes });
      await batch.commit();
      return nextLikes;
    } else {
      const nextLikes = curLikes + 1;
      batch.set(likeRef, {
        uid: safeLikerUid,
        reviewUid: safeReviewUid,
        createdAt: serverTimestamp(),
      });
      batch.update(reviewRef, { likesCount: nextLikes });
      await batch.commit();
      return nextLikes;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, reviewPath);
  }
}

// =========================================================
// Device Visit Heartbeat & Owner Device Analytics
// =========================================================
const VISITOR_META_STORAGE_KEY = 'alhamdulillah_visitor_meta_v3';

type VisitorPlatform = 'android' | 'ios' | 'desktop' | 'other';

function detectPlatform(): VisitorPlatform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent.toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/windows|macintosh|linux/.test(ua)) return 'desktop';
  return 'other';
}

function detectIsRealBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const nav = navigator as Navigator & { webdriver?: boolean };
  const isAutomatedUa = /HeadlessChrome|PhantomJS|Puppeteer|Playwright|Selenium/i.test(ua);
  return !(Boolean(nav.webdriver) || isAutomatedUa);
}

function detectStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    Boolean(nav.standalone)
  );
}

interface StoredVisitorMeta {
  firstDateKey: string;
  lastSentDateKey: string;
  visitDaysCount: number;
  hasSignedIn: boolean;
  isInstalledPwa: boolean;
  metaFingerprint?: string;
  lastPingMs?: number;
}

function createFallbackVisitorId(): string {
  return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function recordAppVisitorPing(params: {
  deviceId: string;
  dateKey: string;
  isSignedIn: boolean;
  emailVerified?: boolean;
  userEmail?: string;
  userDisplayName?: string;
  cityNameAr?: string;
  notificationsGranted?: boolean;
  appVersion?: string;
  forceUpdate?: boolean;
}): Promise<boolean> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  let safeDeviceId = clampStr(params.deviceId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (safeDeviceId.length < 6) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.dateKey)) return false;

  const isInstalledPwa = detectStandalonePwa();
  const isRealHardware = detectIsRealBrowser();
  // Rule requires userEmail to either be '' or match verified token email exactly
  const isVerifiedAuth = params.isSignedIn && params.emailVerified !== false;
  const safeEmail =
    isVerifiedAuth && params.userEmail ? clampStr(params.userEmail.trim(), 120) : '';
  const safeDisplayName =
    params.isSignedIn && params.userDisplayName
      ? clampStr(params.userDisplayName.trim(), 80)
      : '';
  const safeCityName = clampStr((params.cityNameAr || '').trim(), 80);
  const safeAppVersion = clampStr((params.appVersion || '').trim(), 32) || 'live';
  const notifGranted = Boolean(params.notificationsGranted);

  const fingerprint = JSON.stringify([
    isRealHardware,
    safeAppVersion,
    safeEmail,
    safeCityName,
    notifGranted,
    isInstalledPwa,
  ]);

  let meta: StoredVisitorMeta = {
    firstDateKey: params.dateKey,
    lastSentDateKey: '',
    visitDaysCount: 1,
    hasSignedIn: isVerifiedAuth,
    isInstalledPwa,
    metaFingerprint: '',
    lastPingMs: 0,
  };

  try {
    const raw =
      localStorage.getItem(VISITOR_META_STORAGE_KEY) ||
      localStorage.getItem('alhamdulillah_visitor_meta_v2');
    const isFromV3 = Boolean(localStorage.getItem(VISITOR_META_STORAGE_KEY));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredVisitorMeta>;
      if (typeof parsed.firstDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.firstDateKey)) {
        meta.firstDateKey = parsed.firstDateKey;
      }
      if (typeof parsed.lastSentDateKey === 'string') {
        meta.lastSentDateKey = parsed.lastSentDateKey;
      }
      if (typeof parsed.visitDaysCount === 'number' && parsed.visitDaysCount >= 1) {
        meta.visitDaysCount = Math.floor(parsed.visitDaysCount);
      }
      if (parsed.hasSignedIn) {
        meta.hasSignedIn = true;
      }
      if (parsed.isInstalledPwa) {
        meta.isInstalledPwa = true;
      }
      if (isFromV3 && typeof parsed.metaFingerprint === 'string') {
        meta.metaFingerprint = parsed.metaFingerprint;
      }
      if (isFromV3 && typeof parsed.lastPingMs === 'number' && Number.isFinite(parsed.lastPingMs)) {
        meta.lastPingMs = parsed.lastPingMs;
      }
    }
  } catch {
    // ignore storage errors
  }

  const nextSignedIn = meta.hasSignedIn || isVerifiedAuth;
  const nextInstalledPwa = meta.isInstalledPwa || isInstalledPwa;
  const isNewDay = meta.lastSentDateKey !== params.dateKey;
  const statusUpgraded =
    (nextSignedIn && !meta.hasSignedIn) ||
    (nextInstalledPwa && !meta.isInstalledPwa) ||
    meta.metaFingerprint !== fingerprint;
  const heartbeatDue = Date.now() - (meta.lastPingMs || 0) >= 10 * 60_000;

  // Keep anonymous public user counter synchronized with the server once per session or on updates
  try {
    const hbKey = 'alhamdulillah_public_hb_sent_v1';
    const shouldPingServer =
      Boolean(params.forceUpdate) ||
      isNewDay ||
      statusUpgraded ||
      heartbeatDue ||
      !sessionStorage.getItem(hbKey);
    if (shouldPingServer && isRealHardware) {
      sessionStorage.setItem(hbKey, String(Date.now()));
      fetch('/api/public-stats/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: safeDeviceId,
          dateKey: params.dateKey,
          isInstalledPwa: nextInstalledPwa,
          isSignedIn: nextSignedIn,
          isRealHardware,
        }),
      }).catch(() => {});
    }
  } catch {
    // ignore sessionStorage / network errors
  }

  if (!params.forceUpdate && !isNewDay && !statusUpgraded && !heartbeatDue) {
    return false;
  }

  const nextVisitDays =
    meta.lastSentDateKey && isNewDay ? meta.visitDaysCount + 1 : Math.max(1, meta.visitDaysCount);

  const nowMs = Date.now();
  const buildPayload = (targetDeviceId: string, firstKey: string, daysCount: number) => ({
    deviceId: targetDeviceId,
    firstDateKey: firstKey,
    lastDateKey: params.dateKey,
    visitDaysCount: Math.max(1, Math.min(100000, daysCount)),
    hasSignedIn: nextSignedIn,
    isInstalledPwa: nextInstalledPwa,
    platform: detectPlatform(),
    appVersion: safeAppVersion,
    cityNameAr: safeCityName,
    notificationsGranted: notifGranted,
    userEmail: safeEmail,
    userDisplayName: safeDisplayName,
    isRealHardware,
    lastSeenIso: new Date(nowMs).toISOString().slice(0, 19),
    updatedAt: serverTimestamp(),
  });

  const persistMeta = (firstKey: string, daysCount: number) => {
    try {
      localStorage.setItem(
        VISITOR_META_STORAGE_KEY,
        JSON.stringify({
          firstDateKey: firstKey,
          lastSentDateKey: params.dateKey,
          visitDaysCount: daysCount,
          hasSignedIn: nextSignedIn,
          isInstalledPwa: nextInstalledPwa,
          metaFingerprint: fingerprint,
          lastPingMs: nowMs,
        } satisfies StoredVisitorMeta)
      );
    } catch {
      // ignore storage errors
    }
  };

  try {
    await setDoc(doc(db, 'appVisitors', safeDeviceId), buildPayload(safeDeviceId, meta.firstDateKey, nextVisitDays));
    persistMeta(meta.firstDateKey, nextVisitDays);
    return true;
  } catch (err) {
    // If localStorage meta drifted from an existing cloud record (e.g. firstDateKey immutable rule),
    // recover cleanly by creating a fresh valid device record once so real devices are never dropped.
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
      const freshId = createFallbackVisitorId();
      try {
        await setDoc(doc(db, 'appVisitors', freshId), buildPayload(freshId, params.dateKey, 1));
        safeDeviceId = freshId;
        try {
          localStorage.setItem('alhamdulillah_device_id', freshId);
        } catch {
          // ignore
        }
        persistMeta(params.dateKey, 1);
        return true;
      } catch (retryErr) {
        console.warn('Visitor telemetry retry skipped:', retryErr);
      }
    } else {
      console.warn('Visitor telemetry ping skipped:', err);
    }
    return false;
  }
}

export interface VisitorDeviceInfo {
  deviceId: string;
  platform: VisitorPlatform;
  deviceName: string;
  osName: string;
  browserName: string;
  screenInfo: string;
  hardwareInfo: string;
  localeZone: string;
  networkType: string;
  appVersion: string;
  cityNameAr: string;
  notificationsGranted: boolean;
  hasSignedIn: boolean;
  isInstalledPwa: boolean;
  userEmail: string;
  userDisplayName: string;
  gpuInfo: string;
  entryHost: string;
  isRealHardware: boolean;
  firstDateKey: string;
  lastDateKey: string;
  visitDaysCount: number;
  lastSeenIso: string;
}

export interface AppUsageAnalytics {
  totalDevices: number;
  activeToday: number;
  activeLast7Days: number;
  signedInAccounts: number;
  installedPwaCount: number;
  platformBreakdown: {
    android: number;
    ios: number;
    desktop: number;
    other: number;
  };
  devices: VisitorDeviceInfo[];
  fetchedAtLabel: string;
}

export async function fetchAppUsageAnalytics(todayDateKey: string): Promise<AppUsageAnalytics> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('OFFLINE_OR_NETWORK');
  }
  const path = 'appVisitors';
  const colRef = collection(db, path);
  try {
    const countSnap = await getCountFromServer(colRef);
    const totalDevices = countSnap.data().count;

    const recentQuery = query(colRef, orderBy('updatedAt', 'desc'), limit(500));
    const docsSnap = await getDocs(recentQuery);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const sevenDaysKey = sevenDaysAgo.toISOString().slice(0, 10);

    let activeToday = 0;
    let activeLast7Days = 0;
    let signedInAccounts = 0;
    let installedPwaCount = 0;
    const platformBreakdown = { android: 0, ios: 0, desktop: 0, other: 0 };
    const devices: VisitorDeviceInfo[] = [];

    docsSnap.forEach((docSnap) => {
      const d = docSnap.data();
      const lastKey = typeof d.lastDateKey === 'string' ? d.lastDateKey : '';
      if (lastKey === todayDateKey) activeToday += 1;
      if (lastKey >= sevenDaysKey) activeLast7Days += 1;
      if (d.hasSignedIn === true) signedInAccounts += 1;
      if (d.isInstalledPwa === true) installedPwaCount += 1;
      const platform: VisitorPlatform =
        d.platform === 'android' || d.platform === 'ios' || d.platform === 'desktop'
          ? d.platform
          : 'other';
      platformBreakdown[platform] += 1;

      const gpuInfo = typeof d.gpuInfo === 'string' && d.gpuInfo ? d.gpuInfo : '-';
      const browserName = typeof d.browserName === 'string' && d.browserName ? d.browserName : '-';
      const explicitReal = typeof d.isRealHardware === 'boolean' ? d.isRealHardware : null;
      const inferredReal =
        explicitReal !== null
          ? explicitReal
          : !(/HeadlessChrome/i.test(browserName) || /SwiftShader|llvmpipe/i.test(gpuInfo));

      devices.push({
        deviceId: typeof d.deviceId === 'string' ? d.deviceId : docSnap.id,
        platform,
        deviceName:
          typeof d.deviceName === 'string' && d.deviceName
            ? d.deviceName
            : platform === 'android'
            ? 'هاتف أندرويد'
            : platform === 'ios'
            ? 'جهاز iPhone / iPad'
            : platform === 'desktop'
            ? 'كمبيوتر'
            : 'جهاز',
        osName: typeof d.osName === 'string' && d.osName ? d.osName : '-',
        browserName,
        screenInfo: typeof d.screenInfo === 'string' && d.screenInfo ? d.screenInfo : '-',
        hardwareInfo: typeof d.hardwareInfo === 'string' && d.hardwareInfo ? d.hardwareInfo : '-',
        localeZone: typeof d.localeZone === 'string' && d.localeZone ? d.localeZone : '-',
        networkType: typeof d.networkType === 'string' && d.networkType ? d.networkType : '-',
        appVersion: typeof d.appVersion === 'string' && d.appVersion ? d.appVersion : '-',
        cityNameAr: typeof d.cityNameAr === 'string' ? d.cityNameAr : '',
        notificationsGranted: d.notificationsGranted === true,
        hasSignedIn: d.hasSignedIn === true,
        isInstalledPwa: d.isInstalledPwa === true,
        userEmail: typeof d.userEmail === 'string' ? d.userEmail : '',
        userDisplayName: typeof d.userDisplayName === 'string' ? d.userDisplayName : '',
        gpuInfo,
        entryHost: typeof d.entryHost === 'string' && d.entryHost ? d.entryHost : '-',
        isRealHardware: inferredReal,
        firstDateKey: typeof d.firstDateKey === 'string' ? d.firstDateKey : '',
        lastDateKey: lastKey,
        visitDaysCount: typeof d.visitDaysCount === 'number' ? d.visitDaysCount : 1,
        lastSeenIso: typeof d.lastSeenIso === 'string' ? d.lastSeenIso : lastKey,
      });
    });

    return {
      totalDevices,
      activeToday,
      activeLast7Days,
      signedInAccounts,
      installedPwaCount,
      platformBreakdown,
      devices,
      fetchedAtLabel: new Date().toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  } catch (error) {
    if (isTransientFirestoreError(error)) {
      throw new Error('OFFLINE_OR_NETWORK');
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteAppVisitorRecord(deviceId: string): Promise<void> {
  const safeId = clampStr(deviceId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId) return;
  const path = `appVisitors/${safeId}`;
  try {
    await deleteDoc(doc(db, 'appVisitors', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAppVisitorBatch(deviceIds: string[]): Promise<number> {
  const cleanIds = Array.from(
    new Set(deviceIds.map((id) => clampStr(id.replace(/[^a-zA-Z0-9_-]/g, ''), 128)).filter(Boolean))
  );
  if (cleanIds.length === 0) return 0;

  let deleted = 0;
  for (let i = 0; i < cleanIds.length; i += 400) {
    const chunk = cleanIds.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const id of chunk) {
      batch.delete(doc(db, 'appVisitors', id));
    }
    try {
      await batch.commit();
      deleted += chunk.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'appVisitors');
    }
  }
  return deleted;
}

// =========================================================
// Owner Creative Studio: Broadcasts, Promos, Videos & 24/7 Challenges
// =========================================================
export type OwnerContentKind = 'broadcast' | 'quote' | 'dhikr' | 'dua' | 'promo';
export type OwnerCtaTab =
  | 'none'
  | 'home'
  | 'prayers'
  | 'quran'
  | 'radio'
  | 'adhkar'
  | 'tasbih'
  | 'quiz'
  | 'qibla'
  | 'treasures'
  | 'ai_scholar';

export interface OwnerContentItem {
  id: string;
  kind: OwnerContentKind;
  title: string;
  body: string;
  reference: string;
  ctaTab: OwnerCtaTab;
  actionUrl?: string;
  ctaLabel?: string;
  imageUrl?: string;
  isPinned: boolean;
  isActive: boolean;
  authorUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export type OwnerVideoCategory = 'general' | 'quran' | 'dua' | 'reminder' | 'announcement';

export interface OwnerVideoItem {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl?: string;
  category: OwnerVideoCategory;
  isPinned: boolean;
  isActive: boolean;
  authorUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface OwnerNotificationInboxEntry {
  id: string;
  sourceType: 'content' | 'video' | 'challenge';
  kindLabel: string;
  title: string;
  body: string;
  ctaTab?: OwnerCtaTab;
  actionUrl?: string;
  createdAtMs: number;
  read: boolean;
}

export interface CommunityChallengeItem {
  id: string;
  title: string;
  description: string;
  dhikrPhrase: string;
  targetPerUser: number;
  goalTotal: number;
  totalCompletions: number;
  participantsCount: number;
  isActive: boolean;
  authorUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

const VALID_CONTENT_KINDS: OwnerContentKind[] = ['broadcast', 'quote', 'dhikr', 'dua', 'promo'];
const VALID_CTA_TABS: OwnerCtaTab[] = [
  'none',
  'home',
  'prayers',
  'quran',
  'radio',
  'adhkar',
  'tasbih',
  'quiz',
  'qibla',
  'treasures',
  'ai_scholar',
];
const VALID_VIDEO_CATEGORIES: OwnerVideoCategory[] = [
  'general',
  'quran',
  'dua',
  'reminder',
  'announcement',
];

const OWNER_CONTENT_CACHE_KEY = 'alhamdulillah_owner_content_cache_v1';
const OWNER_VIDEOS_CACHE_KEY = 'alhamdulillah_owner_videos_cache_v1';
const OWNER_INBOX_CACHE_KEY = 'alhamdulillah_owner_inbox_v1';
const CHALLENGES_CACHE_KEY = 'alhamdulillah_challenges_cache_v1';

export function readCachedOwnerContent(): OwnerContentItem[] {
  try {
    const raw = localStorage.getItem(OWNER_CONTENT_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function readCachedOwnerVideos(): OwnerVideoItem[] {
  try {
    const raw = localStorage.getItem(OWNER_VIDEOS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function readOwnerInbox(): OwnerNotificationInboxEntry[] {
  try {
    const raw = localStorage.getItem(OWNER_INBOX_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export function recordOwnerInboxItems(
  incoming: Omit<OwnerNotificationInboxEntry, 'read'>[]
): { entries: OwnerNotificationInboxEntry[]; newlyAdded: OwnerNotificationInboxEntry[] } {
  const existing = readOwnerInbox();
  const seenIds = new Set(existing.map((e) => e.id));
  const newlyAdded: OwnerNotificationInboxEntry[] = [];

  for (const item of incoming) {
    if (!item.id || seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    newlyAdded.push({ ...item, read: false });
  }

  const merged = [...newlyAdded, ...existing]
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, 60);

  if (newlyAdded.length > 0) {
    try {
      localStorage.setItem(OWNER_INBOX_CACHE_KEY, JSON.stringify(merged));
    } catch {
      // ignore storage errors
    }
  }
  return { entries: merged, newlyAdded };
}

export function markOwnerInboxAllRead(): OwnerNotificationInboxEntry[] {
  const existing = readOwnerInbox();
  const updated = existing.map((entry) => ({ ...entry, read: true }));
  try {
    localStorage.setItem(OWNER_INBOX_CACHE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
  return updated;
}

export function readCachedChallenges(): CommunityChallengeItem[] {
  try {
    const raw = localStorage.getItem(CHALLENGES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function parseOwnerContentDoc(docId: string, d: Record<string, unknown>): OwnerContentItem | null {
  if (typeof d.title !== 'string' || typeof d.body !== 'string') return null;
  const kind = VALID_CONTENT_KINDS.includes(d.kind as OwnerContentKind)
    ? (d.kind as OwnerContentKind)
    : 'broadcast';
  const ctaTab = VALID_CTA_TABS.includes(d.ctaTab as OwnerCtaTab)
    ? (d.ctaTab as OwnerCtaTab)
    : 'none';
  return {
    id: typeof d.id === 'string' ? d.id : docId,
    kind,
    title: d.title.trim().slice(0, 120),
    body: d.body.trim().slice(0, 1500),
    reference: typeof d.reference === 'string' ? d.reference.trim().slice(0, 160) : '',
    ctaTab,
    actionUrl: typeof d.actionUrl === 'string' ? d.actionUrl.trim().slice(0, 512) : '',
    ctaLabel: typeof d.ctaLabel === 'string' ? d.ctaLabel.trim().slice(0, 60) : '',
    imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl.trim().slice(0, 512) : '',
    isPinned: Boolean(d.isPinned),
    isActive: d.isActive !== false,
    authorUid: typeof d.authorUid === 'string' ? d.authorUid : '',
    createdAtMs: extractTimestampMs(d.createdAt),
    updatedAtMs: extractTimestampMs(d.updatedAt),
  };
}

function parseOwnerVideoDoc(docId: string, d: Record<string, unknown>): OwnerVideoItem | null {
  if (typeof d.title !== 'string' || typeof d.videoUrl !== 'string') return null;
  const category = VALID_VIDEO_CATEGORIES.includes(d.category as OwnerVideoCategory)
    ? (d.category as OwnerVideoCategory)
    : 'general';
  return {
    id: typeof d.id === 'string' ? d.id : docId,
    title: d.title.trim().slice(0, 140),
    description: typeof d.description === 'string' ? d.description.trim().slice(0, 800) : '',
    videoUrl: d.videoUrl.trim().slice(0, 600),
    thumbnailUrl: typeof d.thumbnailUrl === 'string' ? d.thumbnailUrl.trim().slice(0, 600) : '',
    category,
    isPinned: Boolean(d.isPinned),
    isActive: d.isActive !== false,
    authorUid: typeof d.authorUid === 'string' ? d.authorUid : '',
    createdAtMs: extractTimestampMs(d.createdAt),
    updatedAtMs: extractTimestampMs(d.updatedAt),
  };
}

function parseChallengeDoc(docId: string, d: Record<string, unknown>): CommunityChallengeItem | null {
  if (typeof d.title !== 'string' || typeof d.dhikrPhrase !== 'string') return null;
  return {
    id: typeof d.id === 'string' ? d.id : docId,
    title: d.title.trim().slice(0, 120),
    description: typeof d.description === 'string' ? d.description.trim().slice(0, 400) : '',
    dhikrPhrase: d.dhikrPhrase.trim().slice(0, 300),
    targetPerUser: Math.max(1, Math.min(10000, Math.floor(Number(d.targetPerUser) || 33))),
    goalTotal: Math.max(1, Math.min(100000000, Math.floor(Number(d.goalTotal) || 1000))),
    totalCompletions: Math.max(0, Math.floor(Number(d.totalCompletions) || 0)),
    participantsCount: Math.max(0, Math.floor(Number(d.participantsCount) || 0)),
    isActive: d.isActive !== false,
    authorUid: typeof d.authorUid === 'string' ? d.authorUid : '',
    createdAtMs: extractTimestampMs(d.createdAt),
    updatedAtMs: extractTimestampMs(d.updatedAt),
  };
}

export function subscribeActiveOwnerContent(
  onData: (items: OwnerContentItem[]) => void
): () => void {
  const path = 'appOwnerContent';
  const q = query(collection(db, path), where('isActive', '==', true), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: OwnerContentItem[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseOwnerContentDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed) items.push(parsed);
      });
      items.sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedAtMs - a.updatedAtMs;
      });
      try {
        localStorage.setItem(OWNER_CONTENT_CACHE_KEY, JSON.stringify(items));
      } catch {
        // ignore storage errors
      }
      onData(items);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllOwnerContentAdmin(
  onData: (items: OwnerContentItem[]) => void
): () => void {
  const path = 'appOwnerContent';
  const q = query(collection(db, path), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: OwnerContentItem[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseOwnerContentDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed) items.push(parsed);
      });
      items.sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedAtMs - a.updatedAtMs;
      });
      onData(items);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveOwnerContentItem(
  authorUid: string,
  input: {
    id?: string;
    kind: OwnerContentKind;
    title: string;
    body: string;
    reference?: string;
    ctaTab?: OwnerCtaTab;
    actionUrl?: string;
    ctaLabel?: string;
    imageUrl?: string;
    isPinned?: boolean;
    isActive?: boolean;
  }
): Promise<void> {
  const rawId = input.id?.trim() || `owner_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const safeId = clampStr(rawId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId) return;

  const path = `appOwnerContent/${safeId}`;
  const ref = doc(db, 'appOwnerContent', safeId);

  const kind = VALID_CONTENT_KINDS.includes(input.kind) ? input.kind : 'broadcast';
  const ctaTab = VALID_CTA_TABS.includes(input.ctaTab ?? 'none') ? (input.ctaTab ?? 'none') : 'none';
  const title = clampStr(input.title.trim(), 120);
  const body = clampStr(input.body.trim(), 1500);
  const reference = clampStr((input.reference ?? '').trim(), 160);
  const actionUrl = clampStr((input.actionUrl ?? '').trim(), 512);
  const ctaLabel = clampStr((input.ctaLabel ?? '').trim(), 60);
  const imageUrl = clampStr((input.imageUrl ?? '').trim(), 512);
  if (!title || !body) return;

  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (exists) {
      await updateDoc(ref, {
        kind,
        title,
        body,
        reference,
        ctaTab,
        actionUrl,
        ctaLabel,
        imageUrl,
        isPinned: Boolean(input.isPinned),
        isActive: input.isActive !== false,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        kind,
        title,
        body,
        reference,
        ctaTab,
        actionUrl,
        ctaLabel,
        imageUrl,
        isPinned: Boolean(input.isPinned),
        isActive: input.isActive !== false,
        authorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteOwnerContentItem(itemId: string): Promise<void> {
  const safeId = clampStr(itemId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId) return;
  const path = `appOwnerContent/${safeId}`;
  try {
    await deleteDoc(doc(db, 'appOwnerContent', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeActiveOwnerVideos(
  onData: (items: OwnerVideoItem[]) => void
): () => void {
  const path = 'appVideos';
  const q = query(collection(db, path), where('isActive', '==', true), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: OwnerVideoItem[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseOwnerVideoDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed) items.push(parsed);
      });
      items.sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedAtMs - a.updatedAtMs;
      });
      try {
        localStorage.setItem(OWNER_VIDEOS_CACHE_KEY, JSON.stringify(items));
      } catch {
        // ignore storage errors
      }
      onData(items);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllOwnerVideosAdmin(
  onData: (items: OwnerVideoItem[]) => void
): () => void {
  const path = 'appVideos';
  const q = query(collection(db, path), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: OwnerVideoItem[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseOwnerVideoDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed) items.push(parsed);
      });
      items.sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedAtMs - a.updatedAtMs;
      });
      onData(items);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveOwnerVideoItem(
  authorUid: string,
  input: {
    id?: string;
    title: string;
    description?: string;
    videoUrl: string;
    thumbnailUrl?: string;
    category?: OwnerVideoCategory;
    isPinned?: boolean;
    isActive?: boolean;
  }
): Promise<void> {
  const rawId = input.id?.trim() || `video_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const safeId = clampStr(rawId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId) return;

  const path = `appVideos/${safeId}`;
  const ref = doc(db, 'appVideos', safeId);

  const title = clampStr(input.title.trim(), 140);
  const description = clampStr((input.description ?? '').trim(), 800);
  const videoUrl = clampStr(input.videoUrl.trim(), 600);
  const thumbnailUrl = clampStr((input.thumbnailUrl ?? '').trim(), 600);
  const category = VALID_VIDEO_CATEGORIES.includes(input.category ?? 'general')
    ? (input.category ?? 'general')
    : 'general';
  if (!title || !videoUrl) return;

  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (exists) {
      await updateDoc(ref, {
        title,
        description,
        videoUrl,
        thumbnailUrl,
        category,
        isPinned: Boolean(input.isPinned),
        isActive: input.isActive !== false,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        title,
        description,
        videoUrl,
        thumbnailUrl,
        category,
        isPinned: Boolean(input.isPinned),
        isActive: input.isActive !== false,
        authorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteOwnerVideoItem(videoId: string): Promise<void> {
  const safeId = clampStr(videoId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId) return;
  const path = `appVideos/${safeId}`;
  try {
    await deleteDoc(doc(db, 'appVideos', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeActiveChallenges(
  onData: (items: CommunityChallengeItem[]) => void
): () => void {
  const path = 'appChallenges';
  const q = query(collection(db, path), where('isActive', '==', true), limit(25));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: CommunityChallengeItem[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseChallengeDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed) items.push(parsed);
      });
      items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      try {
        localStorage.setItem(CHALLENGES_CACHE_KEY, JSON.stringify(items));
      } catch {
        // ignore storage errors
      }
      onData(items);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllChallengesAdmin(
  onData: (items: CommunityChallengeItem[]) => void
): () => void {
  const path = 'appChallenges';
  const q = query(collection(db, path), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: CommunityChallengeItem[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseChallengeDoc(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (parsed) items.push(parsed);
      });
      items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveCommunityChallenge(
  authorUid: string,
  input: {
    id?: string;
    title: string;
    description?: string;
    dhikrPhrase: string;
    targetPerUser: number;
    goalTotal: number;
    isActive?: boolean;
  }
): Promise<void> {
  const rawId = input.id?.trim() || `challenge_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const safeId = clampStr(rawId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId) return;

  const path = `appChallenges/${safeId}`;
  const ref = doc(db, 'appChallenges', safeId);

  const title = clampStr(input.title.trim(), 120);
  const description = clampStr((input.description ?? '').trim(), 400);
  const dhikrPhrase = clampStr(input.dhikrPhrase.trim(), 300);
  const targetPerUser = Math.max(1, Math.min(10000, Math.floor(input.targetPerUser || 33)));
  const goalTotal = Math.max(1, Math.min(100000000, Math.floor(input.goalTotal || 1000)));
  if (!title || !dhikrPhrase) return;

  let exists = false;
  try {
    const snap = await getDoc(ref);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (exists) {
      await updateDoc(ref, {
        title,
        description,
        dhikrPhrase,
        targetPerUser,
        goalTotal,
        isActive: input.isActive !== false,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        title,
        description,
        dhikrPhrase,
        targetPerUser,
        goalTotal,
        totalCompletions: 0,
        participantsCount: 0,
        isActive: input.isActive !== false,
        authorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function contributeToChallenge(params: {
  challengeId: string;
  deltaCount: number;
  isFirstContributionOnDevice: boolean;
}): Promise<void> {
  const safeId = clampStr(params.challengeId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId) return;
  const boundedDelta = Math.max(1, Math.min(100, Math.floor(params.deltaCount || 1)));
  const path = `appChallenges/${safeId}`;
  const ref = doc(db, 'appChallenges', safeId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const d = snap.data();
    if (d.isActive !== true) return;
    const curTotal = Math.max(0, Math.floor(Number(d.totalCompletions) || 0));
    const curParts = Math.max(0, Math.floor(Number(d.participantsCount) || 0));

    await updateDoc(ref, {
      totalCompletions: curTotal + boundedDelta,
      participantsCount: params.isFirstContributionOnDevice ? curParts + 1 : curParts,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCommunityChallenge(challengeId: string): Promise<void> {
  const safeId = clampStr(challengeId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId) return;
  const path = `appChallenges/${safeId}`;
  try {
    await deleteDoc(doc(db, 'appChallenges', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =========================================================
// Public Aggregate User Counts (No PII, visible to all users)
// =========================================================
export interface PublicAppStats {
  totalUsers: number;
  activeToday: number;
  activeLast7Days: number;
  installedPwaCount: number;
  signedInCount: number;
  liveNowCount: number;
  updatedAtMs: number;
}

const PUBLIC_APP_STATS_CACHE_KEY = 'alhamdulillah_public_app_stats_v1';

export function readCachedPublicAppStats(): PublicAppStats | null {
  try {
    const raw = localStorage.getItem(PUBLIC_APP_STATS_CACHE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<PublicAppStats>;
    if (typeof d.totalUsers === 'number' && Number.isFinite(d.totalUsers)) {
      return {
        totalUsers: Math.max(0, Math.floor(d.totalUsers)),
        activeToday: Math.max(0, Math.floor(d.activeToday ?? 0)),
        activeLast7Days: Math.max(0, Math.floor(d.activeLast7Days ?? 0)),
        installedPwaCount: Math.max(0, Math.floor(d.installedPwaCount ?? 0)),
        signedInCount: Math.max(0, Math.floor(d.signedInCount ?? 0)),
        liveNowCount: Math.max(0, Math.floor(d.liveNowCount ?? 0)),
        updatedAtMs: typeof d.updatedAtMs === 'number' ? d.updatedAtMs : 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function writeCachedPublicAppStats(stats: PublicAppStats): void {
  try {
    localStorage.setItem(PUBLIC_APP_STATS_CACHE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export function mergePublicAppStats(
  a: PublicAppStats | null,
  b: PublicAppStats | null
): PublicAppStats | null {
  if (!a && !b) return null;
  if (!a) return b;
  if (!b) return a;
  return {
    totalUsers: Math.max(a.totalUsers, b.totalUsers),
    activeToday: Math.max(a.activeToday, b.activeToday),
    activeLast7Days: Math.max(a.activeLast7Days, b.activeLast7Days),
    installedPwaCount: Math.max(a.installedPwaCount, b.installedPwaCount),
    signedInCount: Math.max(a.signedInCount, b.signedInCount),
    liveNowCount: Math.max(a.liveNowCount, b.liveNowCount),
    updatedAtMs: Math.max(a.updatedAtMs, b.updatedAtMs),
  };
}

export async function fetchPublicAppStatsFromServer(): Promise<PublicAppStats | null> {
  try {
    const res = await fetch('/api/public-stats', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<PublicAppStats> & { ok?: boolean };
    if (!data.ok || typeof data.totalUsers !== 'number') return null;
    return {
      totalUsers: Math.max(0, Math.floor(data.totalUsers)),
      activeToday: Math.max(0, Math.floor(data.activeToday ?? 0)),
      activeLast7Days: Math.max(0, Math.floor(data.activeLast7Days ?? 0)),
      installedPwaCount: Math.max(0, Math.floor(data.installedPwaCount ?? 0)),
      signedInCount: Math.max(0, Math.floor(data.signedInCount ?? 0)),
      liveNowCount: Math.max(0, Math.floor(data.liveNowCount ?? 0)),
      updatedAtMs: typeof data.updatedAtMs === 'number' ? data.updatedAtMs : Date.now(),
    };
  } catch {
    return null;
  }
}

export function subscribePublicAppStats(
  onData: (stats: PublicAppStats | null) => void
): () => void {
  const ref = doc(db, 'appPublicStats', 'summary');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      const parsed: PublicAppStats = {
        totalUsers: Math.max(0, Math.floor(Number(d.totalUsers) || 0)),
        activeToday: Math.max(0, Math.floor(Number(d.activeToday) || 0)),
        activeLast7Days: Math.max(0, Math.floor(Number(d.activeLast7Days) || 0)),
        installedPwaCount: Math.max(0, Math.floor(Number(d.installedPwaCount) || 0)),
        signedInCount: Math.max(0, Math.floor(Number(d.signedInCount) || 0)),
        liveNowCount: Math.max(0, Math.floor(Number(d.liveNowCount) || 0)),
        updatedAtMs: extractTimestampMs(d.updatedAt) || Date.now(),
      };
      onData(parsed);
    },
    () => {
      // Keep non-fatal fallback on transient read/offline errors
    }
  );
}

export async function publishPublicAppStatsSummary(
  stats: Omit<PublicAppStats, 'updatedAtMs'>
): Promise<void> {
  const clampInt = (n: number) => Math.max(0, Math.min(100_000_000, Math.floor(n || 0)));
  try {
    await setDoc(doc(db, 'appPublicStats', 'summary'), {
      statId: 'summary',
      totalUsers: clampInt(stats.totalUsers),
      activeToday: clampInt(stats.activeToday),
      activeLast7Days: clampInt(stats.activeLast7Days),
      installedPwaCount: clampInt(stats.installedPwaCount),
      signedInCount: clampInt(stats.signedInCount),
      liveNowCount: clampInt(stats.liveNowCount),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking: only admin owner has permission to update this aggregate doc
  }
}

// =========================================================
// Supervisors, Granular Permissions Linking, & Team Messaging
// =========================================================
export type SupervisorPermissionKey =
  | 'canPublishContent'
  | 'canManageVideos'
  | 'canManageChallenges'
  | 'canSendPush'
  | 'canModerateReviews'
  | 'canBroadcastUpdates'
  | 'canMessageTeam'
  | 'canCreateGroups'
  | 'canPinMessages'
  | 'canDeleteMessages'
  | 'canLockChannels'
  | 'canSendAnnouncements';

export type SupervisorPermissions = Record<SupervisorPermissionKey, boolean>;

export const DEFAULT_SUPERVISOR_PERMISSIONS: SupervisorPermissions = {
  canPublishContent: true,
  canManageVideos: true,
  canManageChallenges: false,
  canSendPush: false,
  canModerateReviews: false,
  canBroadcastUpdates: false,
  canMessageTeam: true,
  canCreateGroups: false,
  canPinMessages: true,
  canDeleteMessages: false,
  canLockChannels: false,
  canSendAnnouncements: true,
};

export const SUPERVISOR_PERMISSION_META: {
  key: SupervisorPermissionKey;
  label: string;
  description: string;
  group?: 'content' | 'chat';
}[] = [
  {
    key: 'canPublishContent',
    label: 'نشر المنشورات والأذكار',
    description: 'إضافة وتعديل الرسائل والإعلانات المثبتة في الرئيسية',
    group: 'content',
  },
  {
    key: 'canManageVideos',
    label: 'إدارة الفيديوهات',
    description: 'رفع وإضافة وتعديل فيديوهات التطبيق لجميع المستخدمين',
    group: 'content',
  },
  {
    key: 'canManageChallenges',
    label: 'إدارة التحديات الجماعية',
    description: 'إنشاء وتعديل تحديات الذكر والتسبيح اليومية',
    group: 'content',
  },
  {
    key: 'canSendPush',
    label: 'إرسال الإشعارات الخارجية',
    description: 'بث تنبيهات فورية تصل لهواتف المستخدمين خارج التطبيق',
    group: 'content',
  },
  {
    key: 'canModerateReviews',
    label: 'مراجعة وحذف التعليقات',
    description: 'متابعة تقييمات المستخدمين وحذف التعليقات المخالفة',
    group: 'content',
  },
  {
    key: 'canBroadcastUpdates',
    label: 'تعميم تحديثات التطبيق',
    description: 'دفع التحديثات الفورية لتصل لجميع المستخدمين فوراً',
    group: 'content',
  },
  {
    key: 'canMessageTeam',
    label: 'المراسلة في الدردشة والمجموعات',
    description: 'استقبال والرد على الرسائل الخاصة والمجموعات مع المالك',
    group: 'chat',
  },
  {
    key: 'canCreateGroups',
    label: 'إنشاء مجموعات عمل جديدة',
    description: 'السماح للمشرف بإنشاء قنوات ومجموعات تنسيق داخل الدردشة',
    group: 'chat',
  },
  {
    key: 'canPinMessages',
    label: 'تثبيت الرسائل والإعلانات',
    description: 'تثبيت أو إلغاء تثبيت الرسائل المهمة أعلى المحادثة',
    group: 'chat',
  },
  {
    key: 'canDeleteMessages',
    label: 'حذف رسائل المحادثة',
    description: 'إزالة الرسائل من قنوات المشرفين لضبط النظام',
    group: 'chat',
  },
  {
    key: 'canLockChannels',
    label: 'قفل وفتح الكتابة بالقنوات',
    description: 'تحويل القناة لوضع الإعلان فقط أو إعادة فتحها للمشرفين',
    group: 'chat',
  },
  {
    key: 'canSendAnnouncements',
    label: 'إرسال إعلانات ومهام عاجلة',
    description: 'نشر رسائل إعلان أو تكليف مميزة مع إشعار فوري خارج التطبيق',
    group: 'chat',
  },
];

export interface SupervisorInviteRecord {
  id: string;
  email: string;
  name: string;
  roleTitle: string;
  permissions: SupervisorPermissions;
  isActive: boolean;
  linkedUid?: string;
  createdByUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AppSupervisorRecord {
  uid: string;
  inviteId: string;
  name: string;
  roleTitle: string;
  permissions: SupervisorPermissions;
  isActive: boolean;
  lastSeenAtMs: number;
  updatedAtMs: number;
}

export type SupervisorMessageType = 'text' | 'announcement' | 'task' | 'dua';

export interface SupervisorChannel {
  id: string;
  type: 'group' | 'direct';
  title: string;
  description: string;
  memberUids: string[];
  isTeamWide: boolean;
  isLocked?: boolean;
  pinnedMessageId?: string;
  pinnedMessageText?: string;
  pinnedMessageBy?: string;
  announcementBanner?: string;
  createdByUid: string;
  lastMessageText: string;
  lastMessageSenderName: string;
  lastMessageAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SupervisorMessage {
  id: string;
  channelId: string;
  senderUid: string;
  senderName: string;
  senderRole: string;
  text: string;
  priority: 'normal' | 'urgent';
  messageType: SupervisorMessageType;
  replyToId?: string;
  replyToText?: string;
  replyToSender?: string;
  reactions?: Record<string, string[]>;
  editedAtMs?: number;
  createdAtMs: number;
}

export function sanitizeSupervisorPermissions(raw: unknown): SupervisorPermissions {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    canPublishContent: Boolean(r.canPublishContent),
    canManageVideos: Boolean(r.canManageVideos),
    canManageChallenges: Boolean(r.canManageChallenges),
    canSendPush: Boolean(r.canSendPush),
    canModerateReviews: Boolean(r.canModerateReviews),
    canBroadcastUpdates: Boolean(r.canBroadcastUpdates),
    canMessageTeam: r.canMessageTeam !== false,
    canCreateGroups: Boolean(r.canCreateGroups),
    canPinMessages: Boolean(r.canPinMessages),
    canDeleteMessages: Boolean(r.canDeleteMessages),
    canLockChannels: Boolean(r.canLockChannels),
    canSendAnnouncements: Boolean(r.canSendAnnouncements),
  };
}

function makeSupervisorInviteId(email: string): string {
  const slug = email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 72);
  let hash = 0;
  for (let i = 0; i < email.length; i += 1) {
    hash = (hash * 31 + email.charCodeAt(i)) >>> 0;
  }
  return `inv_${slug || 'sup'}_${hash.toString(36)}`.slice(0, 120);
}

function parseSupervisorInviteDoc(id: string, d: Record<string, unknown>): SupervisorInviteRecord {
  return {
    id,
    email: typeof d.email === 'string' ? d.email.trim().toLowerCase() : '',
    name: typeof d.name === 'string' && d.name ? d.name : 'مشرف',
    roleTitle: typeof d.roleTitle === 'string' && d.roleTitle ? d.roleTitle : 'مشرف',
    permissions: sanitizeSupervisorPermissions(d.permissions),
    isActive: Boolean(d.isActive),
    linkedUid: typeof d.linkedUid === 'string' && d.linkedUid ? d.linkedUid : undefined,
    createdByUid: typeof d.createdByUid === 'string' ? d.createdByUid : '',
    createdAtMs: extractTimestampMs(d.createdAt),
    updatedAtMs: extractTimestampMs(d.updatedAt),
  };
}

function parseAppSupervisorDoc(uid: string, d: Record<string, unknown>): AppSupervisorRecord {
  return {
    uid,
    inviteId: typeof d.inviteId === 'string' ? d.inviteId : '',
    name: typeof d.name === 'string' && d.name ? d.name : 'مشرف',
    roleTitle: typeof d.roleTitle === 'string' && d.roleTitle ? d.roleTitle : 'مشرف',
    permissions: sanitizeSupervisorPermissions(d.permissions),
    isActive: Boolean(d.isActive),
    lastSeenAtMs: extractTimestampMs(d.lastSeenAt),
    updatedAtMs: extractTimestampMs(d.updatedAt),
  };
}

function parseSupervisorChannelDoc(id: string, d: Record<string, unknown>): SupervisorChannel {
  return {
    id,
    type: d.type === 'direct' ? 'direct' : 'group',
    title: typeof d.title === 'string' && d.title ? d.title : 'قناة الفريق',
    description: typeof d.description === 'string' ? d.description : '',
    memberUids: Array.isArray(d.memberUids)
      ? d.memberUids.filter((u): u is string => typeof u === 'string' && u.length > 0)
      : [],
    isTeamWide: Boolean(d.isTeamWide),
    isLocked: Boolean(d.isLocked),
    pinnedMessageId: typeof d.pinnedMessageId === 'string' ? d.pinnedMessageId : '',
    pinnedMessageText: typeof d.pinnedMessageText === 'string' ? d.pinnedMessageText : '',
    pinnedMessageBy: typeof d.pinnedMessageBy === 'string' ? d.pinnedMessageBy : '',
    announcementBanner: typeof d.announcementBanner === 'string' ? d.announcementBanner : '',
    createdByUid: typeof d.createdByUid === 'string' ? d.createdByUid : '',
    lastMessageText: typeof d.lastMessageText === 'string' ? d.lastMessageText : '',
    lastMessageSenderName: typeof d.lastMessageSenderName === 'string' ? d.lastMessageSenderName : '',
    lastMessageAtMs: typeof d.lastMessageAtMs === 'number' ? d.lastMessageAtMs : 0,
    createdAtMs: extractTimestampMs(d.createdAt),
    updatedAtMs: extractTimestampMs(d.updatedAt),
  };
}

function parseReactionsMap(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, string[]> = {};
  for (const [emoji, list] of Object.entries(raw as Record<string, unknown>).slice(0, 10)) {
    if (Array.isArray(list)) {
      const clean = list.filter((u): u is string => typeof u === 'string' && u.length > 0).slice(0, 50);
      if (clean.length > 0) result[emoji] = clean;
    }
  }
  return result;
}

export async function syncSupervisorsToServer(
  idToken: string,
  invites: SupervisorInviteRecord[]
): Promise<void> {
  if (!idToken) return;
  try {
    await fetch('/api/owner/supervisors/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        supervisors: invites.map((inv) => ({
          id: inv.id,
          uid: inv.linkedUid || '',
          email: inv.email,
          name: inv.name,
          roleTitle: inv.roleTitle,
          permissions: inv.permissions,
          isActive: inv.isActive,
        })),
      }),
    });
  } catch {
    // non-blocking
  }
}

export function subscribeSupervisorInvitesAdmin(
  onData: (items: SupervisorInviteRecord[]) => void
): () => void {
  const q = query(collection(db, 'appSupervisorInvites'), orderBy('updatedAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: SupervisorInviteRecord[] = [];
      snap.forEach((docSnap) => {
        items.push(parseSupervisorInviteDoc(docSnap.id, docSnap.data()));
      });
      onData(items);
    },
    (err) => {
      if (!isTransientFirestoreError(err)) {
        // non-fatal
      }
    }
  );
}

export function subscribeAllSupervisorsTeam(
  onData: (items: AppSupervisorRecord[]) => void
): () => void {
  const q = query(collection(db, 'appSupervisors'), orderBy('updatedAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: AppSupervisorRecord[] = [];
      snap.forEach((docSnap) => {
        items.push(parseAppSupervisorDoc(docSnap.id, docSnap.data()));
      });
      onData(items);
    },
    () => {
      // non-fatal
    }
  );
}

export function subscribeMySupervisorAccess(params: {
  uid: string;
  email: string;
  emailVerified: boolean;
  onData: (record: AppSupervisorRecord | null) => void;
}): () => void {
  const normalizedEmail = params.email.trim().toLowerCase();
  if (!params.uid || !normalizedEmail || !params.emailVerified) {
    params.onData(null);
    return () => {};
  }

  let latestSupervisorDoc: AppSupervisorRecord | null = null;
  let latestMatchingInvite: SupervisorInviteRecord | null = null;
  let claiming = false;

  const tryClaimOrSync = async (invite: SupervisorInviteRecord) => {
    if (claiming) return;
    claiming = true;
    try {
      const supRef = doc(db, 'appSupervisors', params.uid);
      const existingSnap = await getDoc(supRef);
      if (!existingSnap.exists()) {
        if (!invite.isActive) return;
        await setDoc(supRef, {
          uid: params.uid,
          inviteId: invite.id,
          name: clampStr(invite.name || 'مشرف', 80),
          roleTitle: clampStr(invite.roleTitle || 'مشرف', 80),
          permissions: invite.permissions,
          isActive: invite.isActive,
          lastSeenAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const cur = existingSnap.data();
        const permsChanged =
          JSON.stringify(sanitizeSupervisorPermissions(cur.permissions)) !==
          JSON.stringify(invite.permissions);
        const statusChanged =
          Boolean(cur.isActive) !== invite.isActive ||
          cur.name !== invite.name ||
          cur.roleTitle !== invite.roleTitle;
        if (invite.isActive && (permsChanged || statusChanged)) {
          await updateDoc(supRef, {
            name: clampStr(invite.name || 'مشرف', 80),
            roleTitle: clampStr(invite.roleTitle || 'مشرف', 80),
            permissions: invite.permissions,
            isActive: invite.isActive,
            lastSeenAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (invite.isActive && invite.linkedUid !== params.uid) {
        await updateDoc(doc(db, 'appSupervisorInvites', invite.id), {
          linkedUid: params.uid,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // handled silently if suspended or offline
    } finally {
      claiming = false;
    }
  };

  const emitEffective = () => {
    if (latestMatchingInvite) {
      if (!latestMatchingInvite.isActive) {
        params.onData(null);
        return;
      }
      if (latestSupervisorDoc) {
        params.onData({
          ...latestSupervisorDoc,
          name: latestMatchingInvite.name,
          roleTitle: latestMatchingInvite.roleTitle,
          permissions: latestMatchingInvite.permissions,
          isActive: latestMatchingInvite.isActive && latestSupervisorDoc.isActive,
        });
        return;
      }
    }
    params.onData(latestSupervisorDoc && latestSupervisorDoc.isActive ? latestSupervisorDoc : null);
  };

  const unsubSup = onSnapshot(
    doc(db, 'appSupervisors', params.uid),
    (snap) => {
      latestSupervisorDoc = snap.exists() ? parseAppSupervisorDoc(snap.id, snap.data()) : null;
      emitEffective();
    },
    () => {
      latestSupervisorDoc = null;
      emitEffective();
    }
  );

  const inviteQuery = query(
    collection(db, 'appSupervisorInvites'),
    where('email', '==', normalizedEmail),
    limit(5)
  );
  const unsubInvite = onSnapshot(
    inviteQuery,
    (snap) => {
      let picked: SupervisorInviteRecord | null = null;
      for (const docSnap of snap.docs) {
        const parsed = parseSupervisorInviteDoc(docSnap.id, docSnap.data());
        if (!picked || parsed.isActive) picked = parsed;
      }
      latestMatchingInvite = picked;
      if (picked?.isActive) {
        void tryClaimOrSync(picked);
      }
      emitEffective();
    },
    () => {
      // non-fatal
    }
  );

  return () => {
    unsubSup();
    unsubInvite();
  };
}

export async function ensureTeamAllChannel(ownerUid: string): Promise<void> {
  const ref = doc(db, 'supervisorChannels', 'team_all');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: 'team_all',
        type: 'group',
        title: 'غرفة الإدارة والمشرفين الموحدة',
        description: 'مجموعة عامة تجمع المالك وجميع المشرفين للتنسيق الفوري',
        memberUids: [ownerUid],
        isTeamWide: true,
        createdByUid: ownerUid,
        lastMessageText: '',
        lastMessageSenderName: '',
        lastMessageAtMs: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // non-fatal
  }
}

export async function saveSupervisorInviteAndSync(params: {
  ownerUid: string;
  idToken: string;
  existingId?: string;
  email: string;
  name: string;
  roleTitle: string;
  permissions: SupervisorPermissions;
  isActive: boolean;
  allCurrentInvites: SupervisorInviteRecord[];
}): Promise<SupervisorInviteRecord> {
  const cleanEmail = clampStr(params.email.trim().toLowerCase(), 120);
  const inviteId = params.existingId || makeSupervisorInviteId(cleanEmail);
  const cleanName = clampStr(params.name.trim() || 'مشرف', 80);
  const cleanRole = clampStr(params.roleTitle.trim() || 'مشرف', 80);
  const cleanPerms = sanitizeSupervisorPermissions(params.permissions);

  let resolvedUid =
    params.allCurrentInvites.find((i) => i.id === inviteId)?.linkedUid || '';

  if (!resolvedUid && params.idToken) {
    try {
      const res = await fetch('/api/owner/resolve-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.idToken}`,
        },
        body: JSON.stringify({ email: cleanEmail }),
      });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; uid?: string | null };
        if (data.ok && typeof data.uid === 'string' && data.uid) {
          resolvedUid = data.uid;
        }
      }
    } catch {
      // user can claim upon first sign-in
    }
  }

  const inviteRef = doc(db, 'appSupervisorInvites', inviteId);
  const inviteSnap = await getDoc(inviteRef);
  const existingData = inviteSnap.exists() ? inviteSnap.data() : null;
  if (!resolvedUid && typeof existingData?.linkedUid === 'string') {
    resolvedUid = existingData.linkedUid;
  }

  if (inviteSnap.exists()) {
    await updateDoc(inviteRef, {
      email: cleanEmail,
      name: cleanName,
      roleTitle: cleanRole,
      permissions: cleanPerms,
      isActive: params.isActive,
      ...(resolvedUid ? { linkedUid: resolvedUid } : {}),
      updatedAt: serverTimestamp(),
    });
  } else {
    await setDoc(inviteRef, {
      id: inviteId,
      email: cleanEmail,
      name: cleanName,
      roleTitle: cleanRole,
      permissions: cleanPerms,
      isActive: params.isActive,
      ...(resolvedUid ? { linkedUid: resolvedUid } : {}),
      createdByUid: params.ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (resolvedUid) {
    const supRef = doc(db, 'appSupervisors', resolvedUid);
    const supSnap = await getDoc(supRef);
    if (supSnap.exists()) {
      await updateDoc(supRef, {
        name: cleanName,
        roleTitle: cleanRole,
        permissions: cleanPerms,
        isActive: params.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(supRef, {
        uid: resolvedUid,
        inviteId,
        name: cleanName,
        roleTitle: cleanRole,
        permissions: cleanPerms,
        isActive: params.isActive,
        lastSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  await ensureTeamAllChannel(params.ownerUid);

  const savedRecord: SupervisorInviteRecord = {
    id: inviteId,
    email: cleanEmail,
    name: cleanName,
    roleTitle: cleanRole,
    permissions: cleanPerms,
    isActive: params.isActive,
    linkedUid: resolvedUid || undefined,
    createdByUid: params.ownerUid,
    createdAtMs: extractTimestampMs(existingData?.createdAt) || Date.now(),
    updatedAtMs: Date.now(),
  };

  const merged = [
    savedRecord,
    ...params.allCurrentInvites.filter((i) => i.id !== inviteId),
  ];
  await syncSupervisorsToServer(params.idToken, merged);
  return savedRecord;
}

export async function deleteSupervisorInviteAndLink(params: {
  idToken: string;
  invite: SupervisorInviteRecord;
  allCurrentInvites: SupervisorInviteRecord[];
}): Promise<void> {
  await deleteDoc(doc(db, 'appSupervisorInvites', params.invite.id));
  if (params.invite.linkedUid) {
    await deleteDoc(doc(db, 'appSupervisors', params.invite.linkedUid)).catch(() => {});
  }
  const remaining = params.allCurrentInvites.filter((i) => i.id !== params.invite.id);
  await syncSupervisorsToServer(params.idToken, remaining);
}

export async function createOrGetDirectSupervisorChannel(params: {
  ownerUid: string;
  supervisorUid: string;
  supervisorName: string;
  supervisorRoleTitle: string;
}): Promise<SupervisorChannel> {
  const safeSupUid = clampStr(params.supervisorUid.replace(/[^a-zA-Z0-9_-]/g, ''), 100);
  const channelId = `dm_${safeSupUid}`.slice(0, 128);
  const ref = doc(db, 'supervisorChannels', channelId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return parseSupervisorChannelDoc(snap.id, snap.data());
  }

  const cleanTitle = clampStr(`محادثة خاصة · ${params.supervisorName}`, 120);
  const cleanDesc = clampStr(`تواصل خاص مباشر بين المالك و ${params.supervisorRoleTitle}`, 300);
  await setDoc(ref, {
    id: channelId,
    type: 'direct',
    title: cleanTitle,
    description: cleanDesc,
    memberUids: [params.ownerUid, params.supervisorUid],
    isTeamWide: false,
    createdByUid: params.ownerUid,
    lastMessageText: '',
    lastMessageSenderName: '',
    lastMessageAtMs: Date.now(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return {
    id: channelId,
    type: 'direct',
    title: cleanTitle,
    description: cleanDesc,
    memberUids: [params.ownerUid, params.supervisorUid],
    isTeamWide: false,
    createdByUid: params.ownerUid,
    lastMessageText: '',
    lastMessageSenderName: '',
    lastMessageAtMs: Date.now(),
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export async function createSupervisorGroupChannel(params: {
  ownerUid: string;
  title: string;
  description: string;
  memberUids: string[];
}): Promise<SupervisorChannel> {
  const channelId = `grp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanTitle = clampStr(params.title.trim() || 'مجموعة عمل المشرفين', 120);
  const cleanDesc = clampStr(params.description.trim() || 'مجموعة تنسيق مخصصة', 300);
  const uniqueMembers = Array.from(new Set([params.ownerUid, ...params.memberUids])).slice(0, 50);

  await setDoc(doc(db, 'supervisorChannels', channelId), {
    id: channelId,
    type: 'group',
    title: cleanTitle,
    description: cleanDesc,
    memberUids: uniqueMembers,
    isTeamWide: false,
    createdByUid: params.ownerUid,
    lastMessageText: '',
    lastMessageSenderName: '',
    lastMessageAtMs: Date.now(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return {
    id: channelId,
    type: 'group',
    title: cleanTitle,
    description: cleanDesc,
    memberUids: uniqueMembers,
    isTeamWide: false,
    createdByUid: params.ownerUid,
    lastMessageText: '',
    lastMessageSenderName: '',
    lastMessageAtMs: Date.now(),
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export async function deleteSupervisorChannel(channelId: string): Promise<void> {
  const safeId = clampStr(channelId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId || safeId === 'team_all') return;
  await deleteDoc(doc(db, 'supervisorChannels', safeId));
}

export function subscribeSupervisorChannels(params: {
  uid: string;
  isOwner: boolean;
  onData: (channels: SupervisorChannel[]) => void;
}): () => void {
  if (!params.uid) {
    params.onData([]);
    return () => {};
  }

  if (params.isOwner) {
    const q = query(collection(db, 'supervisorChannels'), orderBy('updatedAt', 'desc'), limit(60));
    return onSnapshot(
      q,
      (snap) => {
        const list: SupervisorChannel[] = [];
        snap.forEach((docSnap) => list.push(parseSupervisorChannelDoc(docSnap.id, docSnap.data())));
        list.sort((a, b) => (b.lastMessageAtMs || b.updatedAtMs) - (a.lastMessageAtMs || a.updatedAtMs));
        params.onData(list);
      },
      () => {}
    );
  }

  const teamWideMap = new Map<string, SupervisorChannel>();
  const directMap = new Map<string, SupervisorChannel>();

  const emitMerged = () => {
    const combined = new Map<string, SupervisorChannel>();
    for (const [k, v] of teamWideMap.entries()) combined.set(k, v);
    for (const [k, v] of directMap.entries()) combined.set(k, v);
    const sorted = Array.from(combined.values()).sort(
      (a, b) => (b.lastMessageAtMs || b.updatedAtMs) - (a.lastMessageAtMs || a.updatedAtMs)
    );
    params.onData(sorted);
  };

  const qWide = query(collection(db, 'supervisorChannels'), where('isTeamWide', '==', true), limit(25));
  const qMember = query(
    collection(db, 'supervisorChannels'),
    where('memberUids', 'array-contains', params.uid),
    limit(40)
  );

  const unsub1 = onSnapshot(
    qWide,
    (snap) => {
      teamWideMap.clear();
      snap.forEach((docSnap) =>
        teamWideMap.set(docSnap.id, parseSupervisorChannelDoc(docSnap.id, docSnap.data()))
      );
      emitMerged();
    },
    () => {}
  );

  const unsub2 = onSnapshot(
    qMember,
    (snap) => {
      directMap.clear();
      snap.forEach((docSnap) =>
        directMap.set(docSnap.id, parseSupervisorChannelDoc(docSnap.id, docSnap.data()))
      );
      emitMerged();
    },
    () => {}
  );

  return () => {
    unsub1();
    unsub2();
  };
}

export function subscribeChannelMessages(
  channelId: string,
  onData: (messages: SupervisorMessage[]) => void
): () => void {
  const safeId = clampStr(channelId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, 'supervisorChannels', safeId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(150)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: SupervisorMessage[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const msgTypeRaw = d.messageType;
        const messageType: SupervisorMessageType =
          msgTypeRaw === 'announcement' || msgTypeRaw === 'task' || msgTypeRaw === 'dua'
            ? msgTypeRaw
            : 'text';
        list.push({
          id: docSnap.id,
          channelId: safeId,
          senderUid: typeof d.senderUid === 'string' ? d.senderUid : '',
          senderName: typeof d.senderName === 'string' ? d.senderName : 'عضو الفريق',
          senderRole: typeof d.senderRole === 'string' ? d.senderRole : 'مشرف',
          text: typeof d.text === 'string' ? d.text : '',
          priority: d.priority === 'urgent' ? 'urgent' : 'normal',
          messageType,
          replyToId: typeof d.replyToId === 'string' ? d.replyToId : undefined,
          replyToText: typeof d.replyToText === 'string' ? d.replyToText : undefined,
          replyToSender: typeof d.replyToSender === 'string' ? d.replyToSender : undefined,
          reactions: parseReactionsMap(d.reactions),
          editedAtMs: typeof d.editedAtMs === 'number' ? d.editedAtMs : undefined,
          createdAtMs: extractTimestampMs(d.createdAt),
        });
      });
      onData(list);
    },
    () => {}
  );
}

export async function sendSupervisorMessage(params: {
  channel: SupervisorChannel;
  senderUid: string;
  senderName: string;
  senderRole: string;
  text: string;
  priority: 'normal' | 'urgent';
  messageType?: SupervisorMessageType;
  replyTo?: { id: string; text: string; senderName: string } | null;
  idToken?: string;
}): Promise<void> {
  const cleanText = clampStr(params.text.trim(), 1500);
  if (!cleanText) return;
  const msgId = `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const nowMs = Date.now();
  const messageType: SupervisorMessageType = params.messageType ?? 'text';

  const payload: Record<string, unknown> = {
    id: msgId,
    channelId: params.channel.id,
    senderUid: params.senderUid,
    senderName: clampStr(params.senderName || 'عضو الفريق', 80),
    senderRole: clampStr(params.senderRole || 'مشرف', 80),
    text: cleanText,
    priority: params.priority,
    messageType,
    createdAt: serverTimestamp(),
  };

  if (params.replyTo?.id) {
    payload.replyToId = clampStr(params.replyTo.id, 128);
    payload.replyToText = clampStr(params.replyTo.text || '', 240);
    payload.replyToSender = clampStr(params.replyTo.senderName || 'عضو', 80);
  }

  await setDoc(doc(db, 'supervisorChannels', params.channel.id, 'messages', msgId), payload);

  await updateDoc(doc(db, 'supervisorChannels', params.channel.id), {
    lastMessageText: clampStr(cleanText, 400),
    lastMessageSenderName: clampStr(params.senderName || 'عضو الفريق', 80),
    lastMessageAtMs: nowMs,
    updatedAt: serverTimestamp(),
  });

  if (params.idToken) {
    fetch('/api/team/notify-message', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        channelId: params.channel.id,
        channelTitle: params.channel.title,
        text: cleanText.slice(0, 320),
        priority: params.priority,
        isTeamWide: params.channel.isTeamWide,
        recipientUids: params.channel.memberUids.filter((u) => u !== params.senderUid),
      }),
    }).catch(() => {});
  }
}

export async function editSupervisorMessage(params: {
  channelId: string;
  messageId: string;
  text: string;
}): Promise<void> {
  const cleanText = clampStr(params.text.trim(), 1500);
  if (!cleanText) return;
  await updateDoc(doc(db, 'supervisorChannels', params.channelId, 'messages', params.messageId), {
    text: cleanText,
    editedAtMs: Date.now(),
  });
}

export async function deleteSupervisorMessage(params: {
  channelId: string;
  messageId: string;
}): Promise<void> {
  await deleteDoc(doc(db, 'supervisorChannels', params.channelId, 'messages', params.messageId));
}

export async function toggleSupervisorMessageReaction(params: {
  channelId: string;
  message: SupervisorMessage;
  emoji: string;
  uid: string;
}): Promise<void> {
  const ALLOWED = ['👍', '❤️', '🤲', '✅', '🔥'];
  if (!ALLOWED.includes(params.emoji)) return;
  const currentMap: Record<string, string[]> = { ...(params.message.reactions ?? {}) };
  const existing = Array.isArray(currentMap[params.emoji]) ? [...currentMap[params.emoji]] : [];
  const next = existing.includes(params.uid)
    ? existing.filter((u) => u !== params.uid)
    : [...existing, params.uid].slice(0, 50);
  if (next.length > 0) {
    currentMap[params.emoji] = next;
  } else {
    delete currentMap[params.emoji];
  }
  await updateDoc(
    doc(db, 'supervisorChannels', params.channelId, 'messages', params.message.id),
    { reactions: currentMap }
  );
}

export async function updateSupervisorChannelControls(params: {
  channelId: string;
  isLocked?: boolean;
  pinnedMessageId?: string;
  pinnedMessageText?: string;
  pinnedMessageBy?: string;
  announcementBanner?: string;
  memberUids?: string[];
  title?: string;
  description?: string;
}): Promise<void> {
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (typeof params.isLocked === 'boolean') updates.isLocked = params.isLocked;
  if (typeof params.pinnedMessageId === 'string') {
    updates.pinnedMessageId = clampStr(params.pinnedMessageId, 128);
  }
  if (typeof params.pinnedMessageText === 'string') {
    updates.pinnedMessageText = clampStr(params.pinnedMessageText, 300);
  }
  if (typeof params.pinnedMessageBy === 'string') {
    updates.pinnedMessageBy = clampStr(params.pinnedMessageBy, 80);
  }
  if (typeof params.announcementBanner === 'string') {
    updates.announcementBanner = clampStr(params.announcementBanner, 300);
  }
  if (Array.isArray(params.memberUids)) {
    updates.memberUids = Array.from(new Set(params.memberUids.filter(Boolean))).slice(0, 50);
  }
  if (typeof params.title === 'string' && params.title.trim()) {
    updates.title = clampStr(params.title.trim(), 120);
  }
  if (typeof params.description === 'string') {
    updates.description = clampStr(params.description.trim(), 300);
  }
  await updateDoc(doc(db, 'supervisorChannels', params.channelId), updates);
}

export async function broadcastInstantAppUpdate(params: {
  idToken: string;
  title: string;
  message: string;
  sendPush?: boolean;
}): Promise<{
  ok: boolean;
  version?: string;
  liveClientsNotified?: number;
  pushSentCount?: number;
}> {
  try {
    const res = await fetch('/api/owner/broadcast-update', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        title: params.title.trim().slice(0, 120),
        message: params.message.trim().slice(0, 360),
        sendPush: params.sendPush !== false,
      }),
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as {
      ok: boolean;
      version?: string;
      liveClientsNotified?: number;
      pushSentCount?: number;
    };
  } catch {
    return { ok: false };
  }
}
