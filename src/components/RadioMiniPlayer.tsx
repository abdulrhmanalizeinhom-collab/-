import React from 'react';
import { Loader2, Pause, Play, Radio, SkipBack, WifiOff, X } from 'lucide-react';
import type { RadioMode } from '../data/radioData';

interface RadioMiniPlayerProps {
  visible: boolean;
  mode: RadioMode;
  isPlaying: boolean;
  isLoading: boolean;
  isOnline: boolean;
  title: string;
  subtitle: string;
  isCachedOfflineTrack: boolean;
  onTogglePlay: () => void;
  onNext?: () => void;
  onOpenRadio: () => void;
  onClose: () => void;
}

export const RadioMiniPlayer: React.FC<RadioMiniPlayerProps> = ({
  visible,
  mode,
  isPlaying,
  isLoading,
  isOnline,
  title,
  subtitle,
  isCachedOfflineTrack,
  onTogglePlay,
  onNext,
  onOpenRadio,
  onClose,
}) => {
  if (!visible) return null;

  return (
    <aside
      aria-label="مشغل راديو القرآن الكريم المصغر"
      className="fixed bottom-[74px] md:bottom-5 left-3 right-3 md:left-6 md:right-auto md:w-[408px] z-40 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-white/95 dark:bg-[#0D1E18]/95 backdrop-blur-md shadow-lg px-3.5 py-2 flex items-center justify-between gap-2.5"
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'إيقاف الراديو مؤقتاً' : 'تشغيل الراديو'}
          className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] flex items-center justify-center shrink-0 transition-colors"
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
          ) : isPlaying ? (
            <Pause className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Play className="w-5 h-5" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenRadio}
          className="min-w-0 flex-1 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5D47] rounded-lg px-1 py-0.5"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Radio className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
            <span className="font-amiri text-base font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
              {title}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#495E55] dark:text-[#93ACA1] truncate">
            {!isOnline && (
              <WifiOff className="w-3 h-3 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{subtitle}</span>
            {mode === 'continuous' && isCachedOfflineTrack && (
              <span className="text-[#0B5D47] dark:text-[#2AD693] shrink-0">· بدون نت</span>
            )}
          </div>
        </button>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {mode === 'continuous' && onNext && (
          <button
            type="button"
            onClick={onNext}
            aria-label="السورة التالية"
            title="السورة التالية"
            className="w-10 h-10 min-h-[44px] min-w-[40px] rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:bg-[#E6EFEA] dark:hover:bg-[#132B23] text-[#0E1D17] dark:text-[#EDF5F1] flex items-center justify-center transition-colors"
          >
            <SkipBack className="w-4 h-4" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق مشغل الراديو"
          title="إغلاق المشغل"
          className="w-10 h-10 min-h-[44px] min-w-[40px] rounded-xl text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1] hover:bg-[#F2F6F4] dark:hover:bg-[#132B23] flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
