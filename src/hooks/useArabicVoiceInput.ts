import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript?: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results?: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useArabicVoiceInput(onTranscript: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const supported = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setListening(false);
  }, []);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('الإدخال الصوتي غير مدعوم في هذا المتصفح، يمكنك الكتابة مباشرة.');
      return;
    }
    setVoiceError(null);
    try {
      const rec = new Ctor();
      rec.lang = 'ar-EG';
      rec.continuous = false;
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const results = ev.results;
        if (!results || results.length === 0) return;
        const chunks: string[] = [];
        for (let i = 0; i < results.length; i++) {
          const alt = results[i]?.[0]?.transcript?.trim();
          if (alt) chunks.push(alt);
        }
        const finalText = chunks.join(' ').trim();
        if (finalText) onTranscript(finalText);
      };
      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed') {
          setVoiceError('اسمح باستخدام الميكروفون من إعدادات المتصفح للتحدث مع المساعد.');
        } else if (ev.error !== 'aborted' && ev.error !== 'no-speech') {
          setVoiceError('لم يُلتقط صوت واضح، حاول مجدداً.');
        }
        setListening(false);
      };
      rec.onend = () => {
        recognitionRef.current = null;
        setListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setVoiceError('تعذر تشغيل الميكروفون الآن.');
      setListening(false);
    }
  }, [listening, onTranscript, stop]);

  return { supported, listening, voiceError, toggle, stop, clearVoiceError: () => setVoiceError(null) };
}
