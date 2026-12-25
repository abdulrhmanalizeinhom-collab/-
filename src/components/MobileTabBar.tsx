import React, { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  BookOpenCheck,
  Bot,
  Calculator,
  CalendarCheck2,
  CalendarDays,
  Clock,
  Compass,
  HeartHandshake,
  Home,
  LayoutGrid,
  Quote,
  Radio,
  Repeat,
  Search,
  Settings,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import type { AppTab } from './TopBar';
import type { DhikrCategoryId } from '../data/adhkarData';
import type { TreasureSection } from './TreasuresView';

interface MobileTabBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenAdhkarCategory: (category: DhikrCategoryId) => void;
  onOpenTreasureSection: (section: TreasureSection) => void;
  onPlayCairoRadio: () => void;
  onOpenQuotes?: () => void;
  onOpenSearch?: () => void;
  onOpenInbox?: () => void;
  unreadInboxCount?: number;
}

const PRIMARY_MOBILE_TABS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'prayers', label: 'المواقيت', icon: Clock },
  { id: 'quran', label: 'القرآن', icon: BookOpen },
  { id: 'radio', label: 'الراديو', icon: Radio },
];

export const MobileTabBar: React.FC<MobileTabBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenAdhkarCategory,
  onOpenTreasureSection,
  onPlayCairoRadio,
  onOpenQuotes,
  onOpenSearch,
  onOpenInbox,
  unreadInboxCount = 0,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);

  const isDrawerActive =
    activeTab === 'adhkar' ||
    activeTab === 'tasbih' ||
    activeTab === 'quiz' ||
    activeTab === 'ai_scholar' ||
    activeTab === 'qibla' ||
    activeTab === 'treasures' ||
    activeTab === 'settings';

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen]);

  const handleAction = (fn: () => void) => {
    setSheetOpen(false);
    fn();
  };

  return (
    <>
      {sheetOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end"
          onClick={() => setSheetOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="أقسام التطبيق"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[82vh] overflow-y-auto rounded-t-3xl glass-surface bg-[#FAF6EE]/98 dark:bg-[#06231C]/96 border-t-2 border-[#D4AF5A]/45 px-5 pt-3 pb-7 space-y-4 shadow-2xl"
          >
            <div className="w-10 h-1.5 rounded-full bg-[#D4AF5A]/50 dark:bg-[#D4AF5A]/40 mx-auto" />

            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-amiri text-2xl font-bold text-[#123A2E] dark:text-[#FBF7EE]">
                    أقسام التطبيق
                  </h2>
                  <p className="text-xs text-[#495E55] dark:text-[#C5D8D0]">
                    وصول مرتب لجميع العبادات والأدوات والإعدادات
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="إغلاق القائمة"
                  className="w-10 h-10 min-h-[44px] min-w-[44px] rounded-xl border border-[#D4AF5A]/35 bg-white/80 dark:bg-[#0D2E25] flex items-center justify-center text-[#123A2E] dark:text-[#E7C97E] shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {onOpenSearch && (
                  <button
                    type="button"
                    onClick={() => handleAction(() => onOpenSearch())}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#08221B] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>بحث شامل بدون نت</span>
                  </button>
                )}
                {onOpenInbox && (
                  <button
                    type="button"
                    onClick={() => handleAction(() => onOpenInbox())}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D4AF5A]/50 bg-white dark:bg-[#0D2E25] text-[#123A2E] dark:text-[#E7C97E] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>صندوق الإشعارات</span>
                    {unreadInboxCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold tabular-nums">
                        {unreadInboxCount}
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Group 1: Daily Worship & Counters */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-[#495E55] dark:text-[#93ACA1]">
                الأذكار والعبادات
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleAction(() => onOpenAdhkarCategory('morning'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
                    <HeartHandshake className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    الأذكار وحصن المسلم
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onOpenAdhkarCategory('salawat'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#B78428]/15 dark:bg-[#E3BF73]/20 text-[#B78428] dark:text-[#E3BF73] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    الصلاة على النبي ﷺ
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onSelectTab('tasbih'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
                    <Repeat className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    المسبحة الإلكترونية
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onSelectTab('qibla'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#B78428]/15 dark:bg-[#E3BF73]/20 text-[#B78428] dark:text-[#E3BF73] flex items-center justify-center shrink-0">
                    <Compass className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    اتجاه القبلة
                  </span>
                </button>
              </div>
            </div>

            {/* Group 2: Live Radio & Islamic Oasis */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-[#495E55] dark:text-[#93ACA1]">
                الإذاعة وواحة الإيمان
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleAction(() => onPlayCairoRadio())}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 flex items-center gap-3 text-right col-span-2"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] flex items-center justify-center shrink-0">
                    <Radio className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-[#0B5D47] dark:text-[#2AD693] block">
                      إذاعة القرآن الكريم من القاهرة
                    </span>
                    <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                      بث مباشر للإذاعة المصرية
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleAction(() => {
                      try {
                        sessionStorage.setItem('alhamdulillah_pending_quran_tab', 'taahad');
                      } catch {
                        // ignore
                      }
                      onSelectTab('quran');
                      window.setTimeout(() => {
                        window.dispatchEvent(
                          new CustomEvent('alhamdulillah:open-quran-tab', { detail: { tab: 'taahad' } })
                        );
                      }, 80);
                    })
                  }
                  className="min-h-[60px] p-3 rounded-2xl border border-[#0B5D47]/40 dark:border-[#2AD693]/35 bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 flex items-center gap-2.5 text-right col-span-2"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#123A2E] dark:bg-[#2AD693] text-[#F5D996] dark:text-[#041F18] flex items-center justify-center shrink-0">
                    <Award className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-[#123A2E] dark:text-[#FAF6EE] block">
                      تعاهد وحفظ القرآن (أحرف، حسنات، وتكرار صوتي)
                    </span>
                    <span className="text-[11px] text-[#495E55] dark:text-[#BFD3CB]">
                      إخفاء الكلمات، هدف يومي، أوسمة، ومدرب متشابهات ذكي
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onSelectTab('ai_scholar'))}
                  className="min-h-[60px] p-3 rounded-2xl border border-[#D4AF5A]/45 bg-[#D4AF5A]/15 dark:bg-[#D4AF5A]/14 flex items-center gap-2.5 text-right col-span-2"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#D4AF5A] text-[#08221B] flex items-center justify-center shrink-0">
                    <Bot className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-[#123A2E] dark:text-[#E7C97E] block">
                      الذكاء الاصطناعي المتخصص (٥ أوضاع + صوت)
                    </span>
                    <span className="text-[11px] text-[#495E55] dark:text-[#BFD3CB]">
                      عالم شرعي، معلم حفظ، تلخيص ودراسة، أدعية ورسائل، ومساعد شامل
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onSelectTab('quiz'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#B78428]/35 dark:border-[#E3BF73]/35 bg-[#B78428]/10 dark:bg-[#E3BF73]/12 flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#B78428] dark:bg-[#D4AF5A] text-white dark:text-[#04221B] flex items-center justify-center shrink-0">
                    <Trophy className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    المسابقة الإسلامية
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onOpenTreasureSection('prophets'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] flex items-center justify-center shrink-0">
                    <BookOpen className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    قصص الأنبياء
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onOpenTreasureSection('names'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#B78428]/15 dark:bg-[#E3BF73]/20 text-[#B78428] dark:text-[#E3BF73] flex items-center justify-center shrink-0">
                    <Star className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    أسماء الله الحسنى
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onOpenTreasureSection('khatma'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
                    <BookOpenCheck className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    مخطط الختمة
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onOpenTreasureSection('hijri'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
                    <CalendarDays className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    التقويم الهجري
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onSelectTab('prayers'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#B78428]/15 dark:bg-[#E3BF73]/20 text-[#B78428] dark:text-[#E3BF73] flex items-center justify-center shrink-0">
                    <CalendarCheck2 className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    متتبع قضاء الصلوات
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAction(() => onOpenTreasureSection('zakat'))}
                  className="min-h-[58px] p-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
                    <Calculator className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    حاسبة الزكاة
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleAction(() =>
                      onOpenQuotes ? onOpenQuotes() : onSelectTab('settings')
                    )
                  }
                  className="min-h-[58px] p-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center gap-2.5 text-right"
                >
                  <span className="w-9 h-9 rounded-xl bg-[#B78428]/15 dark:bg-[#E3BF73]/20 text-[#B78428] dark:text-[#E3BF73] flex items-center justify-center shrink-0">
                    <Quote className="w-4.5 h-4.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    الاقتباسات والحكم
                  </span>
                </button>
              </div>
            </div>

            {/* Group 3: App Settings */}
            <button
              type="button"
              onClick={() => handleAction(() => onSelectTab('settings'))}
              className="w-full min-h-[58px] p-3.5 rounded-2xl border border-[#B78428]/35 dark:border-[#E3BF73]/35 bg-[#B78428]/8 dark:bg-[#E3BF73]/10 flex items-center justify-between gap-3 text-right transition-transform active:scale-[0.98]"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#B78428]/15 dark:bg-[#E3BF73]/20 text-[#B78428] dark:text-[#E3BF73] flex items-center justify-center shrink-0">
                  <Settings className="w-4.5 h-4.5" aria-hidden="true" />
                </span>
                <div>
                  <span className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] block">
                    الإعدادات والمظهر وإعادة الضبط
                  </span>
                  <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                    تخصيص الخط، التقييم، النسخ الاحتياطي وضبط الأقسام
                  </span>
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Spacious 5-Tab Bottom Navigation Bar — Deep Emerald & Warm Gold */}
      <nav
        aria-label="شريط التنقل السفلي"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[66px] px-1.5 bg-[#0C2B23]/98 dark:bg-[#051914]/98 backdrop-blur-md border-t border-[#D4AF5A]/40 grid grid-cols-5 items-center gap-1 shadow-2xl shadow-black/30"
      >
        {PRIMARY_MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSheetOpen(false);
                onSelectTab(tab.id);
              }}
              className={`relative h-[52px] min-h-[44px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
                isActive
                  ? 'bg-[#D4AF5A] text-[#08221B] font-bold shadow-sm'
                  : 'text-[#E8E2D0] hover:text-white hover:bg-white/6'
              }`}
            >
              <Icon className="w-[21px] h-[21px]" aria-hidden="true" />
              <span className="text-[11px] font-bold whitespace-nowrap leading-none">{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setSheetOpen((v) => !v)}
          aria-expanded={sheetOpen}
          className={`relative h-[52px] min-h-[44px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-all active:scale-95 ${
            sheetOpen || isDrawerActive
              ? 'bg-[#D4AF5A] text-[#08221B] font-bold shadow-sm'
              : 'text-[#E8E2D0] hover:text-white hover:bg-white/6'
          }`}
        >
          {unreadInboxCount > 0 && (
            <span className="absolute top-1 left-2 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
              {unreadInboxCount > 9 ? '9+' : unreadInboxCount}
            </span>
          )}
          <LayoutGrid className="w-[21px] h-[21px]" aria-hidden="true" />
          <span className="text-[11px] font-bold whitespace-nowrap leading-none">الأقسام</span>
        </button>
      </nav>
    </>
  );
};
