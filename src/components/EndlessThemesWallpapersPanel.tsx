import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Download,
  Image as ImageIcon,
  Loader2,
  Palette,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import type { AppEffectsSettings } from '../utils/tactileFeedback';
import {
  APP_COLOR_THEMES,
  WALLPAPER_CATEGORIES,
  type CustomWallpaperConfig,
  type ThemePalette,
  type WallpaperCategory,
  buildProceduralWallpaperDataUrl,
  deleteCachedWallpaper,
  downloadAndCacheWallpaper,
  generateEndlessProceduralTheme,
  listCachedWallpaperUrls,
} from '../utils/themesAndWallpapers';

interface RemoteWallpaperItem {
  id: string;
  titleAr: string;
  url: string;
  thumbUrl: string;
  category: WallpaperCategory;
  source: 'online' | 'procedural';
}

interface EndlessThemesWallpapersPanelProps {
  effectsSettings: AppEffectsSettings;
  isDark: boolean;
  onUpdateEffectsSettings: (patch: Partial<AppEffectsSettings>) => void;
}

export const EndlessThemesWallpapersPanel: React.FC<EndlessThemesWallpapersPanelProps> = ({
  effectsSettings,
  isDark,
  onUpdateEffectsSettings,
}) => {
  const [generatedThemes, setGeneratedThemes] = useState<ThemePalette[]>(() =>
    effectsSettings.customThemePalette ? [effectsSettings.customThemePalette] : []
  );
  const [themeSeedCounter, setThemeSeedCounter] = useState<number>(() =>
    effectsSettings.customThemePalette?.seed ? effectsSettings.customThemePalette.seed + 1 : 1
  );

  const [category, setCategory] = useState<WallpaperCategory>('all');
  const [page, setPage] = useState(1);
  const [wallpapers, setWallpapers] = useState<RemoteWallpaperItem[]>([]);
  const [loadingWallpapers, setLoadingWallpapers] = useState(false);
  const [cachedUrls, setCachedUrls] = useState<Set<string>>(() => new Set());
  const [cachingId, setCachingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const activeThemeId = effectsSettings.appThemeId || 'royal_emerald';
  const activeWallpaper = effectsSettings.customWallpaper ?? null;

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
    void listCachedWallpaperUrls().then((urls) => setCachedUrls(new Set(urls)));
  }, []);

  const flashStatus = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg((curr) => (curr === msg ? null : curr)), 2800);
  };

  const loadWallpapersPage = useCallback(
    async (targetPage: number, targetCategory: WallpaperCategory, append: boolean) => {
      setLoadingWallpapers(true);
      try {
        if (typeof navigator !== 'undefined' && navigator.onLine) {
          const res = await fetch(
            `/api/wallpapers?page=${targetPage}&category=${encodeURIComponent(targetCategory)}`
          );
          if (res.ok) {
            const data = (await res.json()) as {
              ok?: boolean;
              items?: RemoteWallpaperItem[];
            };
            const items = Array.isArray(data.items) ? data.items : [];
            if (items.length > 0) {
              setWallpapers((prev) => {
                if (!append) return items;
                const seen = new Set(prev.map((p) => p.id));
                return [...prev, ...items.filter((i) => !seen.has(i.id))];
              });
              setPage(targetPage);
              setLoadingWallpapers(false);
              return;
            }
          }
        }
      } catch {
        // Fallback smoothly to endless procedural Islamic geometric wallpapers below
      }

      // Guaranteed endless offline fallback wallpapers
      const baseSeed = targetPage * 100 + WALLPAPER_CATEGORIES.findIndex((c) => c.id === targetCategory) * 17;
      const fallbackItems: RemoteWallpaperItem[] = Array.from({ length: 6 }, (_, idx) => {
        const seed = baseSeed + idx + 1;
        const variant: WallpaperCategory =
          targetCategory === 'night' || (targetCategory === 'all' && idx % 2 === 0)
            ? 'night'
            : 'geometry';
        const dataUrl = buildProceduralWallpaperDataUrl(seed, variant);
        return {
          id: `proc_local_${targetCategory}_${seed}`,
          titleAr: variant === 'night' ? `ليلة سكون رقم ${seed}` : `زخرفة هندسية رقم ${seed}`,
          url: dataUrl,
          thumbUrl: dataUrl,
          category: targetCategory === 'all' ? variant : targetCategory,
          source: 'procedural',
        };
      });

      setWallpapers((prev) => (append ? [...prev, ...fallbackItems] : fallbackItems));
      setPage(targetPage);
      setLoadingWallpapers(false);
    },
    []
  );

  useEffect(() => {
    void loadWallpapersPage(1, category, false);
  }, [category, loadWallpapersPage]);

  const handleSelectTheme = (theme: ThemePalette) => {
    onUpdateEffectsSettings({
      appThemeId: theme.id,
      customThemePalette: theme.isProcedural ? theme : null,
    });
    flashStatus(`تم تفعيل سمة «${theme.nameAr}»`);
  };

  const handleGenerateNewTheme = () => {
    const newTheme = generateEndlessProceduralTheme(themeSeedCounter + Math.floor(Math.random() * 5));
    setThemeSeedCounter((c) => c + 7);
    setGeneratedThemes((prev) => [newTheme, ...prev].slice(0, 6));
    handleSelectTheme(newTheme);
  };

  const handleApplyWallpaper = async (item: RemoteWallpaperItem) => {
    const config: CustomWallpaperConfig = {
      id: item.id,
      url: item.url,
      titleAr: item.titleAr,
      category: item.category,
      source: cachedUrls.has(item.url) ? 'cached' : item.source,
      overlayOpacity: activeWallpaper?.overlayOpacity ?? 0.42,
      blurPx: activeWallpaper?.blurPx ?? 0,
      cachedOffline: item.url.startsWith('data:') || cachedUrls.has(item.url),
    };
    onUpdateEffectsSettings({ customWallpaper: config });
    flashStatus(`تم تطبيق خلفية «${item.titleAr}»`);
  };

  const handleDownloadWallpaper = async (item: RemoteWallpaperItem) => {
    setCachingId(item.id);
    const ok = await downloadAndCacheWallpaper(item.url);
    setCachingId(null);
    if (ok) {
      setCachedUrls((prev) => {
        const next = new Set(prev);
        next.add(item.url);
        return next;
      });
      flashStatus(`تم حفظ «${item.titleAr}» للعمل بدون إنترنت`);
    } else {
      flashStatus('تعذر حفظ الخلفية الآن، يمكنك استخدامها أثناء وجود الإنترنت.');
    }
  };

  const handleRemoveCached = async (item: RemoteWallpaperItem) => {
    await deleteCachedWallpaper(item.url);
    setCachedUrls((prev) => {
      const next = new Set(prev);
      next.delete(item.url);
      return next;
    });
    flashStatus('تم حذف الخلفية من الذاكرة المحلية.');
  };

  const handleClearCustomWallpaper = () => {
    onUpdateEffectsSettings({ customWallpaper: null });
    flashStatus('تمت العودة للخلفية الأساسية للتطبيق.');
  };

  return (
    <div className="space-y-5">
      {/* Endless Color Themes Section */}
      <section className="glass-surface bg-white/75 dark:bg-[#04221B]/52 border border-[#D8E3DC] dark:border-[#D4AF5A]/22 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-3.5">
          <div className="flex items-center gap-2.5">
            <Palette className="w-5 h-5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                سمات ألوان التطبيق (لا تنتهي)
              </h2>
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                اختر سمة جاهزة أو ولّد ألواناً جديدة متناسقة بلا حدود
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerateNewTheme}
            style={{ backgroundColor: 'var(--app-accent-light, #0B5D47)' }}
            className="min-h-[42px] px-4 py-2 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shadow-sm hover:opacity-95 transition-opacity"
          >
            <Sparkles className="w-4 h-4 text-[#F4D992]" aria-hidden="true" />
            <span>ولّد سمة جديدة</span>
          </button>
        </div>

        {statusMsg && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-[#0B5D47]/30 dark:border-[#2AD693]/35 bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 px-3.5 py-2 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693]"
          >
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {[...generatedThemes, ...APP_COLOR_THEMES].map((theme) => {
            const active = activeThemeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => handleSelectTheme(theme)}
                className={`p-3 rounded-2xl border text-right transition-all flex items-center gap-2.5 ${
                  active
                    ? 'border-[#0B5D47] dark:border-[#2AD693] bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 ring-1 ring-[#D4AF5A]/50'
                    : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F8F5EE] dark:bg-[#061A14] hover:border-[#D4AF5A]'
                }`}
              >
                <span
                  className="w-9 h-9 rounded-xl shrink-0 border border-black/15 dark:border-white/15 shadow-inner"
                  style={{
                    background: `linear-gradient(135deg, ${
                      isDark ? theme.primaryDark : theme.primaryLight
                    } 0%, ${isDark ? theme.accentGoldDark : theme.accentGoldLight} 100%)`,
                  }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                    {active && <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" />}
                    <span className="truncate">{theme.nameAr}</span>
                  </span>
                  <span className="block text-[10px] text-[#495E55] dark:text-[#93ACA1] truncate">
                    {theme.isProcedural ? 'مولّدة خصيصاً' : theme.subtitleAr}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Endless Downloadable Online Wallpapers Section */}
      <section className="glass-surface bg-white/75 dark:bg-[#04221B]/52 border border-[#D8E3DC] dark:border-[#D4AF5A]/22 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-3.5">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="w-5 h-5 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                مكتبة الخلفيات المتجددة (تحميل بلا حدود)
              </h2>
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                تتحمّل تلقائياً مع الإنترنت وتُحفظ للعمل بدون نت مع زخارف إسلامية لا تنتهي
              </p>
            </div>
          </div>

          {activeWallpaper && (
            <button
              type="button"
              onClick={handleClearCustomWallpaper}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#B78428]" aria-hidden="true" />
              <span>إزالة الخلفية المخصصة</span>
            </button>
          )}
        </div>

        {!isOnline && (
          <div className="rounded-xl border border-amber-400/50 bg-amber-50/90 dark:bg-amber-950/35 px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              لا يوجد إنترنت الآن — نعرض لك خلفيات هندسية إسلامية لا تنتهي تعمل فوراً بدون نت.
            </span>
          </div>
        )}

        {/* Active Wallpaper Controls */}
        {activeWallpaper && (
          <div className="rounded-2xl border border-[#D4AF5A]/45 bg-[#F8F3E7]/85 dark:bg-[#072920] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
              <div className="flex items-center justify-between">
                <span>درجة التعتيم لوضوح النصوص</span>
                <span className="tabular-nums text-[#0B5D47] dark:text-[#2AD693]">
                  {Math.round((activeWallpaper.overlayOpacity ?? 0.42) * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.12}
                max={0.85}
                step={0.02}
                value={activeWallpaper.overlayOpacity ?? 0.42}
                onChange={(e) =>
                  onUpdateEffectsSettings({
                    customWallpaper: {
                      ...activeWallpaper,
                      overlayOpacity: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-[#0B5D47]"
              />
            </label>

            <label className="space-y-1.5 text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
              <div className="flex items-center justify-between">
                <span>نعومة التغبيش (Blur)</span>
                <span className="tabular-nums text-[#0B5D47] dark:text-[#2AD693]">
                  {activeWallpaper.blurPx ?? 0}px
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={activeWallpaper.blurPx ?? 0}
                onChange={(e) =>
                  onUpdateEffectsSettings({
                    customWallpaper: {
                      ...activeWallpaper,
                      blurPx: Number(e.target.value),
                    },
                  })
                }
                className="w-full accent-[#0B5D47]"
              />
            </label>
          </div>
        )}

        {/* Categories */}
        <div className="flex flex-wrap gap-1.5">
          {WALLPAPER_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                category === cat.id
                  ? 'border-[#0B5D47] bg-[#0B5D47] text-white dark:border-[#1EC987] dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1] hover:border-[#D4AF5A]'
              }`}
            >
              {cat.labelAr}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {wallpapers.map((item) => {
            const isSelected = activeWallpaper?.url === item.url;
            const isCached = item.url.startsWith('data:') || cachedUrls.has(item.url);
            const isBusy = cachingId === item.id;
            return (
              <article
                key={item.id}
                className={`group rounded-2xl overflow-hidden border bg-[#06241D] transition-all flex flex-col ${
                  isSelected
                    ? 'border-[#D4AF5A] ring-2 ring-[#D4AF5A]/60'
                    : 'border-[#D8E3DC] dark:border-[#1A332A] hover:border-[#D4AF5A]/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => void handleApplyWallpaper(item)}
                  className="relative aspect-[4/3] w-full overflow-hidden text-right"
                  aria-label={`تطبيق خلفية ${item.titleAr}`}
                >
                  <img
                    src={item.thumbUrl || item.url}
                    alt={item.titleAr}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = buildProceduralWallpaperDataUrl(
                        item.id.length * 13 + 7,
                        item.category === 'night' ? 'night' : 'geometry'
                      );
                    }}
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  {isSelected && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-[#D4AF5A] text-[#05231B] text-[10px] font-bold inline-flex items-center gap-1">
                      <Check className="w-3 h-3" aria-hidden="true" />
                      <span>مطبقة</span>
                    </span>
                  )}
                  <span className="absolute bottom-2 right-2 left-2 text-[11px] font-semibold text-white truncate">
                    {item.titleAr}
                  </span>
                </button>

                <div className="p-2 bg-white dark:bg-[#061A14] flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleApplyWallpaper(item)}
                    className="flex-1 min-h-[34px] px-2 rounded-lg bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] text-[11px] font-bold hover:opacity-90"
                  >
                    {isSelected ? 'مفعّلة' : 'تطبيق'}
                  </button>

                  {isCached && !item.url.startsWith('data:') ? (
                    <button
                      type="button"
                      onClick={() => void handleRemoveCached(item)}
                      title="محفوظة بدون نت — اضغط للحذف من الذاكرة"
                      aria-label="حذف الخلفية المحفوظة"
                      className="min-h-[34px] px-2 rounded-lg border border-[#D8E3DC] dark:border-[#254439] text-[#B78428] dark:text-[#E3BF73] hover:text-red-600 inline-flex items-center gap-1 text-[10px] font-semibold"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : !item.url.startsWith('data:') ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDownloadWallpaper(item)}
                      title="حفظ للاستخدام بدون إنترنت"
                      aria-label="حفظ الخلفية بدون إنترنت"
                      className="min-h-[34px] px-2 rounded-lg border border-[#D8E3DC] dark:border-[#254439] text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1 text-[10px] font-semibold disabled:opacity-50"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    <span className="px-1.5 text-[10px] font-semibold text-[#0B5D47] dark:text-[#2AD693]">
                      بدون نت
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Endless Load More */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={loadingWallpapers}
            onClick={() => void loadWallpapersPage(page + 1, category, true)}
            style={{ backgroundColor: 'var(--app-accent-light, #0B5D47)' }}
            className="min-h-[44px] px-6 py-2.5 rounded-2xl text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm disabled:opacity-60"
          >
            {loadingWallpapers ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>جاري تحميل المزيد من الخلفيات...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 text-[#F4D992]" aria-hidden="true" />
                <span>تحميل خلفيات جديدة (صفحة {page + 1})</span>
              </>
            )}
          </button>
        </div>
      </section>
    </div>
  );
};
