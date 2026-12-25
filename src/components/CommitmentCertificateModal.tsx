import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  Check,
  Download,
  Lock,
  Mail,
  Share2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  COMMITMENT_STAGES,
  CommitmentSnapshot,
  generateCommitmentCertificateDataUrl,
} from '../utils/commitmentStages';
import { toArabicIndicDigits } from '../data/quranData';

interface CommitmentCertificateModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
  displayName: string;
  snapshot: CommitmentSnapshot;
}

export const CommitmentCertificateModal: React.FC<CommitmentCertificateModalProps> = ({
  open,
  onClose,
  user,
  displayName,
  snapshot,
}) => {
  const [includeEmail, setIncludeEmail] = useState(true);
  const [certDataUrl, setCertDataUrl] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const safeName = (displayName || user.displayName || 'مستخدم كريم').trim();
  const safeEmail = user.email || '';

  useEffect(() => {
    if (!open) return;
    const url = generateCommitmentCertificateDataUrl({
      uid: user.uid,
      displayName: safeName,
      email: safeEmail,
      includeEmail,
      snapshot,
    });
    setCertDataUrl(url);
  }, [open, user.uid, safeName, safeEmail, includeEmail, snapshot]);

  const unlockedCount = useMemo(
    () => COMMITMENT_STAGES.filter((s) => snapshot.points >= s.minPoints).length,
    [snapshot.points]
  );

  if (!open) return null;

  const handleDownload = () => {
    if (!certDataUrl) return;
    const a = document.createElement('a');
    a.href = certDataUrl;
    a.download = `alhamdulillah-certificate-stage-${snapshot.stage.order}.png`;
    a.click();
    setStatusMsg('تم تحميل شهادة الالتزام بنجاح.');
    window.setTimeout(() => setStatusMsg(null), 3000);
  };

  const handleShare = async () => {
    if (!certDataUrl) return;
    try {
      const res = await fetch(certDataUrl);
      const blob = await res.blob();
      const file = new File([blob], `alhamdulillah-stage-${snapshot.stage.order}.png`, {
        type: 'image/png',
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'شهادة الالتزام · تطبيق الحمدلله',
          text: `وصلت بحمد الله إلى مرحلة «${snapshot.stage.titleAr}» (${toArabicIndicDigits(
            snapshot.points
          )} نقطة التزام) في تطبيق الحمدلله!`,
          files: [file],
        });
        return;
      }
    } catch {
      // fall through to download
    }
    handleDownload();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مراحل الالتزام وشهادة الحساب"
      className="fixed inset-0 z-[130] bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[#D4AF5A]/55 bg-[#FAF7F0] dark:bg-[#061D17] text-[#0E1D17] dark:text-[#EDF5F1] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-l from-[#0B5D47] to-[#063629] text-white border-b border-[#D4AF5A]/35 rounded-t-3xl">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#D4AF5A]/20 border border-[#D4AF5A]/50 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-[#F5D996]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-amiri text-xl font-bold leading-tight truncate">
                مراحل التزامك وشهادة الحساب
              </h3>
              <p className="text-[11px] text-[#CBE5DA] truncate">
                مفتوح {toArabicIndicDigits(unlockedCount)} من {toArabicIndicDigits(COMMITMENT_STAGES.length)} مراحل · {toArabicIndicDigits(snapshot.points)} نقطة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Private Account Identity Card */}
          <div className="rounded-2xl border border-[#0B5D47]/30 dark:border-[#D4AF5A]/30 bg-white dark:bg-[#0B2820] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#041D17] font-bold text-base flex items-center justify-center shrink-0">
                {safeName.charAt(0)}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-sm truncate">{safeName}</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] text-[10px] font-bold">
                    <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                    <span>حساب موثّق</span>
                  </span>
                </div>
                {safeEmail && (
                  <p className="text-[11px] text-[#495E55] dark:text-[#A9C9BC] inline-flex items-center gap-1 truncate max-w-full" dir="ltr">
                    <Mail className="w-3 h-3 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
                    <span className="truncate">{safeEmail}</span>
                  </p>
                )}
              </div>
            </div>
            <span className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${snapshot.stage.badgeClass}`}>
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{snapshot.stage.titleAr}</span>
            </span>
          </div>

          <p className="text-[11px] text-[#495E55] dark:text-[#A9C9BC] leading-relaxed -mt-2">
            يظهر بريدك الإلكتروني لك وحدك داخل هذه الشهادة ولا يُعرض للعامة في التعليقات حفاظاً على خصوصيتك — بينما تظهر شارة مرحلتك بجانب اسمك في التعليقات.
          </p>

          {/* Progress to Next Stage */}
          <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1E4236] bg-white dark:bg-[#0B2820] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span>
                التقدم نحو{' '}
                {snapshot.nextStage ? (
                  <span className="text-[#0B5D47] dark:text-[#2AD693]">
                    «{snapshot.nextStage.titleAr}»
                  </span>
                ) : (
                  <span className="text-[#B78428] dark:text-[#F5D996]">القمة المباركة!</span>
                )}
              </span>
              <span className="tabular-nums text-[#B78428] dark:text-[#E3BF73]">
                {toArabicIndicDigits(snapshot.progressPct)}٪
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#E1EAE5] dark:bg-[#14372C] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#D4AF5A] to-[#0B5D47] dark:to-[#2AD693] transition-all duration-500"
                style={{ width: `${snapshot.progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#495E55] dark:text-[#9FC2B4] tabular-nums">
              {snapshot.nextStage
                ? `متبقٍ ${toArabicIndicDigits(snapshot.pointsToNext)} نقطة لفتح مرحلة «${snapshot.nextStage.titleAr}».`
                : 'ما شاء الله! بلغت أعلى مرحلة التزام حالياً، واصل الثبات.'}
            </p>
          </div>

          {/* 6 Stages Journey Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {COMMITMENT_STAGES.map((st) => {
              const unlocked = snapshot.points >= st.minPoints;
              const isCurrent = snapshot.stage.id === st.id;
              return (
                <div
                  key={st.id}
                  className={`rounded-2xl border p-3 space-y-1 transition-all ${
                    isCurrent
                      ? 'border-[#D4AF5A] bg-[#FBF6E8] dark:bg-[#231F0E] ring-1 ring-[#D4AF5A]/50'
                      : unlocked
                      ? 'border-[#0B5D47]/35 bg-[#EEF7F3] dark:border-[#2AD693]/30 dark:bg-[#0B2E23]'
                      : 'border-[#D8E3DC] dark:border-[#1B3A30] bg-white/60 dark:bg-[#071F19]/60 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold text-[#495E55] dark:text-[#9AC0B1] tabular-nums">
                      مرحلة {toArabicIndicDigits(st.order)}
                    </span>
                    {unlocked ? (
                      <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                    ) : (
                      <Lock className="w-3 h-3 text-[#6B7F77]" aria-hidden="true" />
                    )}
                  </div>
                  <div className="font-amiri text-base font-bold leading-snug">{st.titleAr}</div>
                  <div className="text-[10px] text-[#495E55] dark:text-[#9AC0B1] leading-snug">
                    {st.subtitleAr}
                  </div>
                  <div className="text-[10px] font-bold text-[#B78428] dark:text-[#E3BF73] tabular-nums pt-0.5">
                    {toArabicIndicDigits(st.minPoints)} نقطة
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Certificate Preview */}
          {certDataUrl && (
            <div className="space-y-3">
              <div className="rounded-2xl overflow-hidden border border-[#D4AF5A]/50 shadow-lg bg-[#041C16]">
                <img
                  src={certDataUrl}
                  alt={`شهادة التزام مرحلة ${snapshot.stage.titleAr}`}
                  className="w-full h-auto block"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#495E55] dark:text-[#BFD3CB] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeEmail}
                  onChange={(e) => setIncludeEmail(e.target.checked)}
                  className="w-4 h-4 accent-[#0B5D47]"
                />
                <span>إظهار بريدي الإلكتروني على الشهادة المحمّلة</span>
              </label>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#041D17] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>تحميل الشهادة (PNG)</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-[#D4AF5A] bg-[#D4AF5A]/15 hover:bg-[#D4AF5A]/25 text-[#7A5410] dark:text-[#F5D996] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
                >
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>مشاركة الإنجاز</span>
                </button>
              </div>

              {statusMsg && (
                <p className="text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] text-center">
                  {statusMsg}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
