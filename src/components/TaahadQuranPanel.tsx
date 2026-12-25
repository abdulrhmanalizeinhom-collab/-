import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  Headphones,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  Share2,
  Sparkles,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import {
  AyahItem,
  SURAHS_META,
  fetchSurahAyahs,
  toArabicIndicDigits,
} from '../data/quranData';
import { AYAH_RECITERS, getAyahAudioUrl } from '../data/tafsirData';
import { dispatchOpenAiWidget } from '../utils/aiChatStorage';
import {
  ReviewOutcome,
  TaahadState,
  countQuranLetters,
  formatRelativeReviewDate,
  getEarnedBadges,
  getLast7DaysStats,
  getMasteryLevelLabel,
  getTodayKey,
  loadTaahadState,
  logTaahadReading,
  recordSurahReview,
  resetTaahadState,
  updateTaahadDailyGoal,
} from '../utils/taahadTracker';
import { InlineResetButton } from './InlineResetButton';

interface TaahadQuranPanelProps {
  selectedSurah: number;
  onSelectSurah: (surahNumber: number) => void;
  quranFontType?: 'default' | 'uthmani';
}

type MaskMode = 'full' | 'mask30' | 'mask60' | 'quiz';
type ReviewFilter = 'due' | 'upcoming' | 'mastered' | 'learning';
type RepeatCount = 1 | 3 | 5 | 0; // 0 = infinite loop

interface CoachQuestion {
  question: string;
  hint: string;
  answer: string;
}

interface CoachData {
  surahNumber: number;
  surahName: string;
  themeSummary: string;
  tips: string[];
  questions: CoachQuestion[];
}

const AYAHS_PER_PAGE = 25;
const GOAL_PRESETS = [500, 1000, 2000, 5000];
const DEFAULT_TEACHER_RECITER =
  AYAH_RECITERS.find((r) => r.id === 'husary-muallim') ?? AYAH_RECITERS[0];

function shouldMaskWord(ayahNum: number, wordIdx: number, mode: MaskMode): boolean {
  if (mode === 'full') return false;
  if (mode === 'quiz') return true;
  const seed = (ayahNum * 37 + wordIdx * 17 + 13) % 10;
  return mode === 'mask30' ? seed < 3 : seed < 6;
}

