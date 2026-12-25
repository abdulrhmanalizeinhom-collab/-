import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  MessageCircle,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { InstallDeviceModal } from './PWAInstallButton';
import {
  buildShareInviteText,
  copyTextToClipboard,
  performSafeManualUpdate,
  resolvePublicAppUrl,
  resolveVersionedShareUrl,
} from '../utils/publicAppUrl';

interface AppLinkShareCardProps {
  className?: string;
}

export const AppLinkShareCard: React.FC<AppLinkShareCardProps> = ({ className = '' }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedType, setCopiedType] = useState<'link' | 'msg' | null>(null);
  const [updating, setUpdating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);

  // Always the single fixed, permanent official public URL for display/copy/QR
  const shareUrl = useMemo(() => `${resolvePublicAppUrl().replace(/\/+$/, '')}/`, []);
  const freshOpenUrl = useMemo(() => resolveVersionedShareUrl(), []);
  const inviteMessage = useMemo(() => buildShareInviteText(shareUrl), [shareUrl]);
  const waShareUrl = useMemo(
    () => `https://wa.me/?text=${encodeURIComponent(inviteMessage)}`,
    [inviteMessage]
  );

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shareUrl, {
      width: 360,
      margin: 2,
      color: { dark: '#0B4635', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // leave empty cleanly
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  const handleCopy = async (value: string, type: 'link' | 'msg') => {
    const ok = await copyTextToClipboard(value);
    if (ok) {
      setCopiedType(type);
      setNotice(null);
      window.setTimeout(() => {
        setCopiedType((prev) => (prev === type ? null : prev));
      }, 2000);
    } else {
      setNotice('تعذر النسخ التلقائي — اضغط مطوّلاً على الرابط وانسخه يدوياً.');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'تطبيق الحمدلله — رفيق المسلم اليومي',
          text: inviteMessage,
          url: shareUrl,
        });
        return;
      } catch {
        // fall through to copy
      }
    }
    await handleCopy(inviteMessage, 'msg');
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) setInstallGuideOpen(true);
    } else {
      setInstallGuideOpen(true);
    }
  };

  const handleManualUpdate = async () => {
    setUpdating(true);
    setNotice(null);
    try {
      const result = await performSafeManualUpdate();
      if (!result.reloaded) {
        setNotice(
          typeof navigator !== 'undefined' && !navigator.onLine
            ? 'أنت غير متصل بالإنترنت حالياً — أعد المحاولة عند الاتصال.'
            : 'أنت تستخدم أحدث نسخة حالياً.'
        );
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const anchor = document.createElement('a');
    anchor.href = qrDataUrl;
    anchor.download = 'alhamdulillah-qr.png';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  return (
    <>
      <section
        aria-label="رابط تطبيق الحمدلله الرسمي"
        className={`rounded-3xl border border-[#C9A24B]/40 dark:border-[#D4AF5A]/30 bg-white dark:bg-[#0B221B] p-5 sm:p-6 shadow-xs ${className}`}
      >
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_156px] gap-6 items-center">
          {/* Main Link & Fixed Actions Grid */}
          <div className="min-w-0 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] flex items-center justify-center shrink-0">
                <Link2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#F4F7F5] leading-tight">
                  رابط التطبيق الرسمي
                </h2>
                <p className="text-xs text-[#495E55] dark:text-[#A8C0B5] mt-0.5">
                  رابط واحد ثابت لجميع المستخدمين حول العالم · يعمل بدون نت بعد التثبيت
                </p>
              </div>
            </div>

            {/* Stable Fixed-Height URL Bar */}
            <div className="flex items-center gap-2 rounded-2xl border border-[#D8E3DC] dark:border-[#1E3B31] bg-[#F4F7F5] dark:bg-[#05140F] p-1.5 ps-3.5">
              <input
                type="text"
                readOnly
                dir="ltr"
                value={shareUrl}
                aria-label="رابط تطبيق الحمدلله الثابت"
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 bg-transparent text-xs sm:text-[13px] font-mono text-[#0E1D17] dark:text-[#EDF5F1] focus:outline-none truncate"
              />
              <button
                type="button"
                onClick={() => void handleCopy(shareUrl, 'link')}
                className="min-h-[44px] min-w-[112px] px-3.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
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
            </div>

            {/* Fixed Symmetric 2x2 Mobile / 4-Column Desktop Action Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <a
                href={waShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3 rounded-xl bg-[#128C7E] hover:bg-[#0D6E63] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>واتساب</span>
              </a>

              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="min-h-[44px] px-3 rounded-xl border border-[#C9A24B]/50 dark:border-[#D4AF5A]/45 bg-[#C9A24B]/10 dark:bg-[#D4AF5A]/15 hover:bg-[#C9A24B]/18 text-[#7C5613] dark:text-[#E8C97F] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
              >
                {copiedType === 'msg' ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>مشاركة</span>
                  </>
                )}
              </button>

              {!isInstalled ? (
                <button
                  type="button"
                  onClick={() => void handleInstallClick()}
                  className="min-h-[44px] px-3 rounded-xl border border-[#0B5D47]/35 dark:border-[#2AD693]/35 text-[#0B5D47] dark:text-[#2AD693] hover:bg-[#0B5D47]/6 dark:hover:bg-[#1EC987]/10 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>تثبيت</span>
                </button>
              ) : (
                <a
                  href={freshOpenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3 rounded-xl border border-[#0B5D47]/35 dark:border-[#2AD693]/35 text-[#0B5D47] dark:text-[#2AD693] hover:bg-[#0B5D47]/6 dark:hover:bg-[#1EC987]/10 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>فتح الرابط</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => void handleManualUpdate()}
                disabled={updating}
                className="min-h-[44px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#1E3B31] text-[#354B42] dark:text-[#C5D8D0] hover:border-[#C9A24B]/60 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60 transition-colors"
              >
                <RefreshCw
                  className={`w-4 h-4 shrink-0 ${updating ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{updating ? 'جاري...' : 'تحديث'}</span>
              </button>
            </div>

            {notice && (
              <p className="text-xs font-medium text-[#996B1D] dark:text-[#E3BF73]">{notice}</p>
            )}
          </div>

          {/* Stable Fixed-Size QR Column */}
          <div className="flex flex-col items-center gap-2 border-t md:border-t-0 md:border-s border-[#E5ECE8] dark:border-[#1B382E] pt-5 md:pt-0 md:ps-6">
            <div className="w-[132px] h-[132px] rounded-2xl bg-white p-2 border border-[#D8E3DC] flex items-center justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="باركود QR لرابط تطبيق الحمدلله"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <div className="w-full h-full rounded-lg bg-[#F4F7F5]" />
              )}
            </div>

            <button
              type="button"
              onClick={handleDownloadQr}
              disabled={!qrDataUrl}
              className="min-h-[44px] px-3 rounded-xl text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] hover:bg-[#0B5D47]/8 dark:hover:bg-[#1EC987]/12 inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-40 transition-colors"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>حفظ QR</span>
            </button>
          </div>
        </div>
      </section>

      <InstallDeviceModal open={installGuideOpen} onClose={() => setInstallGuideOpen(false)} />
    </>
  );
};
