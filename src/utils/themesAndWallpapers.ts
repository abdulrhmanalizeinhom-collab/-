export interface ThemePalette {
  id: string;
  nameAr: string;
  subtitleAr: string;
  primaryLight: string;
  primaryHoverLight: string;
  primaryDark: string;
  accentGoldLight: string;
  accentGoldDark: string;
  washLight: string;
  washDark: string;
  isProcedural?: boolean;
  seed?: number;
}

export interface CustomWallpaperConfig {
  id: string;
  url: string;
  titleAr: string;
  category: WallpaperCategory;
  source: 'online' | 'procedural' | 'cached';
  overlayOpacity: number; // 0.1 - 0.85
  blurPx: number; // 0 - 12
  cachedOffline?: boolean;
}

export type WallpaperCategory = 'all' | 'mosques' | 'night' | 'nature' | 'geometry' | 'calligraphy';

export const WALLPAPER_CATEGORIES: { id: WallpaperCategory; labelAr: string }[] = [
  { id: 'all', labelAr: 'الكل' },
  { id: 'mosques', labelAr: 'مساجد وحرمين' },
  { id: 'night', labelAr: 'ليل ونجوم' },
  { id: 'nature', labelAr: 'طبيعة وسكينة' },
  { id: 'geometry', labelAr: 'هندسة إسلامية' },
  { id: 'calligraphy', labelAr: 'زخارف وألوان' },
];

export const WALLPAPER_CACHE_NAME = 'alhamdulillah-wallpapers-v1';