export const TaahadQuranPanel: React.FC<TaahadQuranPanelProps> = ({
  selectedSurah,
  onSelectSurah,
  quranFontType = 'uthmani',
}) => {
  const [state, setState] = useState<TaahadState>(loadTaahadState);
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [maskMode, setMaskMode] = useState<MaskMode>('mask30');
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [revealedAyahs, setRevealedAyahs] = useState<Record<number, boolean>>({});
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('due');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Audio shadowing & repeat loop state
  const [reciterId, setReciterId] = useState(DEFAULT_TEACHER_RECITER.id);
  const [repeatCount, setRepeatCount] = useState<RepeatCount>(3);
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);
  const [playIteration, setPlayIteration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const repeatTrackerRef = useRef<{ ayah: number; done: number; repeat: RepeatCount }>({
    ayah: 0,
    done: 0,
    repeat: 3,
  });

  // AI Coach state (Mutashabihat, theme links & interactive quiz)
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [coachData, setCoachData] = useState<CoachData | null>(null);
  const [revealedCoachHints, setRevealedCoachHints] = useState<Record<number, boolean>>({});
  const [revealedCoachAnswers, setRevealedCoachAnswers] = useState<Record<number, boolean>>({});

  const surahMeta = useMemo(
    () => SURAHS_META.find((s) => s.number === selectedSurah) ?? SURAHS_META[0],
    [selectedSurah]
  );

  const selectedReciter = useMemo(
    () => AYAH_RECITERS.find((r) => r.id === reciterId) ?? DEFAULT_TEACHER_RECITER,
    [reciterId]
  );

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setPlayingAyah(null);
    setPlayIteration(0);
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPageIndex(0);
    setRevealedKeys({});
    setRevealedAyahs({});
    setCoachData(null);
    setCoachError(null);
    setRevealedCoachHints({});
    setRevealedCoachAnswers({});
    stopAudio();

    fetchSurahAyahs(selectedSurah)
      .then((res) => {
        if (active) setAyahs(res);
      })
      .catch(() => {
        if (active) setAyahs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedSurah]);

  const surahLetters = useMemo(
    () => ayahs.reduce((sum, a) => sum + countQuranLetters(a.text), 0),
    [ayahs]
  );
  const surahHasanat = surahLetters * 10;

  const totalPages = Math.max(1, Math.ceil(ayahs.length / AYAHS_PER_PAGE));
  const pagedAyahs = useMemo(() => {
    const start = pageIndex * AYAHS_PER_PAGE;
    return ayahs.slice(start, start + AYAHS_PER_PAGE);
  }, [ayahs, pageIndex]);

  const todayKey = getTodayKey();
  const todayStats = state.dailyLogs[todayKey] ?? { letters: 0, ayahs: 0, sessions: 0 };
  const totalHasanat = state.totalLetters * 10;
  const dailyGoalPct = Math.min(
    100,
    Math.round((todayStats.letters / Math.max(1, state.dailyLetterGoal)) * 100)
  );
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - dailyGoalPct / 100);

  const weekStats = useMemo(() => getLast7DaysStats(state), [state]);
  const maxWeekLetters = useMemo(
    () => Math.max(100, ...weekStats.map((d) => d.letters)),
    [weekStats]
  );
  const badges = useMemo(() => getEarnedBadges(state), [state]);
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;

  const currentMastery = state.surahMastery[selectedSurah];
  const masteredSurahsCount = useMemo(
    () => Object.values(state.surahMastery).filter((r) => r.level === 'mastered').length,
    [state.surahMastery]
  );
  const overallMasteryPct = useMemo(() => {
    const records = Object.values(state.surahMastery);
    if (records.length === 0) return 0;
    const sum = records.reduce((acc, r) => acc + r.masteryPct, 0);
    return Math.round(sum / 114);
  }, [state.surahMastery]);

  const nowMs = Date.now();
  const reviewLists = useMemo(() => {
    const all = Object.values(state.surahMastery);
    return {
      due: all
        .filter((r) => r.nextReviewMs <= nowMs)
        .sort((a, b) => a.nextReviewMs - b.nextReviewMs),
      upcoming: all
        .filter((r) => r.nextReviewMs > nowMs && r.level !== 'mastered')
        .sort((a, b) => a.nextReviewMs - b.nextReviewMs),
      mastered: all
        .filter((r) => r.level === 'mastered')
        .sort((a, b) => b.lastReviewedMs - a.lastReviewedMs),
      learning: all
        .filter((r) => r.level === 'learning' || r.level === 'firm')
        .sort((a, b) => b.masteryPct - a.masteryPct),
    };
  }, [state.surahMastery, nowMs]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 3600);
  };

  const handlePlayAyahLoop = (ayahNumberInSurah: number) => {
    if (playingAyah === ayahNumberInSurah) {
      stopAudio();
      return;
    }

    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;
    repeatTrackerRef.current = {
      ayah: ayahNumberInSurah,
      done: 1,
      repeat: repeatCount,
    };

    const url = getAyahAudioUrl(selectedSurah, ayahNumberInSurah, selectedReciter.folder);
    audio.src = url;
    audio.onended = () => {
      const tracker = repeatTrackerRef.current;
      const shouldLoop = tracker.repeat === 0 || tracker.done < tracker.repeat;
      if (shouldLoop && tracker.ayah === ayahNumberInSurah) {
        tracker.done += 1;
        setPlayIteration(tracker.done);
        audio.currentTime = 0;
        void audio.play().catch(() => stopAudio());
      } else {
        stopAudio();
      }
    };
    audio.onerror = () => {
      stopAudio();
      showToast('تعذّر تشغيل صوت الآية حالياً، تحقق من الاتصال أو جرّب قارئاً آخر.');
    };

    setPlayingAyah(ayahNumberInSurah);
    setPlayIteration(1);
    void audio.play().catch(() => {
      stopAudio();
      showToast('اضغط مجدداً لتشغيل تلاوة الآية.');
    });
  };

  const handleLogReading = () => {
    if (surahLetters <= 0) return;
    const next = logTaahadReading(state, {
      letters: surahLetters,
      ayahsCount: ayahs.length,
    });
    setState(next);
    showToast(
      `تقبّل الله! سُجلت سورة ${surahMeta.name} (${surahLetters.toLocaleString('ar-EG')} حرفاً ≈ ${surahHasanat.toLocaleString('ar-EG')} حسنة بإذن الله).`
    );
  };

  const handleRateSurah = (outcome: ReviewOutcome) => {
    const next = recordSurahReview(state, selectedSurah, outcome, surahLetters, ayahs.length);
    setState(next);
    const label =
      outcome === 'hard'
        ? 'تمت جدولة مراجعة قريبة غداً بإذن الله.'
        : outcome === 'good'
        ? 'أحسنت! تمت جدولة المراجعة القادمة خلال ٣ إلى ١٤ يوماً.'
        : 'مبارك! سُجلت السورة متقنة مع مراجعة بعيدة للتثبيت.';
    showToast(label);
  };

  const handleGenerateCoach = async () => {
    if (coachLoading) return;
    if (!navigator.onLine) {
      setCoachError('معلم الحفظ الذكي يحتاج اتصالاً بالإنترنت الآن.');
      return;
    }
    setCoachLoading(true);
    setCoachError(null);
    setRevealedCoachHints({});
    setRevealedCoachAnswers({});
    try {
      const res = await fetch('/api/ai-taahad-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          surahName: surahMeta.name,
          surahNumber: surahMeta.number,
          ayahCount: ayahs.length || surahMeta.ayahCount,
          revelationType: surahMeta.revelationType,
        }),
      });
      const json = (await res.json()) as CoachData & { ok?: boolean; messageAr?: string };
      if (!res.ok || !json.ok) {
        setCoachError(json.messageAr || 'تعذر تجهيز حقيبة التثبيت الذكية الآن.');
        return;
      }
      setCoachData({
        surahNumber: json.surahNumber,
        surahName: json.surahName,
        themeSummary: json.themeSummary,
        tips: json.tips,
        questions: json.questions,
      });
    } catch {
      setCoachError('تعذر الاتصال بمعلم الحفظ الذكي الآن، حاول مرة أخرى.');
    } finally {
      setCoachLoading(false);
    }
  };

  const handleAskQuranAi = () => {
    dispatchOpenAiWidget({
      mode: 'quran_teacher',
      surahContext: `سورة ${surahMeta.name}`,
      prompt: `أعطني أهم الروابط المعنوية والمتشابهات الدقيقة وخطة تثبيت سريعة لسورة ${surahMeta.name}.`,
      autoSend: true,
    });
  };

  const handleShareAchievement = async () => {
    const shareText =
      `بفضل الله أنجزت في «تعاهد القرآن» بتطبيق الحمدلله:\n` +
      `• إجمالي الحسنات التقديرية: ${totalHasanat.toLocaleString('ar-EG')} حسنة (${state.totalLetters.toLocaleString('ar-EG')} حرفاً)\n` +
      `• سلسلة التعاهد: ${toArabicIndicDigits(state.streakDays)} يوم متواصل\n` +
      `• السور المتقنة: ${toArabicIndicDigits(masteredSurahsCount)} من ١١٤ سورة\n` +
      `اللهم اجعل القرآن ربيع قلوبنا.`;
    try {
      if (navigator.share) {
        await navigator.share({ text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        showToast('تم نسخ ملخص إنجازك في تعاهد القرآن لمشاركته.');
      }
    } catch {
      // user cancelled
    }
  };

  const openPeerChat = () => {
    window.dispatchEvent(new CustomEvent('alhamdulillah:open-community-chat', { detail: {} }));
  };

  const displayedList = reviewLists[reviewFilter];

  return (
    <div className="space-y-4">
      {/* 1. Command Dashboard: Goal Ring + Letters/Hasanat + Streak + Actions */}
      <section className="rounded-3xl border border-[#D4AF5A]/50 bg-gradient-to-br from-[#0F352B] via-[#0B2A22] to-[#081F19] text-[#FAF6EE] p-5 shadow-lg space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-[#F5D996]">
              منظومة تعاهد وحفظ القرآن · تتفوق بالصوت والتكرار والذكاء الاصطناعي
            </span>
            <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FAF6EE]">
              استوديو التعاهد والتثبيت الذكي
            </h2>
            <p className="text-xs text-[#CBE0D6] leading-relaxed">
              الحرف بحسنة والحسنة بعشر أمثالها — كل الإحصائيات والاختبارات تعمل بدون إنترنت، مع مدرب ذكي عند الطلب.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAskQuranAi}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#08221B] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Bot className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>اسأل معلم الحفظ AI</span>
            </button>

            <button
              type="button"
              onClick={openPeerChat}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-[#075E54] hover:bg-[#0B776A] border border-[#25D366]/40 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>رفيق الحفظ</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShareAchievement()}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-[#D4AF5A]/40 bg-white/8 hover:bg-white/14 text-[#FAF6EE] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>مشاركة</span>
            </button>

            <InlineResetButton
              label="تصفير السجل"
              confirmLabel="تصفير سجل تعاهد؟"
              onConfirmReset={() => {
                setState(resetTaahadState());
                showToast('تم تصفير سجل تعاهد القرآن على هذا الجهاز.');
              }}
            />
          </div>
        </div>

        {/* Goal Ring + 4 Key Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          <div className="lg:col-span-4 rounded-2xl border border-[#D4AF5A]/30 bg-white/7 p-4 flex items-center gap-4">
            <div className="relative w-24 h-24 shrink-0">
              <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="#E7C97E"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-extrabold text-[#F5D996] tabular-nums leading-none">
                  {toArabicIndicDigits(dailyGoalPct)}٪
                </span>
                <span className="text-[10px] text-[#CBE0D6] mt-0.5">هدف اليوم</span>
              </div>
            </div>

            <div className="space-y-2 min-w-0 flex-1">
              <p className="text-xs font-bold text-[#FAF6EE] tabular-nums">
                {todayStats.letters.toLocaleString('ar-EG')} / {state.dailyLetterGoal.toLocaleString('ar-EG')} حرف
              </p>
              <div className="flex flex-wrap gap-1">
                {GOAL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setState(updateTaahadDailyGoal(state, preset))}
                    className={`min-h-[28px] px-2 rounded-lg text-[10px] font-bold tabular-nums transition-colors ${
                      state.dailyLetterGoal === preset
                        ? 'bg-[#D4AF5A] text-[#08221B]'
                        : 'bg-white/10 text-[#DCECE5] hover:bg-white/18'
                    }`}
                  >
                    {preset.toLocaleString('ar-EG')}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl border border-[#D4AF5A]/28 bg-white/7 p-3.5 flex flex-col justify-center">
              <span className="text-[11px] text-[#CFE0D8]">إجمالي الحسنات</span>
              <strong className="text-xl sm:text-2xl font-extrabold text-[#F5D996] tabular-nums mt-0.5">
                {totalHasanat.toLocaleString('ar-EG')}
              </strong>
            </div>
            <div className="rounded-2xl border border-[#D4AF5A]/22 bg-white/6 p-3.5 flex flex-col justify-center">
              <span className="text-[11px] text-[#CFE0D8]">الأحرف المقروءة</span>
              <strong className="text-xl sm:text-2xl font-extrabold text-[#FAF6EE] tabular-nums mt-0.5">
                {state.totalLetters.toLocaleString('ar-EG')}
              </strong>
            </div>
            <div className="rounded-2xl border border-[#D4AF5A]/22 bg-white/6 p-3.5 flex flex-col justify-center">
              <span className="text-[11px] text-[#CFE0D8] inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-[#F5D996]" aria-hidden="true" />
                <span>سلسلة التعاهد</span>
              </span>
              <strong className="text-xl sm:text-2xl font-extrabold text-[#6FD4A8] tabular-nums mt-0.5">
                {toArabicIndicDigits(state.streakDays)} يوم
              </strong>
            </div>
            <div className="rounded-2xl border border-[#D4AF5A]/22 bg-white/6 p-3.5 flex flex-col justify-center">
              <span className="text-[11px] text-[#CFE0D8] inline-flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-[#F5D996]" aria-hidden="true" />
                <span>الأوسمة</span>
              </span>
              <strong className="text-xl sm:text-2xl font-extrabold text-[#FAF6EE] tabular-nums mt-0.5">
                {toArabicIndicDigits(unlockedBadgesCount)} / {toArabicIndicDigits(badges.length)}
              </strong>
            </div>
          </div>
        </div>

        {/* 7-Day Activity Bars + Overall 114-Surah Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
          <div className="lg:col-span-7 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-[#CFE0D8]">
              <span>نشاط آخر ٧ أيام (بالأحرف)</span>
              <span className="tabular-nums">
                مجموع الأسبوع: {weekStats.reduce((s, d) => s + d.letters, 0).toLocaleString('ar-EG')} حرف
              </span>
            </div>
            <div className="grid grid-cols-7 gap-2 items-end h-16">
              {weekStats.map((day) => {
                const hPct = day.letters > 0 ? Math.max(14, Math.round((day.letters / maxWeekLetters) * 100)) : 8;
                return (
                  <div key={day.dateKey} className="flex flex-col items-center gap-1 h-full justify-end">
                    <div
                      title={`${day.label}: ${day.letters.toLocaleString('ar-EG')} حرف (${day.hasanat.toLocaleString('ar-EG')} حسنة)`}
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        day.letters > 0
                          ? 'bg-gradient-to-t from-[#6FD4A8] to-[#E7C97E]'
                          : 'bg-white/12'
                      }`}
                      style={{ height: `${hPct}%` }}
                    />
                    <span className="text-[10px] text-[#CFE0D8] whitespace-nowrap">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col justify-end space-y-2">
            <div className="flex items-center justify-between text-xs text-[#D5E6DE]">
              <span>إتقان المصحف ({toArabicIndicDigits(masteredSurahsCount)} / ١١٤)</span>
              <span className="font-bold text-[#F5D996] tabular-nums">
                {toArabicIndicDigits(overallMasteryPct)}٪
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-white/12 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#E7C97E] to-[#6FD4A8] transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(overallMasteryPct, masteredSurahsCount > 0 ? 3 : 0))}%` }}
              />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {badges.map((b) => (
                <span
                  key={b.id}
                  title={b.requirement}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                    b.unlocked
                      ? 'bg-[#D4AF5A]/28 text-[#F5D996] border border-[#D4AF5A]/45'
                      : 'bg-white/6 text-[#9EB6AC] border border-white/10'
                  }`}
                >
                  {b.title}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {feedback && (
        <div className="rounded-2xl border border-[#0B5D47]/40 bg-[#0B5D47]/10 dark:border-[#2AD693]/40 dark:bg-[#2AD693]/12 px-4 py-3 text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {/* 2. AI Memorization Coach (Theme Links, Golden Tips & Mutashabihat Quiz) */}
      <section className="rounded-3xl glass-surface border border-[#D4AF5A]/45 bg-[#FBF7EE]/95 dark:bg-[#06261E]/95 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E241C] dark:text-[#FAF6EE] inline-flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#B78428] dark:text-[#E7C97E]" aria-hidden="true" />
              <span>مدرب التثبيت والمتشابهات بالذكاء الاصطناعي · سورة {surahMeta.name}</span>
            </h3>
            <p className="text-xs text-[#495E55] dark:text-[#BFD3CB]">
              ينشئ لك فوراً محور السورة و٣ نصائح عملية و٣ أسئلة اختبار حفظ ومتشابهات تفاعلية.
            </p>
          </div>
          <button
            type="button"
            disabled={coachLoading}
            onClick={() => void handleGenerateCoach()}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#123A2E] hover:bg-[#0D2B22] dark:bg-[#D4AF5A] dark:text-[#08221B] text-[#FAF6EE] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {coachLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>جاري التجهيز...</span>
              </>
            ) : (
              <>
                <Bot className="w-4 h-4" aria-hidden="true" />
                <span>{coachData ? 'تحديث الاختبار الذكي' : 'أنشئ اختبار حفظ ذكي'}</span>
              </>
            )}
          </button>
        </div>

        {coachError && (
          <div className="rounded-xl border border-red-300 dark:border-red-800/60 bg-red-50 dark:bg-red-950/35 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
            {coachError}
          </div>
        )}

        {coachData && (
          <div className="space-y-3 pt-2 border-t border-[#E5DCC5] dark:border-[#D4AF5A]/20">
            {coachData.themeSummary && (
              <div className="rounded-2xl bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 border border-[#0B5D47]/25 p-3.5 text-xs sm:text-sm text-[#0E241C] dark:text-[#FAF6EE] leading-relaxed">
                <strong className="text-[#0B5D47] dark:text-[#6FD4A8] block mb-1">محور السورة للربط أثناء الحفظ:</strong>
                {coachData.themeSummary}
              </div>
            )}

            {coachData.tips.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {coachData.tips.map((tip, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-[#E5DCC5] dark:border-[#D4AF5A]/22 bg-white/90 dark:bg-[#0A2B22] p-3 text-xs text-[#223B31] dark:text-[#E6F2EC] leading-relaxed"
                  >
                    <span className="font-extrabold text-[#B78428] dark:text-[#E7C97E] ms-1 tabular-nums">
                      {toArabicIndicDigits(i + 1)}.
                    </span>{' '}
                    {tip}
                  </div>
                ))}
              </div>
            )}

            {coachData.questions.length > 0 && (
              <div className="space-y-2">
                {coachData.questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#D4AF5A]/35 bg-white/95 dark:bg-[#0A2B22] p-3.5 space-y-2"
                  >
                    <p className="text-xs sm:text-sm font-bold text-[#0E241C] dark:text-[#FAF6EE]">
                      س{toArabicIndicDigits(idx + 1)}: {q.question}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {q.hint && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedCoachHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                          }
                          className="min-h-[34px] px-3 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 text-[11px] font-bold text-[#8A5F14] dark:text-[#F5D996]"
                        >
                          {revealedCoachHints[idx] ? 'إخفاء التلميح' : 'أظهر تلميحاً'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedCoachAnswers((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="min-h-[34px] px-3 rounded-xl bg-[#0B5D47] hover:bg-[#094D3B] dark:bg-[#2AD693] dark:text-[#041F18] text-white text-[11px] font-bold"
                      >
                        {revealedCoachAnswers[idx] ? 'إخفاء الإجابة' : 'كشف الإجابة'}
                      </button>
                    </div>
                    {revealedCoachHints[idx] && q.hint && (
                      <p className="text-xs text-[#8A5F14] dark:text-[#F5D996]">
                        تلميح: {q.hint}
                      </p>
                    )}
                    {revealedCoachAnswers[idx] && (
                      <p className="text-xs sm:text-sm font-semibold text-[#0B5D47] dark:text-[#6FD4A8] pt-1 border-t border-[#E5DCC5] dark:border-[#D4AF5A]/20">
                        {q.answer}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. Interactive Word-Masking Trainer + Built-in Audio Loop + Full-Surah Paging */}
      <section className="rounded-3xl glass-surface border border-[#D4AF5A]/35 bg-[#FBF7EE]/95 dark:bg-[#06261E]/95 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#E5DCC5] dark:border-[#D4AF5A]/20 pb-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-amiri text-2xl font-bold text-[#0E241C] dark:text-[#FAF6EE]">
                مختبر الحفظ والتسميع · سورة {surahMeta.name}
              </h3>
              {currentMastery && (
                <span className="text-[11px] font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                  · {getMasteryLevelLabel(currentMastery.level)} ({toArabicIndicDigits(currentMastery.masteryPct)}٪)
                </span>
              )}
            </div>
            <p className="text-xs text-[#495E55] dark:text-[#BFD3CB] tabular-nums">
              {toArabicIndicDigits(ayahs.length)} آية · {surahLetters.toLocaleString('ar-EG')} حرفاً ·{' '}
              ≈ {surahHasanat.toLocaleString('ar-EG')} حسنة بإذن الله
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="اختر السورة للمراجعة والتثبيت"
              value={selectedSurah}
              onChange={(e) => onSelectSurah(Number(e.target.value))}
              className="min-h-[40px] px-3 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#0B3027] text-xs font-bold text-[#0E241C] dark:text-[#FAF6EE]"
            >
              {SURAHS_META.map((s) => (
                <option key={s.number} value={s.number}>
                  {toArabicIndicDigits(s.number)}. {s.name} ({toArabicIndicDigits(s.ayahCount)} آية)
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleLogReading}
              disabled={surahLetters === 0}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#08221B] text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>احتساب الأحرف والحسنات</span>
            </button>
          </div>
        </div>

        {/* Audio Shadowing Controls (Reciter + Repeat Loop) */}
        <div className="rounded-2xl border border-[#E5DCC5] dark:border-[#D4AF5A]/22 bg-white/80 dark:bg-[#092920] p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Headphones className="w-4 h-4 text-[#B78428] dark:text-[#E7C97E] shrink-0" aria-hidden="true" />
            <select
              aria-label="اختر قارئ التسميع"
              value={reciterId}
              onChange={(e) => {
                stopAudio();
                setReciterId(e.target.value);
              }}
              className="min-h-[36px] px-2.5 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-[#FAF6EE] dark:bg-[#06231C] text-xs font-bold text-[#0E241C] dark:text-[#FAF6EE]"
            >
              {AYAH_RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nameAr} ({r.styleAr})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <Repeat className="w-3.5 h-3.5 text-[#5B685F] dark:text-[#9CBAB0]" aria-hidden="true" />
            <span className="text-[11px] font-semibold text-[#5B685F] dark:text-[#9CBAB0]">التكرار:</span>
            {([1, 3, 5, 0] as RepeatCount[]).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => {
                  setRepeatCount(cnt);
                  repeatTrackerRef.current.repeat = cnt;
                }}
                className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold transition-colors ${
                  repeatCount === cnt
                    ? 'bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#08221B]'
                    : 'bg-[#F3EEE1] dark:bg-[#06231C] text-[#495E55] dark:text-[#C8DCD3]'
                }`}
              >
                {cnt === 0 ? '∞' : `${toArabicIndicDigits(cnt)}×`}
              </button>
            ))}
          </div>
        </div>

        {/* Masking Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'full', label: 'إظهار كامل', icon: Eye },
                { id: 'mask30', label: 'إخفاء ٣٠٪', icon: EyeOff },
                { id: 'mask60', label: 'إخفاء ٦٠٪', icon: EyeOff },
                { id: 'quiz', label: 'اختبار آية بآية', icon: Target },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = maskMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMaskMode(m.id);
                    setRevealedKeys({});
                    setRevealedAyahs({});
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? 'bg-[#123A2E] border-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:border-[#D4AF5A] dark:text-[#08221B]'
                      : 'bg-white dark:bg-[#0B3027] border-[#DFD5BE] dark:border-[#D4AF5A]/25 text-[#495E55] dark:text-[#C8DCD3]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {maskMode !== 'full' && (
            <button
              type="button"
              onClick={() => {
                setRevealedKeys({});
                setRevealedAyahs({});
              }}
              className="min-h-[36px] px-3 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/25 text-xs font-semibold text-[#495E55] dark:text-[#C8DCD3] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>إعادة الإخفاء</span>
            </button>
          )}
        </div>

        {/* Ayahs Training Canvas (Paged so every surah is 100% covered!) */}
        {loading ? (
          <div className="p-8 text-center text-xs text-[#495E55] dark:text-[#BFD3CB]">
            جاري تجهيز آيات السورة...
          </div>
        ) : ayahs.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#495E55] dark:text-[#BFD3CB]">
            تعذّر تحميل السورة حالياً.
          </div>
        ) : (
          <div className="space-y-3">
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-2 text-xs text-[#495E55] dark:text-[#C8DCD3]">
                <button
                  type="button"
                  disabled={pageIndex === 0}
                  onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                  className="min-h-[36px] px-3 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/25 bg-white dark:bg-[#0B3027] font-bold inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  <span>السابق</span>
                </button>
                <span className="font-bold tabular-nums">
                  الآيات {toArabicIndicDigits(pageIndex * AYAHS_PER_PAGE + 1)} –{' '}
                  {toArabicIndicDigits(Math.min(ayahs.length, (pageIndex + 1) * AYAHS_PER_PAGE))} من{' '}
                  {toArabicIndicDigits(ayahs.length)}
                </span>
                <button
                  type="button"
                  disabled={pageIndex >= totalPages - 1}
                  onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))}
                  className="min-h-[36px] px-3 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/25 bg-white dark:bg-[#0B3027] font-bold inline-flex items-center gap-1 disabled:opacity-40"
                >
                  <span>التالي</span>
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="max-h-[460px] overflow-y-auto space-y-2.5 pr-1">
              {pagedAyahs.map((ayah) => {
                const ayahLetters = countQuranLetters(ayah.text);
                const words = ayah.text.split(/\s+/).filter(Boolean);
                const isQuizRevealed = Boolean(revealedAyahs[ayah.numberInSurah]);
                const isPlaying = playingAyah === ayah.numberInSurah;

                return (
                  <div
                    key={ayah.numberInSurah}
                    className={`rounded-2xl border p-3.5 sm:p-4 space-y-2 transition-colors ${
                      isPlaying
                        ? 'border-[#D4AF5A] bg-[#FBF4E2] dark:bg-[#0E362B]'
                        : 'border-[#E5DCC5] dark:border-[#D4AF5A]/20 bg-white/90 dark:bg-[#0A2B22]/90'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B685F] dark:text-[#9CBAB0]">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0B5D47] dark:text-[#E7C97E] tabular-nums">
                          الآية {toArabicIndicDigits(ayah.numberInSurah)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {toArabicIndicDigits(ayahLetters)} حرف · {(ayahLetters * 10).toLocaleString('ar-EG')} حسنة
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handlePlayAyahLoop(ayah.numberInSurah)}
                        className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                          isPlaying
                            ? 'bg-[#D4AF5A] text-[#08221B]'
                            : 'bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#6FD4A8] hover:bg-[#0B5D47]/20'
                        }`}
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="w-3 h-3 fill-current" aria-hidden="true" />
                            <span className="tabular-nums">
                              إيقاف ({toArabicIndicDigits(playIteration)}/
                              {repeatCount === 0 ? '∞' : toArabicIndicDigits(repeatCount)})
                            </span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                            <span>استمع وكرّر</span>
                          </>
                        )}
                      </button>
                    </div>

                    {maskMode === 'quiz' && !isQuizRevealed ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedAyahs((prev) => ({
                            ...prev,
                            [ayah.numberInSurah]: !prev[ayah.numberInSurah],
                          }))
                        }
                        className="w-full min-h-[56px] rounded-xl border-2 border-dashed border-[#D4AF5A]/55 bg-[#FBF7EE] dark:bg-[#07201A] hover:border-[#D4AF5A] text-xs sm:text-sm font-bold text-[#8A5F14] dark:text-[#F5D996] inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>سمّع الآية {toArabicIndicDigits(ayah.numberInSurah)} من حفظك ثم اضغط لكشفها</span>
                      </button>
                    ) : (
                      <p
                        className={`${
                          quranFontType === 'uthmani' ? 'font-uthmani' : 'font-amiri'
                        } text-xl sm:text-2xl leading-[2.2] text-[#0E241C] dark:text-[#FAF6EE] flex flex-wrap gap-x-1.5 gap-y-1`}
                      >
                        {words.map((word, idx) => {
                          const key = `${ayah.numberInSurah}-${idx}`;
                          const hidden =
                            maskMode !== 'quiz' &&
                            shouldMaskWord(ayah.numberInSurah, idx, maskMode) &&
                            !revealedKeys[key];

                          if (hidden) {
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() =>
                                  setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
                                }
                                title="اضغط لكشف الكلمة"
                                className="inline-flex items-center justify-center px-2.5 my-1 rounded-lg bg-[#D4AF5A]/28 dark:bg-[#D4AF5A]/22 border border-[#D4AF5A]/55 text-[#8A5F14] dark:text-[#F5D996] text-xs font-sans font-bold min-w-[46px] min-h-[30px] hover:bg-[#D4AF5A]/45 transition-colors"
                              >
                                •••
                              </button>
                            );
                          }

                          return <span key={key}>{word}</span>;
                        })}
                        <span className="text-sm text-[#B78428] dark:text-[#E7C97E] font-bold self-center">
                          ﴿{toArabicIndicDigits(ayah.numberInSurah)}﴾
                        </span>
                      </p>
                    )}

                    {maskMode === 'quiz' && isQuizRevealed && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedAyahs((prev) => ({
                            ...prev,
                            [ayah.numberInSurah]: !prev[ayah.numberInSurah],
                          }))
                        }
                        className="text-[11px] font-semibold text-[#5B685F] dark:text-[#93ACA1] hover:underline inline-flex items-center gap-1"
                      >
                        <EyeOff className="w-3 h-3" aria-hidden="true" />
                        <span>إخفاء الآية مجدداً</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Spaced-Repetition Rating Actions */}
        <div className="pt-3 border-t border-[#E5DCC5] dark:border-[#D4AF5A]/20 space-y-2">
          <p className="text-xs font-bold text-[#0E241C] dark:text-[#FAF6EE]">
            قيّم مستوى حفظك لسورة {surahMeta.name} لجدولة المراجعة الذكية:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleRateSurah('hard')}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-amber-400/70 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>تحتاج مراجعة (غداً)</span>
            </button>
            <button
              type="button"
              onClick={() => handleRateSurah('good')}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#0B5D47]/50 bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>جيدة (مراجعة متوسطة)</span>
            </button>
            <button
              type="button"
              onClick={() => handleRateSurah('mastered')}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-[#123A2E] hover:bg-[#0B2A21] dark:bg-[#D4AF5A] dark:text-[#08221B] text-[#FAF6EE] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>متقنة (مراجعة بعيدة)</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4. Smart Review Schedule (مراجعة قريبة وبعيدة) */}
      <section className="rounded-3xl glass-surface border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-[#FBF7EE]/95 dark:bg-[#06261E]/95 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-amiri text-xl font-bold text-[#0E241C] dark:text-[#FAF6EE] inline-flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-[#B78428] dark:text-[#E7C97E]" aria-hidden="true" />
            <span>جدول المراجعة الذكي (قريبة وبعيدة)</span>
          </h3>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'due', label: `مستحقة اليوم (${toArabicIndicDigits(reviewLists.due.length)})` },
                { id: 'upcoming', label: `قادمة (${toArabicIndicDigits(reviewLists.upcoming.length)})` },
                { id: 'learning', label: `قيد التثبيت (${toArabicIndicDigits(reviewLists.learning.length)})` },
                { id: 'mastered', label: `متقنة (${toArabicIndicDigits(reviewLists.mastered.length)})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setReviewFilter(f.id)}
                className={`min-h-[34px] px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors ${
                  reviewFilter === f.id
                    ? 'bg-[#123A2E] border-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:border-[#D4AF5A] dark:text-[#08221B]'
                    : 'bg-white dark:bg-[#0B3027] border-[#DFD5BE] dark:border-[#D4AF5A]/25 text-[#495E55] dark:text-[#C8DCD3]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {displayedList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#C4D4CA] dark:border-[#D4AF5A]/25 p-5 text-center text-xs text-[#495E55] dark:text-[#BFD3CB] space-y-1">
            <BookOpen className="w-6 h-6 mx-auto text-[#B78428] opacity-70" aria-hidden="true" />
            <p>
              {reviewFilter === 'due'
                ? 'لا توجد سور متأخرة للمراجعة اليوم! اختر أي سورة بالأعلى وقيّم حفظك لبدء الجدولة.'
                : 'لا توجد سور في هذا التصنيف حالياً.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {displayedList.map((rec) => {
              const meta = SURAHS_META.find((s) => s.number === rec.surahNumber);
              if (!meta) return null;
              return (
                <div
                  key={rec.surahNumber}
                  className="rounded-2xl border border-[#E5DCC5] dark:border-[#D4AF5A]/25 bg-white/90 dark:bg-[#0A2B22] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#0E241C] dark:text-[#FAF6EE]">
                      سورة {meta.name}
                    </span>
                    <span className="text-[11px] font-bold text-[#0B5D47] dark:text-[#E7C97E] tabular-nums">
                      {toArabicIndicDigits(rec.masteryPct)}٪
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#E8E0CE] dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-[#0B5D47] to-[#D4AF5A]"
                      style={{ width: `${rec.masteryPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#5B685F] dark:text-[#9CBAB0]">
                    <span>{formatRelativeReviewDate(rec.nextReviewMs, nowMs)}</span>
                    <button
                      type="button"
                      onClick={() => onSelectSurah(rec.surahNumber)}
                      className="font-bold text-[#0B5D47] dark:text-[#E7C97E] hover:underline"
                    >
                      ابدأ المراجعة
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Peer Revision Card */}
        <div className="rounded-2xl border border-[#075E54]/30 dark:border-[#25D366]/30 bg-[#075E54]/8 dark:bg-[#075E54]/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#075E54] text-white flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0E241C] dark:text-[#FAF6EE]">
                تسميع الأقران ومجموعات المراجعة
              </p>
              <p className="text-[11px] text-[#495E55] dark:text-[#BFD3CB]">
                أنشئ مجموعة مراجعة خاصة مع صديق باستخدام رقم العضوية المكون من ٦ أرقام فقط.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openPeerChat}
            className="min-h-[38px] px-4 rounded-xl bg-[#075E54] hover:bg-[#0B776A] text-white text-xs font-bold whitespace-nowrap shrink-0"
          >
            افتح الدردشة العائمة
          </button>
        </div>
      </section>
    </div>
  );
};
