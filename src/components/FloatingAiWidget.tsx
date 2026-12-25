import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Film,
  GripVertical,
  ImagePlus,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import { speakArabicAnnouncement, stopArabicAnnouncement } from '../utils/arabicAnnouncement';
import { useArabicVoiceInput } from '../hooks/useArabicVoiceInput';
import { useDraggableFloatingButton } from '../hooks/useDraggableFloatingButton';
import {
  type AiMediaAttachment,
  formatFileSizeAr,
  prepareAiMediaAttachment,
} from '../utils/aiMediaHelper';
import { AiRichText } from './AiRichText';
import {
  AI_CHAT_SYNC_EVENT,
  AI_MODES,
  AI_OPEN_WIDGET_EVENT,
  AI_QUICK_PROMPTS,
  type AiChatMessage,
  type AiModeId,
  loadAiChatHistory,
  loadAiMode,
  saveAiChatHistory,
  saveAiMode,
} from '../utils/aiChatStorage';

interface FloatingAiWidgetProps {
  onExpandFull: () => void;
  hidden?: boolean;
  raised?: boolean; // when radio mini-player is open
  floatingLocked?: boolean;
  ownerNotice?: string;
}

const SOURCE_ID = 'floating-ai-widget';

const QUICK_FOLLOW_UPS: { label: string; prompt: string }[] = [
  { label: 'وضّح أكثر', prompt: 'وضّح لي هذه النقطة أكثر بمثال مبسط.' },
  { label: 'لخّص في ٣ نقاط', prompt: 'لخّص الإجابة السابقة في ٣ نقاط قصيرة واضحة.' },
  { label: 'مثال عملي', prompt: 'أعطني مثالاً عملياً أطبّقه اليوم.' },
  { label: 'دعاء مناسب', prompt: 'اكتب دعاءً قصيراً ومناسباً لهذا الموضوع.' },
];

