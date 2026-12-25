import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Clock3, Compass } from 'lucide-react';

interface OpeningSanctuarySplashProps {
  visible: boolean;
  nextPrayerNameAr: string;
  nextPrayerFormattedTime: string;
  hijriDate: string;
  cityNameAr: string;
  onDismiss: () => void;
}

export const OpeningSanctuarySplash: React.FC<OpeningSanctuarySplashProps> = ({
  visible,
  nextPrayerNameAr,
  nextPrayerFormattedTime,
  hijriDate,
  cityNameAr,
  onDismiss,
}) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="opening-sanctuary-splash"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-between overflow-hidden bg-[#021D17] text-[#FBF7EE] px-5 py-8 sm:py-12 select-none"
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="شاشة الترحيب بتطبيق الحمدلله"
        >
          {/* Royal Emerald Sanctuary Artwork Backdrop */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
            <img
              src="/assets/aistudio/IMG-20261211-WA9849_f5a1b1d8.jpg"
              alt=""
              loading="eager"
              decoding="async"
              fetchPriority="low"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center opacity-40 scale-105"
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(212,175,90,0.20)_0%,rgba(4,44,36,0.72)_42%,rgba(2,24,19,0.96)_100%)]" />
          </div>

          {/* Rotating 8-Point Golden Geometric Filigree */}
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
          >
            <svg
              viewBox="0 0 400 400"
              className="w-[460px] h-[460px] sm:w-[620px] sm:h-[620px] text-[#D4AF5A] opacity-[0.14] alhamdulillah-geo-spin"
              fill="none"
            >
              <circle cx="200" cy="200" r="186" stroke="currentColor" strokeWidth="0.8" strokeDasharray="4 6" />
              <circle cx="200" cy="200" r="154" stroke="currentColor" strokeWidth="0.9" />
              <rect x="64" y="64" width="272" height="272" stroke="currentColor" strokeWidth="1" />
              <rect
                x="64"
                y="64"
                width="272"
                height="272"
                stroke="currentColor"
                strokeWidth="1"
                transform="rotate(45 200 200)"
              />
              <polygon
                points="200,24 246,154 376,200 246,246 200,376 154,246 24,200 154,154"
                stroke="currentColor"
                strokeWidth="0.9"
              />
            </svg>
          </div>

          {/* Top subtle emblem header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="relative z-10 flex items-center gap-2 text-xs font-medium tracking-wide text-[#E7C97E]/90"
          >
            <Compass className="w-3.5 h-3.5 text-[#D4AF5A]" aria-hidden="true" />
            <span>{hijriDate}</span>
            <span aria-hidden="true" className="text-[#D4AF5A]/60">·</span>
            <span>{cityNameAr}</span>
          </motion.div>

          {/* Center Hero Medallion & Calligraphy */}
          <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full my-auto py-4">
            {/* Luminous Medallion */}
            <motion.div
              initial={{ opacity: 0, scale: 0.78 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="relative mb-6"
            >
              <div
                aria-hidden="true"
                className="absolute -inset-5 rounded-full bg-[radial-gradient(circle,rgba(231,201,126,0.36)_0%,rgba(212,175,90,0)_72%)] blur-xl"
              />
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl p-1 bg-gradient-to-br from-[#F4DF9F] via-[#D4AF5A] to-[#8F6B24] shadow-[0_14px_45px_rgba(0,0,0,0.55)]">
                <div className="w-full h-full rounded-[20px] overflow-hidden bg-[#042C24] flex items-center justify-center border border-[#F4DF9F]/25">
                  <img
                    src="/pwa-192x192.png"
                    alt="شعار تطبيق الحمدلله"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </motion.div>

            {/* Brand Arabic Title */}
            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="font-amiri text-5xl sm:text-6xl font-bold leading-tight bg-gradient-to-b from-[#FFF3CD] via-[#E7C97E] to-[#C89D42] bg-clip-text text-transparent drop-shadow-[0_4px_20px_rgba(0,0,0,0.45)]"
            >
              الحمدلله
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24 }}
              className="mt-1.5 text-sm sm:text-base font-medium text-[#D6E6DF]/90 tracking-wide"
            >
              Alhamdulillah · رفيق المسلم اليومي
            </motion.p>

            {/* Quranic Verse */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.34 }}
              className="font-uthmani mt-5 text-lg sm:text-xl text-[#F5E7C3]/95 leading-relaxed"
            >
              ﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾
            </motion.p>

            {/* Live Next Prayer Glass Strip */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.42 }}
              className="mt-6 w-full max-w-xs rounded-2xl border border-[#D4AF5A]/30 bg-[#05332A]/75 backdrop-blur-md px-4 py-3 flex items-center justify-between gap-3 shadow-lg shadow-black/30"
            >
              <div className="flex items-center gap-2 text-xs text-[#C6DCD3]">
                <Clock3 className="w-4 h-4 text-[#E7C97E] shrink-0" aria-hidden="true" />
                <span>الصلاة القادمة</span>
              </div>
              <div className="flex items-center gap-2 text-sm font-bold text-[#FFF3CD] tabular-nums">
                <span>{nextPrayerNameAr}</span>
                <span aria-hidden="true" className="text-[#D4AF5A]/70">·</span>
                <span className="text-[#E7C97E]">{nextPrayerFormattedTime}</span>
              </div>
            </motion.div>
          </div>

          {/* Bottom Progress Sweep & Skip Trigger */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="relative z-10 w-full max-w-xs flex flex-col items-center gap-4"
          >
            <div
              aria-hidden="true"
              className="w-full h-1 rounded-full bg-[#D4AF5A]/20 overflow-hidden"
            >
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full origin-right rounded-full bg-gradient-to-l from-[#FFF2C6] via-[#E7C97E] to-[#B98B32]"
              />
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[44px] px-6 py-2 rounded-xl border border-[#D4AF5A]/35 bg-[#063A30]/80 hover:bg-[#08493D] text-xs sm:text-sm font-semibold text-[#F5E7C3] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>دخول مباشر</span>
              <ArrowLeft className="w-4 h-4 text-[#E7C97E]" aria-hidden="true" />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
