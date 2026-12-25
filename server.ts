import 'dotenv/config';
import express from 'express';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer as createHttpServer, get as httpGet, type IncomingMessage } from 'node:http';
import { get as httpsGet } from 'node:https';
import path from 'node:path';
import {
  generateVAPIDKeys,
  sendNotification,
  setVapidDetails,
  type PushSubscription as WebPushSubscription,
} from 'web-push';
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
  type App as AdminApp,
  type ServiceAccount,
} from 'firebase-admin/app';
import { getAuth, type Auth as AdminAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, type Firestore as AdminFirestore } from 'firebase-admin/firestore';
import { getMessaging, type Messaging as AdminMessaging } from 'firebase-admin/messaging';
import { GoogleGenAI, Type } from '@google/genai';
import {
  applyPrayerOffsets,
  computePrayerTimes,
  getCityDateParts,
  getFormattedDates,
  getNextPrayerInfo,
  getPrayerRoundedMinuteOfDay,
  sanitizePrayerOffsets,
  toPrayerItems,
  type AsrSchool,
  type CalculationMethodId,
  type PrayerOffsets,
} from './src/utils/prayerTimes.ts';

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

interface CustomDhikrSyncItem {
  id?: string;
  title: string;
  phrase: string;
  virtue?: string;
}

interface ReminderPreferences {
  preferredName?: string;
  prePrayerMinutes?: number;
  ongoingPrayerNotificationEnabled?: boolean;
  adhkarEnabled?: boolean;
  wirdEnabled?: boolean;
  wirdTime?: string;
  fridayKahfEnabled?: boolean;
  sleepWitrEnabled?: boolean;
  sleepWitrTime?: string;
  whiteDaysFastingEnabled?: boolean;
  salawatEnabled?: boolean;
  salawatIntervalMinutes?: number;
  customDhikrPhrases?: string[];
  customDhikrItems?: CustomDhikrSyncItem[];
  prayerOffsets?: PrayerOffsets;
}

interface PushSubscriptionRecord {
  deviceId: string;
  uid?: string;
  email?: string;
  token: string;
  webPushSubscription?: WebPushSubscription | null;
  cityNameAr: string;
  lat: number;
  lng: number;
  timeZone: string;
  methodId: CalculationMethodId;
  asrSchool: AsrSchool;
  enabled: boolean;
  reminderPrefs?: ReminderPreferences;
  updatedAtMs: number;
}

const VALID_METHODS: CalculationMethodId[] = ['UmmAlQura', 'Egypt', 'MWL', 'ISNA', 'Karachi'];
const VALID_ASR: AsrSchool[] = ['Standard', 'Hanafi'];

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  try {
    const raw = readFileSync(path.resolve(import.meta.dirname, 'firebase-applet-config.json'), 'utf8');
    return JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    return { projectId: '' };
  }
}

const appletConfig = loadFirebaseAppletConfig();

let adminApp: AdminApp | null = null;
let adminAuth: AdminAuth | null = null;
let adminDb: AdminFirestore | null = null;
let adminMessaging: AdminMessaging | null = null;
let fcmConfigured = false;

const geminiApiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;
const ttsAi = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function initFirebaseAdmin() {
  if (getApps().length > 0) {
    adminApp = getApps()[0];
  } else {
    const rawServiceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
    if (rawServiceAccount) {
      try {
        const parsed = JSON.parse(rawServiceAccount) as ServiceAccount;
        adminApp = initializeApp({
          credential: cert(parsed),
          projectId: appletConfig.projectId || parsed.projectId,
        });
        fcmConfigured = true;
      } catch (err) {
        console.warn('Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err instanceof Error ? err.message : err);
      }
    } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.K_SERVICE) {
      try {
        adminApp = initializeApp({
          credential: applicationDefault(),
          projectId: appletConfig.projectId || undefined,
        });
        fcmConfigured = true;
      } catch (err) {
        console.warn('Application Default Credentials unavailable:', err instanceof Error ? err.message : err);
      }
    }
    if (!adminApp && appletConfig.projectId) {
      try {
        adminApp = initializeApp({
          projectId: appletConfig.projectId,
        });
      } catch {
        adminApp = null;
      }
    }
  }

  if (adminApp) {
    try {
      adminAuth = getAuth(adminApp);
    } catch {
      adminAuth = null;
    }
    if (fcmConfigured) {
      try {
        adminDb = appletConfig.firestoreDatabaseId
          ? getFirestore(adminApp, appletConfig.firestoreDatabaseId)
          : getFirestore(adminApp);
      } catch {
        adminDb = null;
      }
      try {
        adminMessaging = getMessaging(adminApp);
      } catch {
        adminMessaging = null;
        fcmConfigured = false;
      }
    }
  }
}

initFirebaseAdmin();

// Persistent server-side VAPID & Web Push subscription storage (outside dist/public)
const PUSH_DATA_DIR = path.resolve(import.meta.dirname, '.push-data');
const VAPID_KEYS_FILE = path.join(PUSH_DATA_DIR, 'vapid-keys.json');
const SUBSCRIPTIONS_FILE = path.join(PUSH_DATA_DIR, 'subscriptions.json');
const SUPERVISORS_FILE = path.join(PUSH_DATA_DIR, 'supervisors.json');

export interface ServerSupervisorPerms {
  canPublishContent: boolean;
  canManageVideos: boolean;
  canManageChallenges: boolean;
  canSendPush: boolean;
  canModerateReviews: boolean;
  canBroadcastUpdates: boolean;
  canMessageTeam: boolean;
  canCreateGroups: boolean;
  canPinMessages: boolean;
  canDeleteMessages: boolean;
  canLockChannels: boolean;
  canSendAnnouncements: boolean;
}

interface ServerSupervisorEntry {
  id: string;
  uid?: string;
  email: string;
  name: string;
  roleTitle: string;
  permissions: ServerSupervisorPerms;
  isActive: boolean;
  updatedAtMs: number;
}

const supervisorRoster = new Map<string, ServerSupervisorEntry>();

function sanitizeSupervisorPerms(raw: unknown): ServerSupervisorPerms {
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

function loadSupervisorsFromDisk() {
  try {
    if (!existsSync(SUPERVISORS_FILE)) return;
    const raw = JSON.parse(readFileSync(SUPERVISORS_FILE, 'utf8')) as ServerSupervisorEntry[];
    if (!Array.isArray(raw)) return;
    for (const entry of raw) {
      if (!entry || typeof entry.email !== 'string' || !entry.email.trim()) continue;
      const email = entry.email.trim().toLowerCase();
      supervisorRoster.set(email, {
        id: typeof entry.id === 'string' ? entry.id.slice(0, 128) : email,
        uid: typeof entry.uid === 'string' && entry.uid ? entry.uid.slice(0, 128) : undefined,
        email,
        name: typeof entry.name === 'string' && entry.name ? entry.name.slice(0, 80) : 'مشرف',
        roleTitle:
          typeof entry.roleTitle === 'string' && entry.roleTitle ? entry.roleTitle.slice(0, 80) : 'مشرف',
        permissions: sanitizeSupervisorPerms(entry.permissions),
        isActive: Boolean(entry.isActive),
        updatedAtMs: typeof entry.updatedAtMs === 'number' ? entry.updatedAtMs : Date.now(),
      });
    }
  } catch {
    // ignore corrupt supervisors cache
  }
}

function saveSupervisorsToDisk() {
  try {
    ensurePushDataDir();
    writeFileSync(SUPERVISORS_FILE, JSON.stringify(Array.from(supervisorRoster.values())), 'utf8');
  } catch {
    // ignore read-only hosts
  }
}

loadSupervisorsFromDisk();

interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
}

let webPushKeys: VapidKeyPair | null = null;
let webPushConfigured = false;

function ensurePushDataDir() {
  if (!existsSync(PUSH_DATA_DIR)) {
    mkdirSync(PUSH_DATA_DIR, { recursive: true });
  }
}

function initWebPush() {
  const envPublic = process.env.WEB_PUSH_PUBLIC_KEY?.trim();
  const envPrivate = process.env.WEB_PUSH_PRIVATE_KEY?.trim();
  const subject = process.env.WEB_PUSH_SUBJECT?.trim() || 'mailto:notifications@alhamdulillah.app';

  try {
    if (envPublic && envPrivate) {
      webPushKeys = { publicKey: envPublic, privateKey: envPrivate };
    } else {
      try {
        ensurePushDataDir();
        if (existsSync(VAPID_KEYS_FILE)) {
          const parsed = JSON.parse(readFileSync(VAPID_KEYS_FILE, 'utf8')) as Partial<VapidKeyPair>;
          if (parsed.publicKey && parsed.privateKey) {
            webPushKeys = { publicKey: parsed.publicKey, privateKey: parsed.privateKey };
          }
        }
      } catch {
        // ignore read error
      }
      if (!webPushKeys) {
        const generated = generateVAPIDKeys();
        webPushKeys = { publicKey: generated.publicKey, privateKey: generated.privateKey };
        try {
          ensurePushDataDir();
          writeFileSync(VAPID_KEYS_FILE, JSON.stringify(webPushKeys, null, 2), 'utf8');
        } catch {
          // ignore write failures on read-only hosts
        }
      }
    }

    if (webPushKeys) {
      setVapidDetails(subject, webPushKeys.publicKey, webPushKeys.privateKey);
      webPushConfigured = true;
    }
  } catch (err) {
    console.warn('Web Push initialization error:', err instanceof Error ? err.message : err);
    webPushConfigured = false;
  }
}

initWebPush();

// In-memory subscription registry + deduplication cache
const subscriptions = new Map<string, PushSubscriptionRecord>();
const sentNotifications = new Map<string, number>();

function isValidWebPushSubscription(sub: unknown): sub is WebPushSubscription {
  if (!sub || typeof sub !== 'object') return false;
  const candidate = sub as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (typeof candidate.endpoint !== 'string' || !candidate.endpoint.startsWith('https://')) {
    return false;
  }
  if (
    !candidate.keys ||
    typeof candidate.keys.p256dh !== 'string' ||
    typeof candidate.keys.auth !== 'string' ||
    candidate.keys.p256dh.length < 16 ||
    candidate.keys.auth.length < 8
  ) {
    return false;
  }
  return true;
}

function loadSubscriptionsFromDisk() {
  try {
    if (!existsSync(SUBSCRIPTIONS_FILE)) return;
    const raw = JSON.parse(readFileSync(SUBSCRIPTIONS_FILE, 'utf8')) as PushSubscriptionRecord[];
    if (!Array.isArray(raw)) return;
    for (const rec of raw) {
      if (!rec || !isValidDeviceId(rec.deviceId)) continue;
      subscriptions.set(rec.deviceId, rec);
    }
  } catch {
    // ignore corrupt disk file
  }
}

function saveSubscriptionsToDisk() {
  try {
    ensurePushDataDir();
    const list = Array.from(subscriptions.values());
    writeFileSync(SUBSCRIPTIONS_FILE, JSON.stringify(list), 'utf8');
  } catch {
    // ignore disk write failures on read-only hosts
  }
}

loadSubscriptionsFromDisk();

interface PublicAnonVisitorEntry {
  lastDateKey: string;
  isInstalledPwa: boolean;
  hasSignedIn: boolean;
  lastSeenMs: number;
}

const PUBLIC_STATS_VISITORS_FILE = path.join(PUSH_DATA_DIR, 'public-stats-visitors.json');
const publicAnonVisitors = new Map<string, PublicAnonVisitorEntry>();
let publicStatsDiskDirty = false;

function hashAnonVisitorKey(deviceId: string): string {
  return createHash('sha256').update(`anon-visitor:${deviceId}`).digest('hex').slice(0, 24);
}

function loadPublicAnonVisitorsFromDisk() {
  try {
    if (!existsSync(PUBLIC_STATS_VISITORS_FILE)) return;
    const raw = JSON.parse(readFileSync(PUBLIC_STATS_VISITORS_FILE, 'utf8')) as Record<
      string,
      Partial<PublicAnonVisitorEntry>
    >;
    if (!raw || typeof raw !== 'object') return;
    for (const [k, v] of Object.entries(raw)) {
      if (!/^[a-f0-9]{16,32}$/.test(k) || !v || typeof v !== 'object') continue;
      publicAnonVisitors.set(k, {
        lastDateKey:
          typeof v.lastDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.lastDateKey)
            ? v.lastDateKey
            : new Date().toISOString().slice(0, 10),
        isInstalledPwa: Boolean(v.isInstalledPwa),
        hasSignedIn: Boolean(v.hasSignedIn),
        lastSeenMs: typeof v.lastSeenMs === 'number' && Number.isFinite(v.lastSeenMs) ? v.lastSeenMs : 0,
      });
    }
  } catch {
    // ignore corrupt cache file
  }
}

function savePublicAnonVisitorsToDisk() {
  if (!publicStatsDiskDirty) return;
  publicStatsDiskDirty = false;
  try {
    ensurePushDataDir();
    const obj: Record<string, PublicAnonVisitorEntry> = {};
    for (const [k, v] of publicAnonVisitors.entries()) {
      obj[k] = v;
    }
    writeFileSync(PUBLIC_STATS_VISITORS_FILE, JSON.stringify(obj), 'utf8');
  } catch {
    // ignore read-only hosts
  }
}

loadPublicAnonVisitorsFromDisk();
setInterval(() => {
  savePublicAnonVisitorsToDisk();
}, 30_000);

function isValidDeviceId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

function sanitizeMethod(val: unknown): CalculationMethodId {
  return VALID_METHODS.includes(val as CalculationMethodId) ? (val as CalculationMethodId) : 'UmmAlQura';
}

function sanitizeAsr(val: unknown): AsrSchool {
  return VALID_ASR.includes(val as AsrSchool) ? (val as AsrSchool) : 'Standard';
}

function sanitizeTimeStr(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const match = /^(\d{1,2}):(\d{2})$/.exec(val.trim());
  if (!match) return fallback;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return fallback;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function sanitizeReminderPrefs(val: unknown): ReminderPreferences {
  if (!val || typeof val !== 'object') {
    return {
      prePrayerMinutes: 10,
      ongoingPrayerNotificationEnabled: true,
      adhkarEnabled: true,
      wirdEnabled: true,
      wirdTime: '20:30',
      fridayKahfEnabled: true,
      sleepWitrEnabled: true,
      sleepWitrTime: '22:30',
      whiteDaysFastingEnabled: true,
      salawatEnabled: true,
      salawatIntervalMinutes: 30,
      customDhikrPhrases: [],
    };
  }
  const v = val as Record<string, unknown>;
  const preRaw = Number(v.prePrayerMinutes);
  const validPreMins = new Set([0, 5, 10, 15, 20, 30]);
  const prePrayerMinutes = validPreMins.has(preRaw) ? preRaw : 10;
  const salawatRaw = Number(v.salawatIntervalMinutes);
  const salawatIntervalMinutes =
    Number.isFinite(salawatRaw) && salawatRaw >= 5 && salawatRaw <= 480 ? Math.round(salawatRaw) : 30;
  const customDhikrPhrases = Array.isArray(v.customDhikrPhrases)
    ? v.customDhikrPhrases
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 220))
        .slice(0, 25)
    : [];

  const customDhikrItems: CustomDhikrSyncItem[] = Array.isArray(v.customDhikrItems)
    ? v.customDhikrItems
        .filter(
          (item): item is { id?: unknown; title?: unknown; phrase?: unknown; virtue?: unknown } =>
            Boolean(item && typeof item === 'object' && typeof (item as { phrase?: unknown }).phrase === 'string')
        )
        .map((item) => ({
          id: typeof item.id === 'string' ? item.id.trim().slice(0, 64) : undefined,
          title:
            typeof item.title === 'string' && item.title.trim()
              ? item.title.trim().slice(0, 80)
              : 'ذكر الله',
          phrase: String(item.phrase).trim().slice(0, 220),
          virtue: typeof item.virtue === 'string' ? item.virtue.trim().slice(0, 220) : undefined,
        }))
        .filter((item) => item.phrase.length > 0)
        .slice(0, 25)
    : [];

  const prayerOffsets = sanitizePrayerOffsets(v.prayerOffsets);

  return {
    preferredName:
      typeof v.preferredName === 'string' ? v.preferredName.trim().slice(0, 40) : '',
    prePrayerMinutes,
    ongoingPrayerNotificationEnabled: v.ongoingPrayerNotificationEnabled !== false,
    adhkarEnabled: v.adhkarEnabled !== false,
    wirdEnabled: v.wirdEnabled !== false,
    wirdTime: sanitizeTimeStr(v.wirdTime, '20:30'),
    fridayKahfEnabled: v.fridayKahfEnabled !== false,
    sleepWitrEnabled: v.sleepWitrEnabled !== false,
    sleepWitrTime: sanitizeTimeStr(v.sleepWitrTime, '22:30'),
    whiteDaysFastingEnabled: v.whiteDaysFastingEnabled !== false,
    salawatEnabled: v.salawatEnabled !== false,
    salawatIntervalMinutes,
    customDhikrPhrases,
    customDhikrItems,
    prayerOffsets,
  };
}

