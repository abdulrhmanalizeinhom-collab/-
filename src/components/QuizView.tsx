import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  HelpCircle,
  Play,
  RotateCcw,
  ScrollText,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  QUIZ_CATEGORY_LABELS,
  QUIZ_DIFFICULTY_META,
  QuizCategory,
  QuizCategoryFilter,
  QuizDifficulty,
  QuizQuestion,
  buildQuizSession,
} from '../data/islamicQuizData';
import { toArabicIndicDigits } from '../data/quranData';

const QUESTION_DURATION_SECONDS = 30;
const QUIZ_RECORD_STORAGE_KEY = 'alhamdulillah_quiz_records_v1';
const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'];

interface QuizBestRecord {
  bestCorrect: number;
  bestTotal: number;
  bestScore: number;
  gamesPlayed: number;
}

type QuizPhase = 'setup' | 'playing' | 'results';

interface AnswerRecord {
  questionId: string;
  category: QuizCategory;
  selectedIndex: number | null; // null = timed out
  correctIndex: number;
  isCorrect: boolean;
  secondsRemaining: number;
}

function loadQuizRecords(): Record<string, QuizBestRecord> {
  try {
    const raw = localStorage.getItem(QUIZ_RECORD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, QuizBestRecord>;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export const QuizView: React.FC = () => {
  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('easy');
  const [categoryFilter, setCategoryFilter] = useState<QuizCategoryFilter>('all');

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_DURATION_SECONDS);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [records, setRecords] = useState<Record<string, QuizBestRecord>>(() => loadQuizRecords());

  const currentQuestion = questions[currentIndex] ?? null;
  const hasAnsweredOrTimedOut = selectedOption !== null || timedOut;
  const recordKey = `${difficulty}:${categoryFilter}`;
  const currentBest = records[recordKey];

  // Live 30-second countdown per question
  useEffect(() => {
    if (phase !== 'playing' || hasAnsweredOrTimedOut || !currentQuestion) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setTimedOut(true);
          setAnswers((existing) => {
            if (existing.some((a) => a.questionId === currentQuestion.id)) return existing;
            return [
              ...existing,
              {
                questionId: currentQuestion.id,
                category: currentQuestion.category,
                selectedIndex: null,
                correctIndex: currentQuestion.correctIndex,
                isCorrect: false,
                secondsRemaining: 0,
              },
            ];
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase, hasAnsweredOrTimedOut, currentQuestion]);

  const startQuiz = (
    targetDifficulty: QuizDifficulty = difficulty,
    targetCategory: QuizCategoryFilter = categoryFilter
  ) => {
    const deck = buildQuizSession(targetCategory, targetDifficulty);
    setQuestions(deck);
    setCurrentIndex(0);
    setSecondsLeft(QUESTION_DURATION_SECONDS);
    setSelectedOption(null);
    setTimedOut(false);
    setAnswers([]);
    setPhase('playing');
  };

  const handleSelectOption = (optionIndex: number) => {
    if (!currentQuestion || hasAnsweredOrTimedOut) return;
    const isCorrect = optionIndex === currentQuestion.correctIndex;
    setSelectedOption(optionIndex);
    setAnswers((existing) => [
      ...existing,
      {
        questionId: currentQuestion.id,
        category: currentQuestion.category,
        selectedIndex: optionIndex,
        correctIndex: currentQuestion.correctIndex,
        isCorrect,
        secondsRemaining: secondsLeft,
      },
    ]);
  };

  const finishAndSaveResults = (finalAnswers: AnswerRecord[]) => {
    const pointsPerQ = QUIZ_DIFFICULTY_META[difficulty].pointsPerQuestion;
    const correctCount = finalAnswers.filter((a) => a.isCorrect).length;
    const score = finalAnswers.reduce(
      (sum, a) => sum + (a.isCorrect ? pointsPerQ + Math.floor(a.secondsRemaining / 6) : 0),
      0
    );

    setRecords((prev) => {
      const existing = prev[recordKey];
      const updated: Record<string, QuizBestRecord> = {
        ...prev,
        [recordKey]: {
          bestCorrect: Math.max(existing?.bestCorrect ?? 0, correctCount),
          bestTotal: questions.length,
          bestScore: Math.max(existing?.bestScore ?? 0, score),
          gamesPlayed: (existing?.gamesPlayed ?? 0) + 1,
        },
      };
      try {
        localStorage.setItem(QUIZ_RECORD_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });

    setPhase('results');
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 >= questions.length) {
      finishAndSaveResults(answers);
      return;
    }
    setCurrentIndex((i) => i + 1);
    setSecondsLeft(QUESTION_DURATION_SECONDS);
    setSelectedOption(null);
    setTimedOut(false);
  };

  const summary = useMemo(() => {
    const total = questions.length;
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const timeoutCount = answers.filter((a) => a.selectedIndex === null).length;
    const wrongCount = Math.max(0, total - correctCount - timeoutCount);
    const pointsPerQ = QUIZ_DIFFICULTY_META[difficulty].pointsPerQuestion;
    const totalScore = answers.reduce(
      (sum, a) => sum + (a.isCorrect ? pointsPerQ + Math.floor(a.secondsRemaining / 6) : 0),
      0
    );
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    const byCategory: Record<QuizCategory, { correct: number; total: number }> = {
      quran: { correct: 0, total: 0 },
      hadith: { correct: 0, total: 0 },
      seerah: { correct: 0, total: 0 },
    };
    answers.forEach((a) => {
      byCategory[a.category].total += 1;
      if (a.isCorrect) byCategory[a.category].correct += 1;
    });

    return {
      total,
      correctCount,
      timeoutCount,
      wrongCount,
      totalScore,
      accuracy,
      byCategory,
    };
  }, [answers, difficulty, questions.length]);

  const timerRatio = Math.max(0, Math.min(100, (secondsLeft / QUESTION_DURATION_SECONDS) * 100));
  const isTimerUrgent = secondsLeft <= 8 && !hasAnsweredOrTimedOut;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF5A]/30 dark:border-[#D4AF5A]/25 pb-5">
        <div>
          <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-[#123A2E] dark:text-[#FBF7EE] flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-[#D4AF5A] dark:text-[#E7C97E] shrink-0" aria-hidden="true" />
            <span>المسابقة الإسلامية</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#C5D8D0] mt-1">
            اختبر معلوماتك في القرآن الكريم والحديث الشريف والسيرة النبوية · ٣٠ ثانية لكل سؤال
          </p>
        </div>

        {phase !== 'setup' && (
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D4AF5A]/35 dark:border-[#D4AF5A]/30 bg-[#FAF6EE] dark:bg-[#0B2D24] text-xs sm:text-sm font-semibold text-[#123A2E] dark:text-[#FBF7EE] hover:border-[#123A2E] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>إعدادات المسابقة</span>
          </button>
        )}
      </div>

      {/* PHASE 1: SETUP */}
      {phase === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            {/* Difficulty Selector */}
            <section className="glass-surface bg-white/85 dark:bg-[#0D1E18]/85 border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="space-y-0.5">
                <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  ١. اختر مستوى الصعوبة
                </h2>
                <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1]">
                  كل سؤال يحتوي على ٤ اختيارات ومؤقت ٣٠ ثانية للإجابة
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['easy', 'medium', 'hard'] as QuizDifficulty[]).map((lvl) => {
                  const meta = QUIZ_DIFFICULTY_META[lvl];
                  const active = difficulty === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      aria-pressed={active}
                      className={`min-h-[86px] p-4 rounded-2xl border text-right flex flex-col justify-between gap-2 transition-all ${
                        active
                          ? 'bg-[#0B5D47] text-white border-[#0B5D47] dark:bg-[#1EC987] dark:text-[#06110D] dark:border-[#1EC987] shadow-md'
                          : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#1A332A] text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-amiri text-xl font-bold">{meta.label}</span>
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            active ? 'text-[#F5D996] dark:text-[#06110D]' : 'text-[#B78428] dark:text-[#E7C97E]'
                          }`}
                        >
                          {toArabicIndicDigits(meta.pointsPerQuestion)} نقاط
                        </span>
                      </div>
                      <span
                        className={`text-xs leading-relaxed ${
                          active ? 'text-white/90 dark:text-[#06110D]/85' : 'text-[#495E55] dark:text-[#93ACA1]'
                        }`}
                      >
                        {meta.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Category Selector */}
            <section className="glass-surface bg-white/85 dark:bg-[#0D1E18]/85 border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="space-y-0.5">
                <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  ٢. اختر مجال الأسئلة
                </h2>
                <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1]">
                  يمكنك اختيار مجال محدد (٥ أسئلة) أو المسابقة الشاملة (١٢ سؤالاً)
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    { id: 'all', label: QUIZ_CATEGORY_LABELS.all, sub: '١٢ سؤالاً منوعاً من كل المجالات', icon: Sparkles },
                    { id: 'quran', label: QUIZ_CATEGORY_LABELS.quran, sub: '٥ أسئلة في السور والآيات', icon: BookOpen },
                    { id: 'hadith', label: QUIZ_CATEGORY_LABELS.hadith, sub: '٥ أسئلة في الأحاديث الصحيحة', icon: ScrollText },
                    { id: 'seerah', label: QUIZ_CATEGORY_LABELS.seerah, sub: '٥ أسئلة في سيرة النبي ﷺ', icon: Compass },
                  ] as {
                    id: QuizCategoryFilter;
                    label: string;
                    sub: string;
                    icon: React.ComponentType<{ className?: string }>;
                  }[]
                ).map((cat) => {
                  const Icon = cat.icon;
                  const active = categoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      aria-pressed={active}
                      className={`min-h-[68px] p-4 rounded-2xl border flex items-center gap-3.5 text-right transition-all ${
                        active
                          ? 'border-[#B78428] bg-[#B78428]/12 dark:border-[#E7C97E] dark:bg-[#D4AF5A]/15 text-[#0E1D17] dark:text-[#EDF5F1]'
                          : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1] hover:border-[#B78428]/50'
                      }`}
                    >
                      <span
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-[#B78428] text-white dark:bg-[#D4AF5A] dark:text-[#04221B]'
                            : 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693]'
                        }`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <span className="block text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                          {cat.label}
                        </span>
                        <span className="block text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                          {cat.sub}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Summary & Launch Card */}
          <aside className="lg:col-span-4 glass-surface bg-gradient-to-br from-[#0B5D47] via-[#084737] to-[#042E23] text-white border border-[#D4AF5A]/50 rounded-2xl p-6 space-y-5 shadow-lg">
            <div className="space-y-1">
              <p className="text-xs font-bold text-[#F5D996]">جاهز للتحدي؟</p>
              <h2 className="font-amiri text-2xl sm:text-3xl font-bold">
                {QUIZ_CATEGORY_LABELS[categoryFilter]}
              </h2>
              <p className="text-xs sm:text-sm text-white/85">
                المستوى: <strong>{QUIZ_DIFFICULTY_META[difficulty].label}</strong> ·{' '}
                <span className="tabular-nums">
                  {categoryFilter === 'all' ? '١٢ سؤالاً' : '٥ أسئلة'}
                </span>
              </p>
            </div>

            <dl className="divide-y divide-white/15 text-xs sm:text-sm">
              <div className="py-3 flex items-center justify-between gap-2">
                <dt className="text-white/80">الوقت المتاح لكل سؤال</dt>
                <dd className="font-bold text-[#F5D996] tabular-nums">٣٠ ثانية</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <dt className="text-white/80">عدد الاختيارات</dt>
                <dd className="font-bold tabular-nums">٤ اختيارات</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-2">
                <dt className="text-white/80">أعلى نتيجة مسجلة لك</dt>
                <dd className="font-bold text-[#F5D996] tabular-nums">
                  {currentBest
                    ? `${toArabicIndicDigits(currentBest.bestCorrect)} / ${toArabicIndicDigits(
                        currentBest.bestTotal
                      )} (${toArabicIndicDigits(currentBest.bestScore)} نقطة)`
                    : 'لم تُلعب بعد'}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => startQuiz(difficulty, categoryFilter)}
              className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#04221B] text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] shadow-md"
            >
              <Play className="w-5 h-5 fill-current shrink-0" aria-hidden="true" />
              <span>ابدأ المسابقة الآن</span>
            </button>
          </aside>
        </div>
      )}

      {/* PHASE 2: PLAYING */}
      {phase === 'playing' && currentQuestion && (
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Top Progress & 30-Second Timer */}
          <div className="glass-surface bg-white/90 dark:bg-[#0D1E18]/90 border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B5D47] dark:text-[#2AD693]">
                <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  السؤال {toArabicIndicDigits(currentIndex + 1)} من {toArabicIndicDigits(questions.length)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#B78428] dark:text-[#E7C97E]">
                  {QUIZ_CATEGORY_LABELS[currentQuestion.category]}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-[#495E55] dark:text-[#93ACA1]">
                  {QUIZ_DIFFICULTY_META[difficulty].label}
                </span>
              </div>

              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold tabular-nums ${
                  isTimerUrgent
                    ? 'bg-red-600/12 text-red-700 dark:bg-red-500/20 dark:text-red-300 border border-red-600/35'
                    : 'bg-[#0B5D47]/10 text-[#0B5D47] dark:bg-[#2AD693]/15 dark:text-[#2AD693]'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{toArabicIndicDigits(secondsLeft)} ثانية</span>
                {isTimerUrgent && <span>· أسرع!</span>}
              </div>
            </div>

            {/* Countdown Bar */}
            <div className="w-full h-2.5 rounded-full bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  isTimerUrgent
                    ? 'bg-red-600 dark:bg-red-400'
                    : 'bg-[#0B5D47] dark:bg-[#2AD693]'
                }`}
                style={{ width: `${timerRatio}%` }}
              />
            </div>
          </div>

          {/* Question Card + 4 Options */}
          <div className="glass-surface bg-white/90 dark:bg-[#0D1E18]/90 border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-7 space-y-5 shadow-md">
            <h2 className="font-amiri text-2xl sm:text-[28px] font-bold text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed">
              {currentQuestion.question}
            </h2>

            <div className="grid grid-cols-1 gap-3">
              {currentQuestion.options.map((optionText, idx) => {
                const isCorrectOption = idx === currentQuestion.correctIndex;
                const isSelected = selectedOption === idx;

                let stateClasses =
                  'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47] dark:hover:border-[#2AD693] text-[#0E1D17] dark:text-[#EDF5F1]';

                if (hasAnsweredOrTimedOut) {
                  if (isCorrectOption) {
                    stateClasses =
                      'border-[#0B5D47] bg-[#0B5D47]/12 dark:border-[#2AD693] dark:bg-[#2AD693]/18 text-[#0B5D47] dark:text-[#EDF5F1] font-bold';
                  } else if (isSelected && !isCorrectOption) {
                    stateClasses =
                      'border-red-600 bg-red-600/10 dark:border-red-400 dark:bg-red-500/15 text-red-700 dark:text-red-300';
                  } else {
                    stateClasses =
                      'border-[#D8E3DC]/60 dark:border-[#1A332A]/60 bg-[#F2F6F4]/50 dark:bg-[#06110D]/50 text-[#62776E] dark:text-[#758E83] opacity-75';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={hasAnsweredOrTimedOut}
                    onClick={() => handleSelectOption(idx)}
                    className={`w-full min-h-[54px] px-4 py-3 rounded-2xl border text-right flex items-center justify-between gap-3 transition-all active:scale-[0.99] ${stateClasses}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                          hasAnsweredOrTimedOut && isCorrectOption
                            ? 'bg-[#0B5D47] text-white dark:bg-[#2AD693] dark:text-[#06110D]'
                            : hasAnsweredOrTimedOut && isSelected && !isCorrectOption
                            ? 'bg-red-600 text-white'
                            : 'bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#254439] text-[#0B5D47] dark:text-[#E7C97E]'
                        }`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="text-sm sm:text-base leading-snug">{optionText}</span>
                    </div>

                    {hasAnsweredOrTimedOut && isCorrectOption && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] shrink-0">
                        <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                        <span>صحيح</span>
                      </span>
                    )}

                    {hasAnsweredOrTimedOut && isSelected && !isCorrectOption && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 dark:text-red-300 shrink-0">
                        <XCircle className="w-5 h-5" aria-hidden="true" />
                        <span>خطأ</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Feedback & Explanation */}
            {hasAnsweredOrTimedOut && (
              <div className="rounded-2xl border border-[#B78428]/35 dark:border-[#D4AF5A]/30 bg-[#B78428]/8 dark:bg-[#D4AF5A]/10 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-sm font-bold inline-flex items-center gap-1.5 ${
                      selectedOption === currentQuestion.correctIndex
                        ? 'text-[#0B5D47] dark:text-[#2AD693]'
                        : 'text-red-700 dark:text-red-300'
                    }`}
                  >
                    {timedOut
                      ? 'انتهى وقت السؤال (٣٠ ثانية)'
                      : selectedOption === currentQuestion.correctIndex
                      ? 'أحسنت! إجابة صحيحة'
                      : 'إجابة غير صحيحة — الإجابة الصحيحة موضحة أعلاه'}
                  </span>
                  <span className="text-xs font-semibold text-[#B78428] dark:text-[#E7C97E]">
                    المصدر: {currentQuestion.source}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed">
                  {currentQuestion.explanation}
                </p>

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-sm font-bold transition-colors"
                  >
                    {currentIndex + 1 >= questions.length ? 'عرض النتيجة النهائية' : 'السؤال التالي'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PHASE 3: RESULTS */}
      {phase === 'results' && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="glass-surface bg-gradient-to-br from-[#0B5D47] via-[#074737] to-[#042E23] text-white border border-[#D4AF5A]/55 rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-[#D4AF5A] text-[#04221B] flex items-center justify-center mx-auto shadow-md">
              <Award className="w-9 h-9" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs sm:text-sm font-bold text-[#F5D996]">
                انتهت المسابقة · {QUIZ_CATEGORY_LABELS[categoryFilter]} ({QUIZ_DIFFICULTY_META[difficulty].label})
              </p>
              <h2 className="font-amiri text-3xl sm:text-4xl font-bold">
                {summary.accuracy >= 80
                  ? 'ما شاء الله! أداء ممتاز ومعرفة مباركة'
                  : summary.accuracy >= 50
                  ? 'أحسنت! نتيجة طيبة وخطوة موفقة للتعلم'
                  : 'بارك الله فيك! كل تجربة تزيدك علماً ونفعاً'}
              </h2>
            </div>

            {/* Key Results Grid: Correct Answers + Total Score + Accuracy */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="rounded-2xl bg-white/12 border border-white/20 p-4">
                <p className="text-xs text-white/80">عدد الإجابات الصحيحة</p>
                <p className="text-3xl font-bold text-[#F5D996] tabular-nums mt-1">
                  {toArabicIndicDigits(summary.correctCount)} من {toArabicIndicDigits(summary.total)}
                </p>
              </div>

              <div className="rounded-2xl bg-white/12 border border-white/20 p-4">
                <p className="text-xs text-white/80">مجموع النقاط</p>
                <p className="text-3xl font-bold text-white tabular-nums mt-1">
                  {toArabicIndicDigits(summary.totalScore)} نقطة
                </p>
              </div>

              <div className="rounded-2xl bg-white/12 border border-white/20 p-4">
                <p className="text-xs text-white/80">نسبة النجاح</p>
                <p className="text-3xl font-bold text-[#2AD693] tabular-nums mt-1">
                  {toArabicIndicDigits(summary.accuracy)}٪
                </p>
              </div>
            </div>
          </div>

          {/* Breakdown Card */}
          <div className="glass-surface bg-white/90 dark:bg-[#0D1E18]/90 border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-5">
            <h3 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              تفاصيل نتيجتك
            </h3>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] p-3.5 flex items-center justify-between">
                <dt className="text-[#495E55] dark:text-[#93ACA1]">إجابات صحيحة</dt>
                <dd className="font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                  {toArabicIndicDigits(summary.correctCount)}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] p-3.5 flex items-center justify-between">
                <dt className="text-[#495E55] dark:text-[#93ACA1]">إجابات خاطئة</dt>
                <dd className="font-bold text-red-700 dark:text-red-300 tabular-nums">
                  {toArabicIndicDigits(summary.wrongCount)}
                </dd>
              </div>
              <div className="rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] p-3.5 flex items-center justify-between">
                <dt className="text-[#495E55] dark:text-[#93ACA1]">انتهاء الوقت</dt>
                <dd className="font-bold text-[#B78428] dark:text-[#E7C97E] tabular-nums">
                  {toArabicIndicDigits(summary.timeoutCount)}
                </dd>
              </div>
            </dl>

            {/* Category Breakdown when available */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['quran', 'hadith', 'seerah'] as QuizCategory[]).map((cat) => {
                const stat = summary.byCategory[cat];
                if (stat.total === 0) return null;
                return (
                  <div
                    key={cat}
                    className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] p-3.5 flex items-center justify-between"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                      {QUIZ_CATEGORY_LABELS[cat]}
                    </span>
                    <span className="text-sm font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                      {toArabicIndicDigits(stat.correct)} / {toArabicIndicDigits(stat.total)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="min-h-[46px] px-5 py-2.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47]"
              >
                تغيير المستوى أو التصنيف
              </button>

              <button
                type="button"
                onClick={() => startQuiz(difficulty, categoryFilter)}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-sm font-bold inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>العب مرة أخرى</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
