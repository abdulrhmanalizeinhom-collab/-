import React, { useEffect } from 'react';
import { Check, Sparkles, Square, X } from 'lucide-react';
import type { SalawatPhrase } from '../data/salawatData';

interface SalawatReminderBannerProps {
  reminder: SalawatPhrase | null;
  todaySalawatCount: number;
  salawatAudioPlaying?: boolean;
  onStopSalawatAudio?: () => void;
  onAcknowledgeSalawat: () => void;
  onDismiss: () => void;
}

export const SalawatReminderBanner: React.FC<SalawatReminderBannerProps> = ({
  reminder,
  todaySalawatCount,
  salawatAudioPlaying,
  onStopSalawatAudio,
  onAcknowledgeSalawat,
  onDismiss,
}) => {
  useEffect(() => {
    if (!reminder) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reminder, onDismiss]);

  if (!reminder) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="fullscreen-dhikr-phrase"
      className="fixed inset-0 z-[95] min-h-[100dvh] w-full bg-gradient-to-b from-[#042A22]/98 via-[#031F19]/98 to-[#021511]/99 text-white backdrop-blur-xl flex flex-col justify-between p-5 sm:p-8 overflow-y-auto"
    >
      {/* Top Bar */}
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-2xl bg-[#D4AF5A]/20 border border-[#D4AF5A]/45 text-[#F5D996] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[#F5D996] truncate">
              {reminder.title || 'تذكير بذكر الله والصلاة على النبي ﷺ'}
            </p>
            {todaySalawatCount > 0 && (
              <p className="text-[11px] sm:text-xs text-[#BFD3CB] tabular-nums">
                أتممت اليوم {todaySalawatCount.toLocaleString('ar-EG')} ذكراً
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {salawatAudioPlaying && onStopSalawatAudio && (
            <button
              type="button"
              onClick={onStopSalawatAudio}
              className="min-h-[42px] px-3 py-1.5 rounded-xl bg-red-600/90 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>إيقاف الصوت</span>
            </button>
          )}

          <button
            type="button"
            onClick={onDismiss}
            aria-label="إغلاق شاشة الذكر"
            className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-2xl border border-white/20 bg-white/8 hover:bg-white/15 flex items-center justify-center text-white/85 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Centerpiece: Full-Screen Dhikr Phrase & Virtue */}
      <div className="max-w-3xl w-full mx-auto my-auto py-8 px-2 flex flex-col items-center justify-center text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-[#D4AF5A]/30 to-[#0B5D47]/40 border border-[#D4AF5A]/50 flex items-center justify-center text-[#F5D996] shadow-lg shadow-black/30">
          <Sparkles className="w-8 h-8" aria-hidden="true" />
        </div>

        <blockquote
          id="fullscreen-dhikr-phrase"
          className="font-amiri text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.75] text-white"
        >
          {reminder.phrase}
        </blockquote>

        {reminder.virtue && (
          <p className="max-w-xl text-sm sm:text-lg text-[#F5D996]/90 leading-relaxed">
            {reminder.virtue}
          </p>
        )}
      </div>

      {/* Bottom Action: Prominent "تم" Button */}
      <div className="max-w-md w-full mx-auto pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] space-y-2.5 text-center">
        <button
          type="button"
          onClick={onAcknowledgeSalawat}
          className="w-full min-h-[58px] px-8 py-3.5 rounded-2xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#04221B] text-xl font-bold inline-flex items-center justify-center gap-2.5 shadow-2xl shadow-black/50 transition-transform active:scale-[0.98]"
        >
          <Check className="w-6 h-6 stroke-[2.5]" aria-hidden="true" />
          <span>تم</span>
        </button>

        <p className="text-[11px] sm:text-xs text-[#A9C2B7]">
          اضغط «تم» لتسجيل الذكر وإغلاق التذكير (+١ في سجل اليوم)
        </p>
      </div>
    </div>
  );
};
