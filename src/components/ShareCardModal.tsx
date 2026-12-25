import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Download, Share2, Sparkles, X } from 'lucide-react';

export interface ShareCardPayload {
  kindLabel: string; // e.g. 'آية كريمة' | 'حديث شريف' | 'ذكر اليوم'
  title?: string;
  bodyText: string;
  reference: string;
}

interface ShareCardModalProps {
  payload: ShareCardPayload | null;
  onClose: () => void;
}

type CardThemeId = 'emerald' | 'makkah' | 'duha' | 'parchment';
type CardAspect = 'square' | 'story';

interface CardTheme {
  id: CardThemeId;
  label: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  textColor: string;
  mutedColor: string;
  borderColor: string;
}

const CARD_THEMES: CardTheme[] = [
  {
    id: 'emerald',
    label: 'زمردي سكيني',
    bgStart: '#0D3B2C',
    bgEnd: '#071D16',
    accent: '#E3BF73',
    textColor: '#F2F6F4',
    mutedColor: '#C9D8D1',
    borderColor: 'rgba(212, 180, 117, 0.45)',
  },
  {
    id: 'makkah',
    label: 'ليل مكي',
    bgStart: '#13222B',
    bgEnd: '#081014',
    accent: '#E2C68D',
    textColor: '#F5F3EE',
    mutedColor: '#B8C7CC',
    borderColor: 'rgba(226, 198, 141, 0.42)',
  },
  {
    id: 'duha',
    label: 'نور الضحى',
    bgStart: '#FAF6EC',
    bgEnd: '#EFE5D0',
    accent: '#0B5D47',
    textColor: '#0E1D17',
    mutedColor: '#495E55',
    borderColor: 'rgba(17, 94, 70, 0.35)',
  },
  {
    id: 'parchment',
    label: 'مخطوط ذهبي',
    bgStart: '#231B12',
    bgEnd: '#120E09',
    accent: '#E3BF73',
    textColor: '#FBF8F1',
    mutedColor: '#D6C7B2',
    borderColor: 'rgba(212, 180, 117, 0.5)',
  },
];

function wrapArabicLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({ payload, onClose }) => {
  const [themeId, setThemeId] = useState<CardThemeId>('emerald');
  const [aspect, setAspect] = useState<CardAspect>('square');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!payload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload, onClose]);

  const drawCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !payload) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1080;
    const height = aspect === 'square' ? 1080 : 1440;
    canvas.width = width;
    canvas.height = height;

    const theme = CARD_THEMES.find((t) => t.id === themeId) ?? CARD_THEMES[0];

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, theme.bgStart);
    grad.addColorStop(1, theme.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Subtle atmospheric radial highlight
    const glow = ctx.createRadialGradient(width * 0.5, height * 0.36, 40, width * 0.5, height * 0.36, 560);
    glow.addColorStop(0, 'rgba(255,255,255,0.08)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Double Islamic ornamental frame
    ctx.strokeStyle = theme.borderColor;
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, width - 96, height - 96);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(66, 66, width - 132, height - 132);

    // Corner octagrams
    const corners = [
      [88, 88],
      [width - 88, 88],
      [88, height - 88],
      [width - 88, height - 88],
    ];
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 1.5;
    for (const [cx, cy] of corners) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.restore();
    }

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';

    // Kicker label
    ctx.fillStyle = theme.accent;
    ctx.font = '600 30px "IBM Plex Sans Arabic", "Amiri", sans-serif';
    ctx.fillText(payload.kindLabel, width / 2, 155);

    if (payload.title) {
      ctx.fillStyle = theme.textColor;
      ctx.font = '700 36px "Amiri", Georgia, serif';
      ctx.fillText(payload.title, width / 2, 218);
    }

    // Main Arabic Body Text (adaptive sizing so long texts always fit cleanly)
    const maxTextWidth = width - 210;
    const rawLen = payload.bodyText.length;
    const fontSize = rawLen > 240 ? 34 : rawLen > 140 ? 42 : rawLen > 80 ? 50 : 58;
    const lineHeight = Math.round(fontSize * 1.65);

    ctx.font = `700 ${fontSize}px "Amiri", "Traditional Arabic", serif`;
    const lines = wrapArabicLines(ctx, payload.bodyText, maxTextWidth);
    const maxVisibleLines = aspect === 'story' ? 14 : 10;
    const displayLines = lines.slice(0, maxVisibleLines);
    if (lines.length > maxVisibleLines) {
      displayLines[displayLines.length - 1] = `${displayLines[displayLines.length - 1]} ...`;
    }

    const totalTextHeight = displayLines.length * lineHeight;
    const centerY = height * 0.50;
    let startY = Math.max(payload.title ? 290 : 240, centerY - totalTextHeight / 2 + fontSize * 0.4);

    ctx.fillStyle = theme.textColor;
    for (const line of displayLines) {
      ctx.fillText(line, width / 2, startY);
      startY += lineHeight;
    }

    // Attribution line
    ctx.fillStyle = theme.accent;
    ctx.font = '600 28px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(payload.reference, width / 2, height - 180);

    // Divider line
    ctx.strokeStyle = theme.borderColor;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 140, height - 135);
    ctx.lineTo(width / 2 + 140, height - 135);
    ctx.stroke();

    // Subtle brand signature
    ctx.fillStyle = theme.mutedColor;
    ctx.font = '600 24px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText('تطبيق الحمدلله · رفيق المسلم اليومي', width / 2, height - 92);
  }, [aspect, payload, themeId]);

  useEffect(() => {
    drawCard();
  }, [drawCard]);

  if (!payload) return null;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `alhamdulillah-card-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setStatusMessage('تم حفظ البطاقة كصورة على جهازك بدون نت.');
  };

  const handleShareCard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob && typeof navigator !== 'undefined' && navigator.share) {
        const file = new File([blob], 'alhamdulillah-card.png', { type: 'image/png' });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: payload.kindLabel,
            text: `${payload.bodyText}\n— ${payload.reference}`,
            files: [file],
          });
          setStatusMessage('تمت مشاركة البطاقة بنجاح.');
          return;
        }
      }
    } catch {
      // fall through to download
    }
    handleDownloadPng();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-card-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] p-5 sm:p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="share-card-modal-title"
              className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] flex items-center gap-2"
            >
              <Sparkles className="w-5 h-5 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
              <span>صنع بطاقة مشاركة بدون نت</span>
            </h2>
            <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
              اختر تصميم البطاقة واحفظها صورة عالية الدقة أو شاركها فوراً
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 min-h-[44px] min-w-[44px] rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-6 flex items-center justify-center bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-3">
            <canvas
              ref={canvasRef}
              className={`rounded-xl shadow-md max-w-full ${
                aspect === 'story' ? 'max-h-[340px] w-auto' : 'max-h-[300px] w-auto'
              }`}
            />
          </div>

          <div className="md:col-span-6 space-y-4">
            <div className="space-y-2">
              <span className="text-xs font-bold text-[#495E55] dark:text-[#93ACA1] block">
                خلفية البطاقة
              </span>
              <div className="grid grid-cols-2 gap-2">
                {CARD_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setThemeId(t.id)}
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold text-right transition-colors flex items-center gap-2 ${
                      themeId === t.id
                        ? 'border-[#0B5D47] dark:border-[#2AD693] bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693]'
                        : 'border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-[#0E1D17] dark:text-[#EDF5F1]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                      style={{ background: `linear-gradient(135deg, ${t.bgStart}, ${t.bgEnd})` }}
                    />
                    <span className="truncate">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-[#495E55] dark:text-[#93ACA1] block">
                المقاس
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAspect('square')}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                    aspect === 'square'
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  مربع (منشور)
                </button>
                <button
                  type="button"
                  onClick={() => setAspect('story')}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                    aspect === 'story'
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  طولي (حالة/ستوري)
                </button>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:text-[#06110D] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>حفظ الصورة على الجهاز (PNG)</span>
              </button>

              <button
                type="button"
                onClick={handleShareCard}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#B78428]/40 dark:border-[#E3BF73]/40 bg-[#B78428]/10 dark:bg-[#E3BF73]/12 text-[#B78428] dark:text-[#E3BF73] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>مشاركة البطاقة الآن</span>
              </button>
            </div>

            {statusMessage && (
              <p className="text-xs font-medium text-[#0B5D47] dark:text-[#2AD693] flex items-center gap-1.5">
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{statusMessage}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