export const FloatingAiWidget: React.FC<FloatingAiWidgetProps> = ({
  onExpandFull,
  hidden = false,
  raised = false,
  floatingLocked = false,
  ownerNotice = '',
}) => {
  const [open, setOpen] = useState(false);
  const fabDrag = useDraggableFloatingButton({
    storageId: 'ai_assistant',
    side: 'left',
    raised,
    locked: floatingLocked,
    buttonWidth: 162,
    buttonHeight: 54,
  });

  const [messages, setMessages] = useState<AiChatMessage[]>(() => loadAiChatHistory());
  const [mode, setMode] = useState<AiModeId>(() => loadAiMode());
  const [surahContext, setSurahContext] = useState<string>('');
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<AiMediaAttachment | null>(null);
  const [isPreparingMedia, setIsPreparingMedia] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeModeMeta = useMemo(
    () => AI_MODES.find((m) => m.id === mode) ?? AI_MODES[0],
    [mode]
  );

  const modePrompts = useMemo(
    () => AI_QUICK_PROMPTS.filter((p) => p.mode === mode),
    [mode]
  );

  const onVoiceTranscript = useCallback((spoken: string) => {
    setInput((prev) => (prev ? `${prev} ${spoken}` : spoken).slice(0, 1500));
    window.setTimeout(() => inputRef.current?.focus(), 60);
  }, []);

  const voice = useArabicVoiceInput(onVoiceTranscript);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<{ messages?: AiChatMessage[]; sourceId?: string }>).detail;
      if (!detail || detail.sourceId === SOURCE_ID) return;
      if (Array.isArray(detail.messages)) {
        setMessages(detail.messages);
      }
    };
    window.addEventListener(AI_CHAT_SYNC_EVENT, onSync);
    return () => window.removeEventListener(AI_CHAT_SYNC_EVENT, onSync);
  }, []);

  const clearAttachment = useCallback(() => {
    setAttachment((prev) => {
      if (prev?.type === 'video' && prev.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return null;
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setIsPreparingMedia(true);
    try {
      const prepared = await prepareAiMediaAttachment(file);
      clearAttachment();
      setAttachment(prepared);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تحميل الملف.');
    } finally {
      setIsPreparingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const commitMessages = useCallback((updater: (prev: AiChatMessage[]) => AiChatMessage[]) => {
    setMessages((prev) => {
      const next = updater(prev);
      saveAiChatHistory(next, SOURCE_ID);
      return next;
    });
  }, []);

  const sendQuestion = useCallback(
    async (
      rawQuestion: string,
      overrideMode?: AiModeId,
      overrideContext?: string,
      mediaOverride?: AiMediaAttachment | null
    ) => {
      const activeMedia = mediaOverride !== undefined ? mediaOverride : attachment;
      const clean = rawQuestion.trim();
      if ((!clean && !activeMedia) || isStreaming) return;

      if (!navigator.onLine) {
        setErrorMsg('المساعد الذكي يحتاج اتصالاً بالإنترنت الآن، ويمكنك مراجعة إجاباتك السابقة.');
        return;
      }

      const targetMode = overrideMode ?? mode;
      const targetContext = overrideContext ?? surahContext;
      const displayQuestion =
        clean ||
        (activeMedia?.type === 'video'
          ? 'اشرح وحلّل هذا الفيديو من فضلك.'
          : 'اشرح وحلّل هذه الصورة من فضلك.');

      setErrorMsg(null);
      voice.clearVoiceError();
      const userMsg: AiChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        text: displayQuestion,
        createdAt: Date.now(),
        mode: targetMode,
        mediaKind: activeMedia?.type,
        mediaName: activeMedia?.fileName,
      };
      const assistantId = `a_${Date.now() + 1}`;
      const historySnapshot = messages
        .filter((m) => m.text.trim().length > 0)
        .slice(-14)
        .map((m) => ({
          role: m.role,
          text: m.text,
        }));

      commitMessages((prev) => [
        ...prev,
        userMsg,
        { id: assistantId, role: 'assistant', text: '', createdAt: Date.now(), mode: targetMode },
      ]);
      setInput('');
      const mediaPayload = activeMedia
        ? {
            type: activeMedia.type,
            mimeType: activeMedia.mimeType,
            data: activeMedia.data,
          }
        : undefined;
      clearAttachment();
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch('/api/islamic-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: displayQuestion,
            history: historySnapshot,
            mode: targetMode,
            surahContext: targetContext || undefined,
            media: mediaPayload,
            stream: true,
          }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          const errBody = await response.json().catch(() => null);
          setErrorMsg(
            (errBody as { messageAr?: string } | null)?.messageAr ||
              'تعذر الاتصال بالمساعد الذكي الآن، حاول مرة أخرى.'
          );
          commitMessages((prev) => prev.filter((m) => m.id !== assistantId || m.text.length > 0));
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() ?? '';

          for (const evt of events) {
            for (const line of evt.split('\n')) {
              if (!line.startsWith('data:')) continue;
              const rawJson = line.slice(5).trim();
              if (!rawJson) continue;
              try {
                const payload = JSON.parse(rawJson) as {
                  delta?: string;
                  done?: boolean;
                  error?: string;
                };
                if (payload.error) {
                  setErrorMsg(payload.error);
                } else if (payload.delta) {
                  commitMessages((prev) =>
                    prev.map((m) =>
                      m.id === assistantId ? { ...m, text: m.text + payload.delta } : m
                    )
                  );
                }
              } catch {
                // ignore partial frame
              }
            }
          }
        }

        commitMessages((prev) => prev.filter((m) => m.id !== assistantId || m.text.trim().length > 0));
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          setErrorMsg('انقطع الاتصال أثناء الإجابة، حاول مرة أخرى.');
        }
        commitMessages((prev) => prev.filter((m) => m.id !== assistantId || m.text.trim().length > 0));
      } finally {
        abortRef.current = null;
        setIsStreaming(false);
        window.setTimeout(() => inputRef.current?.focus(), 80);
      }
    },
    [attachment, clearAttachment, commitMessages, isStreaming, messages, mode, surahContext, voice]
  );

  // Listen for cross-app requests to open the AI widget in a specialist mode
  useEffect(() => {
    const onOpenWidget = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          mode?: AiModeId;
          prompt?: string;
          surahContext?: string;
          autoSend?: boolean;
        }>
      ).detail;
      if (!detail) return;
      if (detail.mode) {
        setMode(detail.mode);
        saveAiMode(detail.mode);
      }
      if (typeof detail.surahContext === 'string') {
        setSurahContext(detail.surahContext);
      }
      setOpen(true);
      if (detail.prompt) {
        if (detail.autoSend) {
          window.setTimeout(() => {
            void sendQuestion(detail.prompt!, detail.mode, detail.surahContext, null);
          }, 120);
        } else {
          setInput(detail.prompt);
        }
      }
    };
    window.addEventListener(AI_OPEN_WIDGET_EVENT, onOpenWidget);
    return () => window.removeEventListener(AI_OPEN_WIDGET_EVENT, onOpenWidget);
  }, [sendQuestion]);

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
        inputRef.current?.focus();
      }, 120);
    }
  }, [open, messages.length]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      stopArabicAnnouncement();
    };
  }, []);

  if (hidden) return null;

  const handleModeChange = (nextMode: AiModeId) => {
    setMode(nextMode);
    saveAiMode(nextMode);
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const handleCopy = async (msg: AiChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((curr) => (curr === msg.id ? null : curr)), 1600);
    } catch {
      // ignore
    }
  };

  const handleSpeak = async (msg: AiChatMessage) => {
    if (speakingId === msg.id) {
      stopArabicAnnouncement();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(msg.id);
    await speakArabicAnnouncement(msg.text.replace(/\*\*/g, '').slice(0, 520), {
      prefixChime: false,
      voiceName: 'Charon',
      onEnd: () => setSpeakingId((curr) => (curr === msg.id ? null : curr)),
    });
  };

  const bottomPositionClass = raised
    ? 'bottom-40 md:bottom-24'
    : 'bottom-20 md:bottom-6';

  return (
    <>
      {/* Draggable Floating Launch Button */}
      {!open && (
        <button
          ref={fabDrag.btnRef}
          type="button"
          style={{
            ...fabDrag.style,
            backgroundColor: 'var(--app-accent, #0B5D47)',
            borderColor: 'var(--app-gold, #D4AF5A)',
          }}
          {...fabDrag.bindDrag}
          onClick={fabDrag.wrapClick(() => setOpen(true))}
          aria-label="افتح المساعد الذكي العائم"
          title={floatingLocked ? 'اسأل الذكاء الاصطناعي' : 'اضغط للفتح أو اسحب لتحريك الزر في أي مكان'}
          className={`z-40 h-13 sm:h-14 pl-4 pr-2.5 rounded-full border-2 text-white shadow-xl select-none inline-flex items-center gap-1.5 ${
            fabDrag.isDragging ? 'scale-[1.06] shadow-2xl ring-2 ring-[#E7C97E]/70' : 'hover:scale-[1.03] active:scale-[0.97]'
          }`}
        >
          {!floatingLocked && (
            <GripVertical className="w-3.5 h-3.5 text-[#F4D992]/75 shrink-0" aria-hidden="true" />
          )}
          <span className="flex items-center justify-center w-7 h-7 rounded-full bg-white/15 shrink-0">
            <Bot className="w-4.5 h-4.5 text-[#F4D992]" aria-hidden="true" />
          </span>
          <span className="text-xs sm:text-sm font-bold whitespace-nowrap">المساعد الذكي</span>
        </button>
      )}

      {/* Expandable Floating Chat Drawer */}
      {open && (
        <section
          aria-label="المساعد الذكي العائم"
          className={`fixed left-3 right-3 sm:right-auto sm:left-6 ${bottomPositionClass} z-50 sm:w-[420px] h-[575px] max-h-[78vh] rounded-3xl border border-[#D4AF5A]/55 bg-[#FAF6EE] dark:bg-[#05261E] shadow-2xl flex flex-col overflow-hidden`}
        >
          {/* Header */}
          <header
            style={{ backgroundColor: 'var(--app-accent-light, #0B5D47)' }}
            className="px-4 py-3 text-white flex items-center justify-between gap-2 border-b border-[#D4AF5A]/45 shrink-0"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white/15 border border-[#D4AF5A]/50 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-[#F4D992]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-amiri text-lg font-bold leading-none truncate">
                  {activeModeMeta.label}
                </h2>
                <p className="text-[10px] text-white/80 mt-0.5 truncate">
                  {surahContext ? `السورة النشطة: ${surahContext}` : 'يدعم النص والصوت والصور والفيديو'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    stopArabicAnnouncement();
                    setSpeakingId(null);
                    setErrorMsg(null);
                    clearAttachment();
                    commitMessages(() => []);
                  }}
                  aria-label="مسح المحادثة"
                  title="محادثة جديدة"
                  className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-[#F4D992]" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onExpandFull();
                }}
                aria-label="فتح في شاشة كاملة"
                title="توسيع للشاشة الكاملة"
                className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center transition-colors"
              >
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="تصغير المساعد الذكي"
                title="إغلاق"
                className="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          {ownerNotice && (
            <div className="px-3.5 py-1.5 bg-[#D4AF5A]/22 dark:bg-[#D4AF5A]/15 border-b border-[#D4AF5A]/40 text-[11px] font-bold text-[#6E4D12] dark:text-[#F5D996] shrink-0">
              {ownerNotice}
            </div>
          )}

          {/* Compact Specialist Mode Switcher */}
          <div className="px-2.5 py-2 border-b border-[#E6DEC9] dark:border-[#D4AF5A]/20 bg-[#F4EEE0] dark:bg-[#041E18] flex items-center gap-1 overflow-x-auto shrink-0">
            {AI_MODES.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeChange(m.id)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#123A2E] text-[#FAF6EE] dark:bg-[#D4AF5A] dark:text-[#08221B]'
                      : 'text-[#495E55] dark:text-[#C5D8D0] hover:bg-white/70 dark:hover:bg-white/8'
                  }`}
                >
                  {m.shortLabel}
                </button>
              );
            })}
            {surahContext && (
              <button
                type="button"
                onClick={() => setSurahContext('')}
                title="إلغاء ربط السورة"
                className="min-h-[30px] px-2 rounded-lg border border-[#D4AF5A]/45 text-[10px] font-bold text-[#8A5F14] dark:text-[#F5D996] whitespace-nowrap shrink-0 inline-flex items-center gap-1"
              >
                <span>{surahContext}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>

          {!isOnline && (
            <div className="px-3.5 py-2 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300/60 flex items-center gap-2 text-[11px] font-medium text-amber-900 dark:text-amber-200 shrink-0">
              <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>لا يوجد إنترنت حالياً — المحادثة السابقة محفوظة</span>
            </div>
          )}

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {messages.length === 0 ? (
              <div className="space-y-3 pt-1">
                <div className="text-center space-y-1">
                  <p className="font-amiri text-xl font-bold text-[#123A2E] dark:text-[#E7C97E]">
                    {activeModeMeta.label}
                  </p>
                  <p className="text-[11px] text-[#495E55] dark:text-[#BFD3CB] leading-relaxed">
                    {activeModeMeta.description}. أرفق صورة أو فيديو قصيراً لتحليله أو تحدّث بصوتك.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8A5F14] dark:text-[#E7C97E]">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    <span>اقتراحات هذا الوضع:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {modePrompts.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        disabled={isStreaming}
                        onClick={() => void sendQuestion(item.prompt)}
                        className="px-2.5 py-1.5 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#082E25] hover:border-[#0B5D47] dark:hover:border-[#E7C97E] text-[11px] font-semibold text-[#123A2E] dark:text-[#FAF6EE] transition-colors"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}
                  >
                    <article
                      className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 space-y-2 text-xs leading-relaxed ${
                        isUser
                          ? 'bg-[#123A2E] text-[#FAF6EE] border border-[#D4AF5A]/45'
                          : 'bg-white dark:bg-[#083026] text-[#0E1D17] dark:text-[#FAF6EE] border border-[#DFD5BE] dark:border-[#D4AF5A]/30'
                      }`}
                    >
                      {msg.mediaKind && (
                        <div className="inline-flex items-center gap-1 text-[10px] font-bold text-[#F5D996]">
                          {msg.mediaKind === 'video' ? (
                            <Film className="w-3 h-3" aria-hidden="true" />
                          ) : (
                            <ImagePlus className="w-3 h-3" aria-hidden="true" />
                          )}
                          <span>{msg.mediaKind === 'video' ? 'فيديو مرفق' : 'صورة مرفقة'}</span>
                        </div>
                      )}
                      {isUser ? (
                        <div className="whitespace-pre-line">{msg.text}</div>
                      ) : msg.text ? (
                        <AiRichText text={msg.text} />
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[#5B685F] dark:text-[#9CBAB0]">
                          <span className="inline-flex items-center gap-1" aria-hidden="true">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0B5D47] dark:bg-[#2AD693] animate-bounce" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0B5D47] dark:bg-[#2AD693] animate-bounce [animation-delay:120ms]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0B5D47] dark:bg-[#2AD693] animate-bounce [animation-delay:240ms]" />
                          </span>
                          <span>{isStreaming ? 'يكتب الآن...' : ''}</span>
                        </span>
                      )}

                      {!isUser && msg.text.trim().length > 0 && (
                        <div className="pt-1.5 border-t border-[#E6DEC9] dark:border-[#D4AF5A]/20 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg)}
                            className="px-2 py-1 rounded-lg border border-[#DFD5BE] dark:border-[#D4AF5A]/30 text-[10px] font-semibold text-[#123A2E] dark:text-[#E7C97E] inline-flex items-center gap-1"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3 h-3 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                                <span>نُسخ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" aria-hidden="true" />
                                <span>نسخ</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleSpeak(msg)}
                            className={`px-2 py-1 rounded-lg border text-[10px] font-semibold inline-flex items-center gap-1 ${
                              speakingId === msg.id
                                ? 'border-red-600 bg-red-600 text-white'
                                : 'border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693]'
                            }`}
                          >
                            {speakingId === msg.id ? (
                              <>
                                <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                                <span>إيقاف</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3 h-3" aria-hidden="true" />
                                <span>استماع</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </article>
                  </div>
                );
              })
            )}
            {!isStreaming &&
              messages.length > 0 &&
              messages[messages.length - 1]?.role === 'assistant' &&
              messages[messages.length - 1]?.text.trim().length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {QUICK_FOLLOW_UPS.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => void sendQuestion(chip.prompt)}
                      className="px-2.5 py-1 rounded-full border border-[#D4AF5A]/45 bg-[#F4EEE0] dark:bg-[#082E25] hover:border-[#0B5D47] dark:hover:border-[#E7C97E] text-[10px] font-bold text-[#123A2E] dark:text-[#E7C97E] transition-colors"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}
            <div ref={listEndRef} />
          </div>

          {/* Attached Image/Video Preview */}
          {(attachment || isPreparingMedia) && (
            <div className="mx-3 mb-2 rounded-2xl border border-[#D4AF5A]/45 bg-white dark:bg-[#082E25] p-2 flex items-center gap-2.5 shrink-0">
              {isPreparingMedia ? (
                <div className="flex items-center gap-2 text-xs text-[#495E55] dark:text-[#BFD3CB]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#B78428]" aria-hidden="true" />
                  <span>جاري تجهيز الملف...</span>
                </div>
              ) : attachment ? (
                <>
                  {attachment.type === 'image' ? (
                    <img
                      src={attachment.previewUrl}
                      alt="معاينة الصورة المرفقة"
                      className="w-11 h-11 rounded-xl object-cover border border-[#DFD5BE] shrink-0"
                    />
                  ) : (
                    <video
                      src={attachment.previewUrl}
                      className="w-14 h-11 rounded-xl object-cover border border-[#DFD5BE] shrink-0 bg-black"
                      muted
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-[#0E1D17] dark:text-[#FAF6EE] truncate">
                      {attachment.type === 'video' ? 'فيديو جاهز للتحليل' : 'صورة جاهزة للتحليل'}
                    </p>
                    <p className="text-[10px] text-[#5B685F] dark:text-[#9CBAB0] truncate">
                      {attachment.fileName} · {formatFileSizeAr(attachment.sizeBytes)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearAttachment}
                    aria-label="إزالة الملف المرفق"
                    className="w-7 h-7 rounded-lg border border-red-300 dark:border-red-800/60 text-red-700 dark:text-red-300 flex items-center justify-center shrink-0"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>
          )}

          {(errorMsg || voice.voiceError) && (
            <div className="mx-3 mb-2 rounded-xl border border-red-300 dark:border-red-800/60 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-[11px] font-semibold text-red-700 dark:text-red-300 shrink-0">
              {errorMsg || voice.voiceError}
            </div>
          )}

          {/* Input with Photo/Video Picker + Arabic Voice Mic */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="p-2.5 border-t border-[#E6DEC9] dark:border-[#D4AF5A]/20 bg-white/95 dark:bg-[#041E18] flex items-center gap-1.5 shrink-0"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={isStreaming || isPreparingMedia}
              onClick={() => fileInputRef.current?.click()}
              aria-label="إرفاق صورة أو فيديو للذكاء الاصطناعي"
              title="أرِ الذكاء الاصطناعي صورة أو فيديو"
              className="min-h-[42px] min-w-[42px] rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-[#FAF6EE] dark:bg-[#06251D] text-[#B78428] dark:text-[#E7C97E] hover:border-[#D4AF5A] inline-flex items-center justify-center shrink-0 disabled:opacity-45"
            >
              <ImagePlus className="w-4 h-4" aria-hidden="true" />
            </button>

            {voice.supported && (
              <button
                type="button"
                onClick={voice.toggle}
                disabled={isStreaming}
                aria-label={voice.listening ? 'إيقاف الميكروفون' : 'تحدّث بسؤالك'}
                title={voice.listening ? 'جاري الاستماع...' : 'اسأل بالصوت'}
                className={`min-h-[42px] min-w-[42px] rounded-xl border inline-flex items-center justify-center shrink-0 transition-colors ${
                  voice.listening
                    ? 'bg-red-600 border-red-700 text-white'
                    : 'bg-[#FAF6EE] dark:bg-[#06251D] border-[#DFD5BE] dark:border-[#D4AF5A]/30 text-[#0B5D47] dark:text-[#E7C97E] hover:border-[#0B5D47]'
                }`}
              >
                {voice.listening ? (
                  <MicOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            )}

            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1500}
              disabled={isStreaming}
              placeholder={
                attachment
                  ? 'اكتب سؤالك عن الملف أو اضغط إرسال...'
                  : voice.listening
                  ? 'تحدث الآن...'
                  : activeModeMeta.placeholder
              }
              aria-label="اكتب سؤالك للمساعد الذكي"
              className="flex-1 min-h-[42px] px-3 py-1.5 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-[#FAF6EE] dark:bg-[#06251D] text-xs text-[#0E1D17] dark:text-[#EDF5F1] placeholder:text-[#62776E] focus:outline-none focus:border-[#0B5D47] dark:focus:border-[#E7C97E]"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={handleStopStream}
                aria-label="إيقاف الإجابة"
                className="min-h-[42px] px-3 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>إيقاف</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() && !attachment}
                aria-label="إرسال السؤال"
                style={{ backgroundColor: 'var(--app-accent-light, #0B5D47)' }}
                className="min-h-[42px] px-3.5 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 disabled:opacity-45"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </form>
        </section>
      )}
    </>
  );
};