async function syncSubscriptionsFromFirestore() {
  if (!adminDb) return;
  try {
    const snapshot = await adminDb.collectionGroup('pushSubscriptions').where('enabled', '==', true).get();
    snapshot.forEach((docSnap) => {
      const d = docSnap.data();
      if (!isValidDeviceId(d.deviceId)) return;
      const existing = subscriptions.get(d.deviceId);
      subscriptions.set(d.deviceId, {
        deviceId: d.deviceId,
        uid: typeof d.uid === 'string' ? d.uid : undefined,
        token: typeof d.token === 'string' && d.token ? d.token : 'local-only',
        webPushSubscription: existing?.webPushSubscription ?? null,
        cityNameAr: typeof d.cityNameAr === 'string' ? d.cityNameAr.slice(0, 120) : 'موقعي',
        lat: Number(d.lat) || 21.4225,
        lng: Number(d.lng) || 39.8262,
        timeZone: typeof d.timeZone === 'string' ? d.timeZone.slice(0, 80) : 'UTC',
        methodId: sanitizeMethod(d.methodId),
        asrSchool: sanitizeAsr(d.asrSchool),
        enabled: true,
        reminderPrefs: existing?.reminderPrefs ?? sanitizeReminderPrefs(undefined),
        updatedAtMs: Date.now(),
      });
    });
  } catch {
    // Ignore when collectionGroup permissions or credentials are unavailable
  }
}

interface PushDispatchPayload {
  title: string;
  body: string;
  prayerKey: string;
  prayerNameAr: string;
  formattedTime: string;
  dateKey: string;
  url?: string;
  targetTab?: string;
  targetSurah?: number;
  targetAdhkarCategory?: string;
  targetTreasureSection?: string;
  requireInteraction?: boolean;
  silent?: boolean;
  tag?: string;
  dhikrTitle?: string;
  dhikrPhrase?: string;
  dhikrVirtue?: string;
  autoPlayType?: 'adhan' | 'pre-prayer' | 'dhikr' | 'salawat';
}

async function dispatchBackgroundPushMessage(
  sub: PushSubscriptionRecord,
  payload: PushDispatchPayload
): Promise<{ ok: boolean; mode: 'web-push' | 'fcm-server' | 'none'; reason?: string }> {
  // 1. Standard Web Push (works with closed browser / locked phone without needing Firebase Admin creds)
  if (webPushConfigured && sub.webPushSubscription && isValidWebPushSubscription(sub.webPushSubscription)) {
    try {
      await sendNotification(
        sub.webPushSubscription,
        JSON.stringify({
          title: payload.title,
          body: payload.body,
          prayerKey: payload.prayerKey,
          prayerNameAr: payload.prayerNameAr,
          formattedTime: payload.formattedTime,
          cityNameAr: sub.cityNameAr,
          dateKey: payload.dateKey,
          url: payload.url || '/?tab=prayers',
          targetTab: payload.targetTab || 'prayers',
          targetSurah: payload.targetSurah,
          targetAdhkarCategory: payload.targetAdhkarCategory,
          targetTreasureSection: payload.targetTreasureSection,
          requireInteraction: payload.requireInteraction !== false,
          silent: Boolean(payload.silent),
          ...(payload.dhikrTitle ? { dhikrTitle: payload.dhikrTitle } : {}),
          ...(payload.dhikrPhrase ? { dhikrPhrase: payload.dhikrPhrase } : {}),
          ...(payload.dhikrVirtue ? { dhikrVirtue: payload.dhikrVirtue } : {}),
          ...(payload.autoPlayType ? { autoPlayType: payload.autoPlayType } : {}),
          ...(payload.tag ? { tag: payload.tag } : {}),
        }),
        {
          TTL: 900,
          urgency: payload.silent ? 'normal' : 'high',
        }
      );
      return { ok: true, mode: 'web-push' };
    } catch (err) {
      const statusCode = (err as { statusCode?: number })?.statusCode;
      if (statusCode === 410 || statusCode === 404) {
        sub.webPushSubscription = null;
        subscriptions.set(sub.deviceId, sub);
        saveSubscriptionsToDisk();
      }
      // Fall through to FCM if available
      if (!adminMessaging || !fcmConfigured || !sub.token || sub.token === 'local-only') {
        return {
          ok: false,
          mode: 'none',
          reason: err instanceof Error ? err.message : 'web-push-send-failed',
        };
      }
    }
  }

  // 2. Fallback to Firebase Cloud Messaging Admin SDK if configured
  if (adminMessaging && fcmConfigured && sub.token && sub.token !== 'local-only') {
    try {
      await adminMessaging.send({
        token: sub.token,
        data: {
          title: payload.title,
          body: payload.body,
          prayerKey: payload.prayerKey,
          prayerNameAr: payload.prayerNameAr,
          formattedTime: payload.formattedTime,
          cityNameAr: sub.cityNameAr,
          dateKey: payload.dateKey,
          url: payload.url || '/?tab=prayers',
          targetTab: payload.targetTab || 'prayers',
          tag: payload.tag || '',
          silent: payload.silent ? 'true' : 'false',
          dhikrTitle: payload.dhikrTitle || '',
          dhikrPhrase: payload.dhikrPhrase || '',
          dhikrVirtue: payload.dhikrVirtue || '',
          autoPlayType: payload.autoPlayType || '',
        },
        android: {
          priority: payload.silent ? 'normal' : 'high',
        },
        apns: {
          headers: {
            'apns-priority': payload.silent ? '5' : '10',
          },
        },
        webpush: {
          headers: {
            Urgency: payload.silent ? 'normal' : 'high',
            TTL: '900',
          },
        },
      });
      return { ok: true, mode: 'fcm-server' };
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'messaging/registration-token-not-registered' ||
        code === 'messaging/invalid-registration-token'
      ) {
        subscriptions.delete(sub.deviceId);
        saveSubscriptionsToDisk();
      }
      return {
        ok: false,
        mode: 'none',
        reason: err instanceof Error ? err.message : 'fcm-send-failed',
      };
    }
  }

  return { ok: false, mode: 'none', reason: 'no-push-endpoint' };
}

function isWithinMinuteWindow(nowMinute: number, targetMinute: number, graceMinutes = 3): boolean {
  const diff = (nowMinute - targetMinute + 1440) % 1440;
  return diff >= 0 && diff <= graceMinutes;
}

const DEFAULT_DHIKR_PUSH_ITEMS: CustomDhikrSyncItem[] = [
  {
    id: 'dhikr_alhamdulillah',
    title: 'الحمدلله',
    phrase: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ · الْحَمْدُ لِلَّهِ حَمْداً كَثِيراً طَيِّباً مُبَارَكاً فِيهِ',
    virtue: 'تملأ الميزان وتجلب البركة والرضا في كل وقت',
  },
  {
    id: 'dhikr_salawat',
    title: 'الصلاة على النبي ﷺ',
    phrase: 'اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ',
    virtue: 'قال ﷺ: «مَن صلَّى عليَّ صلاةً صلَّى اللهُ عليه بها عشراً» (رواه مسلم)',
  },
  {
    id: 'dhikr_tasbih',
    title: 'سبحان الله وبحمده',
    phrase: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    virtue: 'كلمتان خفيفتان على اللسان ثقيلتان في الميزان حبيبتان إلى الرحمن',
  },
  {
    id: 'dhikr_istighfar',
    title: 'الاستغفار والتوبة',
    phrase: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ',
    virtue: 'يفرّج الهموم ويجلب الرزق ويغفر الذنوب',
  },
];

function formatRemainingCompactServer(remainingSeconds: number): string {
  const safeMins = Math.max(1, Math.ceil(Math.max(0, remainingSeconds) / 60));
  const h = Math.floor(safeMins / 60);
  const m = safeMins % 60;
  if (h > 0 && m > 0) return `${h} س ${String(m).padStart(2, '0')} د`;
  if (h > 0) return `${h} ساعة`;
  return `${m} دقيقة`;
}

async function runPrayerPushTick() {
  const now = new Date();

  // Prune dedup entries older than 36 hours
  const cutoff = Date.now() - 36 * 60 * 60 * 1000;
  for (const [k, ts] of sentNotifications.entries()) {
    if (ts < cutoff) sentNotifications.delete(k);
  }

  for (const sub of subscriptions.values()) {
    if (!sub.enabled) continue;
    const hasWebPush = webPushConfigured && isValidWebPushSubscription(sub.webPushSubscription);
    const hasFcm = fcmConfigured && Boolean(sub.token && sub.token !== 'local-only');
    if (!hasWebPush && !hasFcm) continue;

    const dates = getFormattedDates(now, sub.timeZone);
    const parts = getCityDateParts(now, sub.timeZone);
    const nowMinute = parts.hours * 60 + parts.minutes;
    const prefs = sub.reminderPrefs ?? sanitizeReminderPrefs(undefined);
    const namePrefix = prefs.preferredName ? `يا ${prefs.preferredName}، ` : '';

    const rawResult = computePrayerTimes(now, sub.lat, sub.lng, sub.timeZone, sub.methodId, sub.asrSchool);
    const result = applyPrayerOffsets(rawResult, prefs.prayerOffsets);
    const items = toPrayerItems(result);
    let exactPrayerDispatched = false;

    // 1. Exact Prayer Times & Pre-Prayer Preparation
    for (const item of items) {
      const prayerMinute = getPrayerRoundedMinuteOfDay(item.timeHours);

      if (isWithinMinuteWindow(nowMinute, prayerMinute, 1)) {
        const dedupKey = `${sub.deviceId}_${dates.dateKey}_${item.key}`;
        if (!sentNotifications.has(dedupKey)) {
          sentNotifications.set(dedupKey, Date.now());
          exactPrayerDispatched = true;
          const title =
            item.key === 'sunrise'
              ? `أشرقت شمس اليوم${prefs.preferredName ? ` يا ${prefs.preferredName}` : ''}`
              : `حان الآن موعد صلاة ${item.nameAr}`;
          const body =
            item.key === 'sunrise'
              ? `${item.formattedTime} · بارك الله في يومك في ${sub.cityNameAr}`
              : `${namePrefix}${item.formattedTime} · حسب توقيت ${sub.cityNameAr} — حيّ على الفلاح`;

          await dispatchBackgroundPushMessage(sub, {
            title,
            body,
            prayerKey: item.key,
            prayerNameAr: item.nameAr,
            formattedTime: item.formattedTime,
            dateKey: dates.dateKey,
            url: '/?tab=prayers',
            targetTab: 'prayers',
            requireInteraction: item.key !== 'sunrise',
            ...(item.key !== 'sunrise' ? { autoPlayType: 'adhan' } : {}),
          });
        }
      }

      const preMins = prefs.prePrayerMinutes ?? 0;
      if (preMins > 0 && item.isObligatory) {
        const preMinute = (prayerMinute - preMins + 1440) % 1440;
        if (isWithinMinuteWindow(nowMinute, preMinute, 1)) {
          const dedupKey = `${sub.deviceId}_${dates.dateKey}_pre_${item.key}`;
          if (!sentNotifications.has(dedupKey)) {
            sentNotifications.set(dedupKey, Date.now());
            await dispatchBackgroundPushMessage(sub, {
              title: `اقتربت صلاة ${item.nameAr}`,
              body: `${namePrefix}تبقّى ${preMins} دقائق على أذان ${item.nameAr} (${item.formattedTime}) · استعد للوضوء والخشوع`,
              prayerKey: `pre-${item.key}`,
              prayerNameAr: item.nameAr,
              formattedTime: item.formattedTime,
              dateKey: dates.dateKey,
              url: '/?tab=prayers',
              targetTab: 'prayers',
              requireInteraction: true,
              autoPlayType: 'pre-prayer',
            });
          }
        }
      }
    }

    // 2. Morning & Evening Adhkar
    if (prefs.adhkarEnabled !== false) {
      const morningMinute = (Math.round(result.sunrise * 60) + 15) % 1440;
      if (isWithinMinuteWindow(nowMinute, morningMinute, 3)) {
        const dedupKey = `${sub.deviceId}_${dates.dateKey}_adhkar_morning`;
        if (!sentNotifications.has(dedupKey)) {
          sentNotifications.set(dedupKey, Date.now());
          await dispatchBackgroundPushMessage(sub, {
            title: 'موعد أذكار الصباح',
            body: `${namePrefix}ابدأ صباحك بأذكار الحفظ والبركة من حصن المسلم`,
            prayerKey: 'adhkar-morning',
            prayerNameAr: 'أذكار الصباح',
            formattedTime: '',
            dateKey: dates.dateKey,
            url: '/?tab=adhkar&category=morning',
            targetTab: 'adhkar',
            targetAdhkarCategory: 'morning',
            requireInteraction: true,
          });
        }
      }

      const eveningMinute = (Math.round(result.asr * 60) + 15) % 1440;
      if (isWithinMinuteWindow(nowMinute, eveningMinute, 3)) {
        const dedupKey = `${sub.deviceId}_${dates.dateKey}_adhkar_evening`;
        if (!sentNotifications.has(dedupKey)) {
          sentNotifications.set(dedupKey, Date.now());
          await dispatchBackgroundPushMessage(sub, {
            title: 'موعد أذكار المساء',
            body: `${namePrefix}تذكير هادئ بقراءة أذكار المساء لتكون في حفظ الله`,
            prayerKey: 'adhkar-evening',
            prayerNameAr: 'أذكار المساء',
            formattedTime: '',
            dateKey: dates.dateKey,
            url: '/?tab=adhkar&category=evening',
            targetTab: 'adhkar',
            targetAdhkarCategory: 'evening',
            requireInteraction: true,
          });
        }
      }
    }

    // 3. Daily Quran Wird Reminder
    if (prefs.wirdEnabled !== false && prefs.wirdTime) {
      const [wh, wm] = prefs.wirdTime.split(':').map(Number);
      if (Number.isFinite(wh) && Number.isFinite(wm)) {
        const wirdMinute = wh * 60 + wm;
        if (isWithinMinuteWindow(nowMinute, wirdMinute, 3)) {
          const dedupKey = `${sub.deviceId}_${dates.dateKey}_wird`;
          if (!sentNotifications.has(dedupKey)) {
            sentNotifications.set(dedupKey, Date.now());
            await dispatchBackgroundPushMessage(sub, {
              title: 'موعد الورد القرآني اليومي',
              body: `${namePrefix}افتح مصحفك الآن لقراءة وردك اليومي — خير الأعمال أدومها وإن قلّ`,
              prayerKey: 'wird',
              prayerNameAr: 'الورد القرآني',
              formattedTime: prefs.wirdTime,
              dateKey: dates.dateKey,
              url: '/?tab=quran',
              targetTab: 'quran',
              requireInteraction: true,
            });
          }
        }
      }
    }

    // 4. Friday Al-Kahf Reminder (09:00 AM city time)
    if (prefs.fridayKahfEnabled !== false && dates.weekday.includes('الجمعة')) {
      if (isWithinMinuteWindow(nowMinute, 9 * 60, 4)) {
        const dedupKey = `${sub.deviceId}_${dates.dateKey}_friday_kahf`;
        if (!sentNotifications.has(dedupKey)) {
          sentNotifications.set(dedupKey, Date.now());
          await dispatchBackgroundPushMessage(sub, {
            title: 'جمعة مباركة · سورة الكهف',
            body: `${namePrefix}لا تنسَ قراءة سورة الكهف اليوم والإكثار من الصلاة على النبي ﷺ`,
            prayerKey: 'friday-kahf',
            prayerNameAr: 'سورة الكهف',
            formattedTime: '09:00',
            dateKey: dates.dateKey,
            url: '/?tab=quran&surah=18',
            targetTab: 'quran',
            targetSurah: 18,
            requireInteraction: true,
          });
        }
      }
    }

    // 5. Sleep Adhkar & Witr
    if (prefs.sleepWitrEnabled !== false && prefs.sleepWitrTime) {
      const [sh, sm] = prefs.sleepWitrTime.split(':').map(Number);
      if (Number.isFinite(sh) && Number.isFinite(sm)) {
        const sleepMinute = sh * 60 + sm;
        if (isWithinMinuteWindow(nowMinute, sleepMinute, 3)) {
          const dedupKey = `${sub.deviceId}_${dates.dateKey}_sleep_witr`;
          if (!sentNotifications.has(dedupKey)) {
            sentNotifications.set(dedupKey, Date.now());
            await dispatchBackgroundPushMessage(sub, {
              title: 'ختام الليلة بأذكار النوم والوتر',
              body: `${namePrefix}طاب مساؤك، لا تنسَ ركعة الوتر وأذكار النوم وسورة الملك قبل أن تغفو`,
              prayerKey: 'sleep-witr',
              prayerNameAr: 'الوتر وأذكار النوم',
              formattedTime: prefs.sleepWitrTime,
              dateKey: dates.dateKey,
              url: '/?tab=adhkar&category=sleep',
              targetTab: 'adhkar',
              targetAdhkarCategory: 'sleep',
              requireInteraction: true,
            });
          }
        }
      }
    }

    // 6. Tomorrow Fasting Eve Reminder (19:45 city time)
    if (prefs.whiteDaysFastingEnabled !== false && isWithinMinuteWindow(nowMinute, 19 * 60 + 45, 3)) {
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const tomorrowWeekdayEn = new Intl.DateTimeFormat('en-US', {
        timeZone: sub.timeZone,
        weekday: 'short',
      }).format(tomorrow);
      const tomorrowHijriDayNum = Number(
        new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
          timeZone: sub.timeZone,
          day: 'numeric',
        }).format(tomorrow)
      );
      const tomorrowHijriMonthAr = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
        timeZone: sub.timeZone,
        month: 'long',
      }).format(tomorrow);

      const isMon = tomorrowWeekdayEn === 'Mon';
      const isThu = tomorrowWeekdayEn === 'Thu';
      const isMonOrThu = isMon || isThu;
      const isWhiteDay = Number.isFinite(tomorrowHijriDayNum) && tomorrowHijriDayNum >= 13 && tomorrowHijriDayNum <= 15;
      if (isMonOrThu || isWhiteDay) {
        const dedupKey = `${sub.deviceId}_${dates.dateKey}_fasting_eve`;
        if (!sentNotifications.has(dedupKey)) {
          sentNotifications.set(dedupKey, Date.now());
          const label = isWhiteDay
            ? `الأيام البيض (${tomorrowHijriDayNum} ${tomorrowHijriMonthAr})`
            : isMon
            ? 'صيام الإثنين'
            : 'صيام الخميس';
          await dispatchBackgroundPushMessage(sub, {
            title: `تذكير بصيام غدٍ: ${label}`,
            body: `${namePrefix}تذكير لطيف لتجديد نية الصيام المستحب غداً بإذن الله`,
            prayerKey: 'fasting-eve',
            prayerNameAr: label,
            formattedTime: '',
            dateKey: dates.dateKey,
            url: '/?tab=treasures&section=hijri',
            targetTab: 'treasures',
            targetTreasureSection: 'hijri',
            requireInteraction: true,
          });
        }
      }
    }

    // 7. Periodic Selected Dhikr & Salawat (during waking hours 05:00 - 23:30)
    if (prefs.salawatEnabled && nowMinute >= 5 * 60 && nowMinute <= 23 * 60 + 30) {
      const interval = Math.max(15, prefs.salawatIntervalMinutes ?? 30);
      const slot = Math.floor(nowMinute / interval);
      const slotStartMinute = slot * interval;
      if (isWithinMinuteWindow(nowMinute, slotStartMinute, 1)) {
        const dedupKey = `${sub.deviceId}_${dates.dateKey}_salawat_${slot}`;
        if (!sentNotifications.has(dedupKey)) {
          sentNotifications.set(dedupKey, Date.now());
          const itemPool: CustomDhikrSyncItem[] =
            Array.isArray(prefs.customDhikrItems) && prefs.customDhikrItems.length > 0
              ? prefs.customDhikrItems
              : Array.isArray(prefs.customDhikrPhrases) && prefs.customDhikrPhrases.length > 0
              ? prefs.customDhikrPhrases.map((phrase, idx) => ({
                  id: `custom_${idx}`,
                  title: /محمد|صَل|صلى/.test(phrase)
                    ? 'الصلاة على النبي ﷺ'
                    : /الحمد/.test(phrase)
                    ? 'الحمدلله'
                    : 'ذكر الله',
                  phrase,
                }))
              : DEFAULT_DHIKR_PUSH_ITEMS;
          const picked = itemPool[slot % itemPool.length];
          const isSalawatItem =
            picked.id === 'dhikr_salawat' || /محمد|صَلِّ|صلَّى|نَبِيِّنَا/.test(picked.phrase);
          const displayTitle = prefs.preferredName
            ? `${picked.title} · يا ${prefs.preferredName}`
            : picked.title;
          await dispatchBackgroundPushMessage(sub, {
            title: displayTitle,
            body: picked.phrase,
            prayerKey: isSalawatItem ? 'salawat' : 'dhikr',
            prayerNameAr: picked.title,
            formattedTime: '',
            dateKey: dates.dateKey,
            url: '/?tab=tasbih',
            targetTab: 'tasbih',
            tag: `dhikr-${dates.dateKey}-${slot}`,
            requireInteraction: true,
            dhikrTitle: picked.title,
            dhikrPhrase: picked.phrase,
            dhikrVirtue: picked.virtue || 'ألا بذكر الله تطمئن القلوب',
            autoPlayType: isSalawatItem ? 'salawat' : 'dhikr',
          });
        }
      }
    }

    // 8. Persistent Ongoing Next-Prayer Notification (silent in-place update every ~10 min or right after a prayer passes)
    if (prefs.ongoingPrayerNotificationEnabled !== false) {
      const tenMinSlot = Math.floor(nowMinute / 10);
      const ongoingDedupKey = exactPrayerDispatched
        ? `${sub.deviceId}_${dates.dateKey}_ongoing_post_${tenMinSlot}`
        : `${sub.deviceId}_${dates.dateKey}_ongoing_${tenMinSlot}`;
      const shouldSendOngoing = exactPrayerDispatched
        ? !sentNotifications.has(ongoingDedupKey)
        : isWithinMinuteWindow(nowMinute, tenMinSlot * 10, 1) && !sentNotifications.has(ongoingDedupKey);
      if (shouldSendOngoing) {
        sentNotifications.set(ongoingDedupKey, Date.now());
        const nextInfo = getNextPrayerInfo(now, sub.timeZone, items);
        const remainingLabel = formatRemainingCompactServer(nextInfo.remainingSeconds);
        await dispatchBackgroundPushMessage(sub, {
          title: `التالي ${nextInfo.next.nameAr}`,
          body: `${nextInfo.next.formattedTime}  -  متبقّي ${remainingLabel} · ${sub.cityNameAr}`,
          prayerKey: 'ongoing-next-prayer',
          prayerNameAr: nextInfo.next.nameAr,
          formattedTime: nextInfo.next.formattedTime,
          dateKey: dates.dateKey,
          url: '/?tab=prayers',
          targetTab: 'prayers',
          tag: 'alhamdulillah-ongoing-next-prayer',
          requireInteraction: true,
          silent: true,
        });
      }
    }
  }
}

