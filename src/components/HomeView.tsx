import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  CalendarDays,
  Check,
  ChevronLeft,
  Clock,
  Cloud,
  Compass,
  Copy,
  Download,
  Film,
  HeartHandshake,
  Image as ImageIcon,
  Layers,
  LocateFixed,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquareHeart,
  Moon,
  Palette,
  Pencil,
  Quote,
  Radio,
  RefreshCw,
  Repeat,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Target,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { CityLocation, PrayerItem, PrayerKey } from '../utils/prayerTimes';
import { DAILY_VERSES, SURAHS_META, toArabicIndicDigits } from '../data/quranData';
import { SUNNAH_HABIT_ITEMS, getDailyHadithForDateKey } from '../data/dailySunnahData';
import { ISLAMIC_QUOTES, QUOTE_TOPICS } from '../data/islamicQuotesData';
import type { DhikrCategoryId, DhikrItem } from '../data/adhkarData';
import type { AppTab } from './TopBar';
import type { TreasureSection } from './TreasuresView';
import { CloudAuthButton } from './CloudAuthButton';
import { WeeklyDayStats, WeeklyWorshipChart } from './WeeklyWorshipChart';
import { WorshipPerformanceCard } from './WorshipPerformanceCard';
import { PersonalCompanionCard } from './PersonalCompanionCard';
import { ClearFeaturesMatrix, LiveAppFeatureStatus } from './ClearFeaturesMatrix';
import { AppRatingHub } from './AppRatingHub';
import { IslamicQuotesHub } from './IslamicQuotesHub';
import { InlineResetButton } from './InlineResetButton';
import { AppLinkShareCard } from './AppLinkShareCard';
import { ShareCardModal, ShareCardPayload } from './ShareCardModal';
import { LivePrayerCountdown } from './LivePrayerCountdown';
import { Daily24HourCompanion } from './Daily24HourCompanion';
import { DailyHadithSection } from './DailyHadithSection';
import { OwnerCommunityFeed } from './OwnerCommunityFeed';
import { WhatsAppChannelCard } from './WhatsAppChannelCard';
import { DeveloperCreditSection } from './DeveloperCreditSection';
import { OWNER_ANALYTICS_EMAIL } from '../services/firestoreSync';
import { usePublicAppStats } from '../hooks/usePublicAppStats';
import {
  RESET_SECTIONS_META,
  ResetScopeId,
  getLocalResetCounts,
} from '../utils/appReset';
import { AppEffectsSettings, BACKDROP_PRESETS } from '../utils/tactileFeedback';
import type { CompanionActionTarget, PersonalCompanionSettings } from '../utils/personalCompanion';
import {
  DEFAULT_OWNER_HOME_BOARD,
  type HomeBoardActionType,
  type OwnerHomeBoard,
} from '../services/communityChat';

