import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { AnimatePresence, motion } from 'motion/react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { ArrowLeft, ArrowRight, Bell, CheckCircle2, Heart, Megaphone, RefreshCw, Settings, Square, WifiOff, X } from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  AppSupervisorRecord,
  CloudUserSettings,
  OWNER_ANALYTICS_EMAIL,
  OwnerContentItem,
  OwnerNotificationInboxEntry,
  OwnerVideoItem,
  addCustomDhikrToCloud,
  deleteCustomDhikrFromCloud,
  deletePushSubscriptionFromCloud,
  fetchAppUsageAnalytics,
  fetchRecentDailyLogs,
  markOwnerInboxAllRead,
  publishPublicAppStatsSummary,
  readCachedOwnerContent,
  readCachedOwnerVideos,
  readOwnerInbox,
  recordAppVisitorPing,
  recordOwnerInboxItems,
  saveDailyLog,
  savePushSubscriptionToCloud,
  saveUserSettings,
  subscribeActiveOwnerContent,
  subscribeActiveOwnerVideos,
  subscribeCustomAdhkar,
  subscribeDailyLog,
  subscribeMySupervisorAccess,
  subscribeUserSettings,
} from './services/firestoreSync';
import { TopBar, AppTab } from './components/TopBar';
import { MobileTabBar } from './components/MobileTabBar';
import { HomeView } from './components/HomeView';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { OwnerInboxModal } from './components/OwnerCommunityFeed';
import { DEVELOPER_PROFILE } from './components/DeveloperCreditSection';
import { WeeklyDayStats } from './components/WeeklyWorshipChart';
import { RadioMiniPlayer } from './components/RadioMiniPlayer';
import type { TreasureSection } from './components/TreasuresView';
import type { SettingsTab, ShowcaseFocus } from './components/SettingsView';
import { AdhkarReminderModal, ReminderPeriod } from './components/AdhkarReminderModal';
import { SalawatReminderBanner } from './components/SalawatReminderBanner';
import { WirdReminderBanner } from './components/WirdReminderBanner';
import { FullResetBottomSheet } from './components/FullResetBottomSheet';
import { FirstOpenSetupModal } from './components/FirstOpenSetupModal';
import { OpeningSanctuarySplash } from './components/OpeningSanctuarySplash';
import { AnimatedBackdrop } from './components/AnimatedBackdrop';
import { FloatingAiWidget } from './components/FloatingAiWidget';
import { FloatingCommunityChat } from './components/FloatingCommunityChat';
import {
  DEFAULT_OWNER_HOME_BOARD,
  type OwnerHomeBoard,
  subscribeOwnerHomeBoard,
} from './services/communityChat';
import {
  applyAppThemeToRoot,
  resolveActiveThemePalette,
} from './utils/themesAndWallpapers';
import type { LiveAppFeatureStatus } from './components/ClearFeaturesMatrix';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  DEFAULT_QADA_STATE,
  QadaTrackerState,
  getTotalRemainingQada,
  loadQadaTrackerState,
  saveQadaTrackerState,
} from './utils/qadaTracker';
import {
  DEFAULT_WIRD_SETTINGS,
  WirdReminderSettings,
  loadMushafTags,
  loadQuranFontType,
  loadWirdSettings,
  saveMushafTags,
  saveQuranFontType,
  saveWirdSettings,
} from './data/wirdAndDuaData';
import {
  AppEffectsSettings,
  DEFAULT_APP_EFFECTS,
  loadAppEffectsSettings,
  playSoftTapChime,
  saveAppEffectsSettings,
  triggerGentleHaptic,
} from './utils/tactileFeedback';

