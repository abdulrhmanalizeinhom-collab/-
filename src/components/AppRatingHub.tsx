import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  Award,
  Check,
  Download,
  Edit3,
  Heart,
  LogIn,
  Mail,
  MessageSquareHeart,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react';
import { usePublicAppStats } from '../hooks/usePublicAppStats';
import {
  AppReviewRecord,
  ReviewHighlightCategory,
  deleteAppReview,
  fetchMyLikedReviewIds,
  saveAppReview,
  subscribePublicAppReviews,
  toggleAppReviewLike,
} from '../services/firestoreSync';
import { toArabicIndicDigits } from '../data/quranData';
import {
  CommitmentOverrides,
  computeCommitmentSnapshot,
  getCommitmentStageById,
} from '../utils/commitmentStages';
import { CommitmentCertificateModal } from './CommitmentCertificateModal';

interface AppRatingHubProps {
  user: User | null;
  authReady: boolean;
  onSignIn: () => Promise<void>;
  compact?: boolean;
  embedded?: boolean;
  onOpenFullRatings?: () => void;
  sectionId?: string;
  commitmentOverrides?: CommitmentOverrides;
}

const HIGHLIGHT_CATEGORIES: { id: ReviewHighlightCategory; label: string }[] = [
  { id: 'quran', label: 'المصحف والتفسير' },
  { id: 'prayers', label: 'مواقيت الصلاة والأذان' },
  { id: 'radio', label: 'الإذاعة المصرية والراديو' },
  { id: 'adhkar', label: 'الأذكار والصلاة على النبي ﷺ' },
  { id: 'tasbih', label: 'المسبحة الإلكترونية' },
  { id: 'comfort', label: 'راحة العين وسهولة الاستخدام' },
];

const DRAFT_STORAGE_KEY = 'alhamdulillah_review_draft_v1';
const REVIEWS_CACHE_KEY = 'alhamdulillah_reviews_cache_v1';
const LOCAL_LIKES_STORAGE_KEY = 'alhamdulillah_review_likes_local_v1';

