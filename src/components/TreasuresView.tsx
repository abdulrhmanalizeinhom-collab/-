import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, BookOpenCheck, Calculator, CalendarDays, Check, Copy, Search, Sparkles } from 'lucide-react';
import { NAMES_OF_ALLAH } from '../data/namesOfAllahData';
import { toArabicIndicDigits } from '../data/quranData';
import type { WirdReminderSettings } from '../data/wirdAndDuaData';
import { KhatmDuaAndWirdPanel } from './KhatmDuaAndWirdPanel';
import { HijriCalendarPanel } from './HijriCalendarPanel';
import { ProphetsStoriesSection } from './ProphetsStoriesSection';

export type TreasureSection = 'prophets' | 'names' | 'khatma' | 'zakat' | 'hijri';

interface TreasuresViewProps {
  initialSection?: TreasureSection;
  khatmaDays: number;
  onChangeKhatmaDays: (days: number) => void;
  khatmaPagesRead: number;
  onUpdateKhatmaPages: (pages: number) => void;
  wirdSettings?: WirdReminderSettings;
  todayDateKey?: string;
  onUpdateWirdSettings?: (patch: Partial<WirdReminderSettings>) => void;
  onCompleteTodayWird?: () => void;
  onPreviewWirdReminder?: () => void;
  onOpenMushafForWird?: () => void;
}

const TOTAL_QURAN_PAGES = 604;

