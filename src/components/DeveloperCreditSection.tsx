import React, { useState } from 'react';
import { Check, Code2, Copy, ExternalLink, Mail, MessageCircle, Send } from 'lucide-react';

interface DeveloperCreditSectionProps {
  compact?: boolean;
  id?: string;
}

export const DEVELOPER_PROFILE = {
  displayName: '𝒜𝒷𝒹𝑜 𝒜𝓁𝒾 𝒵𝑒𝒾𝓃𝒽𝒾𝓂',
  tiktokHandle: 'abdoali8365',
  tiktokUrl: 'https://www.tiktok.com/@abdoali8365',
  whatsappPrimaryDisplay: '010 14540661',
  whatsappPrimaryHref: 'https://wa.me/201014540661',
  whatsappSecondaryDisplay: '01151253803',
  whatsappSecondaryHref: 'https://wa.me/201151253803',
  gmail: 'abdoalizeinhom@gmail.com',
  gmailHref: 'mailto:abdoalizeinhom@gmail.com',
};

export const DeveloperCreditSection: React.FC<DeveloperCreditSectionProps> = ({
  compact = false,
  id = 'developer-credit-section',
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [quickMessage, setQuickMessage] = useState('');

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore clipboard limitations
    }
  };

  const encodedMessage = encodeURIComponent(
    quickMessage.trim() || 'السلام عليكم، أتواصل معك بخصوص تطبيق الحمدلله'
  );

  return (
    <section
      id={id}
      aria-label="مبرمج وصانع تطبيق الحمدلله والتواصل المباشر"
      className={`rounded-3xl glass-surface border border-[#D4AF5A]/55 bg-gradient-to-br from-[#0F3228] via-[#0B2820] to-[#061A15] text-[#FAF6EE] shadow-lg shadow-black/20 ${
        compact ? 'p-4 sm:p-5 space-y-3.5' : 'p-5 sm:p-7 space-y-5'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#D4AF5A]/25 pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-11 h-11 rounded-2xl bg-[#D4AF5A]/18 border border-[#D4AF5A]/45 text-[#E7C97E] flex items-center justify-center shrink-0">
            <Code2 className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#E7C97E]">
              مبرمج وصانع التطبيق · تواصل مباشر مع المطور
            </p>
            <h2
              dir="ltr"
              className="text-lg sm:text-2xl font-bold text-[#FAF6EE] tracking-wide truncate text-right"
            >
              {DEVELOPER_PROFILE.displayName}
            </h2>
          </div>
        </div>

        <a
          href={`${DEVELOPER_PROFILE.whatsappPrimaryHref}?text=${encodedMessage}`}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#08221B] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>تحدث مع المطور واتساب</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </a>
      </div>

      {/* Direct Contact Channels Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {/* WhatsApp 1 */}
        <div className="rounded-2xl border border-[#D4AF5A]/30 bg-white/6 p-3 flex items-center justify-between gap-2">
          <a
            href={DEVELOPER_PROFILE.whatsappPrimaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 flex-1 space-y-0.5 hover:opacity-90"
          >
            <span className="text-[11px] font-bold text-[#6FD4A8] block">واتساب (١)</span>
            <span dir="ltr" className="text-sm font-bold text-[#FAF6EE] tabular-nums block truncate text-right">
              {DEVELOPER_PROFILE.whatsappPrimaryDisplay}
            </span>
          </a>
          <button
            type="button"
            onClick={() => handleCopy('wa1', '01014540661')}
            aria-label="نسخ رقم الواتساب الأول"
            className="w-9 h-9 min-h-[40px] min-w-[40px] rounded-xl border border-[#D4AF5A]/30 bg-[#08221B]/70 text-[#E7C97E] flex items-center justify-center shrink-0"
          >
            {copiedKey === 'wa1' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        {/* WhatsApp 2 */}
        <div className="rounded-2xl border border-[#D4AF5A]/30 bg-white/6 p-3 flex items-center justify-between gap-2">
          <a
            href={DEVELOPER_PROFILE.whatsappSecondaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 flex-1 space-y-0.5 hover:opacity-90"
          >
            <span className="text-[11px] font-bold text-[#6FD4A8] block">واتساب (٢)</span>
            <span dir="ltr" className="text-sm font-bold text-[#FAF6EE] tabular-nums block truncate text-right">
              {DEVELOPER_PROFILE.whatsappSecondaryDisplay}
            </span>
          </a>
          <button
            type="button"
            onClick={() => handleCopy('wa2', DEVELOPER_PROFILE.whatsappSecondaryDisplay)}
            aria-label="نسخ رقم الواتساب الثاني"
            className="w-9 h-9 min-h-[40px] min-w-[40px] rounded-xl border border-[#D4AF5A]/30 bg-[#08221B]/70 text-[#E7C97E] flex items-center justify-center shrink-0"
          >
            {copiedKey === 'wa2' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        {/* TikTok */}
        <div className="rounded-2xl border border-[#D4AF5A]/30 bg-white/6 p-3 flex items-center justify-between gap-2">
          <a
            href={DEVELOPER_PROFILE.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 flex-1 space-y-0.5 hover:opacity-90"
          >
            <span className="text-[11px] font-bold text-[#E7C97E] block">تيك توك (TikTok)</span>
            <span dir="ltr" className="text-sm font-bold text-[#FAF6EE] block truncate text-right">
              @{DEVELOPER_PROFILE.tiktokHandle}
            </span>
          </a>
          <button
            type="button"
            onClick={() => handleCopy('tiktok', DEVELOPER_PROFILE.tiktokHandle)}
            aria-label="نسخ حساب تيك توك"
            className="w-9 h-9 min-h-[40px] min-w-[40px] rounded-xl border border-[#D4AF5A]/30 bg-[#08221B]/70 text-[#E7C97E] flex items-center justify-center shrink-0"
          >
            {copiedKey === 'tiktok' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        {/* Gmail */}
        <div className="rounded-2xl border border-[#D4AF5A]/30 bg-white/6 p-3 flex items-center justify-between gap-2">
          <a
            href={DEVELOPER_PROFILE.gmailHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 flex-1 space-y-0.5 hover:opacity-90"
          >
            <span className="text-[11px] font-bold text-[#E7C97E] inline-flex items-center gap-1">
              <Mail className="w-3 h-3" aria-hidden="true" />
              <span>الجيميل</span>
            </span>
            <span dir="ltr" className="text-xs sm:text-sm font-bold text-[#FAF6EE] block truncate text-right">
              {DEVELOPER_PROFILE.gmail}
            </span>
          </a>
          <button
            type="button"
            onClick={() => handleCopy('gmail', DEVELOPER_PROFILE.gmail)}
            aria-label="نسخ البريد الإلكتروني"
            className="w-9 h-9 min-h-[40px] min-w-[40px] rounded-xl border border-[#D4AF5A]/30 bg-[#08221B]/70 text-[#E7C97E] flex items-center justify-center shrink-0"
          >
            {copiedKey === 'gmail' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Quick Direct Message Composer -> Opens WhatsApp directly */}
      {!compact && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
          <input
            type="text"
            value={quickMessage}
            onChange={(e) => setQuickMessage(e.target.value)}
            maxLength={240}
            placeholder="اكتب اقتراحك أو رسالتك للمطور لإرسالها مباشرة على واتساب..."
            aria-label="رسالة سريعة لمطور التطبيق"
            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D4AF5A]/35 bg-[#08221B]/75 text-xs sm:text-sm text-[#FAF6EE] placeholder:text-[#93ACA1] focus:outline-none focus:border-[#E7C97E]"
          />
          <a
            href={`${DEVELOPER_PROFILE.whatsappPrimaryHref}?text=${encodedMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1EC987] hover:bg-[#2AD693] text-[#04221B] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>إرسال واتساب الآن</span>
          </a>
        </div>
      )}
    </section>
  );
};
