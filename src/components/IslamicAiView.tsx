import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Film,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Send,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import { speakArabicAnnouncement, stopArabicAnnouncement } from '../utils/arabicAnnouncement';
import { useArabicVoiceInput } from '../hooks/useArabicVoiceInput';
import {
  type AiMediaAttachment,
  formatFileSizeAr,
  prepareAiMediaAttachment,
} from '../utils/aiMediaHelper';
import { AiRichText } from './AiRichText';
import {
  AI_CHAT_SYNC_EVENT,
  AI_MODES,
  AI_QUICK_PROMPTS,
  type AiChatMessage,
  type AiModeId,
  loadAiChatHistory,
  loadAiMode,
  saveAiChatHistory,
  saveAiMode,
} from '../utils/aiChatStorage';

const SOURCE_ID = 'full-ai-view';

const QUICK_FOLLOW_UPS: { label: string; prompt: string }[] = [
  { label: 'وضّح أكثر', prompt: 'وضّح لي هذه النقطة أكثر بمثال مبسط.' },
  { label: 'لخّص في ٣ نقاط', prompt: 'لخّص الإجابة السابقة في ٣ نقاط قصيرة واضحة.' },
  { label: 'مثال عملي', prompt: 'أعطني مثالاً عملياً أطبّقه اليوم.' },
  { label: 'دعاء مناسب', prompt: 'اكتب دعاءً قصيراً ومناسباً لهذا الموضوع.' },
];

