import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Film,
  Loader2,
  Mic,
  Pause,
  Play,
  RefreshCw,
  Smartphone,
  Monitor,
  Sparkles,
  Volume2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { toArabicIndicDigits } from '../data/quranData';

interface PromoScene {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  narration: string;
}

type VoiceOptionId = 'Charon' | 'Fenrir';
type AspectFormat = 'portrait' | 'landscape';
type ScriptTone = 'spiritual' | 'comprehensive' | 'family';

const DEFAULT_SCENES: PromoScene[] = [
  {
    id: 'intro',
    badge: 'تطبيق الحمدلله',
    title: 'رفيقك اليومي الهادئ للعبادة بدون إنترنت',
    subtitle: 'تصميم مريح للعين، بدون أي إعلانات مزعجة، يعمل معك في كل مكان.',
    narration:
      'في زحام الحياة اليومي، تحتاج إلى رفيقٍ هادئ يذكّرك بالله في كل وقت. تطبيق الحمدلله، بيتك الإيماني المتكامل الذي يعمل بدون إنترنت.',
  },
  {
    id: 'quran',
    badge: 'القرآن الكريم والتفسير',
    title: 'المصحف كاملاً بالخط العثماني و٤ تفاسير',
    subtitle: 'ختمة ذكية، علامات ملونة للآيات، واستماع للقرآن وتفسيره بالصوت.',
    narration:
      'اقرأ وردك اليومي من المصحف الشريف كاملاً بالخط العثماني المريح، مع التفسير الميسر والسعدي، وميزة متابعة الختمة والعلامات الملونة.',
  },
  {
    id: 'prayers',
    badge: 'مواقيت الصلاة والأذان',
    title: 'مواقيت دقيقة لكل دول العالم ومحافظاتها',
    subtitle: 'تنبيهات ذكية قبل الأذان، ٣٢ صوت مؤذن، ومتابعة صلوات القضاء.',
    narration:
      'تعرّف على مواقيت الصلاة الدقيقة في مدينتك أو أي دولة في العالم، مع تنبيهٍ محبٍّ قبل الأذان، واختيار صوت المؤذن المفضل لديك.',
  },
  {
    id: 'companion',
    badge: 'الرفيق الشخصي والأذكار',
    title: 'أذكار الصباح والمساء وسنن اليوم',
    subtitle: 'تذكير لطيف بسورة الكهف يوم الجمعة وصيام الأيام البيض والوتر.',
    narration:
      'أذكار الصباح والمساء، المسبحة الإلكترونية، والتنبيه التلقائي للصلاة على النبي، وتذكير سورة الكهف والأيام البيض وصلاة الوتر.',
  },
  {
    id: 'cloud',
    badge: 'حفظ واسترجاع تلقائي',
    title: 'عباداتك محفوظة لا تضيع أبداً',
    subtitle: 'سجّل الدخول بحسابك لتستعيد صلواتك وختمتك وأذكارك من أي جهاز.',
    narration:
      'وبتسجيل الدخول بحساب جوجل، تُحفظ صلواتك وختمتك وقضاؤك في السحابة بأمان تام، وإذا أعدت الدخول من أي جهاز يعود كل شيء كما تركته.',
  },
  {
    id: 'closing',
    badge: 'مجاني بالكامل',
    title: 'ثبّت تطبيق «الحمدلله» على جهازك الآن',
    subtitle: 'شاركه مع أهلك وأصدقائك صدقة جارية تنفعك وتنفعهم كل يوم.',
    narration:
      'ثبّت تطبيق الحمدلله على هاتفك الآن في ثوانٍ، واستمتع به مجاناً بدون نت، وشاركه مع من تحب لتنال أجر الصدقة الجارية.',
  },
];

function wrapArabicLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPromoCanvasFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scenes: PromoScene[],
  elapsedSec: number,
  totalSec: number
) {
  const isPortrait = height > width;
  const clampedTotal = Math.max(1, totalSec);
  const overallProgress = Math.max(0, Math.min(1, elapsedSec / clampedTotal));

  const sceneCount = Math.max(1, scenes.length);
  const rawIndex = Math.min(sceneCount - 1, Math.floor(overallProgress * sceneCount));
  const sceneSpan = clampedTotal / sceneCount;
  const sceneElapsed = Math.max(0, elapsedSec - rawIndex * sceneSpan);
  const sceneProgress = Math.max(0, Math.min(1, sceneElapsed / Math.max(0.5, sceneSpan)));
  const scene = scenes[rawIndex] ?? scenes[0];

  // Smooth fade-in and subtle slide
  const enterAlpha = Math.min(1, sceneProgress / 0.14);
  const exitAlpha = sceneProgress > 0.9 ? Math.max(0.15, (1 - sceneProgress) / 0.1) : 1;
  const contentAlpha = Math.min(enterAlpha, exitAlpha);
  const slideOffset = (1 - Math.min(1, sceneProgress / 0.18)) * 22;

  // 1. Deep emerald sanctuary gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#071410');
  bgGrad.addColorStop(0.52, '#0E392B');
  bgGrad.addColorStop(1, '#06110D');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft floating warm gold & emerald aurora glows
  const t = elapsedSec * 0.45;
  const orb1X = width * (0.25 + 0.15 * Math.sin(t));
  const orb1Y = height * (0.28 + 0.1 * Math.cos(t * 0.8));
  const orb1 = ctx.createRadialGradient(orb1X, orb1Y, 10, orb1X, orb1Y, width * 0.48);
  orb1.addColorStop(0, 'rgba(52, 211, 153, 0.20)');
  orb1.addColorStop(1, 'rgba(52, 211, 153, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, width, height);

  const orb2X = width * (0.75 + 0.12 * Math.cos(t * 0.7));
  const orb2Y = height * (0.72 + 0.12 * Math.sin(t * 0.9));
  const orb2 = ctx.createRadialGradient(orb2X, orb2Y, 10, orb2X, orb2Y, width * 0.46);
  orb2.addColorStop(0, 'rgba(212, 180, 117, 0.22)');
  orb2.addColorStop(1, 'rgba(212, 180, 117, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, width, height);

  // 3. Subtle geometric border frame
  const pad = isPortrait ? 32 : 36;
  ctx.save();
  ctx.strokeStyle = 'rgba(212, 180, 117, 0.28)';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 28);
  ctx.stroke();
  ctx.restore();

  // 4. Top Brand Header: «الحمدلله»
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const topY = isPortrait ? 115 : 92;
  ctx.fillStyle = '#E3BF73';
  ctx.font = `700 ${isPortrait ? 30 : 28}px "Amiri", "IBM Plex Sans Arabic", serif`;
  ctx.fillText('تطبيق «الحمدلله» · رفيق المسلم اليومي', width / 2, topY);

  // Gold horizontal hairline
  const lineW = isPortrait ? 180 : 220;
  ctx.strokeStyle = 'rgba(212, 180, 117, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - lineW / 2, topY + 30);
  ctx.lineTo(width / 2 + lineW / 2, topY + 30);
  ctx.stroke();
  ctx.restore();

  // 5. Center Glass Card with Scene Title, Subtitle & Narration Subtitles
  const cardW = isPortrait ? width - 96 : width - 190;
  const cardH = isPortrait ? height * 0.56 : height * 0.56;
  const cardX = (width - cardW) / 2;
  const cardY = (height - cardH) / 2 + (isPortrait ? 10 : 12);

  ctx.save();
  ctx.globalAlpha = contentAlpha;

  // Translucent card container
  drawRoundedRectPath(ctx, cardX, cardY + slideOffset, cardW, cardH, 32);
  ctx.fillStyle = 'rgba(12, 26, 21, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const contentCenterX = width / 2;
  const textMaxW = cardW - (isPortrait ? 64 : 110);

  // Scene Badge
  const badgeFontSize = isPortrait ? 24 : 22;
  ctx.font = `700 ${badgeFontSize}px "IBM Plex Sans Arabic", sans-serif`;
  const badgeTextW = Math.min(textMaxW, ctx.measureText(scene.badge).width + 54);
  const badgeH = 48;
  const badgeY = cardY + slideOffset + (isPortrait ? 48 : 38);
  drawRoundedRectPath(ctx, contentCenterX - badgeTextW / 2, badgeY, badgeTextW, badgeH, 14);
  ctx.fillStyle = 'rgba(212, 180, 117, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 180, 117, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#F3DFAF';
  ctx.fillText(scene.badge, contentCenterX, badgeY + badgeH / 2 + 1);

  // Scene Main Title
  const titleFontSize = isPortrait ? 46 : 44;
  ctx.font = `700 ${titleFontSize}px "Amiri", "IBM Plex Sans Arabic", serif`;
  ctx.fillStyle = '#FFFFFF';
  const titleLines = wrapArabicLines(ctx, scene.title, textMaxW).slice(0, 3);
  const titleLineHeight = titleFontSize * 1.38;
  let curY = badgeY + badgeH + (isPortrait ? 72 : 58);
  for (const line of titleLines) {
    ctx.fillText(line, contentCenterX, curY);
    curY += titleLineHeight;
  }

  // Scene Subtitle
  const subFontSize = isPortrait ? 27 : 25;
  ctx.font = `500 ${subFontSize}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.fillStyle = '#BFE7D7';
  const subLines = wrapArabicLines(ctx, scene.subtitle, textMaxW).slice(0, 3);
  const subLineHeight = subFontSize * 1.48;
  curY += isPortrait ? 18 : 10;
  for (const line of subLines) {
    ctx.fillText(line, contentCenterX, curY);
    curY += subLineHeight;
  }

  // Soft golden caption bar near bottom of card showing voiceover phrase
  const capFontSize = isPortrait ? 22 : 20;
  ctx.font = `500 ${capFontSize}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.fillStyle = 'rgba(240, 237, 230, 0.86)';
  const capLines = wrapArabicLines(ctx, scene.narration, textMaxW).slice(0, 3);
  let capY = cardY + slideOffset + cardH - (capLines.length * capFontSize * 1.45) - 24;
  for (const line of capLines) {
    ctx.fillText(line, contentCenterX, capY);
    capY += capFontSize * 1.45;
  }

  ctx.restore();

  // 6. Footer Progress Track + Scene Dots + Call To Action
  const footerY = height - (isPortrait ? 92 : 76);
  const barW = isPortrait ? width - 120 : width - 220;
  const barX = (width - barW) / 2;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.font = `600 ${isPortrait ? 22 : 20}px "IBM Plex Sans Arabic", sans-serif`;
  ctx.fillStyle = '#2AD693';
  ctx.fillText('متاح الآن مجاناً بدون إنترنت · ثبّت التطبيق وشاركه كصدقة جارية', width / 2, footerY - 26);

  // Progress Bar Background
  drawRoundedRectPath(ctx, barX, footerY, barW, 8, 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();

  // RTL Progress Fill
  const fillW = Math.max(12, barW * overallProgress);
  drawRoundedRectPath(ctx, barX + (barW - fillW), footerY, fillW, 8, 4);
  ctx.fillStyle = '#E3BF73';
  ctx.fill();
  ctx.restore();
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteChars = atob(base64);
  const bytes = new Uint8Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    bytes[i] = byteChars.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function pickSupportedVideoMimeType(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

export const PromoVideoStudio: React.FC = () => {
  const [scenes, setScenes] = useState<PromoScene[]>(DEFAULT_SCENES);
  const [voiceName, setVoiceName] = useState<VoiceOptionId>('Charon');
  const [aspectFormat, setAspectFormat] = useState<AspectFormat>('portrait');
  const [tone, setTone] = useState<ScriptTone>('spiritual');

  const [generatingScript, setGeneratingScript] = useState(false);
  const [generatingVoice, setGeneratingVoice] = useState(false);
  const [exportingVideo, setExportingVideo] = useState(false);
  const [exportProgressPct, setExportProgressPct] = useState(0);

  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioDurationSec, setAudioDurationSec] = useState<number>(36);
  const [audioCacheKey, setAudioCacheKey] = useState<string>('');

  const [exportedVideoUrl, setExportedVideoUrl] = useState<string | null>(null);
  const [exportedVideoExt, setExportedVideoExt] = useState<string>('webm');

  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewAnimRef = useRef<number | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const fullScriptText = useMemo(
    () => scenes.map((s) => s.narration.trim()).filter(Boolean).join(' '),
    [scenes]
  );

  const desiredAudioKey = `${voiceName}::${fullScriptText}`;
  const hasReadyVoice = Boolean(audioBlob && audioCacheKey === desiredAudioKey);

  const dims = aspectFormat === 'portrait' ? { w: 720, h: 1280 } : { w: 1280, h: 720 };

  // Draw initial idle frame whenever scenes or aspect format change
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawPromoCanvasFrame(ctx, canvas.width, canvas.height, scenes, 0.8, audioDurationSec);
  }, [scenes, aspectFormat, audioDurationSec]);

  useEffect(() => {
    return () => {
      if (previewAnimRef.current) cancelAnimationFrame(previewAnimRef.current);
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      if (exportedVideoUrl) {
        URL.revokeObjectURL(exportedVideoUrl);
      }
    };
  }, [exportedVideoUrl]);

  const stopPreview = () => {
    if (previewAnimRef.current) {
      cancelAnimationFrame(previewAnimRef.current);
      previewAnimRef.current = null;
    }
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
    }
    setIsPreviewPlaying(false);
  };

  const ensureCalmMaleVoiceover = async (): Promise<{ blob: Blob; durationSec: number } | null> => {
    if (audioBlob && audioCacheKey === desiredAudioKey) {
      return { blob: audioBlob, durationSec: audioDurationSec };
    }

    setErrorMessage(null);
    setGeneratingVoice(true);
    setStatusMessage('جاري توليد التعليق الصوتي بصوت رجولي ناعم وهادئ...');

    try {
      const res = await fetch('/api/promo-video/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scriptText: fullScriptText,
          voiceName,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        audioBase64?: string;
        mimeType?: string;
        messageAr?: string;
      };

      if (!res.ok || !data.ok || !data.audioBase64) {
        throw new Error(data.messageAr || 'تعذر توليد التعليق الصوتي حالياً.');
      }

      const blob = base64ToBlob(data.audioBase64, data.mimeType || 'audio/wav');

      // Measure real audio duration using AudioContext
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const tempCtx = new AudioCtx();
      const buf = await tempCtx.decodeAudioData(await blob.arrayBuffer());
      const measuredDuration = Math.max(8, buf.duration + 1.2);
      await tempCtx.close().catch(() => {});

      setAudioBlob(blob);
      setAudioDurationSec(measuredDuration);
      setAudioCacheKey(desiredAudioKey);
      setStatusMessage(
        `تم تجهيز التعليق الصوتي الهادئ بنجاح (${toArabicIndicDigits(Math.round(measuredDuration))} ثانية).`
      );
      return { blob, durationSec: measuredDuration };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'تعذر الاتصال بخدمة الصوت الآن. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.';
      setErrorMessage(msg);
      setStatusMessage(null);
      return null;
    } finally {
      setGeneratingVoice(false);
    }
  };

  const handleRegenerateScript = async () => {
    stopPreview();
    setErrorMessage(null);
    setGeneratingScript(true);
    setStatusMessage('جاري كتابة سيناريو إعلاني دافئ جديد لتطبيق الحمدلله...');

    try {
      const res = await fetch('/api/promo-video/script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tone }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        scenes?: PromoScene[];
        messageAr?: string;
      };

      if (!res.ok || !data.ok || !Array.isArray(data.scenes) || data.scenes.length === 0) {
        throw new Error(data.messageAr || 'تعذر توليد سيناريو جديد حالياً.');
      }

      setScenes(data.scenes.slice(0, 8));
      setAudioBlob(null);
      setAudioCacheKey('');
      setStatusMessage('تم تحديث السيناريو بنجاح! اضغط الآن على إنشاء الفيديو بالصوت.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر توليد السيناريو الآن.');
      setStatusMessage(null);
    } finally {
      setGeneratingScript(false);
    }
  };

  const handleTogglePreview = async () => {
    if (isPreviewPlaying) {
      stopPreview();
      return;
    }

    const ready = await ensureCalmMaleVoiceover();
    if (!ready) return;

    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const audioUrl = URL.createObjectURL(ready.blob);
    const audio = new Audio(audioUrl);
    previewAudioRef.current = audio;

    setIsPreviewPlaying(true);
    const startMs = performance.now();

    const step = () => {
      const elapsed = (performance.now() - startMs) / 1000;
      drawPromoCanvasFrame(ctx, canvas.width, canvas.height, scenes, elapsed, ready.durationSec);
      if (elapsed >= ready.durationSec) {
        URL.revokeObjectURL(audioUrl);
        stopPreview();
        return;
      }
      previewAnimRef.current = requestAnimationFrame(step);
    };

    audio.play().catch(() => {});
    previewAnimRef.current = requestAnimationFrame(step);
  };

  const handleDownloadAudioOnly = async () => {
    const ready = await ensureCalmMaleVoiceover();
    if (!ready) return;
    const url = URL.createObjectURL(ready.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alhamdulillah-calm-male-voiceover.wav';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportFullVideoWithVoice = async () => {
    stopPreview();
    setErrorMessage(null);

    if (typeof MediaRecorder === 'undefined') {
      setErrorMessage('متصفحك الحالي لا يدعم تصدير الفيديو المباشر. يمكنك تحميل التعليق الصوتي كملف WAV.');
      return;
    }

    const ready = await ensureCalmMaleVoiceover();
    if (!ready) return;

    setExportingVideo(true);
    setExportProgressPct(1);
    setStatusMessage('جاري تصوير وتجهيز فيديو الإعلان بالصوت الهادئ للتحميل على جهازك...');

    try {
      const renderCanvas = document.createElement('canvas');
      renderCanvas.width = dims.w;
      renderCanvas.height = dims.h;
      const renderCtx = renderCanvas.getContext('2d');
      if (!renderCtx) throw new Error('تعذر تهيئة لوحة الرسم');

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      await audioCtx.resume();
      const voiceBuffer = await audioCtx.decodeAudioData(await ready.blob.arrayBuffer());
      const dest = audioCtx.createMediaStreamDestination();

      // Primary Calm Male Voiceover
      const voiceSource = audioCtx.createBufferSource();
      voiceSource.buffer = voiceBuffer;
      const voiceGain = audioCtx.createGain();
      voiceGain.gain.value = 1.0;
      voiceSource.connect(voiceGain);
      voiceGain.connect(dest);

      // Gentle atmospheric sanctuary pad behind voice (-26dB, unobtrusive harmonic warmth)
      const padGain = audioCtx.createGain();
      padGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      padGain.gain.linearRampToValueAtTime(0.025, audioCtx.currentTime + 1.5);
      padGain.gain.setValueAtTime(0.025, audioCtx.currentTime + Math.max(2, ready.durationSec - 1.5));
      padGain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + ready.durationSec);
      padGain.connect(dest);

      const osc1 = audioCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 146.83; // D3 warm drone
      osc1.connect(padGain);

      const osc2 = audioCtx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = 220.0; // A3 soft fifth
      osc2.connect(padGain);

      // Combine Canvas video stream + mixed Audio track
      const canvasStream = renderCanvas.captureStream(30);
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...dest.stream.getAudioTracks(),
      ]);

      const { mimeType, ext } = pickSupportedVideoMimeType();
      const recorder = new MediaRecorder(combinedStream, {
        mimeType,
        videoBitsPerSecond: 3_500_000,
        audioBitsPerSecond: 128_000,
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: mimeType }));
        };
      });

      drawPromoCanvasFrame(renderCtx, dims.w, dims.h, scenes, 0, ready.durationSec);
      recorder.start(250);
      osc1.start();
      osc2.start();
      voiceSource.start(audioCtx.currentTime + 0.35);

      const previewCtx = previewCanvasRef.current?.getContext('2d') ?? null;
      const totalMs = ready.durationSec * 1000;
      const startMs = performance.now();

      await new Promise<void>((resolve) => {
        const tick = () => {
          const elapsedMs = performance.now() - startMs;
          const elapsedSec = elapsedMs / 1000;
          drawPromoCanvasFrame(renderCtx, dims.w, dims.h, scenes, elapsedSec, ready.durationSec);
          if (previewCtx && previewCanvasRef.current) {
            drawPromoCanvasFrame(
              previewCtx,
              previewCanvasRef.current.width,
              previewCanvasRef.current.height,
              scenes,
              elapsedSec,
              ready.durationSec
            );
          }

          setExportProgressPct(Math.min(99, Math.round((elapsedMs / totalMs) * 100)));

          if (elapsedMs >= totalMs) {
            resolve();
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      recorder.stop();
      try {
        osc1.stop();
        osc2.stop();
        voiceSource.stop();
      } catch {
        // already stopped
      }

      const videoBlob = await recordingDone;
      await audioCtx.close().catch(() => {});

      const fileUrl = URL.createObjectURL(videoBlob);
      if (exportedVideoUrl) URL.revokeObjectURL(exportedVideoUrl);
      setExportedVideoUrl(fileUrl);
      setExportedVideoExt(ext);
      setExportProgressPct(100);
      setStatusMessage('تم إنشاء الفيديو بالصوت الهادئ بنجاح وجارٍ تنزيله على جهازك!');

      // Trigger direct download immediately
      const a = document.createElement('a');
      a.href = fileUrl;
      a.download = `alhamdulillah-promo-${aspectFormat}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'حدث خطأ أثناء تسجيل الفيديو. يرجى المحاولة مرة أخرى.'
      );
      setStatusMessage(null);
    } finally {
      setExportingVideo(false);
    }
  };

  return (
    <section className="glass-surface bg-white dark:bg-[#0D1E18] border border-[#0B5D47]/30 dark:border-[#2AD693]/30 rounded-2xl p-5 sm:p-7 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
            <Film className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              استوديو فيديو الإعلان بالصوت الهادئ
            </h2>
            <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
              أنشئ فيديو إعلاني احترافي لتطبيق «الحمدلله» بصوت رجل ناعم وهادئ يصل للقلب، وحمّله مباشرة على جهازك للمشاركة في الواتساب والريلز واليوتيوب.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportFullVideoWithVoice}
          disabled={exportingVideo || generatingVoice}
          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {exportingVideo ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="w-4 h-4" aria-hidden="true" />
          )}
          <span>
            {exportingVideo
              ? `جاري تجهيز الفيديو... ${toArabicIndicDigits(exportProgressPct)}٪`
              : 'إنشاء وتحميل الفيديو بالصوت الآن'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right Column: Live Canvas Preview & Exported Video Player */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#071410] p-3 flex flex-col items-center justify-center">
            <canvas
              ref={previewCanvasRef}
              width={dims.w}
              height={dims.h}
              className={`rounded-xl shadow-md max-w-full h-auto ${
                aspectFormat === 'portrait' ? 'max-h-[420px]' : 'w-full'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePreview}
              disabled={exportingVideo || generatingVoice}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl border border-[#0B5D47] dark:border-[#2AD693] bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693] text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-60"
            >
              {isPreviewPlaying ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>إيقاف المعاينة</span>
                </>
              ) : generatingVoice ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>جاري تحضير الصوت...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>معاينة الإعلان بالصوت</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadAudioOnly}
              disabled={exportingVideo || generatingVoice}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
            >
              <Volume2 className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
              <span>تحميل الصوت فقط (WAV)</span>
            </button>
          </div>

          {exportedVideoUrl && (
            <div className="rounded-2xl border border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>الفيديو جاهز للمشاهدة والتنزيل</span>
                </span>
                <a
                  href={exportedVideoUrl}
                  download={`alhamdulillah-promo-${aspectFormat}.${exportedVideoExt}`}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تنزيل مرة أخرى</span>
                </a>
              </div>
              <video
                src={exportedVideoUrl}
                controls
                playsInline
                className="w-full max-h-[260px] rounded-xl bg-black"
              />
            </div>
          )}
        </div>

        {/* Left Column: Voice Selection, Video Dimensions & Editable Scenes */}
        <div className="lg:col-span-7 space-y-5">
          {/* Format & Calm Male Voice Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 space-y-2.5">
              <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] flex items-center gap-1.5">
                <Mic className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                <span>نبرة الصوت الرجولي الهادئ</span>
              </span>
              <div className="space-y-2">
                {(
                  [
                    {
                      id: 'Charon' as VoiceOptionId,
                      title: 'صوت رجولي ناعم ودافئ (موصى به)',
                      desc: 'هادئ وواضح يلامس القلب دون تكلّف',
                    },
                    {
                      id: 'Fenrir' as VoiceOptionId,
                      title: 'صوت رجولي رخيم ووقور',
                      desc: 'نبرة وثائقية عميقة ومطمئنة',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      stopPreview();
                      setVoiceName(opt.id);
                    }}
                    className={`w-full text-right p-2.5 rounded-xl border transition-colors ${
                      voiceName === opt.id
                        ? 'border-[#0B5D47] dark:border-[#2AD693] bg-[#0B5D47]/10 dark:bg-[#2AD693]/12'
                        : 'border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18]'
                    }`}
                  >
                    <span className="block text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                      {opt.title}
                    </span>
                    <span className="block text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                      {opt.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 space-y-2.5">
              <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
                <span>مقاس الفيديو ونبرة الإعلان</span>
              </span>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    stopPreview();
                    setAspectFormat('portrait');
                  }}
                  className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                    aspectFormat === 'portrait'
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>طولي ريلز (٩:١٦)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopPreview();
                    setAspectFormat('landscape');
                  }}
                  className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                    aspectFormat === 'landscape'
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>أفقي عريض (١٦:٩)</span>
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as ScriptTone)}
                  aria-label="أسلوب سيناريو الإعلان"
                  className="flex-1 min-h-[38px] px-2.5 py-1 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  <option value="spiritual">سيناريو روحاني هادئ</option>
                  <option value="comprehensive">سيناريو شامل لجميع الميزات</option>
                  <option value="family">سيناريو عائلي ميسر</option>
                </select>
                <button
                  type="button"
                  onClick={handleRegenerateScript}
                  disabled={generatingScript || exportingVideo}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#B78428]/40 dark:border-[#E3BF73]/40 bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${generatingScript ? 'animate-spin' : ''}`} aria-hidden="true" />
                  <span>تجديد النص</span>
                </button>
              </div>
            </div>
          </div>

          {statusMessage && (
            <div className="rounded-xl border border-[#0B5D47]/30 bg-[#0B5D47]/10 dark:border-[#2AD693]/30 dark:bg-[#2AD693]/10 px-4 py-3 text-xs font-medium text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-between gap-2">
              <span>{statusMessage}</span>
              {hasReadyVoice && (
                <span className="text-[11px] font-bold whitespace-nowrap">الصوت جاهز</span>
              )}
            </div>
          )}

          {errorMessage && (
            <div className="rounded-xl border border-red-300 bg-red-50 dark:border-red-800/50 dark:bg-red-950/30 px-4 py-3 text-xs font-medium text-red-800 dark:text-red-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Scene Editor List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                مشاهد الإعلان ونص التعليق الصوتي ({toArabicIndicDigits(scenes.length)} مشاهد)
              </span>
              <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                يمكنك تعديل أي جملة قبل إنشاء الفيديو
              </span>
            </div>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pl-1">
              {scenes.map((sc, idx) => (
                <div
                  key={`${sc.id}-${idx}`}
                  className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0B5D47] dark:text-[#2AD693]">
                      {toArabicIndicDigits(idx + 1)}. {sc.badge}
                    </span>
                    <span className="text-[11px] text-[#B78428] dark:text-[#E3BF73] font-semibold truncate">
                      {sc.title}
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    value={sc.narration}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScenes((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, narration: val } : item))
                      );
                    }}
                    className="w-full rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] px-2.5 py-1.5 text-xs text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed focus:outline-none focus:border-[#0B5D47] dark:focus:border-[#2AD693]"
                    aria-label={`نص التعليق للمشهد ${idx + 1}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