interface HomeViewProps {
  city: CityLocation;
  onAutoDetectLocation: () => Promise<boolean>;
  dates: { hijri: string; gregorian: string; weekday: string; dateKey: string };
  prayerItems: PrayerItem[];
  nextPrayer: { next: PrayerItem; currentKey: PrayerKey; remainingSeconds: number };
  completedPrayers: Record<string, boolean>;
  onTogglePrayerComplete: (key: PrayerKey) => void;
  onNavigate: (tab: AppTab) => void;
  onOpenAdhkarCategory: (category: DhikrCategoryId) => void;
  onOpenTreasureSection: (section: TreasureSection) => void;
  onOpenSurah: (surahNumber: number) => void;
  bookmark: { surahNumber: number; ayahNumber: number } | null;
  totalTasbihCount: number;
  todayTasbihCount: number;
  completedAdhkarCount: number;
  totalAdhkarCount: number;
  khatmaPagesRead: number;
  wirdCompletedToday: boolean;
  wirdStreakDays: number;
  prayerNotificationsEnabled: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  user: User | null;
  authReady: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  radioIsPlaying: boolean;
  radioTitle: string;
  radioSubtitle: string;
  radioOfflineCount: number;
  onToggleRadioPlay: () => void;
  onPlayCairoRadio: () => void;
  cairoRadioPlaying: boolean;
  weeklyWorshipData: WeeklyDayStats[];
  weeklyLogsLoading: boolean;
  todaySalawatCount: number;
  onQuickSalawat: () => void;
  sunnahCompleted: Record<string, boolean>;
  onToggleSunnah: (id: string) => void;
  onOpenQuotes?: () => void;
  liveFeatureStatus: LiveAppFeatureStatus;
  onOpenResetCenter?: () => void;
  onOpenFullRatings?: () => void;
  onOpenFullResetSheet?: () => void;
  onResetSection?: (scope: ResetScopeId) => Promise<void>;
  effectsSettings: AppEffectsSettings;
  onUpdateEffectsSettings: (patch: Partial<AppEffectsSettings>) => void;
  qadaRemainingCount: number;
  qadaCompletedTotal: number;
  now: Date;
  cityHours: number;
  companionSettings: PersonalCompanionSettings;
  onUpdateCompanionSettings: (patch: Partial<PersonalCompanionSettings>) => void;
  notificationPermission: NotificationPermission | 'unsupported';
  onEnableAllNotifications: () => Promise<void>;
  onSendSampleNotification: () => Promise<void>;
  onExecuteCompanionAction: (target: CompanionActionTarget) => void;
  onOpenNotificationSettings: () => void;
  onOpenFirstOpenSetup?: () => void;
  onOpenPromoStudio?: () => void;
  onOpenOwnerStudio?: () => void;
  onSaveOwnerDhikrToPersonal?: (item: Omit<DhikrItem, 'id' | 'isCustom'>) => void;
  onOpenSearch?: () => void;
  onOpenInbox?: () => void;
  unreadInboxCount?: number;
  onCheckForUpdates?: () => Promise<boolean> | void;
  checkingUpdates?: boolean;
  homeBoard?: OwnerHomeBoard;
  onOpenCommunityChat?: (spaceId?: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  city,
  onAutoDetectLocation,
  dates,
  prayerItems,
  nextPrayer,
  completedPrayers,
  onTogglePrayerComplete,
  onNavigate,
  onOpenAdhkarCategory,
  onOpenTreasureSection,
  onOpenSurah,
  bookmark,
  totalTasbihCount,
  todayTasbihCount,
  completedAdhkarCount,
  totalAdhkarCount,
  khatmaPagesRead,
  wirdCompletedToday,
  wirdStreakDays,
  prayerNotificationsEnabled,
  isDark,
  onToggleTheme,
  user,
  authReady,
  onSignIn,
  onSignOut,
  radioIsPlaying,
  radioTitle,
  radioOfflineCount,
  onToggleRadioPlay,
  onPlayCairoRadio,
  cairoRadioPlaying,
  weeklyWorshipData,
  weeklyLogsLoading,
  todaySalawatCount,
  onQuickSalawat,
  sunnahCompleted,
  onToggleSunnah,
  onOpenQuotes,
  liveFeatureStatus,
  onOpenResetCenter,
  onOpenFullRatings,
  onOpenFullResetSheet,
  onResetSection,
  effectsSettings,
  onUpdateEffectsSettings,
  qadaRemainingCount,
  qadaCompletedTotal,
  now,
  cityHours,
  companionSettings,
  onUpdateCompanionSettings,
  notificationPermission,
  onEnableAllNotifications,
  onSendSampleNotification,
  onExecuteCompanionAction,
  onOpenNotificationSettings,
  onOpenFirstOpenSetup,
  onOpenPromoStudio,
  onOpenOwnerStudio,
  onSaveOwnerDhikrToPersonal,
  onOpenSearch,
  onOpenInbox,
  unreadInboxCount = 0,
  onCheckForUpdates,
  checkingUpdates = false,
  homeBoard,
  onOpenCommunityChat,
}) => {
  const board = homeBoard ?? DEFAULT_OWNER_HOME_BOARD;
  const isOwnerAdmin =
    Boolean(user?.emailVerified) && user?.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL;
  const [locating, setLocating] = useState(false);
  const [dailyCardTab, setDailyCardTab] = useState<'verse' | 'hadith' | 'quote' | 'sunnah'>('verse');
  const [copiedDaily, setCopiedDaily] = useState(false);
  const [shareCardPayload, setShareCardPayload] = useState<ShareCardPayload | null>(null);
  const [activeHomeTab, setActiveHomeTab] = useState<'overview' | 'hadith_community' | 'companion' | 'progress_theme'>('overview');
  const [quotesOrFeaturesTab, setQuotesOrFeaturesTab] = useState<'quotes' | 'features'>('quotes');
  const [appearanceOrResetTab, setAppearanceOrResetTab] = useState<'appearance' | 'reset'>('appearance');
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  const [resetCountsNonce, setResetCountsNonce] = useState(0);

  // Personalized name resolution (supports both signed-in accounts & guests without hardcoded defaults)
  const resolvedUserName =
    companionSettings.preferredName.trim() ||
    user?.displayName?.trim().split(/\s+/)[0] ||
    '';
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(resolvedUserName);

  const openNameEditor = () => {
    setNameDraft(resolvedUserName);
    setEditingName(true);
  };

  const saveNameDraft = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateCompanionSettings({ preferredName: nameDraft.trim().slice(0, 40) });
    setEditingName(false);
  };

  const { stats: publicUsers, hasLoaded: hasPublicUsersLoaded } = usePublicAppStats();
  const localResetCounts = getLocalResetCounts();
  void resetCountsNonce;

  const scrollToAppRating = () => {
    setActiveHomeTab('hadith_community');
    window.setTimeout(() => {
      const el = document.getElementById('app-rating-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.setTimeout(() => {
          const input = document.getElementById('review-comment') as HTMLTextAreaElement | null;
          input?.focus({ preventScroll: true });
        }, 350);
      } else if (onOpenFullRatings) {
        onOpenFullRatings();
      }
    }, 80);
  };

  const dayIndex = new Date().getDate() % DAILY_VERSES.length;
  const dailyVerse = DAILY_VERSES[dayIndex];
  const dailyHadith = getDailyHadithForDateKey(dates.dateKey);
  const dailyQuote = ISLAMIC_QUOTES[new Date().getDate() % ISLAMIC_QUOTES.length];
  const dailyQuoteTopicLabel =
    QUOTE_TOPICS.find((t) => t.id === dailyQuote.topic)?.label ?? 'حكمة إيمانية';
  const completedSunnahCount = SUNNAH_HABIT_ITEMS.filter((s) => sunnahCompleted[s.id]).length;

  const khatmaPercent = Math.min(100, Math.max(0, Math.round((khatmaPagesRead / 604) * 100)));
  const khatmaJuzCompleted = Math.min(30, Math.floor((khatmaPagesRead / 604) * 30));

  const handleCopyDailyCard = async () => {
    const content =
      dailyCardTab === 'hadith'
        ? `${dailyHadith.text}\n(${dailyHadith.narrator} · ${dailyHadith.source})`
        : dailyCardTab === 'quote'
        ? `«${dailyQuote.text}»\n— ${dailyQuote.author}`
        : `﴿ ${dailyVerse.text} ﴾\n— ${dailyVerse.surah} (${dailyVerse.ayah})`;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedDaily(true);
      setTimeout(() => setCopiedDaily(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleOpenDailyCardStudio = () => {
    if (dailyCardTab === 'hadith') {
      setShareCardPayload({
        kindLabel: 'حديث شريف',
        title: dailyHadith.benefit,
        bodyText: dailyHadith.text,
        reference: `${dailyHadith.narrator} · ${dailyHadith.source}`,
      });
    } else if (dailyCardTab === 'quote') {
      setShareCardPayload({
        kindLabel: dailyQuoteTopicLabel,
        title: dailyQuote.author,
        bodyText: `« ${dailyQuote.text} »`,
        reference: dailyQuote.sourceHint,
      });
    } else {
      setShareCardPayload({
        kindLabel: 'آية اليوم',
        title: dailyVerse.surah,
        bodyText: `﴿ ${dailyVerse.text} ﴾`,
        reference: `${dailyVerse.surah} · الآية ${dailyVerse.ayah}`,
      });
    }
  };

  const completedObligatoryCount = prayerItems.filter(
    (p) => p.isObligatory && completedPrayers[p.key]
  ).length;

  const isFriday = dates.weekday.includes('الجمعة');
  const suggestedSurahNumber = bookmark?.surahNumber ?? (isFriday ? 18 : 67);
  const suggestedSurah =
    SURAHS_META.find((s) => s.number === suggestedSurahNumber) ?? SURAHS_META[0];

  const handleAutoDetect = async () => {
    setLocating(true);
    await onAutoDetectLocation();
    setLocating(false);
  };

  const handleInlineSectionReset = async (scope: ResetScopeId, title: string) => {
    if (!onResetSection) return;
    await onResetSection(scope);
    setResetCountsNonce((n) => n + 1);
    setResetFeedback(`تمت إعادة ضبط قسم «${title}» على هذا الجهاز مع إبقاء السحابة بأمان.`);
    setTimeout(() => setResetFeedback(null), 4000);
  };

  const primaryServicesTiles: {
    id: string;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
  }[] = [
    {
      id: 'tile-quran',
      label: 'القرآن الكريم',
      subtitle: bookmark
        ? `سورة ${suggestedSurah.name} · آية ${toArabicIndicDigits(bookmark.ayahNumber)}`
        : `سورة ${suggestedSurah.name} · ١١٤ سورة`,
      icon: BookOpen,
      onClick: () => onOpenSurah(suggestedSurah.number),
    },
    {
      id: 'tile-adhkar',
      label: 'الأذكار',
      subtitle: `أنجزت ${toArabicIndicDigits(completedAdhkarCount)} من ${toArabicIndicDigits(totalAdhkarCount)}`,
      icon: HeartHandshake,
      onClick: () => onOpenAdhkarCategory('morning'),
    },
    {
      id: 'tile-tasbih',
      label: 'السبحة',
      subtitle: `${totalTasbihCount.toLocaleString('ar-EG')} تسبيحة`,
      icon: Repeat,
      onClick: () => onNavigate('tasbih'),
    },
    {
      id: 'tile-radio',
      label: 'الراديو',
      subtitle: radioIsPlaying
        ? `يعمل: ${radioTitle}`
        : radioOfflineCount > 0
        ? `${toArabicIndicDigits(radioOfflineCount)} سورة بدون نت`
        : 'إذاعة القرآن والقاهرة',
      icon: Radio,
      onClick: () => onNavigate('radio'),
    },
  ];

  const secondaryServicesTiles: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
  }[] = [
    {
      id: 'tile-taahad',
      label: 'تعاهد وحفظ',
      icon: Award,
      onClick: () => {
        try {
          sessionStorage.setItem('alhamdulillah_pending_quran_tab', 'taahad');
        } catch {
          // ignore
        }
        onNavigate('quran');
        window.setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent('alhamdulillah:open-quran-tab', { detail: { tab: 'taahad' } })
          );
        }, 80);
      },
    },
    {
      id: 'tile-ai-scholar',
      label: 'الذكاء الاصطناعي',
      icon: Bot,
      onClick: () => onNavigate('ai_scholar'),
    },
    {
      id: 'tile-prayers',
      label: 'المواقيت والأذان',
      icon: Clock,
      onClick: () => onNavigate('prayers'),
    },
    {
      id: 'tile-qibla',
      label: 'اتجاه القبلة',
      icon: Compass,
      onClick: () => onNavigate('qibla'),
    },
    {
      id: 'tile-quiz',
      label: 'المسابقة',
      icon: Trophy,
      onClick: () => onNavigate('quiz'),
    },
    {
      id: 'tile-prophets',
      label: 'قصص الأنبياء',
      icon: BookOpen,
      onClick: () => onOpenTreasureSection('prophets'),
    },
    {
      id: 'tile-community',
      label: 'القنوات والدردشة',
      icon: MessageCircle,
      onClick: () => {
        if (onOpenCommunityChat) onOpenCommunityChat();
        else window.dispatchEvent(new CustomEvent('alhamdulillah:open-community-chat', { detail: {} }));
      },
    },
    {
      id: 'tile-settings',
      label: 'الإعدادات والتحديث',
      icon: Settings,
      onClick: () => onNavigate('settings'),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Deep Emerald Sanctuary Canopy (Matches Reference Layout & Color Palette) */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#143D31] via-[#0F3128] to-[#0A241D] text-[#FAF6EE] border border-[#D4AF5A]/45 shadow-xl shadow-[#0A241D]/25 p-4 sm:p-5 space-y-3.5 sm:space-y-4"
      >
        {/* Subtle Corner Arabesque Rosette Watermark */}
        <svg
          aria-hidden="true"
          viewBox="0 0 200 200"
          className="pointer-events-none absolute -top-8 -start-8 w-40 h-40 text-[#D4AF5A]/22"
        >
          <g fill="none" stroke="currentColor" strokeWidth="1.2">
            <circle cx="100" cy="100" r="88" />
            <circle cx="100" cy="100" r="68" />
            <circle cx="100" cy="100" r="46" />
            <polygon points="100,12 122,78 188,100 122,122 100,188 78,122 12,100 78,78" />
            <polygon
              points="100,24 118,82 176,100 118,118 100,176 82,118 24,100 82,82"
              transform="rotate(45 100 100)"
            />
          </g>
        </svg>

        {/* Compact Top Quick-Actions Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#D4AF5A]/20">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <CloudAuthButton
              user={user}
              authReady={authReady}
              onSignIn={onSignIn}
              onSignOut={onSignOut}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {onCheckForUpdates && (
              <button
                type="button"
                onClick={() => {
                  void onCheckForUpdates();
                }}
                disabled={checkingUpdates}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-xl border border-[#D4AF5A]/30 bg-white/8 hover:bg-white/15 text-xs font-medium text-[#FAF6EE] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#E7C97E] shrink-0 ${checkingUpdates ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{checkingUpdates ? 'جاري التحديث...' : 'تحديث'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-xl border border-[#D4AF5A]/30 bg-white/8 hover:bg-white/15 text-xs font-medium text-[#FAF6EE] transition-colors whitespace-nowrap"
              aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#E7C97E] shrink-0" aria-hidden="true" />
                  <span>نهاري</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#E7C97E] shrink-0" aria-hidden="true" />
                  <span>ليلي</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenNotificationSettings}
              aria-label="الإشعارات والتنبيهات"
              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-xl border border-[#D4AF5A]/35 bg-[#194D3D] hover:bg-[#1F5E4B] text-xs font-semibold text-[#FAF6EE] transition-colors whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5 text-[#E7C97E] shrink-0" aria-hidden="true" />
              <span>الإشعارات</span>
            </button>

            {isOwnerAdmin && onOpenOwnerStudio && (
              <button
                type="button"
                onClick={onOpenOwnerStudio}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#08221B] text-xs font-bold transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>المالك</span>
              </button>
            )}

            {onOpenFirstOpenSetup && (!prayerNotificationsEnabled || notificationPermission !== 'granted') && (
              <button
                type="button"
                onClick={onOpenFirstOpenSetup}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 min-h-[38px] rounded-xl bg-[#1F6A52] hover:bg-[#267D62] border border-[#D4AF5A]/45 text-xs font-bold text-[#FAF6EE] transition-colors whitespace-nowrap"
              >
                <Bell className="w-3.5 h-3.5 text-[#E7C97E] shrink-0" aria-hidden="true" />
                <span>تفعيل الأذونات</span>
              </button>
            )}
          </div>
        </div>

        {/* Personalized Greeting + Hijri Date Header */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h1 className="font-amiri text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight text-[#FAF6EE]">
                السلام عليكم
              </h1>
              {!editingName && (
                <>
                  {resolvedUserName ? (
                    <span className="font-amiri text-2xl sm:text-3xl font-bold text-[#F5D996]">
                      يا {resolvedUserName}
                    </span>
                  ) : (
                    <span className="font-amiri text-xl sm:text-2xl font-bold text-[#F5D996]">
                      أهلاً بك في رحاب الذكر
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={openNameEditor}
                    className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-0.5 rounded-xl border border-[#D4AF5A]/40 bg-white/8 hover:bg-white/15 text-[11px] font-semibold text-[#E7C97E] transition-colors"
                  >
                    <Pencil className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{resolvedUserName ? 'تعديل الاسم' : 'أضف اسمك'}</span>
                  </button>
                </>
              )}
            </div>

            {editingName && (
              <form onSubmit={saveNameDraft} className="flex flex-wrap items-center gap-2 pt-0.5">
                <input
                  type="text"
                  maxLength={40}
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="اكتب اسمك هنا..."
                  className="min-h-[38px] px-3 py-1 rounded-xl border border-[#D4AF5A]/60 bg-[#08221B]/85 text-sm font-semibold text-[#FAF6EE] placeholder:text-[#93ACA1] focus:outline-none focus:border-[#E7C97E]"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-3.5 py-1 rounded-xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#08221B] text-xs font-bold"
                >
                  حفظ الاسم
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  aria-label="إلغاء"
                  className="min-h-[38px] px-2.5 py-1 rounded-xl border border-white/20 bg-white/8 text-xs text-[#FAF6EE]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenTreasureSection('hijri')}
            className="self-start sm:self-center inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl border border-[#D4AF5A]/30 bg-white/6 hover:bg-white/12 text-right transition-colors shrink-0"
          >
            <div className="space-y-0.5">
              <span className="block text-xs sm:text-sm font-bold text-[#FAF6EE]">
                {dates.weekday}
              </span>
              <span className="block text-[11px] sm:text-xs text-[#E7C97E]">{dates.hijri}</span>
            </div>
            <CalendarDays className="w-5 h-5 text-[#D4AF5A] shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* Gold-Bordered Inner Prayer Times Panel */}
        {board.showPrayerStrip && (
          <div className="relative z-10 rounded-2xl border border-[#D4AF5A]/65 bg-[#0D2B23]/75 p-3 sm:p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#E7C97E]">
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>مواقيت الصلاة</span>
                <span className="text-[11px] font-medium text-[#C8DCD3] tabular-nums">
                  ({toArabicIndicDigits(completedObligatoryCount)}/٥)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('prayers')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#FAF6EE] hover:text-[#E7C97E] transition-colors"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#D4AF5A] shrink-0" aria-hidden="true" />
                  <span>{city.nameAr}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAutoDetect}
                  disabled={locating}
                  className="inline-flex items-center gap-1 min-h-[30px] px-2 py-0.5 rounded-lg border border-[#D4AF5A]/35 bg-white/6 hover:bg-white/12 text-[11px] font-medium text-[#E7C97E] disabled:opacity-60"
                >
                  <LocateFixed className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{locating ? 'جاري...' : 'تحديث'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('prayers')}
                  className="inline-flex items-center gap-1 min-h-[30px] px-2.5 py-0.5 rounded-lg bg-[#D4AF5A]/20 border border-[#D4AF5A]/45 hover:bg-[#D4AF5A]/30 text-[11px] font-bold text-[#F5D996]"
                >
                  <span>الكل والمؤذن</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {prayerItems.map((item) => {
                const isNext = nextPrayer.next.key === item.key;
                const isDone = item.isObligatory && Boolean(completedPrayers[item.key]);
                const useMoonIcon = item.key === 'asr' || item.key === 'isha';
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      if (item.isObligatory) {
                        onTogglePrayerComplete(item.key);
                      } else {
                        onNavigate('prayers');
                      }
                    }}
                    aria-pressed={item.isObligatory ? isDone : undefined}
                    aria-label={
                      item.isObligatory
                        ? `صلاة ${item.nameAr} ${item.formattedTime} — اضغط لتسجيل الأداء`
                        : `${item.nameAr} ${item.formattedTime}`
                    }
                    className={`rounded-xl border px-2 py-2 flex flex-col items-center justify-center gap-0.5 text-center transition-all min-h-[70px] ${
                      isNext
                        ? 'bg-[#1D4E3F] border-[#E7C97E] shadow-md shadow-black/25'
                        : isDone
                        ? 'bg-[#174638] border-[#6FD4A8]/55'
                        : 'bg-[#12382D] border-[#D4AF5A]/28 hover:border-[#D4AF5A]/60'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      {useMoonIcon ? (
                        <Moon className="w-3 h-3 text-[#E7C97E]" aria-hidden="true" />
                      ) : (
                        <Sun className="w-3 h-3 text-[#E7C97E]" aria-hidden="true" />
                      )}
                      {isDone && (
                        <Check className="w-3 h-3 text-[#6FD4A8]" aria-hidden="true" />
                      )}
                    </div>
                    <span className="text-xs font-bold text-[#FAF6EE]">
                      {item.nameAr}
                    </span>
                    <span className="text-xs font-bold text-[#F5D996] tabular-nums whitespace-nowrap">
                      {item.formattedTime}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-1 pt-0.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#C8DCD3]">
                <span>إنجاز الصلوات المفروضة اليوم</span>
                <span className="font-bold text-[#F5D996] tabular-nums">
                  {toArabicIndicDigits(Math.round((completedObligatoryCount / 5) * 100))}٪
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#E7C97E] to-[#6FD4A8] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((completedObligatoryCount / 5) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Warm Gold Countdown Strip */}
        <div className="relative z-10 rounded-2xl bg-gradient-to-l from-[#E4C476] via-[#D6B15C] to-[#C69C44] text-[#0C2B22] px-4 py-2.5 sm:px-5 sm:py-3 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full border-2 border-[#0C2B22]/30 bg-[#0C2B22]/8 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4 text-[#0C2B22]" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2 text-sm sm:text-base font-extrabold tabular-nums">
                <span>{nextPrayer.next.nameAr}</span>
                <LivePrayerCountdown
                  prayerItems={prayerItems}
                  timeZone={city.timeZone}
                  className="text-sm sm:text-base font-extrabold text-[#0C2B22] tabular-nums"
                />
                <span aria-hidden="true">·</span>
                <span className="text-xs font-bold">يتبقى</span>
                <span aria-hidden="true">·</span>
                <span>{nextPrayer.next.formattedTime}</span>
              </div>
              <p className="text-[11px] font-semibold text-[#133A2E]/90">
                العد التنازلي لصلاة {nextPrayer.next.nameAr} · {city.nameAr}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAdhkarCategory('morning')}
              className="min-h-[36px] px-3 py-1 rounded-xl bg-[#0D2E24] hover:bg-[#082119] text-[#FAF6EE] text-xs font-bold whitespace-nowrap"
            >
              أذكار اليوم
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.vibrate) {
                  navigator.vibrate(12);
                }
                onQuickSalawat();
              }}
              className="min-h-[36px] px-3 py-1 rounded-xl bg-[#FAF6EE] hover:bg-white text-[#0D2E24] text-xs font-bold tabular-nums whitespace-nowrap"
            >
              صَلِّ على النبي ({todaySalawatCount.toLocaleString('ar-EG')}+)
            </button>
            <button
              type="button"
              onClick={onPlayCairoRadio}
              className="min-h-[36px] px-3 py-1 rounded-xl border border-[#0D2E24]/30 bg-[#0D2E24]/10 hover:bg-[#0D2E24]/18 text-[#0D2E24] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{cairoRadioPlaying ? 'إيقاف القاهرة' : 'إذاعة القاهرة'}</span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* Owner Announcement Ribbon */}
      {board.bannerEnabled && board.bannerText.trim() && (
        <section
          aria-label="إعلان من المالك"
          className="rounded-2xl border border-[#D4AF5A]/55 bg-gradient-to-l from-[#123A2E] via-[#0F3228] to-[#0B261E] text-[#FAF6EE] px-4 py-3 shadow-sm flex items-center gap-3"
        >
          <span className="w-8 h-8 rounded-xl bg-[#D4AF5A]/20 border border-[#D4AF5A]/45 text-[#F5D996] flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" aria-hidden="true" />
          </span>
          <p className="text-xs sm:text-sm font-semibold leading-relaxed text-[#FAF6EE]">
            {board.bannerText}
          </p>
        </section>
      )}

      {/* Quick Home Screen Shortcuts Strip (Balanced, Zero-Duplicate Access) */}
      {board.showShortcutsStrip && (
        <section
          aria-label="اختصارات الشاشة الرئيسية"
          className="rounded-2xl glass-surface border border-[#D4AF5A]/35 bg-[#FAF6EE]/95 dark:bg-[#052820]/95 p-3 sm:p-4 space-y-3 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#123A2E] dark:text-[#E7C97E] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF5A]" aria-hidden="true" />
              <span>وصول سريع للأقسام</span>
            </span>
            <span className="text-[11px] font-medium text-[#5B685F] dark:text-[#93ACA1]">
              اختر القسم مباشرةً
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
            {(
              [
                ...(onOpenCommunityChat
                  ? [{ id: 'sc-community', label: 'المجتمع', icon: MessageCircle, action: () => onOpenCommunityChat(), accent: true }]
                  : []),
                { id: 'sc-ai', label: 'العالم الذكي', icon: Sparkles, action: () => onNavigate('ai_scholar'), accent: true },
                { id: 'sc-quran', label: 'القرآن', icon: BookOpen, action: () => onOpenSurah(suggestedSurah.number), accent: false },
                { id: 'sc-prayers', label: 'المواقيت', icon: Clock, action: () => onNavigate('prayers'), accent: false },
                { id: 'sc-adhkar', label: 'الأذكار', icon: HeartHandshake, action: () => onOpenAdhkarCategory('morning'), accent: false },
                { id: 'sc-tasbih', label: 'السبحة', icon: Repeat, action: () => onNavigate('tasbih'), accent: false },
                { id: 'sc-quiz', label: 'المسابقة', icon: Trophy, action: () => onNavigate('quiz'), accent: false },
                { id: 'sc-prophets', label: 'القصص', icon: Star, action: () => onOpenTreasureSection('prophets'), accent: false },
                { id: 'sc-radio', label: 'الراديو', icon: Radio, action: () => onNavigate('radio'), accent: false },
                { id: 'sc-qibla', label: 'القبلة', icon: Compass, action: () => onNavigate('qibla'), accent: false },
              ] as { id: string; label: string; icon: React.ComponentType<{ className?: string }>; action: () => void; accent: boolean }[]
            ).map((sc) => {
              const Icon = sc.icon;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={sc.action}
                  className={`min-h-[58px] px-2 py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-all hover:border-[#D4AF5A] active:scale-95 ${
                    sc.accent
                      ? 'border-[#D4AF5A]/65 bg-gradient-to-br from-[#123A2E] to-[#0B2920] text-[#FAF6EE]'
                      : 'border-[#DFD5BE] dark:border-[#D4AF5A]/25 bg-white dark:bg-[#0B3027] text-[#123A2E] dark:text-[#FAF6EE]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      sc.accent ? 'text-[#E7C97E]' : 'text-[#0B5D47] dark:text-[#E7C97E]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-bold leading-tight truncate w-full">
                    {sc.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Owner-Supervised Featured Card & Daily Goal Strip */}
      {(board.showFeaturedCard || (board.dailyGoalEnabled && board.dailyGoalTarget > 0)) && (() => {
        const totalTodayDhikr = todayTasbihCount + todaySalawatCount;
        const goalPct =
          board.dailyGoalTarget > 0
            ? Math.min(100, Math.round((totalTodayDhikr / board.dailyGoalTarget) * 100))
            : 0;
        const actionLabels: Record<HomeBoardActionType, string> = {
          none: '',
          chat: 'افتح القنوات والدردشة',
          quran: 'افتح المصحف الشريف',
          taahad: 'ابدأ تعاهد وحفظ القرآن',
          prayers: 'عرض المواقيت والأذان',
          adhkar: 'ابدأ أذكار اليوم',
          tasbih: 'افتح المسبحة',
          qibla: 'اتجاه القبلة',
          quiz: 'ابدأ المسابقة',
          radio: 'تشغيل الإذاعة',
          ai_scholar: 'اسأل العالم الذكي',
        };
        const runFeaturedAction = () => {
          const act = board.featuredActionType;
          if (act === 'chat') {
            onOpenCommunityChat?.(board.featuredSpaceId || undefined);
          } else if (act === 'quran') {
            onOpenSurah(board.ownerFeaturedSurah || suggestedSurah.number);
          } else if (act === 'taahad') {
            try {
              sessionStorage.setItem('alhamdulillah_pending_quran_tab', 'taahad');
            } catch {
              // ignore storage errors
            }
            onNavigate('quran');
            window.setTimeout(() => {
              window.dispatchEvent(
                new CustomEvent('alhamdulillah:open-quran-tab', { detail: { tab: 'taahad' } })
              );
            }, 60);
          } else if (act === 'adhkar') {
            onOpenAdhkarCategory('morning');
          } else if (act !== 'none') {
            onNavigate(act);
          }
        };
        const ownerSurahMeta =
          SURAHS_META.find((s) => s.number === board.ownerFeaturedSurah) ?? suggestedSurah;

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
            {board.showFeaturedCard && (
              <section
                aria-label="بطاقة مميزة بإشراف المالك"
                className={`${
                  board.dailyGoalEnabled && board.dailyGoalTarget > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
                } rounded-3xl border border-[#D4AF5A]/55 bg-gradient-to-br from-[#0D3328] via-[#0B2A21] to-[#081F18] text-[#FAF6EE] p-4 sm:p-5 shadow-md flex flex-col justify-between gap-3`}
              >
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#F5D996]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF5A]" aria-hidden="true" />
                    <span>{board.featuredBadge || 'إشراف المالك · المجتمع'}</span>
                  </div>
                  <h2 className="font-amiri text-xl sm:text-2xl font-bold leading-snug text-[#FAF6EE]">
                    {board.featuredTitle}
                  </h2>
                  {board.featuredBody && (
                    <p className="text-xs sm:text-sm text-[#D1E3DB] leading-relaxed">
                      {board.featuredBody}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {board.featuredActionType !== 'none' && (
                      <button
                        type="button"
                        onClick={runFeaturedAction}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#08221B] text-xs font-extrabold inline-flex items-center gap-2 transition-colors shadow-xs"
                      >
                        {board.featuredActionType === 'chat' ? (
                          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>{actionLabels[board.featuredActionType]}</span>
                      </button>
                    )}
                    {board.taahadFeaturedEnabled && (
                      <button
                        type="button"
                        onClick={() => onOpenSurah(ownerSurahMeta.number)}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#D4AF5A]/55 bg-[#D4AF5A]/12 hover:bg-[#D4AF5A]/22 text-[#F5D996] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>سورة الأسبوع: {ownerSurahMeta.name}</span>
                      </button>
                    )}
                  </div>
                  {isOwnerAdmin && onOpenOwnerStudio && (
                    <button
                      type="button"
                      onClick={onOpenOwnerStudio}
                      className="text-[11px] font-semibold text-[#F5D996] hover:underline"
                    >
                      تعديل من لوحة المالك
                    </button>
                  )}
                </div>
              </section>
            )}

            {board.dailyGoalEnabled && board.dailyGoalTarget > 0 && (
              <section
                aria-label="هدف الذكر اليومي"
                className={`${
                  board.showFeaturedCard ? 'lg:col-span-5' : 'lg:col-span-12'
                } rounded-3xl border border-[#DFD5BE] dark:border-[#D4AF5A]/35 bg-[#FBF7EE] dark:bg-[#052820] p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5D47] dark:text-[#2AD693]">
                      <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{board.dailyGoalTitle || 'هدف الذكر اليومي'}</span>
                    </span>
                    <span className="text-xs font-extrabold text-[#A67622] dark:text-[#E7C97E] tabular-nums">
                      {toArabicIndicDigits(goalPct)}٪
                    </span>
                  </div>
                  {board.dailyGoalSubtitle && (
                    <p className="text-xs text-[#495E55] dark:text-[#BFD3CB] leading-relaxed">
                      {board.dailyGoalSubtitle}
                    </p>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#5B685F] dark:text-[#93ACA1] tabular-nums">
                      <span>أنجزت اليوم: {totalTodayDhikr.toLocaleString('ar-EG')}</span>
                      <span>الهدف: {board.dailyGoalTarget.toLocaleString('ar-EG')}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#E8E0CE] dark:bg-[#0B3027] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-[#0B5D47] via-[#1B8A6B] to-[#D4AF5A] transition-all duration-300"
                        style={{ width: `${goalPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('tasbih')}
                      className="flex-1 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#123A2E] hover:bg-[#0D2B23] dark:bg-[#D4AF5A] dark:text-[#08221B] text-[#FAF6EE] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>سبّح الآن</span>
                    </button>
                    <button
                      type="button"
                      onClick={onQuickSalawat}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#0B3027] text-[#123A2E] dark:text-[#E7C97E] text-xs font-bold"
                    >
                      + صلاة على النبي
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        );
      })()}

      {/* Clean Segmented Home Workspace Switcher (Eliminates Long Downward Scroll While Preserving Every Feature) */}
      <div
        role="tablist"
        aria-label="تبويبات الشاشة الرئيسية المنظمة"
        className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 p-1.5 rounded-2xl glass-surface border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-[#F4EFE3] dark:bg-[#04211A]"
      >
        {(
          [
            {
              id: 'overview',
              label: 'اليوم والخدمات',
              icon: Sparkles,
            },
            {
              id: 'hadith_community',
              label: 'الحديث والمجتمع',
              icon: MessageSquareHeart,
            },
            {
              id: 'companion',
              label: 'الرفيق ٢٤ ساعة',
              icon: HeartHandshake,
            },
            {
              id: 'progress_theme',
              label: 'الإنجاز والمظهر',
              icon: BarChart3,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeHomeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveHomeTab(tab.id)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#061F18] shadow-sm'
                  : 'text-[#495E55] dark:text-[#C8DCD3] hover:text-[#0E241C] dark:hover:text-[#FAF6EE]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Compact Primary Sanctuary (Daily Verse + 2x2 Services + Khatma + Live Community Strip) */}
      {activeHomeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Left/Primary Column: Daily Ayah Card + Khatma Card */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <section
                aria-label="آية اليوم والورد الروحي"
                className="flex-1 rounded-3xl border border-[#D8CEB8] dark:border-[#D4AF5A]/30 bg-[#FBF7EE] dark:bg-[#052820] p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-3.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-2xl border border-[#D4AF5A]/50 bg-[#D4AF5A]/15 text-[#B78428] dark:text-[#E7C97E] flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-amiri text-xl font-bold text-[#0E241C] dark:text-[#FAF6EE]">
                        {dailyCardTab === 'verse'
                          ? 'آية اليوم'
                          : dailyCardTab === 'hadith'
                          ? 'حديث اليوم'
                          : dailyCardTab === 'quote'
                          ? 'حكمة واقتباس'
                          : 'سنن اليوم'}
                      </h2>
                      <p className="text-xs text-[#5B685F] dark:text-[#BFD3CB]">
                        {dailyCardTab === 'verse'
                          ? `${dailyVerse.surah} - الآية ${dailyVerse.ayah}`
                          : dailyCardTab === 'hadith'
                          ? `${dailyHadith.narrator} · ${dailyHadith.source}`
                          : dailyCardTab === 'quote'
                          ? dailyQuoteTopicLabel
                          : `أنجزت ${toArabicIndicDigits(completedSunnahCount)} من ${toArabicIndicDigits(SUNNAH_HABIT_ITEMS.length)}`}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#EFE8D8] dark:bg-[#031B15] border border-[#DFD5BE] dark:border-[#D4AF5A]/20">
                    {(
                      [
                        { id: 'verse', label: 'آية اليوم' },
                        { id: 'hadith', label: 'الحديث' },
                        { id: 'quote', label: 'اقتباس' },
                        { id: 'sunnah', label: 'السنن' },
                      ] as { id: 'verse' | 'hadith' | 'quote' | 'sunnah'; label: string }[]
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setDailyCardTab(tab.id)}
                        className={`min-h-[34px] px-2 py-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap ${
                          dailyCardTab === tab.id
                            ? 'bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#061F18]'
                            : 'text-[#495E55] dark:text-[#C8DCD3] hover:text-[#0E241C] dark:hover:text-[#FAF6EE]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {dailyCardTab === 'verse' && (
                  <div className="space-y-3">
                    <blockquote className="font-amiri text-xl sm:text-2xl leading-loose text-center text-[#0E241C] dark:text-[#FAF6EE]">
                      ﴿ {dailyVerse.text} ﴾
                    </blockquote>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6DEC9] dark:border-[#D4AF5A]/20">
                      <button
                        type="button"
                        onClick={() => onOpenSurah(dailyVerse.surahNumber ?? 2)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#A67622] dark:text-[#E7C97E] hover:underline"
                      >
                        <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{dailyVerse.titleHint ?? 'اضغط للقراءة والتفسير'}</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleCopyDailyCard}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#DFD5BE] dark:border-[#D4AF5A]/25 bg-white dark:bg-[#04221B] text-[11px] font-semibold text-[#8A5F14] dark:text-[#E7C97E] inline-flex items-center gap-1"
                        >
                          {copiedDaily ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                              <span>نُسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>نسخ</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleOpenDailyCardStudio}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#061F18] text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>بطاقة</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {dailyCardTab === 'hadith' && (
                  <div className="space-y-3">
                    <blockquote className="font-amiri text-lg sm:text-xl leading-relaxed text-[#0E241C] dark:text-[#FAF6EE]">
                      {dailyHadith.text}
                    </blockquote>
                    <p className="text-xs text-[#123A2E] dark:text-[#E7C97E] font-medium">
                      {dailyHadith.benefit}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6DEC9] dark:border-[#D4AF5A]/20">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCopyDailyCard}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#DFD5BE] dark:border-[#D4AF5A]/25 bg-white dark:bg-[#04221B] text-[11px] font-semibold text-[#8A5F14] dark:text-[#E7C97E] inline-flex items-center gap-1"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{copiedDaily ? 'نُسخ' : 'نسخ الحديث'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleOpenDailyCardStudio}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#061F18] text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>بطاقة</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveHomeTab('hadith_community')}
                        className="text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] hover:underline inline-flex items-center gap-1"
                      >
                        <span>الشرح البسيط وتطبيق اليوم</span>
                        <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {dailyCardTab === 'quote' && (
                  <div className="space-y-3">
                    <blockquote className="font-amiri text-lg sm:text-xl leading-relaxed text-[#0E241C] dark:text-[#FAF6EE]">
                      « {dailyQuote.text} »
                    </blockquote>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-[#E6DEC9] dark:border-[#D4AF5A]/20">
                      <span className="font-bold text-[#123A2E] dark:text-[#E7C97E]">
                        — {dailyQuote.author} ({dailyQuote.sourceHint})
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleOpenDailyCardStudio}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#061F18] text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>بطاقة</span>
                        </button>
                        {onOpenQuotes && (
                          <button
                            type="button"
                            onClick={onOpenQuotes}
                            className="text-xs font-bold text-[#A67622] dark:text-[#E7C97E] hover:underline inline-flex items-center gap-1"
                          >
                            <span>كل الاقتباسات</span>
                            <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {dailyCardTab === 'sunnah' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[210px] overflow-y-auto">
                    {SUNNAH_HABIT_ITEMS.map((item) => {
                      const done = Boolean(sunnahCompleted[item.id]);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onToggleSunnah(item.id)}
                          className={`w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-right transition-all ${
                            done
                              ? 'border-[#123A2E]/40 bg-[#123A2E]/10 dark:border-[#2AD693]/35 dark:bg-[#2AD693]/10'
                              : 'border-[#E6DEC9] dark:border-[#D4AF5A]/20 bg-white dark:bg-[#04221B]'
                          }`}
                        >
                          <div className="min-w-0">
                            <span
                              className={`text-xs font-bold block truncate ${
                                done
                                  ? 'text-[#123A2E] dark:text-[#2AD693]'
                                  : 'text-[#0E241C] dark:text-[#FAF6EE]'
                              }`}
                            >
                              {item.title}
                            </span>
                            <span className="text-[11px] text-[#5B685F] dark:text-[#93ACA1] truncate block">
                              {item.rewardHint}
                            </span>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                              done
                                ? 'bg-[#123A2E] dark:bg-[#2AD693] text-white dark:text-[#06110D]'
                                : 'border border-[#C4D4CA] dark:border-[#254439] text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Khatma Progress Deep-Emerald Card */}
              <button
                type="button"
                onClick={() => onOpenTreasureSection('khatma')}
                className="w-full text-right rounded-3xl bg-gradient-to-l from-[#173F34] to-[#113027] hover:from-[#1B4A3D] hover:to-[#14392E] border border-[#D4AF5A]/45 p-4 sm:p-5 text-[#FAF6EE] shadow-md transition-all space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <h2 className="font-amiri text-xl font-bold text-[#FAF6EE]">
                      تقدم الختمة
                    </h2>
                    <p className="text-xs text-[#D7E6DF] tabular-nums">
                      {toArabicIndicDigits(khatmaJuzCompleted)} من ٣٠ جزءاً مكتمل ·{' '}
                      {toArabicIndicDigits(khatmaPagesRead)} من ٦٠٤ صفحة
                    </p>
                  </div>
                  <span className="text-xl font-extrabold text-[#E7C97E] tabular-nums">
                    {toArabicIndicDigits(khatmaPercent)}%
                  </span>
                </div>

                <div className="w-full h-2.5 rounded-full bg-[#092019] overflow-hidden border border-[#D4AF5A]/20">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#E7C97E] to-[#C8A14B] transition-all duration-500"
                    style={{ width: `${Math.max(khatmaPercent, khatmaPagesRead > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </button>
            </div>

            {/* Right/Services Column: 2x2 Main Emerald Tiles + Compact Secondary Quick Strip */}
            <section
              aria-labelledby="app-launcher-heading"
              className="lg:col-span-5 rounded-3xl border border-[#DFD5BE] dark:border-[#D4AF5A]/25 bg-[#F8F3E7] dark:bg-[#052820] p-4 sm:p-5 flex flex-col justify-between gap-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="app-launcher-heading"
                  className="font-amiri text-2xl font-bold text-[#0E241C] dark:text-[#FAF6EE]"
                >
                  الخدمات
                </h2>
                {onOpenQuotes && (
                  <button
                    type="button"
                    onClick={onOpenQuotes}
                    className="min-h-[34px] px-3 py-1 rounded-xl border border-[#D4AF5A]/55 bg-white dark:bg-[#0B3027] text-xs font-bold text-[#9E6E19] dark:text-[#E7C97E] hover:bg-[#D4AF5A]/10 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Quote className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>الاقتباسات</span>
                  </button>
                )}
              </div>

              {/* 2x2 Signature Emerald Gold-Bordered Services Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                {primaryServicesTiles.map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <motion.button
                      key={tile.id}
                      type="button"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.985 }}
                      transition={{ duration: 0.14 }}
                      onClick={tile.onClick}
                      className="group rounded-2xl bg-[#163A30] hover:bg-[#1C483C] border border-[#D4AF5A]/55 shadow-sm shadow-[#0B261F]/15 px-3 py-3.5 flex flex-col items-center text-center gap-1.5 transition-all min-w-0"
                    >
                      <span className="w-10 h-10 rounded-xl bg-[#0D2720] border border-[#D4AF5A]/40 text-[#E7C97E] flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="space-y-0.5 min-w-0 w-full">
                        <span className="block text-sm font-bold text-[#FAF6EE] truncate">
                          {tile.label}
                        </span>
                        <span className="block text-[11px] text-[#C8DCD3] truncate tabular-nums">
                          {tile.subtitle}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Symmetrical Secondary Services Strip (2×4 Mobile / 4×2 Desktop) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1.5 border-t border-[#E6DEC9] dark:border-[#D4AF5A]/20">
                {secondaryServicesTiles.map((tile) => {
                  const Icon = tile.icon;
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={tile.onClick}
                      className="min-h-[42px] px-2 py-1.5 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/25 bg-white dark:bg-[#0B3027] hover:border-[#123A2E] dark:hover:border-[#D4AF5A] text-[11px] sm:text-xs font-bold text-[#123A2E] dark:text-[#FAF6EE] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#B78428] dark:text-[#E7C97E] shrink-0" aria-hidden="true" />
                      <span className="truncate">{tile.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Compact Public Stats & Quick Actions Footer Bar */}
          <section
            aria-label="إحصائيات التطبيق والوصول السريع"
            className="rounded-2xl glass-surface border border-[#D4AF5A]/35 bg-[#FBF7EE] dark:bg-[#052820] px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <Users className="w-4 h-4 text-[#123A2E] dark:text-[#E7C97E] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block text-[10px] text-[#495E55] dark:text-[#93ACA1]">المستخدمون</span>
                  <strong className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                    {hasPublicUsersLoaded ? toArabicIndicDigits(publicUsers.totalUsers) : '—'}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2 min-w-0">
                <Activity className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block text-[10px] text-[#495E55] dark:text-[#93ACA1]">نشط اليوم · الآن</span>
                  <strong className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                    {hasPublicUsersLoaded
                      ? `${toArabicIndicDigits(publicUsers.activeToday)} · ${toArabicIndicDigits(publicUsers.liveNowCount)}`
                      : '—'}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2 min-w-0">
                <Download className="w-4 h-4 text-[#123A2E] dark:text-teal-300 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block text-[10px] text-[#495E55] dark:text-[#93ACA1]">مثبّت</span>
                  <strong className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                    {hasPublicUsersLoaded ? toArabicIndicDigits(publicUsers.installedPwaCount) : '—'}
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#123A2E] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <span className="block text-[10px] text-[#495E55] dark:text-[#93ACA1]">حسابات مسجلة</span>
                  <strong className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                    {hasPublicUsersLoaded ? toArabicIndicDigits(publicUsers.signedInCount) : '—'}
                  </strong>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={scrollToAppRating}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#C8A14B] hover:bg-[#B78428] dark:bg-[#D4AF5A] text-[#08221B] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Star className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>تقييم التطبيق</span>
              </button>
              {onOpenPromoStudio && (
                <button
                  type="button"
                  onClick={onOpenPromoStudio}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#04221B] text-xs font-semibold text-[#123A2E] dark:text-[#E7C97E] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Film className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>فيديو الإعلان</span>
                </button>
              )}
              {onOpenFullRatings && (
                <button
                  type="button"
                  onClick={onOpenFullRatings}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#04221B] text-xs font-semibold text-[#123A2E] dark:text-[#E7C97E] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <MessageSquareHeart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>التعليقات</span>
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Daily Hadith + Owner Community Feed + App Ratings + WhatsApp */}
      {activeHomeTab === 'hadith_community' && (
        <div className="space-y-4">
          <DailyHadithSection
            dateKey={dates.dateKey}
            hijriDate={dates.hijri}
            gregorianDate={dates.gregorian}
            onShareCard={(payload) => setShareCardPayload(payload)}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7 space-y-4">
              <OwnerCommunityFeed
                user={user}
                onNavigate={onNavigate}
                onSaveOwnerDhikrToPersonal={onSaveOwnerDhikrToPersonal}
                onSignIn={onSignIn}
              />
            </div>
            <div className="lg:col-span-5 space-y-4">
              <AppRatingHub
                user={user}
                authReady={authReady}
                onSignIn={onSignIn}
                compact
                onOpenFullRatings={onOpenFullRatings}
                sectionId="app-rating-section"
                commitmentOverrides={{
                  totalTasbihCount,
                  khatmaPagesRead,
                  wirdStreakDays,
                  todaySalawatCount,
                  completedAdhkarCount,
                  completedPrayersCount: Object.values(completedPrayers).filter(Boolean).length,
                }}
              />
              <WhatsAppChannelCard compact />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Personal Companion + 24-Hour Worship Companion + Unified Notification Shortcut */}
      {activeHomeTab === 'companion' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-6">
            <PersonalCompanionCard
              now={now}
              hours={cityHours}
              isFriday={isFriday}
              settings={companionSettings}
              onUpdateSettings={onUpdateCompanionSettings}
              notificationPermission={notificationPermission}
              prayerNotificationsEnabled={prayerNotificationsEnabled}
              onEnableAllNotifications={onEnableAllNotifications}
              onSendSampleNotification={onSendSampleNotification}
              completedObligatoryCount={completedObligatoryCount}
              completedAdhkarCount={completedAdhkarCount}
              wirdCompletedToday={wirdCompletedToday}
              wirdStreakDays={wirdStreakDays}
              todayTasbihCount={todayTasbihCount}
              qadaRemainingCount={qadaRemainingCount}
              nextPrayerNameAr={nextPrayer.next.nameAr}
              nextPrayerFormattedTime={nextPrayer.next.formattedTime}
              onExecuteAction={onExecuteCompanionAction}
              onOpenNotificationSettings={onOpenNotificationSettings}
            />
          </div>
          <div className="lg:col-span-6">
            <Daily24HourCompanion
              hours={cityHours}
              isFriday={isFriday}
              prayerItems={prayerItems}
              completedPrayers={completedPrayers}
              completedAdhkarCount={completedAdhkarCount}
              todayTasbihCount={todayTasbihCount}
              wirdCompletedToday={wirdCompletedToday}
              radioIsPlaying={radioIsPlaying}
              onToggleRadioPlay={onToggleRadioPlay}
              onOpenAdhkarCategory={onOpenAdhkarCategory}
              onOpenSurah={onOpenSurah}
              onNavigate={onNavigate}
            />
          </div>
        </div>
      )}

      {/* TAB 4: Weekly Worship Performance + Quotes + Features + Appearance + Reset */}
      {activeHomeTab === 'progress_theme' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-6">
              <WorshipPerformanceCard
                completedObligatoryCount={completedObligatoryCount}
                completedAdhkarCount={completedAdhkarCount}
                totalAdhkarCount={totalAdhkarCount}
                completedSunnahCount={completedSunnahCount}
                totalSunnahCount={SUNNAH_HABIT_ITEMS.length}
                todayTasbihCount={todayTasbihCount}
                todaySalawatCount={todaySalawatCount}
                wirdCompletedToday={wirdCompletedToday}
                wirdStreakDays={wirdStreakDays}
                khatmaPagesRead={khatmaPagesRead}
                qadaRemainingCount={qadaRemainingCount}
                qadaCompletedTotal={qadaCompletedTotal}
                onOpenPrayers={() => onNavigate('prayers')}
                onOpenAdhkar={() => onOpenAdhkarCategory('morning')}
                onOpenQuran={() => onNavigate('quran')}
                onOpenTasbih={() => onNavigate('tasbih')}
              />
            </div>
            <div className="lg:col-span-6">
              <WeeklyWorshipChart
                daysData={weeklyWorshipData}
                loading={weeklyLogsLoading}
                isDark={isDark}
                onStartAdhkar={() => onOpenAdhkarCategory('morning')}
                onOpenPrayers={() => onNavigate('prayers')}
              />
            </div>
          </div>

          <section className="rounded-3xl glass-surface border border-[#DFD5BE] dark:border-[#D4AF5A]/25 bg-[#FBF7EE] dark:bg-[#052820] p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[#F2ECE0] dark:bg-[#04211A] border border-[#E6DEC9] dark:border-[#1A332A]">
              <button
                type="button"
                onClick={() => {
                  setQuotesOrFeaturesTab('quotes');
                  setAppearanceOrResetTab('appearance');
                }}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  quotesOrFeaturesTab === 'quotes' && appearanceOrResetTab === 'appearance'
                    ? 'bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#061F18]'
                    : 'text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                <Quote className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>الاقتباسات والحكم</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuotesOrFeaturesTab('features');
                  setAppearanceOrResetTab('appearance');
                }}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  quotesOrFeaturesTab === 'features' && appearanceOrResetTab === 'appearance'
                    ? 'bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#061F18]'
                    : 'text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>المميزات الواضحة</span>
              </button>
              <button
                type="button"
                onClick={() => setAppearanceOrResetTab('reset')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  appearanceOrResetTab === 'reset'
                    ? 'bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#061F18]'
                    : 'text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>إعادة الضبط</span>
              </button>
              {onOpenFirstOpenSetup && (
                <button
                  type="button"
                  onClick={onOpenFirstOpenSetup}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#0D2B23] text-xs font-semibold text-[#123A2E] dark:text-[#E7C97E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>الأذونات والموقع</span>
                </button>
              )}
            </div>

            {appearanceOrResetTab === 'appearance' && (
              <>
                <div className="rounded-2xl border border-[#E6DEC9] dark:border-[#1A332A] bg-[#F2ECE0]/85 dark:bg-[#04211A]/80 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <h3 className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] flex items-center gap-1.5">
                        <Palette className="w-4 h-4 text-[#123A2E] dark:text-[#E7C97E]" aria-hidden="true" />
                        <span>الخلفيات المتحركة والمظهر</span>
                      </h3>
                      <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                        اضغط على أي خلفية لتفعيلها فوراً — وتعمل بالكامل بدون نت مع البطاقات الزجاجية
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateEffectsSettings({ glassCardsEnabled: !effectsSettings.glassCardsEnabled })
                        }
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                          effectsSettings.glassCardsEnabled
                            ? 'border-[#B78428]/45 dark:border-[#E3BF73]/45 bg-[#B78428]/12 dark:bg-[#E3BF73]/15 text-[#B78428] dark:text-[#E3BF73]'
                            : 'border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[#495E55] dark:text-[#93ACA1]'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>الزجاجي: {effectsSettings.glassCardsEnabled ? 'مفعّل' : 'متوقف'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('settings')}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#123A2E]/35 dark:border-[#D4AF5A]/45 bg-white/90 dark:bg-[#082E25] text-xs font-bold text-[#123A2E] dark:text-[#E7C97E] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap hover:border-[#123A2E] dark:hover:border-[#E7C97E]"
                      >
                        <Palette className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>مكتبة الخلفيات والسمات</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                    {BACKDROP_PRESETS.map((preset) => {
                      const active =
                        !effectsSettings.customWallpaper && effectsSettings.backdropPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onUpdateEffectsSettings({
                              backdropPreset: preset.id,
                              customWallpaper: null,
                            })
                          }
                          className={`group overflow-hidden rounded-xl border text-right transition-all ${
                            active
                              ? 'border-[#123A2E] dark:border-[#D4AF5A] ring-2 ring-[#123A2E]/25 dark:ring-[#D4AF5A]/35 bg-white dark:bg-[#092C23]'
                              : 'border-[#DFD5BE] dark:border-[#254439] bg-white/85 dark:bg-[#0D1E18] hover:border-[#123A2E]/50 dark:hover:border-[#D4AF5A]/50'
                          }`}
                        >
                          <div className="relative h-14 w-full overflow-hidden">
                            {preset.thumbnailUrl ? (
                              <img
                                src={preset.thumbnailUrl}
                                alt={preset.nameAr}
                                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div
                                className="w-full h-full"
                                style={{ background: isDark ? preset.swatchDark : preset.swatchLight }}
                                aria-hidden="true"
                              />
                            )}
                            {active && (
                              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-[#123A2E]/90 dark:bg-[#D4AF5A] text-[9px] font-bold text-[#FAF6EE] dark:text-[#08221B]">
                                مفعّل
                              </span>
                            )}
                          </div>
                          <div className="px-2 py-1.5">
                            <span className="block text-[11px] font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                              {preset.nameAr}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {quotesOrFeaturesTab === 'quotes' ? (
                  <IslamicQuotesHub
                    compact
                    embedded
                    onOpenFullLibrary={onOpenQuotes}
                  />
                ) : (
                  <ClearFeaturesMatrix
                    status={liveFeatureStatus}
                    onNavigate={onNavigate}
                    onOpenResetCenter={() => setAppearanceOrResetTab('reset')}
                    embedded
                  />
                )}
              </>
            )}

            {appearanceOrResetTab === 'reset' && (
              <div className="space-y-3.5">
                <div className="rounded-2xl border border-[#E6DEC9] dark:border-[#1A332A] bg-[#F2ECE0] dark:bg-[#04211A] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123A2E] dark:text-[#E7C97E]">
                      <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>مسح محلي على هذا الجهاز فقط · السحابة بأمان</span>
                    </div>
                    <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                      إجمالي السجلات المحلية:{' '}
                      <strong className="text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                        {toArabicIndicDigits(localResetCounts.all)}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {onOpenResetCenter && (
                      <button
                        type="button"
                        onClick={onOpenResetCenter}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#DFD5BE] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Settings className="w-3.5 h-3.5 text-[#123A2E] dark:text-[#E7C97E] shrink-0" aria-hidden="true" />
                        <span>إعدادات النسخ والضبط</span>
                      </button>
                    )}

                    {onOpenFullResetSheet && (
                      <button
                        type="button"
                        onClick={onOpenFullResetSheet}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>إعادة ضبط التطبيق بالكامل</span>
                      </button>
                    )}
                  </div>
                </div>

                {resetFeedback && (
                  <div className="rounded-xl border border-[#123A2E]/30 bg-[#123A2E]/10 dark:border-[#2AD693]/30 dark:bg-[#2AD693]/10 px-4 py-2.5 flex items-center gap-2 text-xs font-medium text-[#123A2E] dark:text-[#2AD693]">
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{resetFeedback}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {RESET_SECTIONS_META.map((sec) => {
                    const count = localResetCounts[sec.id];
                    return (
                      <div
                        key={sec.id}
                        className="rounded-2xl border border-[#E6DEC9] dark:border-[#1A332A] bg-[#F2ECE0] dark:bg-[#04211A] p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                              {sec.title}
                            </h3>
                            <span className="text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73] tabular-nums whitespace-nowrap">
                              {count > 0 ? `${toArabicIndicDigits(count)} عنصر` : 'افتراضي'}
                            </span>
                          </div>
                          <p className="text-xs text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                            {sec.description}
                          </p>
                        </div>

                        {onResetSection && (
                          <div className="flex items-center justify-end">
                            <InlineResetButton
                              label="إعادة ضبط"
                              confirmLabel={`تصفير ${sec.title}؟`}
                              onConfirmReset={() => handleInlineSectionReset(sec.id, sec.title)}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      <section id="app-link-share-home" aria-label="رابط التطبيق الرسمي والتثبيت والمشاركة">
        <AppLinkShareCard />
      </section>

      <section id="developer-credit-home" aria-label="صانع التطبيق والتواصل">
        <DeveloperCreditSection compact />
      </section>

      <ShareCardModal
        payload={shareCardPayload}
        onClose={() => setShareCardPayload(null)}
      />
    </div>
  );
};
