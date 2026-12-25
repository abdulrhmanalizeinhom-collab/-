import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Clock,
  Code2,
  Compass,
  Film,
  HeartHandshake,
  Radio,
  Repeat,
  Search,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { CURATED_RECITERS, SURAHS_META, toArabicIndicDigits } from '../data/quranData';
import { ADHKAR_CATEGORIES, ADHKAR_ITEMS, DhikrCategoryId } from '../data/adhkarData';
import { NAMES_OF_ALLAH } from '../data/namesOfAllahData';
import { PROPHETS_STORIES } from '../data/prophetsStoriesData';
import { DAILY_HADITHS } from '../data/dailySunnahData';
import { ISLAMIC_QUOTES } from '../data/islamicQuotesData';
import { CURATED_RADIO_STATIONS } from '../data/radioData';
import { ADHAN_VOICES, AdhanVoiceId } from '../utils/adhanAudio';
import type { OwnerContentItem, OwnerVideoItem } from '../services/firestoreSync';
import type { AppTab } from './TopBar';
import type { TreasureSection } from './TreasuresView';

interface SearchResultEntry {
  id: string;
  categoryLabel: string;
  title: string;
  subtitle: string;
  score: number;
  iconKind:
    | 'quran'
    | 'adhkar'
    | 'prophet'
    | 'name'
    | 'hadith'
    | 'quote'
    | 'radio'
    | 'adhan'
    | 'video'
    | 'ai'
    | 'feature'
    | 'developer';
  onSelect: () => void;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: AppTab) => void;
  onOpenSurah: (surahNumber: number) => void;
  onOpenAdhkarCategory: (category: DhikrCategoryId) => void;
  onOpenTreasureSection: (section: TreasureSection) => void;
  onSelectAdhanVoice: (voiceId: AdhanVoiceId) => void;
  onPlayCairoRadio: () => void;
  onOpenDeveloperSection: () => void;
  customAdhkar?: Array<{ id: string; title?: string; text: string; category: DhikrCategoryId; reference: string }>;
  ownerVideos?: OwnerVideoItem[];
  ownerContents?: OwnerContentItem[];
}