export const APP_COLOR_THEMES: ThemePalette[] = [
  {
    id: 'royal_emerald',
    nameAr: 'الزمرد الملكي',
    subtitleAr: 'الهوية الأساسية الخضراء والذهبية',
    primaryLight: '#0B5D47',
    primaryHoverLight: '#084736',
    primaryDark: '#1EC987',
    accentGoldLight: '#B78428',
    accentGoldDark: '#E3BF73',
    washLight: 'rgba(11, 93, 71, 0.08)',
    washDark: 'rgba(30, 201, 135, 0.10)',
  },
  {
    id: 'makkah_gold',
    nameAr: 'ذهب مكة المكرمة',
    subtitleAr: 'وقار كسوة الكعبة ولمسة ذهبية دافئة',
    primaryLight: '#8A5F14',
    primaryHoverLight: '#6E4A0E',
    primaryDark: '#E3BF73',
    accentGoldLight: '#0B5D47',
    accentGoldDark: '#2AD693',
    washLight: 'rgba(183, 132, 40, 0.09)',
    washDark: 'rgba(227, 191, 115, 0.11)',
  },
  {
    id: 'andalusian_teal',
    nameAr: 'فيروزي الأندلس',
    subtitleAr: 'نفحة قرطبة وغرناطة الهادئة',
    primaryLight: '#0F6A73',
    primaryHoverLight: '#0B5259',
    primaryDark: '#2DC9D6',
    accentGoldLight: '#B8842E',
    accentGoldDark: '#E6C27A',
    washLight: 'rgba(15, 106, 115, 0.08)',
    washDark: 'rgba(45, 201, 214, 0.10)',
  },
  {
    id: 'midnight_sapphire',
    nameAr: 'أزرق الليل الهادئ',
    subtitleAr: 'سكينة السحر والتهجد',
    primaryLight: '#1E467A',
    primaryHoverLight: '#16355E',
    primaryDark: '#69A7F5',
    accentGoldLight: '#B68A33',
    accentGoldDark: '#ECCB82',
    washLight: 'rgba(30, 70, 122, 0.08)',
    washDark: 'rgba(105, 167, 245, 0.11)',
  },
  {
    id: 'madinah_sage',
    nameAr: 'نور المدينة الهادئ',
    subtitleAr: 'خضرة زيتونية ناعمة ومريحة للعين',
    primaryLight: '#36644A',
    primaryHoverLight: '#284C38',
    primaryDark: '#6DD19A',
    accentGoldLight: '#A87C2F',
    accentGoldDark: '#E0BE78',
    washLight: 'rgba(54, 100, 74, 0.08)',
    washDark: 'rgba(109, 209, 154, 0.10)',
  },
  {
    id: 'desert_amber',
    nameAr: 'عنبر الفجر الدافئ',
    subtitleAr: 'دفء صحراوي مريح للقراءة الليلية',
    primaryLight: '#9A4E22',
    primaryHoverLight: '#7A3D19',
    primaryDark: '#F09D67',
    accentGoldLight: '#B88B2E',
    accentGoldDark: '#EBD08A',
    washLight: 'rgba(154, 78, 34, 0.08)',
    washDark: 'rgba(240, 157, 103, 0.10)',
  },
  {
    id: 'indigo_fajr',
    nameAr: 'نيلي الفجر',
    subtitleAr: 'صفاء السماء قبيل الشروق',
    primaryLight: '#36418A',
    primaryHoverLight: '#283169',
    primaryDark: '#8E9BFF',
    accentGoldLight: '#BC8D34',
    accentGoldDark: '#E8CB85',
    washLight: 'rgba(54, 65, 138, 0.08)',
    washDark: 'rgba(142, 155, 255, 0.10)',
  },
  {
    id: 'crimson_velvet',
    nameAr: 'عنابي دمشقي',
    subtitleAr: 'فخامة الورد الدمشقي العتيق',
    primaryLight: '#7D2E42',
    primaryHoverLight: '#612232',
    primaryDark: '#E57A93',
    accentGoldLight: '#B88832',
    accentGoldDark: '#E9C87D',
    washLight: 'rgba(125, 46, 66, 0.08)',
    washDark: 'rgba(229, 122, 147, 0.10)',
  },
  {
    id: 'jade_oasis',
    nameAr: 'واحة اليشم',
    subtitleAr: 'نقاء مائي وزمردي متجدد',
    primaryLight: '#0F6B56',
    primaryHoverLight: '#0B5242',
    primaryDark: '#36D9B2',
    accentGoldLight: '#B58932',
    accentGoldDark: '#E7C87E',
    washLight: 'rgba(15, 107, 86, 0.08)',
    washDark: 'rgba(54, 217, 178, 0.10)',
  },
  {
    id: 'rose_dusk',
    nameAr: 'شفق الغروب',
    subtitleAr: 'ألوان المساء الهادئة وقت الأذكار',
    primaryLight: '#7C435F',
    primaryHoverLight: '#61334A',
    primaryDark: '#DC8FB3',
    accentGoldLight: '#BE8932',
    accentGoldDark: '#EBCA80',
    washLight: 'rgba(124, 67, 95, 0.08)',
    washDark: 'rgba(220, 143, 179, 0.10)',
  },
  {
    id: 'obsidian_pearl',
    nameAr: 'لؤلؤي فحمي',
    subtitleAr: 'بساطة أنيقة مع ذهب هادئ',
    primaryLight: '#2F4442',
    primaryHoverLight: '#223331',
    primaryDark: '#A8CCC7',
    accentGoldLight: '#B78428',
    accentGoldDark: '#E3BF73',
    washLight: 'rgba(47, 68, 66, 0.08)',
    washDark: 'rgba(168, 204, 199, 0.10)',
  },
  {
    id: 'ivory_classic',
    nameAr: 'كلاسيكي عاجي',
    subtitleAr: 'طابع المصحف المطبوع الفاخر',
    primaryLight: '#215742',
    primaryHoverLight: '#174030',
    primaryDark: '#52C498',
    accentGoldLight: '#A87621',
    accentGoldDark: '#DFBC70',
    washLight: 'rgba(168, 118, 33, 0.08)',
    washDark: 'rgba(82, 196, 152, 0.10)',
  },
];

