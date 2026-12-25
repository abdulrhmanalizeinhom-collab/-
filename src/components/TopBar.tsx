import React from 'react';
import {
  Bell,
  BookOpen,
  Bot,
  Clock,
  Compass,
  Gem,
  HeartHandshake,
  Home,
  Radio,
  Repeat,
  Search,
  Settings,
  Sparkles,
  Trophy,
} from 'lucide-react';

export type AppTab =
  | 'home'
  | 'prayers'
  | 'quran'
  | 'radio'
  | 'adhkar'
  | 'tasbih'
  | 'quiz'
  | 'ai_scholar'
  | 'treasures'
  | 'qibla'
  | 'settings';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenSearch?: () => void;
  onOpenInbox?: () => void;
  unreadInboxCount?: number;
}

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'prayers', label: 'المواقيت', icon: Clock },
  { id: 'quran', label: 'القرآن', icon: BookOpen },
  { id: 'adhkar', label: 'الأذكار', icon: HeartHandshake },
  { id: 'tasbih', label: 'المسبحة', icon: Repeat },
  { id: 'quiz', label: 'المسابقة', icon: Trophy },
  { id: 'ai_scholar', label: 'الذكاء AI', icon: Bot },
  { id: 'radio', label: 'الراديو', icon: Radio },
  { id: 'treasures', label: 'الواحة', icon: Gem },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenSearch,
  onOpenInbox,
  unreadInboxCount = 0,
}) => {
  return (
    <header className="w-full border-b border-[#D4AF5A]/35 dark:border-[#D4AF5A]/28 bg-[#FAF6EE]/96 dark:bg-[#08261E]/95 md:sticky md:top-0 z-30 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-3">
        {/* Zone 1: Brand icon & wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="inline-flex items-center gap-2.5 font-amiri text-xl sm:text-[25px] font-bold tracking-normal text-[#123A2E] dark:text-[#E7C97E] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123A2E] rounded-xl px-1 transition-transform active:scale-95"
        >
          <img
            src="/assets/aistudio/IMG-20261210-WA1328_0cb28bae.jpg"
            alt="أيقونة تطبيق الحمدلله"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-xl object-cover object-center border border-[#D4AF5A]/75 dark:border-[#E7C97E]/65 shadow-sm shrink-0"
          />
          <span>الحمدلله</span>
        </button>

        {/* Zone 2: Crisp icon + single-line nav links */}
        <nav aria-label="التنقل الرئيسي" className="hidden lg:flex items-center gap-1 xl:gap-1.5 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`h-10 px-2.5 rounded-xl text-[12.5px] font-semibold transition-all active:scale-95 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123A2E] ${
                  isActive
                    ? 'bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#08221B] shadow-xs'
                    : 'text-[#3F564C] dark:text-[#C5D8D0] hover:bg-[#123A2E]/8 dark:hover:bg-white/8 hover:text-[#123A2E] dark:hover:text-[#FBF7EE]'
                }`}
              >
                <Icon
                  className={`w-[15px] h-[15px] shrink-0 ${
                    isActive
                      ? 'text-[#E7C97E] dark:text-[#08221B]'
                      : item.id === 'ai_scholar'
                      ? 'text-[#B78428] dark:text-[#E7C97E]'
                      : 'opacity-80'
                  }`}
                  strokeWidth={isActive ? 2.25 : 1.9}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Quick Search, Inbox Bell, and Qibla CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="بحث سريع في التطبيق بدون نت"
              title="بحث سريع (Ctrl+K)"
              className="min-h-[40px] px-2.5 sm:px-3 py-2 rounded-xl border border-[#D4AF5A]/50 bg-white/90 dark:bg-[#0D3329] text-[#123A2E] dark:text-[#E7C97E] hover:bg-[#D4AF5A]/15 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <Search className="w-[17px] h-[17px] shrink-0" strokeWidth={2.15} aria-hidden="true" />
              <span className="hidden sm:inline">بحث</span>
            </button>
          )}

          {onOpenInbox && (
            <button
              type="button"
              onClick={onOpenInbox}
              aria-label="صندوق الرسائل والإشعارات المحفوظة"
              className="relative min-h-[40px] min-w-[40px] px-2.5 py-2 rounded-xl border border-[#D4AF5A]/50 bg-white/90 dark:bg-[#0D3329] text-[#123A2E] dark:text-[#E7C97E] hover:bg-[#D4AF5A]/15 inline-flex items-center justify-center shrink-0 shadow-xs transition-colors"
            >
              <Bell className="w-[17px] h-[17px] shrink-0" strokeWidth={2.1} aria-hidden="true" />
              {unreadInboxCount > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow">
                  {unreadInboxCount > 9 ? '9+' : unreadInboxCount}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectTab('qibla')}
            className={`px-3 sm:px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-bold rounded-xl transition-all active:scale-95 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#123A2E] shadow-xs border ${
              activeTab === 'qibla'
                ? 'bg-[#D4AF5A] text-[#08221B] border-[#E7C97E]'
                : 'bg-[#123A2E] text-[#FAF6EE] border-[#D4AF5A]/45 hover:bg-[#0D2B22] dark:bg-[#D4AF5A] dark:text-[#08221B] dark:border-[#E7C97E] dark:hover:bg-[#E7C97E]'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" strokeWidth={2.15} aria-hidden="true" />
            <span>القبلة</span>
          </button>
        </div>
      </div>
    </header>
  );
};
