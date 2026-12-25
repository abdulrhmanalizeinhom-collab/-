import React, { useEffect, useRef, useState } from 'react';
import { Plus, RotateCcw, Trash2, Volume2, VolumeX } from 'lucide-react';
import { InlineResetButton } from './InlineResetButton';
import { toArabicIndicDigits } from '../data/quranData';

export interface TasbihPreset {
  id: string;
  text: string;
  target: number;
}

const DEFAULT_PRESETS: TasbihPreset[] = [
  { id: 'subhanallah', text: 'سبحان الله', target: 33 },
  { id: 'alhamdulillah', text: 'الحمد لله', target: 33 },
  { id: 'allahuakbar', text: 'الله أكبر', target: 34 },
  { id: 'salla-alayhi', text: 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ', target: 100 },
  { id: 'salawat', text: 'اللهم صلِّ وسلم وبارك على نبينا محمد', target: 100 },
  {
    id: 'salawat-ibrahim',
    text: 'اللهم صلِّ على محمد وعلى آل محمد كما صليت على إبراهيم وعلى آل إبراهيم إنك حميد مجيد',
    target: 10,
  },
  { id: 'istighfar', text: 'أستغفر الله العظيم وأتوب إليه', target: 100 },
  {
    id: 'tahlil',
    text: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير',
    target: 100,
  },
];

interface TasbihViewProps {
  totalCount: number;
  onIncrementTotal: () => void;
  onResetTasbihSection?: () => void | Promise<void>;
  tasbihResetVersion?: number;
}

function playSoftChime(isCycleEnd: boolean) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isCycleEnd ? 660 : 440, ctx.currentTime);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (isCycleEnd ? 0.25 : 0.08));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (isCycleEnd ? 0.26 : 0.09));
  } catch {
    // ignore audio failure
  }
}

