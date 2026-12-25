import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BellRing,
  Check,
  CheckCircle2,
  Loader2,
  LocateFixed,
  Mail,
  MapPin,
  ShieldCheck,
  Smartphone,
  Volume2,
  X,
} from 'lucide-react';
import type { CityLocation } from '../utils/prayerTimes';
import { isRunningInIframe, isRunningStandalone } from '../utils/prayerNotifications';

interface FirstOpenSetupModalProps {
  open: boolean;
  user: User | null;
  authReady: boolean;
  preferredName: string;
  onChangePreferredName: (name: string) => void;
  city: CityLocation;
  locationConfirmed: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
  webPushReady: boolean;
  audioAndTimesEnabled: boolean;
  onSignIn: () => Promise<void>;
  onRequestNotifications: () => Promise<NotificationPermission | 'unsupported'>;
  onRequestLocation: () => Promise<boolean>;
  onEnableAudioAndTimes: () => Promise<void>;
  onEnableAll: () => Promise<void>;
  onDismiss: () => void;
}

export const FirstOpenSetupModal: React.FC<FirstOpenSetupModalProps> = ({
  open,
  user,
  authReady,
  preferredName,
  onChangePreferredName,
  city,
  locationConfirmed,
  notificationPermission,
  webPushReady,
  audioAndTimesEnabled,
  onSignIn,
  onRequestNotifications,
  onRequestLocation,
  onEnableAudioAndTimes,
  onEnableAll,
  onDismiss,
}) => {
  const [busySignIn, setBusySignIn] = useState(false);
  const [busyAll, setBusyAll] = useState(false);
  const [busyNotif, setBusyNotif] = useState(false);
  const [busyLoc, setBusyLoc] = useState(false);
  const [busyAudio, setBusyAudio] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  const inIframe = isRunningInIframe();
  const isStandalone = isRunningStandalone();
  const notifGranted = notificationPermission === 'granted';

  const handleOnlySignIn = async () => {
    setBusySignIn(true);
    setFeedback(null);
    try {
      await onSignIn();
      setFeedback('تم تسجيل الدخول بحساب البريد الإلكتروني وحفظ عباداتك تلقائياً.');
    } finally {
      setBusySignIn(false);
    }
  };

  const handleOneTapAll = async () => {
    setBusyAll(true);
    setFeedback(null);
    try {
      await onEnableAll();
      setFeedback('تم ضبط الإشعارات والموقع والأوقات والأصوات بنجاح.');
      setTimeout(() => {
        onDismiss();
      }, 650);
    } finally {
      setBusyAll(false);
    }
  };

  const handleOnlyNotif = async () => {
    setBusyNotif(true);
    setFeedback(null);
    try {
      const res = await onRequestNotifications();
      if (res === 'denied') {
        setFeedback('الإشعارات محظورة من المتصفح — يمكنك السماح بها من رمز القفل بجانب الرابط.');
      } else if (res === 'granted') {
        setFeedback('تم تفعيل الإشعارات والتنبيهات الخلفية بنجاح.');
      }
    } finally {
      setBusyNotif(false);
    }
  };

  const handleOnlyLoc = async () => {
    setBusyLoc(true);
    setFeedback(null);
    try {
      const ok = await onRequestLocation();
      setFeedback(
        ok
          ? 'تم تحديد موقعك الجغرافي وضبط مواقيت الصلاة بدقة.'
          : 'تعذر الوصول للموقع التلقائي، تم اعتماد التوقيت التلقائي ويمكنك اختيار بلدك من قسم المواقيت.'
      );
    } finally {
      setBusyLoc(false);
    }
  };

  const handleOnlyAudio = async () => {
    setBusyAudio(true);
    setFeedback(null);
    try {
      await onEnableAudioAndTimes();
      setFeedback('تم تفعيل أصوات الأذان والأذكار وتوقيتات التذكير بنجاح.');
    } finally {
      setBusyAudio(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-open-setup-title"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#052B23] border border-[#D8E3DC] dark:border-[#D4AF5A]/30 shadow-2xl">
        {/* Top Mobile Drag Indicator */}
        <div className="sm:hidden pt-2.5 flex justify-center">
          <span className="w-10 h-1.5 rounded-full bg-[#C4D4CA] dark:bg-[#D4AF5A]/35" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-4 sm:px-6 sm:pt-6 border-b border-[#D8E3DC] dark:border-[#D4AF5A]/20 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="شعار تطبيق الحمدلله"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-2xl object-cover border border-[#B78428]/40 dark:border-[#D4AF5A]/50 shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <h2
                id="first-open-setup-title"
                className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
              >
                أهلاً بك في تطبيق «الحمدلله»
              </h2>
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
                سجّل ببريدك الإلكتروني لحفظ عباداتك، وفعّل الإشعارات والموقع والأذان من هنا
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="إغلاق نافذة الإعداد السريع"
            className="w-10 h-10 min-h-[44px] min-w-[44px] rounded-xl border border-[#D8E3DC] dark:border-[#D4AF5A]/25 flex items-center justify-center text-[#495E55] dark:text-[#BFD3CB] hover:text-[#0E1D17] dark:hover:text-[#FBF7EE] shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Personal Name + 4 Core Setup Items */}
        <div className="p-4 sm:p-6 space-y-3">
          {/* 0. Personal Name for Guests & Signed-In Users */}
          <div className="rounded-2xl border border-[#D4AF5A]/45 bg-[#FAF6EE] dark:bg-[#04231C] p-3.5 sm:p-4">
            <label
              htmlFor="first-open-preferred-name"
              className="block text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] mb-1"
            >
              اكتب اسمك ليظهر في الترحيب والإشعارات (حتى بدون تسجيل حساب)
            </label>
            <input
              id="first-open-preferred-name"
              type="text"
              maxLength={40}
              value={preferredName}
              onChange={(e) => onChangePreferredName(e.target.value.slice(0, 40))}
              placeholder="اكتب اسمك هنا..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#052B23] text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1] focus:outline-none focus:border-[#0B5D47] dark:focus:border-[#E7C97E]"
            />
          </div>

          {/* 1. Google / Email Sign-In */}
          <div className="rounded-2xl border border-[#0B5D47]/35 dark:border-[#D4AF5A]/35 bg-[#0B5D47]/6 dark:bg-[#04231C] p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  user
                    ? 'bg-[#0B5D47] text-white dark:bg-[#D4AF5A] dark:text-[#03231C]'
                    : 'bg-[#0B5D47]/15 dark:bg-[#D4AF5A]/20 text-[#0B5D47] dark:text-[#E7C97E]'
                }`}
              >
                <Mail className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  ١. تسجيل البريد الإلكتروني (حسابك)
                </p>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed truncate">
                  {user
                    ? `مسجّل بـ: ${user.email || user.displayName || 'حسابك السحابي'} ✓`
                    : 'سجّل ببريدك في جوجل لحفظ ختمتك وأذكارك ومزامنتها'}
                </p>
              </div>
            </div>

            {user ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B5D47] dark:text-[#E7C97E] shrink-0">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>مسجّل</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={!authReady || busySignIn || busyAll}
                onClick={handleOnlySignIn}
                className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-white dark:text-[#03231C] text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {busySignIn ? 'جاري...' : 'تسجيل إيميل'}
              </button>
            )}
          </div>

          {/* 2. Notifications + Background Web Push */}
          <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4] dark:bg-[#04231C] p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  notifGranted
                    ? 'bg-[#0B5D47] text-white dark:bg-[#D4AF5A] dark:text-[#03231C]'
                    : 'bg-[#0B5D47]/12 dark:bg-[#D4AF5A]/15 text-[#0B5D47] dark:text-[#E7C97E]'
                }`}
              >
                <BellRing className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  ٢. الإشعارات والتنبيهات الخلفية
                </p>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
                  {notifGranted
                    ? webPushReady
                      ? 'مفعّلة ومربوطة بالخلفية للشاشة المغلقة ✓'
                      : 'تم السماح بالإشعارات ✓'
                    : notificationPermission === 'denied'
                    ? 'محظورة من المتصفح (اسمح بها من رمز القفل)'
                    : 'لتنبيهك بمواقيت الصلاة والأذكار حتى لو التطبيق مغلق'}
                </p>
              </div>
            </div>

            {notifGranted ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B5D47] dark:text-[#E7C97E] shrink-0">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>مفعّل</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={busyNotif || busyAll || notificationPermission === 'unsupported'}
                onClick={handleOnlyNotif}
                className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-white dark:text-[#03231C] text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {busyNotif ? '...' : 'تفعيل'}
              </button>
            )}
          </div>

          {/* 3. Location (GPS) */}
          <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4] dark:bg-[#04231C] p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  locationConfirmed
                    ? 'bg-[#0B5D47] text-white dark:bg-[#D4AF5A] dark:text-[#03231C]'
                    : 'bg-[#B78428]/15 dark:bg-[#D4AF5A]/15 text-[#B78428] dark:text-[#E7C97E]'
                }`}
              >
                <MapPin className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  ٣. تحديد الموقع الجغرافي
                </p>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed truncate">
                  {locationConfirmed
                    ? `تم التحديد: ${city.nameAr} — ${city.countryAr} ✓`
                    : `الافتراضي: ${city.nameAr} · اضغط لضبط موقعك الدقيق`}
                </p>
              </div>
            </div>

            {locationConfirmed ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B5D47] dark:text-[#E7C97E] shrink-0">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>محدّد</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={busyLoc || busyAll}
                onClick={handleOnlyLoc}
                className="min-h-[42px] px-3.5 py-1.5 rounded-xl border border-[#B78428]/45 dark:border-[#D4AF5A]/45 bg-white dark:bg-[#052B23] text-[#B78428] dark:text-[#E7C97E] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{busyLoc ? 'جاري...' : 'تحديد'}</span>
              </button>
            )}
          </div>

          {/* 4. Prayer Times, Adhan Sounds & Daily Schedules */}
          <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4] dark:bg-[#04231C] p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  audioAndTimesEnabled
                    ? 'bg-[#0B5D47] text-white dark:bg-[#D4AF5A] dark:text-[#03231C]'
                    : 'bg-emerald-700/12 dark:bg-[#D4AF5A]/15 text-emerald-700 dark:text-[#E7C97E]'
                }`}
              >
                <Volume2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  ٤. الأوقات والأصوات والتنبيهات
                </p>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
                  {audioAndTimesEnabled
                    ? 'الأذان الخاشع والذكر بالصوت الرجالي نشطان ✓'
                    : 'تجهيز صوت الأذان وتنبيهات الصلوات والأذكار والورد'}
                </p>
              </div>
            </div>

            {audioAndTimesEnabled ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B5D47] dark:text-[#E7C97E] shrink-0">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>نشط</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={busyAudio || busyAll}
                onClick={handleOnlyAudio}
                className="min-h-[42px] px-3.5 py-1.5 rounded-xl border border-[#0B5D47]/40 dark:border-[#D4AF5A]/45 bg-white dark:bg-[#052B23] text-[#0B5D47] dark:text-[#E7C97E] text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {busyAudio ? '...' : 'تشغيل'}
              </button>
            )}
          </div>

          {/* Lock-Screen / Standalone Phone Guidance */}
          {(inIframe || !isStandalone) && (
            <div className="rounded-2xl border border-amber-300/70 dark:border-amber-700/50 bg-amber-50/75 dark:bg-amber-950/25 px-3.5 py-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <Smartphone className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <span>
                {inIframe
                  ? 'ملاحظة: لتصلك الإشعارات والهاتف مغلق أو مقفل الشاشة، افتح التطبيق مباشرة في متصفح الهاتف (خارج المعاينة) ثم ثبّته على الشاشة الرئيسية.'
                  : 'لضمان استمرار تنبيهات الأذان حتى عند إغلاق الهاتف أو التطبيق، يُنصح بتثبيت التطبيق على الشاشة الرئيسية واستثنائه من توفير البطارية.'}
              </span>
            </div>
          )}

          {feedback && (
            <div className="rounded-xl border border-[#0B5D47]/30 bg-[#0B5D47]/10 dark:border-[#2AD693]/30 dark:bg-[#2AD693]/10 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693]">
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{feedback}</span>
            </div>
          )}
        </div>

        {/* Bottom CTA Bar */}
        <div className="px-4 py-4 sm:px-6 border-t border-[#D8E3DC] dark:border-[#D4AF5A]/20 bg-[#F2F6F4] dark:bg-[#04231C] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            disabled={busyAll}
            onClick={handleOneTapAll}
            className="flex-1 min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-gradient-to-l dark:from-[#E7C97E] dark:to-[#C89D42] dark:hover:opacity-95 text-white dark:text-[#03231C] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {busyAll ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span>جاري تفعيل الإشعارات والموقع...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>تفعيل الكل والبدء</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[46px] px-4 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#D4AF5A]/25 bg-white dark:bg-[#052B23] text-xs font-semibold text-[#495E55] dark:text-[#BFD3CB] hover:text-[#0E1D17] dark:hover:text-[#FBF7EE] whitespace-nowrap"
          >
            لاحقاً
          </button>
        </div>
      </div>
    </div>
  );
};
