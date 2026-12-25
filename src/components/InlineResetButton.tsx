import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';

interface InlineResetButtonProps {
  label?: string;
  confirmLabel?: string;
  doneLabel?: string;
  onConfirmReset: () => void | Promise<void>;
  size?: 'sm' | 'md';
  variant?: 'subtle' | 'danger';
  className?: string;
}

/**
 * Frictionless two-step inline confirmation button:
 * First tap expands inline Confirm / Cancel controls for 6 seconds—never interrupts with browser alerts.
 */
export const InlineResetButton: React.FC<InlineResetButtonProps> = ({
  label = 'إعادة ضبط القسم',
  confirmLabel = 'تأكيد المسح؟',
  doneLabel = 'تمت إعادة الضبط',
  onConfirmReset,
  size = 'sm',
  variant = 'subtle',
  className = '',
}) => {
  const [phase, setPhase] = useState<'idle' | 'confirming' | 'done'>('idle');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (phase !== 'confirming') return;
    const timer = window.setTimeout(() => setPhase('idle'), 6000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'done') return;
    const timer = window.setTimeout(() => setPhase('idle'), 2600);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const minHeightClass = size === 'md' ? 'min-h-[44px]' : 'min-h-[40px]';

  if (phase === 'done') {
    return (
      <span
        className={`${minHeightClass} px-3.5 py-1.5 rounded-xl border border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${className}`}
      >
        <Check className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{doneLabel}</span>
      </span>
    );
  }

  if (phase === 'confirming') {
    return (
      <div
        className={`inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl border border-red-300 dark:border-red-800/70 bg-red-50/90 dark:bg-red-950/35 ${className}`}
      >
        <span className="px-2 text-[11px] font-bold text-red-800 dark:text-red-200 whitespace-nowrap">
          {confirmLabel}
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirmReset();
              setPhase('done');
            } finally {
              setBusy(false);
            }
          }}
          className="min-h-[34px] px-3 py-1 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {busy ? 'جاري المسح...' : 'نعم، تأكيد'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setPhase('idle')}
          aria-label="تراجع عن إعادة الضبط"
          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#495E55] dark:text-[#93ACA1] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
          <span>تراجع</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPhase('confirming')}
      className={`${minHeightClass} px-3.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
        variant === 'danger'
          ? 'border-red-300 dark:border-red-800/70 bg-red-50/80 dark:bg-red-950/25 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/45'
          : 'border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1] hover:text-red-700 dark:hover:text-red-300 hover:border-red-300 dark:hover:border-red-800/60'
      } ${className}`}
    >
      <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
};
