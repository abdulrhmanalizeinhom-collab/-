import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  HeartHandshake,
  Radio,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { AppTab } from './TopBar';
import { toArabicIndicDigits } from '../data/quranData';

export interface LiveAppFeatureStatus {
  fontTypeLabel: string;
  mushafTagsCount: number;
  khatmaPagesRead: number;
  cityNameAr: string;
  adhanVoiceName: string;
  cachedAudioCount: number;
  todaySalawatCount: number;
  totalTasbihCount: number;
  isDark: boolean;
  warmEyeComfort: boolean;
}

interface ClearFeaturesMatrixProps {
  status: LiveAppFeatureStatus;
  onNavigate: (tab: AppTab) => void;
  onOpenResetCenter?: () => void;
  embedded?: boolean;
}

type FeaturePillarId = 'quran' | 'prayers' | 'radio_adhkar' | 'comfort';

interface FeatureDetailCard {
  id: string;
  title: string;
  summary: string;
  liveStatus: string;
  targetTab: AppTab;
  actionLabel: string;
}

export const ClearFeaturesMatrix: React.FC<ClearFeaturesMatrixProps> = ({
  status,
  onNavigate,
  onOpenResetCenter,
  embedded = false,
}) => {
  const [activePillar, setActivePillar] = useState<FeaturePillarId>('quran');

  const pillars: {
    id: FeaturePillarId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'quran', label: 'القرآن والتفسير', icon: BookOpen },
    { id: 'prayers', label: 'الصلاة والقبلة', icon: Clock },
    { id: 'radio_adhkar', label: 'الإذاعة والأذكار', icon: Radio },
    { id: 'comfort', label: 'الراحة والتخصيص', icon: Eye },
  ];

  const cardsByPillar: Record<FeaturePillarId, FeatureDetailCard[]> = {
    quran: [
      {
        id: 'mushaf-fonts',
        title: 'المصحف الشريف بالخط العثماني والافتراضي',
        summary:
          'قراءة مريحة لكامل القرآن (١١٤ سورة) مع وضع القراءة الهادئة وتكبير الخط وتكرار الآيات للحفظ.',
        liveStatus: `الخط النشط: ${status.fontTypeLabel} · أنجزت ${toArabicIndicDigits(status.khatmaPagesRead)} صفحة`,
        targetTab: 'quran',
        actionLabel: 'فتح المصحف',
      },
      {
        id: 'tags-wird-khatm',
        title: 'العلامات الملونة 🏷 ودعاء الختم والورد اليومي',
        summary:
          'حدّد مواضع الحفظ والمراجعة بألوان واضحة، مع تذكير يومي بوردك ودعاء ختم القرآن كاملاً.',
        liveStatus: `علاماتك المحفوظة: ${toArabicIndicDigits(status.mushafTagsCount)} علامة`,
        targetTab: 'quran',
        actionLabel: 'إدارة العلامات والورد',
      },
      {
        id: 'tafsir-audio',
        title: '٤ تفاسير كاملة ومكتبة الاقتباسات المأثورة',
        summary:
          'التفسير الميسر والجلالين والسعدي والطبري مع قراءة الشيخ، بالإضافة لمكتبة اقتباسات وحكم تصممها كبطاقة أنيقة بدون نت.',
        liveStatus: 'يعمل بالكامل بدون اتصال بالإنترنت',
        targetTab: 'settings',
        actionLabel: 'تصفح الاقتباسات',
      },
    ],
    prayers: [
      {
        id: 'prayer-times-loc',
        title: 'مواقيت الصلاة ومتتبع قضاء الصلوات',
        summary:
          'حساب دقيق لمواقيت الصلوات الخمس حسب موقعك مع متتبع يومي وسجل خاص لقضاء الصلوات الفائتة.',
        liveStatus: `المدينة الحالية: ${status.cityNameAr}`,
        targetTab: 'prayers',
        actionLabel: 'عرض المواقيت والقضاء',
      },
      {
        id: 'adhan-32',
        title: '٣٢ صوت مؤذن للتجربة والاختيار',
        summary:
          'مكتبة متنوعة من أصوات الأذان مع معاينة فورية وتنبيه تلقائي عند دخول وقت الصلاة.',
        liveStatus: `المؤذن المختار: ${status.adhanVoiceName}`,
        targetTab: 'prayers',
        actionLabel: 'اختيار صوت الأذان',
      },
      {
        id: 'qibla-treasures',
        title: 'التقويم الهجري واتجاه القبلة والأيام البيض',
        summary:
          'تقويم هجري شامل مع تذكير بالأيام البيض والمناسبات الدينية، وبوصلة قبلة دقيقة وأسماء الله الحسنى والزكاة.',
        liveStatus: 'متاح بدون إنترنت في أي وقت',
        targetTab: 'treasures',
        actionLabel: 'فتح الواحة والتقويم',
      },
    ],
    radio_adhkar: [
      {
        id: 'cairo-radio',
        title: 'إذاعة القرآن الكريم من القاهرة والقارئ المتواصل',
        summary:
          'استمع للبث المباشر من القاهرة وإذاعات مختارة أو شغّل السور المحفوظة في الخلفية بدون نت.',
        liveStatus: `السور المحفوظة بدون نت: ${toArabicIndicDigits(status.cachedAudioCount)} سورة`,
        targetTab: 'radio',
        actionLabel: 'فتح الإذاعة',
      },
      {
        id: 'adhkar-salawat',
        title: 'أذكار الصباح والمساء والتذكير بالصلاة على النبي ﷺ',
        summary:
          'حصن المسلم مع النطق الصوتي وأذكارك الخاصة، وتذكير دوري لطيف بالصلاة على النبي ﷺ.',
        liveStatus: `صلواتك على النبي اليوم: ${toArabicIndicDigits(status.todaySalawatCount)}`,
        targetTab: 'adhkar',
        actionLabel: 'دخول الأذكار',
      },
      {
        id: 'tasbih-counter',
        title: 'المسبحة الإلكترونية ولوحة متابعة الأداء',
        summary:
          'عداد ذكي بتأثيرات لمسية وصوتية اختيارية، مع متابعة حية لنسبة إنجازك اليومي ورسم بياني أسبوعي.',
        liveStatus: `إجمالي تسبيحاتك: ${status.totalTasbihCount.toLocaleString('ar-EG')}`,
        targetTab: 'tasbih',
        actionLabel: 'فتح المسبحة',
      },
    ],
    comfort: [
      {
        id: 'eye-comfort',
        title: 'خلفيات متحركة ناعمة ووضع زجاجي مريح للعين',
        summary:
          '٤ خلفيات روحانية متحركة بهدوء مع تأثير زجاجي راقٍ، ومظهر نهاري دافئ أو ليلي مريح مع فلتر العين.',
        liveStatus: `${status.isDark ? 'الوضع الليلي المريح' : 'الوضع النهاري الدافئ'} · فلتر العين ${status.warmEyeComfort ? 'مفعّل' : 'متوقف'}`,
        targetTab: 'settings',
        actionLabel: 'اختيار الخلفيات',
      },
      {
        id: 'zero-ads',
        title: 'تثبيت مباشر على الجهاز وتجربة خالية من الإعلانات',
        summary:
          'ثبّت التطبيق على هاتفك أو حاسوبك ليعمل كبرنامج مستقل بدون نت، وبصورة نقية ١٠٠٪ بدون أي إعلانات.',
        liveStatus: 'تطبيق مستقل · خالٍ تماماً من الإعلانات',
        targetTab: 'settings',
        actionLabel: 'تثبيت على الجهاز',
      },
      {
        id: 'safe-reset',
        title: 'تحكم كامل وإعادة ضبط لكل قسم أو للتطبيق كله',
        summary:
          'إمكانية تصفير أي قسم على الجهاز منفرداً أو استعادة ضبط المصنع مع حفظ السحابة بأمان.',
        liveStatus: 'مراقبة وتصفير محلي آمن',
        targetTab: 'settings',
        actionLabel: 'إدارة إعادة الضبط',
      },
    ],
  };

  const activeCards = cardsByPillar[activePillar];

  return (
    <section
      className={
        embedded
          ? 'space-y-4 sm:space-y-5'
          : 'rounded-2xl sm:rounded-3xl glass-surface border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] p-4 sm:p-7 space-y-4 sm:space-y-5'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5D47] dark:text-[#2AD693]">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مميزات تطبيق «الحمدلله» الواضحة وحالتها الحية لديك</span>
          </div>
          <h2 className="font-amiri text-xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
            كل ما تحتاجه في يومك مرتباً بوضوح
          </h2>
        </div>

        {onOpenResetCenter && (
          <button
            type="button"
            onClick={onOpenResetCenter}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#B78428] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
            <span>مركز إعادة الضبط</span>
          </button>
        )}
      </div>

      {/* 4 Interactive Pillar Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A]">
        {pillars.map((p) => {
          const Icon = p.icon;
          const active = activePillar === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setActivePillar(p.id)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{p.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3 Clear Cards Per Pillar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
        {activeCards.map((card) => (
          <div
            key={card.id}
            className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 flex flex-col justify-between gap-3.5 sm:gap-4"
          >
            <div className="space-y-2">
              <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] leading-snug">
                {card.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                {card.summary}
              </p>
            </div>

            <div className="space-y-3 pt-3 border-t border-[#D8E3DC] dark:border-[#1A332A]">
              <div className="flex items-start gap-1.5 text-xs font-medium text-[#0B5D47] dark:text-[#2AD693]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{card.liveStatus}</span>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(card.targetTab)}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#254439] hover:border-[#0B5D47] dark:hover:border-[#2AD693] text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center justify-between transition-colors"
              >
                <span>{card.actionLabel}</span>
                <ArrowLeft className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
