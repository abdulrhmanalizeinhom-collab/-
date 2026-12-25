import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Sparkles,
  X,
} from 'lucide-react';
import { PROPHETS_STORIES, ProphetStoryItem } from '../data/prophetsStoriesData';
import { toArabicIndicDigits } from '../data/quranData';

const PROPHETS_READ_STORAGE_KEY = 'alhamdulillah_prophets_read_v1';

function loadReadStories(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(PROPHETS_READ_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed as Record<string, boolean>;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export const ProphetsStoriesSection: React.FC = () => {
  const [activeStory, setActiveStory] = useState<ProphetStoryItem | null>(null);
  const [readStories, setReadStories] = useState<Record<string, boolean>>(() => loadReadStories());
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const markStoryRead = (storyId: string) => {
    setReadStories((prev) => {
      if (prev[storyId]) return prev;
      const next = { ...prev, [storyId]: true };
      try {
        localStorage.setItem(PROPHETS_READ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const openStory = (story: ProphetStoryItem) => {
    setActiveStory(story);
    markStoryRead(story.id);
  };

  useEffect(() => {
    if (!activeStory) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveStory(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeStory]);

  const readCount = PROPHETS_STORIES.filter((s) => Boolean(readStories[s.id])).length;
  const activeIndex = activeStory
    ? PROPHETS_STORIES.findIndex((s) => s.id === activeStory.id)
    : -1;

  return (
    <div className="space-y-6">
      {/* Header Summary Bar */}
      <div className="glass-surface bg-white/85 dark:bg-[#0D1E18]/85 border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
            قصص الأنبياء للأطفال والكبار
          </h2>
          <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#BFD3CB]">
            قصص مختصرة ومكتوبة بأسلوب بسيط ودافئ مع الدروس المستفادة لكل قصة
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B5D47] dark:text-[#2AD693] shrink-0 tabular-nums">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            قرأت {toArabicIndicDigits(readCount)} من {toArabicIndicDigits(PROPHETS_STORIES.length)} قصص
          </span>
        </div>
      </div>

      {/* Stories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 max-h-[640px] overflow-y-auto pr-1">
        {PROPHETS_STORIES.map((story) => {
          const isRead = Boolean(readStories[story.id]);
          const imgBroken = Boolean(failedImages[story.id]);

          return (
            <article
              key={story.id}
              className="glass-surface bg-white/90 dark:bg-[#0D1E18]/90 border border-[#D8E3DC] dark:border-[#1A332A] hover:border-[#0B5D47]/50 dark:hover:border-[#D4AF5A]/55 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-all"
            >
              <div>
                {/* 16:9 Artwork */}
                <div className="relative aspect-video bg-[#E3ECE7] dark:bg-[#06110D] overflow-hidden">
                  {!imgBroken ? (
                    <img
                      src={story.imageSrc}
                      alt={story.imageAlt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [story.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0B5D47]/20 to-[#B78428]/20">
                      <BookOpen className="w-10 h-10 text-[#0B5D47]/60 dark:text-[#2AD693]/60" aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-end p-3.5">
                    <span className="text-[11px] font-semibold text-[#F5D996]">
                      {story.eraLabel} · القصة {toArabicIndicDigits(story.order)}
                    </span>
                    <h3 className="font-amiri text-xl sm:text-2xl font-bold text-white leading-snug">
                      {story.prophetName}
                    </h3>
                  </div>
                </div>

                {/* Story Title & Teaser */}
                <div className="p-4 sm:p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#0B5D47] dark:text-[#2AD693]">
                      {story.title}
                    </p>
                    {isRead && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693] shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>مقروءة</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#BFD3CB] leading-relaxed">
                    {story.teaser}
                  </p>
                </div>
              </div>

              {/* Action Footer */}
              <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-1">
                <button
                  type="button"
                  onClick={() => openStory(story)}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>اقرأ القصة</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Story Reader Modal */}
      {activeStory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="prophet-story-modal-title"
          onClick={() => setActiveStory(null)}
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#D4AF5A]/45 bg-white dark:bg-[#04221B] text-[#0E1D17] dark:text-[#EDF5F1] shadow-2xl"
          >
            {/* Modal Hero Artwork */}
            <div className="relative aspect-video bg-[#04221B] overflow-hidden">
              {!failedImages[activeStory.id] ? (
                <img
                  src={activeStory.imageSrc}
                  alt={activeStory.imageAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0B5D47] to-[#04221B]">
                  <BookOpen className="w-14 h-14 text-[#F5D996]" aria-hidden="true" />
                </div>
              )}

              <button
                type="button"
                onClick={() => setActiveStory(null)}
                aria-label="إغلاق نافذة القصة"
                className="absolute top-3 left-3 w-10 h-10 min-h-[44px] min-w-[44px] rounded-xl bg-black/55 hover:bg-black/75 text-white flex items-center justify-center backdrop-blur-xs"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>

              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-end p-5 sm:p-6 pointer-events-none">
                <p className="text-xs font-bold text-[#F5D996]">
                  {activeStory.eraLabel} · {activeStory.quranRef}
                </p>
                <h2
                  id="prophet-story-modal-title"
                  className="font-amiri text-2xl sm:text-3xl font-bold text-white mt-0.5"
                >
                  {activeStory.prophetName} — {activeStory.title}
                </h2>
              </div>
            </div>

            {/* Story Body */}
            <div className="p-5 sm:p-7 space-y-6">
              <div className="space-y-4">
                {activeStory.storyParagraphs.map((para, i) => (
                  <p
                    key={i}
                    className="text-base sm:text-lg leading-[1.95] text-[#0E1D17] dark:text-[#EDF5F1]"
                  >
                    {para}
                  </p>
                ))}
              </div>

              {/* Lessons Learned */}
              <div className="rounded-2xl border border-[#B78428]/40 dark:border-[#D4AF5A]/35 bg-[#B78428]/10 dark:bg-[#D4AF5A]/10 p-4 sm:p-5 space-y-2.5">
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#996B1D] dark:text-[#E7C97E]">
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>ماذا نتعلم من القصة؟</span>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]">
                  {activeStory.lessons.map((lesson, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Heart className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{lesson}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Prev / Next Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A]">
                <button
                  type="button"
                  disabled={activeIndex <= 0}
                  onClick={() => {
                    if (activeIndex > 0) openStory(PROPHETS_STORIES[activeIndex - 1]);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs sm:text-sm font-semibold disabled:opacity-40 inline-flex items-center gap-1.5"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  <span>القصة السابقة</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveStory(null)}
                  className="min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#0B5D47] dark:text-[#2AD693] hover:underline"
                >
                  إغلاق
                </button>

                <button
                  type="button"
                  disabled={activeIndex >= PROPHETS_STORIES.length - 1}
                  onClick={() => {
                    if (activeIndex < PROPHETS_STORIES.length - 1) {
                      openStory(PROPHETS_STORIES[activeIndex + 1]);
                    }
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold disabled:opacity-40 inline-flex items-center gap-1.5"
                >
                  <span>القصة التالية</span>
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