export function normalizeArabicForSearch(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .toLowerCase()
    .trim();
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onOpenSurah,
  onOpenAdhkarCategory,
  onOpenTreasureSection,
  onSelectAdhanVoice,
  onPlayCairoRadio,
  onOpenDeveloperSection,
  customAdhkar = [],
  ownerVideos = [],
  ownerContents = [],
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const featureShortcuts: SearchResultEntry[] = useMemo(
    () => [
      {
        id: 'feat-ai',
        categoryLabel: 'ميزة',
        title: 'العالم الإسلامي الذكي — اسأل في كل الدين',
        subtitle: 'إجابات سريعة في القرآن والحديث والفقه والسيرة مع صوت رجل واضح',
        score: 100,
        iconKind: 'ai',
        onSelect: () => onNavigate('ai_scholar'),
      },
      {
        id: 'feat-prayers',
        categoryLabel: 'ميزة',
        title: 'مواقيت الصلاة ومعايرة الدقائق وأصوات المؤذنين',
        subtitle: '٣٢ صوت أذان + قضاء الصلوات + تنبيهات خارج التطبيق',
        score: 98,
        iconKind: 'feature',
        onSelect: () => onNavigate('prayers'),
      },
      {
        id: 'feat-quran',
        categoryLabel: 'ميزة',
        title: 'القرآن الكريم والتفسير والتلاوة',
        subtitle: '١١٤ سورة كاملة بدون إنترنت مع التفسير والختمة',
        score: 96,
        iconKind: 'quran',
        onSelect: () => onNavigate('quran'),
      },
      {
        id: 'feat-adhkar',
        categoryLabel: 'ميزة',
        title: 'الأذكار وحصن المسلم والصلاة على النبي ﷺ',
        subtitle: 'أذكار الصباح والمساء والنوم وما بعد الصلاة',
        score: 95,
        iconKind: 'adhkar',
        onSelect: () => onOpenAdhkarCategory('morning'),
      },
      {
        id: 'feat-quiz',
        categoryLabel: 'ميزة',
        title: 'المسابقة الإسلامية التفاعلية',
        subtitle: 'أسئلة قرآن وحديث وسيرة بـ ٣ مستويات ومؤقت ٣٠ ثانية',
        score: 94,
        iconKind: 'feature',
        onSelect: () => onNavigate('quiz'),
      },
      {
        id: 'feat-prophets',
        categoryLabel: 'ميزة',
        title: 'قصص الأنبياء المصورة للكبار والأطفال',
        subtitle: 'سير الأنبياء والرسل بأسلوب مبسط مع العبر المستفادة',
        score: 92,
        iconKind: 'prophet',
        onSelect: () => onOpenTreasureSection('prophets'),
      },
      {
        id: 'feat-radio-cairo',
        categoryLabel: 'ميزة',
        title: 'إذاعة القرآن الكريم من القاهرة والمقرئين',
        subtitle: 'بث مباشر للإذاعة المصرية وتلاوات خاشعة بدون نت',
        score: 90,
        iconKind: 'radio',
        onSelect: () => onPlayCairoRadio(),
      },
      {
        id: 'feat-tasbih',
        categoryLabel: 'ميزة',
        title: 'المسبحة الإلكترونية التفاعلية',
        subtitle: 'عداد تسبيح واستغفار بدون نت',
        score: 88,
        iconKind: 'feature',
        onSelect: () => onNavigate('tasbih'),
      },
      {
        id: 'feat-qibla',
        categoryLabel: 'ميزة',
        title: 'اتجاه القبلة والبوصلة الدقيقة',
        subtitle: 'تحديد اتجاه الكعبة المشرفة من موقعك',
        score: 87,
        iconKind: 'feature',
        onSelect: () => onNavigate('qibla'),
      },
      {
        id: 'feat-khatma',
        categoryLabel: 'ميزة',
        title: 'مخطط الختمة والتقويم الهجري وحاسبة الزكاة والأسماء الحسنى',
        subtitle: 'قسم الواحة الإسلامية المتكامل',
        score: 86,
        iconKind: 'feature',
        onSelect: () => onOpenTreasureSection('khatma'),
      },
      {
        id: 'feat-developer',
        categoryLabel: 'صانع التطبيق',
        title: 'مطور التطبيق: 𝒜𝒷𝒹𝑜 𝒜𝓁𝒾 𝒵𝑒𝒾𝓃𝒽𝒾𝓂 — واتساب وتيك توك وجيميل',
        subtitle: 'واتساب 010 14540661 · 01151253803 · تيك توك abdoali8365',
        score: 85,
        iconKind: 'developer',
        onSelect: () => onOpenDeveloperSection(),
      },
    ],
    [onNavigate, onOpenAdhkarCategory, onOpenTreasureSection, onPlayCairoRadio, onOpenDeveloperSection]
  );

  const results = useMemo<SearchResultEntry[]>(() => {
    const cleanQ = normalizeArabicForSearch(query);
    if (!cleanQ) {
      return featureShortcuts.slice(0, 8);
    }

    const tokens = cleanQ.split(/\s+/).filter(Boolean);
    const matchScore = (primary: string, secondary = ''): number => {
      const pNorm = normalizeArabicForSearch(primary);
      const sNorm = normalizeArabicForSearch(secondary);
      const combined = `${pNorm} ${sNorm}`;
      if (!tokens.every((t) => combined.includes(t))) return 0;
      if (pNorm === cleanQ) return 150;
      if (pNorm.startsWith(cleanQ)) return 130;
      if (pNorm.includes(cleanQ)) return 110;
      if (sNorm.includes(cleanQ)) return 80;
      return 65;
    };

    const hits: SearchResultEntry[] = [];

    // Features & Developer
    for (const f of featureShortcuts) {
      const s = matchScore(f.title, `${f.subtitle} بحث اعدادات مطور ذكاء`);
      if (s > 0) hits.push({ ...f, score: s + 10 });
    }

    // 114 Surahs
    for (const surah of SURAHS_META) {
      const label = `سورة ${surah.name}`;
      const s = matchScore(
        label,
        `${surah.revelationType} سوره رقم ${surah.number} ${toArabicIndicDigits(surah.number)}`
      );
      if (s > 0) {
        hits.push({
          id: `surah-${surah.number}`,
          categoryLabel: 'القرآن الكريم',
          title: `${label} (${toArabicIndicDigits(surah.number)})`,
          subtitle: `${surah.revelationType} · ${toArabicIndicDigits(surah.ayahCount)} آية — اضغط للقراءة`,
          score: s + 12,
          iconKind: 'quran',
          onSelect: () => onOpenSurah(surah.number),
        });
      }
    }

    // Adhkar + Custom Adhkar
    for (const dhikr of [...customAdhkar, ...ADHKAR_ITEMS]) {
      const catLabel =
        ADHKAR_CATEGORIES.find((c) => c.id === dhikr.category)?.label ?? 'أذكار';
      const titleText = dhikr.title || dhikr.text.slice(0, 65);
      const s = matchScore(titleText, `${dhikr.text} ${catLabel} ${dhikr.reference}`);
      if (s > 0) {
        hits.push({
          id: `dhikr-${dhikr.id}`,
          categoryLabel: catLabel,
          title: titleText,
          subtitle: dhikr.text.slice(0, 95),
          score: s,
          iconKind: 'adhkar',
          onSelect: () => onOpenAdhkarCategory(dhikr.category),
        });
      }
    }

    // Prophet Stories
    for (const story of PROPHETS_STORIES) {
      const s = matchScore(
        `${story.prophetName} ${story.title}`,
        `${story.teaser} ${story.quranRef} قصص الانبياء`
      );
      if (s > 0) {
        hits.push({
          id: `prophet-${story.id}`,
          categoryLabel: 'قصص الأنبياء',
          title: `${story.prophetName} — ${story.title}`,
          subtitle: story.teaser,
          score: s + 5,
          iconKind: 'prophet',
          onSelect: () => onOpenTreasureSection('prophets'),
        });
      }
    }

    // 99 Names of Allah
    for (const nameItem of NAMES_OF_ALLAH) {
      const s = matchScore(nameItem.name, `${nameItem.meaning} اسماء الله الحسنى`);
      if (s > 0) {
        hits.push({
          id: `allah-name-${nameItem.number}`,
          categoryLabel: 'أسماء الله الحسنى',
          title: `${nameItem.name} (${toArabicIndicDigits(nameItem.number)})`,
          subtitle: nameItem.meaning,
          score: s,
          iconKind: 'name',
          onSelect: () => onOpenTreasureSection('names'),
        });
      }
    }

    // Daily Hadiths
    for (const h of DAILY_HADITHS) {
      const s = matchScore(h.topic, `${h.text} ${h.benefit} ${h.simpleExplanation} حديث`);
      if (s > 0) {
        hits.push({
          id: `hadith-${h.id}`,
          categoryLabel: 'حديث يومي',
          title: `${h.topic} — ${h.source}`,
          subtitle: h.text.slice(0, 95),
          score: s - 4,
          iconKind: 'hadith',
          onSelect: () => onNavigate('home'),
        });
      }
    }

    // Adhan Voices (32)
    for (const v of ADHAN_VOICES) {
      const s = matchScore(v.nameAr, `${v.subtitleAr} اذان مؤذن`);
      if (s > 0) {
        hits.push({
          id: `adhan-${v.id}`,
          categoryLabel: 'أصوات الأذان',
          title: v.nameAr,
          subtitle: v.subtitleAr,
          score: s + 4,
          iconKind: 'adhan',
          onSelect: () => {
            onSelectAdhanVoice(v.id);
            onNavigate('prayers');
          },
        });
      }
    }

    // Radio Stations & Curated Reciters
    for (const st of CURATED_RADIO_STATIONS) {
      const s = matchScore(st.nameAr, `${st.subtitleAr} راديو اذاعة`);
      if (s > 0) {
        hits.push({
          id: `radio-${st.id}`,
          categoryLabel: 'إذاعة القرآن',
          title: st.nameAr,
          subtitle: st.subtitleAr,
          score: s + 2,
          iconKind: 'radio',
          onSelect: () => onNavigate('radio'),
        });
      }
    }
    for (const rec of CURATED_RECITERS.slice(0, 40)) {
      const s = matchScore(rec.nameAr, `قارئ تلاوة ${rec.styleAr}`);
      if (s > 0) {
        hits.push({
          id: `reciter-${rec.id}`,
          categoryLabel: 'مقرئو القرآن',
          title: rec.nameAr,
          subtitle: `${rec.styleAr} — استمع في القرآن والراديو`,
          score: s,
          iconKind: 'quran',
          onSelect: () => onNavigate('quran'),
        });
      }
    }

    // Islamic Quotes
    for (const qItem of ISLAMIC_QUOTES) {
      const s = matchScore(qItem.text, `${qItem.author} اقتباس حكمه`);
      if (s > 0) {
        hits.push({
          id: `quote-${qItem.id}`,
          categoryLabel: 'اقتباسات',
          title: qItem.text.slice(0, 78),
          subtitle: `— ${qItem.author}`,
          score: s - 6,
          iconKind: 'quote',
          onSelect: () => onNavigate('home'),
        });
      }
    }

    // Owner Videos & Announcements (Cached Offline)
    for (const vid of ownerVideos) {
      const s = matchScore(vid.title, `${vid.description} فيديو المالك`);
      if (s > 0) {
        hits.push({
          id: `vid-${vid.id}`,
          categoryLabel: 'فيديوهات المالك',
          title: vid.title,
          subtitle: vid.description || 'فيديو من إدارة التطبيق',
          score: s + 6,
          iconKind: 'video',
          onSelect: () => onNavigate('home'),
        });
      }
    }
    for (const oc of ownerContents) {
      const s = matchScore(oc.title, `${oc.body} رسائل المالك`);
      if (s > 0) {
        hits.push({
          id: `owner-c-${oc.id}`,
          categoryLabel: 'إعلانات التطبيق',
          title: oc.title,
          subtitle: oc.body.slice(0, 90),
          score: s + 5,
          iconKind: 'feature',
          onSelect: () => onNavigate('home'),
        });
      }
    }

    return hits.sort((a, b) => b.score - a.score).slice(0, 28);
  }, [
    query,
    featureShortcuts,
    customAdhkar,
    ownerVideos,
    ownerContents,
    onOpenSurah,
    onOpenAdhkarCategory,
    onOpenTreasureSection,
    onNavigate,
    onSelectAdhanVoice,
  ]);

  if (!isOpen) return null;

  const renderIcon = (kind: SearchResultEntry['iconKind']) => {
    switch (kind) {
      case 'quran':
        return <BookOpen className="w-4 h-4" aria-hidden="true" />;
      case 'adhkar':
        return <HeartHandshake className="w-4 h-4" aria-hidden="true" />;
      case 'prophet':
        return <Sparkles className="w-4 h-4" aria-hidden="true" />;
      case 'name':
        return <Star className="w-4 h-4" aria-hidden="true" />;
      case 'radio':
        return <Radio className="w-4 h-4" aria-hidden="true" />;
      case 'adhan':
        return <Volume2 className="w-4 h-4" aria-hidden="true" />;
      case 'video':
        return <Film className="w-4 h-4" aria-hidden="true" />;
      case 'ai':
        return <Bot className="w-4 h-4" aria-hidden="true" />;
      case 'developer':
        return <Code2 className="w-4 h-4" aria-hidden="true" />;
      case 'hadith':
        return <Trophy className="w-4 h-4" aria-hidden="true" />;
      case 'quote':
        return <Compass className="w-4 h-4" aria-hidden="true" />;
      default:
        return <Clock className="w-4 h-4" aria-hidden="true" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="البحث الشامل الفوري بدون إنترنت"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl mt-4 sm:mt-10 rounded-3xl glass-surface bg-[#FAF6EE] dark:bg-[#06221B] border-2 border-[#D4AF5A]/55 shadow-2xl overflow-hidden"
      >
        {/* Search Input Header */}
        <div className="p-3.5 sm:p-4 border-b border-[#DFD5BE] dark:border-[#D4AF5A]/25 bg-gradient-to-l from-[#143D31] to-[#0D2A22] flex items-center gap-2.5">
          <Search className="w-5 h-5 text-[#E7C97E] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث فوراً بدون نت: سورة، ذكر، نبي، اسم من الأسماء الحسنى، مؤذن، فيديو..."
            aria-label="بحث في كل محتويات التطبيق بدون نت"
            className="flex-1 min-h-[44px] bg-transparent text-sm sm:text-base font-medium text-[#FAF6EE] placeholder:text-[#BFD3CB] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="مسح النص"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF6EE] flex items-center justify-center shrink-0"
            >
              <Repeat className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث"
            className="w-10 h-10 min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF6EE] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Status Bar */}
        <div className="px-4 py-2 border-b border-[#E6DEC9] dark:border-[#D4AF5A]/15 bg-[#F2ECE0] dark:bg-[#041B15] flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#495E55] dark:text-[#BFD3CB]">
          <span>
            {query.trim()
              ? `نتائج فورية (${toArabicIndicDigits(results.length)})`
              : 'اختصارات سريعة — ابدأ الكتابة للبحث في السور والأذكار والقصص والمؤذنين'}
          </span>
          <span className="text-[#0B5D47] dark:text-[#2AD693]">يعمل ١٠٠٪ بدون نت</span>
        </div>

        {/* Instant Results List */}
        <div className="max-h-[62vh] overflow-y-auto divide-y divide-[#E6DEC9] dark:divide-[#1A332A]">
          {results.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="font-amiri text-xl font-bold text-[#123A2E] dark:text-[#E7C97E]">
                لا توجد مطابقة مباشرة في السجل المحلي
              </p>
              <p className="text-xs text-[#495E55] dark:text-[#BFD3CB]">
                يمكنك سؤال «العالم الإسلامي الذكي» عن «{query}» مباشرة للحصول على شرح ديني مفصّل.
              </p>
              <button
                type="button"
                onClick={() => {
                  onNavigate('ai_scholar');
                  onClose();
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#123A2E] dark:bg-[#D4AF5A] text-[#FAF6EE] dark:text-[#08221B] text-xs font-bold inline-flex items-center gap-2"
              >
                <Bot className="w-4 h-4" aria-hidden="true" />
                <span>اسأل العالم الإسلامي الذكي</span>
              </button>
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.onSelect();
                  onClose();
                }}
                className="w-full px-4 py-3 text-right hover:bg-[#EFE7D5]/65 dark:hover:bg-[#0D3329] flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-[#123A2E]/10 dark:bg-[#D4AF5A]/18 text-[#123A2E] dark:text-[#E7C97E] flex items-center justify-center shrink-0">
                    {renderIcon(item.iconKind)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#0E1D17] dark:text-[#FAF6EE] truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#495E55] dark:text-[#BFD3CB] truncate">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#D4AF5A]/15 text-[10px] font-bold text-[#8A5F14] dark:text-[#E7C97E] whitespace-nowrap shrink-0">
                  {item.categoryLabel}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
