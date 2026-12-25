import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Heart,
  Image as ImageIcon,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import {
  ISLAMIC_QUOTES,
  IslamicQuoteItem,
  QUOTE_TOPICS,
  QuoteTopicId,
  loadFavoriteQuoteIds,
  saveFavoriteQuoteIds,
} from '../data/islamicQuotesData';
import { toArabicIndicDigits } from '../data/quranData';
import { ShareCardModal, ShareCardPayload } from './ShareCardModal';

interface IslamicQuotesHubProps {
  compact?: boolean;
  embedded?: boolean;
  onOpenFullLibrary?: () => void;
}

export const IslamicQuotesHub: React.FC<IslamicQuotesHubProps> = ({
  compact = false,
  embedded = false,
  onOpenFullLibrary,
}) => {
  const [selectedTopic, setSelectedTopic] = useState<'all' | 'favorites' | QuoteTopicId>('all');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoriteQuoteIds());
  const [spotlightIndex, setSpotlightIndex] = useState<number>(
    () => new Date().getDate() % ISLAMIC_QUOTES.length
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareCardPayload, setShareCardPayload] = useState<ShareCardPayload | null>(null);

  const spotlightQuote = ISLAMIC_QUOTES[spotlightIndex % ISLAMIC_QUOTES.length];

  const filteredQuotes = useMemo(() => {
    const base =
      selectedTopic === 'all'
        ? ISLAMIC_QUOTES
        : selectedTopic === 'favorites'
        ? ISLAMIC_QUOTES.filter((q) => favoriteIds.includes(q.id))
        : ISLAMIC_QUOTES.filter((q) => q.topic === selectedTopic);
    return compact ? base.slice(0, 6) : base;
  }, [compact, favoriteIds, selectedTopic]);

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      saveFavoriteQuoteIds(next);
      return next;
    });
  };

  const handleCopyQuote = async (quote: IslamicQuoteItem) => {
    try {
      await navigator.clipboard.writeText(`«${quote.text}»\n— ${quote.author}`);
      setCopiedId(quote.id);
      setTimeout(() => setCopiedId((prev) => (prev === quote.id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleOpenCard = (quote: IslamicQuoteItem) => {
    const topicLabel =
      QUOTE_TOPICS.find((t) => t.id === quote.topic)?.label ?? 'اقتباس إيماني';
    setShareCardPayload({
      kindLabel: topicLabel,
      title: quote.author,
      bodyText: `« ${quote.text} »`,
      reference: quote.sourceHint,
    });
  };

  const handleNextSpotlight = () => {
    setSpotlightIndex((prev) => (prev + 1) % ISLAMIC_QUOTES.length);
  };

  const getTopicLabel = (topic: QuoteTopicId) =>
    QUOTE_TOPICS.find((t) => t.id === topic)?.label ?? '';

  return (
    <section
      aria-label="مكتبة الاقتباسات والحكم الإيمانية"
      className={
        embedded
          ? 'space-y-4 sm:space-y-5'
          : 'rounded-2xl sm:rounded-3xl glass-surface border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] p-4 sm:p-7 space-y-4 sm:space-y-5'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B78428] dark:text-[#E3BF73]">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>خواطر وحكم إيمانية مختارة · تعمل بالكامل بدون نت</span>
          </div>
          <h2 className="font-amiri text-xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
            مكتبة الاقتباسات والمأثورات
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleNextSpotlight}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47] text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>اقتباس جديد</span>
          </button>

          {compact && onOpenFullLibrary && (
            <button
              type="button"
              onClick={onOpenFullLibrary}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>كل الاقتباسات ({toArabicIndicDigits(ISLAMIC_QUOTES.length)})</span>
            </button>
          )}
        </div>
      </div>

      {/* Featured Spotlight Quote */}
      <div className="rounded-2xl border border-[#B78428]/30 dark:border-[#E3BF73]/30 bg-gradient-to-br from-[#FAF6EC] via-[#F2F6F4] to-[#EDF5F0] dark:from-[#172620] dark:via-[#0D1E18] dark:to-[#1B1710] p-4 sm:p-6 space-y-3.5 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#B78428] dark:text-[#E3BF73] font-semibold">
          <span>
            {getTopicLabel(spotlightQuote.topic)} · {spotlightQuote.sourceHint}
          </span>
          <span className="tabular-nums text-[#495E55] dark:text-[#93ACA1]">
            {toArabicIndicDigits((spotlightIndex % ISLAMIC_QUOTES.length) + 1)} /{' '}
            {toArabicIndicDigits(ISLAMIC_QUOTES.length)}
          </span>
        </div>

        <blockquote className="font-amiri text-xl sm:text-2xl leading-[1.85] text-[#0E1D17] dark:text-[#EDF5F1]">
          « {spotlightQuote.text} »
        </blockquote>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#D8E3DC]/80 dark:border-[#254439]/80">
          <span className="text-xs sm:text-sm font-bold text-[#0B5D47] dark:text-[#2AD693]">
            — {spotlightQuote.author}
          </span>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => toggleFavorite(spotlightQuote.id)}
              aria-label="حفظ في المفضلة"
              className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                favoriteIds.includes(spotlightQuote.id)
                  ? 'border-[#B78428] bg-[#B78428]/15 text-[#B78428] dark:border-[#E3BF73] dark:text-[#E3BF73]'
                  : 'border-[#D8E3DC] dark:border-[#254439] bg-white/90 dark:bg-[#06110D]/80 text-[#495E55] dark:text-[#93ACA1]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 shrink-0 ${
                  favoriteIds.includes(spotlightQuote.id) ? 'fill-current' : ''
                }`}
                aria-hidden="true"
              />
              <span>{favoriteIds.includes(spotlightQuote.id) ? 'مفضّل' : 'حفظ'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleCopyQuote(spotlightQuote)}
              className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white/90 dark:bg-[#06110D]/80 text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              {copiedId === spotlightQuote.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                  <span>نُسخ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>نسخ</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleOpenCard(spotlightQuote)}
              className="min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <ImageIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>صنع بطاقة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Topic Filter Bar */}
      <div className="flex items-center sm:flex-wrap gap-1.5 overflow-x-auto pb-1 max-w-full">
        <button
          type="button"
          onClick={() => setSelectedTopic('all')}
          className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            selectedTopic === 'all'
              ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
              : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
          }`}
        >
          الكل ({toArabicIndicDigits(ISLAMIC_QUOTES.length)})
        </button>

        {QUOTE_TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSelectedTopic(t.id)}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedTopic === t.id
                ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
            }`}
          >
            {t.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => setSelectedTopic('favorites')}
          className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
            selectedTopic === 'favorites'
              ? 'bg-[#B78428] border-[#B78428] text-white dark:bg-[#E3BF73] dark:border-[#E3BF73] dark:text-[#06110D]'
              : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#B78428] dark:text-[#E3BF73]'
          }`}
        >
          <Heart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>المفضلة ({toArabicIndicDigits(favoriteIds.length)})</span>
        </button>
      </div>

      {/* Curated Quote Cards Grid */}
      {filteredQuotes.length === 0 ? (
        <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
            لا توجد اقتباسات محفوظة في المفضلة بعد
          </p>
          <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
            اضغط على أيقونة القلب بجانب أي اقتباس لحفظه والرجوع إليه بدون إنترنت.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredQuotes.map((quote) => {
            const isFav = favoriteIds.includes(quote.id);
            const isCopied = copiedId === quote.id;
            return (
              <article
                key={quote.id}
                className="rounded-2xl glass-surface-soft border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73]">
                    {getTopicLabel(quote.topic)} · {quote.sourceHint}
                  </p>
                  <p className="font-amiri text-lg leading-relaxed text-[#0E1D17] dark:text-[#EDF5F1]">
                    « {quote.text} »
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#D8E3DC] dark:border-[#1A332A]">
                  <span className="text-xs font-bold text-[#0B5D47] dark:text-[#2AD693]">
                    — {quote.author}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(quote.id)}
                      aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                        isFav
                          ? 'border-[#B78428] bg-[#B78428]/12 text-[#B78428] dark:border-[#E3BF73] dark:text-[#E3BF73]'
                          : 'border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[#495E55] dark:text-[#93ACA1]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyQuote(quote)}
                      aria-label="نسخ الاقتباس"
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      {isCopied ? (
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
                      onClick={() => handleOpenCard(quote)}
                      aria-label="تصميم بطاقة للاقتباس"
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>بطاقة</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ShareCardModal payload={shareCardPayload} onClose={() => setShareCardPayload(null)} />
    </section>
  );
};