const PrayerView = lazy(() =>
  import('./components/PrayerView').then((m) => ({ default: m.PrayerView }))
);
const QuranView = lazy(() =>
  import('./components/QuranView').then((m) => ({ default: m.QuranView }))
);
const RadioView = lazy(() =>
  import('./components/RadioView').then((m) => ({ default: m.RadioView }))
);
const AdhkarView = lazy(() =>
  import('./components/AdhkarView').then((m) => ({ default: m.AdhkarView }))
);
const TasbihView = lazy(() =>
  import('./components/TasbihView').then((m) => ({ default: m.TasbihView }))
);
const QiblaView = lazy(() =>
  import('./components/QiblaView').then((m) => ({ default: m.QiblaView }))
);
const TreasuresView = lazy(() =>
  import('./components/TreasuresView').then((m) => ({ default: m.TreasuresView }))
);
const QuizView = lazy(() =>
  import('./components/QuizView').then((m) => ({ default: m.QuizView }))
);
const IslamicAiView = lazy(() =>
  import('./components/IslamicAiView').then((m) => ({ default: m.IslamicAiView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
import {
  ResetScopeId,
  clearLocalSectionData,
} from './utils/appReset';
import {
  AsrSchool,
  CITIES,
  CalculationMethodId,
  CityLocation,
  PrayerKey,
  PrayerOffsets,
  applyPrayerOffsets,
  computePrayerTimes,
  getCityDateParts,
  getFormattedDates,
  getNextPrayerInfo,
  getPrayerTargetSeconds,
  getRecentDaysWindow,
  loadPrayerOffsets,
  savePrayerOffsets,
  toPrayerItems,
} from './utils/prayerTimes';
import { detectDefaultCityFromTimezone, reverseGeocodeArabic } from './utils/locationAuto';
import { ADHKAR_ITEMS, DhikrCategoryId, DhikrItem } from './data/adhkarData';
import {
  SALAWAT_PHRASES,
  SALAWAT_VOICES,
  SalawatPhrase,
  SalawatVoiceId,
  cacheAllSalawatVoicesOffline,
  getSavedSalawatVoiceId,
  isSalawatPhraseText,
  playSalawatVoice,
  saveSalawatVoiceId,
  stopSalawatVoice,
  subscribeSalawatPlayback,
} from './data/salawatData';
import {
  CURATED_RECITERS,
  DEFAULT_RECITER_ID,
  ReciterInfo,
  SURAHS_META,
  fetchAllQuranReciters,
  getFirstAvailableSurahForReciter,
  getSurahAudioUrl,
  isSurahAvailableForReciter,
  listCachedAudioUrls,
  preloadFullQuranOffline,
  toArabicIndicDigits,
} from './data/quranData';
import {
  CURATED_RADIO_STATIONS,
  RadioMode,
  RadioStation,
  fetchAllRadioStations,
  findCachedReciterWithSurahs,
  getReciterPlayableSurahs,
  pickNextRadioSurah,
} from './data/radioData';
import {
  ADHAN_VOICES,
  AdhanVoiceId,
  cacheAdhanVoiceOffline,
  cacheAllAdhanVoicesOffline,
  getSavedAdhanVoiceId,
  playAdhanVoice,
  primeAdhanAudio,
  saveAdhanVoiceId,
  stopAdhanVoice,
  subscribeAdhanPlayback,
  warmTopAdhanVoicesOffline,
} from './utils/adhanAudio';
import {
  ONGOING_NEXT_PRAYER_TAG,
  OfflineScheduledReminder,
  PushServerStatus,
  ServerReminderPrefs,
  acquireFcmToken,
  clearDhikrNotifications,
  clearOngoingPrayerNotification,
  fetchPushServerStatus,
  getBrowserNotificationPermission,
  getOrCreateDeviceId,
  requestBrowserNotificationPermission,
  scheduleOfflineNotificationTriggers,
  sendServerTestNotification,
  showLocalPrayerNotification,
  showOngoingPrayerNotification,
  subscribeForegroundPush,
  subscribeStandardWebPush,
  syncSubscriptionWithServer,
  triggerDueRemindersCheckInSw,
  unsubscribeFromServer,
} from './utils/prayerNotifications';
import {
  speakArabicAnnouncement,
  unlockArabicSpeech,
  warmCorePrePrayerAnnouncements,
} from './utils/arabicAnnouncement';
import {
  CompanionActionTarget,
  DEFAULT_COMPANION_SETTINGS,
  PersonalCompanionSettings,
  formatPersonalAddress,
  getActiveNotificationDhikrList,
  getTomorrowFastingCue,
  loadCompanionSettings,
  saveCompanionSettings,
} from './utils/personalCompanion';
import {
  getCachedServerBuildVersion,
  saveCachedServerBuildVersion,
} from './utils/publicAppUrl';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(() => {
    try {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      const allowedTabs: AppTab[] = [
        'home',
        'prayers',
        'quran',
        'radio',
        'adhkar',
        'tasbih',
        'quiz',
        'ai_scholar',
        'qibla',
        'treasures',
        'settings',
      ];
      if (tabParam && allowedTabs.includes(tabParam as AppTab)) {
        return tabParam as AppTab;
      }
    } catch {
      // ignore
    }
    return 'home';
  });
  const [searchOpen, setSearchOpen] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('action') === 'search';
    } catch {
      return false;
    }
  });
  const [inboxOpen, setInboxOpen] = useState<boolean>(false);
  const [homeBoard, setHomeBoard] = useState<OwnerHomeBoard>(DEFAULT_OWNER_HOME_BOARD);
  const [communityChatOpenReq, setCommunityChatOpenReq] = useState<{ spaceId?: string; nonce: number } | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState<boolean>(false);

  useEffect(() => {
    return subscribeOwnerHomeBoard((nextBoard) => setHomeBoard(nextBoard));
  }, []);
  const [adhkarCategory, setAdhkarCategory] = useState<DhikrCategoryId>(() => {
    try {
      const cat = new URLSearchParams(window.location.search).get('category');
      if (
        cat === 'morning' ||
        cat === 'evening' ||
        cat === 'salawat' ||
        cat === 'after_prayer' ||
        cat === 'sleep' ||
        cat === 'hisn_selected' ||
        cat === 'duas'
      ) {
        return cat;
      }
    } catch {
      // ignore
    }
    return 'morning';
  });
  const [treasureSection, setTreasureSection] = useState<TreasureSection>(() => {
    try {
      const sec = new URLSearchParams(window.location.search).get('section');
      if (
        sec === 'prophets' ||
        sec === 'names' ||
        sec === 'khatma' ||
        sec === 'zakat' ||
        sec === 'hijri'
      ) {
        return sec;
      }
    } catch {
      // ignore
    }
    return 'names';
  });
  const [settingsInitialSubTab, setSettingsInitialSubTab] = useState<SettingsTab>(() => {
    try {
      const sub = new URLSearchParams(window.location.search).get('subTab');
      if (
        sub === 'experience' ||
        sub === 'reminders' ||
        sub === 'showcase' ||
        sub === 'backup' ||
        sub === 'owner' ||
        sub === 'supervisor'
      ) {
        return sub;
      }
    } catch {
      // ignore
    }
    return 'experience';
  });
  const [settingsShowcaseFocus, setSettingsShowcaseFocus] = useState<ShowcaseFocus>('quotes');
  const [fullResetSheetOpen, setFullResetSheetOpen] = useState(false);
  const [quranResetVersion, setQuranResetVersion] = useState(0);
  const [tasbihResetVersion, setTasbihResetVersion] = useState(0);
  const [liveFontNonce, setLiveFontNonce] = useState(0);
  const [now, setNow] = useState<Date>(() => new Date());
  const isOnline = useOnlineStatus();

  // Firebase Auth state, supervisor portal access & cloud restore notice
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [supervisorRecord, setSupervisorRecord] = useState<AppSupervisorRecord | null>(null);
  const supervisorRecordRef = useRef<AppSupervisorRecord | null>(null);
  useEffect(() => {
    supervisorRecordRef.current = supervisorRecord;
  }, [supervisorRecord]);
  const [cloudRestoreNotice, setCloudRestoreNotice] = useState<string | null>(null);
  const restoreBannerUidRef = useRef<string | null>(null);

  // Opening sanctuary splash & automatic app update propagation
  const [splashVisible, setSplashVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      const qs = new URLSearchParams(window.location.search);
      if (qs.has('v') || qs.has('_u') || qs.has('tab') || qs.has('autoPlay')) {
        return false;
      }
      if (sessionStorage.getItem('alhamdulillah_splash_seen') === '1') {
        return false;
      }
      sessionStorage.setItem('alhamdulillah_splash_seen', '1');
    } catch {
      // ignore storage errors
    }
    return true;
  });
  const [appUpdateNotice, setAppUpdateNotice] = useState<string | null>(null);
  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);
  const hadControllerRef = useRef<boolean>(
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? Boolean(navigator.serviceWorker.controller)
      : false
  );
  const initialServerVersionRef = useRef<string | null>(null);
  const reloadingAppRef = useRef<boolean>(false);

  useEffect(() => {
    if (!splashVisible) return;
    const timer = window.setTimeout(() => {
      setSplashVisible(false);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [splashVisible]);

  useEffect(() => {
    try {
      if (localStorage.getItem('alhamdulillah_just_updated_toast') === '1') {
        localStorage.removeItem('alhamdulillah_just_updated_toast');
        setAppUpdateNotice('تم تحديث تطبيق «الحمدلله» إلى أحدث إصدار تلقائياً');
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!appUpdateNotice) return;
    const timer = window.setTimeout(() => {
      setAppUpdateNotice(null);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [appUpdateNotice]);

  // Clean ?v= / ?action= params from address bar after fresh version load & bind Ctrl+K search
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      let modified = false;
      if (url.searchParams.has('v')) {
        url.searchParams.delete('v');
        modified = true;
      }
      if (url.searchParams.has('subTab')) {
        url.searchParams.delete('subTab');
        modified = true;
      }
      if (url.searchParams.get('action') === 'search') {
        url.searchParams.delete('action');
        modified = true;
      }
      if (modified) {
        const cleanUrl = `${url.pathname}${url.search}${url.hash}`;
        window.history.replaceState({}, '', cleanUrl);
      }
    } catch {
      // ignore URL parsing errors
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Register PWA service worker with instant auto-update across all installed apps & tabs
  useEffect(() => {
    const getRunningEntryAsset = (): string => {
      if (typeof document === 'undefined') return '';
      const scripts = Array.from(document.querySelectorAll('script[type="module"][src]'));
      for (const script of scripts) {
        const src = script.getAttribute('src') || '';
        if (src.includes('/assets/index-')) {
          return src;
        }
      }
      return '';
    };

    const purgeRuntimeAppCaches = async () => {
      if (typeof caches === 'undefined') return;
      try {
        await Promise.all([
          caches.delete('pages-runtime-cache').catch(() => false),
          caches.delete('pages-runtime-cache-v2').catch(() => false),
          caches.delete('app-images-cache-v2').catch(() => false),
          caches.delete('app-images-cache-v3').catch(() => false),
        ]);
      } catch {
        // ignore cache delete errors
      }
    };

    const triggerSafeAppReload = (reasonMessage: string, targetVersion?: string) => {
      if (reloadingAppRef.current) return;
      try {
        if (
          targetVersion &&
          sessionStorage.getItem('alhamdulillah_reloaded_for_version') === targetVersion
        ) {
          return;
        }
        const lastReloadRaw = sessionStorage.getItem('alhamdulillah_sw_reload_ts');
        if (lastReloadRaw && Date.now() - Number(lastReloadRaw) < 60_000) {
          return;
        }
        sessionStorage.setItem('alhamdulillah_sw_reload_ts', String(Date.now()));
        if (targetVersion) {
          sessionStorage.setItem('alhamdulillah_reloaded_for_version', targetVersion);
        }
        localStorage.setItem('alhamdulillah_just_updated_toast', '1');
      } catch {
        // ignore storage errors
      }
      reloadingAppRef.current = true;
      setAppUpdateNotice(reasonMessage);
      window.setTimeout(() => {
        try {
          const nextUrl = new URL(window.location.href);
          if (targetVersion) {
            nextUrl.searchParams.set('v', targetVersion.slice(0, 8));
          }
          window.location.replace(nextUrl.toString());
          return;
        } catch {
          // fallback to reload
        }
        window.location.reload();
      }, 180);
    };

    const processVersionPayload = async (
      data: { version?: string; entryAsset?: string; forceReload?: boolean; title?: string; message?: string },
      forceImmediate = false
    ) => {
      const latestVersion = typeof data?.version === 'string' ? data.version.trim() : '';
      const serverEntryAsset = typeof data?.entryAsset === 'string' ? data.entryAsset.trim() : '';
      if (!latestVersion || (latestVersion === 'dev' && !forceImmediate)) return;

      if (latestVersion !== 'dev') {
        saveCachedServerBuildVersion(latestVersion);
      }

      const runningEntryAsset = getRunningEntryAsset();
      const bundleMismatch = Boolean(
        runningEntryAsset.startsWith('/assets/') &&
          serverEntryAsset.startsWith('/assets/') &&
          runningEntryAsset !== serverEntryAsset
      );
      const versionChangedWhileOpen =
        initialServerVersionRef.current !== null && initialServerVersionRef.current !== latestVersion;

      if (initialServerVersionRef.current === null) {
        initialServerVersionRef.current = latestVersion;
      }

      if (bundleMismatch || versionChangedWhileOpen || forceImmediate) {
        try {
          if (sessionStorage.getItem('alhamdulillah_reloaded_for_version') === latestVersion) {
            return;
          }
        } catch {
          // ignore
        }
        setAppUpdateNotice(data.title || 'يتوفر تحديث جديد للتطبيق — جاري التحديث الآن...');
        swRegRef.current?.update().catch(() => {});
        if (swRegRef.current?.waiting) {
          swRegRef.current.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        await purgeRuntimeAppCaches();
        window.setTimeout(() => {
          triggerSafeAppReload(
            data.message || 'يتوفر تحديث جديد للتطبيق — جاري الفتح بأحدث المزايا...',
            latestVersion
          );
        }, forceImmediate ? 150 : 400);
      }
    };

    const checkServerBuildVersion = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? window.setTimeout(() => controller.abort(), 4000) : null;
      try {
        const res = await fetch(`/api/app-version?t=${Date.now()}`, {
          cache: 'no-store',
          ...(controller ? { signal: controller.signal } : {}),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; version?: string; entryAsset?: string };
        await processVersionPayload(data, false);
      } catch {
        // ignore offline or transient errors
      } finally {
        if (timer !== null) window.clearTimeout(timer);
      }
    };

    const handleControllerChange = () => {
      if (hadControllerRef.current) {
        triggerSafeAppReload('تم تثبيت تحديث جديد للتطبيق — جاري الفتح الآن...');
      }
      hadControllerRef.current = true;
    };

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'APP_SW_ACTIVATED' && hadControllerRef.current) {
        triggerSafeAppReload('تم تحديث التطبيق إلى النسخة الأحدث — جاري الفتح الآن...');
      } else if (event.data?.type === 'APP_NEW_BUILD_AVAILABLE') {
        void checkServerBuildVersion();
      }
    };

    const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
    if (swSupported) {
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    registerSW({
      immediate: true,
      onRegisteredSW(_swUrl, reg) {
        swRegRef.current = reg ?? null;
        if (!reg) return;
        reg.update().catch(() => {});
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              installing.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      },
      onNeedRefresh() {
        if (swRegRef.current?.waiting) {
          swRegRef.current.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        triggerSafeAppReload('يتوفر تحديث جديد للتطبيق — جاري التحديث الآن...');
      },
    });

    // Real-time SSE Live Stream with safe backoff & automatic wake/online reset so the app stays always receptive
    let liveEventSource: EventSource | null = null;
    let sseReconnectTimer: number | null = null;
    let sseRetries = 0;
    const MAX_SSE_RETRIES = 6;
    let lastUpdateCheckAtMs = 0;
    const connectLiveSse = () => {
      if (typeof EventSource === 'undefined') return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (sseRetries >= MAX_SSE_RETRIES) return;
      try {
        liveEventSource?.close();
      } catch {
        // ignore
      }
      const es = new EventSource('/api/live/events');
      liveEventSource = es;

      es.addEventListener('open', () => {
        sseRetries = 0;
      });

      es.addEventListener('hello', (ev) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent).data) as {
            version?: string;
            entryAsset?: string;
          };
          void processVersionPayload(parsed, false);
        } catch {
          // ignore
        }
      });

      es.addEventListener('app-update-pushed', (ev) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent).data) as {
            version?: string;
            entryAsset?: string;
            title?: string;
            message?: string;
            forceReload?: boolean;
          };
          void processVersionPayload(parsed, Boolean(parsed.forceReload));
        } catch {
          void checkServerBuildVersion();
        }
      });

      es.addEventListener('owner-content-updated', (ev) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent).data) as {
            title?: string;
            body?: string;
            targetTab?: string;
            sentAtMs?: number;
          };
          if (parsed.title && parsed.body && getBrowserNotificationPermission() === 'granted') {
            void showLocalPrayerNotification(
              parsed.title,
              parsed.body,
              `owner-broadcast-${parsed.sentAtMs || Math.floor(Date.now() / 10000)}`,
              {
                url: `/?tab=${parsed.targetTab || 'home'}`,
                targetTab: parsed.targetTab || 'home',
                requireInteraction: true,
              }
            );
          }
        } catch {
          // ignore
        }
      });

      es.addEventListener('team-message', (ev) => {
        try {
          const parsed = JSON.parse((ev as MessageEvent).data) as {
            channelId?: string;
            channelTitle?: string;
            isTeamWide?: boolean;
            senderUid?: string;
            senderName?: string;
            senderEmail?: string;
            text?: string;
            priority?: 'normal' | 'urgent';
            targetUids?: string[];
            sentAtMs?: number;
          };
          const me = userRef.current;
          if (!me || !me.emailVerified) return;
          if (parsed.senderUid && parsed.senderUid === me.uid) return;
          const isMeOwner = me.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL;
          const mySup = supervisorRecordRef.current;
          const isMeActiveSup = Boolean(!isMeOwner && mySup?.isActive);
          const targets = Array.isArray(parsed.targetUids) ? parsed.targetUids : [];
          const isTargeted =
            targets.includes(me.uid) ||
            (isMeOwner && (targets.includes(OWNER_ANALYTICS_EMAIL) || Boolean(parsed.isTeamWide))) ||
            (Boolean(parsed.isTeamWide) && isMeActiveSup);
          if (!isTargeted) return;

          const subTab = isMeOwner ? 'owner' : 'supervisor';
          const title = `${parsed.channelTitle || 'رسالة فريق الإدارة'} · ${parsed.senderName || 'الإدارة'}`;
          const body = parsed.text || 'لديك رسالة جديدة في مراسلات الفريق.';
          if (getBrowserNotificationPermission() === 'granted') {
            void showLocalPrayerNotification(
              title,
              body,
              `team-msg-${parsed.channelId || 'team'}-${parsed.sentAtMs || Date.now()}`,
              {
                url: `/?tab=settings&subTab=${subTab}`,
                targetTab: 'settings',
                subTab,
                requireInteraction: parsed.priority === 'urgent',
              }
            );
          }
        } catch {
          // ignore
        }
      });

      es.onerror = () => {
        try {
          es.close();
        } catch {
          // ignore
        }
        sseRetries += 1;
        if (sseRetries >= MAX_SSE_RETRIES) return;
        const backoffMs = Math.min(120_000, 5_000 * Math.pow(2, sseRetries - 1));
        if (sseReconnectTimer === null) {
          sseReconnectTimer = window.setTimeout(() => {
            sseReconnectTimer = null;
            connectLiveSse();
          }, backoffMs);
        }
      };
    };

    const ensureSseConnected = (forceResetRetries = false) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (forceResetRetries) {
        sseRetries = 0;
        if (sseReconnectTimer !== null) {
          window.clearTimeout(sseReconnectTimer);
          sseReconnectTimer = null;
        }
      }
      if (sseRetries < MAX_SSE_RETRIES && (!liveEventSource || liveEventSource.readyState === 2)) {
        connectLiveSse();
      }
    };

    const runUpdateChecks = (forceWakeReset = false) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const nowMs = Date.now();
      const throttleMs = forceWakeReset ? 15_000 : 20_000;
      if (nowMs - lastUpdateCheckAtMs < throttleMs) {
        if (forceWakeReset) ensureSseConnected(true);
        return;
      }
      lastUpdateCheckAtMs = nowMs;
      swRegRef.current?.update().catch(() => {});
      void triggerDueRemindersCheckInSw();
      void checkServerBuildVersion();
      ensureSseConnected(forceWakeReset);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runUpdateChecks(true);
      }
    };

    const handleOnline = () => {
      runUpdateChecks(true);
    };

    const handlePageShow = () => {
      runUpdateChecks(true);
    };

    connectLiveSse();
    lastUpdateCheckAtMs = Date.now();
    void checkServerBuildVersion();
    const updatePollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        runUpdateChecks(false);
      }
    }, 90_000);
    window.addEventListener('focus', handlePageShow);
    window.addEventListener('online', handleOnline);
    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleVisibility);

    const quranWarmTimer = window.setTimeout(() => {
      preloadFullQuranOffline().catch(() => {});
    }, 2000);

    return () => {
      window.clearInterval(updatePollTimer);
      window.clearTimeout(quranWarmTimer);
      if (sseReconnectTimer !== null) {
        window.clearTimeout(sseReconnectTimer);
      }
      try {
        liveEventSource?.close();
      } catch {
        // ignore
      }
      window.removeEventListener('focus', handlePageShow);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (swSupported) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, []);

  // Theme state synced with html.dark (defaulting to Royal Emerald Sanctuary)
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const savedV3 = localStorage.getItem('alhamdulillah_theme_v3');
      if (savedV3 === 'dark') return true;
      if (savedV3 === 'light') return false;
    } catch {
      // ignore
    }
    return true;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', isDark ? '#05332A' : '#0B5D47');
    }
    try {
      localStorage.setItem('alhamdulillah_theme_v3', isDark ? 'dark' : 'light');
      localStorage.setItem('alhamdulillah_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Tactile press, acoustic chime, haptic & section transition settings
  const [effectsSettings, setEffectsSettings] = useState<AppEffectsSettings>(loadAppEffectsSettings);

  const handleUpdateEffectsSettings = useCallback((patch: Partial<AppEffectsSettings>) => {
    setEffectsSettings((prev) => {
      const next = { ...prev, ...patch };
      saveAppEffectsSettings(next);
      const changedAppearance =
        'backdropPreset' in patch ||
        'warmEyeComfort' in patch ||
        'glassCardsEnabled' in patch ||
        'textComfortScale' in patch;
      if (changedAppearance) {
        try {
          localStorage.setItem('alhamdulillah_prefs_v4', '1');
        } catch {
          // ignore
        }
      }
      syncSettingsPatch({
        appPrefs: {
          ...settingsRef.current.appPrefs,
          backdropPreset: next.backdropPreset,
          warmEyeComfort: Boolean(next.warmEyeComfort),
          glassCardsEnabled: Boolean(next.glassCardsEnabled),
          textComfortScale: next.textComfortScale,
          ...(changedAppearance ? { prefsVersion: 4 } : {}),
        },
      });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('fx-tap-anim', effectsSettings.tapAnimationEnabled);
    root.classList.toggle('fx-eye-comfort', Boolean(effectsSettings.warmEyeComfort));
    root.classList.toggle('fx-glass-cards', Boolean(effectsSettings.glassCardsEnabled));
    root.classList.toggle('fx-text-comfortable', effectsSettings.textComfortScale === 'comfortable');
    root.classList.toggle('fx-text-large', effectsSettings.textComfortScale === 'large');
    const palette = resolveActiveThemePalette(
      effectsSettings.appThemeId,
      effectsSettings.customThemePalette
    );
    applyAppThemeToRoot(palette, isDark);
  }, [
    effectsSettings.tapAnimationEnabled,
    effectsSettings.warmEyeComfort,
    effectsSettings.glassCardsEnabled,
    effectsSettings.textComfortScale,
    effectsSettings.appThemeId,
    effectsSettings.customThemePalette,
    isDark,
  ]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      unlockArabicSpeech();
      primeAdhanAudio().catch(() => {});

      if (!effectsSettings.tapSoundEnabled && !effectsSettings.hapticEnabled) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest?.(
        'button:not(:disabled), a[href], [role="tab"], [role="switch"], [role="button"], label, summary, .cursor-pointer'
      ) as HTMLElement | null;

      if (interactive) {
        if (effectsSettings.tapSoundEnabled && !interactive.hasAttribute('data-no-tap-sound')) {
          playSoftTapChime('tap');
        }
        if (effectsSettings.hapticEnabled) {
          triggerGentleHaptic(10);
        }
      }
    };

    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [
    effectsSettings.tapSoundEnabled,
    effectsSettings.hapticEnabled,
  ]);

  // Lightweight 20-second clock for watchers & companion cadence (1s countdown is isolated in LivePrayerCountdown)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(timer);
  }, []);

  // Track if user already had a saved city on first visit
  const hadSavedCityRef = useRef<boolean>((() => {
    try {
      return Boolean(localStorage.getItem('alhamdulillah_city'));
    } catch {
      return false;
    }
  })());
  const [locationConfirmed, setLocationConfirmed] = useState<boolean>(() => hadSavedCityRef.current);
  const [firstOpenSetupOpen, setFirstOpenSetupOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem('alhamdulillah_onboarding_done_v1') !== '1';
    } catch {
      return false;
    }
  });

  // City & prayer calculation settings (automatically inferred from timezone on first launch)
  const [city, setCity] = useState<CityLocation>(() =>
    readStorage<CityLocation>('alhamdulillah_city', detectDefaultCityFromTimezone())
  );
  const [methodId, setMethodId] = useState<CalculationMethodId>(() =>
    readStorage<CalculationMethodId>('alhamdulillah_method', city.defaultMethod)
  );
  const [asrSchool, setAsrSchool] = useState<AsrSchool>(() =>
    readStorage<AsrSchool>('alhamdulillah_asr', 'Standard')
  );
  const [prayerOffsets, setPrayerOffsets] = useState<PrayerOffsets>(() => loadPrayerOffsets());

  // Total Tasbih lifetime count
  const [totalTasbihCount, setTotalTasbihCount] = useState<number>(() =>
    readStorage<number>('alhamdulillah_tasbih_total', 0)
  );

  // Quran Khatma Planner state
  const [khatmaDays, setKhatmaDays] = useState<number>(() =>
    readStorage<number>('alhamdulillah_khatma_days', 30)
  );
  const [khatmaPagesRead, setKhatmaPagesRead] = useState<number>(() =>
    readStorage<number>('alhamdulillah_khatma_pages', 0)
  );

  // Quran Surah & Bookmark
  const [bookmark, setBookmark] = useState<{ surahNumber: number; ayahNumber: number } | null>(() =>
    readStorage<{ surahNumber: number; ayahNumber: number } | null>('alhamdulillah_quran_bookmark', null)
  );
  const [selectedSurah, setSelectedSurah] = useState<number>(() => {
    try {
      const surahParam = Number(new URLSearchParams(window.location.search).get('surah'));
      if (Number.isInteger(surahParam) && surahParam >= 1 && surahParam <= 114) {
        return surahParam;
      }
    } catch {
      // ignore
    }
    return bookmark?.surahNumber ?? 1;
  });

  // Adhkar Reminder toggle
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(() =>
    readStorage<boolean>('alhamdulillah_reminders_enabled', true)
  );
  const [activeReminder, setActiveReminder] = useState<ReminderPeriod | null>(null);

  // Prayer Push Notifications & Adhan Voice state
  const deviceIdRef = useRef<string>(getOrCreateDeviceId());
  const [prayerNotificationsEnabled, setPrayerNotificationsEnabled] = useState<boolean>(() =>
    readStorage<boolean>('alhamdulillah_prayer_notif_enabled', false)
  );
  const [adhanChimeEnabled, setAdhanChimeEnabled] = useState<boolean>(() =>
    readStorage<boolean>('alhamdulillah_adhan_chime_enabled', true)
  );
  const [adhanVoiceId, setAdhanVoiceId] = useState<AdhanVoiceId>(() => getSavedAdhanVoiceId());
  const [adhanPlaying, setAdhanPlaying] = useState<boolean>(false);
  const [playingAdhanVoiceId, setPlayingAdhanVoiceId] = useState<AdhanVoiceId | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getBrowserNotificationPermission());
  const [fcmToken, setFcmToken] = useState<string | null>(() =>
    readStorage<string | null>('alhamdulillah_fcm_token', null)
  );
  const [webPushSubscription, setWebPushSubscription] = useState<PushSubscriptionJSON | null>(null);
  const [pushServerStatus, setPushServerStatus] = useState<PushServerStatus | null>(null);
  const [activePrayerBanner, setActivePrayerBanner] = useState<{
    title: string;
    body: string;
  } | null>(null);

  // Personal Companion & caring notification settings
  const [companionSettings, setCompanionSettings] = useState<PersonalCompanionSettings>(() =>
    loadCompanionSettings()
  );
  const [activeCompanionBanner, setActiveCompanionBanner] = useState<{
    title: string;
    body: string;
    actionLabel?: string;
    actionTarget?: CompanionActionTarget;
  } | null>(null);

  const handleUpdateCompanionSettings = useCallback(
    (patch: Partial<PersonalCompanionSettings>) => {
      setCompanionSettings((prev) => {
        const next = { ...prev, ...patch };
        saveCompanionSettings(next);
        syncSettingsPatch({ companionSettings: next });
        return next;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Periodic Salawat & Dhikr Reminder state
  const [salawatEnabled, setSalawatEnabled] = useState<boolean>(() =>
    readStorage<boolean>('alhamdulillah_salawat_enabled', true)
  );
  const [salawatIntervalMinutes, setSalawatIntervalMinutes] = useState<number>(() =>
    readStorage<number>('alhamdulillah_salawat_interval', 30)
  );
  const [salawatSoundEnabled, setSalawatSoundEnabled] = useState<boolean>(() =>
    readStorage<boolean>('alhamdulillah_salawat_sound', true)
  );
  const [salawatVoiceId, setSalawatVoiceId] = useState<SalawatVoiceId>(() =>
    getSavedSalawatVoiceId()
  );
  const [salawatAudioPlaying, setSalawatAudioPlaying] = useState<boolean>(false);
  const [playingSalawatVoiceId, setPlayingSalawatVoiceId] = useState<SalawatVoiceId | null>(null);
  const [activeSalawatReminder, setActiveSalawatReminder] = useState<SalawatPhrase | null>(null);
  const salawatIndexRef = useRef(0);

  // Daily Wird Reminder state
  const [wirdSettings, setWirdSettings] = useState<WirdReminderSettings>(() => loadWirdSettings());
  const [wirdBannerVisible, setWirdBannerVisible] = useState(false);

  // Custom user-added Adhkar
  const [customAdhkar, setCustomAdhkar] = useState<DhikrItem[]>(() =>
    readStorage<DhikrItem[]>('alhamdulillah_custom_adhkar', [])
  );

  // Background Quran Radio state (persists across tabs & screen lock)
  const radioAudioRef = useRef<HTMLAudioElement | null>(null);
  const radioAutoPlayRef = useRef(false);
  const [recitersCatalog, setRecitersCatalog] = useState<ReciterInfo[]>(CURATED_RECITERS);
  const [radioStations, setRadioStations] = useState<RadioStation[]>(CURATED_RADIO_STATIONS);
  const [cachedAudioSet, setCachedAudioSet] = useState<Set<string>>(() => new Set());
  const [radioMode, setRadioMode] = useState<RadioMode>(() =>
    readStorage<RadioMode>('alhamdulillah_radio_mode', 'continuous')
  );
  const [radioReciter, setRadioReciter] = useState<ReciterInfo>(() =>
    readStorage<ReciterInfo>(
      'alhamdulillah_radio_reciter',
      CURATED_RECITERS.find((r) => r.id === DEFAULT_RECITER_ID) ?? CURATED_RECITERS[0]
    )
  );
  const [radioSurahNumber, setRadioSurahNumber] = useState<number>(() =>
    readStorage<number>('alhamdulillah_radio_surah', 1)
  );
  const [radioStationId, setRadioStationId] = useState<string>(() =>
    readStorage<string>('alhamdulillah_radio_station_id', CURATED_RADIO_STATIONS[0].id)
  );
  const [radioShuffle, setRadioShuffle] = useState<boolean>(() =>
    readStorage<boolean>('alhamdulillah_radio_shuffle', false)
  );
  const [radioVolume, setRadioVolume] = useState<number>(() =>
    readStorage<number>('alhamdulillah_radio_volume', 0.85)
  );
  const [radioIsPlaying, setRadioIsPlaying] = useState(false);
  const [radioIsLoading, setRadioIsLoading] = useState(false);
  const [radioOpen, setRadioOpen] = useState(false);
  const [radioError, setRadioError] = useState<string | null>(null);

  // Latest settings snapshot ref to avoid stale closures when syncing patches to Firestore
  const settingsRef = useRef<CloudUserSettings>({
    city,
    methodId,
    asrSchool,
    totalTasbihCount,
    khatmaDays,
    khatmaPagesRead,
    bookmark,
    remindersEnabled,
    prayerNotificationsEnabled,
    adhanChimeEnabled,
    qadaState: loadQadaTrackerState(),
    wirdSettings,
    companionSettings,
    appPrefs: {
      isDark,
      quranFontType: loadQuranFontType(),
      backdropPreset: effectsSettings.backdropPreset,
      warmEyeComfort: Boolean(effectsSettings.warmEyeComfort),
      glassCardsEnabled: Boolean(effectsSettings.glassCardsEnabled),
      textComfortScale: effectsSettings.textComfortScale,
      salawatEnabled,
      salawatIntervalMinutes,
      salawatSoundEnabled,
      salawatVoiceId,
      adhanVoiceId,
    },
    mushafTags: loadMushafTags(),
  });

  const userRef = useRef<User | null>(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const adhanChimeRef = useRef<boolean>(adhanChimeEnabled);
  useEffect(() => {
    adhanChimeRef.current = adhanChimeEnabled;
  }, [adhanChimeEnabled]);

  const adhanVoiceIdRef = useRef<AdhanVoiceId>(adhanVoiceId);
  useEffect(() => {
    adhanVoiceIdRef.current = adhanVoiceId;
  }, [adhanVoiceId]);

  const salawatSoundRef = useRef<boolean>(salawatSoundEnabled);
  useEffect(() => {
    salawatSoundRef.current = salawatSoundEnabled;
  }, [salawatSoundEnabled]);

  const salawatVoiceIdRef = useRef<SalawatVoiceId>(salawatVoiceId);
  useEffect(() => {
    salawatVoiceIdRef.current = salawatVoiceId;
  }, [salawatVoiceId]);

  useEffect(() => {
    return subscribeAdhanPlayback((playing, voiceId) => {
      setAdhanPlaying(playing);
      setPlayingAdhanVoiceId(voiceId);
    });
  }, []);

  useEffect(() => {
    return subscribeSalawatPlayback((playing, voiceId) => {
      setSalawatAudioPlaying(playing);
      setPlayingSalawatVoiceId(voiceId);
    });
  }, []);

  const syncSettingsPatch = useCallback((patch: Partial<CloudUserSettings>) => {
    const nextSettings: CloudUserSettings = {
      ...settingsRef.current,
      ...patch,
    };
    settingsRef.current = nextSettings;
    const currentUser = userRef.current;
    if (currentUser) {
      saveUserSettings(currentUser.uid, nextSettings).catch(() => {
        // Error already logged by handleFirestoreError
      });
    }
  }, []);

  // Auth listener, linked supervisor access listener & gentle first-name auto-fill when signed in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      const firstName = nextUser?.displayName?.trim().split(/\s+/)[0];
      if (firstName) {
        setCompanionSettings((prev) => {
          if (prev.preferredName.trim()) return prev;
          const next = { ...prev, preferredName: firstName.slice(0, 40) };
          saveCompanionSettings(next);
          return next;
        });
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !user.email || user.email.toLowerCase() === OWNER_ANALYTICS_EMAIL) {
      setSupervisorRecord(null);
      return;
    }
    const unsub = subscribeMySupervisorAccess({
      uid: user.uid,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
      onData: setSupervisorRecord,
    });
    return () => unsub();
  }, [authReady, user]);

  // Ensure outside-app push stays active whenever browser permission is already granted (unless explicitly disabled)
  useEffect(() => {
    if (notificationPermission !== 'granted') return;
    try {
      const explicitFlag = localStorage.getItem('alhamdulillah_prayer_notif_enabled');
      if (explicitFlag === null && !prayerNotificationsEnabled) {
        setPrayerNotificationsEnabled(true);
        writeStorage('alhamdulillah_prayer_notif_enabled', true);
      }
    } catch {
      // ignore
    }
  }, [notificationPermission, prayerNotificationsEnabled]);

  // Prompt email sign-in on app opening if user is not signed in yet (once per session unless user dismisses)
  const startupSignInCheckedRef = useRef(false);
  useEffect(() => {
    if (!authReady || splashVisible) return;
    if (user) {
      startupSignInCheckedRef.current = true;
      return;
    }
    if (startupSignInCheckedRef.current) return;
    startupSignInCheckedRef.current = true;
    try {
      if (sessionStorage.getItem('alhamdulillah_signin_prompt_dismissed') === '1') {
        return;
      }
    } catch {
      // ignore storage errors
    }
    setFirstOpenSetupOpen(true);
  }, [authReady, user, splashVisible]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      // User closed popup or cancelled sign-in
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore sign-out error
    }
  };

  // Automatic GPS + Arabic reverse geocoding & regional method detection
  const handleAutoDetectLocation = useCallback(async (): Promise<boolean> => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      return false;
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
          const info = await reverseGeocodeArabic(lat, lng);

          const detectedCity: CityLocation = {
            id: 'gps-custom',
            nameAr: info.cityAr,
            countryAr: info.countryAr,
            lat,
            lng,
            timeZone: tz,
            defaultMethod: info.method,
          };

          setCity(detectedCity);
          setMethodId(info.method);
          setLocationConfirmed(true);
          writeStorage('alhamdulillah_city', detectedCity);
          writeStorage('alhamdulillah_method', info.method);
          syncSettingsPatch({ city: detectedCity, methodId: info.method });
          resolve(true);
        },
        () => {
          resolve(false);
        },
        { enableHighAccuracy: false, timeout: 10000 }
      );
    });
  }, [syncSettingsPatch]);

  // On very first visit (no saved city in localStorage), try silent geolocation once if permission is granted
  useEffect(() => {
    if (hadSavedCityRef.current) return;
    if (typeof navigator === 'undefined' || !navigator.permissions) return;

    navigator.permissions
      .query({ name: 'geolocation' as PermissionName })
      .then((status) => {
        if (status.state === 'granted') {
          handleAutoDetectLocation();
        }
      })
      .catch(() => {
        // ignore unsupported permissions API
      });
  }, [handleAutoDetectLocation]);

  const handleSelectCity = (nextCity: CityLocation) => {
    setCity(nextCity);
    writeStorage('alhamdulillah_city', nextCity);
    syncSettingsPatch({ city: nextCity });
  };

  const handleSelectMethod = (method: CalculationMethodId) => {
    setMethodId(method);
    writeStorage('alhamdulillah_method', method);
    syncSettingsPatch({ methodId: method });
  };

  const handleSelectAsrSchool = (school: AsrSchool) => {
    setAsrSchool(school);
    writeStorage('alhamdulillah_asr', school);
    syncSettingsPatch({ asrSchool: school });
  };

  const handleChangePrayerOffsets = useCallback((nextOffsets: PrayerOffsets) => {
    const clean = savePrayerOffsets(nextOffsets);
    setPrayerOffsets(clean);
  }, []);

  // Dates & Prayer Times (with user minute calibration applied identically everywhere)
  const dates = useMemo(() => getFormattedDates(now, city.timeZone), [now, city.timeZone]);
  const rawPrayerResult = useMemo(
    () => computePrayerTimes(now, city.lat, city.lng, city.timeZone, methodId, asrSchool),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dates.dateKey, city.lat, city.lng, city.timeZone, methodId, asrSchool]
  );
  const prayerResult = useMemo(
    () => applyPrayerOffsets(rawPrayerResult, prayerOffsets),
    [rawPrayerResult, prayerOffsets]
  );
  const prayerItems = useMemo(() => toPrayerItems(prayerResult), [prayerResult]);
  const nextPrayer = useMemo(
    () => getNextPrayerInfo(now, city.timeZone, prayerItems),
    [now, city.timeZone, prayerItems]
  );

  const cityHours = useMemo(() => {
    const parts = getCityDateParts(now, city.timeZone);
    return parts.hours + parts.minutes / 60;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.floor(now.getTime() / 60000), city.timeZone]);

  // Wake-up clock & permission sync on visibilitychange / focus / pageshow (avoids sleep throttle misses)
  useEffect(() => {
    const syncOnWake = () => {
      if (document.visibilityState === 'hidden') return;
      setNow(new Date());
      setNotificationPermission(getBrowserNotificationPermission());
    };
    window.addEventListener('focus', syncOnWake);
    window.addEventListener('pageshow', syncOnWake);
    document.addEventListener('visibilitychange', syncOnWake);
    return () => {
      window.removeEventListener('focus', syncOnWake);
      window.removeEventListener('pageshow', syncOnWake);
      document.removeEventListener('visibilitychange', syncOnWake);
    };
  }, []);

  // Fetch push server capability & listen for SW notification clicks, Web Push, and FCM foreground messages
  useEffect(() => {
    fetchPushServerStatus(deviceIdRef.current).then((status) => {
      if (status) setPushServerStatus(status);
    });

    const triggerNotificationAudioAndBanner = (payload: {
      prayerKey: string;
      title: string;
      body: string;
      dhikrTitle?: string;
      dhikrPhrase?: string;
      dhikrVirtue?: string;
      autoPlayType?: string;
    }) => {
      const { prayerKey, title, body, dhikrTitle, dhikrPhrase, dhikrVirtue, autoPlayType } = payload;
      const isAdhanEvent =
        autoPlayType === 'adhan' ||
        prayerKey === 'fajr' ||
        prayerKey === 'dhuhr' ||
        prayerKey === 'asr' ||
        prayerKey === 'maghrib' ||
        prayerKey === 'isha' ||
        prayerKey === 'sunrise';
      const isPrePrayerEvent = autoPlayType === 'pre-prayer' || prayerKey.startsWith('pre-');
      const isDhikrOrSalawatEvent =
        autoPlayType === 'dhikr' ||
        autoPlayType === 'salawat' ||
        prayerKey === 'dhikr' ||
        prayerKey === 'salawat';

      if (isAdhanEvent) {
        setActivePrayerBanner({ title, body });
        if (adhanChimeRef.current && prayerKey !== 'sunrise') {
          playAdhanVoice(adhanVoiceIdRef.current);
        }
      } else if (isPrePrayerEvent) {
        setActiveCompanionBanner({
          title,
          body,
          actionLabel: 'عرض المواقيت',
          actionTarget: 'prayers',
        });
        if (adhanChimeRef.current) {
          speakArabicAnnouncement(`${title}، حيّ على الاستعداد للصلاة`, {
            prefixChime: true,
            voiceName: 'Charon',
          });
        }
      } else if (isDhikrOrSalawatEvent) {
        const cleanPhrase = (dhikrPhrase || body || '').trim();
        const isSalawat =
          autoPlayType === 'salawat' ||
          (prayerKey === 'salawat' && (!cleanPhrase || isSalawatPhraseText(cleanPhrase)));
        const resolvedPhrase =
          cleanPhrase ||
          (isSalawat
            ? 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ · اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ'
            : title);
        const resolvedTitle =
          dhikrTitle ||
          title ||
          (isSalawat ? 'الصلاة على النبي ﷺ' : 'ذكر الله');
        const resolvedVirtue =
          dhikrVirtue ||
          (isSalawat
            ? 'قال ﷺ: «مَن صلَّى عليَّ صلاةً صلَّى اللهُ عليه بها عشراً» (رواه مسلم)'
            : '');

        setActiveSalawatReminder({
          id: isSalawat ? 'push-salawat' : 'push-dhikr',
          title: resolvedTitle,
          phrase: resolvedPhrase,
          virtue: resolvedVirtue,
        });
        if (salawatSoundRef.current) {
          if (isSalawat) {
            playSalawatVoice(salawatVoiceIdRef.current, resolvedPhrase);
          } else {
            speakArabicAnnouncement(resolvedPhrase, {
              prefixChime: true,
              voiceName: 'Charon',
            });
          }
        }
      } else {
        setActiveCompanionBanner({
          title,
          body,
          actionLabel: prayerKey.startsWith('adhkar') ? 'افتح الأذكار' : 'عرض التفاصيل',
          actionTarget:
            prayerKey === 'adhkar-morning'
              ? 'adhkar-morning'
              : prayerKey === 'adhkar-evening'
              ? 'adhkar-evening'
              : prayerKey === 'sleep-witr'
              ? 'adhkar-sleep'
              : prayerKey === 'friday-kahf'
              ? 'quran-kahf'
              : prayerKey === 'wird'
              ? 'quran'
              : 'prayers',
        });
      }
    };

    // Handle deep-link ?autoPlay=... or ?v=... when opened by tapping a notification or updated link
    try {
      const urlObj = new URL(window.location.href);
      const autoPlayParam = urlObj.searchParams.get('autoPlay') || '';
      const prayerKeyParam = urlObj.searchParams.get('prayerKey') || '';
      const notifTitleParam = urlObj.searchParams.get('notifTitle') || '';
      const dhikrTitleParam = urlObj.searchParams.get('dhikrTitle') || '';
      const dhikrPhraseParam = urlObj.searchParams.get('dhikrPhrase') || '';
      const dhikrVirtueParam = urlObj.searchParams.get('dhikrVirtue') || '';
      const hasVersionParam = urlObj.searchParams.has('v');

      if (autoPlayParam || hasVersionParam) {
        urlObj.searchParams.delete('autoPlay');
        urlObj.searchParams.delete('prayerKey');
        urlObj.searchParams.delete('notifTitle');
        urlObj.searchParams.delete('dhikrTitle');
        urlObj.searchParams.delete('dhikrPhrase');
        urlObj.searchParams.delete('dhikrVirtue');
        urlObj.searchParams.delete('v');
        window.history.replaceState({}, '', urlObj.pathname + urlObj.search);
      }

      if (autoPlayParam) {
        setSplashVisible(false);
        unlockArabicSpeech();
        primeAdhanAudio().catch(() => {});
        triggerNotificationAudioAndBanner({
          prayerKey: prayerKeyParam || autoPlayParam,
          title: notifTitleParam || dhikrTitleParam || 'تطبيق الحمدلله',
          body: dhikrPhraseParam || notifTitleParam || 'ألا بذكر الله تطمئن القلوب',
          dhikrTitle: dhikrTitleParam,
          dhikrPhrase: dhikrPhraseParam,
          dhikrVirtue: dhikrVirtueParam,
          autoPlayType: autoPlayParam,
        });
      }
    } catch {
      // ignore URL parsing errors
    }

    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'PRAYER_PUSH_RECEIVED') {
        const data = (event.data?.data ?? {}) as Record<string, unknown>;
        const prayerKey = typeof data.prayerKey === 'string' ? data.prayerKey : 'prayer';
        if (prayerKey === 'ongoing-next-prayer' || data.silent === true || data.silent === 'true') {
          return;
        }
        const dateKey =
          typeof data.dateKey === 'string' ? data.dateKey : new Date().toISOString().slice(0, 10);
        try {
          localStorage.setItem(`alhamdulillah_notified_${dateKey}_${prayerKey}`, '1');
        } catch {
          // ignore
        }
        const title =
          typeof data.title === 'string' && data.title ? data.title : 'تطبيق الحمدلله';
        const body = typeof data.body === 'string' ? data.body : '';
        triggerNotificationAudioAndBanner({
          prayerKey,
          title,
          body,
          dhikrTitle: typeof data.dhikrTitle === 'string' ? data.dhikrTitle : undefined,
          dhikrPhrase: typeof data.dhikrPhrase === 'string' ? data.dhikrPhrase : undefined,
          dhikrVirtue: typeof data.dhikrVirtue === 'string' ? data.dhikrVirtue : undefined,
          autoPlayType: typeof data.autoPlayType === 'string' ? data.autoPlayType : undefined,
        });
        return;
      }

      if (event.data?.type === 'PRAYER_NOTIFICATION_CLICK') {
        const data = (event.data?.data ?? {}) as Record<string, unknown>;
        const targetTab = typeof data.targetTab === 'string' ? (data.targetTab as AppTab) : 'prayers';
        if (
          data.subTab === 'owner' ||
          data.subTab === 'supervisor' ||
          data.subTab === 'experience' ||
          data.subTab === 'reminders' ||
          data.subTab === 'showcase' ||
          data.subTab === 'backup'
        ) {
          setSettingsInitialSubTab(data.subTab);
        }
        if (typeof data.targetSurah === 'number' && data.targetSurah >= 1 && data.targetSurah <= 114) {
          setSelectedSurah(data.targetSurah);
        }
        if (
          data.targetAdhkarCategory === 'morning' ||
          data.targetAdhkarCategory === 'evening' ||
          data.targetAdhkarCategory === 'salawat' ||
          data.targetAdhkarCategory === 'after_prayer' ||
          data.targetAdhkarCategory === 'sleep' ||
          data.targetAdhkarCategory === 'hisn_selected' ||
          data.targetAdhkarCategory === 'duas'
        ) {
          setAdhkarCategory(data.targetAdhkarCategory);
        }
        if (
          data.targetTreasureSection === 'prophets' ||
          data.targetTreasureSection === 'names' ||
          data.targetTreasureSection === 'khatma' ||
          data.targetTreasureSection === 'zakat' ||
          data.targetTreasureSection === 'hijri'
        ) {
          setTreasureSection(data.targetTreasureSection);
        }
        setSplashVisible(false);
        setActiveTab(targetTab);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        const autoPlayType = typeof data.autoPlayType === 'string' ? data.autoPlayType : '';
        const prayerKey = typeof data.prayerKey === 'string' ? data.prayerKey : '';
        if (autoPlayType || prayerKey) {
          unlockArabicSpeech();
          primeAdhanAudio().catch(() => {});
          triggerNotificationAudioAndBanner({
            prayerKey: prayerKey || autoPlayType,
            title: typeof data.title === 'string' && data.title ? data.title : 'تطبيق الحمدلله',
            body: typeof data.body === 'string' ? data.body : '',
            dhikrTitle: typeof data.dhikrTitle === 'string' ? data.dhikrTitle : undefined,
            dhikrPhrase: typeof data.dhikrPhrase === 'string' ? data.dhikrPhrase : undefined,
            dhikrVirtue: typeof data.dhikrVirtue === 'string' ? data.dhikrVirtue : undefined,
            autoPlayType,
          });
        }
        return;
      }

      if (event.data?.type === 'PRAYER_NOTIFICATION_DONE') {
        stopSalawatVoice();
        setActiveSalawatReminder(null);
        setTodaySalawatCount((prev) => {
          const next = prev + 1;
          writeStorage(`alhamdulillah_salawat_daily_${dates.dateKey}`, next);
          return next;
        });
        setTodayTasbihCount((prev) => {
          const next = prev + 1;
          writeStorage(`alhamdulillah_tasbih_daily_${dates.dateKey}`, next);
          return next;
        });
        setTotalTasbihCount((prev) => {
          const next = prev + 1;
          writeStorage('alhamdulillah_tasbih_total', next);
          return next;
        });
        return;
      }

      if (event.data?.type === 'STOP_ADHAN_AUDIO') {
        stopAdhanVoice();
        setActivePrayerBanner(null);
      }
    };
    navigator.serviceWorker?.addEventListener('message', handleSwMessage);

    let unsubForeground: (() => void) | undefined;
    subscribeForegroundPush((payload) => {
      const data = payload.data ?? {};
      const prayerKey = data.prayerKey || 'prayer';
      if (prayerKey === 'ongoing-next-prayer' || data.silent === 'true') {
        return;
      }
      const dateKey = data.dateKey || new Date().toISOString().slice(0, 10);
      try {
        localStorage.setItem(`alhamdulillah_notified_${dateKey}_${prayerKey}`, '1');
      } catch {
        // ignore
      }
      const title = data.title || payload.notification?.title || 'تطبيق الحمدلله';
      const body = data.body || payload.notification?.body || '';
      triggerNotificationAudioAndBanner({
        prayerKey,
        title,
        body,
        dhikrTitle: data.dhikrTitle,
        dhikrPhrase: data.dhikrPhrase,
        dhikrVirtue: data.dhikrVirtue,
        autoPlayType: data.autoPlayType,
      });
    }).then((unsub) => {
      unsubForeground = unsub;
    });

    return () => {
      navigator.serviceWorker?.removeEventListener('message', handleSwMessage);
      unsubForeground?.();
    };
  }, []);

  const activeNotificationDhikrs = useMemo(
    () => getActiveNotificationDhikrList(companionSettings),
    [companionSettings]
  );

  // Pre-warm Adhan voices, Salawat recitations & 5 core pre-prayer voice phrases offline in background
  const warmedAllLibraryRef = useRef(false);
  useEffect(() => {
    if (!isOnline) return;
    const adhanWarmTimer = window.setTimeout(() => {
      cacheAdhanVoiceOffline(adhanVoiceId).catch(() => {});
    }, 1800);

    let cancelled = false;
    const batchAudioTimer = window.setTimeout(async () => {
      if (warmedAllLibraryRef.current || cancelled) return;
      warmedAllLibraryRef.current = true;
      await warmTopAdhanVoicesOffline(adhanVoiceId).catch(() => {});
      if (cancelled) return;
      await warmCorePrePrayerAnnouncements(companionSettings.prePrayerReminderMinutes).catch(() => {});
      if (cancelled) return;
      await cacheAllAdhanVoicesOffline().catch(() => {});
      if (cancelled) return;
      await cacheAllSalawatVoicesOffline().catch(() => {});
    }, 3200);

    return () => {
      cancelled = true;
      window.clearTimeout(adhanWarmTimer);
      window.clearTimeout(batchAudioTimer);
    };
  }, [isOnline, adhanVoiceId, companionSettings.prePrayerReminderMinutes]);

  const serverReminderPrefs = useMemo<ServerReminderPrefs>(
    () => ({
      preferredName: companionSettings.preferredName,
      prePrayerMinutes: companionSettings.prePrayerReminderMinutes,
      ongoingPrayerNotificationEnabled: companionSettings.ongoingPrayerNotificationEnabled,
      adhkarEnabled: remindersEnabled && companionSettings.adhkarPushEnabled,
      wirdEnabled: wirdSettings.enabled,
      wirdTime: wirdSettings.reminderTime,
      fridayKahfEnabled: companionSettings.fridayKahfReminderEnabled,
      sleepWitrEnabled: companionSettings.sleepAndWitrReminderEnabled,
      sleepWitrTime: companionSettings.witrReminderTime,
      whiteDaysFastingEnabled: companionSettings.whiteDaysAndFastingEnabled,
      salawatEnabled,
      salawatIntervalMinutes,
      customDhikrPhrases: activeNotificationDhikrs.map((d) => d.phrase),
      customDhikrItems: activeNotificationDhikrs.map(({ id, title, phrase, virtue }) => ({
        id,
        title,
        phrase,
        virtue,
      })),
      prayerOffsets,
    }),
    [
      companionSettings.preferredName,
      companionSettings.prePrayerReminderMinutes,
      companionSettings.ongoingPrayerNotificationEnabled,
      companionSettings.adhkarPushEnabled,
      companionSettings.fridayKahfReminderEnabled,
      companionSettings.sleepAndWitrReminderEnabled,
      companionSettings.witrReminderTime,
      companionSettings.whiteDaysAndFastingEnabled,
      remindersEnabled,
      wirdSettings.enabled,
      wirdSettings.reminderTime,
      salawatEnabled,
      salawatIntervalMinutes,
      activeNotificationDhikrs,
      prayerOffsets,
    ]
  );

  // Re-sync active Web Push + FCM subscription with backend & Firestore when location/settings/auth change
  useEffect(() => {
    if (!prayerNotificationsEnabled || notificationPermission !== 'granted') return;

    let cancelled = false;
    (async () => {
      let token = fcmToken;
      if (!token) {
        const res = await acquireFcmToken();
        if (res.token) {
          token = res.token;
          if (!cancelled) {
            setFcmToken(token);
            writeStorage('alhamdulillah_fcm_token', token);
          }
        }
      }

      let wpSub = webPushSubscription;
      if (!wpSub) {
        wpSub = await subscribeStandardWebPush();
        if (wpSub && !cancelled) {
          setWebPushSubscription(wpSub);
        }
      }

      if (cancelled) return;

      const serverRes = await syncSubscriptionWithServer({
        deviceId: deviceIdRef.current,
        token,
        webPushSubscription: wpSub,
        city,
        methodId,
        asrSchool,
        enabled: true,
        reminderPrefs: serverReminderPrefs,
      });

      if (!cancelled) {
        setPushServerStatus((prev) => ({
          serverReady: true,
          fcmConfigured: serverRes.fcmConfigured,
          webPushConfigured: serverRes.webPushConfigured,
          vapidConfigured:
            prev?.vapidConfigured ??
            (Boolean(import.meta.env.VITE_FIREBASE_VAPID_KEY) || serverRes.webPushConfigured),
          registeredOnServer: serverRes.ok,
          hasFcmToken: serverRes.hasFcmToken,
          hasWebPushSubscription: serverRes.hasWebPushSubscription,
        }));
      }

      if (user) {
        savePushSubscriptionToCloud(user.uid, {
          deviceId: deviceIdRef.current,
          token: token || 'local-only',
          city,
          methodId,
          asrSchool,
          enabled: true,
        }).catch(() => {});
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    prayerNotificationsEnabled,
    notificationPermission,
    fcmToken,
    webPushSubscription,
    city,
    methodId,
    asrSchool,
    user,
    serverReminderPrefs,
  ]);

  // Schedule upcoming 24h offline triggers in Service Worker (exact seconds, midnight-safe)
  useEffect(() => {
    if (!prayerNotificationsEnabled || notificationPermission !== 'granted') return;

    const currentParts = getCityDateParts(now, city.timeZone);
    const nowMin = currentParts.hours * 60 + currentParts.minutes;
    const nowSec = currentParts.hours * 3600 + currentParts.minutes * 60 + currentParts.seconds;
    const addr = formatPersonalAddress(companionSettings.preferredName);
    const addrPrefix = addr ? `${addr}، ` : '';
    const scheduled: OfflineScheduledReminder[] = [];

    const exactNowSecondMs = Math.floor(now.getTime() / 1000) * 1000;
    const addIfUpcomingSec = (
      dayOffset: number,
      targetSecondsFromMidnight: number,
      entry: Omit<OfflineScheduledReminder, 'timestampMs'>
    ) => {
      const diffSeconds = dayOffset * 86400 + (targetSecondsFromMidnight - nowSec);
      if (diffSeconds <= 2 || diffSeconds > 86400) return;
      scheduled.push({
        ...entry,
        timestampMs: exactNowSecondMs + diffSeconds * 1000,
      });
    };

    for (const dayOffset of [0, 1]) {
      const refDate = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
      const dayDates = getFormattedDates(refDate, city.timeZone);
      const rawDayResult = computePrayerTimes(refDate, city.lat, city.lng, city.timeZone, methodId, asrSchool);
      const dayResult = applyPrayerOffsets(rawDayResult, prayerOffsets);
      const dayPrayers = toPrayerItems(dayResult);

      for (let idx = 0; idx < dayPrayers.length; idx += 1) {
        const item = dayPrayers[idx];
        const prayerSec = getPrayerTargetSeconds(item.timeHours);
        addIfUpcomingSec(dayOffset, prayerSec, {
          id: item.key,
          title:
            item.key === 'sunrise'
              ? `أشرقت شمس اليوم${addr ? ` ${addr}` : ''}`
              : `حان الآن موعد صلاة ${item.nameAr}`,
          body:
            item.key === 'sunrise'
              ? `${item.formattedTime} · بارك الله في يومك في ${city.nameAr}`
              : `${addrPrefix}${item.formattedTime} · حسب توقيت ${city.nameAr}`,
          tag: `prayer-${dayDates.dateKey}-${item.key}`,
          url: '/?tab=prayers',
          targetTab: 'prayers',
          requireInteraction: item.key !== 'sunrise',
          autoPlayType: item.key === 'sunrise' ? undefined : 'adhan',
        });

        if (companionSettings.ongoingPrayerNotificationEnabled) {
          const nextItem = dayPrayers[(idx + 1) % dayPrayers.length];
          addIfUpcomingSec(dayOffset, prayerSec + 60, {
            id: 'ongoing-next-prayer',
            title: `التالي ${nextItem.nameAr}`,
            body: `${nextItem.formattedTime} · الصلاة القادمة في ${city.nameAr}`,
            tag: ONGOING_NEXT_PRAYER_TAG,
            url: '/?tab=prayers',
            targetTab: 'prayers',
            requireInteraction: true,
            silent: true,
          });
        }

        if (companionSettings.prePrayerReminderMinutes > 0 && item.isObligatory) {
          const rawPreSec = prayerSec - companionSettings.prePrayerReminderMinutes * 60;
          addIfUpcomingSec(dayOffset, rawPreSec, {
            id: `pre-${item.key}`,
            title: `اقتربت صلاة ${item.nameAr}`,
            body: `${addrPrefix}تبقّى ${toArabicIndicDigits(companionSettings.prePrayerReminderMinutes)} دقائق على الأذان (${item.formattedTime})`,
            tag: `pre-prayer-${dayDates.dateKey}-${item.key}`,
            url: '/?tab=prayers',
            targetTab: 'prayers',
            requireInteraction: true,
            autoPlayType: 'pre-prayer',
          });
        }
      }

      if (remindersEnabled && companionSettings.adhkarPushEnabled) {
        addIfUpcomingSec(dayOffset, (getPrayerTargetSeconds(dayResult.sunrise) + 15 * 60) % 86400, {
          id: 'adhkar-morning',
          title: 'موعد أذكار الصباح',
          body: `${addrPrefix}ابدأ صباحك بأذكار الحفظ والبركة`,
          tag: `adhkar-${dayDates.dateKey}-morning`,
          url: '/?tab=adhkar&category=morning',
          targetTab: 'adhkar',
          targetAdhkarCategory: 'morning',
          requireInteraction: true,
        });
        addIfUpcomingSec(dayOffset, (getPrayerTargetSeconds(dayResult.asr) + 15 * 60) % 86400, {
          id: 'adhkar-evening',
          title: 'موعد أذكار المساء',
          body: `${addrPrefix}تذكير هادئ بقراءة أذكار المساء`,
          tag: `adhkar-${dayDates.dateKey}-evening`,
          url: '/?tab=adhkar&category=evening',
          targetTab: 'adhkar',
          targetAdhkarCategory: 'evening',
          requireInteraction: true,
        });
      }

      if (wirdSettings.enabled) {
        const [wh, wm] = wirdSettings.reminderTime.split(':').map(Number);
        if (Number.isFinite(wh) && Number.isFinite(wm)) {
          addIfUpcomingSec(dayOffset, (wh * 60 + wm) * 60, {
            id: 'wird',
            title: 'موعد الورد القرآني اليومي',
            body: `${addrPrefix}هدفك اليومي ${toArabicIndicDigits(wirdSettings.dailyPagesTarget)} صفحات`,
            tag: `wird-${dayDates.dateKey}`,
            url: '/?tab=quran',
            targetTab: 'quran',
            requireInteraction: true,
          });
        }
      }

      if (companionSettings.fridayKahfReminderEnabled && dayDates.weekday.includes('الجمعة')) {
        addIfUpcomingSec(dayOffset, 9 * 3600, {
          id: 'friday-kahf',
          title: 'جمعة مباركة · سورة الكهف',
          body: `${addrPrefix}لا تنسَ قراءة سورة الكهف اليوم والإكثار من الصلاة على النبي ﷺ`,
          tag: `friday-kahf-${dayDates.dateKey}`,
          url: '/?tab=quran&surah=18',
          targetTab: 'quran',
          targetSurah: 18,
          requireInteraction: true,
        });
      }

      if (companionSettings.sleepAndWitrReminderEnabled && companionSettings.witrReminderTime) {
        const [sh, sm] = companionSettings.witrReminderTime.split(':').map(Number);
        if (Number.isFinite(sh) && Number.isFinite(sm)) {
          addIfUpcomingSec(dayOffset, (sh * 60 + sm) * 60, {
            id: 'sleep-witr',
            title: 'ختام الليلة بأذكار النوم والوتر',
            body: `${addrPrefix}طاب مساؤك، لا تنسَ ركعة الوتر وقراءة أذكار النوم قبل أن تغفو`,
            tag: `sleep-witr-${dayDates.dateKey}`,
            url: '/?tab=adhkar&category=sleep',
            targetTab: 'adhkar',
            targetAdhkarCategory: 'sleep',
            requireInteraction: true,
          });
        }
      }

      if (companionSettings.whiteDaysAndFastingEnabled) {
        const cue = getTomorrowFastingCue(refDate);
        if (cue) {
          addIfUpcomingSec(dayOffset, (19 * 60 + 45) * 60, {
            id: 'fasting-eve',
            title: `تذكير بصيام غدٍ: ${cue.labelAr}`,
            body: `${addrPrefix}تذكير لطيف لتجديد نية الصيام المستحب غداً بإذن الله`,
            tag: `fasting-eve-${dayDates.dateKey}`,
            url: '/?tab=treasures&section=hijri',
            targetTab: 'treasures',
            targetTreasureSection: 'hijri',
            requireInteraction: true,
          });
        }
      }
    }

    if (salawatEnabled && activeNotificationDhikrs.length > 0) {
      const stepMin = Math.max(5, Math.min(360, salawatIntervalMinutes));
      let dhikrCount = 0;
      for (let m = stepMin; m <= 1440 && dhikrCount < 16; m += stepMin) {
        const targetMinOfDay = (nowMin + m) % 1440;
        if (targetMinOfDay < 5 * 60 || targetMinOfDay > 23 * 60 + 30) continue;
        const dhikrItem = activeNotificationDhikrs[dhikrCount % activeNotificationDhikrs.length];
        const isSalawat = isSalawatPhraseText(dhikrItem.phrase);
        scheduled.push({
          id: isSalawat ? 'salawat' : 'dhikr',
          title: addr ? `${dhikrItem.title} · ${addr}` : `${dhikrItem.title} · الحمدلله`,
          body: dhikrItem.phrase,
          tag: `dhikr-offline-${dhikrCount}`,
          timestampMs: now.getTime() + m * 60 * 1000,
          url: '/?tab=tasbih',
          targetTab: 'tasbih',
          requireInteraction: true,
          dhikrTitle: dhikrItem.title,
          dhikrPhrase: dhikrItem.phrase,
          dhikrVirtue: dhikrItem.virtue,
          autoPlayType: isSalawat ? 'salawat' : 'dhikr',
        });
        dhikrCount += 1;
      }
    }

    scheduleOfflineNotificationTriggers(scheduled)
      .then(() => triggerDueRemindersCheckInSw())
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    prayerNotificationsEnabled,
    notificationPermission,
    dates.dateKey,
    city.lat,
    city.lng,
    city.timeZone,
    city.nameAr,
    methodId,
    asrSchool,
    remindersEnabled,
    companionSettings.preferredName,
    companionSettings.prePrayerReminderMinutes,
    companionSettings.ongoingPrayerNotificationEnabled,
    companionSettings.adhkarPushEnabled,
    companionSettings.fridayKahfReminderEnabled,
    companionSettings.sleepAndWitrReminderEnabled,
    companionSettings.witrReminderTime,
    companionSettings.whiteDaysAndFastingEnabled,
    wirdSettings.enabled,
    wirdSettings.reminderTime,
    wirdSettings.dailyPagesTarget,
    salawatEnabled,
    salawatIntervalMinutes,
    activeNotificationDhikrs,
    prayerOffsets,
  ]);

  // Persistent ongoing next-prayer notification ("التالي العصر · 2:36 م - متبقّي ...") updated silently every minute
  const ongoingMinuteBucket = Math.floor(now.getTime() / 60000);
  useEffect(() => {
    if (
      !prayerNotificationsEnabled ||
      notificationPermission !== 'granted' ||
      !companionSettings.ongoingPrayerNotificationEnabled
    ) {
      clearOngoingPrayerNotification();
      return;
    }

    showOngoingPrayerNotification({
      prayerNameAr: nextPrayer.next.nameAr,
      formattedTime: nextPrayer.next.formattedTime,
      remainingSeconds: nextPrayer.remainingSeconds,
      cityNameAr: city.nameAr,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    ongoingMinuteBucket,
    prayerNotificationsEnabled,
    notificationPermission,
    companionSettings.ongoingPrayerNotificationEnabled,
    nextPrayer.next.key,
    nextPrayer.next.formattedTime,
    city.nameAr,
  ]);

  // Exact-time local prayer watcher (exact second precision + in-app Adhan & banner + optional OS alert)
  useEffect(() => {
    if (!prayerNotificationsEnabled && !adhanChimeEnabled) return;

    const parts = getCityDateParts(now, city.timeZone);
    const nowSec = parts.hours * 3600 + parts.minutes * 60 + parts.seconds;
    const addr = formatPersonalAddress(companionSettings.preferredName);
    const addrSuffix = addr ? ` ${addr}` : '';

    for (const item of prayerItems) {
      const prayerSec = getPrayerTargetSeconds(item.timeHours);
      const diffSec = (nowSec - prayerSec + 86400) % 86400;
      if (diffSec < 0 || diffSec > 90) continue;

      const dedupKey = `alhamdulillah_notified_${dates.dateKey}_${item.key}`;
      try {
        if (localStorage.getItem(dedupKey) === '1') continue;
        localStorage.setItem(dedupKey, '1');
      } catch {
        // proceed
      }

      const title =
        item.key === 'sunrise'
          ? `أشرقت شمس اليوم${addrSuffix}`
          : `حان الآن موعد صلاة ${item.nameAr}${addrSuffix}`;
      const body =
        item.key === 'sunrise'
          ? `${item.formattedTime} · بارك الله في يومك في ${city.nameAr}`
          : `${item.formattedTime} · حسب توقيت ${city.nameAr} — حيّ على الفلاح`;

      setActivePrayerBanner({ title, body });
      if (adhanChimeEnabled) {
        playAdhanVoice(adhanVoiceId);
      }

      // Post OS notification when permission is granted (unified tag deduplicates with server push)
      if (prayerNotificationsEnabled && notificationPermission === 'granted') {
        showLocalPrayerNotification(title, body, `prayer-${dates.dateKey}-${item.key}`, {
          url: '/?tab=prayers',
          targetTab: 'prayers',
          prayerKey: item.key,
          prayerNameAr: item.nameAr,
          formattedTime: item.formattedTime,
          dateKey: dates.dateKey,
          autoPlayType: item.key === 'sunrise' ? undefined : 'adhan',
          title,
          body,
        });
      }
    }
  }, [
    now,
    city.timeZone,
    city.nameAr,
    dates.dateKey,
    prayerItems,
    prayerNotificationsEnabled,
    notificationPermission,
    adhanChimeEnabled,
    adhanVoiceId,
    companionSettings.preferredName,
  ]);

  // Exact-millisecond precision timer so the next Adhan or pre-prayer trigger fires at :00.05s sharp
  useEffect(() => {
    if (!prayerNotificationsEnabled && !adhanChimeEnabled) return;
    const nowInstant = new Date();
    const parts = getCityDateParts(nowInstant, city.timeZone);
    const nowSec = parts.hours * 3600 + parts.minutes * 60 + parts.seconds;
    const currentMs = nowInstant.getMilliseconds();
    let minWaitSec = Number.POSITIVE_INFINITY;

    for (const item of prayerItems) {
      const prayerSec = getPrayerTargetSeconds(item.timeHours);
      const waitPrayer = (prayerSec - nowSec + 86400) % 86400;
      if (waitPrayer > 0 && waitPrayer < minWaitSec) {
        minWaitSec = waitPrayer;
      }
      if (companionSettings.prePrayerReminderMinutes > 0 && item.isObligatory) {
        const preSec =
          (((prayerSec - companionSettings.prePrayerReminderMinutes * 60) % 86400) + 86400) % 86400;
        const waitPre = (preSec - nowSec + 86400) % 86400;
        if (waitPre > 0 && waitPre < minWaitSec) {
          minWaitSec = waitPre;
        }
      }
    }

    if (!Number.isFinite(minWaitSec) || minWaitSec > 12 * 3600) return;
    const delayMs = Math.max(50, minWaitSec * 1000 - currentMs + 60);
    const timer = window.setTimeout(() => {
      setNow(new Date());
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [
    now,
    city.timeZone,
    prayerItems,
    prayerNotificationsEnabled,
    adhanChimeEnabled,
    companionSettings.prePrayerReminderMinutes,
  ]);

  // Smart pre-prayer readiness, Friday Al-Kahf, Sleep/Witr, and Sunnah Fasting Eve watchers
  useEffect(() => {
    const parts = getCityDateParts(now, city.timeZone);
    const nowMinutes = parts.hours * 60 + parts.minutes;
    const nowSec = parts.hours * 3600 + parts.minutes * 60 + parts.seconds;
    const addr = formatPersonalAddress(companionSettings.preferredName);
    const addrPrefix = addr ? `${addr}، ` : '';
    const hasPushPermission = notificationPermission === 'granted';

    // 1. Pre-prayer preparation reminder (exact second precision, midnight-safe)
    if (
      companionSettings.prePrayerReminderMinutes > 0 &&
      (prayerNotificationsEnabled || adhanChimeEnabled)
    ) {
      for (const item of prayerItems) {
        if (item.key === 'sunrise') continue;
        const prayerSec = getPrayerTargetSeconds(item.timeHours);
        const rawPreSec = prayerSec - companionSettings.prePrayerReminderMinutes * 60;
        const preSec = ((rawPreSec % 86400) + 86400) % 86400;
        const preDiffSec = (nowSec - preSec + 86400) % 86400;
        if (preDiffSec < 0 || preDiffSec > 4 * 60) continue;

        const dedupKey = `alhamdulillah_pre_notified_${dates.dateKey}_${item.key}`;
        try {
          if (localStorage.getItem(dedupKey) === '1') continue;
          localStorage.setItem(dedupKey, '1');
        } catch {
          // proceed
        }

        const title = `اقتربت صلاة ${item.nameAr}`;
        const body = `${addrPrefix}تبقّى ${toArabicIndicDigits(
          companionSettings.prePrayerReminderMinutes
        )} دقائق على الأذان (${item.formattedTime}) · استعد للوضوء والخشوع.`;

        setActiveCompanionBanner({
          title,
          body,
          actionLabel: 'عرض المواقيت',
          actionTarget: 'prayers',
        });

        if (adhanChimeEnabled) {
          speakArabicAnnouncement(
            `اقتربت صلاة ${item.nameAr}، تبقّى ${toArabicIndicDigits(
              companionSettings.prePrayerReminderMinutes
            )} دقائق على الأذان`,
            { prefixChime: true, voiceName: 'Charon' }
          );
        }

        if (hasPushPermission && prayerNotificationsEnabled) {
          showLocalPrayerNotification(title, body, `pre-prayer-${dates.dateKey}-${item.key}`, {
            url: '/?tab=prayers',
            targetTab: 'prayers',
            prayerKey: `pre-${item.key}`,
            autoPlayType: 'pre-prayer',
            title,
            body,
            requireInteraction: true,
          });
        }
      }
    }

    // 2. Friday Surah Al-Kahf companion reminder
    if (
      companionSettings.fridayKahfReminderEnabled &&
      dates.weekday.includes('الجمعة') &&
      nowMinutes >= 8 * 60 + 30 &&
      nowMinutes <= 16 * 60
    ) {
      const dedupKey = `alhamdulillah_friday_kahf_${dates.dateKey}`;
      let already = false;
      try {
        already = localStorage.getItem(dedupKey) === '1';
        if (!already) localStorage.setItem(dedupKey, '1');
      } catch {
        // ignore
      }
      if (!already) {
        const title = 'جمعة مباركة · نور ما بين الجمعتين';
        const body = `${addrPrefix}لا تنسَ قراءة سورة الكهف اليوم والإكثار من الصلاة على النبي ﷺ.`;
        setActiveCompanionBanner({
          title,
          body,
          actionLabel: 'اقرأ سورة الكهف',
          actionTarget: 'quran-kahf',
        });
        if (hasPushPermission) {
          showLocalPrayerNotification(title, body, `friday-kahf-${dates.dateKey}`, {
            url: '/?tab=quran&surah=18',
            targetTab: 'quran',
            targetSurah: 18,
          });
        }
      }
    }

    // 3. Sleep Adhkar & Witr night reminder
    if (companionSettings.sleepAndWitrReminderEnabled) {
      const [hh, mm] = companionSettings.witrReminderTime.split(':').map((n) => Number(n));
      if (Number.isFinite(hh) && Number.isFinite(mm)) {
        const target = hh * 60 + mm;
        if (nowMinutes >= target && nowMinutes < target + 120) {
          const dedupKey = `alhamdulillah_sleep_witr_${dates.dateKey}`;
          let already = false;
          try {
            already = localStorage.getItem(dedupKey) === '1';
            if (!already) localStorage.setItem(dedupKey, '1');
          } catch {
            // ignore
          }
          if (!already) {
            const title = 'ختام الليلة بأذكار النوم والوتر';
            const body = `${addrPrefix}طاب مساؤك، لا تنسَ ركعة الوتر وقراءة أذكار النوم قبل أن تغفو.`;
            setActiveCompanionBanner({
              title,
              body,
              actionLabel: 'أذكار النوم',
              actionTarget: 'adhkar-sleep',
            });
            if (hasPushPermission) {
              showLocalPrayerNotification(title, body, `sleep-witr-${dates.dateKey}`, {
                url: '/?tab=adhkar&category=sleep',
                targetTab: 'adhkar',
                targetAdhkarCategory: 'sleep',
              });
            }
          }
        }
      }
    }

    // 4. Tomorrow Sunnah fasting eve reminder (Monday/Thursday & Hijri White Days 13-14-15)
    if (companionSettings.whiteDaysAndFastingEnabled && nowMinutes >= 19 * 60 + 30) {
      const cue = getTomorrowFastingCue(now);
      if (cue) {
        const dedupKey = `alhamdulillah_fasting_eve_${dates.dateKey}`;
        let already = false;
        try {
          already = localStorage.getItem(dedupKey) === '1';
          if (!already) localStorage.setItem(dedupKey, '1');
        } catch {
          // ignore
        }
        if (!already) {
          const title = `تذكير بصيام غدٍ: ${cue.labelAr}`;
          const body = `${addrPrefix}تذكير لطيف لتجديد نية الصيام المستحب غداً بإذن الله.`;
          setActiveCompanionBanner({
            title,
            body,
            actionLabel: 'التقويم الهجري',
            actionTarget: 'hijri',
          });
          if (hasPushPermission) {
            showLocalPrayerNotification(title, body, `fasting-eve-${dates.dateKey}`, {
              url: '/?tab=treasures&section=hijri',
              targetTab: 'treasures',
              targetTreasureSection: 'hijri',
            });
          }
        }
      }
    }
  }, [
    now,
    city.timeZone,
    dates.dateKey,
    dates.weekday,
    prayerItems,
    prayerNotificationsEnabled,
    notificationPermission,
    companionSettings,
  ]);

  const handleTogglePrayerNotifications = async () => {
    await primeAdhanAudio();

    if (prayerNotificationsEnabled && notificationPermission === 'granted') {
      setPrayerNotificationsEnabled(false);
      writeStorage('alhamdulillah_prayer_notif_enabled', false);
      syncSettingsPatch({ prayerNotificationsEnabled: false });
      clearOngoingPrayerNotification();
      await unsubscribeFromServer(deviceIdRef.current);
      if (user) {
        deletePushSubscriptionFromCloud(user.uid, deviceIdRef.current).catch(() => {});
      }
      return;
    }

    const perm = await requestBrowserNotificationPermission();
    setNotificationPermission(perm);
    if (perm !== 'granted') {
      setPrayerNotificationsEnabled(false);
      writeStorage('alhamdulillah_prayer_notif_enabled', false);
      syncSettingsPatch({ prayerNotificationsEnabled: false });
      return;
    }

    const tokenRes = await acquireFcmToken();
    if (tokenRes.token) {
      setFcmToken(tokenRes.token);
      writeStorage('alhamdulillah_fcm_token', tokenRes.token);
    }

    const wpSub = await subscribeStandardWebPush();
    if (wpSub) {
      setWebPushSubscription(wpSub);
    }

    setPrayerNotificationsEnabled(true);
    writeStorage('alhamdulillah_prayer_notif_enabled', true);
    syncSettingsPatch({ prayerNotificationsEnabled: true });

    if (companionSettings.ongoingPrayerNotificationEnabled) {
      showOngoingPrayerNotification({
        prayerNameAr: nextPrayer.next.nameAr,
        formattedTime: nextPrayer.next.formattedTime,
        remainingSeconds: nextPrayer.remainingSeconds,
        cityNameAr: city.nameAr,
      });
    }
  };

  const handleToggleAdhanChime = () => {
    const next = !adhanChimeEnabled;
    if (next) {
      primeAdhanAudio();
    } else {
      stopAdhanVoice();
    }
    setAdhanChimeEnabled(next);
    writeStorage('alhamdulillah_adhan_chime_enabled', next);
    syncSettingsPatch({ adhanChimeEnabled: next });
  };

  const handleSelectAdhanVoice = (voiceId: AdhanVoiceId) => {
    setAdhanVoiceId(voiceId);
    saveAdhanVoiceId(voiceId);
    syncSettingsPatch({
      appPrefs: { ...settingsRef.current.appPrefs, adhanVoiceId: voiceId },
    });
    if (adhanPlaying && playingAdhanVoiceId !== voiceId) {
      stopSalawatVoice();
      pauseRadio();
      window.dispatchEvent(new Event('alhamdulillah:pause-quran-player'));
      playAdhanVoice(voiceId);
    }
  };

  const handleToggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('alhamdulillah_prefs_v4', '1');
      } catch {
        // ignore
      }
      syncSettingsPatch({
        appPrefs: { ...settingsRef.current.appPrefs, isDark: next, prefsVersion: 4 },
      });
      return next;
    });
  };

  const handlePreviewAdhanVoiceById = (voiceId: AdhanVoiceId) => {
    stopSalawatVoice();
    pauseRadio();
    window.dispatchEvent(new Event('alhamdulillah:pause-quran-player'));
    primeAdhanAudio();
    playAdhanVoice(voiceId);
  };

  const handlePreviewAdhanVoice = () => {
    handlePreviewAdhanVoiceById(adhanVoiceId);
  };

  const handleTestPrayerNotification = async (): Promise<{
    ok: boolean;
    mode: string;
    reason?: string;
  }> => {
    await primeAdhanAudio();

    let perm = getBrowserNotificationPermission();
    if (perm === 'default') {
      perm = await requestBrowserNotificationPermission();
    }
    setNotificationPermission(perm);

    if (perm === 'unsupported') {
      return { ok: false, mode: 'unsupported', reason: 'unsupported' };
    }
    if (perm !== 'granted') {
      return { ok: false, mode: 'denied', reason: 'denied' };
    }

    let token = fcmToken;
    if (!token) {
      const tokenRes = await acquireFcmToken();
      if (tokenRes.token) {
        token = tokenRes.token;
        setFcmToken(token);
        writeStorage('alhamdulillah_fcm_token', token);
      }
    }

    let wpSub = webPushSubscription;
    if (!wpSub) {
      wpSub = await subscribeStandardWebPush();
      if (wpSub) {
        setWebPushSubscription(wpSub);
      }
    }

    const serverRes = await sendServerTestNotification({
      deviceId: deviceIdRef.current,
      token,
      webPushSubscription: wpSub,
      cityNameAr: city.nameAr,
    });

    const title = 'تنبيه تجريبي لمواقيت الصلاة';
    const body = `سيتم تنبيهك عند دخول وقت كل صلاة في ${city.nameAr}`;
    setActivePrayerBanner({ title, body });
    if (adhanChimeEnabled) {
      playAdhanVoice(adhanVoiceId);
    }

    if (serverRes.mode === 'local-fallback') {
      await showLocalPrayerNotification(title, body, `prayer-test-${Date.now()}`, {
        prayerKey: 'test',
        autoPlayType: 'adhan',
        title,
        body,
      });
    }

    return { ok: true, mode: serverRes.mode };
  };

  // Daily completed prayers keyed by dateKey
  const [completedPrayers, setCompletedPrayers] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(`alhamdulillah_prayers_${dates.dateKey}`, {})
  );

  // Qada missed prayers tracker state (local-first offline + cloud synced)
  const [qadaState, setQadaState] = useState<QadaTrackerState>(() => loadQadaTrackerState());
  const handleChangeQadaState = useCallback(
    (next: QadaTrackerState) => {
      setQadaState(next);
      saveQadaTrackerState(next);
      syncSettingsPatch({ qadaState: next });
    },
    [syncSettingsPatch]
  );

  // Daily Adhkar counts keyed by dateKey
  const [adhkarCounts, setAdhkarCounts] = useState<Record<string, number>>(() =>
    readStorage<Record<string, number>>(`alhamdulillah_adhkar_${dates.dateKey}`, {})
  );

  // Daily Sunnah & habits tracker keyed by dateKey
  const [sunnahCompleted, setSunnahCompleted] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(`alhamdulillah_sunnah_${dates.dateKey}`, {})
  );

  useEffect(() => {
    setCompletedPrayers(
      readStorage<Record<string, boolean>>(`alhamdulillah_prayers_${dates.dateKey}`, {})
    );
    setAdhkarCounts(
      readStorage<Record<string, number>>(`alhamdulillah_adhkar_${dates.dateKey}`, {})
    );
    setSunnahCompleted(
      readStorage<Record<string, boolean>>(`alhamdulillah_sunnah_${dates.dateKey}`, {})
    );
  }, [dates.dateKey]);

  // Keep latest settingsRef synchronized cleanly for first-time cloud seeding
  useEffect(() => {
    settingsRef.current = {
      city,
      methodId,
      asrSchool,
      totalTasbihCount,
      khatmaDays,
      khatmaPagesRead,
      bookmark,
      remindersEnabled,
      prayerNotificationsEnabled,
      adhanChimeEnabled,
      qadaState,
      wirdSettings,
      companionSettings,
      appPrefs: {
        isDark,
        quranFontType: loadQuranFontType(),
        backdropPreset: effectsSettings.backdropPreset,
        warmEyeComfort: Boolean(effectsSettings.warmEyeComfort),
        glassCardsEnabled: Boolean(effectsSettings.glassCardsEnabled),
        textComfortScale: effectsSettings.textComfortScale,
        salawatEnabled,
        salawatIntervalMinutes,
        salawatSoundEnabled,
        salawatVoiceId,
        adhanVoiceId,
        ...(settingsRef.current.appPrefs?.prefsVersion === 4 ||
        (typeof window !== 'undefined' &&
          (() => {
            try {
              return localStorage.getItem('alhamdulillah_prefs_v4') === '1';
            } catch {
              return false;
            }
          })())
          ? { prefsVersion: 4 }
          : {}),
      },
      mushafTags: loadMushafTags(),
    };
  }, [
    city,
    methodId,
    asrSchool,
    totalTasbihCount,
    khatmaDays,
    khatmaPagesRead,
    bookmark,
    remindersEnabled,
    prayerNotificationsEnabled,
    adhanChimeEnabled,
    qadaState,
    wirdSettings,
    companionSettings,
    isDark,
    effectsSettings.backdropPreset,
    effectsSettings.warmEyeComfort,
    effectsSettings.glassCardsEnabled,
    effectsSettings.textComfortScale,
    salawatEnabled,
    salawatIntervalMinutes,
    salawatSoundEnabled,
    salawatVoiceId,
    adhanVoiceId,
    liveFontNonce,
  ]);

  // Detailed device & visitor heartbeat for owner analytics
  useEffect(() => {
    if (!authReady) return;
    const runningScriptHash = (() => {
      try {
        const scripts = Array.from(document.querySelectorAll('script[type="module"][src]'));
        for (const s of scripts) {
          const src = s.getAttribute('src') || '';
          const match = /index-([^.]+)\.js/i.exec(src);
          if (match?.[1]) return match[1].slice(0, 12);
        }
      } catch {
        // ignore
      }
      return '';
    })();
    const activeAppVersion =
      getCachedServerBuildVersion()?.slice(0, 12) || runningScriptHash || 'dev';

    const sendPing = () => {
      recordAppVisitorPing({
        deviceId: deviceIdRef.current,
        dateKey: dates.dateKey,
        isSignedIn: Boolean(user),
        emailVerified: Boolean(user?.emailVerified),
        userEmail: user?.email ?? '',
        userDisplayName: user?.displayName ?? '',
        cityNameAr: city.nameAr,
        notificationsGranted: notificationPermission === 'granted',
        appVersion: activeAppVersion,
      }).catch(() => {});
    };

    sendPing();
    const pingTimer = window.setInterval(sendPing, 10.5 * 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        sendPing();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(pingTimer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [authReady, user, dates.dateKey, city.nameAr, notificationPermission]);

  // Keep /appPublicStats/summary automatically synchronized whenever the verified owner opens the app
  useEffect(() => {
    const isOwner =
      Boolean(user?.emailVerified) && user?.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL;
    if (!authReady || !isOwner) return;

    let cancelled = false;
    const syncPublicSummary = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      try {
        const analytics = await fetchAppUsageAnalytics(dates.dateKey);
        if (cancelled) return;
        const realDevices = analytics.devices.filter((d) => d.isRealHardware);
        const source = realDevices.length > 0 ? realDevices : analytics.devices;
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
        const sevenDaysKey = sevenDaysAgo.toISOString().slice(0, 10);
        const nowMs = Date.now();
        const liveNowCount = source.filter((d) => {
          if (!d.lastSeenIso || d.lastSeenIso.length < 16) return false;
          const parsed = Date.parse(d.lastSeenIso.endsWith('Z') ? d.lastSeenIso : `${d.lastSeenIso}Z`);
          return Number.isFinite(parsed) && nowMs - parsed <= 15 * 60_000 && nowMs - parsed >= -120_000;
        }).length;

        await publishPublicAppStatsSummary({
          totalUsers:
            realDevices.length > 0
              ? realDevices.length
              : Math.max(source.length, analytics.totalDevices),
          activeToday: source.filter((d) => d.lastDateKey === dates.dateKey).length,
          activeLast7Days: source.filter((d) => d.lastDateKey >= sevenDaysKey).length,
          installedPwaCount: source.filter((d) => d.isInstalledPwa).length,
          signedInCount: source.filter((d) => d.hasSignedIn || Boolean(d.userEmail)).length,
          liveNowCount,
        });
      } catch {
        // non-blocking background sync
      }
    };

    const timer = window.setTimeout(syncPublicSummary, 2500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [authReady, user, dates.dateKey]);

  // Global eye-catching spotlight for Owner broadcasts, Owner Videos, & Offline Notification Inbox
  const [ownerSpotlightMsg, setOwnerSpotlightMsg] = useState<OwnerContentItem | null>(null);
  const [ownerContents, setOwnerContents] = useState<OwnerContentItem[]>(() => readCachedOwnerContent());
  const [ownerVideos, setOwnerVideos] = useState<OwnerVideoItem[]>(() => readCachedOwnerVideos());
  const [inboxEntries, setInboxEntries] = useState<OwnerNotificationInboxEntry[]>(() => readOwnerInbox());

  useEffect(() => {
    const SEEN_KEY = 'alhamdulillah_seen_owner_msg_v1';
    const checkItems = (items: OwnerContentItem[]) => {
      setOwnerContents(items);
      if (items.length > 0) {
        const res = recordOwnerInboxItems(
          items.map((item) => ({
            id: `content:${item.id}:${item.updatedAtMs || item.createdAtMs || 0}`,
            sourceType: 'content',
            kindLabel:
              item.kind === 'promo'
                ? 'ترويج وإعلان'
                : item.kind === 'dhikr'
                ? 'ذكر مختار'
                : item.kind === 'dua'
                ? 'دعاء مختار'
                : item.kind === 'quote'
                ? 'حكمة مختارة'
                : 'رسالة هامة',
            title: item.title,
            body: item.body,
            actionUrl: item.actionUrl || undefined,
            ctaTab: item.ctaTab,
            createdAtMs: item.updatedAtMs || item.createdAtMs || Date.now(),
          }))
        );
        setInboxEntries(res.entries);
      }

      const featured =
        items.find((i) => i.kind === 'broadcast' || i.kind === 'promo' || i.isPinned) ?? null;
      if (!featured) {
        setOwnerSpotlightMsg(null);
        return;
      }
      const sig = `${featured.id}:${featured.updatedAtMs || featured.createdAtMs || 0}`;
      try {
        if (localStorage.getItem(SEEN_KEY) === sig) {
          return;
        }
      } catch {
        // ignore storage errors
      }
      setOwnerSpotlightMsg(featured);
    };

    const syncVideos = (videos: OwnerVideoItem[]) => {
      setOwnerVideos(videos);
      if (videos.length > 0) {
        const res = recordOwnerInboxItems(
          videos.map((vid) => ({
            id: `video:${vid.id}:${vid.updatedAtMs || vid.createdAtMs || 0}`,
            sourceType: 'video',
            kindLabel: 'فيديو جديد',
            title: `فيديو جديد: ${vid.title}`,
            body: vid.description || 'شاهد الفيديو المضاف من إدارة تطبيق الحمدلله',
            actionUrl: vid.videoUrl,
            ctaTab: 'home',
            createdAtMs: vid.updatedAtMs || vid.createdAtMs || Date.now(),
          }))
        );
        setInboxEntries(res.entries);
      }
    };

    const cachedContent = readCachedOwnerContent();
    if (cachedContent.length > 0) {
      checkItems(cachedContent);
    }
    const cachedVideos = readCachedOwnerVideos();
    if (cachedVideos.length > 0) {
      syncVideos(cachedVideos);
    }

    let unsubContent: (() => void) | undefined;
    let unsubVideos: (() => void) | undefined;
    try {
      unsubContent = subscribeActiveOwnerContent((items) => {
        checkItems(items);
      });
    } catch {
      // offline fallback handled via cached owner content
    }
    try {
      unsubVideos = subscribeActiveOwnerVideos((videos) => {
        syncVideos(videos);
      });
    } catch {
      // offline fallback handled via cached owner videos
    }
    return () => {
      unsubContent?.();
      unsubVideos?.();
    };
  }, []);

  const unreadInboxCount = useMemo(
    () => inboxEntries.filter((e) => !e.read).length,
    [inboxEntries]
  );

  const handleMarkInboxAllRead = useCallback(() => {
    setInboxEntries(markOwnerInboxAllRead());
  }, []);

  const dismissOwnerSpotlight = useCallback((item: OwnerContentItem) => {
    const sig = `${item.id}:${item.updatedAtMs || item.createdAtMs || 0}`;
    try {
      localStorage.setItem('alhamdulillah_seen_owner_msg_v1', sig);
    } catch {
      // ignore storage errors
    }
    setOwnerSpotlightMsg(null);
  }, []);

  // Firestore real-time subscriptions + full restore on re-login (only active when authReady && user)
  useEffect(() => {
    if (!authReady || !user) {
      restoreBannerUidRef.current = null;
      return;
    }

    let seededOnFirstConnect = false;
    const unsubSettings = subscribeUserSettings(user.uid, (cloud, exists) => {
      if (!exists) {
        if (!seededOnFirstConnect) {
          seededOnFirstConnect = true;
          saveUserSettings(user.uid, settingsRef.current).catch(() => {});
          saveDailyLog(user.uid, dates.dateKey, completedPrayers, adhkarCounts, {
            sunnahCompleted,
            tasbihCount: todayTasbihCount,
            salawatCount: todaySalawatCount,
          }).catch(() => {});
        }
        return;
      }

      if (cloud.city) {
        setCity(cloud.city);
        writeStorage('alhamdulillah_city', cloud.city);
      }
      if (cloud.methodId) {
        setMethodId(cloud.methodId);
        writeStorage('alhamdulillah_method', cloud.methodId);
      }
      if (cloud.asrSchool) {
        setAsrSchool(cloud.asrSchool);
        writeStorage('alhamdulillah_asr', cloud.asrSchool);
      }
      if (typeof cloud.totalTasbihCount === 'number') {
        setTotalTasbihCount(cloud.totalTasbihCount);
        writeStorage('alhamdulillah_tasbih_total', cloud.totalTasbihCount);
      }
      if (typeof cloud.khatmaDays === 'number') {
        setKhatmaDays(cloud.khatmaDays);
        writeStorage('alhamdulillah_khatma_days', cloud.khatmaDays);
      }
      if (typeof cloud.khatmaPagesRead === 'number') {
        setKhatmaPagesRead(cloud.khatmaPagesRead);
        writeStorage('alhamdulillah_khatma_pages', cloud.khatmaPagesRead);
      }
      if (typeof cloud.remindersEnabled === 'boolean') {
        setRemindersEnabled(cloud.remindersEnabled);
        writeStorage('alhamdulillah_reminders_enabled', cloud.remindersEnabled);
      }
      if (typeof cloud.prayerNotificationsEnabled === 'boolean') {
        setPrayerNotificationsEnabled(cloud.prayerNotificationsEnabled);
        writeStorage('alhamdulillah_prayer_notif_enabled', cloud.prayerNotificationsEnabled);
      }
      if (typeof cloud.adhanChimeEnabled === 'boolean') {
        setAdhanChimeEnabled(cloud.adhanChimeEnabled);
        writeStorage('alhamdulillah_adhan_chime_enabled', cloud.adhanChimeEnabled);
      }
      if (cloud.bookmark) {
        setBookmark(cloud.bookmark);
        writeStorage('alhamdulillah_quran_bookmark', cloud.bookmark);
      }
      if (cloud.qadaState) {
        setQadaState(cloud.qadaState);
        saveQadaTrackerState(cloud.qadaState);
      }
      if (cloud.wirdSettings) {
        setWirdSettings(cloud.wirdSettings);
        saveWirdSettings(cloud.wirdSettings);
      }
      if (cloud.companionSettings) {
        setCompanionSettings(cloud.companionSettings);
        saveCompanionSettings(cloud.companionSettings);
      }
      if (Array.isArray(cloud.mushafTags)) {
        saveMushafTags(cloud.mushafTags);
      }
      if (cloud.appPrefs) {
        const p = cloud.appPrefs;
        const isV4CloudPrefs = p.prefsVersion === 4;

        if (isV4CloudPrefs && typeof p.isDark === 'boolean') {
          setIsDark(p.isDark);
        }
        if (p.quranFontType === 'uthmani' || p.quranFontType === 'default') {
          saveQuranFontType(p.quranFontType);
          setLiveFontNonce((n) => n + 1);
        }
        if (
          p.backdropPreset ||
          typeof p.warmEyeComfort === 'boolean' ||
          typeof p.glassCardsEnabled === 'boolean' ||
          p.textComfortScale
        ) {
          setEffectsSettings((prev) => {
            const nextPreset =
              isV4CloudPrefs && p.backdropPreset ? p.backdropPreset : prev.backdropPreset;
            const next: AppEffectsSettings = {
              ...prev,
              backdropPreset: nextPreset,
              ...(isV4CloudPrefs && typeof p.warmEyeComfort === 'boolean'
                ? { warmEyeComfort: p.warmEyeComfort }
                : {}),
              ...(isV4CloudPrefs && typeof p.glassCardsEnabled === 'boolean'
                ? { glassCardsEnabled: p.glassCardsEnabled }
                : {}),
              ...(p.textComfortScale ? { textComfortScale: p.textComfortScale } : {}),
            };
            saveAppEffectsSettings(next);
            return next;
          });
        }
        if (typeof p.salawatEnabled === 'boolean') {
          setSalawatEnabled(p.salawatEnabled);
          writeStorage('alhamdulillah_salawat_enabled', p.salawatEnabled);
        }
        if (typeof p.salawatIntervalMinutes === 'number') {
          setSalawatIntervalMinutes(p.salawatIntervalMinutes);
          writeStorage('alhamdulillah_salawat_interval', p.salawatIntervalMinutes);
        }
        if (typeof p.salawatSoundEnabled === 'boolean') {
          setSalawatSoundEnabled(p.salawatSoundEnabled);
          writeStorage('alhamdulillah_salawat_sound', p.salawatSoundEnabled);
        }
        if (typeof p.adhanVoiceId === 'string') {
          const validAdhan = ADHAN_VOICES.some((v) => v.id === p.adhanVoiceId);
          if (validAdhan) {
            setAdhanVoiceId(p.adhanVoiceId as AdhanVoiceId);
            saveAdhanVoiceId(p.adhanVoiceId as AdhanVoiceId);
          }
        }
        if (typeof p.salawatVoiceId === 'string') {
          const validSalawat = SALAWAT_VOICES.some((v) => v.id === p.salawatVoiceId);
          if (validSalawat) {
            setSalawatVoiceId(p.salawatVoiceId as SalawatVoiceId);
            saveSalawatVoiceId(p.salawatVoiceId as SalawatVoiceId);
          }
        }
      }

      if (restoreBannerUidRef.current !== user.uid) {
        restoreBannerUidRef.current = user.uid;
        setCloudRestoreNotice(
          'تم استرجاع جميع بياناتك وصلواتك وختمتك وأذكارك وقضائك من السحابة بنجاح.'
        );
      }
    });

    const unsubCustom = subscribeCustomAdhkar(user.uid, (cloudList) => {
      setCustomAdhkar(cloudList);
      writeStorage('alhamdulillah_custom_adhkar', cloudList);
    });

    return () => {
      unsubSettings();
      unsubCustom();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !user) return;

    const unsubDaily = subscribeDailyLog(user.uid, dates.dateKey, (log, exists) => {
      if (!exists) return;
      setCompletedPrayers(log.completedPrayers);
      setAdhkarCounts(log.adhkarCounts);
      writeStorage(`alhamdulillah_prayers_${dates.dateKey}`, log.completedPrayers);
      writeStorage(`alhamdulillah_adhkar_${dates.dateKey}`, log.adhkarCounts);
      if (log.sunnahCompleted) {
        setSunnahCompleted(log.sunnahCompleted);
        writeStorage(`alhamdulillah_sunnah_${dates.dateKey}`, log.sunnahCompleted);
      }
      if (typeof log.tasbihCount === 'number') {
        setTodayTasbihCount(log.tasbihCount);
        writeStorage(`alhamdulillah_tasbih_daily_${dates.dateKey}`, log.tasbihCount);
      }
      if (typeof log.salawatCount === 'number') {
        setTodaySalawatCount(log.salawatCount);
        writeStorage(`alhamdulillah_salawat_daily_${dates.dateKey}`, log.salawatCount);
      }
    });

    return () => unsubDaily();
  }, [authReady, user, dates.dateKey]);

  // 7-day weekly worship summary (localStorage + Firestore history merged with live today state)
  const [todayTasbihCount, setTodayTasbihCount] = useState<number>(() =>
    readStorage<number>(`alhamdulillah_tasbih_daily_${dates.dateKey}`, 0)
  );
  const [todaySalawatCount, setTodaySalawatCount] = useState<number>(() =>
    readStorage<number>(`alhamdulillah_salawat_daily_${dates.dateKey}`, 0)
  );
  useEffect(() => {
    setTodayTasbihCount(readStorage<number>(`alhamdulillah_tasbih_daily_${dates.dateKey}`, 0));
    setTodaySalawatCount(readStorage<number>(`alhamdulillah_salawat_daily_${dates.dateKey}`, 0));
  }, [dates.dateKey]);

  const recentDaysWindow = useMemo(
    () => getRecentDaysWindow(now, city.timeZone, 7),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dates.dateKey, city.timeZone]
  );

  const [cloudWeeklyLogs, setCloudWeeklyLogs] = useState<
    Record<
      string,
      {
        completedPrayers: Record<string, boolean>;
        adhkarCounts: Record<string, number>;
        sunnahCompleted?: Record<string, boolean>;
        tasbihCount?: number;
        salawatCount?: number;
      }
    >
  >({});
  const [weeklyLogsLoading, setWeeklyLogsLoading] = useState(false);

  useEffect(() => {
    if (!authReady || !user) {
      setCloudWeeklyLogs({});
      setWeeklyLogsLoading(false);
      return;
    }

    let cancelled = false;
    const pastKeys = recentDaysWindow.filter((d) => !d.isToday).map((d) => d.dateKey);
    if (pastKeys.length === 0) return;

    const loadRecentLogs = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setWeeklyLogsLoading(false);
        return;
      }
      setWeeklyLogsLoading(true);
      fetchRecentDailyLogs(user.uid, pastKeys)
        .then((logs) => {
          if (!cancelled) {
            setCloudWeeklyLogs((prev) => ({ ...prev, ...logs }));
            setWeeklyLogsLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setWeeklyLogsLoading(false);
          }
        });
    };

    loadRecentLogs();
    window.addEventListener('online', loadRecentLogs);

    return () => {
      cancelled = true;
      window.removeEventListener('online', loadRecentLogs);
    };
  }, [authReady, user, recentDaysWindow]);

  const handleTogglePrayerComplete = (key: PrayerKey) => {
    const updated = { ...completedPrayers, [key]: !completedPrayers[key] };
    setCompletedPrayers(updated);
    writeStorage(`alhamdulillah_prayers_${dates.dateKey}`, updated);
    if (user) {
      saveDailyLog(user.uid, dates.dateKey, updated, adhkarCounts, {
        sunnahCompleted,
        tasbihCount: todayTasbihCount,
        salawatCount: todaySalawatCount,
      }).catch(() => {});
    }
  };

  const handleToggleSunnah = (id: string) => {
    const nextVal = !sunnahCompleted[id];
    const updated = { ...sunnahCompleted, [id]: nextVal };
    setSunnahCompleted(updated);
    writeStorage(`alhamdulillah_sunnah_${dates.dateKey}`, updated);
    if (user) {
      saveDailyLog(user.uid, dates.dateKey, completedPrayers, adhkarCounts, {
        sunnahCompleted: updated,
        tasbihCount: todayTasbihCount,
        salawatCount: todaySalawatCount,
      }).catch(() => {});
    }
    if (nextVal && effectsSettings.tapSoundEnabled) {
      playSoftTapChime('success');
    }
    if (effectsSettings.hapticEnabled) {
      triggerGentleHaptic(12);
    }
  };

  const updateAdhkarCounts = (next: Record<string, number>) => {
    setAdhkarCounts(next);
    writeStorage(`alhamdulillah_adhkar_${dates.dateKey}`, next);
    if (user) {
      saveDailyLog(user.uid, dates.dateKey, completedPrayers, next, {
        sunnahCompleted,
        tasbihCount: todayTasbihCount,
        salawatCount: todaySalawatCount,
      }).catch(() => {});
    }
  };

  const handleIncrementAdhkar = (id: string, target: number) => {
    const cur = adhkarCounts[id] ?? 0;
    if (cur >= target) return;
    updateAdhkarCounts({ ...adhkarCounts, [id]: cur + 1 });
  };

  const handleResetAdhkarItem = (id: string) => {
    const next = { ...adhkarCounts };
    delete next[id];
    updateAdhkarCounts(next);
  };

  const handleResetAdhkarCategory = (ids: string[]) => {
    const next = { ...adhkarCounts };
    for (const id of ids) {
      delete next[id];
    }
    updateAdhkarCounts(next);
  };

  const handleAddCustomDhikr = (item: Omit<DhikrItem, 'id' | 'isCustom'>) => {
    const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newItem: DhikrItem = {
      ...item,
      id,
      isCustom: true,
    };
    const nextList = [newItem, ...customAdhkar];
    setCustomAdhkar(nextList);
    writeStorage('alhamdulillah_custom_adhkar', nextList);
    if (user) {
      addCustomDhikrToCloud(user.uid, id, item).catch(() => {});
    }
  };

  const handleDeleteCustomDhikr = (id: string) => {
    const nextList = customAdhkar.filter((item) => item.id !== id);
    setCustomAdhkar(nextList);
    writeStorage('alhamdulillah_custom_adhkar', nextList);
    if (user) {
      deleteCustomDhikrFromCloud(user.uid, id).catch(() => {});
    }
  };

  const allAdhkarItems = useMemo(
    () => [...customAdhkar, ...ADHKAR_ITEMS],
    [customAdhkar]
  );

  const completedAdhkarCount = useMemo(
    () => allAdhkarItems.filter((item) => (adhkarCounts[item.id] ?? 0) >= item.target).length,
    [allAdhkarItems, adhkarCounts]
  );

  // Morning & Evening Adhkar Reminder Modal Logic
  const handleToggleReminders = () => {
    const next = !remindersEnabled;
    setRemindersEnabled(next);
    writeStorage('alhamdulillah_reminders_enabled', next);
    syncSettingsPatch({ remindersEnabled: next });
  };

  useEffect(() => {
    if (!remindersEnabled) return;

    const parts = getCityDateParts(new Date(), city.timeZone);
    const currentHours = parts.hours + parts.minutes / 60;

    let detectedPeriod: ReminderPeriod | null = null;
    if (currentHours >= prayerResult.fajr && currentHours < prayerResult.dhuhr) {
      detectedPeriod = 'morning';
    } else if (currentHours >= prayerResult.asr) {
      detectedPeriod = 'evening';
    }

    if (!detectedPeriod) return;

    const dismissKey = `alhamdulillah_reminder_dismissed_${dates.dateKey}_${detectedPeriod}`;
    try {
      if (localStorage.getItem(dismissKey) === '1') return;
    } catch {
      // ignore
    }

    const periodItems = allAdhkarItems.filter((i) => i.category === detectedPeriod);
    const remaining = periodItems.filter((i) => (adhkarCounts[i.id] ?? 0) < i.target).length;
    if (remaining === 0) return;

    const timer = setTimeout(() => {
      setActiveReminder(detectedPeriod);
      if (
        companionSettings.adhkarPushEnabled &&
        getBrowserNotificationPermission() === 'granted'
      ) {
        const pushDedup = `alhamdulillah_adhkar_push_${dates.dateKey}_${detectedPeriod}`;
        let pushed = false;
        try {
          pushed = localStorage.getItem(pushDedup) === '1';
          if (!pushed) localStorage.setItem(pushDedup, '1');
        } catch {
          // ignore
        }
        if (!pushed) {
          const addr = formatPersonalAddress(companionSettings.preferredName);
          const prefix = addr ? `${addr}، ` : '';
          showLocalPrayerNotification(
            detectedPeriod === 'morning' ? 'موعد أذكار الصباح' : 'موعد أذكار المساء',
            `${prefix}تبقّى لك ${toArabicIndicDigits(remaining)} ذكراً من أذكار ${
              detectedPeriod === 'morning' ? 'الصباح' : 'المساء'
            } لتكون في حفظ الله.`,
            `adhkar-${dates.dateKey}-${detectedPeriod}`,
            {
              url: `/?tab=adhkar&category=${detectedPeriod}`,
              targetTab: 'adhkar',
              targetAdhkarCategory: detectedPeriod,
            }
          );
        }
      }
    }, 900);

    return () => clearTimeout(timer);
    // Run on app load or when date/city changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dates.dateKey, city.id, remindersEnabled]);

  const handleDismissReminderToday = (period: ReminderPeriod) => {
    try {
      localStorage.setItem(`alhamdulillah_reminder_dismissed_${dates.dateKey}_${period}`, '1');
    } catch {
      // ignore
    }
    setActiveReminder(null);
  };

  const activeReminderStats = useMemo(() => {
    if (!activeReminder) return { remaining: 0, total: 0 };
    const list = allAdhkarItems.filter((i) => i.category === activeReminder);
    const remaining = list.filter((i) => (adhkarCounts[i.id] ?? 0) < i.target).length;
    return { remaining, total: list.length };
  }, [activeReminder, allAdhkarItems, adhkarCounts]);

  const handleIncrementTasbih = () => {
    const next = totalTasbihCount + 1;
    setTotalTasbihCount(next);
    writeStorage('alhamdulillah_tasbih_total', next);
    const nextDaily = todayTasbihCount + 1;
    setTodayTasbihCount(nextDaily);
    writeStorage(`alhamdulillah_tasbih_daily_${dates.dateKey}`, nextDaily);
    syncSettingsPatch({ totalTasbihCount: next });
    if (user) {
      saveDailyLog(user.uid, dates.dateKey, completedPrayers, adhkarCounts, {
        sunnahCompleted,
        tasbihCount: nextDaily,
        salawatCount: todaySalawatCount,
      }).catch(() => {});
    }
  };

  // Periodic Salawat & Custom Dhikr Reminder logic
  const initialDhikrShownRef = useRef(false);
  const triggerSalawatReminder = useCallback(
    (allowBrowserNotif = true, forceOsNotif = false) => {
      const pool =
        activeNotificationDhikrs.length > 0 ? activeNotificationDhikrs : SALAWAT_PHRASES;
      const idx = salawatIndexRef.current % pool.length;
      salawatIndexRef.current += 1;
      const picked = pool[idx];
      const bannerItem: SalawatPhrase = {
        id: picked.id,
        title: 'title' in picked && picked.title ? picked.title : 'الصلاة على النبي ﷺ',
        phrase: picked.phrase,
        virtue: picked.virtue,
      };
      const isSalawat = isSalawatPhraseText(bannerItem.phrase);

      setActiveSalawatReminder(bannerItem);
      if (forceOsNotif || salawatSoundEnabled) {
        unlockArabicSpeech();
        if (isSalawat) {
          playSalawatVoice(salawatVoiceId, bannerItem.phrase);
        } else {
          speakArabicAnnouncement(bannerItem.phrase, {
            prefixChime: true,
            voiceName: 'Charon',
          });
        }
      }
      if (
        allowBrowserNotif &&
        getBrowserNotificationPermission() === 'granted'
      ) {
        const addr = formatPersonalAddress(companionSettings.preferredName);
        const notifTitle = addr
          ? `${bannerItem.title || 'ذكر الله'} · ${addr}`
          : `${bannerItem.title || 'ذكر الله'} · الحمدلله`;
        showLocalPrayerNotification(
          notifTitle,
          bannerItem.phrase,
          `dhikr-reminder-${Date.now()}`,
          {
            url: '/?tab=tasbih',
            targetTab: 'tasbih',
            prayerKey: isSalawat ? 'salawat' : 'dhikr',
            autoPlayType: isSalawat ? 'salawat' : 'dhikr',
            dhikrTitle: bannerItem.title || 'ذكر الله',
            dhikrPhrase: bannerItem.phrase,
            dhikrVirtue: bannerItem.virtue || '',
            title: notifTitle,
            body: bannerItem.phrase,
            requireInteraction: true,
          }
        );
      }
    },
    [
      activeNotificationDhikrs,
      salawatSoundEnabled,
      salawatVoiceId,
      companionSettings.preferredName,
    ]
  );

  useEffect(() => {
    if (!salawatEnabled) return;
    if (!initialDhikrShownRef.current) {
      initialDhikrShownRef.current = true;
      const bootTimer = setTimeout(() => {
        triggerSalawatReminder(true, false);
      }, 12000);
      const ms = Math.max(5, salawatIntervalMinutes) * 60 * 1000;
      const id = setInterval(() => {
        triggerSalawatReminder(true, false);
      }, ms);
      return () => {
        clearTimeout(bootTimer);
        clearInterval(id);
      };
    }
    const ms = Math.max(5, salawatIntervalMinutes) * 60 * 1000;
    const id = setInterval(() => {
      triggerSalawatReminder(true, false);
    }, ms);
    return () => clearInterval(id);
  }, [salawatEnabled, salawatIntervalMinutes, triggerSalawatReminder]);

  const handleToggleSalawat = () => {
    const next = !salawatEnabled;
    setSalawatEnabled(next);
    writeStorage('alhamdulillah_salawat_enabled', next);
    syncSettingsPatch({
      appPrefs: { ...settingsRef.current.appPrefs, salawatEnabled: next },
    });
    if (!next) {
      stopSalawatVoice();
      setActiveSalawatReminder(null);
    }
  };

  const handleChangeSalawatInterval = (minutes: number) => {
    setSalawatIntervalMinutes(minutes);
    writeStorage('alhamdulillah_salawat_interval', minutes);
    syncSettingsPatch({
      appPrefs: { ...settingsRef.current.appPrefs, salawatIntervalMinutes: minutes },
    });
  };

  const handleToggleSalawatSound = () => {
    const next = !salawatSoundEnabled;
    if (!next) {
      stopSalawatVoice();
    }
    setSalawatSoundEnabled(next);
    writeStorage('alhamdulillah_salawat_sound', next);
    syncSettingsPatch({
      appPrefs: { ...settingsRef.current.appPrefs, salawatSoundEnabled: next },
    });
  };

  const handleSelectSalawatVoice = (voiceId: SalawatVoiceId) => {
    setSalawatVoiceId(voiceId);
    saveSalawatVoiceId(voiceId);
    syncSettingsPatch({
      appPrefs: { ...settingsRef.current.appPrefs, salawatVoiceId: voiceId },
    });
    if (salawatAudioPlaying && playingSalawatVoiceId !== voiceId) {
      stopAdhanVoice();
      pauseRadio();
      window.dispatchEvent(new Event('alhamdulillah:pause-quran-player'));
      playSalawatVoice(voiceId);
    }
  };

  const handlePreviewSalawatVoiceById = (voiceId: SalawatVoiceId) => {
    stopAdhanVoice();
    pauseRadio();
    window.dispatchEvent(new Event('alhamdulillah:pause-quran-player'));
    playSalawatVoice(voiceId);
  };

  const handleAcknowledgeSalawat = () => {
    stopSalawatVoice();
    clearDhikrNotifications().catch(() => {});
    const nextSalawatCount = todaySalawatCount + 1;
    setTodaySalawatCount(nextSalawatCount);
    writeStorage(`alhamdulillah_salawat_daily_${dates.dateKey}`, nextSalawatCount);

    const nextTotal = totalTasbihCount + 1;
    setTotalTasbihCount(nextTotal);
    writeStorage('alhamdulillah_tasbih_total', nextTotal);
    const nextDailyTasbih = todayTasbihCount + 1;
    setTodayTasbihCount(nextDailyTasbih);
    writeStorage(`alhamdulillah_tasbih_daily_${dates.dateKey}`, nextDailyTasbih);

    syncSettingsPatch({ totalTasbihCount: nextTotal });
    if (user) {
      saveDailyLog(user.uid, dates.dateKey, completedPrayers, adhkarCounts, {
        sunnahCompleted,
        tasbihCount: nextDailyTasbih,
        salawatCount: nextSalawatCount,
      }).catch(() => {});
    }
    setActiveSalawatReminder(null);
  };

  const weeklyWorshipData = useMemo<WeeklyDayStats[]>(() => {
    const obligatoryKeys: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    return recentDaysWindow.map((day) => {
      const cloudDay = cloudWeeklyLogs[day.dateKey];
      const prayersMap = day.isToday
        ? completedPrayers
        : cloudDay?.completedPrayers ??
          readStorage<Record<string, boolean>>(`alhamdulillah_prayers_${day.dateKey}`, {});
      const adhkarMap = day.isToday
        ? adhkarCounts
        : cloudDay?.adhkarCounts ??
          readStorage<Record<string, number>>(`alhamdulillah_adhkar_${day.dateKey}`, {});
      const tasbihCount = day.isToday
        ? todayTasbihCount
        : cloudDay?.tasbihCount ??
          readStorage<number>(`alhamdulillah_tasbih_daily_${day.dateKey}`, 0);

      const prayersCount = obligatoryKeys.filter((k) => Boolean(prayersMap[k])).length;
      const adhkarCompleted = allAdhkarItems.filter(
        (item) => (adhkarMap[item.id] ?? 0) >= item.target
      ).length;

      const consistencyPct = Math.min(
        100,
        Math.round((prayersCount / 5) * 70 + Math.min(1, adhkarCompleted / 10) * 30)
      );

      return {
        dateKey: day.dateKey,
        weekdayShort: day.weekdayShort,
        fullDateAr: day.fullDateAr,
        isToday: day.isToday,
        prayersCount,
        adhkarCompleted,
        tasbihCount,
        consistencyPct,
      };
    });
  }, [
    recentDaysWindow,
    cloudWeeklyLogs,
    completedPrayers,
    adhkarCounts,
    todayTasbihCount,
    allAdhkarItems,
  ]);

  const handleSaveBookmark = (surahNumber: number, ayahNumber: number) => {
    const next = { surahNumber, ayahNumber };
    setBookmark(next);
    writeStorage('alhamdulillah_quran_bookmark', next);
    syncSettingsPatch({ bookmark: next });
  };

  const handleChangeKhatmaDays = (days: number) => {
    setKhatmaDays(days);
    writeStorage('alhamdulillah_khatma_days', days);
    syncSettingsPatch({ khatmaDays: days });
  };

  const handleUpdateKhatmaPages = (pages: number) => {
    setKhatmaPagesRead(pages);
    writeStorage('alhamdulillah_khatma_pages', pages);
    syncSettingsPatch({ khatmaPagesRead: pages });
  };

  const handleUpdateWirdSettings = useCallback(
    (patch: Partial<WirdReminderSettings>) => {
      setWirdSettings((prev) => {
        const next = { ...prev, ...patch };
        saveWirdSettings(next);
        syncSettingsPatch({ wirdSettings: next });
        return next;
      });
    },
    [syncSettingsPatch]
  );

  const handleCompleteTodayWird = useCallback(() => {
    setWirdBannerVisible(false);
    let updatedWird: WirdReminderSettings | null = null;
    setWirdSettings((prev) => {
      if (prev.lastCompletedDateKey === dates.dateKey) return prev;
      const next: WirdReminderSettings = {
        ...prev,
        lastCompletedDateKey: dates.dateKey,
        lastNotifiedDateKey: dates.dateKey,
        streakDays: prev.streakDays + 1,
      };
      saveWirdSettings(next);
      updatedWird = next;
      return next;
    });
    const nextPages = Math.min(604, khatmaPagesRead + Math.max(1, wirdSettings.dailyPagesTarget));
    setKhatmaPagesRead(nextPages);
    writeStorage('alhamdulillah_khatma_pages', nextPages);
    syncSettingsPatch({
      khatmaPagesRead: nextPages,
      ...(updatedWird ? { wirdSettings: updatedWird } : {}),
    });
  }, [dates.dateKey, khatmaPagesRead, wirdSettings.dailyPagesTarget, syncSettingsPatch]);

  // Scheduled Daily Wird Reminder Watcher
  useEffect(() => {
    if (!wirdSettings.enabled) return;
    if (wirdSettings.lastCompletedDateKey === dates.dateKey) return;
    if (wirdSettings.lastNotifiedDateKey === dates.dateKey) return;

    const [hh, mm] = wirdSettings.reminderTime.split(':').map((n) => Number(n));
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return;
    const targetMinutes = hh * 60 + mm;

    const parts = getCityDateParts(now, city.timeZone);
    const nowMinutes = parts.hours * 60 + parts.minutes;

    if (nowMinutes >= targetMinutes) {
      setWirdBannerVisible(true);
      setWirdSettings((prev) => {
        if (prev.lastNotifiedDateKey === dates.dateKey) return prev;
        const next = { ...prev, lastNotifiedDateKey: dates.dateKey };
        saveWirdSettings(next);
        return next;
      });
      if (getBrowserNotificationPermission() === 'granted') {
        const addr = formatPersonalAddress(companionSettings.preferredName);
        const prefix = addr ? `${addr}، ` : '';
        showLocalPrayerNotification(
          'موعد الورد القرآني اليومي',
          `${prefix}هدفك اليومي ${toArabicIndicDigits(wirdSettings.dailyPagesTarget)} صفحات · فخير الأعمال أدومها وإن قلّ`,
          `wird-${dates.dateKey}`,
          { url: '/?tab=quran', targetTab: 'quran', prayerKey: 'wird' }
        );
      }
    }
  }, [now, city.timeZone, dates.dateKey, wirdSettings, companionSettings.preferredName]);

  const handleCheckForUpdates = useCallback(async (): Promise<boolean> => {
    setCheckingUpdates(true);
    try {
      let latestVersion = '';
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        try {
          const res = await fetch(`/api/app-version?t=${Date.now()}`, { cache: 'no-store' });
          if (res.ok) {
            const data = (await res.json()) as { version?: string };
            if (typeof data.version === 'string' && data.version && data.version !== 'dev') {
              latestVersion = data.version.trim();
              saveCachedServerBuildVersion(latestVersion);
            }
          }
        } catch {
          // continue cache cleanup even if version endpoint transiently fails
        }
      }

      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.controller?.postMessage({ type: 'PURGE_ASSET_CACHES' });
      }
      if (typeof caches !== 'undefined') {
        const names = await caches.keys().catch(() => [] as string[]);
        await Promise.all(
          names
            .filter(
              (name) =>
                name.startsWith('workbox-precache-') ||
                name.startsWith('pages-runtime-cache') ||
                name.startsWith('app-static-assets-cache') ||
                name.startsWith('app-images-cache')
            )
            .map((name) => caches.delete(name).catch(() => false))
        );
      }

      if (typeof navigator !== 'undefined' && navigator.onLine) {
        if ('serviceWorker' in navigator) {
          const regs = await navigator.serviceWorker.getRegistrations().catch(() => []);
          await Promise.all(
            regs.map(async (r) => {
              try {
                await r.update();
                if (r.waiting) r.waiting.postMessage({ type: 'SKIP_WAITING' });
                // Unregister so the fresh hard-reload fetches the newest sw.js + index.html immediately
                await r.unregister();
              } catch {
                // ignore
              }
            })
          );
        }
        try {
          sessionStorage.removeItem('alhamdulillah_reloaded_for_version');
          sessionStorage.removeItem('alhamdulillah_sw_reload_ts');
          localStorage.setItem('alhamdulillah_just_updated_toast', '1');
        } catch {
          // ignore
        }
        const nextUrl = new URL(window.location.href);
        if (latestVersion) {
          nextUrl.searchParams.set('v', latestVersion.slice(0, 8));
        }
        nextUrl.searchParams.set('_u', String(Date.now()).slice(-7));
        window.location.replace(nextUrl.toString());
        return true;
      }

      setAppUpdateNotice('تم مسح ذاكرة الملفات القديمة — اتصل بالإنترنت لجلب آخر تحديث');
      return true;
    } catch {
      setAppUpdateNotice('تعذر إكمال التحديث الآن، أعد المحاولة عند استقرار الإنترنت');
      return false;
    } finally {
      setCheckingUpdates(false);
    }
  }, []);

  const handleNavigate = (tab: AppTab, options?: { preserveSettingsTab?: boolean }) => {
    if (tab !== activeTab && effectsSettings.tapSoundEnabled) {
      playSoftTapChime('nav');
    }
    if (tab === 'settings' && !options?.preserveSettingsTab) {
      setSettingsInitialSubTab('experience');
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSurah = (surahNumber: number) => {
    setSelectedSurah(surahNumber);
    handleNavigate('quran');
  };

  const handleOpenAdhkarCategory = (category: DhikrCategoryId) => {
    setAdhkarCategory(category);
    handleNavigate('adhkar');
  };

  const handleOpenTreasureSection = (section: TreasureSection) => {
    setTreasureSection(section);
    handleNavigate('treasures');
  };

  const handleOpenQuotes = () => {
    setSettingsInitialSubTab('showcase');
    setSettingsShowcaseFocus('quotes');
    handleNavigate('settings', { preserveSettingsTab: true });
  };

  const handleOpenResetCenter = () => {
    setSettingsInitialSubTab('backup');
    handleNavigate('settings', { preserveSettingsTab: true });
  };

  const handleOpenOwnerStudio = () => {
    setSettingsInitialSubTab('owner');
    handleNavigate('settings', { preserveSettingsTab: true });
  };

  const handleOpenFullRatings = () => {
    setSettingsInitialSubTab('showcase');
    setSettingsShowcaseFocus('ratings');
    handleNavigate('settings', { preserveSettingsTab: true });
  };

  const handleOpenNotificationSettings = () => {
    setSettingsInitialSubTab('reminders');
    handleNavigate('settings', { preserveSettingsTab: true });
  };

  const handleOpenPromoStudio = () => {
    setSettingsInitialSubTab('showcase');
    setSettingsShowcaseFocus('promo');
    handleNavigate('settings', { preserveSettingsTab: true });
  };

  const handleExecuteCompanionAction = (target: CompanionActionTarget) => {
    setActiveCompanionBanner(null);
    switch (target) {
      case 'prayers':
        handleNavigate('prayers');
        break;
      case 'adhkar-morning':
        handleOpenAdhkarCategory('morning');
        break;
      case 'adhkar-evening':
        handleOpenAdhkarCategory('evening');
        break;
      case 'adhkar-sleep':
        handleOpenAdhkarCategory('sleep');
        break;
      case 'quran-kahf':
        handleOpenSurah(18);
        break;
      case 'quran':
        handleNavigate('quran');
        break;
      case 'tasbih':
        handleNavigate('tasbih');
        break;
      case 'hijri':
        handleOpenTreasureSection('hijri');
        break;
      case 'settings':
        handleOpenNotificationSettings();
        break;
    }
  };

  const handleEnableAllNotifications = async () => {
    await primeAdhanAudio();

    let perm = getBrowserNotificationPermission();
    if (perm !== 'granted') {
      perm = await requestBrowserNotificationPermission();
    }
    setNotificationPermission(perm);

    // Activate all companion reminders cleanly inside the app regardless of OS permission
    setRemindersEnabled(true);
    writeStorage('alhamdulillah_reminders_enabled', true);
    setSalawatEnabled(true);
    writeStorage('alhamdulillah_salawat_enabled', true);
    handleUpdateWirdSettings({ enabled: true });
    handleUpdateCompanionSettings({
      adhkarPushEnabled: true,
      fridayKahfReminderEnabled: true,
      whiteDaysAndFastingEnabled: true,
      sleepAndWitrReminderEnabled: true,
      ongoingPrayerNotificationEnabled: true,
      permissionBannerDismissed: false,
    });

    if (perm !== 'granted') {
      syncSettingsPatch({ remindersEnabled: true });
      const addr = formatPersonalAddress(companionSettings.preferredName);
      setActiveCompanionBanner({
        title: 'تم تفعيل التنبيهات داخل التطبيق',
        body: `${
          addr ? `${addr}، ` : ''
        }للحصول على إشعارات الشاشة المغلقة أيضاً، يرجى السماح بالإشعارات من إعدادات المتصفح بجانب شريط العنوان.`,
        actionLabel: 'فتح إعدادات التذكيرات',
        actionTarget: 'settings',
      });
      return;
    }

    const tokenRes = await acquireFcmToken();
    if (tokenRes.token) {
      setFcmToken(tokenRes.token);
      writeStorage('alhamdulillah_fcm_token', tokenRes.token);
    }

    const wpSub = await subscribeStandardWebPush();
    if (wpSub) {
      setWebPushSubscription(wpSub);
    }

    setPrayerNotificationsEnabled(true);
    writeStorage('alhamdulillah_prayer_notif_enabled', true);
    syncSettingsPatch({
      prayerNotificationsEnabled: true,
      remindersEnabled: true,
    });

    const addr = formatPersonalAddress(companionSettings.preferredName);
    const title = addr ? `أهلاً بك ${addr} في رفيقك اليومي` : 'تم تفعيل جميع التذكيرات بنجاح';
    const body =
      'سنذكّرك بإذن الله بالصلوات والاستعداد لها والأذكار والورد وسورة الكهف والأيام البيض حتى والشاشة مغلقة.';

    setActiveCompanionBanner({
      title,
      body,
      actionLabel: 'مراجعة مواقيت اليوم',
      actionTarget: 'prayers',
    });

    await showLocalPrayerNotification(title, body, `welcome-all-${Date.now()}`, {
      url: '/?tab=home',
      targetTab: 'home',
    });
    await showOngoingPrayerNotification({
      prayerNameAr: nextPrayer.next.nameAr,
      formattedTime: nextPrayer.next.formattedTime,
      remainingSeconds: nextPrayer.remainingSeconds,
      cityNameAr: city.nameAr,
    });
  };

  const handleDismissFirstOpenSetup = () => {
    setFirstOpenSetupOpen(false);
    try {
      sessionStorage.setItem('alhamdulillah_signin_prompt_dismissed', '1');
      localStorage.setItem('alhamdulillah_onboarding_done_v1', '1');
    } catch {
      // ignore
    }
  };

  const handleFirstOpenRequestNotifications = async (): Promise<
    NotificationPermission | 'unsupported'
  > => {
    await primeAdhanAudio();
    let perm = getBrowserNotificationPermission();
    if (perm !== 'granted') {
      perm = await requestBrowserNotificationPermission();
    }
    setNotificationPermission(perm);
    if (perm === 'granted') {
      const tokenRes = await acquireFcmToken();
      if (tokenRes.token) {
        setFcmToken(tokenRes.token);
        writeStorage('alhamdulillah_fcm_token', tokenRes.token);
      }
      const wpSub = await subscribeStandardWebPush();
      if (wpSub) {
        setWebPushSubscription(wpSub);
      }
      setPrayerNotificationsEnabled(true);
      writeStorage('alhamdulillah_prayer_notif_enabled', true);
      syncSettingsPatch({ prayerNotificationsEnabled: true });
      if (companionSettings.ongoingPrayerNotificationEnabled) {
        await showOngoingPrayerNotification({
          prayerNameAr: nextPrayer.next.nameAr,
          formattedTime: nextPrayer.next.formattedTime,
          remainingSeconds: nextPrayer.remainingSeconds,
          cityNameAr: city.nameAr,
        });
      }
    }
    return perm;
  };

  const handleFirstOpenEnableAudioAndTimes = async () => {
    await primeAdhanAudio();
    setAdhanChimeEnabled(true);
    writeStorage('alhamdulillah_adhan_chime_enabled', true);
    setRemindersEnabled(true);
    writeStorage('alhamdulillah_reminders_enabled', true);
    setSalawatEnabled(true);
    writeStorage('alhamdulillah_salawat_enabled', true);
    handleUpdateWirdSettings({ enabled: true });
    handleUpdateCompanionSettings({
      adhkarPushEnabled: true,
      fridayKahfReminderEnabled: true,
      whiteDaysAndFastingEnabled: true,
      sleepAndWitrReminderEnabled: true,
      permissionBannerDismissed: false,
    });
    syncSettingsPatch({ adhanChimeEnabled: true, remindersEnabled: true });
  };

  const handleFirstOpenEnableAll = async () => {
    await handleFirstOpenEnableAudioAndTimes();
    await handleEnableAllNotifications();
    await handleAutoDetectLocation();
    try {
      localStorage.setItem('alhamdulillah_onboarding_done_v1', '1');
    } catch {
      // ignore
    }
  };

  const handleSendSampleNotification = async () => {
    await primeAdhanAudio();
    let perm = getBrowserNotificationPermission();
    if (perm === 'default') {
      perm = await requestBrowserNotificationPermission();
    }
    setNotificationPermission(perm);

    const addr = formatPersonalAddress(companionSettings.preferredName);
    const title = addr ? `رسالة اطمئنان ${addr} من الحمدلله` : 'تذكير لطيف من تطبيق الحمدلله';
    const body = `الصلاة القادمة: ${nextPrayer.next.nameAr} (${nextPrayer.next.formattedTime}) · ألا بذكر الله تطمئن القلوب.`;

    setActiveCompanionBanner({
      title,
      body,
      actionLabel: 'افتح المواقيت',
      actionTarget: 'prayers',
    });

    if (perm === 'granted') {
      await showLocalPrayerNotification(title, body, `companion-sample-${Date.now()}`, {
        url: '/?tab=prayers',
        targetTab: 'prayers',
      });
    }
  };

  const handlePreviewPrePrayerNotification = async () => {
    unlockArabicSpeech();
    await primeAdhanAudio();
    const lead = companionSettings.prePrayerReminderMinutes > 0 ? companionSettings.prePrayerReminderMinutes : 10;
    const addr = formatPersonalAddress(companionSettings.preferredName);
    const addrPrefix = addr ? `${addr}، ` : '';
    const title = `اقتربت صلاة ${nextPrayer.next.nameAr}`;
    const body = `${addrPrefix}تبقّى ${toArabicIndicDigits(lead)} دقائق على الأذان (${nextPrayer.next.formattedTime}) · استعد للوضوء والخشوع.`;

    setActiveCompanionBanner({
      title,
      body,
      actionLabel: 'عرض المواقيت',
      actionTarget: 'prayers',
    });

    speakArabicAnnouncement(
      `اقتربت صلاة ${nextPrayer.next.nameAr}، تبقّى ${toArabicIndicDigits(lead)} دقائق على الأذان`,
      { prefixChime: true, voiceName: 'Charon' }
    );

    if (getBrowserNotificationPermission() === 'granted') {
      await showLocalPrayerNotification(title, body, `pre-prayer-preview-${Date.now()}`, {
        url: '/?tab=prayers',
        targetTab: 'prayers',
        prayerKey: `pre-${nextPrayer.next.key}`,
        autoPlayType: 'pre-prayer',
        title,
        body,
        requireInteraction: true,
      });
    }
  };

  const handlePreviewDhikrNotification = async () => {
    unlockArabicSpeech();
    await primeAdhanAudio();
    let perm = getBrowserNotificationPermission();
    if (perm === 'default') {
      perm = await requestBrowserNotificationPermission();
      setNotificationPermission(perm);
    }
    triggerSalawatReminder(true, true);
  };

  const handlePinOngoingPrayerNotification = async () => {
    let perm = getBrowserNotificationPermission();
    if (perm !== 'granted') {
      perm = await requestBrowserNotificationPermission();
      setNotificationPermission(perm);
    }
    if (perm !== 'granted') return;

    if (!prayerNotificationsEnabled) {
      setPrayerNotificationsEnabled(true);
      writeStorage('alhamdulillah_prayer_notif_enabled', true);
      syncSettingsPatch({ prayerNotificationsEnabled: true });
    }
    handleUpdateCompanionSettings({ ongoingPrayerNotificationEnabled: true });
    await showOngoingPrayerNotification({
      prayerNameAr: nextPrayer.next.nameAr,
      formattedTime: nextPrayer.next.formattedTime,
      remainingSeconds: nextPrayer.remainingSeconds,
      cityNameAr: city.nameAr,
    });
  };

  const handleToggleOngoingPrayerNotification = async () => {
    if (companionSettings.ongoingPrayerNotificationEnabled) {
      handleUpdateCompanionSettings({ ongoingPrayerNotificationEnabled: false });
      await clearOngoingPrayerNotification();
      return;
    }
    await handlePinOngoingPrayerNotification();
  };

  // Load reciters/stations catalogs & cached offline audio index
  const refreshAudioCache = useCallback(async () => {
    const urls = await listCachedAudioUrls();
    setCachedAudioSet(new Set(urls));
  }, []);

  useEffect(() => {
    refreshAudioCache();
    fetchAllQuranReciters().then((all) => setRecitersCatalog(all)).catch(() => {});
    fetchAllRadioStations().then((all) => setRadioStations(all)).catch(() => {});
    const onFocus = () => {
      refreshAudioCache();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshAudioCache]);

  const selectedRadioStation = useMemo(
    () => radioStations.find((s) => s.id === radioStationId) ?? radioStations[0],
    [radioStations, radioStationId]
  );

  const radioSurahMeta = useMemo(
    () => SURAHS_META.find((s) => s.number === radioSurahNumber) ?? SURAHS_META[0],
    [radioSurahNumber]
  );

  const currentRadioSourceUrl = useMemo(() => {
    if (radioMode === 'live') {
      return selectedRadioStation.streamUrl;
    }
    return getSurahAudioUrl(radioSurahNumber, radioReciter);
  }, [radioMode, selectedRadioStation, radioSurahNumber, radioReciter]);

  const isCurrentRadioTrackCached =
    radioMode === 'continuous' && cachedAudioSet.has(currentRadioSourceUrl);

  const anyCachedOfflinePair = useMemo(
    () => findCachedReciterWithSurahs(recitersCatalog, cachedAudioSet, radioReciter.id),
    [recitersCatalog, cachedAudioSet, radioReciter.id]
  );

  const radioDisplayTitle =
    radioMode === 'continuous' ? `سورة ${radioSurahMeta.name}` : selectedRadioStation.nameAr;
  const radioDisplaySubtitle =
    radioMode === 'continuous' ? radioReciter.nameAr : 'بث إذاعي مباشر · ٢٤ ساعة';

  // Sync audio element volume
  useEffect(() => {
    if (radioAudioRef.current) {
      radioAudioRef.current.volume = radioVolume;
    }
  }, [radioVolume]);

  const pauseRadio = useCallback(() => {
    radioAutoPlayRef.current = false;
    if (radioAudioRef.current) {
      radioAudioRef.current.pause();
    }
    setRadioIsPlaying(false);
    setRadioIsLoading(false);
  }, []);

  const startRadioPlayback = useCallback(async () => {
    const audio = radioAudioRef.current;
    if (!audio) return;
    setRadioError(null);
    setRadioOpen(true);
    stopAdhanVoice();
    stopSalawatVoice();
    window.dispatchEvent(new Event('alhamdulillah:pause-quran-player'));

    if (!isOnline && radioMode === 'live') {
      setRadioIsLoading(false);
      setRadioIsPlaying(false);
      setRadioError(
        anyCachedOfflinePair
          ? 'البث الإذاعي المباشر يتطلب اتصالاً بالإنترنت. اضغط على زر الانتقال للتلاوات المحفوظة للاستماع بدون نت.'
          : 'البث الإذاعي المباشر يتطلب اتصالاً بالإنترنت. يمكنك حفظ باقات من وضع «راديو القارئ المتواصل» للعمل بدون نت.'
      );
      return;
    }

    if (!isOnline && radioMode === 'continuous' && !cachedAudioSet.has(currentRadioSourceUrl)) {
      if (anyCachedOfflinePair) {
        radioAutoPlayRef.current = true;
        if (anyCachedOfflinePair.reciter.id !== radioReciter.id) {
          setRadioReciter(anyCachedOfflinePair.reciter);
          writeStorage('alhamdulillah_radio_reciter', anyCachedOfflinePair.reciter);
        }
        const firstCached = anyCachedOfflinePair.surahs[0];
        setRadioSurahNumber(firstCached);
        writeStorage('alhamdulillah_radio_surah', firstCached);
        return;
      }
      setRadioIsLoading(false);
      setRadioIsPlaying(false);
      setRadioError(
        'لا توجد مقاطع صوتية محفوظة على جهازك بعد. عند عودة الإنترنت، حمّل أي سورة أو باقة للراديو لتعمل بدون نت.'
      );
      return;
    }

    try {
      setRadioIsLoading(true);
      await audio.play();
      setRadioIsPlaying(true);
      setRadioIsLoading(false);
    } catch {
      setRadioIsLoading(false);
      setRadioIsPlaying(false);
      setRadioError('تعذر بدء تشغيل البث الصوتي حالياً. تأكد من الاتصال أو جرّب قارئاً آخر.');
    }
  }, [isOnline, radioMode, anyCachedOfflinePair, cachedAudioSet, currentRadioSourceUrl, radioReciter.id]);

  // Reload radio source cleanly when URL changes
  useEffect(() => {
    const audio = radioAudioRef.current;
    if (!audio) return;
    const shouldPlay = radioAutoPlayRef.current;
    radioAutoPlayRef.current = false;

    audio.pause();
    audio.load();
    setRadioIsPlaying(false);
    setRadioIsLoading(false);

    if (shouldPlay) {
      setRadioOpen(true);
      stopAdhanVoice();
      stopSalawatVoice();
      window.dispatchEvent(new Event('alhamdulillah:pause-quran-player'));
      setRadioIsLoading(true);
      audio
        .play()
        .then(() => {
          setRadioIsPlaying(true);
          setRadioIsLoading(false);
        })
        .catch(() => {
          setRadioIsPlaying(false);
          setRadioIsLoading(false);
          setRadioError('تعذر تشغيل هذا المقطع الصوتي حالياً.');
        });
    }
  }, [currentRadioSourceUrl]);

  const handleToggleRadioPlay = useCallback(() => {
    if (radioIsPlaying) {
      pauseRadio();
    } else {
      startRadioPlayback();
    }
  }, [radioIsPlaying, pauseRadio, startRadioPlayback]);

  const handleRadioStepSurah = useCallback(
    (direction: 1 | -1, autoPlay = true) => {
      if (radioMode !== 'continuous') return;
      const queue = getReciterPlayableSurahs(radioReciter, cachedAudioSet, !isOnline);
      const effectiveQueue =
        queue.length > 0
          ? queue
          : isOnline
          ? getReciterPlayableSurahs(radioReciter, cachedAudioSet, false)
          : [];
      if (effectiveQueue.length === 0) {
        if (anyCachedOfflinePair && !isOnline) {
          radioAutoPlayRef.current = autoPlay;
          setRadioReciter(anyCachedOfflinePair.reciter);
          writeStorage('alhamdulillah_radio_reciter', anyCachedOfflinePair.reciter);
          setRadioSurahNumber(anyCachedOfflinePair.surahs[0]);
          writeStorage('alhamdulillah_radio_surah', anyCachedOfflinePair.surahs[0]);
        } else {
          pauseRadio();
          setRadioError('لا توجد سور محفوظة لهذا القارئ للتشغيل بدون نت.');
        }
        return;
      }

      const nextNum = pickNextRadioSurah(effectiveQueue, radioSurahNumber, radioShuffle, direction);
      if (!nextNum) return;
      if (nextNum === radioSurahNumber && radioAudioRef.current) {
        radioAudioRef.current.currentTime = 0;
        if (autoPlay) {
          radioAudioRef.current.play().catch(() => {});
        }
        return;
      }

      if (autoPlay || radioIsPlaying) {
        radioAutoPlayRef.current = true;
      }
      setRadioError(null);
      setRadioSurahNumber(nextNum);
      writeStorage('alhamdulillah_radio_surah', nextNum);
    },
    [
      radioMode,
      radioReciter,
      cachedAudioSet,
      isOnline,
      anyCachedOfflinePair,
      radioSurahNumber,
      radioShuffle,
      radioIsPlaying,
      pauseRadio,
    ]
  );

  const handleChangeRadioMode = (nextMode: RadioMode) => {
    if (nextMode === radioMode) return;
    if (radioIsPlaying) {
      radioAutoPlayRef.current = true;
    }
    setRadioError(null);
    setRadioMode(nextMode);
    writeStorage('alhamdulillah_radio_mode', nextMode);
  };

  const handleSelectRadioReciter = (reciter: ReciterInfo, autoPlay = false) => {
    const keepPlaying = autoPlay || radioIsPlaying;
    const playableOffline = !isOnline
      ? getReciterPlayableSurahs(reciter, cachedAudioSet, true)
      : [];

    let targetSurah = radioSurahNumber;
    if (!isOnline && playableOffline.length > 0 && !playableOffline.includes(targetSurah)) {
      targetSurah = playableOffline[0];
    } else if (!isSurahAvailableForReciter(targetSurah, reciter)) {
      targetSurah = getFirstAvailableSurahForReciter(reciter);
    }

    const nextUrl = getSurahAudioUrl(targetSurah, reciter);
    const sourceChanges = radioMode !== 'continuous' || nextUrl !== currentRadioSourceUrl;

    setRadioError(null);
    setRadioMode('continuous');
    writeStorage('alhamdulillah_radio_mode', 'continuous');
    setRadioReciter(reciter);
    writeStorage('alhamdulillah_radio_reciter', reciter);
    setRadioSurahNumber(targetSurah);
    writeStorage('alhamdulillah_radio_surah', targetSurah);

    if (keepPlaying) {
      setRadioOpen(true);
      if (sourceChanges) {
        radioAutoPlayRef.current = true;
      } else {
        startRadioPlayback();
      }
    }
  };

  const handleSelectRadioSurahAndPlay = (surahNum: number) => {
    setRadioError(null);
    setRadioMode('continuous');
    writeStorage('alhamdulillah_radio_mode', 'continuous');
    setRadioOpen(true);
    if (surahNum === radioSurahNumber) {
      startRadioPlayback();
      return;
    }
    radioAutoPlayRef.current = true;
    setRadioSurahNumber(surahNum);
    writeStorage('alhamdulillah_radio_surah', surahNum);
  };

  const handleSelectRadioStation = (station: RadioStation, autoPlay = false) => {
    const keepPlaying = autoPlay || radioIsPlaying;
    const sourceChanges = radioMode !== 'live' || station.streamUrl !== currentRadioSourceUrl;
    setRadioError(null);
    setRadioMode('live');
    writeStorage('alhamdulillah_radio_mode', 'live');
    setRadioStationId(station.id);
    writeStorage('alhamdulillah_radio_station_id', station.id);

    if (keepPlaying) {
      if (!isOnline) {
        setRadioIsPlaying(false);
        setRadioError('البث الإذاعي المباشر يتطلب اتصالاً بالإنترنت.');
        return;
      }
      setRadioOpen(true);
      if (sourceChanges) {
        radioAutoPlayRef.current = true;
      } else {
        startRadioPlayback();
      }
    }
  };

  const cairoStation = useMemo(
    () =>
      radioStations.find((s) => s.id === 'radio-egypt-cairo') ??
      CURATED_RADIO_STATIONS.find((s) => s.id === 'radio-egypt-cairo') ??
      radioStations[0],
    [radioStations]
  );

  const cairoRadioPlaying =
    radioIsPlaying && radioMode === 'live' && selectedRadioStation.id === cairoStation.id;

  const handlePlayEgyptCairoRadio = () => {
    if (cairoRadioPlaying) {
      pauseRadio();
      return;
    }
    stopAdhanVoice();
    stopSalawatVoice();
    if (!isOnline) {
      setRadioError('البث الإذاعي المباشر للإذاعة المصرية يتطلب اتصالاً بالإنترنت.');
      setRadioOpen(true);
      handleNavigate('radio');
      return;
    }
    handleSelectRadioStation(cairoStation, true);
  };

  const handleSwitchToOfflineReadyRadio = () => {
    if (!anyCachedOfflinePair) return;
    setRadioError(null);
    setRadioMode('continuous');
    writeStorage('alhamdulillah_radio_mode', 'continuous');
    setRadioReciter(anyCachedOfflinePair.reciter);
    writeStorage('alhamdulillah_radio_reciter', anyCachedOfflinePair.reciter);
    const surah = anyCachedOfflinePair.surahs[0];
    setRadioSurahNumber(surah);
    writeStorage('alhamdulillah_radio_surah', surah);
    setRadioOpen(true);
    radioAutoPlayRef.current = true;
  };

  // Device-only local reset handler (preserves Firestore cloud backups & reviews)
  const handleResetAppSection = useCallback(
    async (scope: ResetScopeId) => {
      await clearLocalSectionData(scope);

      if (scope === 'appearance' || scope === 'all') {
        setIsDark(true);
        setEffectsSettings(DEFAULT_APP_EFFECTS);
        saveAppEffectsSettings(DEFAULT_APP_EFFECTS);
        setLiveFontNonce((n) => n + 1);
      }

      if (scope === 'prayers' || scope === 'all') {
        stopAdhanVoice();
        const fallbackCity = CITIES[0];
        setCity(fallbackCity);
        setMethodId(fallbackCity.defaultMethod);
        setAsrSchool('Standard');
        setPrayerOffsets(savePrayerOffsets({}));
        setPrayerNotificationsEnabled(false);
        setAdhanChimeEnabled(true);
        setAdhanVoiceId(ADHAN_VOICES[0].id);
        setCompletedPrayers({});
        setQadaState(DEFAULT_QADA_STATE);
        setActivePrayerBanner(null);
      }

      if (scope === 'quran' || scope === 'all') {
        setBookmark(null);
        setSelectedSurah(1);
        setKhatmaDays(30);
        setKhatmaPagesRead(0);
        setWirdSettings(DEFAULT_WIRD_SETTINGS);
        setWirdBannerVisible(false);
        setQuranResetVersion((v) => v + 1);
        setLiveFontNonce((n) => n + 1);
      }

      if (scope === 'adhkar' || scope === 'all') {
        stopSalawatVoice();
        setAdhkarCounts({});
        setCustomAdhkar([]);
        setRemindersEnabled(true);
        setActiveReminder(null);
        setSalawatEnabled(true);
        setSalawatIntervalMinutes(30);
        setSalawatSoundEnabled(true);
        setSalawatVoiceId(SALAWAT_VOICES[0].id);
        setTodaySalawatCount(0);
        setActiveSalawatReminder(null);
        setSunnahCompleted({});
      }

      if (scope === 'tasbih' || scope === 'all') {
        setTotalTasbihCount(0);
        setTodayTasbihCount(0);
        setTasbihResetVersion((v) => v + 1);
      }

      if (scope === 'radio' || scope === 'all') {
        pauseRadio();
        setRadioError(null);
        setRadioMode('continuous');
        setRadioReciter(
          CURATED_RECITERS.find((r) => r.id === DEFAULT_RECITER_ID) ?? CURATED_RECITERS[0]
        );
        setRadioSurahNumber(1);
        setRadioStationId(CURATED_RADIO_STATIONS[0].id);
        setRadioShuffle(false);
        setRadioVolume(0.85);
      }

      if (scope === 'cache' || scope === 'all') {
        await refreshAudioCache();
      }

      if (scope === 'all') {
        setCompanionSettings(DEFAULT_COMPANION_SETTINGS);
        saveCompanionSettings(DEFAULT_COMPANION_SETTINGS);
        setActiveCompanionBanner(null);
      }
    },
    [pauseRadio, refreshAudioCache]
  );

  const liveFeatureStatus = useMemo<LiveAppFeatureStatus>(() => {
    void liveFontNonce;
    void quranResetVersion;
    const fontType = loadQuranFontType();
    const tagsCount = loadMushafTags().length;
    const adhanName =
      ADHAN_VOICES.find((v) => v.id === adhanVoiceId)?.nameAr ?? ADHAN_VOICES[0].nameAr;

    return {
      fontTypeLabel: fontType === 'uthmani' ? 'العثماني' : 'الافتراضي',
      mushafTagsCount: tagsCount,
      khatmaPagesRead,
      cityNameAr: city.nameAr,
      adhanVoiceName: adhanName,
      cachedAudioCount: cachedAudioSet.size,
      todaySalawatCount,
      totalTasbihCount,
      isDark,
      warmEyeComfort: Boolean(effectsSettings.warmEyeComfort),
    };
  }, [
    liveFontNonce,
    quranResetVersion,
    adhanVoiceId,
    khatmaPagesRead,
    city.nameAr,
    cachedAudioSet.size,
    todaySalawatCount,
    totalTasbihCount,
    isDark,
    effectsSettings.warmEyeComfort,
  ]);

  // Media Session API for lock-screen & background notification controls
  const mediaHandlersRef = useRef({
    play: startRadioPlayback,
    pause: pauseRadio,
    next: () => handleRadioStepSurah(1, true),
    prev: () => handleRadioStepSurah(-1, true),
  });
  useEffect(() => {
    mediaHandlersRef.current = {
      play: startRadioPlayback,
      pause: pauseRadio,
      next: () => handleRadioStepSurah(1, true),
      prev: () => handleRadioStepSurah(-1, true),
    };
  }, [startRadioPlayback, pauseRadio, handleRadioStepSurah]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      if ('MediaMetadata' in window) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: radioDisplayTitle,
          artist: radioDisplaySubtitle,
          album: 'راديو القرآن الكريم · الحمدلله',
        });
      }
      navigator.mediaSession.playbackState = radioIsPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => mediaHandlersRef.current.play());
      navigator.mediaSession.setActionHandler('pause', () => mediaHandlersRef.current.pause());
      navigator.mediaSession.setActionHandler(
        'nexttrack',
        radioMode === 'continuous' ? () => mediaHandlersRef.current.next() : null
      );
      navigator.mediaSession.setActionHandler(
        'previoustrack',
        radioMode === 'continuous' ? () => mediaHandlersRef.current.prev() : null
      );
    } catch {
      // ignore unsupported mediaSession platforms
    }
  }, [radioDisplayTitle, radioDisplaySubtitle, radioIsPlaying, radioMode]);

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden flex flex-col text-[#0E1D17] dark:text-[#EDF5F1] transition-colors ${
        effectsSettings.backdropPreset === 'calm_solid'
          ? 'bg-[#F2F6F4] dark:bg-[#042C24]'
          : 'bg-transparent'
      }`}
    >
      <AnimatedBackdrop
        preset={effectsSettings.backdropPreset}
        isDark={isDark}
        customWallpaper={effectsSettings.customWallpaper}
      />
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleNavigate}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenInbox={() => setInboxOpen(true)}
        unreadInboxCount={unreadInboxCount}
      />

      <main
        className={`relative z-10 flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 ${
          radioOpen ? 'pb-44 md:pb-28' : 'pb-24 md:pb-12'
        }`}
      >
        {!isOnline && (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 rounded-xl border border-[#0B5D47]/25 dark:border-[#2AD693]/25 bg-[#0B5D47]/10 dark:bg-[#2AD693]/10 px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-[#0B5D47] dark:text-[#2AD693]"
          >
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              وضع عدم الاتصال — القرآن والأذكار والمواقيت والقبلة والتلاوات المحفوظة تعمل بالكامل بدون نت
            </span>
          </div>
        )}

        {appUpdateNotice && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-3 md:top-[72px] left-3 right-3 z-[70] pointer-events-none flex justify-center"
          >
            <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-[#B78428]/45 dark:border-[#D4AF5A]/55 bg-white/95 dark:bg-[#052B23]/95 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3 shadow-xl shadow-black/25">
              <div className="flex items-center gap-2.5 min-w-0 text-xs sm:text-sm font-semibold text-[#0B5D47] dark:text-[#FFF3CD]">
                <RefreshCw className="w-4 h-4 text-[#B78428] dark:text-[#E7C97E] shrink-0" aria-hidden="true" />
                <span>{appUpdateNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setAppUpdateNotice(null)}
                aria-label="إغلاق إشعار التحديث"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#495E55] dark:text-[#E7C97E] hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {cloudRestoreNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mb-6 rounded-2xl border border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0 text-xs sm:text-sm font-semibold text-[#0B5D47] dark:text-[#2AD693]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{cloudRestoreNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setCloudRestoreNotice(null)}
              aria-label="إغلاق إشعار الاسترجاع"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#0B5D47] dark:text-[#2AD693] hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
        {(activePrayerBanner ||
          activeCompanionBanner ||
          wirdBannerVisible) && (
          <div
            aria-label="التنبيهات النشطة"
            className="fixed top-3 md:top-[72px] left-3 right-3 z-50 pointer-events-none flex flex-col items-center gap-2"
          >
            {activePrayerBanner && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[#0B5D47]/40 dark:border-[#2AD693]/40 bg-white/95 dark:bg-[#0D1E18]/95 backdrop-blur-md px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xl shadow-[#0E1D17]/10 dark:shadow-black/45"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 flex items-center justify-center text-[#0B5D47] dark:text-[#2AD693] shrink-0">
                    <Bell className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-amiri text-lg font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                      {activePrayerBanner.title}
                    </p>
                    <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                      {activePrayerBanner.body}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {adhanPlaying && (
                    <button
                      type="button"
                      onClick={() => stopAdhanVoice()}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>إيقاف صوت الأذان</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      stopAdhanVoice();
                      setActivePrayerBanner(null);
                    }}
                    aria-label="إغلاق التنبيه"
                    className="w-10 h-10 min-h-[42px] min-w-[42px] rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {activeCompanionBanner && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-[#B78428]/45 dark:border-[#E3BF73]/45 bg-white/95 dark:bg-[#0D1E18]/95 backdrop-blur-md px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xl shadow-[#0E1D17]/10 dark:shadow-black/45"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#B78428]/15 dark:bg-[#E3BF73]/16 flex items-center justify-center text-[#996B1D] dark:text-[#E3BF73] shrink-0">
                    <Heart className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-amiri text-lg font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                      {activeCompanionBanner.title}
                    </p>
                    <p className="text-xs text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                      {activeCompanionBanner.body}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {activeCompanionBanner.actionLabel && activeCompanionBanner.actionTarget && (
                    <button
                      type="button"
                      onClick={() => handleExecuteCompanionAction(activeCompanionBanner.actionTarget!)}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#2AD693] dark:hover:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold whitespace-nowrap"
                    >
                      {activeCompanionBanner.actionLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveCompanionBanner(null)}
                    aria-label="إغلاق التذكير الشخصي"
                    className="w-10 h-10 min-h-[42px] min-w-[42px] rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {wirdBannerVisible && (
              <div className="pointer-events-auto w-full max-w-2xl">
                <WirdReminderBanner
                  visible={wirdBannerVisible}
                  dailyPagesTarget={wirdSettings.dailyPagesTarget}
                  streakDays={wirdSettings.streakDays}
                  onStartReading={() => {
                    setWirdBannerVisible(false);
                    handleNavigate('quran');
                  }}
                  onCompleteWird={handleCompleteTodayWird}
                  onDismiss={() => setWirdBannerVisible(false)}
                />
              </div>
            )}
          </div>
        )}

        {activeTab !== 'home' && (() => {
          const orientationMap: Record<
            Exclude<AppTab, 'home'>,
            { title: string; relatedTab: AppTab; relatedLabel: string }
          > = {
            prayers: { title: 'مواقيت الصلاة والأذان والقضاء', relatedTab: 'qibla', relatedLabel: 'اتجاه القبلة' },
            quran: { title: 'القرآن الكريم والتفسير', relatedTab: 'treasures', relatedLabel: 'الواحة والتقويم' },
            radio: { title: 'إذاعة القرآن والقاهرة', relatedTab: 'quran', relatedLabel: 'المصحف' },
            adhkar: { title: 'الأذكار وحصن المسلم', relatedTab: 'tasbih', relatedLabel: 'المسبحة' },
            tasbih: { title: 'المسبحة الإلكترونية', relatedTab: 'adhkar', relatedLabel: 'الأذكار' },
            quiz: { title: 'المسابقة الإسلامية', relatedTab: 'treasures', relatedLabel: 'الواحة وقصص الأنبياء' },
            ai_scholar: { title: 'العالم الديني الذكي السريع', relatedTab: 'quiz', relatedLabel: 'المسابقة الإسلامية' },
            qibla: { title: 'اتجاه القبلة', relatedTab: 'prayers', relatedLabel: 'المواقيت' },
            treasures: { title: 'واحة الإيمان والتقويم الهجري', relatedTab: 'quran', relatedLabel: 'المصحف' },
            settings: { title: 'إعدادات التطبيق', relatedTab: 'prayers', relatedLabel: 'المواقيت' },
          };
          const currentOrientation = orientationMap[activeTab];
          return (
            <nav
              aria-label="شريط التوجيه السريع"
              className="mb-5 rounded-2xl glass-surface border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => handleNavigate('home')}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#254439] hover:border-[#0B5D47] dark:hover:border-[#2AD693] text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>القائمة الرئيسية</span>
                </button>
                <span aria-hidden="true" className="text-[#B78428] dark:text-[#E3BF73] text-xs">
                  /
                </span>
                <span className="text-xs sm:text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                  {currentOrientation.title}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleNavigate(currentOrientation.relatedTab)}
                  className="min-h-[36px] px-3 py-1 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#495E55] dark:text-[#93ACA1] hover:text-[#0B5D47] dark:hover:text-[#2AD693] whitespace-nowrap"
                >
                  {currentOrientation.relatedLabel}
                </button>
                {activeTab !== 'settings' && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('settings')}
                    aria-label="فتح الإعدادات"
                    className="min-h-[36px] px-3 py-1 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#495E55] dark:text-[#93ACA1] hover:text-[#0B5D47] dark:hover:text-[#2AD693] inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">الإعدادات</span>
                  </button>
                )}
              </div>
            </nav>
          );
        })()}

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={effectsSettings.pageTransitionEnabled ? { opacity: 0, y: 14, scale: 0.985 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={effectsSettings.pageTransitionEnabled ? { opacity: 0, y: -8, scale: 0.985 } : undefined}
            transition={{
              duration: effectsSettings.pageTransitionEnabled ? 0.2 : 0,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            {activeTab === 'home' && (
              <HomeView
                city={city}
                onAutoDetectLocation={handleAutoDetectLocation}
                dates={dates}
                prayerItems={prayerItems}
                nextPrayer={nextPrayer}
                completedPrayers={completedPrayers}
                onTogglePrayerComplete={handleTogglePrayerComplete}
                onNavigate={handleNavigate}
                onOpenAdhkarCategory={handleOpenAdhkarCategory}
                onOpenTreasureSection={handleOpenTreasureSection}
                onOpenSurah={handleOpenSurah}
                bookmark={bookmark}
                totalTasbihCount={totalTasbihCount}
                todayTasbihCount={todayTasbihCount}
                completedAdhkarCount={completedAdhkarCount}
                totalAdhkarCount={allAdhkarItems.length}
                khatmaPagesRead={khatmaPagesRead}
                wirdCompletedToday={wirdSettings.lastCompletedDateKey === dates.dateKey}
                wirdStreakDays={wirdSettings.streakDays}
                prayerNotificationsEnabled={prayerNotificationsEnabled && notificationPermission === 'granted'}
                isDark={isDark}
                onToggleTheme={handleToggleTheme}
                user={user}
                authReady={authReady}
                onSignIn={handleSignIn}
                onSignOut={handleSignOut}
                radioIsPlaying={radioIsPlaying}
                radioTitle={radioDisplayTitle}
                radioSubtitle={radioDisplaySubtitle}
                radioOfflineCount={cachedAudioSet.size}
                onToggleRadioPlay={handleToggleRadioPlay}
                onPlayCairoRadio={handlePlayEgyptCairoRadio}
                cairoRadioPlaying={cairoRadioPlaying}
                weeklyWorshipData={weeklyWorshipData}
                weeklyLogsLoading={weeklyLogsLoading}
                todaySalawatCount={todaySalawatCount}
                onQuickSalawat={handleAcknowledgeSalawat}
                sunnahCompleted={sunnahCompleted}
                onToggleSunnah={handleToggleSunnah}
                onOpenQuotes={handleOpenQuotes}
                liveFeatureStatus={liveFeatureStatus}
                onOpenResetCenter={handleOpenResetCenter}
                onOpenFullRatings={handleOpenFullRatings}
                onOpenFullResetSheet={() => setFullResetSheetOpen(true)}
                onResetSection={handleResetAppSection}
                effectsSettings={effectsSettings}
                onUpdateEffectsSettings={handleUpdateEffectsSettings}
                qadaRemainingCount={getTotalRemainingQada(qadaState)}
                qadaCompletedTotal={qadaState.completedTotal}
                now={now}
                cityHours={cityHours}
                companionSettings={companionSettings}
                onUpdateCompanionSettings={handleUpdateCompanionSettings}
                notificationPermission={notificationPermission}
                onEnableAllNotifications={handleEnableAllNotifications}
                onSendSampleNotification={handleSendSampleNotification}
                onExecuteCompanionAction={handleExecuteCompanionAction}
                onOpenNotificationSettings={handleOpenNotificationSettings}
                onOpenFirstOpenSetup={() => setFirstOpenSetupOpen(true)}
                onOpenPromoStudio={handleOpenPromoStudio}
                onOpenOwnerStudio={handleOpenOwnerStudio}
                onSaveOwnerDhikrToPersonal={handleAddCustomDhikr}
                onOpenSearch={() => setSearchOpen(true)}
                onOpenInbox={() => setInboxOpen(true)}
                unreadInboxCount={unreadInboxCount}
                onCheckForUpdates={handleCheckForUpdates}
                checkingUpdates={checkingUpdates}
                homeBoard={homeBoard}
                onOpenCommunityChat={(spaceId) =>
                  setCommunityChatOpenReq({ spaceId, nonce: Date.now() })
                }
              />
            )}

            <Suspense
              fallback={
                <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] p-10 text-center text-sm font-medium text-[#495E55] dark:text-[#93ACA1]">
                  جاري تجهيز القسم...
                </div>
              }
            >
              {activeTab === 'prayers' && (
              <PrayerView
                city={city}
                onSelectCity={handleSelectCity}
                onAutoDetectLocation={handleAutoDetectLocation}
                methodId={methodId}
                onSelectMethod={handleSelectMethod}
                asrSchool={asrSchool}
                onSelectAsrSchool={handleSelectAsrSchool}
                prayerResult={prayerResult}
                prayerItems={prayerItems}
                nextPrayer={nextPrayer}
                dates={dates}
                completedPrayers={completedPrayers}
                onTogglePrayerComplete={handleTogglePrayerComplete}
                prayerNotificationsEnabled={prayerNotificationsEnabled}
                adhanChimeEnabled={adhanChimeEnabled}
                notificationPermission={notificationPermission}
                hasFcmToken={Boolean(fcmToken)}
                pushServerStatus={pushServerStatus}
                onTogglePrayerNotifications={handleTogglePrayerNotifications}
                onToggleAdhanChime={handleToggleAdhanChime}
                onTestPrayerNotification={handleTestPrayerNotification}
                adhanVoiceId={adhanVoiceId}
                onSelectAdhanVoice={handleSelectAdhanVoice}
                adhanPlaying={adhanPlaying}
                playingAdhanVoiceId={playingAdhanVoiceId}
                onPreviewAdhanVoice={handlePreviewAdhanVoice}
                onPreviewAdhanVoiceById={handlePreviewAdhanVoiceById}
                onStopAdhanVoice={() => stopAdhanVoice()}
                onResetPrayerSection={() => handleResetAppSection('prayers')}
                qadaState={qadaState}
                onChangeQadaState={handleChangeQadaState}
                companionSettings={companionSettings}
                onUpdateCompanionSettings={handleUpdateCompanionSettings}
                salawatEnabled={salawatEnabled}
                onToggleSalawat={handleToggleSalawat}
                salawatIntervalMinutes={salawatIntervalMinutes}
                onChangeSalawatInterval={handleChangeSalawatInterval}
                salawatSoundEnabled={salawatSoundEnabled}
                onToggleSalawatSound={handleToggleSalawatSound}
                onPreviewPrePrayerNotification={handlePreviewPrePrayerNotification}
                onPreviewDhikrNotification={handlePreviewDhikrNotification}
                prayerOffsets={prayerOffsets}
                onChangePrayerOffsets={handleChangePrayerOffsets}
              />
            )}

            {activeTab === 'quran' && (
              <QuranView
                selectedSurah={selectedSurah}
                onSelectSurah={setSelectedSurah}
                bookmark={bookmark}
                onSaveBookmark={handleSaveBookmark}
                onPauseRadio={pauseRadio}
                onAudioCacheChanged={refreshAudioCache}
                wirdSettings={wirdSettings}
                todayDateKey={dates.dateKey}
                onUpdateWirdSettings={handleUpdateWirdSettings}
                onCompleteTodayWird={handleCompleteTodayWird}
                onPreviewWirdReminder={() => {
                  setWirdBannerVisible(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onResetQuranSection={() => handleResetAppSection('quran')}
                quranResetVersion={quranResetVersion}
              />
            )}

            {activeTab === 'radio' && (
              <RadioView
                mode={radioMode}
                onChangeMode={handleChangeRadioMode}
                isOnline={isOnline}
                isPlaying={radioIsPlaying}
                isLoading={radioIsLoading}
                error={radioError}
                volume={radioVolume}
                onChangeVolume={(vol) => {
                  setRadioVolume(vol);
                  writeStorage('alhamdulillah_radio_volume', vol);
                }}
                shuffle={radioShuffle}
                onToggleShuffle={() => {
                  const next = !radioShuffle;
                  setRadioShuffle(next);
                  writeStorage('alhamdulillah_radio_shuffle', next);
                }}
                onTogglePlay={handleToggleRadioPlay}
                onNextSurah={() => handleRadioStepSurah(1, true)}
                onPrevSurah={() => handleRadioStepSurah(-1, true)}
                recitersCatalog={recitersCatalog}
                selectedReciter={radioReciter}
                selectedSurahNumber={radioSurahNumber}
                onSelectReciter={handleSelectRadioReciter}
                onSelectSurahAndPlay={handleSelectRadioSurahAndPlay}
                stations={radioStations}
                selectedStation={selectedRadioStation}
                onSelectStation={handleSelectRadioStation}
                cachedAudioSet={cachedAudioSet}
                onRefreshAudioCache={refreshAudioCache}
                hasAnyCachedOfflineSurahs={Boolean(anyCachedOfflinePair)}
                onSwitchToOfflineReady={handleSwitchToOfflineReadyRadio}
                onResetRadioSection={() => handleResetAppSection('radio')}
              />
            )}

            {activeTab === 'adhkar' && (
              <AdhkarView
                counts={adhkarCounts}
                onIncrement={handleIncrementAdhkar}
                onResetItem={handleResetAdhkarItem}
                onResetCategory={handleResetAdhkarCategory}
                initialCategory={adhkarCategory}
                remindersEnabled={remindersEnabled}
                onToggleReminders={handleToggleReminders}
                onPreviewReminder={(period) => setActiveReminder(period)}
                customAdhkar={customAdhkar}
                onAddCustomDhikr={handleAddCustomDhikr}
                onDeleteCustomDhikr={handleDeleteCustomDhikr}
                salawatEnabled={salawatEnabled}
                onToggleSalawat={handleToggleSalawat}
                salawatIntervalMinutes={salawatIntervalMinutes}
                onChangeSalawatInterval={handleChangeSalawatInterval}
                salawatSoundEnabled={salawatSoundEnabled}
                onToggleSalawatSound={handleToggleSalawatSound}
                salawatVoiceId={salawatVoiceId}
                onSelectSalawatVoice={handleSelectSalawatVoice}
                salawatAudioPlaying={salawatAudioPlaying}
                playingSalawatVoiceId={playingSalawatVoiceId}
                onPreviewSalawatVoiceById={handlePreviewSalawatVoiceById}
                onStopSalawatVoice={() => stopSalawatVoice()}
                onPreviewSalawat={() => triggerSalawatReminder(true, true)}
                todaySalawatCount={todaySalawatCount}
                onResetAdhkarSection={() => handleResetAppSection('adhkar')}
                companionSettings={companionSettings}
                onUpdateCompanionSettings={handleUpdateCompanionSettings}
                nextPrayerNameAr={nextPrayer.next.nameAr}
                nextPrayerFormattedTime={nextPrayer.next.formattedTime}
                onPreviewPrePrayerNotification={handlePreviewPrePrayerNotification}
              />
            )}

            {activeTab === 'tasbih' && (
              <TasbihView
                totalCount={totalTasbihCount}
                onIncrementTotal={handleIncrementTasbih}
                onResetTasbihSection={() => handleResetAppSection('tasbih')}
                tasbihResetVersion={tasbihResetVersion}
              />
            )}

            {activeTab === 'quiz' && <QuizView />}

            {activeTab === 'ai_scholar' && <IslamicAiView />}

            {activeTab === 'qibla' && (
              <QiblaView
                city={city}
                onSelectCity={handleSelectCity}
                onAutoDetectLocation={handleAutoDetectLocation}
              />
            )}

            {activeTab === 'treasures' && (
              <TreasuresView
                initialSection={treasureSection}
                khatmaDays={khatmaDays}
                onChangeKhatmaDays={handleChangeKhatmaDays}
                khatmaPagesRead={khatmaPagesRead}
                onUpdateKhatmaPages={handleUpdateKhatmaPages}
                wirdSettings={wirdSettings}
                todayDateKey={dates.dateKey}
                onUpdateWirdSettings={handleUpdateWirdSettings}
                onCompleteTodayWird={handleCompleteTodayWird}
                onPreviewWirdReminder={() => {
                  setWirdBannerVisible(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenMushafForWird={() => handleNavigate('quran')}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                effectsSettings={effectsSettings}
                onUpdateEffectsSettings={handleUpdateEffectsSettings}
                isDark={isDark}
                onToggleTheme={handleToggleTheme}
                city={city}
                onAutoDetectLocation={handleAutoDetectLocation}
                prayerNotificationsEnabled={prayerNotificationsEnabled}
                adhanChimeEnabled={adhanChimeEnabled}
                adhanVoiceId={adhanVoiceId}
                onTogglePrayerNotifications={handleTogglePrayerNotifications}
                onToggleAdhanChime={handleToggleAdhanChime}
                remindersEnabled={remindersEnabled}
                onToggleReminders={handleToggleReminders}
                salawatEnabled={salawatEnabled}
                onToggleSalawat={handleToggleSalawat}
                salawatIntervalMinutes={salawatIntervalMinutes}
                onChangeSalawatInterval={handleChangeSalawatInterval}
                salawatSoundEnabled={salawatSoundEnabled}
                onToggleSalawatSound={handleToggleSalawatSound}
                wirdSettings={wirdSettings}
                onUpdateWirdSettings={handleUpdateWirdSettings}
                cachedAudioCount={cachedAudioSet.size}
                user={user}
                authReady={authReady}
                onSignIn={handleSignIn}
                onSignOut={handleSignOut}
                onNavigate={handleNavigate}
                initialSubTab={settingsInitialSubTab}
                initialShowcaseFocus={settingsShowcaseFocus}
                liveFeatureStatus={liveFeatureStatus}
                onResetSection={handleResetAppSection}
                onOpenFullResetSheet={() => setFullResetSheetOpen(true)}
                companionSettings={companionSettings}
                onUpdateCompanionSettings={handleUpdateCompanionSettings}
                notificationPermission={notificationPermission}
                backgroundPushReady={Boolean(
                  (pushServerStatus?.webPushConfigured &&
                    (pushServerStatus?.hasWebPushSubscription || webPushSubscription)) ||
                    (pushServerStatus?.fcmConfigured && fcmToken)
                )}
                onEnableAllNotifications={handleEnableAllNotifications}
                onSendSampleNotification={handleSendSampleNotification}
                onOpenFirstOpenSetup={() => setFirstOpenSetupOpen(true)}
                todayDateKey={dates.dateKey}
                nextPrayerNameAr={nextPrayer.next.nameAr}
                nextPrayerFormattedTime={nextPrayer.next.formattedTime}
                onPreviewPrePrayerNotification={handlePreviewPrePrayerNotification}
                onPreviewDhikrNotification={handlePreviewDhikrNotification}
                onToggleOngoingPrayerNotification={handleToggleOngoingPrayerNotification}
                onPinOngoingPrayerNotification={handlePinOngoingPrayerNotification}
                onCheckForUpdates={handleCheckForUpdates}
                checkingUpdates={checkingUpdates}
                onOpenSearch={() => setSearchOpen(true)}
                onOpenInbox={() => setInboxOpen(true)}
                unreadInboxCount={unreadInboxCount}
                supervisorRecord={supervisorRecord}
              />
            )}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="relative z-10 hidden md:block border-t border-[#D8E3DC] dark:border-[#D4AF5A]/22 py-6 glass-surface bg-[#F2F6F4]/75 dark:bg-[#04241D]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#495E55] dark:text-[#BFD3CB]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-amiri text-base font-bold text-[#0B5D47] dark:text-[#E7C97E]">الحمدلله</span>
            <span>رفيق المسلم اليومي ·</span>
            <button
              type="button"
              onClick={() => {
                handleNavigate('home');
                window.setTimeout(() => {
                  document.getElementById('developer-credit-home')?.scrollIntoView({ behavior: 'smooth' });
                }, 260);
              }}
              className="text-[#996B1D] dark:text-[#E7C97E] font-bold hover:underline"
            >
              صنع بواسطة <span dir="ltr">{DEVELOPER_PROFILE.displayName}</span>
            </button>
          </div>
          <nav aria-label="روابط الأقسام السفلية" className="flex flex-wrap items-center gap-3">
            {(
              [
                { id: 'home', label: 'الرئيسية' },
                { id: 'prayers', label: 'المواقيت' },
                { id: 'quran', label: 'القرآن' },
                { id: 'radio', label: 'الراديو' },
                { id: 'adhkar', label: 'الأذكار' },
                { id: 'tasbih', label: 'التسبيح' },
                { id: 'quiz', label: 'المسابقة' },
                { id: 'ai_scholar', label: 'العالم الذكي' },
                { id: 'treasures', label: 'الواحة' },
                { id: 'qibla', label: 'القبلة' },
                { id: 'settings', label: 'الإعدادات' },
              ] as { id: AppTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`px-2 py-1 rounded-md transition-colors ${
                  activeTab === item.id
                    ? 'text-[#0B5D47] dark:text-[#2AD693] font-bold'
                    : 'hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </footer>

      <MobileTabBar
        activeTab={activeTab}
        onSelectTab={handleNavigate}
        onOpenAdhkarCategory={handleOpenAdhkarCategory}
        onOpenTreasureSection={handleOpenTreasureSection}
        onPlayCairoRadio={handlePlayEgyptCairoRadio}
        onOpenQuotes={handleOpenQuotes}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenInbox={() => setInboxOpen(true)}
        unreadInboxCount={unreadInboxCount}
      />

      <FloatingAiWidget
        onExpandFull={() => handleNavigate('ai_scholar')}
        hidden={activeTab === 'ai_scholar' || homeBoard.aiAssistantEnabled === false}
        raised={radioOpen}
        floatingLocked={homeBoard.floatingButtonsLocked}
        ownerNotice={homeBoard.globalFloatNotice}
      />

      <FloatingCommunityChat
        user={user}
        onSignIn={handleSignIn}
        preferredName={companionSettings.preferredName}
        raised={radioOpen}
        hidden={homeBoard.communityChatEnabled === false}
        floatingLocked={homeBoard.floatingButtonsLocked}
        allowCreateSpace={homeBoard.allowNewSpacesCreation !== false}
        ownerNotice={homeBoard.globalFloatNotice}
        externalOpenRequest={communityChatOpenReq}
      />

      {homeBoard.maintenanceMode &&
        !(
          Boolean(user?.emailVerified) &&
          user?.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL
        ) && (
          <div
            role="status"
            aria-live="polite"
            className="fixed inset-0 z-[120] bg-[#041A14]/92 backdrop-blur-md flex items-center justify-center p-5"
          >
            <div className="max-w-md w-full rounded-3xl border border-[#D4AF5A]/55 bg-[#0A2920] text-[#FAF6EE] p-6 text-center space-y-4 shadow-2xl">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[#D4AF5A]/15 border border-[#D4AF5A]/45 flex items-center justify-center">
                <Settings className="w-6 h-6 text-[#F5D996] animate-spin" style={{ animationDuration: '8s' }} aria-hidden="true" />
              </div>
              <h2 className="font-amiri text-2xl font-bold text-[#F5D996]">
                التطبيق في صيانة سريعة
              </h2>
              <p className="text-sm leading-relaxed text-[#D7E8E1]">
                {homeBoard.maintenanceMessage.trim() ||
                  'نجري الآن تحسينات مهمة لخدمتكم بشكل أفضل. يرجى المحاولة بعد قليل بإذن الله.'}
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#08221B] text-xs font-extrabold"
              >
                إعادة المحاولة الآن
              </button>
            </div>
          </div>
        )}

      <RadioMiniPlayer
        visible={radioOpen}
        mode={radioMode}
        isPlaying={radioIsPlaying}
        isLoading={radioIsLoading}
        isOnline={isOnline}
        title={radioDisplayTitle}
        subtitle={radioDisplaySubtitle}
        isCachedOfflineTrack={isCurrentRadioTrackCached}
        onTogglePlay={handleToggleRadioPlay}
        onNext={radioMode === 'continuous' ? () => handleRadioStepSurah(1, true) : undefined}
        onOpenRadio={() => handleNavigate('radio')}
        onClose={() => {
          pauseRadio();
          setRadioOpen(false);
        }}
      />

      {/* Persistent Background Radio Audio Element */}
      <audio
        ref={radioAudioRef}
        src={currentRadioSourceUrl}
        preload="none"
        onEnded={() => {
          if (radioMode === 'continuous') {
            handleRadioStepSurah(1, true);
          } else {
            setRadioIsPlaying(false);
          }
        }}
        onError={() => {
          setRadioIsLoading(false);
          if (!isOnline && radioMode === 'continuous') {
            const queue = getReciterPlayableSurahs(radioReciter, cachedAudioSet, true);
            if (queue.length > 0 && !queue.includes(radioSurahNumber)) {
              radioAutoPlayRef.current = true;
              setRadioSurahNumber(queue[0]);
              return;
            }
            setRadioIsPlaying(false);
            setRadioError(
              'تعذر تشغيل هذا المقطع بدون اتصال بالإنترنت لأن السورة غير محفوظة مسبقاً.'
            );
            return;
          }
          setRadioIsPlaying(false);
          setRadioError(
            radioMode === 'live'
              ? 'تعذر الاتصال بالبث الإذاعي المباشر حالياً.'
              : 'تعذر تحميل التلاوة الصوتية حالياً.'
          );
        }}
      />

      <AdhkarReminderModal
        period={activeReminder}
        remainingCount={activeReminderStats.remaining}
        totalCount={activeReminderStats.total}
        onStartAdhkar={(category) => handleOpenAdhkarCategory(category)}
        onDismissSession={() => setActiveReminder(null)}
        onDismissToday={handleDismissReminderToday}
      />

      <FullResetBottomSheet
        open={fullResetSheetOpen}
        onClose={() => setFullResetSheetOpen(false)}
        onConfirmFullReset={() => handleResetAppSection('all')}
      />

      <FirstOpenSetupModal
        open={firstOpenSetupOpen && !splashVisible}
        user={user}
        authReady={authReady}
        preferredName={companionSettings.preferredName}
        onChangePreferredName={(name) => handleUpdateCompanionSettings({ preferredName: name })}
        city={city}
        locationConfirmed={locationConfirmed}
        notificationPermission={notificationPermission}
        webPushReady={Boolean(
          (pushServerStatus?.webPushConfigured &&
            (pushServerStatus?.hasWebPushSubscription || webPushSubscription)) ||
            (pushServerStatus?.fcmConfigured && fcmToken)
        )}
        audioAndTimesEnabled={
          adhanChimeEnabled && remindersEnabled && prayerNotificationsEnabled
        }
        onSignIn={handleSignIn}
        onRequestNotifications={handleFirstOpenRequestNotifications}
        onRequestLocation={handleAutoDetectLocation}
        onEnableAudioAndTimes={handleFirstOpenEnableAudioAndTimes}
        onEnableAll={handleFirstOpenEnableAll}
        onDismiss={handleDismissFirstOpenSetup}
      />

      <OpeningSanctuarySplash
        visible={splashVisible}
        nextPrayerNameAr={nextPrayer.next.nameAr}
        nextPrayerFormattedTime={nextPrayer.next.formattedTime}
        hijriDate={dates.hijri}
        cityNameAr={city.nameAr}
        onDismiss={() => setSplashVisible(false)}
      />

      {/* Full-Screen Immersive Dhikr Overlay */}
      <SalawatReminderBanner
        reminder={activeSalawatReminder}
        todaySalawatCount={todaySalawatCount}
        salawatAudioPlaying={salawatAudioPlaying}
        onStopSalawatAudio={() => stopSalawatVoice()}
        onAcknowledgeSalawat={handleAcknowledgeSalawat}
        onDismiss={() => {
          stopSalawatVoice();
          setActiveSalawatReminder(null);
        }}
      />

      {/* Eye-Catching Broadcast Spotlight Alert */}
      {!splashVisible && ownerSpotlightMsg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="owner-spotlight-title"
          className="fixed inset-0 z-[75] bg-black/55 backdrop-blur-sm p-4 flex items-center justify-center"
        >
          <div className="w-full max-w-lg rounded-3xl border-2 border-[#D4AF5A] bg-gradient-to-br from-[#073B30] via-[#052B23] to-[#031F19] text-[#F5FAF7] shadow-2xl shadow-black/50 p-5 sm:p-7 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#D4AF5A] text-[#052B23] flex items-center justify-center shrink-0 shadow-md">
                  <Megaphone className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#F5D996]">
                    رسالة هامة من تطبيق «الحمدلله»
                  </p>
                  <h2
                    id="owner-spotlight-title"
                    className="font-amiri text-2xl sm:text-3xl font-bold text-white leading-snug"
                  >
                    {ownerSpotlightMsg.title}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => dismissOwnerSpotlight(ownerSpotlightMsg)}
                aria-label="إغلاق الرسالة"
                className="w-9 h-9 rounded-xl border border-white/20 text-[#E7C97E] hover:bg-white/10 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-2xl border border-[#D4AF5A]/30 bg-black/25 p-4 max-h-60 overflow-y-auto">
              <p className="text-sm sm:text-base text-[#EDF5F1] leading-relaxed whitespace-pre-line">
                {ownerSpotlightMsg.body}
              </p>
              {ownerSpotlightMsg.reference && (
                <p className="mt-2.5 text-xs font-semibold text-[#E7C97E]">
                  — {ownerSpotlightMsg.reference}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              {ownerSpotlightMsg.ctaTab !== 'none' && (
                <button
                  type="button"
                  onClick={() => {
                    const target = ownerSpotlightMsg.ctaTab;
                    dismissOwnerSpotlight(ownerSpotlightMsg);
                    if (target !== 'none') {
                      handleNavigate(target as AppTab);
                    }
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#052B23] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5"
                >
                  <span>الانتقال للقسم الآن</span>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={() => dismissOwnerSpotlight(ownerSpotlightMsg)}
                className="min-h-[44px] px-5 py-2 rounded-xl border border-[#D4AF5A]/55 bg-white/10 hover:bg-white/18 text-white text-xs sm:text-sm font-bold"
              >
                اطّلعت عليها
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Offline Instant Global Search Modal */}
      <GlobalSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleNavigate}
        onOpenSurah={handleOpenSurah}
        onOpenAdhkarCategory={handleOpenAdhkarCategory}
        onOpenTreasureSection={handleOpenTreasureSection}
        onSelectAdhanVoice={handleSelectAdhanVoice}
        onPlayCairoRadio={handlePlayEgyptCairoRadio}
        onOpenDeveloperSection={() => {
          setSearchOpen(false);
          handleNavigate('home');
          window.setTimeout(() => {
            document.getElementById('developer-credit-home')?.scrollIntoView({ behavior: 'smooth' });
          }, 260);
        }}
        customAdhkar={customAdhkar}
        ownerVideos={ownerVideos}
        ownerContents={ownerContents}
      />

      {/* Persistent Offline Owner Notification & Video Inbox */}
      <OwnerInboxModal
        isOpen={inboxOpen}
        onClose={() => setInboxOpen(false)}
        entries={inboxEntries}
        onMarkAllRead={handleMarkInboxAllRead}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
