import type { CustomWallpaperConfig, ThemePalette } from './themesAndWallpapers';

export type TextComfortScale = 'normal' | 'comfortable' | 'large';
export type BackdropPresetId =
  | 'royal_emerald'
  | 'emerald_dawn'
  | 'makkah_night'
  | 'duha_warmth'
  | 'sacred_geometry'
  | 'calm_solid';

export interface BackdropPresetMeta {
  id: BackdropPresetId;
  nameAr: string;
  subtitleAr: string;
  swatchLight: string;
  swatchDark: string;
  thumbnailUrl?: string;
}

export const BACKDROP_PRESETS: BackdropPresetMeta[] = [
  {
    id: 'royal_emerald',
    nameAr: 'رحاب الزمرد والفوانيس',
    subtitleAr: 'أقواس إسلامية زمردية بإضاءة فوانيس ذهبية دافئة',
    swatchLight: 'linear-gradient(135deg, #0D5D4C 0%, #3E8E7E 45%, #E7C475 100%)',
    swatchDark: 'linear-gradient(135deg, #04322A 0%, #0C5A4C 52%, #D4AF5A 100%)',
    thumbnailUrl: '/assets/backgrounds/emerald_sanctuary.jpg',
  },
  {
    id: 'duha_warmth',
    nameAr: 'فجر الضحى الذهبي',
    subtitleAr: 'أشعة شمس صباحية دافئة بين الغيوم والأقواس',
    swatchLight: 'linear-gradient(135deg, #F6D89B 0%, #D9EADF 52%, #B88E46 100%)',
    swatchDark: 'linear-gradient(135deg, #3D2E12 0%, #103528 55%, #C99D46 100%)',
    thumbnailUrl: '/assets/backgrounds/golden_dawn.jpg',
  },
  {
    id: 'makkah_night',
    nameAr: 'ليل الهلال والنجوم',
    subtitleAr: 'سماء ياقوتية هادئة بهلال ذهبي ونور قمر دافئ',
    swatchLight: 'linear-gradient(135deg, #8DB6CF 0%, #D8E9EF 52%, #EED6A1 100%)',
    swatchDark: 'linear-gradient(135deg, #0A2540 0%, #11415C 55%, #D9B464 100%)',
    thumbnailUrl: '/assets/backgrounds/makkah_starlight.jpg',
  },
  {
    id: 'emerald_dawn',
    nameAr: 'هالة زمردية متحركة',
    subtitleAr: 'تدرج متعدد الألوان مع هالات نورانية وزخرفة دوّارة',
    swatchLight: 'linear-gradient(135deg, #B8E0CE 0%, #E8F4EE 50%, #EEDCB3 100%)',
    swatchDark: 'linear-gradient(135deg, #0A3224 0%, #05150F 55%, #241F0D 100%)',
  },
  {
    id: 'sacred_geometry',
    nameAr: 'هندسة أندلسية مضيئة',
    subtitleAr: 'زخرفة ثمانية متداخلة بألوان الزمرد والذهب',
    swatchLight: 'linear-gradient(135deg, #B8DFCD 0%, #E8F3EE 52%, #EDE0BE 100%)',
    swatchDark: 'linear-gradient(135deg, #0B3022 0%, #04120D 55%, #241E0D 100%)',
  },
  {
    id: 'calm_solid',
    nameAr: 'ورق مصحف دافئ',
    subtitleAr: 'تدرج مخملي هادئ مريح للقراءة الطويلة',
    swatchLight: 'linear-gradient(135deg, #FBF5E6 0%, #EFE6CE 60%, #E2D6B8 100%)',
    swatchDark: 'linear-gradient(135deg, #0F3F32 0%, #06211A 60%, #03130F 100%)',
  },
];

export interface AppEffectsSettings {
  tapAnimationEnabled: boolean;
  tapSoundEnabled: boolean;
  hapticEnabled: boolean;
  pageTransitionEnabled: boolean;
  warmEyeComfort: boolean;
  textComfortScale: TextComfortScale;
  backdropPreset: BackdropPresetId;
  glassCardsEnabled: boolean;
  appThemeId?: string;
  customThemePalette?: ThemePalette | null;
  customWallpaper?: CustomWallpaperConfig | null;
}

export const DEFAULT_APP_EFFECTS: AppEffectsSettings = {
  tapAnimationEnabled: true,
  tapSoundEnabled: true,
  hapticEnabled: true,
  pageTransitionEnabled: true,
  warmEyeComfort: false,
  textComfortScale: 'normal',
  backdropPreset: 'royal_emerald',
  glassCardsEnabled: true,
  appThemeId: 'royal_emerald',
  customThemePalette: null,
  customWallpaper: null,
};

const EFFECTS_STORAGE_KEY = 'alhamdulillah_app_fx_v3';
const LEGACY_EFFECTS_V2_KEY = 'alhamdulillah_app_fx_v2';
const LEGACY_EFFECTS_STORAGE_KEY = 'alhamdulillah_app_fx_v1';

export function loadAppEffectsSettings(): AppEffectsSettings {
  try {
    const raw = localStorage.getItem(EFFECTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppEffectsSettings>;
      return {
        ...DEFAULT_APP_EFFECTS,
        ...parsed,
      };
    }
    const legacyRaw =
      localStorage.getItem(LEGACY_EFFECTS_V2_KEY) ||
      localStorage.getItem(LEGACY_EFFECTS_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<AppEffectsSettings>;
      const migrated: AppEffectsSettings = {
        ...DEFAULT_APP_EFFECTS,
        tapAnimationEnabled: legacy.tapAnimationEnabled ?? DEFAULT_APP_EFFECTS.tapAnimationEnabled,
        tapSoundEnabled: legacy.tapSoundEnabled ?? DEFAULT_APP_EFFECTS.tapSoundEnabled,
        hapticEnabled: legacy.hapticEnabled ?? DEFAULT_APP_EFFECTS.hapticEnabled,
        pageTransitionEnabled:
          legacy.pageTransitionEnabled ?? DEFAULT_APP_EFFECTS.pageTransitionEnabled,
        warmEyeComfort: legacy.warmEyeComfort ?? DEFAULT_APP_EFFECTS.warmEyeComfort,
        textComfortScale: legacy.textComfortScale ?? DEFAULT_APP_EFFECTS.textComfortScale,
        backdropPreset: 'royal_emerald',
        glassCardsEnabled: true,
      };
      localStorage.setItem(EFFECTS_STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_APP_EFFECTS;
}

export function saveAppEffectsSettings(settings: AppEffectsSettings): void {
  try {
    localStorage.setItem(EFFECTS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a crisp, gentle wooden-glass acoustic tap chime using Web Audio API (100% offline).
 */
export function playSoftTapChime(kind: 'tap' | 'nav' | 'success' = 'tap'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'success') {
      // Two-note gentle ascending harmonic chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.08); // E5
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
      return;
    }

    if (kind === 'nav') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now); // A4
      osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.06); // D5
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.085, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    // Crisp audible soft tap
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.04);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  } catch {
    // ignore Web Audio edge errors
  }
}

export function triggerGentleHaptic(ms = 10): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore unsupported vibration platforms
  }
}

