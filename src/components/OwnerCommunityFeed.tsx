import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Bell,
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  Film,
  Flame,
  Megaphone,
  Pin,
  PlayCircle,
  Sparkles,
  Trophy,
  WifiOff,
  X,
} from 'lucide-react';
import {
  CommunityChallengeItem,
  OwnerContentItem,
  OwnerCtaTab,
  OwnerNotificationInboxEntry,
  OwnerVideoItem,
  contributeToChallenge,
  readCachedChallenges,
  readCachedOwnerContent,
  readCachedOwnerVideos,
  subscribeActiveChallenges,
  subscribeActiveOwnerContent,
  subscribeActiveOwnerVideos,
} from '../services/firestoreSync';
import { toArabicIndicDigits } from '../data/quranData';
import type { AppTab } from './TopBar';
import type { DhikrItem } from '../data/adhkarData';

interface OwnerCommunityFeedProps {
  user: User | null;
  onNavigate: (tab: AppTab) => void;
  onSaveOwnerDhikrToPersonal?: (item: Omit<DhikrItem, 'id' | 'isCustom'>) => void;
  onSignIn: () => Promise<void>;
}

const LOCAL_CHALLENGE_PROGRESS_KEY = 'alhamdulillah_challenge_progress_v1';

function readLocalChallengeProgress(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LOCAL_CHALLENGE_PROGRESS_KEY);
    if (raw) return JSON.parse(raw) as Record<string, number>;
  } catch {
    // ignore
  }
  return {};
}

function getSafeExternalUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    // invalid URL
  }
  return null;
}

function extractYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (u.pathname.startsWith('/shorts/')) {
        const id = u.pathname.replace('/shorts/', '').split('/')[0];
        if (id) return `https://www.youtube.com/embed/${id}`;
      }
      if (u.pathname.startsWith('/embed/')) return rawUrl;
    }
    if (u.hostname === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
  } catch {
    // ignore
  }
  return null;
}

