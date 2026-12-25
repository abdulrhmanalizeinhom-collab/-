import React, { useState } from 'react';
import { Check, Copy, ExternalLink, HeartHandshake, MessageCircleHeart, Sparkles } from 'lucide-react';

export const WHATSAPP_DAWAH_CHANNEL_URL =
  'https://whatsapp.com/channel/0029VbDEiryJZg41VwdNbA0r';

export const WHATSAPP_TAWBA_CHANNEL_URL =
  'https://whatsapp.com/channel/0029Vb8zAx4K5cDCoxIPU83Q';

interface ChannelItem {
  id: 'dawah' | 'tawba';
  title: string;
  subtitle: string;
  url: string;
  copyMessage: string;
  accentClass: string;
  buttonClass: string;
}

const WHATSAPP_CHANNELS: ChannelItem[] = [
  {
    id: 'dawah',
    title: '🤲 الدعوة إلي الله 🕊🌹💎',
    subtitle: 'خواطر إيمانية يومية، آيات وتدبّرات، أدعية وأذكار تعينك على الطاعة والسكينة.',
    url: WHATSAPP_DAWAH_CHANNEL_URL,
    copyMessage: `انضم معنا في قناة «🤲 الدعوة إلي الله 🕊🌹💎» على واتساب:\n${WHATSAPP_DAWAH_CHANNEL_URL}`,
    accentClass:
      'border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#0B5D47]/6 dark:bg-[#0D2B22]/75',
    buttonClass:
      'bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D]',
  },
  {
    id: 'tawba',
    title: 'بين ذنبٍ وتوبة 🥀💔',
    subtitle: 'كلمات صادقة تُجدّد الأمل في رحمة الله وتفتح للقلب باب الرجوع والتوبة والإنابة.',
    url: WHATSAPP_TAWBA_CHANNEL_URL,
    copyMessage: `انضم معنا في قناة «بين ذنبٍ وتوبة 🥀💔» على واتساب:\n${WHATSAPP_TAWBA_CHANNEL_URL}`,
    accentClass:
      'border-[#B78428]/40 dark:border-[#E3BF73]/35 bg-[#B78428]/7 dark:bg-[#20190F]/75',
    buttonClass:
      'bg-[#8A5F14] hover:bg-[#704C0E] dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-white dark:text-[#0B1713]',
  },
];

interface WhatsAppChannelCardProps {
  compact?: boolean;
}

export const WhatsAppChannelCard: React.FC<WhatsAppChannelCardProps> = ({ compact = false }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (channel: ChannelItem) => {
    try {
      await navigator.clipboard.writeText(channel.copyMessage);
      setCopiedId(channel.id);
      setTimeout(() => setCopiedId((curr) => (curr === channel.id ? null : curr)), 2000);
    } catch {
      // Fallback copy via hidden textarea
      try {
        const ta = document.createElement('textarea');
        ta.value = channel.copyMessage;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedId(channel.id);
        setTimeout(() => setCopiedId((curr) => (curr === channel.id ? null : curr)), 2000);
      } catch {
        // ignore clipboard errors
      }
    }
  };

  return (
    <section
      aria-label="قنوات الحمدلله على واتساب"
      className={`rounded-2xl glass-surface border border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-gradient-to-br from-[#0B5D47]/8 via-white to-[#B78428]/8 dark:from-[#132922] dark:via-[#0D1E18] dark:to-[#1C1A13] ${
        compact ? 'p-4 sm:p-5 space-y-3.5' : 'p-5 sm:p-6 space-y-4'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] flex items-center justify-center shrink-0">
          <MessageCircleHeart className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B78428] dark:text-[#E3BF73]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>قنواتنا الرسمية على واتساب · خير مستمر بضغطة واحدة</span>
          </div>
          <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] leading-snug">
            تابع قناتي «الدعوة إلي الله» و«بين ذنبٍ وتوبة»
          </h2>
          <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
            كلمة طيبة تفتح أبواب السكينة والرجوع إلى الله — شارك الروابط مع من تحب فالدالّ على الخير كفاعله.
          </p>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'lg:grid-cols-2'} gap-3`}>
        {WHATSAPP_CHANNELS.map((channel) => {
          const isCopied = copiedId === channel.id;
          return (
            <div
              key={channel.id}
              className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col justify-between gap-3 ${channel.accentClass}`}
            >
              <div className="space-y-1 min-w-0">
                <h3 className="font-amiri text-lg sm:text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] leading-snug">
                  {channel.title}
                </h3>
                <p className="text-xs text-[#495E55] dark:text-[#B5CEC4] leading-relaxed">
                  {channel.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={channel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex-1 min-w-[165px] min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${channel.buttonClass}`}
                >
                  <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>متابعة القناة</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => void handleCopy(channel)}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] hover:border-[#B78428] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
                      <span>نسخ الرابط</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