const PROCEDURAL_THEME_NAMES = [
  'نفحة الفجر',
  'بريق الزمرد',
  'هدوء السحر',
  'أفق الأندلس',
  'سكينة المساء',
  'عبير المدينة',
  'ضياء الضحى',
  'صفاء الواحة',
  'نور المئذنة',
  'إشراق الفؤاد',
  'ظلال الحرم',
  'نسيم العشية',
];

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;
  const k = (n: number) => (n + hue / 30) % 12;
  const a = sat * Math.min(light, 1 - light);
  const f = (n: number) =>
    light - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) =>
    Math.round(255 * x)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

/**
 * Generates an endless stream of harmonious, high-contrast color themes from any integer seed.
 */
export function generateEndlessProceduralTheme(seed: number): ThemePalette {
  const safeSeed = Math.abs(Math.floor(seed)) || 1;
  // Golden-angle hue stepping ensures endless visually distinct palettes
  const baseHue = (safeSeed * 137.508 + 152) % 360;
  const accentHue = (baseHue + 38) % 360;
  const satLight = 44 + (safeSeed % 22);
  const satDark = 58 + (safeSeed % 20);

  const primaryLight = hslToHex(baseHue, satLight, 26);
  const primaryHoverLight = hslToHex(baseHue, satLight + 4, 20);
  const primaryDark = hslToHex(baseHue, satDark, 63);
  const accentGoldLight = hslToHex(accentHue >= 30 && accentHue <= 55 ? accentHue : 40 + (safeSeed % 12), 62, 38);
  const accentGoldDark = hslToHex(accentHue >= 30 && accentHue <= 55 ? accentHue : 42 + (safeSeed % 12), 70, 68);
  const name = PROCEDURAL_THEME_NAMES[safeSeed % PROCEDURAL_THEME_NAMES.length];

  return {
    id: `procedural_${safeSeed}`,
    nameAr: `${name} #${safeSeed}`,
    subtitleAr: 'سمة مولّدة بتناغم لوني مريح للعين',
    primaryLight,
    primaryHoverLight,
    primaryDark,
    accentGoldLight,
    accentGoldDark,
    washLight: `hsla(${Math.round(baseHue)}, ${satLight}%, 26%, 0.09)`,
    washDark: `hsla(${Math.round(baseHue)}, ${satDark}%, 63%, 0.12)`,
    isProcedural: true,
    seed: safeSeed,
  };
}

export function resolveActiveThemePalette(
  themeId?: string,
  customTheme?: ThemePalette | null
): ThemePalette {
  if (customTheme && (!themeId || themeId === customTheme.id)) {
    return customTheme;
  }
  if (themeId) {
    const found = APP_COLOR_THEMES.find((t) => t.id === themeId);
    if (found) return found;
    if (themeId.startsWith('procedural_')) {
      const seed = Number(themeId.replace('procedural_', ''));
      if (Number.isFinite(seed) && seed > 0) {
        return generateEndlessProceduralTheme(seed);
      }
    }
  }
  return APP_COLOR_THEMES[0];
}

export function applyAppThemeToRoot(palette: ThemePalette, isDark: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.appTheme = palette.id;
  root.style.setProperty('--app-accent', isDark ? palette.primaryDark : palette.primaryLight);
  root.style.setProperty('--app-accent-light', palette.primaryLight);
  root.style.setProperty('--app-accent-hover', palette.primaryHoverLight);
  root.style.setProperty('--app-accent-dark', palette.primaryDark);
  root.style.setProperty('--app-gold', isDark ? palette.accentGoldDark : palette.accentGoldLight);
  root.style.setProperty('--app-accent-wash', isDark ? palette.washDark : palette.washLight);
}

/**
 * Creates a deterministic, crisp SVG data-URI Islamic geometric wallpaper (100% offline-ready & endless).
 */
