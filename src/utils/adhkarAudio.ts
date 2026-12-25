// Arabic Adhkar spoken audio (real male Arabic TTS engine) & calming acoustic harmonic chime engine

import { speakArabicAnnouncement, stopArabicAnnouncement } from './arabicAnnouncement';

type PlaybackListener = (activeId: string | null) => void;

const listeners = new Set<PlaybackListener>();
let currentPlayingId: string | null = null;
let chimeTimerId: number | null = null;
let audioCtx: AudioContext | null = null;

function notify() {
  for (const listener of listeners) {
    listener(currentPlayingId);
  }
}

export function subscribeAdhkarPlayback(listener: PlaybackListener): () => void {
  listeners.add(listener);
  listener(currentPlayingId);
  return () => {
    listeners.delete(listener);
  };
}

export function stopAdhkarSpeech(): void {
  if (chimeTimerId !== null) {
    window.clearTimeout(chimeTimerId);
    chimeTimerId = null;
  }
  stopArabicAnnouncement();
  if (currentPlayingId !== null) {
    currentPlayingId = null;
    notify();
  }
}

function playOfflineAcousticCadence(onDone: () => void): void {
  if (typeof window === 'undefined') {
    onDone();
    return;
  }
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) {
    onDone();
    return;
  }

  try {
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const notes = [392.0, 440.0, 523.25, 440.0, 392.0];
    const now = audioCtx.currentTime;

    notes.forEach((freq, idx) => {
      if (!audioCtx) return;
      const start = now + idx * 0.28;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.26);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.27);
    });

    chimeTimerId = window.setTimeout(() => {
      chimeTimerId = null;
      onDone();
    }, notes.length * 280 + 150);
  } catch {
    onDone();
  }
}

/**
 * Plays spoken Arabic dhikr using the real male Arabic voice engine (cached offline automatically),
 * falling back smoothly to a soothing harmonic chime cadence if voice playback isn't available.
 */
export function playDhikrOfflineAudio(id: string, text: string, title?: string): void {
  if (currentPlayingId === id) {
    stopAdhkarSpeech();
    return;
  }

  stopAdhkarSpeech();
  currentPlayingId = id;
  notify();

  const spokenText = title ? `${title}. ${text}` : text;

  speakArabicAnnouncement(spokenText, {
    prefixChime: false,
    rate: 0.89,
    voiceName: 'Charon',
    cancelPrevious: true,
    onEnd: () => {
      if (currentPlayingId === id) {
        currentPlayingId = null;
        notify();
      }
    },
    onErrorFallback: () => {
      playOfflineAcousticCadence(() => {
        if (currentPlayingId === id) {
          currentPlayingId = null;
          notify();
        }
      });
    },
  }).then((started) => {
    if (!started && currentPlayingId === id) {
      playOfflineAcousticCadence(() => {
        if (currentPlayingId === id) {
          currentPlayingId = null;
          notify();
        }
      });
    }
  });
}