export const TasbihView: React.FC<TasbihViewProps> = ({
  totalCount,
  onIncrementTotal,
  onResetTasbihSection,
  tasbihResetVersion = 0,
}) => {
  const [presets, setPresets] = useState<TasbihPreset[]>(() => {
    try {
      const saved = localStorage.getItem('alhamdulillah_tasbih_presets');
      if (saved) {
        const parsed = JSON.parse(saved) as TasbihPreset[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((p) => p.id));
          const missingDefaults = DEFAULT_PRESETS.filter((p) => !existingIds.has(p.id));
          return missingDefaults.length > 0 ? [...parsed, ...missingDefaults] : parsed;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_PRESETS;
  });

  const [selectedId, setSelectedId] = useState<string>(presets[0].id);
  const [currentCount, setCurrentCount] = useState<number>(0);
  const [rounds, setRounds] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  // Custom dhikr form state
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customText, setCustomText] = useState('');
  const [customTarget, setCustomTarget] = useState(33);

  useEffect(() => {
    if (tasbihResetVersion === 0) return;
    setPresets(DEFAULT_PRESETS);
    setSelectedId(DEFAULT_PRESETS[0].id);
    setCurrentCount(0);
    setRounds(0);
    setShowCustomForm(false);
  }, [tasbihResetVersion]);

  const activePreset = presets.find((p) => p.id === selectedId) ?? presets[0];

  const handleTap = () => {
    const next = currentCount + 1;
    const completedRound = next >= activePreset.target;

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(completedRound ? [20, 40, 20] : 10);
    }
    if (soundEnabled) {
      playSoftChime(completedRound);
    }

    if (completedRound) {
      setCurrentCount(0);
      setRounds((r) => r + 1);
    } else {
      setCurrentCount(next);
    }
    onIncrementTotal();
  };

  const handleTapRef = useRef(handleTap);
  handleTapRef.current = handleTap;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'BUTTON'
      ) {
        e.preventDefault();
        handleTapRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customText.trim();
    if (!trimmed) return;
    const newPreset: TasbihPreset = {
      id: `custom-${Date.now()}`,
      text: trimmed,
      target: Math.max(1, Math.min(10000, customTarget || 33)),
    };
    const updated = [...presets, newPreset];
    setPresets(updated);
    try {
      localStorage.setItem('alhamdulillah_tasbih_presets', JSON.stringify(updated));
    } catch {
      // ignore
    }
    setSelectedId(newPreset.id);
    setCurrentCount(0);
    setRounds(0);
    setCustomText('');
    setShowCustomForm(false);
  };

  const handleDeleteCustomPreset = (id: string) => {
    const updated = presets.filter((p) => p.id !== id);
    setPresets(updated);
    try {
      localStorage.setItem('alhamdulillah_tasbih_presets', JSON.stringify(updated));
    } catch {
      // ignore
    }
    if (selectedId === id) {
      setSelectedId(updated[0]?.id ?? DEFAULT_PRESETS[0].id);
      setCurrentCount(0);
      setRounds(0);
    }
  };

  const progressRatio = activePreset.target > 0 ? currentCount / activePreset.target : 0;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <div className="space-y-6">
      {/* Clean Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF5A]/30 dark:border-[#D4AF5A]/25 pb-5">
        <div>
          <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-[#123A2E] dark:text-[#FBF7EE]">
            المسبحة الإلكترونية
          </h1>
          <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#C5D8D0] mt-1">
            اذكر الله في هدوء وطمأنينة · يمكنك الضغط على الدائرة أو مفتاح المسافة
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-xl border border-[#D4AF5A]/35 dark:border-[#D4AF5A]/30 bg-[#FAF6EE] dark:bg-[#0B2D24] text-xs font-medium text-[#123A2E] dark:text-[#FBF7EE] hover:bg-[#EFE7D5] dark:hover:bg-[#123A2E] transition-colors whitespace-nowrap shrink-0"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                <span>الصوت مفعّل</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-[#495E55] dark:text-[#93ACA1]" aria-hidden="true" />
                <span>الصوت صامت</span>
              </>
            )}
          </button>

          {onResetTasbihSection && (
            <InlineResetButton
              label="إعادة ضبط المسبحة"
              confirmLabel="تصفير الإجمالي والأذكار المضافة؟"
              onConfirmReset={onResetTasbihSection}
            />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Counter Canvas */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-6 sm:p-9 flex flex-col items-center text-center space-y-7">
          <p className="font-amiri text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed max-w-lg text-balance">
            {activePreset.text}
          </p>

          {/* Interactive SVG Ring Button */}
          <button
            type="button"
            onClick={handleTap}
            aria-label={`تسبيح: ${activePreset.text}`}
            className="relative w-60 h-60 rounded-full flex items-center justify-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B5D47]/40 active:scale-[0.97] transition-transform select-none cursor-pointer group"
          >
            <svg className="w-full h-full -rotate-90" viewBox="0 0 240 240" aria-hidden="true">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                strokeWidth="10"
                className="stroke-[#E3ECE7] dark:stroke-[#1A332A]"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="stroke-[#0B5D47] dark:stroke-[#2AD693] transition-all duration-150"
              />
            </svg>

            <div className="absolute inset-4 rounded-full bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] group-hover:bg-[#E6EFEA] dark:group-hover:bg-[#15221E] transition-colors flex flex-col items-center justify-center">
              <span className="text-5xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                {toArabicIndicDigits(currentCount)}
              </span>
              <span className="mt-1 text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                من {toArabicIndicDigits(activePreset.target)}
              </span>
            </div>
          </button>

          {/* Balanced Stats + Cycle Reset */}
          <div className="w-full pt-4 border-t border-[#D8E3DC] dark:border-[#1A332A] flex flex-wrap items-center justify-between gap-4">
            <div className="grid grid-cols-3 gap-3 sm:gap-5 flex-1 min-w-[220px]">
              <div className="rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] px-3 py-2.5 text-center">
                <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1] block">
                  الهدف الحالي
                </span>
                <span className="text-base sm:text-lg font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                  {toArabicIndicDigits(activePreset.target)}
                </span>
              </div>

              <div className="rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] px-3 py-2.5 text-center">
                <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1] block">
                  الدورات المكتملة
                </span>
                <span className="text-base sm:text-lg font-bold text-[#B78428] dark:text-[#E3BF73] tabular-nums">
                  {toArabicIndicDigits(rounds)}
                </span>
              </div>

              <div className="rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] px-3 py-2.5 text-center">
                <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1] block">
                  الإجمالي الكلي
                </span>
                <span className="text-base sm:text-lg font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                  {totalCount.toLocaleString('ar-EG')}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setCurrentCount(0);
                setRounds(0);
              }}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تصفير الدورة</span>
            </button>
          </div>
        </div>

        {/* Dhikr Selector & Custom Form */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              قائمة الأذكار ({toArabicIndicDigits(presets.length)})
            </h2>
            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>إضافة ذكر مخصص</span>
            </button>
          </div>

          {showCustomForm && (
            <form
              onSubmit={handleAddCustom}
              className="p-4 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] space-y-3"
            >
              <div className="space-y-1">
                <label htmlFor="custom-dhikr" className="text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  نص الذكر
                </label>
                <input
                  id="custom-dhikr"
                  type="text"
                  required
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="مثال: لا حول ولا قوة إلا بالله"
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="custom-target" className="text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  العدد المستهدف في الدورة
                </label>
                <input
                  id="custom-target"
                  type="number"
                  min={1}
                  max={10000}
                  value={customTarget}
                  onChange={(e) => setCustomTarget(Number(e.target.value))}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] text-sm text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 min-h-[40px] rounded-lg bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D] text-xs font-medium"
                >
                  حفظ وإضافة
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomForm(false)}
                  className="px-4 py-2 min-h-[40px] rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] text-xs font-medium text-[#495E55] dark:text-[#93ACA1]"
                >
                  إلغاء
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[#D8E3DC] dark:divide-[#1A332A] border-t border-[#D8E3DC] dark:border-[#1A332A] max-h-[380px] overflow-y-auto">
            {presets.map((preset) => {
              const isSelected = preset.id === activePreset.id;
              const isCustom = preset.id.startsWith('custom-');
              return (
                <div
                  key={preset.id}
                  className={`flex items-center justify-between gap-2 transition-colors ${
                    isSelected
                      ? 'bg-[#0B5D47]/8 dark:bg-[#2AD693]/10'
                      : 'hover:bg-[#F2F6F4] dark:hover:bg-[#132B23]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(preset.id);
                      setCurrentCount(0);
                      setRounds(0);
                    }}
                    className={`flex-1 py-3.5 px-3 min-h-[52px] flex items-center justify-between gap-3 text-right ${
                      isSelected
                        ? 'text-[#0B5D47] dark:text-[#2AD693]'
                        : 'text-[#0E1D17] dark:text-[#EDF5F1]'
                    }`}
                  >
                    <span className="font-amiri text-lg font-bold leading-snug">{preset.text}</span>
                    <span className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums whitespace-nowrap shrink-0">
                      {toArabicIndicDigits(preset.target)} مرة
                    </span>
                  </button>

                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomPreset(preset.id)}
                      aria-label={`حذف ${preset.text}`}
                      className="ml-2 w-9 h-9 rounded-lg flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] hover:text-red-700 dark:hover:text-red-400 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