function readCachedReviews(): AppReviewRecord[] {
  try {
    const raw = localStorage.getItem(REVIEWS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function readLocalLikedIds(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(LOCAL_LIKES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, boolean>;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

const RATING_LABELS: Record<number, string> = {
  1: 'يحتاج تحسيناً',
  2: 'مقبول',
  3: 'جيد',
  4: 'ممتاز جداً',
  5: 'تطبيق رائع ومبارك',
};

export const AppRatingHub: React.FC<AppRatingHubProps> = ({
  user,
  authReady,
  onSignIn,
  compact = false,
  embedded = false,
  onOpenFullRatings,
  sectionId,
  commitmentOverrides,
}) => {
  const { stats: communityUsers, hasLoaded: hasUserStatsLoaded } = usePublicAppStats();
  const [reviews, setReviews] = useState<AppReviewRecord[]>(() => readCachedReviews());
  const [loading, setLoading] = useState(() => readCachedReviews().length === 0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filterCat, setFilterCat] = useState<'all' | ReviewHighlightCategory>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'liked'>('recent');
  const [likedByMe, setLikedByMe] = useState<Record<string, boolean>>(() => readLocalLikedIds());
  const [localLikeOffsets, setLocalLikeOffsets] = useState<Record<string, number>>({});
  const [likingId, setLikingId] = useState<string | null>(null);
  const [certificateOpen, setCertificateOpen] = useState(false);

  const commitmentSnapshot = useMemo(
    () => computeCommitmentSnapshot(commitmentOverrides),
    [
      commitmentOverrides?.totalTasbihCount,
      commitmentOverrides?.khatmaPagesRead,
      commitmentOverrides?.wirdStreakDays,
      commitmentOverrides?.todaySalawatCount,
      commitmentOverrides?.completedAdhkarCount,
      commitmentOverrides?.completedPrayersCount,
    ]
  );

  const [rating, setRating] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { rating?: number };
        if (typeof parsed.rating === 'number' && parsed.rating >= 1 && parsed.rating <= 5) {
          return parsed.rating;
        }
      }
    } catch {
      // ignore
    }
    return 5;
  });
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [authorName, setAuthorName] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { authorName?: string };
        if (typeof parsed.authorName === 'string') return parsed.authorName;
      }
    } catch {
      // ignore
    }
    return '';
  });
  const [highlightCategory, setHighlightCategory] = useState<ReviewHighlightCategory>('quran');
  const [comment, setComment] = useState<string>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { comment?: string };
        if (typeof parsed.comment === 'string') return parsed.comment;
      }
    } catch {
      // ignore
    }
    return '';
  });

  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    try {
      unsub = subscribePublicAppReviews((items) => {
        setReviews(items);
        setLoading(false);
        setLoadError(null);
        try {
          localStorage.setItem(REVIEWS_CACHE_KEY, JSON.stringify(items));
        } catch {
          // ignore
        }
      });
    } catch {
      setLoading(false);
      if (readCachedReviews().length === 0) {
        setLoadError('تعذر تحميل التقييمات السحابية حالياً.');
      }
    }
    return () => {
      unsub?.();
    };
  }, []);

  // Sync which reviews the signed-in user has already liked
  useEffect(() => {
    if (!user || reviews.length === 0) return;
    let cancelled = false;
    fetchMyLikedReviewIds(
      user.uid,
      reviews.map((r) => r.uid)
    ).then((cloudLiked) => {
      if (cancelled) return;
      setLikedByMe((prev) => {
        const merged = { ...prev, ...cloudLiked };
        try {
          localStorage.setItem(LOCAL_LIKES_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [user, reviews.length]);

  const myExistingReview = useMemo(
    () => (user ? reviews.find((r) => r.uid === user.uid) ?? null : null),
    [reviews, user]
  );

  // Sync existing cloud review or Google display name into form
  useEffect(() => {
    if (myExistingReview) {
      setRating(myExistingReview.rating);
      setAuthorName(myExistingReview.authorName);
      setHighlightCategory(myExistingReview.highlightCategory);
      setComment(myExistingReview.comment);
    } else if (user?.displayName && !authorName.trim()) {
      setAuthorName(user.displayName.split(' ').slice(0, 2).join(' ').slice(0, 60));
    }
  }, [myExistingReview, user]);

  // Save draft locally whenever fields change so guests never lose typed feedback
  useEffect(() => {
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ rating, authorName, highlightCategory, comment })
      );
    } catch {
      // ignore
    }
  }, [rating, authorName, highlightCategory, comment]);

  const stats = useMemo(() => {
    const total = reviews.length;
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    reviews.forEach((r) => {
      const k = Math.max(1, Math.min(5, Math.round(r.rating)));
      counts[k] += 1;
      sum += k;
    });
    const avg = total > 0 ? sum / total : 0;
    return { total, counts, avg };
  }, [reviews]);

  const getDisplayLikesCount = (item: AppReviewRecord): number => {
    const base = typeof item.likesCount === 'number' ? item.likesCount : 0;
    const offset = localLikeOffsets[item.uid] || 0;
    return Math.max(0, base + offset);
  };

  const filteredReviews = useMemo(() => {
    const base =
      filterCat === 'all'
        ? [...reviews]
        : reviews.filter((r) => r.highlightCategory === filterCat);
    if (sortBy === 'liked') {
      base.sort((a, b) => {
        const likesDiff =
          Math.max(0, (b.likesCount || 0) + (localLikeOffsets[b.uid] || 0)) -
          Math.max(0, (a.likesCount || 0) + (localLikeOffsets[a.uid] || 0));
        if (likesDiff !== 0) return likesDiff;
        return b.updatedAtMs - a.updatedAtMs;
      });
    }
    // Always surface the signed-in user's own account comment first
    if (user?.uid) {
      base.sort((a, b) => {
        const aMine = a.uid === user.uid ? 1 : 0;
        const bMine = b.uid === user.uid ? 1 : 0;
        return bMine - aMine;
      });
    }
    return compact ? base.slice(0, 12) : base;
  }, [reviews, filterCat, sortBy, localLikeOffsets, compact, user?.uid]);

  const handleToggleLike = async (item: AppReviewRecord) => {
    const currentlyLiked = Boolean(likedByMe[item.uid]);
    const nextLiked = !currentlyLiked;
    const nextMap = { ...likedByMe, [item.uid]: nextLiked };
    setLikedByMe(nextMap);
    try {
      localStorage.setItem(LOCAL_LIKES_STORAGE_KEY, JSON.stringify(nextMap));
    } catch {
      // ignore
    }

    if (!user) {
      // Guest: keep immediate responsive local +1/-1 on this device
      setLocalLikeOffsets((prev) => ({
        ...prev,
        [item.uid]: (prev[item.uid] || 0) + (nextLiked ? 1 : -1),
      }));
      return;
    }

    setLikingId(item.uid);
    // Optimistically reflect count in current list
    setReviews((prev) =>
      prev.map((r) =>
        r.uid === item.uid
          ? { ...r, likesCount: Math.max(0, (r.likesCount || 0) + (nextLiked ? 1 : -1)) }
          : r
      )
    );
    try {
      const updatedCount = await toggleAppReviewLike({
        reviewOwnerUid: item.uid,
        likerUid: user.uid,
        currentlyLiked,
      });
      setReviews((prev) =>
        prev.map((r) => (r.uid === item.uid ? { ...r, likesCount: updatedCount } : r))
      );
    } catch {
      // Revert if network/rule failed
      setLikedByMe((prev) => ({ ...prev, [item.uid]: currentlyLiked }));
      setReviews((prev) =>
        prev.map((r) =>
          r.uid === item.uid
            ? { ...r, likesCount: Math.max(0, (r.likesCount || 0) + (nextLiked ? -1 : 1)) }
            : r
        )
      );
    } finally {
      setLikingId(null);
    }
  };

  const handlePublishReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!user) {
      await onSignIn();
      return;
    }

    const trimmedComment = comment.trim();
    if (!trimmedComment) {
      setFeedback({ text: 'يرجى كتابة تعليق موجز يوضح تجربتك مع التطبيق.', isError: true });
      return;
    }

    setSubmitting(true);
    try {
      await saveAppReview(user.uid, {
        authorName: authorName.trim() || user.displayName || 'مستخدم كريم',
        rating,
        highlightCategory,
        comment: trimmedComment,
        commitmentStageId: commitmentSnapshot.stage.id,
        commitmentPoints: commitmentSnapshot.points,
        commitmentStreakDays: commitmentSnapshot.streakDays,
        isVerifiedAccount: Boolean(user.emailVerified ?? true),
      });
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }
      setFeedback({
        text: myExistingReview
          ? `تم تحديث تعليقك وشارة مرحلتك «${commitmentSnapshot.stage.titleAr}» بنجاح.`
          : `تم نشر تعليقك بشارة مرحلة «${commitmentSnapshot.stage.titleAr}» بنجاح، جزاك الله خيراً.`,
      });
    } catch {
      setFeedback({
        text: 'تعذر حفظ التقييم سحابياً الآن. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.',
        isError: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMyReview = async () => {
    if (!user) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await deleteAppReview(user.uid);
      setConfirmDelete(false);
      setComment('');
      setRating(5);
      setFeedback({ text: 'تم حذف تقييمك من السحابة.' });
    } catch {
      setFeedback({ text: 'تعذر حذف التقييم حالياً.', isError: true });
    } finally {
      setDeleting(false);
    }
  };

  const effectiveStars = hoverRating ?? rating;

  return (
    <section
      id={sectionId}
      className={
        embedded
          ? 'space-y-4 sm:space-y-5'
          : 'rounded-2xl sm:rounded-3xl glass-surface border border-[#B78428]/45 dark:border-[#D4AF5A]/50 bg-white/75 dark:bg-[#04221B]/58 p-4 sm:p-7 space-y-5 sm:space-y-6 shadow-lg shadow-[#0B5D47]/10 dark:shadow-black/35 scroll-mt-20'
      }
    >
      {/* Eye-Catching Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-[#D8E3DC] dark:border-[#D4AF5A]/22 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#B78428] dark:text-[#F5D996]">
            <MessageSquareHeart className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>تقييم التطبيق ومشاركات المستخدمين الحقيقية · متاح للجميع</span>
          </div>
          <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
            تقييم التطبيق وعدد المستخدمين
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <a
            href="#review-comment"
            className="flex-1 sm:flex-initial min-h-[42px] px-4 py-1.5 rounded-xl bg-[#B78428] hover:bg-[#996B1D] dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-white dark:text-[#04221B] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>قيّم واكتب تعليقك</span>
          </a>

          {compact && onOpenFullRatings && (
            <button
              type="button"
              onClick={onOpenFullRatings}
              className="flex-1 sm:flex-initial min-h-[42px] px-3.5 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#D4AF5A]/30 bg-[#F2F6F4]/75 dark:bg-[#031B15]/60 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] hover:border-[#0B5D47] inline-flex items-center justify-center whitespace-nowrap"
            >
              كل التقييمات ({toArabicIndicDigits(stats.total)})
            </button>
          )}
        </div>
      </div>

      {/* Public Aggregate User Counts Visible to All Visitors (No PII) */}
      <div
        aria-label="إحصائيات عدد مستخدمي التطبيق للجميع"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3"
      >
        <div className="rounded-2xl border border-[#0B5D47]/25 dark:border-[#2AD693]/30 bg-[#0B5D47]/8 dark:bg-[#062920]/65 px-3.5 py-3 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693]">
            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>إجمالي المستخدمين</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {hasUserStatsLoaded ? toArabicIndicDigits(communityUsers.totalUsers) : '—'}
          </div>
          <div className="text-[11px] text-[#495E55] dark:text-[#93ACA1] tabular-nums">
            خلال ٧ أيام: {hasUserStatsLoaded ? toArabicIndicDigits(communityUsers.activeLast7Days) : '—'}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#D4AF5A]/25 bg-[#F2F6F4]/75 dark:bg-[#031B15]/60 px-3.5 py-3 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73]">
            <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>نشط اليوم / الآن</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {hasUserStatsLoaded ? toArabicIndicDigits(communityUsers.activeToday) : '—'}
          </div>
          <div className="text-[11px] text-[#495E55] dark:text-[#93ACA1] tabular-nums">
            متصل حالياً: {hasUserStatsLoaded ? toArabicIndicDigits(communityUsers.liveNowCount) : '—'}
          </div>
        </div>

        <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#D4AF5A]/25 bg-[#F2F6F4]/75 dark:bg-[#031B15]/60 px-3.5 py-3 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693]">
            <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>مثبّت كتطبيق</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {hasUserStatsLoaded ? toArabicIndicDigits(communityUsers.installedPwaCount) : '—'}
          </div>
          <div className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
            على الهاتف والكمبيوتر
          </div>
        </div>

        <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#D4AF5A]/25 bg-[#F2F6F4]/75 dark:bg-[#031B15]/60 px-3.5 py-3 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73]">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>حسابات مسجلة</span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {hasUserStatsLoaded ? toArabicIndicDigits(communityUsers.signedInCount) : '—'}
          </div>
          <div className="text-[11px] text-[#495E55] dark:text-[#93ACA1] tabular-nums">
            التقييمات المنشورة: {toArabicIndicDigits(stats.total)}
          </div>
        </div>
      </div>

      {/* 2-Column Split: Rating Distribution + Interactive Submit Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
        {/* Left / Summary + Distribution Bars */}
        <div className="lg:col-span-5 rounded-2xl glass-surface-soft border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4]/70 dark:bg-[#031B15]/55 p-4 sm:p-5 flex flex-col justify-between gap-4 sm:gap-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-amiri text-4xl sm:text-5xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                {stats.total > 0 ? stats.avg.toFixed(1) : '—'}
              </div>
              <div className="flex items-center gap-1 mt-1" aria-label={`متوسط التقييم ${stats.avg.toFixed(1)} من 5`}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      stats.avg >= star - 0.3
                        ? 'text-[#B78428] fill-[#B78428] dark:text-[#E3BF73] dark:fill-[#E3BF73]'
                        : 'text-[#C4D4CA] dark:text-[#254439]'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <p className="text-xs text-[#495E55] dark:text-[#BFD3CB] mt-1 tabular-nums">
                {stats.total > 0
                  ? `بناءً على ${toArabicIndicDigits(stats.total)} تقييم سحابي`
                  : 'كن أول من يقيّم التطبيق'}
              </p>
            </div>

            <div className="text-center px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#04221B]/65 border border-[#D8E3DC] dark:border-[#D4AF5A]/25">
              <div className="text-lg font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                {stats.total > 0
                  ? `${Math.round(((stats.counts[5] + stats.counts[4]) / stats.total) * 100)}%`
                  : '١٠٠٪'}
              </div>
              <div className="text-[11px] text-[#495E55] dark:text-[#BFD3CB]">نسبة الرضا</div>
            </div>
          </div>

          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.counts[star] || 0;
              const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2.5 text-xs">
                  <span className="w-10 text-[#0E1D17] dark:text-[#EDF5F1] font-semibold tabular-nums whitespace-nowrap">
                    {toArabicIndicDigits(star)} ★
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-[#D8E3DC] dark:bg-[#1A332A] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#B78428] dark:bg-[#D4AF5A] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-9 text-end text-[#495E55] dark:text-[#BFD3CB] tabular-nums">
                    {toArabicIndicDigits(count)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right / Account-First Interactive Star & Comment Form */}
        {!user ? (
          <div className="lg:col-span-7 rounded-2xl glass-surface-soft border border-[#B78428]/45 dark:border-[#D4AF5A]/45 bg-gradient-to-br from-[#FBF7EE] via-[#F2F6F4] to-white dark:from-[#0A2D24] dark:via-[#06221B] dark:to-[#031B15] p-5 sm:p-6 flex flex-col justify-center items-center text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 border border-[#0B5D47]/30 dark:border-[#2AD693]/35 flex items-center justify-center">
              <Award className="w-7 h-7 text-[#B78428] dark:text-[#F5D996]" aria-hidden="true" />
            </div>

            <div className="space-y-1.5 max-w-md">
              <h3 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                سجّل دخولك بحسابك أولاً للتعليق
              </h3>
              <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#BFD3CB] leading-relaxed">
                لإضافة تعليقك وتقييمك يتم ربطه تلقائياً بحسابك الموثّق، ويظهر بجانب اسمك{' '}
                <strong className="text-[#0B5D47] dark:text-[#2AD693]">وسام مرحلة التزامك</strong>{' '}
                مع شهادة إنجاز خاصة مرتبطة ببريدك الإلكتروني.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-1 rounded-lg border border-[#0B5D47]/25 bg-[#0B5D47]/8 text-[#0B5D47] dark:border-[#2AD693]/30 dark:bg-[#2AD693]/12 dark:text-[#2AD693] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>حساب موثّق</span>
              </span>
              <span className="px-2.5 py-1 rounded-lg border border-[#B78428]/35 bg-[#B78428]/10 text-[#8F6113] dark:border-[#E3BF73]/35 dark:bg-[#E3BF73]/12 dark:text-[#F5D996] inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>٦ مراحل التزام تصاعدية</span>
              </span>
              <span className="px-2.5 py-1 rounded-lg border border-[#D8E3DC] bg-white dark:border-[#254439] dark:bg-[#0B261E] text-[#495E55] dark:text-[#BFD3CB] inline-flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-[#B78428]" aria-hidden="true" />
                <span>شهادة ببريدك الإلكتروني لك وحدك</span>
              </span>
            </div>

            <button
              type="button"
              disabled={!authReady}
              onClick={() => void onSignIn()}
              className="w-full sm:w-auto min-h-[46px] px-7 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#041D17] text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>تسجيل الدخول بحساب Google أولاً</span>
            </button>
          </div>
        ) : (
        <form
          onSubmit={handlePublishReview}
          className="lg:col-span-7 rounded-2xl glass-surface-soft border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4]/70 dark:bg-[#031B15]/55 p-4 sm:p-5 flex flex-col justify-between gap-4"
        >
          {/* Signed-in Account + Live Commitment Stage Bar */}
          <div className="rounded-xl border border-[#0B5D47]/28 dark:border-[#D4AF5A]/30 bg-white/90 dark:bg-[#0A2920] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#041D17] font-bold text-sm flex items-center justify-center shrink-0">
                  {(authorName || user.displayName || 'م').charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                      {authorName.trim() || user.displayName || 'مستخدم كريم'}
                    </span>
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] text-[10px] font-bold">
                      <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                      <span>موثّق</span>
                    </span>
                  </div>
                  {user.email && (
                    <p
                      className="text-[10px] text-[#495E55] dark:text-[#A3C5B8] inline-flex items-center gap-1 truncate max-w-full"
                      dir="ltr"
                    >
                      <Mail className="w-3 h-3 text-[#B78428] shrink-0" aria-hidden="true" />
                      <span className="truncate">{user.email}</span>
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCertificateOpen(true)}
                className={`min-h-[34px] px-3 py-1 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 transition-transform active:scale-95 ${commitmentSnapshot.stage.badgeClass}`}
              >
                <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{commitmentSnapshot.stage.titleAr}</span>
                <span className="opacity-80 tabular-nums">({toArabicIndicDigits(commitmentSnapshot.points)})</span>
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-[#495E55] dark:text-[#A3C5B8] font-semibold">
                <span>
                  {commitmentSnapshot.nextStage
                    ? `باقي ${toArabicIndicDigits(commitmentSnapshot.pointsToNext)} نقطة لمرحلة «${commitmentSnapshot.nextStage.titleAr}»`
                    : 'بلغت أعلى مرحلة التزام: قدوة الإحسان'}
                </span>
                <button
                  type="button"
                  onClick={() => setCertificateOpen(true)}
                  className="text-[#B78428] dark:text-[#F5D996] hover:underline font-bold"
                >
                  عرض المراحل والشهادة
                </button>
              </div>
              <div className="h-1.5 rounded-full bg-[#D8E3DC] dark:bg-[#173A2E] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#D4AF5A] to-[#0B5D47] dark:to-[#2AD693] transition-all duration-500"
                  style={{ width: `${commitmentSnapshot.progressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                {myExistingReview ? 'تقييمك المنشور (يمكنك تعديله):' : 'اختر عدد النجوم:'}
              </span>
              <span className="text-xs font-semibold text-[#B78428] dark:text-[#E3BF73]">
                {RATING_LABELS[effectiveStars]} ({toArabicIndicDigits(effectiveStars)} / ٥)
              </span>
            </div>

            <div className="grid grid-cols-5 sm:flex sm:items-center gap-1.5 w-full sm:w-auto" role="radiogroup" aria-label="التقييم بالنجوم">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= effectiveStars;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} نجوم`}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    onClick={() => setRating(star)}
                    className="h-11 sm:w-11 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] flex items-center justify-center transition-transform active:scale-95"
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        filled
                          ? 'text-[#B78428] fill-[#B78428] dark:text-[#E3BF73] dark:fill-[#E3BF73]'
                          : 'text-[#C4D4CA] dark:text-[#3A4A43]'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="review-author-name"
                  className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1"
                >
                  الاسم المعروض
                </label>
                <input
                  id="review-author-name"
                  type="text"
                  maxLength={60}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="اكتب اسمك هنا..."
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>

              <div>
                <label
                  htmlFor="review-highlight-cat"
                  className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1"
                >
                  أكثر ميزة أعجبتك
                </label>
                <select
                  id="review-highlight-cat"
                  value={highlightCategory}
                  onChange={(e) => setHighlightCategory(e.target.value as ReviewHighlightCategory)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  {HIGHLIGHT_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] text-[#495E55] dark:text-[#93ACA1] mb-1">
                <label htmlFor="review-comment" className="font-semibold">
                  رأيك أو اقتراحك
                </label>
                <span className="tabular-nums">{comment.length} / ٤٠٠</span>
              </div>
              <textarea
                id="review-comment"
                rows={3}
                maxLength={400}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="اكتب تجربتك مع التطبيق أو أي ميزة تود تحسينها..."
                className="w-full p-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] resize-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="submit"
                disabled={submitting || !authReady}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
              >
                {myExistingReview ? (
                  <>
                    <Edit3 className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'جاري التحديث...' : 'تحديث التعليق والمرحلة'}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{submitting ? 'جاري النشر...' : 'نشر التعليق بحسابك'}</span>
                  </>
                )}
              </button>

              {myExistingReview && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full sm:w-auto min-h-[44px] px-3.5 py-2 rounded-xl border border-red-300 dark:border-red-800/60 text-xs font-semibold text-red-700 dark:text-red-300 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>حذف تقييمي</span>
                </button>
              )}

              {myExistingReview && confirmDelete && (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDeleteMyReview}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-red-700 text-white text-xs font-bold whitespace-nowrap"
                  >
                    {deleting ? 'جاري الحذف...' : 'تأكيد الحذف'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#495E55] dark:text-[#93ACA1]"
                  >
                    إلغاء
                  </button>
                </div>
              )}
            </div>
          </div>

          {feedback && (
            <p
              className={`text-xs font-medium inline-flex items-center gap-1.5 ${
                feedback.isError
                  ? 'text-red-700 dark:text-red-400'
                  : 'text-[#0B5D47] dark:text-[#2AD693]'
              }`}
            >
              {!feedback.isError && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span>{feedback.text}</span>
            </p>
          )}
        </form>
        )}
      </div>

      {/* Filter, Sort & Community Reviews Feed */}
      <div className="space-y-3 pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A]">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              آراء ومشاركات المستخدمين
            </h3>
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] text-[11px]">
              <button
                type="button"
                onClick={() => setSortBy('recent')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  sortBy === 'recent'
                    ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                    : 'text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                الأحدث
              </button>
              <button
                type="button"
                onClick={() => setSortBy('liked')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  sortBy === 'liked'
                    ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                    : 'text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                الأكثر إعجاباً
              </button>
            </div>
          </div>

          <div className="flex items-center sm:flex-wrap gap-1 p-1 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setFilterCat('all')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filterCat === 'all'
                  ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'text-[#495E55] dark:text-[#93ACA1]'
              }`}
            >
              الكل ({toArabicIndicDigits(reviews.length)})
            </button>
            {HIGHLIGHT_CATEGORIES.slice(0, compact ? 4 : 6).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilterCat(cat.id)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  filterCat === cat.id
                    ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                    : 'text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-6 text-center text-xs text-[#495E55] dark:text-[#93ACA1]">
            جاري تحميل التقييمات السحابية...
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-5 text-center text-xs text-amber-900 dark:text-amber-200">
            {loadError}
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-6 text-center text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1]">
            لا توجد تقييمات في هذا التصنيف بعد. شارك بتقييمك الآن ليظهر هنا للجميع.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredReviews.map((item, idx) => {
              const catLabel =
                HIGHLIGHT_CATEGORIES.find((c) => c.id === item.highlightCategory)?.label ??
                'تجربة عامة';
              const isMine = user?.uid === item.uid;
              const isLiked = Boolean(likedByMe[item.uid]);
              const likesTotal = getDisplayLikesCount(item);
              const isFeaturedComment = idx < 2 || likesTotal >= 3;
              const stageInfo = getCommitmentStageById(
                isMine ? commitmentSnapshot.stage.id : item.commitmentStageId
              );
              const displayPoints = isMine
                ? Math.max(item.commitmentPoints || 0, commitmentSnapshot.points)
                : item.commitmentPoints || 0;

              return (
                <article
                  key={item.uid}
                  className={`rounded-2xl border p-4 sm:p-4.5 flex flex-col justify-between gap-3 transition-shadow ${
                    isMine
                      ? 'border-[#0B5D47]/60 dark:border-[#2AD693]/60 bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 shadow-sm'
                      : isFeaturedComment
                      ? 'border-[#B78428]/55 dark:border-[#D4AF5A]/55 bg-white/85 dark:bg-[#062920]/70 shadow-md shadow-[#B78428]/8'
                      : 'border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4]/75 dark:bg-[#031B15]/60'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                            {item.authorName}
                          </span>
                          {item.isVerifiedAccount !== false && (
                            <span
                              title="حساب موثّق"
                              className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#0B5D47] dark:text-[#2AD693]"
                            >
                              <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                            </span>
                          )}
                          <span
                            title={`${stageInfo.titleAr}${
                              displayPoints > 0 ? ` · ${displayPoints} نقطة التزام` : ''
                            }`}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${stageInfo.badgeClass}`}
                          >
                            <Award className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                            <span>{stageInfo.titleAr}</span>
                          </span>
                          {isMine && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#041D17] font-bold">
                              تعليقك
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="text-[#B78428] dark:text-[#E3BF73] font-medium">
                            {catLabel}
                          </span>
                          {isMine && user?.email && (
                            <>
                              <span aria-hidden="true" className="text-[#495E55]">·</span>
                              <span className="text-[#495E55] dark:text-[#A3C5B8] text-[10px]" dir="ltr">
                                {user.email}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0" aria-label={`${item.rating} من 5 نجوم`}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= item.rating
                                ? 'text-[#B78428] fill-[#B78428] dark:text-[#E3BF73] dark:fill-[#E3BF73]'
                                : 'text-[#C4D4CA] dark:text-[#254439]'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed">
                      {item.comment}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#D8E3DC]/80 dark:border-[#1A332A] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={likingId === item.uid}
                      onClick={() => handleToggleLike(item)}
                      aria-pressed={isLiked}
                      className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        isLiked
                          ? 'border-[#0B5D47] dark:border-[#2AD693] bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693]'
                          : 'border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[#495E55] dark:text-[#93ACA1] hover:text-[#0B5D47] dark:hover:text-[#2AD693]'
                      }`}
                    >
                      {isLiked ? (
                        <Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      ) : (
                        <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{isLiked ? 'أعجبني' : 'إعجاب'}</span>
                      {likesTotal > 0 && (
                        <span className="tabular-nums font-bold">
                          ({toArabicIndicDigits(likesTotal)})
                        </span>
                      )}
                    </button>

                    {isMine ? (
                      <button
                        type="button"
                        onClick={() => setCertificateOpen(true)}
                        className="text-[11px] font-bold text-[#B78428] dark:text-[#F5D996] hover:underline inline-flex items-center gap-1"
                      >
                        <Award className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>شهادتي</span>
                      </button>
                    ) : !user && isLiked ? (
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="text-[11px] font-medium text-[#B78428] dark:text-[#E3BF73] hover:underline"
                      >
                        سجّل ليظهر إعجابك للجميع
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {user && (
        <CommitmentCertificateModal
          open={certificateOpen}
          onClose={() => setCertificateOpen(false)}
          user={user}
          displayName={authorName.trim() || user.displayName || 'مستخدم كريم'}
          snapshot={commitmentSnapshot}
        />
      )}
    </section>
  );
};