export function buildProceduralWallpaperDataUrl(seed: number, variant: WallpaperCategory = 'geometry'): string {
  const s = Math.abs(Math.floor(seed)) || 1;
  const h1 = Math.round((s * 137.5 + 158) % 360);
  const h2 = Math.round((h1 + 28 + (s % 40)) % 360);
  const hGold = 38 + (s % 14);
  const c1 = hslToHex(h1, 52, variant === 'night' ? 11 : 15);
  const c2 = hslToHex(h2, 46, variant === 'night' ? 7 : 10);
  const cMid = hslToHex((h1 + h2) / 2, 48, 22);
  const gold = hslToHex(hGold, 66, 65);
  const ringCount = 3 + (s % 3);
  const rotation = (s * 15) % 90;

  let motifs = '';
  if (variant === 'night') {
    for (let i = 0; i < 18; i++) {
      const cx = (s * 73 + i * 197) % 1200;
      const cy = (s * 41 + i * 131) % 720;
      const r = 1.2 + ((i + s) % 3) * 0.9;
      motifs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${gold}" opacity="${(0.28 + ((i * 17) % 50) / 100).toFixed(2)}"/>`;
    }
    motifs += `<path d="M960 150 A88 88 0 1 0 1030 278 A70 70 0 1 1 960 150 Z" fill="${gold}" opacity="0.22"/>`;
  } else {
    for (let i = 0; i < ringCount; i++) {
      const size = 180 + i * 115;
      const half = size / 2;
      motifs += `<rect x="${600 - half}" y="${360 - half}" width="${size}" height="${size}" fill="none" stroke="${gold}" stroke-width="1.2" opacity="${(0.2 - i * 0.03).toFixed(2)}" transform="rotate(${rotation + i * 22.5} 600 360)"/>`;
      motifs += `<circle cx="600" cy="360" r="${half + 18}" fill="none" stroke="${gold}" stroke-width="0.8" stroke-dasharray="6 10" opacity="0.14"/>`;
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" width="1200" height="720">
    <defs>
      <radialGradient id="g${s}" cx="50%" cy="42%" r="72%">
        <stop offset="0%" stop-color="${cMid}"/>
        <stop offset="55%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </radialGradient>
      <pattern id="p${s}" width="120" height="120" patternUnits="userSpaceOnUse">
        <g fill="none" stroke="${gold}" stroke-width="0.7" opacity="0.11">
          <rect x="24" y="24" width="72" height="72"/>
          <rect x="24" y="24" width="72" height="72" transform="rotate(45 60 60)"/>
          <circle cx="60" cy="60" r="18"/>
        </g>
      </pattern>
    </defs>
    <rect width="1200" height="720" fill="url(#g${s})"/>
    <rect width="1200" height="720" fill="url(#p${s})"/>
    ${motifs}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function downloadAndCacheWallpaper(url: string): Promise<boolean> {
  if (!url) return false;
  if (url.startsWith('data:')) return true;
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await caches.open(WALLPAPER_CACHE_NAME);
    const existing = await cache.match(url);
    if (existing) return true;
    const response = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!response.ok) {
      // Try no-cors opaque cache fallback so offline rendering works in <img>
      const opaqueRes = await fetch(url, { mode: 'no-cors' });
      await cache.put(url, opaqueRes);
      return true;
    }
    await cache.put(url, response.clone());
    return true;
  } catch {
    return false;
  }
}

export async function listCachedWallpaperUrls(): Promise<string[]> {
  if (typeof window === 'undefined' || !('caches' in window)) return [];
  try {
    const cache = await caches.open(WALLPAPER_CACHE_NAME);
    const keys = await cache.keys();
    return keys.map((req) => req.url);
  } catch {
    return [];
  }
}

export async function deleteCachedWallpaper(url: string): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) return false;
  try {
    const cache = await caches.open(WALLPAPER_CACHE_NAME);
    return await cache.delete(url);
  } catch {
    return false;
  }
}
