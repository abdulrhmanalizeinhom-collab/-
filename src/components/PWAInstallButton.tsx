import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  MessageCircle,
  QrCode,
  RefreshCw,
  Share2,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  RECOMMENDED_FIREBASE_SITE_URL,
  buildShareInviteText,
  copyTextToClipboard,
  fetchLatestServerBuildVersion,
  getCachedServerBuildVersion,
  isAiStudioDevPreview,
  performSafeManualUpdate,
  resolvePublicAppUrl,
  resolveVersionedShareUrl,
} from '../utils/publicAppUrl';

function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export const InstallDeviceModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const publicUrl = useMemo(() => resolvePublicAppUrl().replace(/\/+$/, ''), []);
  const inIframe = useMemo(() => isRunningInIframe(), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    QRCode.toDataURL(publicUrl, {
      width: 360,
      margin: 2,
      color: { dark: '#0B5D47', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, publicUrl]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-guide-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] p-5 sm:p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/IMG-20261210-WA1328_0cb28bae.jpg"
              alt="أيقونة تطبيق الحمدلله"
              className="w-12 h-12 rounded-2xl object-cover object-center border border-[#B78428]/40 shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <h2
                id="install-guide-title"
                className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
              >
                تثبيت تطبيق «الحمدلله» على جهازك
              </h2>
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-1">
                يعمل كتطبيق مستقل على الهاتف أو الكمبيوتر ١٠٠٪ بدون إنترنت ويتحدث تلقائياً مع كل تطوير
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 min-h-[44px] min-w-[44px] rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {isInstallable && !isInstalled && (
          <button
            type="button"
            onClick={async () => {
              const ok = await install();
              if (ok) onClose();
            }}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-sm font-bold inline-flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>اضغط هنا للتثبيت الفوري الآن</span>
          </button>
        )}

        {inIframe && (
          <div className="rounded-2xl border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 p-4 space-y-2.5">
            <p className="text-xs font-bold text-[#0B5D47] dark:text-[#2AD693]">
              الخطوة الأهم للتنزيل من داخل المعاينة:
            </p>
            <p className="text-xs text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
              المتصفح لا يُظهر زر التثبيت داخل نافذة المعاينة المضمنة؛ افتح الرابط المباشر في تبويب مستقل ليظهر لك زر «تثبيت التطبيق» فوراً:
            </p>
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              <span>افتح الرابط المستقل المحدّث في المتصفح</span>
            </a>
          </div>
        )}

        {qrDataUrl && (
          <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 flex flex-col sm:flex-row items-center gap-4">
            <img
              src={qrDataUrl}
              alt="رمز QR لفتح وتثبيت تطبيق الحمدلله على الهاتف"
              className="w-28 h-28 rounded-xl bg-white p-1.5 border border-[#D8E3DC] shrink-0"
            />
            <div className="space-y-1.5 text-center sm:text-right">
              <p className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                التثبيت السريع على هاتفك بالكاميرا
              </p>
              <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                امسح رمز QR بكاميرا هاتفك ليفتح أحدث تحديث للتطبيق مباشرة ثم ثبّته على الشاشة الرئيسية.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-3 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4">
          <p className="text-xs font-bold text-[#B78428] dark:text-[#E3BF73] flex items-center gap-1.5">
            <Smartphone className="w-4 h-4" aria-hidden="true" />
            <span>{isIOS ? 'طريقة التثبيت على iPhone / iPad (Safari):' : 'طريقة التثبيت اليدوي على جهازك:'}</span>
          </p>

          {isIOS ? (
            <ol className="space-y-2 text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed list-decimal list-inside">
              <li>افتح الرابط المستقل في متصفح <strong>Safari</strong>.</li>
              <li>اضغط على زر <strong>المشاركة (Share)</strong> بالأسفل.</li>
              <li>اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong> ثم <strong>إضافة</strong>.</li>
            </ol>
          ) : (
            <ol className="space-y-2 text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed list-decimal list-inside">
              <li>على أندرويد (Chrome): افتح قائمة المتصفح (⋮) واختر <strong>تثبيت التطبيق</strong> أو <strong>الإضافة إلى الشاشة الرئيسية</strong>.</li>
              <li>على الكمبيوتر (Chrome / Edge): اضغط على أيقونة التثبيت في شريط العنوان بالأعلى واختر <strong>Install</strong>.</li>
            </ol>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#0B5D47]"
        >
          حسناً
        </button>
      </div>
    </div>
  );
};

export const InstallAppButton: React.FC<{
  variant?: 'compact' | 'prominent';
  className?: string;
}> = ({ variant = 'compact', className = '' }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setGuideOpen(true);
    } else {
      setGuideOpen(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`${
          variant === 'prominent'
            ? 'inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs font-semibold transition-colors whitespace-nowrap shrink-0'
        } ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>تثبيت على الجهاز</span>
      </button>

      <InstallDeviceModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </>
  );
};

export const ShareAppAction: React.FC<{
  variant?: 'compact' | 'prominent';
  labelOverride?: string;
  className?: string;
}> = ({ variant = 'compact', labelOverride, className = '' }) => {
  const [shareOpen, setShareOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'share' | 'hosting'>('share');
  const [copiedType, setCopiedType] = useState<'link' | 'msg' | 'cmd' | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [liveVersion, setLiveVersion] = useState<string | null>(() => getCachedServerBuildVersion());
  const [useFreshUpdateParam, setUseFreshUpdateParam] = useState(true);
  const [refreshingVersion, setRefreshingVersion] = useState(false);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const cleanBaseUrl = useMemo(() => resolvePublicAppUrl(), []);
  const shareUrl = useMemo(
    () => (useFreshUpdateParam ? resolveVersionedShareUrl(liveVersion) : cleanBaseUrl),
    [useFreshUpdateParam, liveVersion, cleanBaseUrl]
  );
  const isDevPreview = isAiStudioDevPreview();

  const refreshLiveVersion = async () => {
    setRefreshingVersion(true);
    try {
      const v = await fetchLatestServerBuildVersion();
      if (v) setLiveVersion(v);
    } finally {
      setRefreshingVersion(false);
    }
  };

  useEffect(() => {
    if (!shareOpen) return;
    void refreshLiveVersion();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shareOpen]);

  useEffect(() => {
    if (!shareOpen) return;
    let cancelled = false;
    QRCode.toDataURL(shareUrl, {
      width: 440,
      margin: 2,
      color: {
        dark: '#0B5D47',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [shareOpen, shareUrl]);

  const shareTitle = 'تطبيق الحمدلله — رفيق المسلم اليومي (الإصدار المحدّث)';
  const fullInviteMessage = useMemo(() => buildShareInviteText(shareUrl), [shareUrl]);

  const deployCommand = 'npm run build && firebase deploy --only hosting';

  const copyContent = async (value: string, type: 'link' | 'msg' | 'cmd') => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedType(type);
      setTimeout(() => setCopiedType((p) => (p === type ? null : p)), 2200);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: fullInviteMessage,
          url: shareUrl,
        });
        return;
      } catch {
        // cancelled or unsupported
      }
    }
    await copyContent(fullInviteMessage, 'msg');
  };

  const waShareUrl = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(fullInviteMessage)}`,
    [fullInviteMessage]
  );

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = 'alhamdulillah-qr.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShareOpen(true)}
        className={`${
          variant === 'prominent'
            ? 'inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] rounded-xl bg-[#B78428] hover:bg-[#996B1D] dark:bg-[#E3BF73] dark:hover:bg-[#E2C68D] text-white dark:text-[#06110D] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-xl border border-[#B78428]/40 dark:border-[#E3BF73]/40 bg-[#B78428]/10 dark:bg-[#E3BF73]/12 hover:bg-[#B78428]/18 text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] transition-colors whitespace-nowrap shrink-0'
        } ${className}`}
      >
        <QrCode className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{labelOverride ?? 'الرابط المحدّث و QR'}</span>
      </button>

      {shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={() => setShareOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-app-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] p-5 sm:p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="share-app-title"
                  className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  تطبيق «الحمدلله» برابط خارجي محدّث
                </h2>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                  متزامن مع أحدث تحديث للتطبيق ليفتحه الجميع مباشرة بأحدث المزايا والأصوات
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="إغلاق"
                className="w-10 h-10 min-h-[44px] min-w-[44px] rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A]">
              <button
                type="button"
                onClick={() => setModalTab('share')}
                className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                  modalTab === 'share'
                    ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                    : 'text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>الرابط المحدّث و QR</span>
              </button>
              <button
                type="button"
                onClick={() => setModalTab('hosting')}
                className={`min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                  modalTab === 'hosting'
                    ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                    : 'text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>استضافة alhamdulillah</span>
              </button>
            </div>

            {modalTab === 'share' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#0B5D47]/25 dark:border-[#2AD693]/25 bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Sparkles className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0B5D47] dark:text-[#2AD693]">
                        الرابط مطوّر ومحدّث مع الإصدار الجديد
                      </p>
                      <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                        {liveVersion
                          ? `رمز البناء الحي: v-${liveVersion.slice(0, 8)} · يتجاوز الكاش القديم تلقائياً`
                          : 'يتحدث الرابط تلقائياً عند كل نشر جديد للتطبيق'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      setRefreshingVersion(true);
                      try {
                        const result = await performSafeManualUpdate();
                        if (result.latestVersion) setLiveVersion(result.latestVersion);
                      } finally {
                        setRefreshingVersion(false);
                      }
                    }}
                    disabled={refreshingVersion}
                    title="فحص وتحديث رقم الإصدار الآن"
                    aria-label="تحديث رقم الإصدار"
                    className="min-h-[44px] px-3 rounded-lg border border-[#0B5D47]/25 dark:border-[#2AD693]/30 bg-white dark:bg-[#0D1E18] inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0B5D47] dark:text-[#2AD693] shrink-0 whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshingVersion ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>تحديث</span>
                  </button>
                </div>

                {qrDataUrl && (
                  <div className="flex flex-col items-center gap-2.5 p-4 rounded-2xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A]">
                    <img
                      src={qrDataUrl}
                      alt="رمز باركود QR لفتح تطبيق الحمدلله"
                      className="w-40 h-40 rounded-xl bg-white p-2 border border-[#D8E3DC]"
                    />
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadQr}
                        className="min-h-[42px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>حفظ باركود QR</span>
                      </button>
                      <a
                        href={shareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>فتح الرابط المحدّث</span>
                      </a>
                    </div>
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                    <span className="font-semibold text-[#0B5D47] dark:text-[#2AD693]">
                      الرابط العام الجاهز للمشاركة:
                    </span>
                    {isDevPreview && (
                      <span>تحويل تلقائي من رابط المحرر للرابط العام</span>
                    )}
                  </div>
                  <p dir="ltr" className="text-xs font-mono text-[#0E1D17] dark:text-[#EDF5F1] break-all">
                    {shareUrl}
                  </p>
                  {liveVersion && (
                    <label className="flex items-center gap-2 pt-1 text-[11px] text-[#495E55] dark:text-[#93ACA1] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={useFreshUpdateParam}
                        onChange={(e) => setUseFreshUpdateParam(e.target.checked)}
                        className="rounded border-[#0B5D47] text-[#0B5D47] focus:ring-[#0B5D47]"
                      />
                      <span>تضمين وسم التحديث الأخير في الرابط لتحديث الصفحة لدى المستلمين فوراً</span>
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => copyContent(shareUrl, 'link')}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {copiedType === 'link' ? (
                      <>
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>نسخ الرابط</span>
                      </>
                    )}
                  </button>

                  <a
                    href={waShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#128C7E] hover:bg-[#0D6E63] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>إرسال واتساب</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {copiedType === 'msg' ? (
                      <>
                        <Check className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                        <span>تم نسخ الدعوة</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
                        <span>مشاركة النظام</span>
                      </>
                    )}
                  </button>
                </div>

                {!isInstalled && isInstallable && (
                  <button
                    type="button"
                    onClick={() => install()}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#B78428] hover:bg-[#996B1D] text-white text-xs font-bold inline-flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>تثبيت تطبيق «الحمدلله» على هذا الجهاز الآن</span>
                  </button>
                )}
              </div>
            )}

            {modalTab === 'hosting' && (
              <div className="space-y-4 text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]">
                <div className="rounded-xl border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 p-4 space-y-1.5">
                  <p className="font-bold text-[#0B5D47] dark:text-[#2AD693]">
                    حزمة الاستضافة الخارجية جاهزة داخل المشروع باسم alhamdulillah
                  </p>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                    يمكنك رفع التطبيق على Firebase Hosting ليصبح رابطه المباشر الدائم:{' '}
                    <span dir="ltr" className="font-mono font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                      {RECOMMENDED_FIREBASE_SITE_URL}
                    </span>
                  </p>
                </div>

                <ol className="space-y-2.5 text-xs text-[#495E55] dark:text-[#93ACA1] leading-relaxed list-decimal list-inside">
                  <li>
                    أنشئ الموقع باسم <strong className="text-[#0E1D17] dark:text-[#EDF5F1]">alhamdulillah</strong> في{' '}
                    Firebase Console → Hosting (أو عدّل حقل <code dir="ltr">site</code> في ملف{' '}
                    <code dir="ltr">firebase.json</code> لاسم موقعك المتاح).
                  </li>
                  <li>
                    شغّل أمر البناء والنشر التالي من جهازك:
                  </li>
                </ol>

                <div className="rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] p-3 flex items-center justify-between gap-2">
                  <code dir="ltr" className="text-xs font-mono text-[#0B5D47] dark:text-[#2AD693] truncate">
                    {deployCommand}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyContent(deployCommand, 'cmd')}
                    className="min-h-[34px] px-3 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold shrink-0"
                  >
                    {copiedType === 'cmd' ? 'تم النسخ' : 'نسخ الأمر'}
                  </button>
                </div>

                <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                  بعد الرفع، أضف النطاق الجديد في Firebase Console → Authentication → Settings → Authorized domains ليظل تسجيل الدخول السحابي وتقييم التطبيق يعملان بسلاسة، وتأكد من نشر مجلد <code dir="ltr">dist</code> ليشمل ملف العامل <code dir="ltr">sw.js</code> للعمل ١٠٠٪ بدون نت.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export const PWAInstallAndShare: React.FC = () => {
  return (
    <div className="flex items-center gap-2 w-full sm:w-auto">
      <InstallAppButton variant="compact" className="flex-1 sm:flex-initial" />
      <ShareAppAction variant="compact" className="flex-1 sm:flex-initial" />
    </div>
  );
};