function isDirectVideoFile(rawUrl: string): boolean {
  return /\.(mp4|webm|m4v|ogg)(\?|#|$)/i.test(rawUrl);
}

export const OwnerCommunityFeed: React.FC<OwnerCommunityFeedProps> = ({
  user,
  onNavigate,
  onSaveOwnerDhikrToPersonal,
  onSignIn,
}) => {
  const [ownerItems, setOwnerItems] = useState<OwnerContentItem[]>(() => readCachedOwnerContent());
  const [ownerVideos, setOwnerVideos] = useState<OwnerVideoItem[]>(() => readCachedOwnerVideos());
  const [challenges, setChallenges] = useState<CommunityChallengeItem[]>(() => readCachedChallenges());
  const [localProgress, setLocalProgress] = useState<Record<string, number>>(() =>
    readLocalChallengeProgress()
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedDhikrId, setSavedDhikrId] = useState<string | null>(null);
  const [busyChallengeId, setBusyChallengeId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let unsubContent: (() => void) | undefined;
    let unsubVideos: (() => void) | undefined;
    let unsubChallenges: (() => void) | undefined;

    try {
      unsubContent = subscribeActiveOwnerContent(setOwnerItems);
    } catch {
      // keep cached fallback when offline
    }
    try {
      unsubVideos = subscribeActiveOwnerVideos(setOwnerVideos);
    } catch {
      // keep cached fallback when offline
    }
    try {
      unsubChallenges = subscribeActiveChallenges(setChallenges);
    } catch {
      // keep cached fallback when offline
    }

    return () => {
      unsubContent?.();
      unsubVideos?.();
      unsubChallenges?.();
    };
  }, []);

  if (ownerItems.length === 0 && ownerVideos.length === 0 && challenges.length === 0) {
    return null;
  }

  const handleCopyItem = async (item: OwnerContentItem) => {
    try {
      await navigator.clipboard.writeText(`${item.title}\n${item.body}`);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveToMyAdhkar = (item: OwnerContentItem) => {
    if (!onSaveOwnerDhikrToPersonal) return;
    onSaveOwnerDhikrToPersonal({
      category: item.kind === 'dua' ? 'duas' : 'hisn_selected',
      title: item.title,
      text: item.body,
      target: 1,
      reference: item.reference || 'مختار من تطبيق الحمدلله',
    });
    setSavedDhikrId(item.id);
    setTimeout(() => setSavedDhikrId(null), 2000);
  };

  const handleContribute = async (ch: CommunityChallengeItem, delta: number) => {
    const prevMine = localProgress[ch.id] || 0;
    const isFirstOnDevice = prevMine === 0;
    const nextProgress = { ...localProgress, [ch.id]: prevMine + delta };
    setLocalProgress(nextProgress);
    try {
      localStorage.setItem(LOCAL_CHALLENGE_PROGRESS_KEY, JSON.stringify(nextProgress));
    } catch {
      // ignore
    }

    setChallenges((prev) =>
      prev.map((item) =>
        item.id === ch.id
          ? {
              ...item,
              totalCompletions: item.totalCompletions + delta,
              participantsCount: isFirstOnDevice ? item.participantsCount + 1 : item.participantsCount,
            }
          : item
      )
    );

    if (user) {
      setBusyChallengeId(ch.id);
      try {
        await contributeToChallenge({
          challengeId: ch.id,
          deltaCount: delta,
          isFirstContributionOnDevice: isFirstOnDevice,
        });
      } catch {
        // local optimistic state remains safely saved on device
      } finally {
        setBusyChallengeId(null);
      }
    }
  };

  const ctaLabelForTab = (tab: OwnerCtaTab): string => {
    switch (tab) {
      case 'ai_scholar':
        return 'اسأل العالم الذكي';
      case 'quiz':
        return 'ابدأ المسابقة';
      case 'adhkar':
        return 'افتح الأذكار';
      case 'quran':
        return 'افتح المصحف';
      case 'tasbih':
        return 'افتح المسبحة';
      case 'prayers':
        return 'افتح المواقيت';
      case 'radio':
        return 'استمع للراديو';
      case 'treasures':
        return 'الواحة والتقويم';
      default:
        return 'انتقال';
    }
  };

  return (
    <section
      aria-label="فيديوهات ورسائل وتنبيهات وتحديات تطبيق الحمدلله"
      className="space-y-4"
    >
      {/* Owner Curated Videos Library (Persisted Offline) */}
      {ownerVideos.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#123A2E] dark:bg-[#D4AF5A] text-[#E7C97E] dark:text-[#04221B] flex items-center justify-center shrink-0">
                <Film className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#FFF3CD]">
                فيديوهات ومقاطع «الحمدلله» ({toArabicIndicDigits(ownerVideos.length)})
              </h2>
            </div>
            <span className="text-[11px] font-bold text-[#0B5D47] dark:text-[#2AD693]">
              محفوظة في التطبيق
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ownerVideos.slice(0, 6).map((vid) => {
              const ytEmbed = extractYouTubeEmbedUrl(vid.videoUrl);
              const isMp4 = isDirectVideoFile(vid.videoUrl);
              const safeUrl = getSafeExternalUrl(vid.videoUrl);
              const safeThumb = getSafeExternalUrl(vid.thumbnailUrl);

              return (
                <article
                  key={vid.id}
                  className="rounded-2xl glass-surface border border-[#D4AF5A]/50 bg-white/85 dark:bg-[#04221B]/72 overflow-hidden shadow-md flex flex-col justify-between"
                >
                  <div className="bg-black/80 aspect-video relative flex items-center justify-center overflow-hidden">
                    {isOnline && ytEmbed ? (
                      <iframe
                        src={ytEmbed}
                        title={vid.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    ) : isOnline && isMp4 ? (
                      <video
                        src={vid.videoUrl}
                        poster={safeThumb || undefined}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full relative flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-[#123A2E] to-[#081F19] text-[#FAF6EE]">
                        {safeThumb && (
                          <img
                            src={safeThumb}
                            alt={vid.title}
                            className="absolute inset-0 w-full h-full object-cover opacity-35"
                          />
                        )}
                        <div className="relative z-10 space-y-2">
                          {isOnline ? (
                            <PlayCircle className="w-10 h-10 text-[#E7C97E] mx-auto" aria-hidden="true" />
                          ) : (
                            <WifiOff className="w-8 h-8 text-[#E7C97E] mx-auto" aria-hidden="true" />
                          )}
                          <p className="text-xs font-bold text-[#F5D996]">
                            {isOnline
                              ? 'اضغط لفتح الفيديو ومشاهدته'
                              : 'محفوظ في سجلك — سيعمل البث فور عودة الإنترنت'}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="text-[#B78428] dark:text-[#E7C97E]">
                          {vid.isPinned ? 'فيديو مثبّت' : 'مقطع مختار'}
                        </span>
                      </div>
                      <h3 className="font-amiri text-lg sm:text-xl font-bold text-[#0E1D17] dark:text-white">
                        {vid.title}
                      </h3>
                      {vid.description && (
                        <p className="text-xs text-[#495E55] dark:text-[#C8DCD3] leading-relaxed">
                          {vid.description}
                        </p>
                      )}
                    </div>

                    {safeUrl && (
                      <div className="pt-2 border-t border-[#E6DEC9] dark:border-[#D4AF5A]/20 flex justify-end">
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#123A2E] hover:bg-[#0D2B22] dark:bg-[#D4AF5A] text-[#FAF6EE] dark:text-[#08221B] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <PlayCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>فتح المشغل الكامل</span>
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Community Challenges */}
      {challenges.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {challenges.map((ch) => {
            const myCount = localProgress[ch.id] || 0;
            const totalPct = Math.min(
              100,
              Math.round((ch.totalCompletions / Math.max(1, ch.goalTotal)) * 100)
            );
            const myPct = Math.min(100, Math.round((myCount / Math.max(1, ch.targetPerUser)) * 100));

            return (
              <div
                key={ch.id}
                className="rounded-2xl glass-surface border border-[#B78428]/55 dark:border-[#D4AF5A]/55 bg-white/75 dark:bg-[#04221B]/58 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-md shadow-[#B78428]/10 dark:shadow-black/35"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B78428] dark:text-[#F5D996]">
                      <Trophy className="w-4 h-4" aria-hidden="true" />
                      <span>تحدي جماعي حي</span>
                    </span>
                    <span className="text-[11px] font-semibold text-[#495E55] dark:text-[#C8DCD3] tabular-nums">
                      {toArabicIndicDigits(ch.participantsCount)} مشارك · وردك: {toArabicIndicDigits(myCount)} / {toArabicIndicDigits(ch.targetPerUser)}
                    </span>
                  </div>

                  <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    {ch.title}
                  </h3>
                  {ch.description && (
                    <p className="text-xs text-[#495E55] dark:text-[#C8DCD3] leading-relaxed">
                      {ch.description}
                    </p>
                  )}

                  <div className="rounded-xl glass-surface-soft bg-[#F2F6F4]/70 dark:bg-[#031B15]/55 border border-[#D8E3DC] dark:border-[#D4AF5A]/25 p-3.5 text-center">
                    <p className="font-amiri text-lg sm:text-xl font-bold text-[#0B5D47] dark:text-[#2AD693]">
                      {ch.dhikrPhrase}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#495E55] dark:text-[#C8DCD3] tabular-nums">
                      <span>إجمالي مشاركات الجميع: {toArabicIndicDigits(ch.totalCompletions)} من {toArabicIndicDigits(ch.goalTotal)}</span>
                      <span>{toArabicIndicDigits(totalPct)}٪</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#D8E3DC] dark:bg-[#1A332A] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#B78428] dark:bg-[#D4AF5A] transition-all duration-300"
                        style={{ width: `${totalPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="grid grid-cols-2 sm:flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyChallengeId === ch.id}
                        onClick={() => handleContribute(ch, 1)}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>ذِكر +١</span>
                      </button>

                      <button
                        type="button"
                        disabled={busyChallengeId === ch.id}
                        onClick={() => handleContribute(ch, Math.min(33, ch.targetPerUser))}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#B78428]/45 dark:border-[#D4AF5A]/55 bg-[#B78428]/10 dark:bg-[#D4AF5A]/15 text-xs font-bold text-[#B78428] dark:text-[#F5D996] inline-flex items-center justify-center whitespace-nowrap"
                      >
                        أنجزت +{toArabicIndicDigits(Math.min(33, ch.targetPerUser))}
                      </button>
                    </div>

                    {!user ? (
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693] hover:underline text-right sm:text-left"
                      >
                        سجّل لإضافة رصيدك للسحابة
                      </button>
                    ) : myPct >= 100 ? (
                      <span className="text-[11px] font-bold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        أتممت وردك!
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Owner Broadcasts, Promos, Curated Adhkar, Duas & Quotes */}
      {ownerItems.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#B78428] dark:bg-[#D4AF5A] text-white dark:text-[#04221B] flex items-center justify-center shrink-0">
                <Megaphone className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#FFF3CD]">
                رسائل وتوجيهات وإعلانات تطبيق «الحمدلله»
              </h2>
            </div>
            <span className="text-[11px] font-bold text-[#B78428] dark:text-[#E7C97E]">
              متوفرة بدون نت أيضاً
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ownerItems.slice(0, 8).map((item) => {
              const isBroadcastOrPinned =
                item.kind === 'broadcast' || item.kind === 'promo' || item.isPinned;
              const kindLabel =
                item.kind === 'promo'
                  ? 'ترويج وإعلان مختار'
                  : item.kind === 'dhikr'
                  ? 'ذكر مختار'
                  : item.kind === 'dua'
                  ? 'دعاء مختار'
                  : item.kind === 'quote'
                  ? 'حكمة مختارة'
                  : 'رسالة هامة';

              const safePromoImg = getSafeExternalUrl(item.imageUrl);
              const safeExternalAction = getSafeExternalUrl(item.actionUrl);

              return (
                <article
                  key={item.id}
                  className={`rounded-2xl glass-surface p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-shadow ${
                    isBroadcastOrPinned
                      ? 'border-2 border-[#B78428]/70 dark:border-[#D4AF5A]/80 bg-gradient-to-br from-[#FFF9EB]/85 via-white/75 to-[#FFF3D6]/75 dark:from-[#083B30]/75 dark:via-[#04241C]/68 dark:to-[#041C16]/72 shadow-lg shadow-[#B78428]/15 dark:shadow-black/45'
                      : 'border border-[#0B5D47]/35 dark:border-[#D4AF5A]/40 bg-white/70 dark:bg-[#04221B]/56'
                  }`}
                >
                  <div className="space-y-2.5">
                    {safePromoImg && (
                      <div className="rounded-xl overflow-hidden border border-[#D4AF5A]/30 aspect-[16/9]">
                        <img
                          src={safePromoImg}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 font-bold ${
                          isBroadcastOrPinned
                            ? 'text-[#996B1D] dark:text-[#F5D996]'
                            : 'text-[#0B5D47] dark:text-[#2AD693]'
                        }`}
                      >
                        {item.isPinned ? (
                          <Pin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : item.kind === 'broadcast' || item.kind === 'promo' ? (
                          <Megaphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{kindLabel}</span>
                      </span>
                      {item.reference && (
                        <span className="text-[11px] font-medium text-[#495E55] dark:text-[#C8DCD3] truncate max-w-[180px]">
                          {item.reference}
                        </span>
                      )}
                    </div>

                    <h3 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#0E1D17]/95 dark:text-[#EDF5F1] leading-relaxed whitespace-pre-line">
                      {item.body}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#D8E3DC] dark:border-[#D4AF5A]/22 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyItem(item)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#D4AF5A]/30 bg-[#F2F6F4]/80 dark:bg-[#031B15]/60 text-[11px] font-semibold text-[#495E55] dark:text-[#C8DCD3] inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        {copiedId === item.id ? (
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

                      {(item.kind === 'dhikr' || item.kind === 'dua') && onSaveOwnerDhikrToPersonal && (
                        <button
                          type="button"
                          onClick={() => handleSaveToMyAdhkar(item)}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#B78428]/45 dark:border-[#D4AF5A]/50 bg-[#B78428]/10 dark:bg-[#D4AF5A]/15 text-[11px] font-semibold text-[#B78428] dark:text-[#F5D996] inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          {savedDhikrId === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>تم الحفظ بأذكارك</span>
                            </>
                          ) : (
                            <>
                              <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>حفظ في أذكاري</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {safeExternalAction && (
                        <a
                          href={safeExternalAction}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-3.5 py-1 rounded-lg bg-[#123A2E] hover:bg-[#0D2B22] text-[#FAF6EE] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>{item.ctaLabel || 'تصفح الرابط'}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}

                      {item.ctaTab !== 'none' && (
                        <button
                          type="button"
                          onClick={() => onNavigate(item.ctaTab as AppTab)}
                          className="min-h-[36px] px-3.5 py-1 rounded-lg bg-[#B78428] hover:bg-[#996B1D] dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-white dark:text-[#04221B] text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          <span>{item.ctaLabel && !safeExternalAction ? item.ctaLabel : ctaLabelForTab(item.ctaTab)}</span>
                          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

interface OwnerInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: OwnerNotificationInboxEntry[];
  onMarkAllRead: () => void;
  onNavigate: (tab: AppTab) => void;
}

export const OwnerInboxModal: React.FC<OwnerInboxModalProps> = ({
  isOpen,
  onClose,
  entries,
  onMarkAllRead,
  onNavigate,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="صندوق إشعارات وتحديثات المالك"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-3xl glass-surface bg-[#FAF6EE] dark:bg-[#06221B] border-2 border-[#D4AF5A]/55 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-l from-[#143D31] to-[#0D2A22] border-b border-[#D4AF5A]/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Bell className="w-5 h-5 text-[#E7C97E] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-amiri text-xl font-bold text-[#FAF6EE]">
                إشعارات وتحديثات «الحمدلله»
              </h2>
              <p className="text-[11px] text-[#C8DCD3]">
                تبقى جميع منشورات وفيديوهات وتنبيهات المالك ظاهرة هنا حتى بدون نت
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {entries.some((e) => !e.read) && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-[#D4AF5A] text-[#08221B] text-[11px] font-bold whitespace-nowrap"
              >
                قراءة الكل
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الصندوق"
              className="w-9 h-9 min-h-[40px] min-w-[40px] rounded-xl bg-white/10 text-[#FAF6EE] flex items-center justify-center"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="max-h-[64vh] overflow-y-auto divide-y divide-[#E6DEC9] dark:divide-[#1A332A]">
          {entries.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="font-amiri text-xl font-bold text-[#123A2E] dark:text-[#E7C97E]">
                لا توجد إشعارات أو منشورات مسجلة بعد
              </p>
              <p className="text-xs text-[#495E55] dark:text-[#BFD3CB]">
                أي فيديو أو رسالة أو تحدٍ ينشره المالك سيُحفظ هنا تلقائياً لتصل إليه في أي وقت.
              </p>
            </div>
          ) : (
            entries.map((entry) => {
              const safeUrl = getSafeExternalUrl(entry.actionUrl);
              const kindBadge =
                entry.kindLabel ||
                (entry.sourceType === 'video'
                  ? 'فيديو جديد'
                  : entry.sourceType === 'challenge'
                  ? 'تحدي جماعي'
                  : 'تحديث وإعلان');
              return (
                <div
                  key={entry.id}
                  className={`p-4 space-y-2 ${
                    !entry.read
                      ? 'bg-[#D4AF5A]/12 dark:bg-[#D4AF5A]/10'
                      : 'bg-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#B78428] dark:text-[#E7C97E]">
                      {kindBadge} {!entry.read ? '· جديد' : ''}
                    </span>
                    <span className="text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                      {new Date(entry.createdAtMs).toLocaleDateString('ar-EG')}
                    </span>
                  </div>
                  <h3 className="font-amiri text-lg font-bold text-[#0E1D17] dark:text-[#FAF6EE]">
                    {entry.title}
                  </h3>
                  {entry.body && (
                    <p className="text-xs text-[#495E55] dark:text-[#BFD3CB] leading-relaxed">
                      {entry.body}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-[#123A2E] text-[#FAF6EE] text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <span>مشاهدة / فتح</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                    {entry.ctaTab && entry.ctaTab !== 'none' && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(entry.ctaTab as AppTab);
                          onClose();
                        }}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-[#B78428] text-white text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <span>فتح القسم</span>
                        <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
