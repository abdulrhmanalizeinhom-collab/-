import React, { useEffect, useState } from 'react';
import { AlertTriangle, Cloud, RotateCcw, X } from 'lucide-react';
import { RESET_SECTIONS_META, getLocalResetCounts } from '../utils/appReset';
import { toArabicIndicDigits } from '../data/quranData';

interface FullResetBottomSheetProps {
  open: boolean;
  onClose: () => void;
  onConfirmFullReset: () => Promise<void>;
}

/**
 * Safety bottom sheet for Full Device Reset — explicitly confirms that
 * Firestore cloud backups and published community reviews remain untouched.
 */
export const FullResetBottomSheet: React.FC<FullResetBottomSheetProps> = ({
  open,
  onClose,
  onConfirmFullReset,
}) => {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const counts = getLocalResetCounts();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="full-reset-sheet-title"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] p-5 sm:p-6 space-y-5 max-h-[88vh] overflow-y-auto"
      >
        {/* Drag handle affordance on mobile */}
        <div className="w-10 h-1.5 rounded-full bg-[#C4D4CA] dark:bg-[#254439] mx-auto sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="full-reset-sheet-title"
                className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
              >
                إعادة ضبط التطبيق بالكامل (على هذا الجهاز فقط)
              </h2>
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                سيتم إرجاع كل الإعدادات والعدادات والعلامات إلى الوضع الافتراضي النظيف
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-10 h-10 rounded-xl border border-[#D8E3DC] dark:border-[#254439] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Cloud Protection Notice */}
        <div className="rounded-2xl border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 p-3.5 flex items-start gap-2.5">
          <Cloud className="w-5 h-5 text-[#0B5D47] dark:text-[#2AD693] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs text-[#0B5D47] dark:text-[#2AD693] leading-relaxed font-medium">
            بيانات حسابك السحابي وتقييماتك المنشورة ستظل محفوظة بأمان ولن تُحذف؛ هذا الإجراء يصفّر البيانات المحلية على جهازك فقط.
          </p>
        </div>

        {/* Per-Section Breakdown of Local Data */}
        <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 space-y-2">
          <p className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] pb-1 border-b border-[#D8E3DC] dark:border-[#1A332A]">
            ملخص الأقسام التي ستُعاد لضبط المصنع ({toArabicIndicDigits(counts.all)} سجل محلي):
          </p>
          <ul className="space-y-1.5 text-xs">
            {RESET_SECTIONS_META.map((sec) => (
              <li
                key={sec.id}
                className="flex items-center justify-between gap-2 text-[#495E55] dark:text-[#93ACA1]"
              >
                <span>{sec.title}</span>
                <span className="font-semibold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                  {counts[sec.id] > 0
                    ? `${toArabicIndicDigits(counts[sec.id])} عنصر محفوظ`
                    : 'الوضع الافتراضي'}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirmFullReset();
                onClose();
              } finally {
                setBusy(false);
              }
            }}
            className="flex-1 min-h-[48px] px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{busy ? 'جاري إعادة الضبط...' : 'نعم، إعادة ضبط التطبيق بالكامل'}</span>
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-[48px] px-5 py-2.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs sm:text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1] whitespace-nowrap"
          >
            تراجع وإبقاء البيانات
          </button>
        </div>
      </div>
    </div>
  );
};