export const TreasuresView: React.FC<TreasuresViewProps> = ({
  initialSection = 'names',
  khatmaDays,
  onChangeKhatmaDays,
  khatmaPagesRead,
  onUpdateKhatmaPages,
  wirdSettings,
  todayDateKey,
  onUpdateWirdSettings,
  onCompleteTodayWird,
  onPreviewWirdReminder,
  onOpenMushafForWird,
}) => {
  const [section, setSection] = useState<TreasureSection>(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);
  const [nameQuery, setNameQuery] = useState('');
  const [copiedNum, setCopiedNum] = useState<number | null>(null);

  // Zakat calculator state
  const [cashAmount, setCashAmount] = useState<string>('');
  const [gold24Grams, setGold24Grams] = useState<string>('');
  const [gold21Grams, setGold21Grams] = useState<string>('');
  const [goldPricePer24Gram, setGoldPricePer24Gram] = useState<string>('380');
  const [debtsAmount, setDebtsAmount] = useState<string>('');
  const [currencyLabel, setCurrencyLabel] = useState<string>('ر.س / ج.م');

  const filteredNames = useMemo(() => {
    const q = nameQuery.replace(/[\u064B-\u065F\u0670]/g, '').trim();
    if (!q) return NAMES_OF_ALLAH;
    return NAMES_OF_ALLAH.filter((n) => {
      const cleanName = n.name.replace(/[\u064B-\u065F\u0670]/g, '');
      return cleanName.includes(q) || n.meaning.includes(q) || String(n.number) === q;
    });
  }, [nameQuery]);

  const handleCopyName = async (num: number, name: string, meaning: string) => {
    try {
      await navigator.clipboard.writeText(`${name} — ${meaning}`);
      setCopiedNum(num);
      setTimeout(() => setCopiedNum((prev) => (prev === num ? null : prev)), 1500);
    } catch {
      // ignore
    }
  };

  // Khatma computations
  const pagesPerDay = Math.ceil(TOTAL_QURAN_PAGES / Math.max(1, khatmaDays));
  const pagesPerPrayer = Math.ceil(pagesPerDay / 5);
  const khatmaPercent = Math.min(100, Math.round((khatmaPagesRead / TOTAL_QURAN_PAGES) * 100));

  // Zakat computations (85g of 24k gold Nisab)
  const g24Price = Math.max(0, Number(goldPricePer24Gram) || 0);
  const nisabValue = 85 * g24Price;
  const goldValue =
    (Math.max(0, Number(gold24Grams) || 0) + Math.max(0, Number(gold21Grams) || 0) * (21 / 24)) *
    g24Price;
  const totalAssets = Math.max(0, Number(cashAmount) || 0) + goldValue;
  const netWealth = Math.max(0, totalAssets - Math.max(0, Number(debtsAmount) || 0));
  const zakatEligible = g24Price > 0 && netWealth >= nisabValue;
  const zakatDue = zakatEligible ? netWealth * 0.025 : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF5A]/30 dark:border-[#D4AF5A]/25 pb-6">
        <div>
          <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-[#123A2E] dark:text-[#FBF7EE]">
            واحة الإيمان والعبادات
          </h1>
          <p className="text-sm text-[#495E55] dark:text-[#C5D8D0] mt-1">
            قصص الأنبياء المصوّرة، التقويم الهجري بدون نت، أسماء الله الحسنى، مخطط الختمة، وحاسبة الزكاة
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1 p-1 glass-surface bg-[#FAF6EE] dark:bg-[#0B2D24] border border-[#D4AF5A]/35 dark:border-[#D4AF5A]/25 rounded-xl">
          {[
            { id: 'prophets' as const, label: 'قصص الأنبياء', icon: BookOpen },
            { id: 'hijri' as const, label: 'التقويم الهجري', icon: CalendarDays },
            { id: 'names' as const, label: 'الأسماء الحسنى', icon: Sparkles },
            { id: 'khatma' as const, label: 'مخطط الختمة', icon: BookOpenCheck },
            { id: 'zakat' as const, label: 'حاسبة الزكاة', icon: Calculator },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`min-h-[40px] px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#123A2E] text-[#FBF7EE] border border-[#D4AF5A]/45 dark:bg-[#D4AF5A] dark:text-[#08221B]'
                    : 'text-[#495E55] dark:text-[#C5D8D0] hover:text-[#123A2E] dark:hover:text-[#FBF7EE]'
                }`}
              >
                <Icon className="w-4 h-4 hidden sm:block shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section: Stories of the Prophets */}
      {section === 'prophets' && <ProphetsStoriesSection />}

      {/* Section 0: Offline Hijri Calendar */}
      {section === 'hijri' && <HijriCalendarPanel />}

      {/* Section 1: 99 Names of Allah */}
      {section === 'names' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="relative flex-1 min-w-[240px]">
              <Search
                className="w-4 h-4 text-[#62776E] dark:text-[#758E83] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
                placeholder="ابحث في أسماء الله الحسنى أو معانيها..."
                aria-label="ابحث في أسماء الله الحسنى"
                className="w-full min-h-[42px] pr-10 pl-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
              />
            </div>
            <p className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums">
              عرض {filteredNames.length} من ٩٩ اسماً · اضغط على الاسم لنسخه مع معناه
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[560px] overflow-y-auto pr-1">
            {filteredNames.map((item) => (
              <button
                key={item.number}
                type="button"
                onClick={() => handleCopyName(item.number, item.name, item.meaning)}
                className="text-right rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] hover:border-[#0B5D47]/50 dark:hover:border-[#2AD693]/50 p-5 flex flex-col justify-between gap-3 transition-colors group"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-amiri text-2xl sm:text-[26px] font-bold text-[#0B5D47] dark:text-[#2AD693]">
                    {item.name}
                  </span>
                  <span className="text-xs text-[#62776E] dark:text-[#758E83] tabular-nums inline-flex items-center gap-1">
                    {copiedNum === item.number ? (
                      <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                    )}
                    <span>{toArabicIndicDigits(item.number)}</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                  {item.meaning}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Section 2: Quran Khatma Planner, Daily Wird Reminder & Khatm Dua */}
      {section === 'khatma' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-6 sm:p-7 space-y-6">
              <div className="space-y-1">
                <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  متابعة تقدمك في الختمة
                </h2>
                <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1]">
                  إجمالي صفحات المصحف الشريف ٦٠٤ صفحة · سجل صفحاتك المقروءة يومياً
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm tabular-nums">
                  <span className="text-[#495E55] dark:text-[#93ACA1]">
                    قرأت <strong className="text-[#0E1D17] dark:text-[#EDF5F1]">{khatmaPagesRead}</strong> من ٦٠٤ صفحة
                  </span>
                  <span className="font-semibold text-[#0B5D47] dark:text-[#2AD693]">{khatmaPercent}%</span>
                </div>
                <div className="w-full h-3 rounded-full bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] overflow-hidden">
                  <div
                    className="h-full bg-[#0B5D47] dark:bg-[#2AD693] transition-all duration-200"
                    style={{ width: `${khatmaPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onUpdateKhatmaPages(Math.min(TOTAL_QURAN_PAGES, khatmaPagesRead + pagesPerPrayer))}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-sm font-medium transition-colors tabular-nums"
                >
                  + إضافة ورد صلاة ({pagesPerPrayer} صفحات)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateKhatmaPages(Math.min(TOTAL_QURAN_PAGES, khatmaPagesRead + pagesPerDay))}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:bg-[#E6EFEA] dark:hover:bg-[#132B23] text-sm font-medium text-[#0E1D17] dark:text-[#EDF5F1] transition-colors tabular-nums"
                >
                  + إضافة ورد يوم ({pagesPerDay} صفحة)
                </button>
                {khatmaPagesRead > 0 && (
                  <button
                    type="button"
                    onClick={() => onUpdateKhatmaPages(0)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] text-xs font-medium text-[#495E55] dark:text-[#93ACA1]"
                  >
                    بدء ختمة جديدة
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-6 sm:p-7 space-y-5">
              <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                تحديد مدة الختمة
              </h2>

              <div className="grid grid-cols-4 gap-2">
                {[15, 30, 60, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onChangeKhatmaDays(d)}
                    className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-medium transition-colors tabular-nums ${
                      khatmaDays === d
                        ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                        : 'border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {d} يوماً
                  </button>
                ))}
              </div>

              <dl className="divide-y divide-[#D8E3DC] dark:divide-[#1A332A] text-sm pt-2">
                <div className="py-3.5 flex items-center justify-between">
                  <dt className="text-[#495E55] dark:text-[#93ACA1]">الورد اليومي المطلوب</dt>
                  <dd className="font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                    {pagesPerDay} صفحة / يوم
                  </dd>
                </div>
                <div className="py-3.5 flex items-center justify-between">
                  <dt className="text-[#495E55] dark:text-[#93ACA1]">مقدار القراءة بعد كل صلاة</dt>
                  <dd className="font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                    {pagesPerPrayer} صفحات
                  </dd>
                </div>
                <div className="py-3.5 flex items-center justify-between">
                  <dt className="text-[#495E55] dark:text-[#93ACA1]">الصفحات المتبقية</dt>
                  <dd className="font-semibold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                    {Math.max(0, TOTAL_QURAN_PAGES - khatmaPagesRead)} صفحة
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {wirdSettings && todayDateKey && onUpdateWirdSettings && onCompleteTodayWird && onPreviewWirdReminder && (
            <KhatmDuaAndWirdPanel
              wirdSettings={wirdSettings}
              todayDateKey={todayDateKey}
              onUpdateWirdSettings={onUpdateWirdSettings}
              onCompleteTodayWird={onCompleteTodayWird}
              onPreviewWirdReminder={onPreviewWirdReminder}
              onOpenMushafForWird={onOpenMushafForWird}
            />
          )}
        </div>
      )}

      {/* Section 3: Zakat Calculator */}
      {section === 'zakat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              بيانات المال والذهب والديون
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="z-cash" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  النقد والمدخرات البنكية (حال عليها الحول)
                </label>
                <input
                  id="z-cash"
                  type="number"
                  min={0}
                  value={cashAmount}
                  onChange={(e) => setCashAmount(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="z-curr" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  العملة المحلية
                </label>
                <select
                  id="z-curr"
                  value={currencyLabel}
                  onChange={(e) => setCurrencyLabel(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm"
                >
                  <option value="ر.س">ريال سعودي (ر.س)</option>
                  <option value="ج.م">جنيه مصري (ج.م)</option>
                  <option value="د.إ">درهم إماراتي (د.إ)</option>
                  <option value="د.ك">دينار كويتي (د.ك)</option>
                  <option value="دولار">دولار أمريكي ($)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="z-g24" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  وزن الذهب عيار ٢٤ (بالجرام)
                </label>
                <input
                  id="z-g24"
                  type="number"
                  min={0}
                  value={gold24Grams}
                  onChange={(e) => setGold24Grams(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="z-g21" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  وزن الذهب عيار ٢١ (بالجرام)
                </label>
                <input
                  id="z-g21"
                  type="number"
                  min={0}
                  value={gold21Grams}
                  onChange={(e) => setGold21Grams(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="z-gprice" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  سعر جرام الذهب عيار ٢٤ اليوم (بـ {currencyLabel})
                </label>
                <input
                  id="z-gprice"
                  type="number"
                  min={1}
                  value={goldPricePer24Gram}
                  onChange={(e) => setGoldPricePer24Gram(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="z-debts" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  الديون المستحقة عليك (تُخصم من الوعاء)
                </label>
                <input
                  id="z-debts"
                  type="number"
                  min={0}
                  value={debtsAmount}
                  onChange={(e) => setDebtsAmount(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-6 sm:p-8 space-y-5">
            <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              نتيجة حساب الزكاة
            </h2>

            <dl className="divide-y divide-[#D8E3DC] dark:divide-[#1A332A] text-sm">
              <div className="py-3.5 flex items-center justify-between gap-4">
                <dt className="text-[#495E55] dark:text-[#93ACA1]">نصاب الزكاة (٨٥ جم ذهب ٢٤)</dt>
                <dd className="font-semibold tabular-nums">
                  {Math.round(nisabValue).toLocaleString('ar-EG')} {currencyLabel}
                </dd>
              </div>
              <div className="py-3.5 flex items-center justify-between gap-4">
                <dt className="text-[#495E55] dark:text-[#93ACA1]">صافي المال الخاضع للزكاة</dt>
                <dd className="font-semibold tabular-nums">
                  {Math.round(netWealth).toLocaleString('ar-EG')} {currencyLabel}
                </dd>
              </div>
              <div className="py-4 flex items-center justify-between gap-4">
                <dt className="font-medium text-[#0E1D17] dark:text-[#EDF5F1]">مقدار الزكاة الواجبة (٢.٥٪)</dt>
                <dd className="text-2xl font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                  {zakatDue.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} {currencyLabel}
                </dd>
              </div>
            </dl>

            <p className="text-xs leading-relaxed text-[#495E55] dark:text-[#93ACA1] rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] p-4">
              {zakatEligible
                ? 'المال بلغ النصاب الشرعي، وتجب فيه الزكاة بنسبة ربع العُشر (٢.٥٪) متى حال عليه الحول الهجري.'
                : 'صافي المال المدخل أقل من نصاب الزكاة (قيمة ٨٥ جراماً من الذهب الخالص)، لذا لا تجب فيه الزكاة.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