export const IslamicAiView: React.FC = () => {
  const [messages, setMessages] = useState<AiChatMessage[]>(() => loadAiChatHistory());
  const [mode, setMode] = useState<AiModeId>(() => loadAiMode());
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
  const abortControllerRef = useRef<AbortController | null>(null);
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
    setInput((prev) => (prev ? `${prev} ${spoken}` : spoken).slice(0, 2000));
  }, []);

  const voice = useArabicVoiceInput(onVoiceTranscript);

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

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      stopArabicAnnouncement();
    };
  }, []);

  const handleModeChange = (nextMode: AiModeId) => {
    setMode(nextMode);
    saveAiMode(nextMode);
  };

  const handleStopStream = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
  };

  const sendQuestion = async (questionText: string) => {
    const clean = questionText.trim();
    if ((!clean && !attachment) || isStreaming) return;

    if (!navigator.onLine) {
      setErrorMsg('المساعد الذكي يحتاج اتصالاً بالإنترنت لتوليد إجابة فورية، ويمكنك قراءة رسائلك السابقة أو استخدام البحث السريع بدون نت.');
      return;
    }

    const displayQuestion =
      clean ||
      (attachment?.type === 'video'
        ? 'اشرح وحلّل هذا الفيديو من فضلك.'
        : 'اشرح وحلّل هذه الصورة من فضلك.');

    setErrorMsg(null);
    voice.clearVoiceError();
    const userMsg: AiChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: displayQuestion,
      createdAt: Date.now(),
      mode,
      mediaKind: attachment?.type,
      mediaName: attachment?.fileName,
    };
    const assistantId = `a_${Date.now() + 1}`;
    const historySnapshot = messages
      .filter((m) => m.text.trim().length > 0)
      .slice(-14)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    const mediaPayload = attachment
      ? {
          type: attachment.type,
          mimeType: attachment.mimeType,
          data: attachment.data,
        }
      : undefined;

    commitMessages((prev) => [
      ...prev,
      userMsg,
      { id: assistantId, role: 'assistant', text: '', createdAt: Date.now(), mode },
    ]);
    setInput('');
    clearAttachment();
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/islamic-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: displayQuestion,
          history: historySnapshot,
          mode,
          media: mediaPayload,
          stream: true,
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        const errBody = await response.json().catch(() => null);
        const msg =
          (errBody as { messageAr?: string } | null)?.messageAr ||
          'تعذر الاتصال بالمساعد الذكي الآن، حاول مرة أخرى.';
        setErrorMsg(msg);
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
          const lines = evt.split('\n');
          for (const line of lines) {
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
        setErrorMsg('انقطع الاتصال أثناء الإجابة، يرجى المحاولة مرة أخرى.');
      }
      commitMessages((prev) => prev.filter((m) => m.id !== assistantId || m.text.trim().length > 0));
    } finally {
      abortControllerRef.current = null;
      setIsStreaming(false);
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleCopy = async (msg: AiChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleShare = async (msg: AiChatMessage) => {
    const shareText = `${msg.text.replace(/\*\*/g, '')}\n\n— من المساعد الذكي في تطبيق الحمدلله`;
    try {
      if (navigator.share) {
        await navigator.share({ text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        setCopiedId(msg.id);
        setTimeout(() => setCopiedId(null), 1600);
      }
    } catch {
      // ignore user cancel
    }
  };

  const handleSpeak = async (msg: AiChatMessage) => {
    if (speakingId === msg.id) {
      stopArabicAnnouncement();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(msg.id);
    await speakArabicAnnouncement(msg.text.replace(/\*\*/g, '').slice(0, 560), {
      prefixChime: false,
      voiceName: 'Charon',
      onEnd: () => setSpeakingId((curr) => (curr === msg.id ? null : curr)),
    });
  };

  const handleClearChat = () => {
    stopArabicAnnouncement();
    setSpeakingId(null);
    clearAttachment();
    commitMessages(() => []);
    setErrorMsg(null);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Canopy */}
      <section className="rounded-3xl bg-gradient-to-br from-[#143D31] via-[#0F3128] to-[#0A241D] text-[#FAF6EE] border border-[#D4AF5A]/45 p-5 sm:p-6 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-12 h-12 rounded-2xl bg-[#D4AF5A]/20 border border-[#D4AF5A]/50 text-[#E7C97E] flex items-center justify-center shrink-0">
              <Bot className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="space-y-1 min-w-0">
              <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FAF6EE]">
                الذكاء الاصطناعي المتخصص داخل الحمدلله
              </h1>
              <p className="text-xs sm:text-sm text-[#D7E6DF] leading-relaxed">
                اختر التخصص المناسب — عالم شرعي، معلم حفظ وتعاهد، تلخيص ودراسة، أدعية ورسائل، أو مساعد شامل — وأرفق صورة أو فيديو أو اسأل بصوتك.
              </p>
            </div>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearChat}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#D4AF5A]/40 bg-white/10 hover:bg-white/18 text-xs font-bold text-[#FAF6EE] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4 text-[#E7C97E]" aria-hidden="true" />
              <span>محادثة جديدة</span>
            </button>
          )}
        </div>

        {/* 5 Specialist Mode Tabs */}
        <div
          role="tablist"
          aria-label="تخصصات المساعد الذكي"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2"
        >
          {AI_MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleModeChange(m.id)}
                className={`min-h-[44px] px-3 py-2 rounded-2xl border text-right transition-colors ${
                  active
                    ? 'bg-[#D4AF5A] border-[#F4D992] text-[#08221B]'
                    : 'bg-white/6 border-[#D4AF5A]/25 text-[#FAF6EE] hover:bg-white/12'
                }`}
              >
                <span className="block text-xs font-extrabold whitespace-nowrap truncate">
                  {m.label}
                </span>
                <span
                  className={`block text-[10px] mt-0.5 truncate ${
                    active ? 'text-[#08221B]/80' : 'text-[#C8DDD3]'
                  }`}
                >
                  {m.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {!isOnline && (
        <div className="rounded-2xl border border-amber-400/50 bg-amber-50/90 dark:bg-amber-950/30 px-4 py-3 flex items-center gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          <WifiOff className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>
            أنت غير متصل بالإنترنت الآن. تبقى إجاباتك المحفوظة أعلاه متاحة، ويعمل البحث الشامل بدون نت في كل القرآن والأذكار والقصص.
          </span>
        </div>
      )}

      {/* Main Conversation Container */}
      <section className="rounded-3xl glass-surface border border-[#D8CEB8] dark:border-[#D4AF5A]/30 bg-white/92 dark:bg-[#052820]/90 overflow-hidden shadow-sm flex flex-col">
        {/* Quick Topic Chips for Active Mode */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E6DEC9] dark:border-[#D4AF5A]/20 bg-[#F8F3E7]/90 dark:bg-[#041E18] space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#8A5F14] dark:text-[#E7C97E]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>أسئلة سريعة لوضع «{activeModeMeta.label}»:</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {modePrompts.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={isStreaming}
                onClick={() => void sendQuestion(item.prompt)}
                className="min-h-[36px] px-3 py-1 rounded-xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#082B22] hover:border-[#123A2E] dark:hover:border-[#E7C97E] text-[11px] sm:text-xs font-semibold text-[#123A2E] dark:text-[#FAF6EE] transition-colors disabled:opacity-50"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Messages Thread */}
        <div className="p-4 sm:p-6 space-y-4 min-h-[300px] max-h-[540px] overflow-y-auto">
          {messages.length === 0 ? (
            <div className="py-10 text-center space-y-2 max-w-md mx-auto">
              <p className="font-amiri text-2xl font-bold text-[#123A2E] dark:text-[#E7C97E]">
                {activeModeMeta.label} جاهز لمساعدتك
              </p>
              <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#BFD3CB] leading-relaxed">
                {activeModeMeta.description}. يمكنك الكتابة أو التحدث بالميكروفون أو إرفاق صورة أو فيديو قصير لتحليله فوراً.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const msgModeLabel = msg.mode
                ? AI_MODES.find((m) => m.id === msg.mode)?.label
                : undefined;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}
                >
                  <article
                    className={`max-w-[92%] sm:max-w-[82%] rounded-2xl p-4 space-y-2.5 ${
                      isUser
                        ? 'bg-[#123A2E] text-[#FAF6EE] border border-[#D4AF5A]/45'
                        : 'bg-[#F8F3E7] dark:bg-[#082E25] text-[#0E1D17] dark:text-[#FAF6EE] border border-[#D8CEB8] dark:border-[#D4AF5A]/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[11px] font-bold">
                      <span className={isUser ? 'text-[#E7C97E]' : 'text-[#0B5D47] dark:text-[#2AD693]'}>
                        {isUser ? 'سؤالك' : msgModeLabel || 'المساعد الذكي الشامل'}
                      </span>
                      {msg.mediaKind && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#F5D996]">
                          {msg.mediaKind === 'video' ? (
                            <Film className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{msg.mediaKind === 'video' ? 'فيديو مرفق' : 'صورة مرفقة'}</span>
                        </span>
                      )}
                    </div>

                    <div className="text-xs sm:text-sm leading-relaxed">
                      {isUser ? (
                        <span className="whitespace-pre-line">{msg.text}</span>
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
                    </div>

                    {!isUser && msg.text.trim().length > 0 && (
                      <div className="pt-2 border-t border-[#E6DEC9] dark:border-[#D4AF5A]/20 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#04221B] text-[11px] font-semibold text-[#123A2E] dark:text-[#E7C97E] inline-flex items-center gap-1"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                              <span>نُسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>نسخ الإجابة</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleShare(msg)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#04221B] text-[11px] font-semibold text-[#123A2E] dark:text-[#FAF6EE] inline-flex items-center gap-1"
                        >
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>مشاركة</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleSpeak(msg)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                            speakingId === msg.id
                              ? 'border-red-600 bg-red-600 text-white'
                              : 'border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693]'
                          }`}
                        >
                          {speakingId === msg.id ? (
                            <>
                              <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                              <span>إيقاف الصوت</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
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
              <div className="flex flex-wrap gap-2 pt-1">
                {QUICK_FOLLOW_UPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => void sendQuestion(chip.prompt)}
                    className="min-h-[34px] px-3 py-1 rounded-full border border-[#D4AF5A]/45 bg-[#F8F3E7] dark:bg-[#082E25] hover:border-[#0B5D47] dark:hover:border-[#E7C97E] text-[11px] font-bold text-[#123A2E] dark:text-[#E7C97E] transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}
          <div ref={listEndRef} />
        </div>

        {/* Media Attachment Preview */}
        {(attachment || isPreparingMedia) && (
          <div className="mx-4 sm:mx-6 mb-3 rounded-2xl border border-[#D4AF5A]/45 bg-[#FBF7EE] dark:bg-[#082E25] p-2.5 flex items-center gap-3">
            {isPreparingMedia ? (
              <div className="flex items-center gap-2 text-xs text-[#495E55] dark:text-[#BFD3CB]">
                <Loader2 className="w-4 h-4 animate-spin text-[#B78428]" aria-hidden="true" />
                <span>جاري تجهيز الصورة أو الفيديو...</span>
              </div>
            ) : attachment ? (
              <>
                {attachment.type === 'image' ? (
                  <img
                    src={attachment.previewUrl}
                    alt="معاينة الصورة المرفقة"
                    className="w-14 h-14 rounded-xl object-cover border border-[#DFD5BE] shrink-0"
                  />
                ) : (
                  <video
                    src={attachment.previewUrl}
                    className="w-20 h-14 rounded-xl object-cover border border-[#DFD5BE] shrink-0 bg-black"
                    controls
                    muted
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#0E1D17] dark:text-[#FAF6EE] truncate">
                    {attachment.type === 'video' ? 'فيديو جاهز للتحليل' : 'صورة جاهزة للتحليل'}
                  </p>
                  <p className="text-[11px] text-[#5B685F] dark:text-[#9CBAB0] truncate">
                    {attachment.fileName} · {formatFileSizeAr(attachment.sizeBytes)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearAttachment}
                  aria-label="إزالة الملف المرفق"
                  className="w-8 h-8 rounded-xl border border-red-300 dark:border-red-800/60 text-red-700 dark:text-red-300 flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
        )}

        {(errorMsg || voice.voiceError) && (
          <div className="mx-4 sm:mx-6 mb-3 rounded-xl border border-red-300 dark:border-red-800/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
            {errorMsg || voice.voiceError}
          </div>
        )}

        {/* Composer Form with Photo/Video Picker + Arabic Voice Input */}
        <form
          onSubmit={handleSubmit}
          className="p-3.5 sm:p-4 border-t border-[#E6DEC9] dark:border-[#D4AF5A]/20 bg-[#F8F3E7]/90 dark:bg-[#041E18] flex items-center gap-2"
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
            className="min-h-[46px] px-3 rounded-2xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#06231C] text-[#B78428] dark:text-[#E7C97E] hover:border-[#D4AF5A] inline-flex items-center justify-center gap-1.5 shrink-0 text-xs font-bold disabled:opacity-45"
          >
            <ImagePlus className="w-4.5 h-4.5" aria-hidden="true" />
            <span className="hidden sm:inline">صورة/فيديو</span>
          </button>

          {voice.supported && (
            <button
              type="button"
              onClick={voice.toggle}
              disabled={isStreaming}
              aria-label={voice.listening ? 'إيقاف الميكروفون' : 'تحدّث بسؤالك'}
              className={`min-h-[46px] min-w-[46px] rounded-2xl border inline-flex items-center justify-center shrink-0 transition-colors ${
                voice.listening
                  ? 'bg-red-600 border-red-700 text-white'
                  : 'bg-white dark:bg-[#06231C] border-[#DFD5BE] dark:border-[#D4AF5A]/30 text-[#0B5D47] dark:text-[#E7C97E] hover:border-[#0B5D47]'
              }`}
            >
              {voice.listening ? (
                <MicOff className="w-4.5 h-4.5" aria-hidden="true" />
              ) : (
                <Mic className="w-4.5 h-4.5" aria-hidden="true" />
              )}
            </button>
          )}

          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={2000}
            disabled={isStreaming}
            placeholder={
              attachment
                ? 'اكتب سؤالك عن الصورة/الفيديو أو اضغط إرسال...'
                : voice.listening
                ? 'تحدث الآن...'
                : activeModeMeta.placeholder
            }
            aria-label="اكتب سؤالك للمساعد الذكي"
            className="flex-1 min-h-[46px] px-4 py-2 rounded-2xl border border-[#DFD5BE] dark:border-[#D4AF5A]/30 bg-white dark:bg-[#06231C] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] placeholder:text-[#62776E] focus:outline-none focus:border-[#123A2E] dark:focus:border-[#E7C97E]"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={handleStopStream}
              className="min-h-[46px] px-4 py-2 rounded-2xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>إيقاف</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() && !attachment}
              className="min-h-[46px] px-4 sm:px-5 py-2 rounded-2xl bg-[#123A2E] hover:bg-[#0D2B22] dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-[#FAF6EE] dark:text-[#08221B] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>إرسال</span>
            </button>
          )}
        </form>
      </section>
    </div>
  );
};