async function startServer() {
  const app = express();
  const httpServer = createHttpServer(app);
  const defaultJsonParser = express.json({ limit: '64kb' });
  const aiMediaJsonParser = express.json({ limit: '25mb' });
  app.use((req, res, next) => {
    if (req.path === '/api/islamic-ai') {
      aiMediaJsonParser(req, res, next);
      return;
    }
    defaultJsonParser(req, res, next);
  });

  app.use((_req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader(
      'Accept-CH',
      'Sec-CH-UA-Model, Sec-CH-UA-Platform, Sec-CH-UA-Platform-Version, Sec-CH-UA-Full-Version-List, Sec-CH-UA-Mobile, Sec-CH-UA-Arch'
    );
    res.setHeader('Critical-CH', 'Sec-CH-UA-Model, Sec-CH-UA-Platform, Sec-CH-UA-Platform-Version');
    res.setHeader(
      'Permissions-Policy',
      'ch-ua-model=(self), ch-ua-platform=(self), ch-ua-platform-version=(self), ch-ua-arch=(self), ch-ua-full-version-list=(self), ch-ua-mobile=(self)'
    );
    next();
  });

  const stripQuotes = (val: unknown): string =>
    typeof val === 'string' ? val.replace(/^"+|"+$/g, '').trim() : '';

  app.get('/api/client-hints', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      ok: true,
      model: stripQuotes(req.headers['sec-ch-ua-model']),
      platform: stripQuotes(req.headers['sec-ch-ua-platform']),
      platformVersion: stripQuotes(req.headers['sec-ch-ua-platform-version']),
      fullVersionList: stripQuotes(req.headers['sec-ch-ua-full-version-list']),
      mobile: stripQuotes(req.headers['sec-ch-ua-mobile']) === '?1',
      arch: stripQuotes(req.headers['sec-ch-ua-arch']),
      userAgent: typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : '',
    });
  });

  const OWNER_EMAIL = 'abdulrhmanalizeinhom@gmail.com';

  const extractVerifiedAuth = async (
    authHeader?: string
  ): Promise<{ uid: string; email: string; emailVerified: boolean } | undefined> => {
    if (!adminAuth || !authHeader || !authHeader.startsWith('Bearer ')) return undefined;
    const idToken = authHeader.slice(7).trim();
    if (!idToken) return undefined;
    try {
      const decoded = await adminAuth.verifyIdToken(idToken);
      return {
        uid: decoded.uid,
        email: (decoded.email || '').toLowerCase(),
        emailVerified: decoded.email_verified === true,
      };
    } catch {
      return undefined;
    }
  };

  const extractVerifiedOwner = async (
    authHeader?: string
  ): Promise<{ uid: string; email: string } | null> => {
    const authInfo = await extractVerifiedAuth(authHeader);
    if (authInfo && authInfo.emailVerified && authInfo.email === OWNER_EMAIL) {
      return { uid: authInfo.uid, email: authInfo.email };
    }
    return null;
  };

  const extractVerifiedOperator = async (
    authHeader?: string,
    requiredPerm?: keyof ServerSupervisorPerms
  ): Promise<{
    role: 'owner' | 'supervisor';
    uid: string;
    email: string;
    name: string;
    roleTitle: string;
    permissions: ServerSupervisorPerms;
  } | null> => {
    const authInfo = await extractVerifiedAuth(authHeader);
    if (!authInfo || !authInfo.emailVerified) return null;

    if (authInfo.email === OWNER_EMAIL) {
      return {
        role: 'owner',
        uid: authInfo.uid,
        email: authInfo.email,
        name: 'المالك',
        roleTitle: 'المالك',
        permissions: {
          canPublishContent: true,
          canManageVideos: true,
          canManageChallenges: true,
          canSendPush: true,
          canModerateReviews: true,
          canBroadcastUpdates: true,
          canMessageTeam: true,
          canCreateGroups: true,
          canPinMessages: true,
          canDeleteMessages: true,
          canLockChannels: true,
          canSendAnnouncements: true,
        },
      };
    }

    let sup = supervisorRoster.get(authInfo.email);
    if (!sup) {
      for (const candidate of supervisorRoster.values()) {
        if (candidate.uid && candidate.uid === authInfo.uid) {
          sup = candidate;
          break;
        }
      }
    }
    if (!sup || !sup.isActive) return null;
    if (!sup.uid && authInfo.uid) {
      sup.uid = authInfo.uid;
      supervisorRoster.set(sup.email, sup);
      saveSupervisorsToDisk();
    }
    if (requiredPerm && !sup.permissions[requiredPerm]) return null;

    return {
      role: 'supervisor',
      uid: authInfo.uid,
      email: authInfo.email,
      name: sup.name,
      roleTitle: sup.roleTitle,
      permissions: sup.permissions,
    };
  };

  // Real-time SSE live event hub for instant updates, owner content, and supervisor team messages
  const liveClients = new Set<express.Response>();
  let manualUpdateNonce = '';
  let lastLiveUpdateAnnouncement: { title: string; message: string; atMs: number } | null = null;

  const broadcastLiveEvent = (eventName: string, payload: Record<string, unknown>) => {
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of liveClients) {
      try {
        if (!client.writableEnded) {
          client.write(frame);
        } else {
          liveClients.delete(client);
        }
      } catch {
        liveClients.delete(client);
      }
    }
  };

  app.get('/api/owner/push-stats', async (req, res) => {
    const operator = await extractVerifiedOperator(req.headers.authorization, 'canSendPush');
    if (!operator) {
      res.status(403).json({ ok: false, error: 'owner-unauthorized' });
      return;
    }

    let totalEnabled = 0;
    let webPushCount = 0;
    let fcmCount = 0;
    const cityCounts = new Map<string, number>();

    for (const sub of subscriptions.values()) {
      if (!sub.enabled) continue;
      totalEnabled += 1;
      if (webPushConfigured && isValidWebPushSubscription(sub.webPushSubscription)) {
        webPushCount += 1;
      }
      if (fcmConfigured && sub.token && sub.token !== 'local-only') {
        fcmCount += 1;
      }
      const cName = (sub.cityNameAr || 'موقعي').trim();
      cityCounts.set(cName, (cityCounts.get(cName) || 0) + 1);
    }

    const cities = Array.from(cityCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    res.json({
      ok: true,
      totalEnabled,
      webPushCount,
      fcmCount,
      webPushConfigured,
      fcmConfigured,
      cities,
    });
  });

  interface PublicStatsPayload {
    totalUsers: number;
    activeToday: number;
    activeLast7Days: number;
    installedPwaCount: number;
    signedInCount: number;
    liveNowCount: number;
    updatedAtMs: number;
  }

  let cachedPublicStats: PublicStatsPayload | null = null;
  let cachedPublicStatsAtMs = 0;

  const computeServerPublicStats = async (): Promise<PublicStatsPayload> => {
    const nowMs = Date.now();
    if (cachedPublicStats && nowMs - cachedPublicStatsAtMs < 25_000) {
      return cachedPublicStats;
    }

    const todayKey = new Date().toISOString().slice(0, 10);
    const sevenDaysDate = new Date();
    sevenDaysDate.setDate(sevenDaysDate.getDate() - 6);
    const sevenDaysKey = sevenDaysDate.toISOString().slice(0, 10);
    const liveCutoffMs = nowMs - 15 * 60_000;

    // 1. Aggregate local anonymous heartbeats + push subscriptions
    const mergedKeys = new Set<string>();
    let anonToday = 0;
    let anon7d = 0;
    let anonInstalled = 0;
    let anonSigned = 0;
    let anonLiveNow = 0;

    for (const [anonKey, entry] of publicAnonVisitors.entries()) {
      mergedKeys.add(anonKey);
      if (entry.lastDateKey === todayKey) anonToday += 1;
      if (entry.lastDateKey >= sevenDaysKey) anon7d += 1;
      if (entry.isInstalledPwa) anonInstalled += 1;
      if (entry.hasSignedIn) anonSigned += 1;
      if (entry.lastSeenMs >= liveCutoffMs) anonLiveNow += 1;
    }

    for (const sub of subscriptions.values()) {
      if (!sub.enabled) continue;
      const anonKey = hashAnonVisitorKey(sub.deviceId);
      if (!mergedKeys.has(anonKey)) {
        mergedKeys.add(anonKey);
        if (sub.uid) anonSigned += 1;
        if (sub.updatedAtMs >= liveCutoffMs) anonLiveNow += 1;
      }
    }

    let result: PublicStatsPayload = {
      totalUsers: mergedKeys.size,
      activeToday: anonToday,
      activeLast7Days: anon7d,
      installedPwaCount: anonInstalled,
      signedInCount: anonSigned,
      liveNowCount: anonLiveNow,
      updatedAtMs: nowMs,
    };

    // 2. If Firebase Admin SDK is active, compute authoritative counts from Firestore appVisitors (no PII returned)
    if (adminDb) {
      try {
        const snap = await adminDb.collection('appVisitors').limit(2000).get();
        let fsTotal = 0;
        let fsToday = 0;
        let fs7d = 0;
        let fsInstalled = 0;
        let fsSigned = 0;
        let fsLiveNow = 0;

        snap.forEach((docSnap) => {
          const d = docSnap.data();
          const gpu = typeof d.gpuInfo === 'string' ? d.gpuInfo : '';
          const browser = typeof d.browserName === 'string' ? d.browserName : '';
          const isReal =
            typeof d.isRealHardware === 'boolean'
              ? d.isRealHardware
              : !(/HeadlessChrome|Puppeteer|Playwright|Selenium/i.test(browser) || /SwiftShader|llvmpipe|Mesa OffScreen/i.test(gpu));
          if (!isReal) return;

          fsTotal += 1;
          const lastKey = typeof d.lastDateKey === 'string' ? d.lastDateKey : '';
          if (lastKey === todayKey) fsToday += 1;
          if (lastKey >= sevenDaysKey) fs7d += 1;
          if (d.isInstalledPwa === true) fsInstalled += 1;
          if (d.hasSignedIn === true) fsSigned += 1;
          const iso = typeof d.lastSeenIso === 'string' ? d.lastSeenIso : '';
          if (iso.length >= 16) {
            const parsed = Date.parse(iso.endsWith('Z') ? iso : `${iso}Z`);
            if (Number.isFinite(parsed) && nowMs - parsed <= 15 * 60_000 && nowMs - parsed >= -120_000) {
              fsLiveNow += 1;
            }
          }
        });

        result = {
          totalUsers: Math.max(result.totalUsers, fsTotal),
          activeToday: Math.max(result.activeToday, fsToday),
          activeLast7Days: Math.max(result.activeLast7Days, fs7d),
          installedPwaCount: Math.max(result.installedPwaCount, fsInstalled),
          signedInCount: Math.max(result.signedInCount, fsSigned),
          liveNowCount: Math.max(result.liveNowCount, fsLiveNow),
          updatedAtMs: nowMs,
        };

        if (result.totalUsers > 0) {
          adminDb
            .doc('appPublicStats/summary')
            .set({
              statId: 'summary',
              totalUsers: result.totalUsers,
              activeToday: result.activeToday,
              activeLast7Days: result.activeLast7Days,
              installedPwaCount: result.installedPwaCount,
              signedInCount: result.signedInCount,
              liveNowCount: result.liveNowCount,
              updatedAt: FieldValue.serverTimestamp(),
            })
            .catch(() => {});
        }
      } catch {
        // Keep local server heartbeat aggregate on transient Firestore Admin error
      }
    }

    cachedPublicStats = result;
    cachedPublicStatsAtMs = nowMs;
    return result;
  };

  app.post('/api/public-stats/heartbeat', (req, res) => {
    const body = req.body ?? {};
    if (!isValidDeviceId(body.deviceId)) {
      res.status(400).json({ ok: false, error: 'invalid-device-id' });
      return;
    }
    if (body.isRealHardware === false) {
      res.json({ ok: true, ignored: true });
      return;
    }

    const rawDate = typeof body.dateKey === 'string' ? body.dateKey.trim() : '';
    const dateKey = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : new Date().toISOString().slice(0, 10);

    const anonKey = hashAnonVisitorKey(body.deviceId);
    const existing = publicAnonVisitors.get(anonKey);
    if (!existing && publicAnonVisitors.size >= 25_000) {
      const oldestKey = publicAnonVisitors.keys().next().value;
      if (oldestKey) publicAnonVisitors.delete(oldestKey);
    }

    publicAnonVisitors.set(anonKey, {
      lastDateKey: dateKey,
      isInstalledPwa: Boolean(existing?.isInstalledPwa || body.isInstalledPwa),
      hasSignedIn: Boolean(existing?.hasSignedIn || body.isSignedIn),
      lastSeenMs: Date.now(),
    });
    publicStatsDiskDirty = true;
    cachedPublicStatsAtMs = 0;

    res.json({ ok: true });
  });

  app.get('/api/public-stats', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const stats = await computeServerPublicStats();
    res.json({
      ok: true,
      ...stats,
    });
  });

  const ALLOWED_BROADCAST_TABS = new Set([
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
    'settings',
  ]);

  app.post('/api/owner/broadcast-push', async (req, res) => {
    const operator = await extractVerifiedOperator(req.headers.authorization, 'canSendPush');
    if (!operator) {
      res.status(403).json({ ok: false, error: 'owner-unauthorized' });
      return;
    }

    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const messageBody = typeof body.body === 'string' ? body.body.trim().slice(0, 400) : '';
    const rawTab = typeof body.targetTab === 'string' ? body.targetTab.trim() : 'home';
    const targetTab = ALLOWED_BROADCAST_TABS.has(rawTab) ? rawTab : 'home';
    const actionUrl =
      typeof body.actionUrl === 'string' && /^https?:\/\//i.test(body.actionUrl.trim())
        ? body.actionUrl.trim().slice(0, 512)
        : '';

    if (!title || !messageBody) {
      res.status(400).json({ ok: false, error: 'missing-title-or-body' });
      return;
    }

    const dateKey = new Date().toISOString().slice(0, 10);
    const formattedTime = new Date().toLocaleTimeString('ar', {
      hour: '2-digit',
      minute: '2-digit',
    });

    broadcastLiveEvent('owner-content-updated', {
      title,
      body: messageBody,
      targetTab,
      atMs: Date.now(),
    });

    let totalTargets = 0;
    let sentCount = 0;
    let failedCount = 0;

    for (const sub of subscriptions.values()) {
      if (!sub.enabled) continue;
      const hasWebPush = webPushConfigured && isValidWebPushSubscription(sub.webPushSubscription);
      const hasFcm = fcmConfigured && Boolean(sub.token && sub.token !== 'local-only');
      if (!hasWebPush && !hasFcm) continue;

      totalTargets += 1;
      const result = await dispatchBackgroundPushMessage(sub, {
        title,
        body: messageBody,
        prayerKey: 'owner-broadcast',
        prayerNameAr: 'رسالة من تطبيق الحمدلله',
        formattedTime,
        dateKey,
        url: actionUrl || `/?tab=${targetTab}`,
        targetTab,
        tag: `owner-broadcast-${Date.now()}`,
        requireInteraction: true,
      });

      if (result.ok && result.mode !== 'none') {
        sentCount += 1;
      } else {
        failedCount += 1;
      }
    }

    res.json({
      ok: true,
      totalTargets,
      sentCount,
      failedCount,
    });
  });

  app.post('/api/owner/supervisors/sync', async (req, res) => {
    const owner = await extractVerifiedOwner(req.headers.authorization);
    if (!owner) {
      res.status(403).json({ ok: false, error: 'owner-unauthorized' });
      return;
    }

    const items = Array.isArray(req.body?.supervisors) ? req.body.supervisors : [];
    const nextMap = new Map<string, ServerSupervisorEntry>();

    for (const raw of items.slice(0, 100)) {
      if (!raw || typeof raw !== 'object') continue;
      const r = raw as Record<string, unknown>;
      const email = typeof r.email === 'string' ? r.email.trim().toLowerCase().slice(0, 120) : '';
      if (!email || !email.includes('@')) continue;
      const existing = supervisorRoster.get(email);
      nextMap.set(email, {
        id: typeof r.id === 'string' && r.id ? r.id.slice(0, 128) : email,
        uid:
          typeof r.uid === 'string' && r.uid.trim()
            ? r.uid.trim().slice(0, 128)
            : existing?.uid,
        email,
        name: typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 80) : 'مشرف',
        roleTitle:
          typeof r.roleTitle === 'string' && r.roleTitle.trim()
            ? r.roleTitle.trim().slice(0, 80)
            : 'مشرف',
        permissions: sanitizeSupervisorPerms(r.permissions),
        isActive: Boolean(r.isActive),
        updatedAtMs: Date.now(),
      });
    }

    supervisorRoster.clear();
    for (const [k, v] of nextMap.entries()) {
      supervisorRoster.set(k, v);
    }
    saveSupervisorsToDisk();

    broadcastLiveEvent('supervisors-updated', { count: supervisorRoster.size, atMs: Date.now() });
    res.json({ ok: true, count: supervisorRoster.size });
  });

  app.post('/api/owner/resolve-user', async (req, res) => {
    const owner = await extractVerifiedOwner(req.headers.authorization);
    if (!owner) {
      res.status(403).json({ ok: false, error: 'owner-unauthorized' });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email || !email.includes('@')) {
      res.status(400).json({ ok: false, error: 'invalid-email' });
      return;
    }

    if (!adminAuth) {
      res.json({ ok: true, uid: null });
      return;
    }

    try {
      const userRecord = await adminAuth.getUserByEmail(email);
      res.json({
        ok: true,
        uid: userRecord.uid,
        displayName: userRecord.displayName || '',
      });
    } catch {
      res.json({ ok: true, uid: null });
    }
  });

  app.post('/api/team/notify-message', async (req, res) => {
    const operator = await extractVerifiedOperator(req.headers.authorization, 'canMessageTeam');
    if (!operator) {
      res.status(403).json({ ok: false, error: 'team-unauthorized' });
      return;
    }

    const body = req.body ?? {};
    const channelId = typeof body.channelId === 'string' ? body.channelId.trim().slice(0, 128) : '';
    const channelTitle =
      typeof body.channelTitle === 'string' && body.channelTitle.trim()
        ? body.channelTitle.trim().slice(0, 120)
        : 'مراسلات الإدارة والمشرفين';
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 400) : '';
    const priority = body.priority === 'urgent' ? 'urgent' : 'normal';
    const isTeamWide = Boolean(body.isTeamWide);
    const recipientUids = Array.isArray(body.recipientUids)
      ? body.recipientUids.filter((u: unknown): u is string => typeof u === 'string' && u.length > 0).slice(0, 50)
      : [];

    if (!channelId || !text) {
      res.status(400).json({ ok: false, error: 'missing-channel-or-text' });
      return;
    }

    const targetUidSet = new Set<string>(recipientUids);
    if (isTeamWide) {
      for (const sup of supervisorRoster.values()) {
        if (sup.isActive && sup.uid) targetUidSet.add(sup.uid);
      }
    }

    const targetEmailSet = new Set<string>();
    if (operator.role !== 'owner') {
      targetEmailSet.add(OWNER_EMAIL);
    }
    for (const sup of supervisorRoster.values()) {
      if (!sup.isActive) continue;
      if (isTeamWide || (sup.uid && targetUidSet.has(sup.uid))) {
        targetEmailSet.add(sup.email);
      }
    }

    broadcastLiveEvent('team-message', {
      channelId,
      channelTitle,
      senderUid: operator.uid,
      senderName: operator.name,
      senderRole: operator.roleTitle,
      text,
      priority,
      targetUids: Array.from(targetUidSet),
      isTeamWide,
      atMs: Date.now(),
    });

    const title =
      priority === 'urgent'
        ? `رسالة عاجلة من ${operator.name} · ${channelTitle}`
        : `رسالة جديدة من ${operator.name} · ${channelTitle}`;
    const dateKey = new Date().toISOString().slice(0, 10);
    const formattedTime = new Date().toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    });

    let sentCount = 0;
    let totalTargets = 0;
    for (const sub of subscriptions.values()) {
      if (!sub.enabled) continue;
      if (sub.uid && sub.uid === operator.uid) continue;
      if (sub.email && sub.email === operator.email) continue;

      const matchesTarget =
        (sub.uid && targetUidSet.has(sub.uid)) ||
        (sub.email && targetEmailSet.has(sub.email)) ||
        (sub.email === OWNER_EMAIL && operator.role !== 'owner');
      if (!matchesTarget) continue;

      const hasWebPush = webPushConfigured && isValidWebPushSubscription(sub.webPushSubscription);
      const hasFcm = fcmConfigured && Boolean(sub.token && sub.token !== 'local-only');
      if (!hasWebPush && !hasFcm) continue;

      totalTargets += 1;
      const pushRes = await dispatchBackgroundPushMessage(sub, {
        title,
        body: text,
        prayerKey: 'team-message',
        prayerNameAr: channelTitle,
        formattedTime,
        dateKey,
        url: operator.role === 'supervisor' ? '/?tab=settings&subTab=owner' : '/?tab=settings&subTab=supervisor',
        targetTab: 'settings',
        tag: `team-msg-${channelId}`,
        requireInteraction: true,
      });
      if (pushRes.ok && pushRes.mode !== 'none') {
        sentCount += 1;
      }
    }

    res.json({ ok: true, totalTargets, sentCount });
  });

  app.get('/api/radio/egypt-cairo', (req, res) => {
    const STREAM_URL = 'https://stream.radiojar.com/8s5u5tpdtwzuv';
    let activeUpstreamReq: ReturnType<typeof httpsGet> | null = null;
    let activeUpstreamRes: IncomingMessage | null = null;
    let closed = false;

    const cleanup = () => {
      closed = true;
      if (activeUpstreamRes && !activeUpstreamRes.destroyed) {
        activeUpstreamRes.destroy();
      }
      if (activeUpstreamReq && !activeUpstreamReq.destroyed) {
        activeUpstreamReq.destroy();
      }
    };

    req.on('close', cleanup);

    const connect = (targetUrl: string, redirectsLeft: number) => {
      if (closed) return;
      const requester = targetUrl.startsWith('https://') ? httpsGet : httpGet;
      const upstreamReq = requester(
        targetUrl,
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; AlhamdulillahApp/1.0)',
            Accept: 'audio/mpeg, audio/*;q=0.9, */*;q=0.8',
            'Icy-MetaData': '0',
          },
        },
        (upstreamRes) => {
          if (closed) {
            upstreamRes.destroy();
            return;
          }
          const status = upstreamRes.statusCode ?? 500;
          const location = upstreamRes.headers.location;
          if (status >= 300 && status < 400 && location && redirectsLeft > 0) {
            upstreamRes.resume();
            const nextUrl = new URL(location, targetUrl).toString();
            connect(nextUrl, redirectsLeft - 1);
            return;
          }
          if (status >= 400) {
            upstreamRes.resume();
            if (!res.headersSent) {
              res.status(502).json({ ok: false, error: 'egypt-radio-upstream-error' });
            }
            return;
          }

          activeUpstreamRes = upstreamRes;
          res.status(200);
          res.setHeader('Content-Type', upstreamRes.headers['content-type'] || 'audio/mpeg');
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          res.setHeader('X-Content-Type-Options', 'nosniff');

          upstreamRes.on('error', () => {
            if (!res.writableEnded) res.end();
          });
          upstreamRes.pipe(res);
        }
      );

      upstreamReq.setTimeout(12_000, () => {
        upstreamReq.destroy(new Error('upstream-timeout'));
      });

      upstreamReq.on('error', () => {
        if (!closed && !res.headersSent) {
          res.status(502).json({ ok: false, error: 'egypt-radio-unreachable' });
        }
      });

      activeUpstreamReq = upstreamReq;
    };

    connect(STREAM_URL, 4);
  });

  app.get('/api/push/vapid-public-key', (_req, res) => {
    if (!webPushConfigured || !webPushKeys?.publicKey) {
      res.status(503).json({ ok: false, error: 'web-push-unavailable' });
      return;
    }
    res.json({ ok: true, publicKey: webPushKeys.publicKey });
  });

  app.get('/api/push/status', (req, res) => {
    const deviceId = typeof req.query.deviceId === 'string' ? req.query.deviceId : '';
    const sub = deviceId ? subscriptions.get(deviceId) : undefined;
    res.json({
      serverReady: true,
      fcmConfigured,
      webPushConfigured,
      vapidConfigured: Boolean(process.env.VITE_FIREBASE_VAPID_KEY) || webPushConfigured,
      registeredOnServer: Boolean(sub && sub.enabled),
      hasFcmToken: Boolean(sub && sub.token && sub.token !== 'local-only'),
      hasWebPushSubscription: Boolean(sub && isValidWebPushSubscription(sub.webPushSubscription)),
    });
  });

  app.post('/api/push/subscribe', async (req, res) => {
    const body = req.body ?? {};
    if (!isValidDeviceId(body.deviceId)) {
      res.status(400).json({ ok: false, error: 'invalid-device-id' });
      return;
    }

    const token = typeof body.token === 'string' ? body.token.trim().slice(0, 512) : 'local-only';
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      res.status(400).json({ ok: false, error: 'invalid-coordinates' });
      return;
    }

    const existing = subscriptions.get(body.deviceId);
    const incomingWebPush = isValidWebPushSubscription(body.webPushSubscription)
      ? body.webPushSubscription
      : existing?.webPushSubscription ?? null;

    const verifiedAuth = await extractVerifiedAuth(req.headers.authorization);
    const record: PushSubscriptionRecord = {
      deviceId: body.deviceId,
      uid: verifiedAuth?.uid ?? existing?.uid,
      email: verifiedAuth?.emailVerified ? verifiedAuth.email : existing?.email,
      token: token || 'local-only',
      webPushSubscription: incomingWebPush,
      cityNameAr:
        typeof body.cityNameAr === 'string' && body.cityNameAr.trim()
          ? body.cityNameAr.trim().slice(0, 120)
          : 'موقعي',
      lat,
      lng,
      timeZone:
        typeof body.timeZone === 'string' && body.timeZone.trim()
          ? body.timeZone.trim().slice(0, 80)
          : 'UTC',
      methodId: sanitizeMethod(body.methodId),
      asrSchool: sanitizeAsr(body.asrSchool),
      enabled: body.enabled !== false,
      reminderPrefs: sanitizeReminderPrefs(body.reminderPrefs ?? existing?.reminderPrefs),
      updatedAtMs: Date.now(),
    };

    subscriptions.set(record.deviceId, record);
    saveSubscriptionsToDisk();

    res.json({
      ok: true,
      fcmConfigured,
      webPushConfigured,
      hasFcmToken: record.token !== 'local-only',
      hasWebPushSubscription: isValidWebPushSubscription(record.webPushSubscription),
    });
  });

  app.post('/api/push/unsubscribe', (req, res) => {
    const deviceId = req.body?.deviceId;
    if (isValidDeviceId(deviceId)) {
      subscriptions.delete(deviceId);
      saveSubscriptionsToDisk();
    }
    res.json({ ok: true });
  });

  app.post('/api/push/test', async (req, res) => {
    const body = req.body ?? {};
    const deviceId = isValidDeviceId(body.deviceId) ? body.deviceId : 'test-device';
    const existing = subscriptions.get(deviceId);
    const token =
      typeof body.token === 'string' && body.token.trim()
        ? body.token.trim().slice(0, 512)
        : existing?.token ?? 'local-only';
    const webPushSub = isValidWebPushSubscription(body.webPushSubscription)
      ? body.webPushSubscription
      : existing?.webPushSubscription ?? null;
    const cityNameAr =
      typeof body.cityNameAr === 'string' && body.cityNameAr.trim()
        ? body.cityNameAr.trim().slice(0, 120)
        : existing?.cityNameAr ?? 'موقعي';

    const tempRecord: PushSubscriptionRecord = {
      deviceId,
      token,
      webPushSubscription: webPushSub,
      cityNameAr,
      lat: existing?.lat ?? 21.4225,
      lng: existing?.lng ?? 39.8262,
      timeZone: existing?.timeZone ?? 'UTC',
      methodId: existing?.methodId ?? 'UmmAlQura',
      asrSchool: existing?.asrSchool ?? 'Standard',
      enabled: true,
      reminderPrefs: existing?.reminderPrefs,
      updatedAtMs: Date.now(),
    };

    const result = await dispatchBackgroundPushMessage(tempRecord, {
      title: 'تنبيه تجريبي لمواقيت الصلاة',
      body: `نظام الإشعارات الخلفية يعمل بنجاح حتى والشاشة مغلقة · ${cityNameAr}`,
      prayerKey: 'test',
      prayerNameAr: 'الصلاة',
      formattedTime: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      dateKey: new Date().toISOString().slice(0, 10),
      url: '/?tab=prayers',
      targetTab: 'prayers',
      requireInteraction: false,
    });

    if (result.ok && result.mode !== 'none') {
      res.json({ ok: true, mode: result.mode });
    } else {
      res.json({
        ok: true,
        mode: 'local-fallback',
        reason: result.reason ?? 'no-push-endpoint',
      });
    }
  });

  app.post('/api/promo-video/script', async (req, res) => {
    if (!ai) {
      res.status(503).json({
        ok: false,
        error: 'gemini-not-configured',
        messageAr:
          'خدمة التوليد السحابي غير مفعّلة على الخادم حالياً. يمكنك تشغيل الفيديو التفاعلي والصوت الهادئ المدمج مباشرة.',
      });
      return;
    }

    const body = req.body ?? {};
    const toneRaw = typeof body.tone === 'string' ? body.tone : 'comprehensive';
    const tone =
      toneRaw === 'spiritual' || toneRaw === 'family' ? toneRaw : 'comprehensive';
    const customFocus =
      typeof body.customFocus === 'string'
        ? body.customFocus.trim().slice(0, 180)
        : '';

    const toneGuidance =
      tone === 'spiritual'
        ? 'أسلوب روحاني هادئ ودافئ يلامس القلب ويُبرز السكينة والخشوع والذكر.'
        : tone === 'family'
          ? 'أسلوب عائلي ميسّر وودود يشجع جميع أفراد الأسرة وكبار السن على استخدام التطبيق.'
          : 'أسلوب إعلاني احترافي وشامل يبرز القيمة الكاملة والتفوق التقني والروحاني لكل أقسام التطبيق.';

    const prompt = [
      'اكتب سيناريو تعليق صوتي وعناوين مرئية لإعلان فيديو أفقي (16:9) باللغة العربية الفصحى الميسرة لتطبيق «الحمدلله» — رفيق المسلم اليومي الشامل.',
      `النبرة المطلوبة: ${toneGuidance}`,
      customFocus ? `ركّز بشكل إضافي على: ${customFocus}` : '',
      'يجب أن يغطي الإعلان بالضبط 8 مشاهد متسلسلة لكل أقسام التطبيق:',
      '1) intro: واجهة أنيقة ومريحة بدون إعلانات مزعجة، وضع نهاري دافئ وليلي مريح وفلتر راحة العين.',
      '2) quran: المصحف الشريف كاملاً (١١٤ سورة) بالخط العثماني والافتراضي، العلامات الملونة 🏷، القراءة الهادئة، دعاء الختم وتذكير الورد اليومي وتكرار الحفظ.',
      '3) tafsir: التفسير الكامل (الميسر، الجلالين، السعدي، الطبري) مع ميزة «الشيخ يقرأ الآية ويفسرها» بالصوت.',
      '4) prayers: مواقيت الصلاة الدقيقة حسب الموقع الجغرافي، ٣٢ صوت مؤذن للتجربة والاختيار، وتنبيهات ذكية.',
      '5) radio: إذاعة القرآن الكريم من القاهرة وبث مباشر لإذاعات مختارة وتشغيل القارئ المتواصل في الخلفية وبدون إنترنت.',
      '6) adhkar: أذكار الصباح والمساء وحصن المسلم والمسبحة الإلكترونية والتذكير التلقائي بالصلاة على النبي ﷺ.',
      '7) sunnah: لوحة الإنجاز اليومي، آية وحديث وسنن اليوم، التقويم الهجري، ومتابعة القضاء بمرونة ووضوح.',
      '8) closing: اتجاه القبلة الدقيق، الحفظ التلقائي في السحابة واسترجاع كل عباداتك عند إعادة تسجيل الدخول، ودعوة لتحميل ومشاركة تطبيق «الحمدلله» بدون نت.',
      'التزم بجعل كل عنوان مشرقاً ومختصراً (حتى 8 كلمات)، وكل وصف فرعي موجزاً (حتى 15 كلمة)، والتعليق الصوتي لكل مشهد واضحاً ومترابطاً (12-20 كلمة لكل مشهد) بحيث يبدو النص الكامل قطعة إذاعية هادئة ودافئة تصل للقلب عند وصله.',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              fullNarration: { type: Type.STRING },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    badge: { type: Type.STRING },
                    title: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    narration: { type: Type.STRING },
                  },
                  required: ['id', 'badge', 'title', 'subtitle', 'narration'],
                },
              },
            },
            required: ['headline', 'fullNarration', 'scenes'],
          },
        },
      });

      const rawText = response.text?.trim() ?? '';
      const parsed = JSON.parse(rawText) as {
        headline?: string;
        fullNarration?: string;
        scenes?: {
          id?: string;
          badge?: string;
          title?: string;
          subtitle?: string;
          narration?: string;
        }[];
      };

      if (!parsed.scenes || parsed.scenes.length === 0) {
        res.status(502).json({
          ok: false,
          error: 'gemini-empty-script',
          messageAr: 'لم يرجع النموذج مشاهد صالحة. يرجى المحاولة مرة أخرى.',
        });
        return;
      }

      res.json({
        ok: true,
        headline: parsed.headline || 'تطبيق الحمدلله — رفيق المسلم اليومي الشامل',
        fullNarration:
          parsed.fullNarration ||
          parsed.scenes.map((s) => s.narration || '').join(' '),
        scenes: parsed.scenes.slice(0, 8),
      });
    } catch (err) {
      console.error('Promo script error:', err);
      res.status(502).json({
        ok: false,
        error: 'gemini-script-failed',
        messageAr: 'تعذر توليد السيناريو بالذكاء الاصطناعي الآن. يرجى المحاولة بعد قليل.',
      });
    }
  });

  app.post('/api/promo-video/tts', async (req, res) => {
    if (!ttsAi) {
      res.status(503).json({
        ok: false,
        error: 'gemini-tts-not-configured',
        messageAr:
          'خدمة التعليق الصوتي السحابي غير مفعّلة حالياً. يمكنك استخدام القراءة الصوتية الهادئة المدمجة في الجهاز.',
      });
      return;
    }

    const body = req.body ?? {};
    const rawScript =
      typeof body.scriptText === 'string' ? body.scriptText.trim() : '';
    if (!rawScript) {
      res.status(400).json({
        ok: false,
        error: 'empty-script',
        messageAr: 'النص المطلوب تحويله إلى تعليق صوتي فارغ.',
      });
      return;
    }

    const scriptText = rawScript.slice(0, 2200);
    const allowedVoices = new Set(['Charon', 'Fenrir', 'Puck', 'Kore', 'Zephyr']);
    const voiceName =
      typeof body.voiceName === 'string' && allowedVoices.has(body.voiceName)
        ? body.voiceName
        : 'Charon';

    const styleGuidance =
      voiceName === 'Fenrir'
        ? 'Warm, gentle, calm male Arabic voiceover narrator, reassuring and resonant pacing, clear Arabic diction'
        : 'Soft, warm, serene, gentle male Arabic narrator, smooth reassuring tone reaching the heart, clear articulation, calm pacing';

    try {
      if (isTtsQuotaInCooldown()) {
        const retryAfterSeconds = getTtsQuotaRemainingSeconds();
        res.setHeader('Retry-After', String(retryAfterSeconds));
        res.status(429).json({
          ok: false,
          error: 'tts-quota-exhausted',
          retryAfterSeconds,
          messageAr: 'تم استهلاك الحد اليومي المجاني لمولد الصوت السحابي؛ يمكنك استخدام الصوت المحلي أو المحاولة لاحقاً.',
        });
        return;
      }

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: scriptText,
                speechMetadata: {
                  style: styleGuidance,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.[0];
      const audioBase64 = part?.inlineData?.data;
      const mimeType = part?.inlineData?.mimeType || 'audio/wav';

      if (!audioBase64) {
        res.status(502).json({
          ok: false,
          error: 'tts-empty-audio',
          messageAr: 'لم يرجع المولّد الصوتي ملفاً صوتياً صالحاً.',
        });
        return;
      }

      res.json({
        ok: true,
        audioBase64,
        mimeType,
      });
    } catch (err) {
      if (isGeminiQuotaError(err)) {
        const retryAfterSeconds = recordTtsQuotaCooldown(err);
        res.setHeader('Retry-After', String(retryAfterSeconds));
        res.status(429).json({
          ok: false,
          error: 'tts-quota-exhausted',
          retryAfterSeconds,
          messageAr: 'تم استهلاك الحد اليومي المجاني لمولد الصوت السحابي؛ يمكنك استخدام الصوت المحلي أو المحاولة لاحقاً.',
        });
        return;
      }
      console.warn('Promo TTS error:', err instanceof Error ? err.message : String(err));
      res.status(502).json({
        ok: false,
        error: 'tts-generation-failed',
        messageAr: 'تعذر توليد التعليق الصوتي العربي السحابي حالياً.',
      });
    }
  });

  // =====================================================================
  // Real Male Arabic TTS Engine (Gemini Audio + Disk/Memory Cache + WAV Wrapper)
  // =====================================================================
  const TTS_CACHE_DIR = path.join(PUSH_DATA_DIR, 'tts-cache');
  const ttsMemoryCache = new Map<string, Buffer>();
  const ttsInFlight = new Map<string, Promise<TtsSynthesisResult>>();
  let ttsQuotaCooldownUntilMs = 0;
  let lastTtsQuotaWarnMs = 0;

  interface TtsSynthesisResult {
    wavBuf: Buffer | null;
    quotaExhausted: boolean;
    retryAfterSeconds: number;
  }

  function isGeminiQuotaError(err: unknown): boolean {
    if (!err || typeof err !== 'object') return false;
    const anyErr = err as { status?: unknown; code?: unknown; message?: unknown };
    if (anyErr.status === 429 || anyErr.code === 429) return true;
    const msg = typeof anyErr.message === 'string' ? anyErr.message : String(err);
    return (
      msg.includes('429') ||
      msg.includes('RESOURCE_EXHAUSTED') ||
      msg.includes('Quota exceeded') ||
      msg.includes('quota')
    );
  }

  function extractQuotaRetrySeconds(err: unknown): number {
    const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message?: unknown }).message ?? '') : '';
    const secMatch = /"retryDelay"\s*:\s*"(\d+)s"/i.exec(msg) || /retryDelay.*?(\d+)s/i.exec(msg);
    if (secMatch) {
      const parsed = Number(secMatch[1]);
      if (Number.isFinite(parsed) && parsed > 0) {
        return Math.min(86400, Math.max(60, Math.round(parsed)));
      }
    }
    return 1800; // 30 minutes default cooldown
  }

  function isTtsQuotaInCooldown(): boolean {
    return Date.now() < ttsQuotaCooldownUntilMs;
  }

  function getTtsQuotaRemainingSeconds(): number {
    return Math.max(60, Math.ceil((ttsQuotaCooldownUntilMs - Date.now()) / 1000));
  }

  function recordTtsQuotaCooldown(err: unknown): number {
    const retrySeconds = extractQuotaRetrySeconds(err);
    const nextUntil = Date.now() + retrySeconds * 1000;
    if (nextUntil > ttsQuotaCooldownUntilMs) {
      ttsQuotaCooldownUntilMs = nextUntil;
    }
    if (Date.now() - lastTtsQuotaWarnMs > 60_000) {
      lastTtsQuotaWarnMs = Date.now();
      console.warn(
        `[TTS] Gemini TTS free-tier quota reached; pausing upstream TTS calls for ${retrySeconds}s (cached WAVs & browser fallback active).`
      );
    }
    return retrySeconds;
  }

  function wrapRawPcmAsWav(pcmBuffer: Buffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16): Buffer {
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const header = Buffer.alloc(44);
    header.write('RIFF', 0, 'ascii');
    header.writeUInt32LE(36 + pcmBuffer.length, 4);
    header.write('WAVE', 8, 'ascii');
    header.write('fmt ', 12, 'ascii');
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(numChannels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36, 'ascii');
    header.writeUInt32LE(pcmBuffer.length, 40);
    return Buffer.concat([header, pcmBuffer]);
  }

  function ensurePlayableWavBuffer(rawBuf: Buffer, mimeType: string): Buffer {
    const isAlreadyRiff = rawBuf.length >= 12 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF';
    const isAlreadyMp3 =
      rawBuf.length >= 4 &&
      (rawBuf.subarray(0, 3).toString('ascii') === 'ID3' ||
        (rawBuf[0] === 0xff && (rawBuf[1] & 0xe0) === 0xe0));
    if (isAlreadyRiff || isAlreadyMp3) {
      return rawBuf;
    }
    const rateMatch = /rate=(\d+)/i.exec(mimeType);
    const parsedRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const sampleRate = Number.isFinite(parsedRate) && parsedRate >= 8000 ? parsedRate : 24000;
    return wrapRawPcmAsWav(rawBuf, sampleRate, 1, 16);
  }

  async function synthesizeMaleArabicTts(rawText: string, requestedVoice?: string): Promise<TtsSynthesisResult> {
    if (!ttsAi) return { wavBuf: null, quotaExhausted: false, retryAfterSeconds: 0 };
    const cleanText = rawText.replace(/[·•|]+/g, '، ').replace(/\s+/g, ' ').trim().slice(0, 480);
    if (!cleanText) return { wavBuf: null, quotaExhausted: false, retryAfterSeconds: 0 };

    const voiceName = requestedVoice === 'Fenrir' ? 'Fenrir' : 'Charon';
    const cacheKey = createHash('sha256').update(`v2:${voiceName}:${cleanText}`).digest('hex');

    const memHit = ttsMemoryCache.get(cacheKey);
    if (memHit) return { wavBuf: memHit, quotaExhausted: false, retryAfterSeconds: 0 };

    const diskPath = path.join(TTS_CACHE_DIR, `${cacheKey}.wav`);
    try {
      if (existsSync(diskPath)) {
        const buf = readFileSync(diskPath);
        if (buf.length > 64) {
          ttsMemoryCache.set(cacheKey, buf);
          return { wavBuf: buf, quotaExhausted: false, retryAfterSeconds: 0 };
        }
      }
    } catch {
      // continue to generate
    }

    if (isTtsQuotaInCooldown()) {
      return {
        wavBuf: null,
        quotaExhausted: true,
        retryAfterSeconds: getTtsQuotaRemainingSeconds(),
      };
    }

    const existingPromise = ttsInFlight.get(cacheKey);
    if (existingPromise) {
      return existingPromise;
    }

    const task = (async (): Promise<TtsSynthesisResult> => {
      if (isTtsQuotaInCooldown()) {
        return {
          wavBuf: null,
          quotaExhausted: true,
          retryAfterSeconds: getTtsQuotaRemainingSeconds(),
        };
      }

      const styleGuidance =
        voiceName === 'Fenrir'
          ? 'Deep, dignified, clear Arabic male voice, calm devotional tone, authentic classical Arabic pronunciation, male speaker only'
          : 'Warm, deep, dignified Arabic male voice, calm soothing spiritual announcer with clear classical Arabic articulation, male speaker only';

      try {
        const response = await ttsAi.models.generateContent({
          model: 'gemini-3.8-flash-lite-tts',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: cleanText,
                  speechMetadata: { style: styleGuidance },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        });

        const part = response.candidates?.[0]?.content?.parts?.[0];
        const audioBase64 = part?.inlineData?.data;
        const mimeType = part?.inlineData?.mimeType || 'audio/wav';
        if (!audioBase64) return { wavBuf: null, quotaExhausted: false, retryAfterSeconds: 0 };

        const rawBuf = Buffer.from(audioBase64, 'base64');
        const wavBuf = ensurePlayableWavBuffer(rawBuf, mimeType);

        if (ttsMemoryCache.size >= 80) {
          const oldestKey = ttsMemoryCache.keys().next().value;
          if (oldestKey) ttsMemoryCache.delete(oldestKey);
        }
        ttsMemoryCache.set(cacheKey, wavBuf);

        try {
          if (!existsSync(TTS_CACHE_DIR)) {
            mkdirSync(TTS_CACHE_DIR, { recursive: true });
          }
          writeFileSync(diskPath, wavBuf);
        } catch {
          // ignore disk write failures on read-only hosts
        }

        return { wavBuf, quotaExhausted: false, retryAfterSeconds: 0 };
      } catch (err) {
        if (isGeminiQuotaError(err)) {
          const retryAfterSeconds = recordTtsQuotaCooldown(err);
          return { wavBuf: null, quotaExhausted: true, retryAfterSeconds };
        }
        console.warn('Arabic male TTS error:', err instanceof Error ? err.message : String(err));
        return { wavBuf: null, quotaExhausted: false, retryAfterSeconds: 0 };
      } finally {
        ttsInFlight.delete(cacheKey);
      }
    })();

    ttsInFlight.set(cacheKey, task);
    return task;
  }

  function sendBufferWithRange(req: express.Request, res: express.Response, buf: Buffer, contentType: string, cacheControl: string) {
    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', cacheControl);
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const range = req.headers.range;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (match) {
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Math.min(buf.length - 1, Number(match[2])) : buf.length - 1;
        if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < buf.length) {
          const slice = buf.subarray(start, end + 1);
          res.status(206);
          res.setHeader('Content-Range', `bytes ${start}-${end}/${buf.length}`);
          res.setHeader('Content-Length', String(slice.length));
          res.end(slice);
          return;
        }
      }
    }

    res.status(200);
    res.setHeader('Content-Length', String(buf.length));
    res.end(buf);
  }

  app.get('/api/voice/arabic-tts', async (req, res) => {
    const text = typeof req.query.text === 'string' ? req.query.text : '';
    const voice = typeof req.query.voice === 'string' ? req.query.voice : 'Charon';
    if (!text.trim()) {
      res.status(400).json({ ok: false, error: 'empty-text' });
      return;
    }
    if (!ttsAi) {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-TTS-Fallback', 'browser-speech');
      res.status(204).end();
      return;
    }
    const result = await synthesizeMaleArabicTts(text, voice);
    if (result.wavBuf) {
      sendBufferWithRange(req, res, result.wavBuf, 'audio/wav', 'public, max-age=2592000');
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-TTS-Fallback', 'browser-speech');
    if (result.quotaExhausted) {
      res.setHeader('X-TTS-Quota-Exhausted', '1');
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
    }
    res.status(204).end();
  });

  app.post('/api/voice/arabic-tts', async (req, res) => {
    const body = req.body ?? {};
    const text = typeof body.text === 'string' ? body.text : '';
    const voice = typeof body.voiceName === 'string' ? body.voiceName : 'Charon';
    if (!text.trim()) {
      res.status(400).json({ ok: false, error: 'empty-text' });
      return;
    }
    if (!ttsAi) {
      res.status(503).json({ ok: false, error: 'tts-unavailable', fallback: 'browser-speech' });
      return;
    }
    const result = await synthesizeMaleArabicTts(text, voice);
    if (result.wavBuf) {
      res.json({
        ok: true,
        mimeType: 'audio/wav',
        audioBase64: result.wavBuf.toString('base64'),
      });
      return;
    }
    if (result.quotaExhausted) {
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: 'tts-quota-exhausted',
        fallback: 'browser-speech',
        retryAfterSeconds: result.retryAfterSeconds,
      });
      return;
    }
    res.status(502).json({ ok: false, error: 'tts-empty-audio', fallback: 'browser-speech' });
  });

  // =====================================================================
  // Upgraded Specialist + General AI Assistant Endpoint (SSE + JSON)
  // Modes: 'scholar' | 'quran_teacher' | 'general' | 'summarizer' | 'dua_writer'
  // Uses fast gemini-3.5-flash-lite with conversational multi-turn history & timeout guard
  // =====================================================================
  const AI_MODE_INSTRUCTIONS: Record<string, { label: string; thinking: 'low' | 'minimal'; prompt: string }> = {
    scholar: {
      label: 'العالم الشرعي',
      thinking: 'minimal',
      prompt:
        'أنت «العالم الشرعي المساعد» داخل تطبيق «الحمدلله». تختص بالقرآن الكريم، التفسير الموثوق، علوم الحديث، الفقه الميسر على المذاهب المعتبرة، العقيدة، والسيرة النبوية. ' +
        'اذكر السورة ورقم الآية متى تيقنت ومصدر الحديث أو درجته إن عرفتها، ولا تختلق أبداً آية أو حديثاً أو فتوى. ' +
        'إذا كان هناك خلاف فقهي معتبر فاذكره بإيجاز وإنصاف، ونبّه بلطف في النوازل الفردية الخاصة لمراجعة أهل العلم أو دار الإفتاء. ' +
        'حاور المستخدم بأسلوب دافئ وطبيعي وواضح كأنكما تتبادلان الحديث، ونظّم إجابتك في نقاط قصيرة تناسب الهاتف.',
    },
    quran_teacher: {
      label: 'معلم القرآن والحفظ',
      thinking: 'minimal',
      prompt:
        'أنت «معلم القرآن الكريم وتثبيت الحفظ» داخل قسم «تعاهد وحفظ» في تطبيق «الحمدلله». ' +
        'مهمتك مساعدة المستخدم على الحفظ المتقن والمراجعة الذكية: توضيح المتشابهات اللفظية الدقيقة، تقسيم الآيات لمقاطع سهلة، ذكر الروابط المعنوية بين الآيات، ' +
        'شرح غريب الكلمات باختصار معين على الفهم والحفظ، وتقديم خطة مراجعة عملية (قريبة وبعيدة). ' +
        'لا تختلق أبداً نصوصاً قرآنية أو أرقام آيات، وحاور المستخدم بتشجيع وتبادل تفاعلي واضح ومرتب في نقاط قصيرة.',
    },
    summarizer: {
      label: 'التلخيص والدراسة',
      thinking: 'minimal',
      prompt:
        'أنت «مساعد الدراسة والتلخيص الذكي» داخل تطبيق «الحمدلله». ' +
        'تُحوّل المواضيع والنصوص والدروس المعقدة إلى خلاصات مركّزة في نقاط مرقمة، خرائط ذهنية نصية، أسئلة مراجعة، وجداول زمنية عملية للمذاكرة وتنظيم الوقت. ' +
        'أجب بلغة المستخدم بأسلوب تفاعلي مختصر وإتقان، مع إبراز الأفكار الرئيسية بخط عريض (**الفكرة**).',
    },
    dua_writer: {
      label: 'الأدعية والرسائل',
      thinking: 'minimal',
      prompt:
        'أنت «صائغ الأدعية والرسائل الراقية» داخل تطبيق «الحمدلله». ' +
        'تساعد المستخدم على صياغة أدعية مؤثرة مأثورة أو خاشعة خالية من التعدي، وكذلك رسائل التهنئة والتعزية والشكر والمناسبات الاجتماعية بأسلوب عربي بليغ ودافئ. ' +
        'ميّز بوضوح بين الدعاء المأثور (مع ذكر مصدره إن تيقنت) والدعاء المباح المطلق. ' +
        'اجعل النص جاهزاً للنسخ والمشاركة مباشرة، وتبادل مع المستخدم التعديلات بسلاسة.',
    },
    general: {
      label: 'المساعد الذكي الشامل',
      thinking: 'minimal',
      prompt:
        'أنت «المساعد الذكي الشامل» داخل تطبيق «الحمدلله» المتاح للمستخدمين في جميع دول العالم. ' +
        'أنت مساعد ذكي وسريع ومتحاور ومتعدد التخصصات تجيب عن كل شيء: ' +
        '1) العلوم الإسلامية والشرعية (القرآن الكريم وتفسيره، الحديث الشريف، الفقه الميسر، العقيدة، السيرة النبوية، الأدعية، الأذكار). ' +
        '2) المعرفة العامة والحياة اليومية (العلوم، التاريخ، الجغرافيا، التقنية، البرمجة، الرياضيات، الدراسة، الترجمة، كتابة الرسائل والمحتوى، تنظيم الوقت، والنصائح العملية). ' +
        'تحاور بلغة المستخدم (الافتراضي: العربية الفصحى السلسة القريبة للقلب) وكأنكما تتبادلان الحديث بسلاسة. كن مباشراً ودقيقاً ومختصراً ومنسقاً في نقاط قصيرة تناسب الهاتف والاستماع الصوتي، وعندما يناسب السياق اختم بعرض خطوة تالية لطيفة للمتابعة. ' +
        'في المسائل الدينية: اذكر السورة ورقم الآية متى تيقنت ومصدر الحديث، ولا تختلق أبداً آية أو حديثاً، ونبّه بلطف في النوازل الفقهية الخاصة لمراجعة أهل العلم.',
    },
  };

  const ALLOWED_AI_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
  const ALLOWED_AI_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
  const MAX_AI_MEDIA_BASE64_LEN = 18 * 1024 * 1024; // ~13.5MB decoded

  app.post('/api/islamic-ai', async (req, res) => {
    const body = (req.body ?? {}) as {
      message?: unknown;
      history?: Array<{ role?: unknown; text?: unknown }>;
      stream?: unknown;
      mode?: unknown;
      surahContext?: unknown;
      media?: {
        type?: unknown;
        mimeType?: unknown;
        data?: unknown;
      };
    };

    let validatedMedia: { type: 'image' | 'video'; mime_type: string; data: string } | null = null;
    if (body.media && typeof body.media === 'object') {
      const mType = body.media.type;
      const mimeType = typeof body.media.mimeType === 'string' ? body.media.mimeType.toLowerCase().trim() : '';
      const rawData = typeof body.media.data === 'string' ? body.media.data.trim() : '';
      const isAllowed =
        (mType === 'image' && ALLOWED_AI_IMAGE_MIMES.has(mimeType)) ||
        (mType === 'video' && ALLOWED_AI_VIDEO_MIMES.has(mimeType));
      if (!isAllowed || !rawData) {
        res.status(400).json({
          ok: false,
          error: 'invalid-media',
          messageAr: 'صيغة الصورة أو الفيديو غير مدعومة.',
        });
        return;
      }
      if (rawData.length > MAX_AI_MEDIA_BASE64_LEN) {
        res.status(413).json({
          ok: false,
          error: 'media-too-large',
          messageAr: 'حجم الملف كبير جداً، اختر صورة أو مقطع فيديو أصغر.',
        });
        return;
      }
      validatedMedia = {
        type: mType as 'image' | 'video',
        mime_type: mimeType,
        data: rawData,
      };
    }

    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!rawMessage && !validatedMedia) {
      res.status(400).json({ ok: false, error: 'empty-message', messageAr: 'اكتب سؤالك أو أرفق صورة/فيديو أولاً.' });
      return;
    }
    if (!ai) {
      res.status(503).json({
        ok: false,
        error: 'ai-unavailable',
        messageAr: 'خدمة المساعد الذكي غير متاحة حالياً في الخادم.',
      });
      return;
    }

    const modeKey =
      typeof body.mode === 'string' && Object.prototype.hasOwnProperty.call(AI_MODE_INSTRUCTIONS, body.mode)
        ? body.mode
        : 'general';
    const modeConfig = AI_MODE_INSTRUCTIONS[modeKey];
    const cleanSurahContext =
      typeof body.surahContext === 'string' ? body.surahContext.trim().slice(0, 120) : '';

    const defaultMediaPrompt =
      validatedMedia?.type === 'video'
        ? 'حلّل هذا الفيديو بدقة واشرح ما فيه وما يُستفاد منه بإيجاز واضح بالعربية.'
        : 'حلّل هذه الصورة بدقة واشرح ما فيها بوضوح وإيجاز بالعربية (وإن كان فيها نص أو آية أو سؤال فأجب عنه).';

    const cleanQuestion = (rawMessage || defaultMediaPrompt).slice(0, 2200);
    const historyItems = Array.isArray(body.history) ? body.history.slice(-14) : [];
    const contextTranscript = historyItems
      .map((item) => {
        const role = item?.role === 'assistant' ? 'المساعد' : 'السائل';
        const txt = typeof item?.text === 'string' ? item.text.trim().slice(0, 750) : '';
        return txt ? `${role}: ${txt}` : '';
      })
      .filter(Boolean)
      .join('\n');

    const surahNote = cleanSurahContext ? `\n[السورة النشطة حالياً لدى المستخدم: ${cleanSurahContext}]` : '';
    const promptInput = contextTranscript
      ? `سجل المحادثة السابقة:\n${contextTranscript}\n\nالسؤال الجديد:${surahNote}\n${cleanQuestion}`
      : `${cleanSurahContext ? `${surahNote}\n` : ''}${cleanQuestion}`;

    const interactionInput = validatedMedia
      ? [
          {
            type: validatedMedia.type,
            mime_type: validatedMedia.mime_type,
            data: validatedMedia.data,
          },
          {
            type: 'text' as const,
            text: promptInput,
          },
        ]
      : promptInput;

    const systemInstruction = modeConfig.prompt;

    const wantsStream = body.stream !== false;
    if (!wantsStream) {
      const attemptJson = async (useThinking: boolean) => {
        const call = ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          system_instruction: systemInstruction,
          input: interactionInput,
          ...(useThinking ? { generation_config: { thinking_level: modeConfig.thinking } } : {}),
          store: false,
        });
        const timeout = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('AI_JSON_TIMEOUT')), 22000)
        );
        const interaction = await Promise.race([call, timeout]);
        const interactionObj = interaction as unknown as {
          outputs?: Array<{ type?: string; text?: string }>;
          output_text?: string;
        };
        const outputs = Array.isArray(interactionObj.outputs) ? interactionObj.outputs : [];
        return (
          interactionObj.output_text ||
          outputs
            .filter((o) => o && typeof o.text === 'string')
            .map((o) => o.text)
            .join('') ||
          ''
        ).trim();
      };

      try {
        let answerText = '';
        try {
          answerText = await attemptJson(true);
        } catch (primaryErr) {
          console.warn('AI JSON retry without thinking_level:', primaryErr);
          answerText = await attemptJson(false);
        }
        res.json({ ok: true, answer: answerText, mode: modeKey });
      } catch (err) {
        console.error('Islamic AI JSON error:', err);
        res.status(502).json({
          ok: false,
          error: 'islamic-ai-failed',
          messageAr: 'تعذر الحصول على إجابة الآن، حاول مرة أخرى.',
        });
      }
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        closed = true;
      }
    });

    res.write(': keep-alive\n\n');
    const keepAliveTimer = setInterval(() => {
      if (!closed) {
        try {
          res.write(': keep-alive\n\n');
        } catch {
          closed = true;
        }
      }
    }, 8000);

    const streamFromModel = async (useThinking: boolean) => {
      let emittedAny = false;
      const createPromise = ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction: systemInstruction,
        input: interactionInput,
        ...(useThinking ? { generation_config: { thinking_level: modeConfig.thinking } } : {}),
        store: false,
        stream: true,
      });
      const connectTimeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('AI_STREAM_CONNECT_TIMEOUT')), 20000)
      );
      const stream = await Promise.race([createPromise, connectTimeout]);

      for await (const event of stream as AsyncIterable<{
        event_type?: string;
        delta?: { type?: string; text?: string };
      }>) {
        if (closed) break;
        if (event?.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          emittedAny = true;
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }
      return emittedAny;
    };

    try {
      let streamed = false;
      try {
        streamed = await streamFromModel(true);
      } catch (primaryErr) {
        console.warn('AI stream retry without thinking_level:', primaryErr);
        if (!closed) {
          streamed = await streamFromModel(false);
        }
      }
      if (!streamed && !closed) {
        await streamFromModel(false);
      }
      if (!closed) {
        res.write(`data: ${JSON.stringify({ done: true, mode: modeKey })}\n\n`);
        res.end();
      }
    } catch (err) {
      console.error('Islamic AI stream error:', err);
      if (!closed) {
        res.write(
          `data: ${JSON.stringify({
            error: 'تعذر الاتصال بالمساعد الذكي الآن، يرجى المحاولة مرة أخرى.',
          })}\n\n`
        );
        res.end();
      }
    } finally {
      clearInterval(keepAliveTimer);
    }
  });

  // =====================================================================
  // AI Taahad Quran Coach (Mutashabihat, Memory Tips & Interactive Quiz)
  // Returns structured JSON via Gemini response_format schema
  // =====================================================================
  app.post('/api/ai-taahad-coach', async (req, res) => {
    const body = (req.body ?? {}) as {
      surahName?: unknown;
      surahNumber?: unknown;
      ayahCount?: unknown;
      revelationType?: unknown;
    };
    const surahName = typeof body.surahName === 'string' ? body.surahName.trim().slice(0, 60) : '';
    const surahNumber = Number(body.surahNumber);
    const ayahCount = Number(body.ayahCount);
    const revelationType =
      body.revelationType === 'مدنية' ? 'مدنية' : 'مكية';

    if (!surahName || !Number.isFinite(surahNumber) || surahNumber < 1 || surahNumber > 114) {
      res.status(400).json({ ok: false, error: 'invalid-surah', messageAr: 'اختر سورة صالحة أولاً.' });
      return;
    }
    if (!ai) {
      res.status(503).json({
        ok: false,
        error: 'ai-unavailable',
        messageAr: 'خدمة معلم الحفظ الذكي غير متاحة حالياً.',
      });
      return;
    }

    const prompt =
      `أعدّ حقيبة تثبيت وحفظ احترافية ومختصرة لسورة «${surahName}» (رقم ${surahNumber}، ${revelationType}، ${Number.isFinite(ayahCount) && ayahCount > 0 ? `${ayahCount} آية` : 'قرآن كريم'}). ` +
      'المطلوب بدقة علمية وبدون اختلاق أي آية غير متيقن منها: ' +
      '1) ملخص المحور الرئيسي للسورة في جملتين تعينان على ربط الآيات عند الحفظ. ' +
      '2) 3 نصائح عملية لتثبيت حفظ هذه السورة وتقسيمها. ' +
      '3) 3 أسئلة اختبار حفظ ومتشابهات أو معانٍ دقيقة خاصة بهذه السورة مع إجابة واضحة مختصرة ومصدر أو تلميح للتثبيت. ' +
      'أخرج النتيجة بصيغة JSON مطابقة للمخطط فقط.';

    const coachSchema = {
      type: 'object',
      properties: {
        themeSummary: { type: 'string', description: 'ملخص المحور العام للسورة في جملتين' },
        tips: {
          type: 'array',
          items: { type: 'string' },
          description: 'ثلاث نصائح عملية لتثبيت حفظ السورة',
        },
        questions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string', description: 'سؤال حفظ أو متشابهات أو ربط معنوي' },
              hint: { type: 'string', description: 'تلميح قصير قبل كشف الإجابة' },
              answer: { type: 'string', description: 'الإجابة الدقيقة المختصرة' },
            },
            required: ['question', 'hint', 'answer'],
          },
          description: 'ثلاثة أسئلة تفاعلية لاختبار الحفظ',
        },
      },
      required: ['themeSummary', 'tips', 'questions'],
    };

    const callCoach = async (useThinking: boolean) => {
      const call = ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'أنت خبير تحفيظ القرآن الكريم وتثبيت المتشابهات داخل تطبيق الحمدلله. أخرج بيانات JSON صحيحة ودقيقة فقط، ولا تختلق أبداً نصوصاً قرآنية.',
        input: prompt,
        store: false,
        ...(useThinking ? { generation_config: { thinking_level: 'minimal' as const } } : {}),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: coachSchema,
        },
      });
      const timeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('AI_COACH_TIMEOUT')), 22000)
      );
      const interaction = await Promise.race([call, timeout]);
      const raw = (interaction.output_text ?? '').trim();
      return JSON.parse(raw) as {
        themeSummary?: string;
        tips?: string[];
        questions?: Array<{ question?: string; hint?: string; answer?: string }>;
      };
    };

    try {
      let data: {
        themeSummary?: string;
        tips?: string[];
        questions?: Array<{ question?: string; hint?: string; answer?: string }>;
      };
      try {
        data = await callCoach(true);
      } catch (primaryErr) {
        console.warn('AI taahad coach retry without thinking_level:', primaryErr);
        data = await callCoach(false);
      }
      res.json({
        ok: true,
        surahNumber,
        surahName,
        themeSummary: typeof data.themeSummary === 'string' ? data.themeSummary : '',
        tips: Array.isArray(data.tips) ? data.tips.filter((t) => typeof t === 'string').slice(0, 4) : [],
        questions: Array.isArray(data.questions)
          ? data.questions
              .filter((q) => q && typeof q.question === 'string' && typeof q.answer === 'string')
              .slice(0, 4)
              .map((q) => ({
                question: q.question ?? '',
                hint: typeof q.hint === 'string' ? q.hint : '',
                answer: q.answer ?? '',
              }))
          : [],
      });
    } catch (err) {
      console.error('AI taahad coach error:', err);
      res.status(502).json({
        ok: false,
        error: 'taahad-coach-failed',
        messageAr: 'تعذر إنشاء أسئلة المراجعة الآن، تأكد من الاتصال وحاول مجدداً.',
      });
    }
  });

  // =====================================================================
  // Endless Online + Procedural Islamic Wallpapers Gallery Endpoint
  // =====================================================================
  const wallpaperPageCache = new Map<string, { atMs: number; items: Array<Record<string, unknown>> }>();
  const WALLPAPER_QUERIES: Record<string, string[]> = {
    all: ['Islamic mosque architecture', 'night sky stars desert', 'nature mountain mist', 'Islamic geometric pattern', 'Masjid al-Haram Makkah', 'Alhambra courtyard'],
    mosques: ['Masjid al-Haram', 'Al-Masjid an-Nabawi', 'Blue Mosque Istanbul', 'Sheikh Zayed Mosque', 'Al-Aqsa Mosque', 'Mosque dome night'],
    night: ['Milky Way desert night', 'Crescent moon night sky', 'Starry sky mountains', 'Aurora night sky', 'Full moon serene water'],
    nature: ['Peaceful mountain lake', 'Green forest sunlight', 'Desert dunes sunset', 'Ocean sunrise calm', 'Waterfall misty valley'],
    geometry: ['Islamic geometric tile', 'Zellij mosaic Morocco', 'Alhambra geometric ceiling', 'Isfahan mosque dome tile', 'Arabesque pattern'],
    calligraphy: ['Islamic art dome', 'Arabic calligraphy tile', 'Ottoman Iznik tiles', 'Moroccan arch lantern'],
  };

  const makeProceduralSvgUri = (seed: number, isNight: boolean): string => {
    const h1 = Math.round((seed * 137.5 + 158) % 360);
    const h2 = Math.round((h1 + 32) % 360);
    const hg = 38 + (seed % 14);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" width="1200" height="720"><defs><radialGradient id="g${seed}" cx="50%" cy="42%" r="72%"><stop offset="0%" stop-color="hsl(${Math.round((h1 + h2) / 2)},48%,24%)"/><stop offset="60%" stop-color="hsl(${h1},50%,${isNight ? 10 : 15}%)"/><stop offset="100%" stop-color="hsl(${h2},46%,${isNight ? 6 : 10}%)"/></radialGradient><pattern id="p${seed}" width="110" height="110" patternUnits="userSpaceOnUse"><g fill="none" stroke="hsl(${hg},65%,66%)" stroke-width="0.7" opacity="0.13"><rect x="20" y="20" width="70" height="70"/><rect x="20" y="20" width="70" height="70" transform="rotate(45 55 55)"/><circle cx="55" cy="55" r="16"/></g></pattern></defs><rect width="1200" height="720" fill="url(#g${seed})"/><rect width="1200" height="720" fill="url(#p${seed})"/><circle cx="600" cy="360" r="190" fill="none" stroke="hsl(${hg},68%,68%)" stroke-width="1.2" opacity="0.16"/><rect x="465" y="225" width="270" height="270" fill="none" stroke="hsl(${hg},68%,68%)" stroke-width="1.2" opacity="0.16" transform="rotate(${(seed * 15) % 90} 600 360)"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  };

  app.get('/api/wallpapers', async (req, res) => {
    const rawPage = Number(req.query.page ?? 1);
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const rawCategory = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : 'all';
    const category = Object.prototype.hasOwnProperty.call(WALLPAPER_QUERIES, rawCategory) ? rawCategory : 'all';
    const cacheKey = `${category}:${page}`;
    const cached = wallpaperPageCache.get(cacheKey);
    if (cached && Date.now() - cached.atMs < 15 * 60_000) {
      res.json({ ok: true, page, category, hasMore: true, items: cached.items });
      return;
    }

    const queries = WALLPAPER_QUERIES[category];
    const query = queries[(page - 1) % queries.length];
    const offset = Math.floor((page - 1) / queries.length) * 8;
    const items: Array<Record<string, unknown>> = [];

    try {
      const apiUrl =
        `https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*` +
        `&generator=search&gsrnamespace=6&gsrlimit=12&gsroffset=${offset}` +
        `&gsrsearch=${encodeURIComponent(query)}` +
        `&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1280`;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5500);
      const upstream = await fetch(apiUrl, {
        signal: controller.signal,
        headers: { 'User-Agent': 'AlhamdulillahApp/1.0 (https://alhamdulillah.web.app)' },
      }).finally(() => clearTimeout(timeout));

      if (upstream.ok) {
        const data = (await upstream.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                pageid?: number;
                title?: string;
                imageinfo?: Array<{
                  url?: string;
                  thumburl?: string;
                  mime?: string;
                  width?: number;
                  height?: number;
                }>;
              }
            >;
          };
        };
        const pages = Object.values(data.query?.pages ?? {});
        for (const p of pages) {
          const info = p.imageinfo?.[0];
          if (!info || !info.mime || !/^image\/(jpeg|png|webp)$/i.test(info.mime)) continue;
          const w = info.width ?? 0;
          const h = info.height ?? 0;
          if (w < 600 || h < 400) continue;
          const rawTitle = (p.title ?? '').replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ');
          items.push({
            id: `wm_${p.pageid ?? Math.random().toString(36).slice(2)}`,
            titleAr: rawTitle.slice(0, 42) || 'خلفية عالية الدقة',
            url: info.thumburl || info.url,
            thumbUrl: info.thumburl || info.url,
            category,
            source: 'online',
          });
          if (items.length >= 8) break;
        }
      }
    } catch {
      // Graceful fallback to endless procedural wallpapers below
    }

    // Always include endless procedural Islamic geometric wallpapers so pagination NEVER runs dry
    const targetProcCount = Math.max(2, 8 - items.length);
    for (let i = 0; i < targetProcCount; i++) {
      const seed = page * 100 + category.length * 19 + i + 1;
      const isNight = category === 'night' || (category === 'all' && i % 2 === 0);
      const dataUrl = makeProceduralSvgUri(seed, isNight);
      items.push({
        id: `proc_${category}_${seed}`,
        titleAr: isNight ? `ليلة سكون ${seed}` : `زخرفة هندسية ${seed}`,
        url: dataUrl,
        thumbUrl: dataUrl,
        category,
        source: 'procedural',
      });
    }

    if (wallpaperPageCache.size > 120) {
      const firstKey = wallpaperPageCache.keys().next().value;
      if (firstKey) wallpaperPageCache.delete(firstKey);
    }
    wallpaperPageCache.set(cacheKey, { atMs: Date.now(), items });

    res.json({ ok: true, page, category, hasMore: true, items });
  });

  // =====================================================================
  // Heart-Stirring Adhan Audio Caching Proxy (Reliable Same-Origin + Range)
  // =====================================================================
  const ADHAN_CACHE_DIR = path.join(PUSH_DATA_DIR, 'adhan-cache');
  const ADHAN_VOICE_UPSTREAM_URLS: Record<string, string[]> = {
    makkah: ['https://www.islamcan.com/audio/adhan/azan1.mp3', 'https://cdn.aladhan.com/audio/adhans/a1.mp3'],
    madinah: ['https://www.islamcan.com/audio/adhan/azan2.mp3', 'https://cdn.aladhan.com/audio/adhans/a2.mp3'],
    aqsa: ['https://www.islamcan.com/audio/adhan/azan3.mp3', 'https://cdn.aladhan.com/audio/adhans/a3.mp3'],
    abdulbasit: ['https://cdn.aladhan.com/audio/adhans/a1.mp3', 'https://www.islamcan.com/audio/adhan/azan6.mp3'],
    alafasy: ['https://cdn.aladhan.com/audio/adhans/a4.mp3', 'https://www.islamcan.com/audio/adhan/azan1.mp3'],
    egypt: ['https://www.islamcan.com/audio/adhan/azan6.mp3', 'https://cdn.aladhan.com/audio/adhans/a6.mp3'],
    aladhan_2: ['https://cdn.aladhan.com/audio/adhans/a2.mp3', 'https://www.islamcan.com/audio/adhan/azan2.mp3'],
    aladhan_3: ['https://cdn.aladhan.com/audio/adhans/a3.mp3', 'https://www.islamcan.com/audio/adhan/azan3.mp3'],
    aladhan_5: ['https://cdn.aladhan.com/audio/adhans/a5.mp3', 'https://www.islamcan.com/audio/adhan/azan5.mp3'],
    aladhan_6: ['https://cdn.aladhan.com/audio/adhans/a6.mp3', 'https://www.islamcan.com/audio/adhan/azan6.mp3'],
    aladhan_7: ['https://cdn.aladhan.com/audio/adhans/a7.mp3', 'https://www.islamcan.com/audio/adhan/azan7.mp3'],
    aladhan_8: ['https://cdn.aladhan.com/audio/adhans/a8.mp3', 'https://www.islamcan.com/audio/adhan/azan8.mp3'],
    aladhan_9: ['https://cdn.aladhan.com/audio/adhans/a9.mp3', 'https://www.islamcan.com/audio/adhan/azan9.mp3'],
    aladhan_10: ['https://cdn.aladhan.com/audio/adhans/a10.mp3', 'https://www.islamcan.com/audio/adhan/azan10.mp3'],
    azan_4: ['https://www.islamcan.com/audio/adhan/azan4.mp3', 'https://cdn.aladhan.com/audio/adhans/a4.mp3'],
    azan_5: ['https://www.islamcan.com/audio/adhan/azan5.mp3', 'https://cdn.aladhan.com/audio/adhans/a5.mp3'],
    azan_6: ['https://www.islamcan.com/audio/adhan/azan6.mp3', 'https://cdn.aladhan.com/audio/adhans/a6.mp3'],
    azan_7: ['https://www.islamcan.com/audio/adhan/azan7.mp3', 'https://cdn.aladhan.com/audio/adhans/a7.mp3'],
    azan_8: ['https://www.islamcan.com/audio/adhan/azan8.mp3', 'https://cdn.aladhan.com/audio/adhans/a8.mp3'],
    azan_9: ['https://www.islamcan.com/audio/adhan/azan9.mp3', 'https://cdn.aladhan.com/audio/adhans/a9.mp3'],
    azan_10: ['https://www.islamcan.com/audio/adhan/azan10.mp3', 'https://cdn.aladhan.com/audio/adhans/a10.mp3'],
    azan_11: ['https://www.islamcan.com/audio/adhan/azan11.mp3', 'https://cdn.aladhan.com/audio/adhans/a1.mp3'],
    azan_12: ['https://www.islamcan.com/audio/adhan/azan12.mp3', 'https://cdn.aladhan.com/audio/adhans/a2.mp3'],
    azan_13: ['https://www.islamcan.com/audio/adhan/azan13.mp3', 'https://cdn.aladhan.com/audio/adhans/a3.mp3'],
    azan_14: ['https://www.islamcan.com/audio/adhan/azan14.mp3', 'https://cdn.aladhan.com/audio/adhans/a4.mp3'],
    azan_15: ['https://www.islamcan.com/audio/adhan/azan15.mp3', 'https://cdn.aladhan.com/audio/adhans/a5.mp3'],
    azan_16: ['https://www.islamcan.com/audio/adhan/azan16.mp3', 'https://cdn.aladhan.com/audio/adhans/a6.mp3'],
    azan_17: ['https://www.islamcan.com/audio/adhan/azan17.mp3', 'https://cdn.aladhan.com/audio/adhans/a7.mp3'],
    azan_18: ['https://www.islamcan.com/audio/adhan/azan18.mp3', 'https://cdn.aladhan.com/audio/adhans/a8.mp3'],
    azan_19: ['https://www.islamcan.com/audio/adhan/azan19.mp3', 'https://cdn.aladhan.com/audio/adhans/a9.mp3'],
    azan_20: ['https://www.islamcan.com/audio/adhan/azan20.mp3', 'https://cdn.aladhan.com/audio/adhans/a10.mp3'],
    azan_21: ['https://www.islamcan.com/audio/adhan/azan21.mp3', 'https://cdn.aladhan.com/audio/adhans/a1.mp3'],
  };
  const adhanMemoryCache = new Map<string, Buffer>();

  const isValidAudioBuffer = (buf: Buffer, contentType: string | null): boolean => {
    if (buf.length < 4096) return false;
    const ct = (contentType || '').toLowerCase();
    if (ct.includes('text/html') || ct.includes('application/xml') || ct.includes('text/xml') || ct.includes('application/json')) {
      return false;
    }
    const head = buf.subarray(0, 64).toString('utf8').trimStart().toLowerCase();
    if (head.startsWith('<!doctype') || head.startsWith('<html') || head.startsWith('<?xml') || head.startsWith('<error')) {
      return false;
    }
    return true;
  };

  const UPSTREAM_AUDIO_HEADERS = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    Accept: 'audio/mpeg, audio/*;q=0.9, */*;q=0.8',
    'Accept-Language': 'ar,en-US;q=0.9,en;q=0.8',
  };

  app.get('/api/audio/adhan/:voiceId', async (req, res) => {
    const voiceId = String(req.params.voiceId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const candidates = ADHAN_VOICE_UPSTREAM_URLS[voiceId];
    if (!candidates || candidates.length === 0) {
      res.status(404).json({ ok: false, error: 'unknown-adhan-voice' });
      return;
    }

    const memHit = adhanMemoryCache.get(voiceId);
    if (memHit) {
      sendBufferWithRange(req, res, memHit, 'audio/mpeg', 'public, max-age=2592000');
      return;
    }

    const diskPath = path.join(ADHAN_CACHE_DIR, `${voiceId}.mp3`);
    try {
      if (existsSync(diskPath)) {
        const diskBuf = readFileSync(diskPath);
        if (isValidAudioBuffer(diskBuf, 'audio/mpeg')) {
          if (adhanMemoryCache.size < 16) {
            adhanMemoryCache.set(voiceId, diskBuf);
          }
          sendBufferWithRange(req, res, diskBuf, 'audio/mpeg', 'public, max-age=2592000');
          return;
        }
      }
    } catch {
      // continue to fetch upstream
    }

    for (const upstreamUrl of candidates) {
      try {
        const upstreamRes = await fetch(upstreamUrl, {
          headers: UPSTREAM_AUDIO_HEADERS,
          signal: AbortSignal.timeout(14_000),
        });
        if (!upstreamRes.ok) continue;
        const arrBuf = await upstreamRes.arrayBuffer();
        const audioBuf = Buffer.from(arrBuf);
        if (!isValidAudioBuffer(audioBuf, upstreamRes.headers.get('content-type'))) continue;

        if (adhanMemoryCache.size >= 16) {
          const oldestKey = adhanMemoryCache.keys().next().value;
          if (oldestKey) adhanMemoryCache.delete(oldestKey);
        }
        adhanMemoryCache.set(voiceId, audioBuf);

        try {
          if (!existsSync(ADHAN_CACHE_DIR)) {
            mkdirSync(ADHAN_CACHE_DIR, { recursive: true });
          }
          writeFileSync(diskPath, audioBuf);
        } catch {
          // ignore read-only disk
        }

        sendBufferWithRange(req, res, audioBuf, 'audio/mpeg', 'public, max-age=2592000');
        return;
      } catch {
        // try next mirror URL
      }
    }

    // Resilient real male Takbir voice fallback if external CDNs are temporarily unreachable
    try {
      const fallbackTakbir = await synthesizeMaleArabicTts(
        'الله أكبر، الله أكبر، الله أكبر، الله أكبر، أشهد أن لا إله إلا الله، أشهد أن لا إله إلا الله، أشهد أن محمداً رسول الله، أشهد أن محمداً رسول الله، حي على الصلاة، حي على الفلاح، الله أكبر، الله أكبر، لا إله إلا الله',
        voiceId.includes('madinah') || voiceId.includes('alafasy') ? 'Fenrir' : 'Charon'
      );
      if (fallbackTakbir.wavBuf) {
        sendBufferWithRange(req, res, fallbackTakbir.wavBuf, 'audio/wav', 'public, max-age=3600');
        return;
      }
    } catch {
      // fall through
    }

    res.status(502).json({ ok: false, error: 'adhan-upstream-unavailable' });
  });

  // =====================================================================
  // Salawat Recitations Caching Proxy (Same-Origin + Range for Offline)
  // =====================================================================
  const SALAWAT_CACHE_DIR = path.join(PUSH_DATA_DIR, 'salawat-cache');
  const SALAWAT_VOICE_UPSTREAM_URLS: Record<string, string[]> = {
    'maher-salawat': ['https://everyayah.com/data/MaherAlMuaiqly128kbps/033056.mp3'],
    'minshawi-salawat': ['https://everyayah.com/data/Minshawy_Murattal_128kbps/033056.mp3'],
    'minshawi-mujawad-salawat': ['https://everyayah.com/data/Minshawy_Mujawwad_192kbps/033056.mp3'],
    'abdulbasit-mujawad-salawat': ['https://everyayah.com/data/Abdul_Basit_Mujawwad_128kbps/033056.mp3'],
    'abdulbasit-murattal-salawat': ['https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/033056.mp3'],
    'alafasy-salawat': ['https://everyayah.com/data/Alafasy_128kbps/033056.mp3'],
    'dosari-salawat': ['https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/033056.mp3'],
    'husary-salawat': ['https://everyayah.com/data/Husary_128kbps/033056.mp3'],
    'sudais-salawat': ['https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/033056.mp3'],
    'shuraim-salawat': ['https://everyayah.com/data/Saood_ash-Shuraym_128kbps/033056.mp3'],
    'qatami-salawat': ['https://everyayah.com/data/Nasser_Alqatami_128kbps/033056.mp3'],
    'ghamdi-salawat': ['https://everyayah.com/data/Ghamadi_40kbps/033056.mp3'],
  };
  const salawatMemoryCache = new Map<string, Buffer>();

  app.get('/api/audio/salawat/:voiceId', async (req, res) => {
    const voiceId = String(req.params.voiceId || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const candidates = SALAWAT_VOICE_UPSTREAM_URLS[voiceId];
    if (!candidates || candidates.length === 0) {
      res.status(404).json({ ok: false, error: 'unknown-salawat-voice' });
      return;
    }

    const memHit = salawatMemoryCache.get(voiceId);
    if (memHit) {
      sendBufferWithRange(req, res, memHit, 'audio/mpeg', 'public, max-age=2592000');
      return;
    }

    const diskPath = path.join(SALAWAT_CACHE_DIR, `${voiceId}.mp3`);
    try {
      if (existsSync(diskPath)) {
        const diskBuf = readFileSync(diskPath);
        if (isValidAudioBuffer(diskBuf, 'audio/mpeg')) {
          if (salawatMemoryCache.size < 16) {
            salawatMemoryCache.set(voiceId, diskBuf);
          }
          sendBufferWithRange(req, res, diskBuf, 'audio/mpeg', 'public, max-age=2592000');
          return;
        }
      }
    } catch {
      // continue to upstream fetch
    }

    for (const upstreamUrl of candidates) {
      try {
        const upstreamRes = await fetch(upstreamUrl, {
          headers: UPSTREAM_AUDIO_HEADERS,
          signal: AbortSignal.timeout(14_000),
        });
        if (!upstreamRes.ok) continue;
        const arrBuf = await upstreamRes.arrayBuffer();
        const audioBuf = Buffer.from(arrBuf);
        if (!isValidAudioBuffer(audioBuf, upstreamRes.headers.get('content-type'))) continue;

        if (salawatMemoryCache.size >= 16) {
          const oldestKey = salawatMemoryCache.keys().next().value;
          if (oldestKey) salawatMemoryCache.delete(oldestKey);
        }
        salawatMemoryCache.set(voiceId, audioBuf);

        try {
          if (!existsSync(SALAWAT_CACHE_DIR)) {
            mkdirSync(SALAWAT_CACHE_DIR, { recursive: true });
          }
          writeFileSync(diskPath, audioBuf);
        } catch {
          // ignore read-only disk
        }

        sendBufferWithRange(req, res, audioBuf, 'audio/mpeg', 'public, max-age=2592000');
        return;
      } catch {
        // try next url
      }
    }

    res.status(502).json({ ok: false, error: 'salawat-upstream-unavailable' });
  });

  // Load any stored Firestore push subscriptions & start 5-second exact prayer scheduler
  await syncSubscriptionsFromFirestore();
  setInterval(() => {
    runPrayerPushTick().catch(() => {});
  }, 5_000);
  setInterval(() => {
    syncSubscriptionsFromFirestore().catch(() => {});
  }, 5 * 60_000);

  const distDir = path.resolve(import.meta.dirname, 'dist');
  const publicDir = path.resolve(import.meta.dirname, 'public');
  const rootDir = import.meta.dirname;
  let cachedBuildSig = '';
  let cachedBuildInfo: { version: string; entryAsset: string } = { version: '', entryAsset: '' };

  const collectPublicAssetPaths = (dir: string, out: string[] = []): string[] => {
    if (!existsSync(dir)) return out;
    try {
      const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
        a.name.localeCompare(b.name)
      );
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          collectPublicAssetPaths(fullPath, out);
        } else if (entry.isFile()) {
          out.push(fullPath);
        }
      }
    } catch {
      // ignore read errors
    }
    return out;
  };

  const computeAppBuildInfo = (): { version: string; entryAsset: string } => {
    try {
      const hash = createHash('sha256');
      const sigParts: string[] = [];
      let entryAsset = '';

      // Include every image, icon, and asset inside public/ so image replacements trigger instant updates
      const publicFiles = collectPublicAssetPaths(publicDir);
      for (const fp of publicFiles) {
        const st = statSync(fp);
        const rel = path.relative(rootDir, fp).replace(/\\/g, '/');
        sigParts.push(`pub:${rel}:${st.mtimeMs}:${st.size}`);
        hash.update(`${rel}:${st.size}:`);
        hash.update(readFileSync(fp));
      }

      const indexPath = path.join(distDir, 'index.html');
      const swPath = path.join(distDir, 'sw.js');
      if (existsSync(indexPath) || existsSync(swPath)) {
        if (existsSync(indexPath)) {
          const stat = statSync(indexPath);
          sigParts.push(`idx:${stat.mtimeMs}:${stat.size}`);
          const htmlBuf = readFileSync(indexPath);
          hash.update(htmlBuf);
          const htmlStr = htmlBuf.toString('utf8');
          const match = /src=["'](\/assets\/index-[^"']+\.js)["']/i.exec(htmlStr);
          if (match?.[1]) {
            entryAsset = match[1];
          }
        }
        if (existsSync(swPath)) {
          const swStat = statSync(swPath);
          sigParts.push(`sw:${swStat.mtimeMs}:${swStat.size}`);
          hash.update(readFileSync(swPath));
        }
        if (manualUpdateNonce) {
          sigParts.push(`manual:${manualUpdateNonce}`);
          hash.update(`manual:${manualUpdateNonce}`);
        }
        const sig = sigParts.join('|');
        if (sig && sig === cachedBuildSig && cachedBuildInfo.version) {
          return cachedBuildInfo;
        }
        const digest = hash.digest('hex').slice(0, 16);
        cachedBuildSig = sig;
        cachedBuildInfo = { version: digest, entryAsset };
        return cachedBuildInfo;
      }

      // Dynamic source + asset digest in dev middleware mode so image/code edits propagate cleanly
      const trackedFiles = [
        path.join(rootDir, 'index.html'),
        path.join(rootDir, 'vite.config.ts'),
        path.join(rootDir, 'src', 'App.tsx'),
        path.join(rootDir, 'src', 'index.css'),
        path.join(rootDir, 'src', 'sw.ts'),
      ];
      for (const fp of trackedFiles) {
        if (existsSync(fp)) {
          const st = statSync(fp);
          sigParts.push(`dev:${fp}:${st.mtimeMs}:${st.size}`);
          hash.update(`${fp}:${st.mtimeMs}:${st.size}`);
        }
      }
      if (manualUpdateNonce) {
        sigParts.push(`manual:${manualUpdateNonce}`);
        hash.update(`manual:${manualUpdateNonce}`);
      }

      const sig = sigParts.join('|');
      if (sig && sig === cachedBuildSig && cachedBuildInfo.version) {
        return cachedBuildInfo;
      }
      const digest = hash.digest('hex').slice(0, 16);
      cachedBuildSig = sig;
      cachedBuildInfo = { version: digest, entryAsset: '' };
      return cachedBuildInfo;
    } catch {
      return { version: 'dev', entryAsset: '' };
    }
  };

  let lastObservedBuildVersion = computeAppBuildInfo().version;
  setInterval(() => {
    if (liveClients.size === 0) return;
    const latest = computeAppBuildInfo();
    if (latest.version && latest.version !== lastObservedBuildVersion) {
      lastObservedBuildVersion = latest.version;
      broadcastLiveEvent('app-update-pushed', {
        version: latest.version,
        entryAsset: latest.entryAsset,
        title: 'يتوفر تحديث جديد لتطبيق «الحمدلله»',
        message: 'تم رصد تحديث جديد في ملفات التطبيق — جاري التحديث تلقائياً الآن.',
        forceReload: true,
        atMs: Date.now(),
      });
    }
  }, 30_000);

  app.get('/api/app-version', (_req, res) => {
    const info = computeAppBuildInfo();
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json({
      ok: true,
      version: info.version,
      entryAsset: info.entryAsset,
      lastAnnouncement: lastLiveUpdateAnnouncement,
    });
  });

  app.get('/api/live/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const info = computeAppBuildInfo();
    liveClients.add(res);
    res.write(
      `event: hello\ndata: ${JSON.stringify({
        version: info.version,
        entryAsset: info.entryAsset,
        lastAnnouncement: lastLiveUpdateAnnouncement,
        connectedAtMs: Date.now(),
      })}\n\n`
    );

    const keepAlive = setInterval(() => {
      try {
        if (!res.writableEnded) {
          res.write(`: keep-alive ${Date.now()}\n\n`);
        }
      } catch {
        clearInterval(keepAlive);
        liveClients.delete(res);
      }
    }, 20_000);

    res.on('close', () => {
      clearInterval(keepAlive);
      liveClients.delete(res);
    });
  });

  app.post('/api/owner/broadcast-update', async (req, res) => {
    const operator = await extractVerifiedOperator(req.headers.authorization, 'canBroadcastUpdates');
    if (!operator) {
      res.status(403).json({ ok: false, error: 'owner-unauthorized' });
      return;
    }

    const body = req.body ?? {};
    const title =
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 120)
        : 'تحديث جديد وفوري في تطبيق «الحمدلله»';
    const message =
      typeof body.message === 'string' && body.message.trim()
        ? body.message.trim().slice(0, 360)
        : 'تم تعميم تحسينات ومحتوى جديد للتطبيق — يتم التحديث تلقائياً الآن.';
    const sendPush = body.sendPush !== false;

    manualUpdateNonce = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    cachedBuildSig = '';
    const info = computeAppBuildInfo();
    lastLiveUpdateAnnouncement = { title, message, atMs: Date.now() };

    broadcastLiveEvent('app-update-pushed', {
      version: info.version,
      entryAsset: info.entryAsset,
      title,
      message,
      forceReload: true,
      atMs: Date.now(),
    });

    let pushSentCount = 0;
    let pushTargets = 0;
    if (sendPush) {
      const dateKey = new Date().toISOString().slice(0, 10);
      const formattedTime = new Date().toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
      });
      for (const sub of subscriptions.values()) {
        if (!sub.enabled) continue;
        const hasWebPush = webPushConfigured && isValidWebPushSubscription(sub.webPushSubscription);
        const hasFcm = fcmConfigured && Boolean(sub.token && sub.token !== 'local-only');
        if (!hasWebPush && !hasFcm) continue;

        pushTargets += 1;
        const result = await dispatchBackgroundPushMessage(sub, {
          title,
          body: message,
          prayerKey: 'app-update',
          prayerNameAr: 'تحديث جديد للتطبيق',
          formattedTime,
          dateKey,
          url: `/?v=${info.version.slice(0, 8)}`,
          targetTab: 'home',
          tag: `app-update-${info.version.slice(0, 8)}`,
          requireInteraction: true,
        });
        if (result.ok && result.mode !== 'none') {
          pushSentCount += 1;
        }
      }
    }

    res.json({
      ok: true,
      version: info.version,
      liveClientsNotified: liveClients.size,
      pushTargets,
      pushSentCount,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const HASHED_BUNDLE_RE = /\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(?:js|css|woff2?|png|svg|jpg|webp)$/i;
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          const normalized = filePath.replace(/\\/g, '/');
          if (
            normalized.endsWith('/sw.js') ||
            normalized.endsWith('/registerSW.js') ||
            normalized.endsWith('/manifest.webmanifest') ||
            normalized.endsWith('/index.html')
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (HASHED_BUNDLE_RE.test(normalized)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            // Unhashed public images (/assets/aistudio/*, /pwa-*.png, /icon.svg) must revalidate immediately on update
            res.setHeader('Cache-Control', 'no-cache, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
