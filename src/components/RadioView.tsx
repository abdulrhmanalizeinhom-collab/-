import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Headphones,
  Loader2,
  Pause,
  Play,
  Radio,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ReciterCategory,
  ReciterInfo,
  SURAHS_META,
  downloadSurahAudioOffline,
  getSurahAudioUrl,
  isSurahAvailableForReciter,
  toArabicIndicDigits,
} from '../data/quranData';
import {
  OFFLINE_RADIO_PACKS,
  RadioMode,
  RadioStation,
  RadioStationCategory,
  getReciterPlayableSurahs,
  normalizeRadioSearch,
} from '../data/radioData';
import { InlineResetButton } from './InlineResetButton';

interface RadioViewProps {
  mode: RadioMode;
  onChangeMode: (mode: RadioMode) => void;
  isOnline: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  volume: number;
  onChangeVolume: (vol: number) => void;
  shuffle: boolean;
  onToggleShuffle: () => void;
  onTogglePlay: () => void;
  onNextSurah: () => void;
  onPrevSurah: () => void;
  // Continuous reciter mode
  recitersCatalog: ReciterInfo[];
  selectedReciter: ReciterInfo;
  selectedSurahNumber: number;
  onSelectReciter: (reciter: ReciterInfo, autoPlay?: boolean) => void;
  onSelectSurahAndPlay: (surahNumber: number) => void;
  // Live radio stations mode
  stations: RadioStation[];
  selectedStation: RadioStation;
  onSelectStation: (station: RadioStation, autoPlay?: boolean) => void;
  // Offline cache awareness
  cachedAudioSet: Set<string>;
  onRefreshAudioCache: () => Promise<void>;
  hasAnyCachedOfflineSurahs: boolean;
  onSwitchToOfflineReady: () => void;
  onResetRadioSection?: () => void | Promise<void>;
}

const QUICK_RECITER_IDS = [
  'maher-muaiqly-r1',
  'maher-muaiqly-r3',
  'minshawi-1967-r4',
  'abdulbasit-mujawad-r1',
  'mustafa-ismail-mujawad-r2',
  'muhammad-refaat-r1',
  'ali-jaber-r1',
  'mishary-alafasy-r1',
];

type ReciterFilterTab = 'all' | ReciterCategory;
type StationFilterTab = 'all' | RadioStationCategory;

export const RadioView: React.FC<RadioViewProps> = ({
  mode,
  onChangeMode,
  isOnline,
  isPlaying,
  isLoading,
  error,
  volume,
  onChangeVolume,
  shuffle,
  onToggleShuffle,
  onTogglePlay,
  onNextSurah,
  onPrevSurah,
  recitersCatalog,
  selectedReciter,
  selectedSurahNumber,
  onSelectReciter,
  onSelectSurahAndPlay,
  stations,
  selectedStation,
  onSelectStation,
  cachedAudioSet,
  onRefreshAudioCache,
  hasAnyCachedOfflineSurahs,
  onSwitchToOfflineReady,
  onResetRadioSection,
}) => {
  const [reciterSearch, setReciterSearch] = useState('');
  const [reciterFilter, setReciterFilter] = useState<ReciterFilterTab>('all');
  const [onlyCachedReciters, setOnlyCachedReciters] = useState(false);

  const [stationSearch, setStationSearch] = useState('');
  const [stationFilter, setStationFilter] = useState<StationFilterTab>('all');
  const [mobileContinuousTab, setMobileContinuousTab] = useState<'reciters' | 'packs'>('reciters');

  const [downloadingPackId, setDownloadingPackId] = useState<string | null>(null);
  const [packProgress, setPackProgress] = useState<{ done: number; total: number } | null>(null);
  const [packNotice, setPackNotice] = useState<string | null>(null);
  const cancelPackRef = useRef(false);

  const currentSurahMeta = useMemo(
    () => SURAHS_META.find((s) => s.number === selectedSurahNumber) ?? SURAHS_META[0],
    [selectedSurahNumber]
  );

  const currentAudioUrl = useMemo(
    () => getSurahAudioUrl(selectedSurahNumber, selectedReciter),
    [selectedSurahNumber, selectedReciter]
  );
  const isCurrentSurahCached = cachedAudioSet.has(currentAudioUrl);

  const reciterCachedCountMap = useMemo(() => {
    const map = new Map<string, number>();
    if (cachedAudioSet.size === 0) return map;
    for (const r of recitersCatalog) {
      const count = getReciterPlayableSurahs(r, cachedAudioSet, true).length;
      if (count > 0) map.set(r.id, count);
    }
    return map;
  }, [recitersCatalog, cachedAudioSet]);

  const selectedReciterCachedSurahs = useMemo(
    () => getReciterPlayableSurahs(selectedReciter, cachedAudioSet, true),
    [selectedReciter, cachedAudioSet]
  );

  const selectedReciterPlayableQueue = useMemo(() => {
    const queue = getReciterPlayableSurahs(selectedReciter, cachedAudioSet, !isOnline);
    if (queue.length > 0 || isOnline) return queue;
    return getReciterPlayableSurahs(selectedReciter, cachedAudioSet, false);
  }, [selectedReciter, cachedAudioSet, isOnline]);

  const quickReciters = useMemo(() => {
    const list = QUICK_RECITER_IDS.map((id) => recitersCatalog.find((r) => r.id === id)).filter(
      Boolean
    ) as ReciterInfo[];
    if (!list.some((r) => r.id === selectedReciter.id)) {
      return [selectedReciter, ...list];
    }
    return list;
  }, [recitersCatalog, selectedReciter]);

  const filteredReciters = useMemo(() => {
    const q = normalizeRadioSearch(reciterSearch);
    return recitersCatalog.filter((r) => {
      if (reciterFilter !== 'all' && r.category !== reciterFilter) return false;
      if (onlyCachedReciters && (reciterCachedCountMap.get(r.id) ?? 0) === 0) return false;
      if (!q) return true;
      return normalizeRadioSearch(r.nameAr).includes(q) || normalizeRadioSearch(r.styleAr).includes(q);
    });
  }, [recitersCatalog, reciterFilter, onlyCachedReciters, reciterCachedCountMap, reciterSearch]);

  const filteredStations = useMemo(() => {
    const q = normalizeRadioSearch(stationSearch);
    return stations.filter((s) => {
      if (stationFilter !== 'all' && s.category !== stationFilter) return false;
      if (!q) return true;
      return normalizeRadioSearch(s.nameAr).includes(q) || normalizeRadioSearch(s.subtitleAr).includes(q);
    });
  }, [stations, stationFilter, stationSearch]);

  const handleDownloadPack = async (packId: string, surahs: number[]) => {
    if (downloadingPackId) {
      cancelPackRef.current = true;
      return;
    }

    const targets = surahs.filter((num) => isSurahAvailableForReciter(num, selectedReciter));
    if (targets.length === 0) {
      setPackNotice('السور المختارة في هذه الباقة غير متوفرة في تسجيل هذا القارئ.');
      return;
    }

    cancelPackRef.current = false;
    setPackNotice(null);
    setDownloadingPackId(packId);
    setPackProgress({ done: 0, total: targets.length });

    let done = 0;
    let newlySaved = 0;
    for (const num of targets) {
      if (cancelPackRef.current) break;
      const url = getSurahAudioUrl(num, selectedReciter);
      if (!cachedAudioSet.has(url)) {
        try {
          await downloadSurahAudioOffline(url);
          newlySaved += 1;
        } catch {
          // continue remaining surahs
        }
      }
      done += 1;
      setPackProgress({ done, total: targets.length });
    }

    await onRefreshAudioCache();
    setDownloadingPackId(null);
    setPackProgress(null);

    if (cancelPackRef.current) {
      setPackNotice('تم إيقاف التحميل، والمقاطع المحفوظة جاهزة الآن للتشغيل بدون نت.');
    } else if (newlySaved === 0) {
      setPackNotice('جميع سور هذه الباقة محفوظة مسبقاً على جهازك وتعمل بدون نت.');
    } else {
      setPackNotice(
        `تم حفظ ${toArabicIndicDigits(newlySaved)} سورة بصوت ${selectedReciter.nameAr} للعمل في الراديو بدون نت.`
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF5A]/30 dark:border-[#D4AF5A]/25 pb-6">
        <div>
          <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-[#123A2E] dark:text-[#FBF7EE]">
            راديو القرآن الكريم
          </h1>
          <p className="text-sm text-[#495E55] dark:text-[#C5D8D0] mt-1">
            يواصل التشغيل في الخلفية وشاشة القفل · ويدعم المقاطع المحملة مسبقاً بدون اتصال بالإنترنت
          </p>
        </div>

        {/* Mode Segmented Switcher & Reset */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#FAF6EE] dark:bg-[#0B2D24] border border-[#D4AF5A]/35 dark:border-[#D4AF5A]/25 rounded-xl">
            <button
              type="button"
              onClick={() => onChangeMode('continuous')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                mode === 'continuous'
                  ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
              }`}
            >
              <Headphones className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>راديو القارئ المتواصل</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('live')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                mode === 'live'
                  ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
              }`}
            >
              <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>البث الإذاعي المباشر</span>
            </button>
          </div>

          {onResetRadioSection && (
            <InlineResetButton
              label="إعادة ضبط الراديو"
              confirmLabel="إرجاع الراديو للافتراضي؟"
              onConfirmReset={onResetRadioSection}
            />
          )}
        </div>
      </div>

      {/* Now Playing Stage Card */}
      <section
        aria-label="المشغل الرئيسي لراديو القرآن الكريم"
        className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 min-w-0">
            <p className="text-xs font-medium text-[#B78428] dark:text-[#E3BF73]">
              {mode === 'continuous'
                ? isOnline
                  ? 'راديو التلاوات المتواصلة · يعمل في الخلفية'
                  : 'راديو التلاوات المحفوظة · بدون إنترنت'
                : 'إذاعة مباشرة على مدار ٢٤ ساعة'}
            </p>
            <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
              {mode === 'continuous' ? `سورة ${currentSurahMeta.name}` : selectedStation.nameAr}
            </h2>
            <p className="text-sm text-[#495E55] dark:text-[#93ACA1]">
              {mode === 'continuous'
                ? `${selectedReciter.nameAr} · ${selectedReciter.styleAr}`
                : selectedStation.subtitleAr}
            </p>
            {mode === 'continuous' && (
              <p className="text-xs text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                {isCurrentSurahCached
                  ? 'هذه السورة محفوظة على جهازك وتعمل بدون إنترنت'
                  : selectedReciterCachedSurahs.length > 0
                  ? `محفوظ لهذا القارئ ${toArabicIndicDigits(selectedReciterCachedSurahs.length)} سورة للعمل بدون نت`
                  : 'اختر إحدى الباقات بالأسفل لتحميل السور وتشغيل الراديو بدون نت'}
              </p>
            )}
          </div>

          {/* Primary Controls */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {mode === 'continuous' && (
              <button
                type="button"
                onClick={onPrevSurah}
                aria-label="السورة السابقة"
                className="min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:bg-[#E6EFEA] dark:hover:bg-[#132B23] text-xs sm:text-sm font-medium text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <SkipForward className="w-4 h-4" aria-hidden="true" />
                <span>السابقة</span>
              </button>
            )}

            <button
              type="button"
              onClick={onTogglePlay}
              disabled={isLoading}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] disabled:opacity-60 dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>جاري الاتصال...</span>
                </>
              ) : isPlaying ? (
                <>
                  <Pause className="w-5 h-5" aria-hidden="true" />
                  <span>إيقاف مؤقت</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" aria-hidden="true" />
                  <span>تشغيل الراديو</span>
                </>
              )}
            </button>

            {mode === 'continuous' && (
              <>
                <button
                  type="button"
                  onClick={onNextSurah}
                  aria-label="السورة التالية"
                  className="min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:bg-[#E6EFEA] dark:hover:bg-[#132B23] text-xs sm:text-sm font-medium text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <span>التالية</span>
                  <SkipBack className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onToggleShuffle}
                  aria-pressed={shuffle}
                  className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    shuffle
                      ? 'border-[#0B5D47] bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693] dark:bg-[#2AD693]/15 dark:text-[#2AD693]'
                      : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  <Shuffle className="w-4 h-4" aria-hidden="true" />
                  <span>عشوائي</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Volume Bar & Offline Notices */}
        <div className="pt-5 border-t border-[#D8E3DC] dark:border-[#1A332A] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-[220px] max-w-xs flex-1">
            <button
              type="button"
              onClick={() => onChangeVolume(volume === 0 ? 0.85 : 0)}
              aria-label={volume === 0 ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
              className="w-10 h-10 min-h-[44px] min-w-[40px] rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1]"
            >
              {volume === 0 ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              aria-label="مستوى صوت الراديو"
              className="w-full accent-[#0B5D47] dark:accent-[#2AD693] cursor-pointer"
            />
            <span className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums w-10 text-left">
              {toArabicIndicDigits(Math.round(volume * 100))}%
            </span>
          </div>

          <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
            يدعم التحكم من شاشة القفل وإشعارات النظام أثناء تصفح باقي أقسام التطبيق
          </p>
        </div>

        {!isOnline && mode === 'live' && (
          <div className="rounded-xl border border-[#B78428]/30 bg-[#B78428]/10 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]">
              <WifiOff className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
              <span>
                البث الإذاعي المباشر يتطلب اتصالاً بالإنترنت. يمكنك الاستماع للمقاطع المحفوظة مسبقاً بدون نت.
              </span>
            </div>
            {hasAnyCachedOfflineSurahs && (
              <button
                type="button"
                onClick={onSwitchToOfflineReady}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D] text-xs font-semibold whitespace-nowrap shrink-0"
              >
                تشغيل التلاوات المحفوظة بدون نت
              </button>
            )}
          </div>
        )}

        {error && (
          <p className="text-xs sm:text-sm text-[#9A3412] dark:text-[#FDBA74] bg-[#9A3412]/10 rounded-xl px-4 py-3">
            {error}
          </p>
        )}
      </section>

      {/* Mode 1: Continuous Reciter Radio + Offline Pre-download Packs */}
      {mode === 'continuous' && (
        <div className="space-y-4">
          {/* Mobile/Tablet Inner Tabs to avoid scrolling past reciters */}
          <div className="lg:hidden grid grid-cols-2 gap-1.5 p-1 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-xl">
            <button
              type="button"
              onClick={() => setMobileContinuousTab('reciters')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                mobileContinuousTab === 'reciters'
                  ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'text-[#495E55] dark:text-[#93ACA1]'
              }`}
            >
              اختر القارئ
            </button>
            <button
              type="button"
              onClick={() => setMobileContinuousTab('packs')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                mobileContinuousTab === 'packs'
                  ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                  : 'text-[#495E55] dark:text-[#93ACA1]'
              }`}
            >
              الباقات بدون نت والسور
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Reciters Directory */}
          <section
            className={`${
              mobileContinuousTab === 'reciters' ? 'block' : 'hidden lg:block'
            } lg:col-span-7 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-5`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  اختر القارئ لراديو التلاوات
                </h2>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 tabular-nums">
                  {toArabicIndicDigits(recitersCatalog.length)} قارئ ورواية متاحة للتشغيل المتواصل في الخلفية
                </p>
              </div>
              {reciterCachedCountMap.size > 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyCachedReciters((v) => !v)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    onlyCachedReciters
                      ? 'border-[#0B5D47] bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                      : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  المحفوظون بدون نت ({toArabicIndicDigits(reciterCachedCountMap.size)})
                </button>
              )}
            </div>

            {/* Quick Featured Reciters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {quickReciters.map((reciter) => {
                const active = reciter.id === selectedReciter.id;
                const cachedCount = reciterCachedCountMap.get(reciter.id) ?? 0;
                const shortName =
                  reciter.id === 'maher-muaiqly-r3'
                    ? 'المعيقلي (مجود)'
                    : reciter.id === 'minshawi-1967-r4'
                    ? 'المنشاوي (١٩٦٧)'
                    : reciter.id === 'abdulbasit-mujawad-r1'
                    ? 'عبدالباسط (مجود)'
                    : reciter.id === 'mustafa-ismail-mujawad-r2'
                    ? 'مصطفى إسماعيل'
                    : reciter.nameAr;

                return (
                  <button
                    key={reciter.id}
                    type="button"
                    onClick={() => onSelectReciter(reciter, true)}
                    className={`min-h-[48px] px-3 py-2 rounded-xl border text-right transition-colors flex flex-col justify-between gap-0.5 ${
                      active
                        ? 'border-[#0B5D47] bg-[#0B5D47]/10 dark:border-[#2AD693] dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693]'
                        : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47]/40 text-[#0E1D17] dark:text-[#EDF5F1]'
                    }`}
                  >
                    <span className="text-xs font-semibold truncate w-full">{shortName}</span>
                    <span className="text-[10px] text-[#495E55] dark:text-[#93ACA1] truncate w-full">
                      {cachedCount > 0
                        ? `${toArabicIndicDigits(cachedCount)} سورة بدون نت`
                        : reciter.isRare
                        ? 'تسجيل نادر'
                        : 'مصحف كامل'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search + Category Tabs */}
            <div className="space-y-3">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#62776E] dark:text-[#758E83] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={reciterSearch}
                  onChange={(e) => setReciterSearch(e.target.value)}
                  placeholder="ابحث باسم القارئ أو الرواية..."
                  aria-label="ابحث عن قارئ للراديو"
                  className="w-full min-h-[42px] pr-10 pl-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] rounded-xl">
                {(
                  [
                    { id: 'all', label: 'الكل' },
                    { id: 'haramain', label: 'أئمة الحرمين' },
                    { id: 'rare_classic', label: 'التلاوات النادرة' },
                    { id: 'contemporary', label: 'قراء معاصرون' },
                  ] as { id: ReciterFilterTab; label: string }[]
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setReciterFilter(cat.id)}
                    className={`min-h-[36px] px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      reciterFilter === cat.id
                        ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm'
                        : 'text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Reciters List */}
            <div className="max-h-[420px] overflow-y-auto divide-y divide-[#D8E3DC] dark:divide-[#1A332A] border border-[#D8E3DC] dark:border-[#1A332A] rounded-xl">
              {filteredReciters.length === 0 ? (
                <p className="p-6 text-center text-sm text-[#495E55] dark:text-[#93ACA1]">
                  لا يوجد قارئ مطابق لبحثك الحالي.
                </p>
              ) : (
                filteredReciters.slice(0, 80).map((reciter) => {
                  const active = reciter.id === selectedReciter.id;
                  const cachedCount = reciterCachedCountMap.get(reciter.id) ?? 0;
                  return (
                    <button
                      key={reciter.id}
                      type="button"
                      onClick={() => onSelectReciter(reciter, true)}
                      className={`w-full px-4 py-3 min-h-[54px] flex items-center justify-between gap-3 text-right transition-colors ${
                        active
                          ? 'bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693]'
                          : 'hover:bg-[#F2F6F4] dark:hover:bg-[#132B23] text-[#0E1D17] dark:text-[#EDF5F1]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{reciter.nameAr}</div>
                        <div className="text-xs text-[#495E55] dark:text-[#93ACA1] truncate">
                          {reciter.styleAr}
                        </div>
                      </div>
                      <div className="text-xs shrink-0 whitespace-nowrap tabular-nums">
                        {cachedCount > 0 ? (
                          <span className="text-[#0B5D47] dark:text-[#2AD693] font-medium">
                            {toArabicIndicDigits(cachedCount)} محفوظة
                          </span>
                        ) : active ? (
                          <span className="font-semibold">نشط الآن</span>
                        ) : (
                          <span className="text-[#62776E] dark:text-[#758E83]">تشغيل</span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Right Column: Offline Pre-Download Packs + Playable Surah Queue */}
          <aside
            className={`${
              mobileContinuousTab === 'packs' ? 'block' : 'hidden lg:block'
            } lg:col-span-5 space-y-6`}
          >
            {/* Offline Pre-download Card */}
            <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  تحميل مقاطع للراديو بدون نت
                </h2>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
                  حمّل باقات بصوت <strong className="text-[#0E1D17] dark:text-[#EDF5F1]">{selectedReciter.nameAr}</strong> لتعمل تلقائياً في الراديو عند انقطاع الإنترنت.
                </p>
              </div>

              <div className="space-y-3">
                {OFFLINE_RADIO_PACKS.map((pack) => {
                  const availableInPack = pack.surahs.filter((n) =>
                    isSurahAvailableForReciter(n, selectedReciter)
                  );
                  const cachedInPack = availableInPack.filter((n) =>
                    cachedAudioSet.has(getSurahAudioUrl(n, selectedReciter))
                  ).length;
                  const allSaved =
                    availableInPack.length > 0 && cachedInPack === availableInPack.length;
                  const isThisDownloading = downloadingPackId === pack.id;

                  return (
                    <div
                      key={pack.id}
                      className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <h3 className="text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                            {pack.label}
                          </h3>
                          <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                            {pack.description}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-[#0B5D47] dark:text-[#2AD693] tabular-nums shrink-0">
                          {toArabicIndicDigits(cachedInPack)}/{toArabicIndicDigits(availableInPack.length)}
                        </span>
                      </div>

                      {isThisDownloading && packProgress && (
                        <div className="space-y-1.5">
                          <div className="w-full h-2 rounded-full bg-white dark:bg-[#0D1E18] overflow-hidden border border-[#D8E3DC] dark:border-[#1A332A]">
                            <div
                              className="h-full bg-[#0B5D47] dark:bg-[#2AD693] transition-all"
                              style={{
                                width: `${Math.round((packProgress.done / Math.max(1, packProgress.total)) * 100)}%`,
                              }}
                            />
                          </div>
                          <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                            جاري التحميل: {toArabicIndicDigits(packProgress.done)} من{' '}
                            {toArabicIndicDigits(packProgress.total)}
                          </p>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={!isOnline && !isThisDownloading}
                        onClick={() => handleDownloadPack(pack.id, pack.surahs)}
                        className={`w-full min-h-[42px] px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${
                          isThisDownloading
                            ? 'border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] text-[#0E1D17] dark:text-[#EDF5F1]'
                            : allSaved
                            ? 'bg-[#0B5D47]/10 text-[#0B5D47] dark:bg-[#2AD693]/15 dark:text-[#2AD693]'
                            : 'bg-[#0B5D47] hover:bg-[#084736] text-white dark:bg-[#1EC987] dark:hover:bg-[#2AD693] dark:text-[#06110D]'
                        }`}
                      >
                        {isThisDownloading ? (
                          <>
                            <X className="w-4 h-4" aria-hidden="true" />
                            <span>إيقاف التحميل</span>
                          </>
                        ) : allSaved ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>الباقة جاهزة للعمل بدون نت</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4" aria-hidden="true" />
                            <span>تحميل الباقة للتشغيل بدون نت</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>

              {packNotice && (
                <p className="text-xs text-[#0B5D47] dark:text-[#2AD693] bg-[#0B5D47]/10 dark:bg-[#2AD693]/10 rounded-lg px-3 py-2">
                  {packNotice}
                </p>
              )}
            </div>

            {/* Surah Queue Card */}
            <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-between gap-2">
                <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  قائمة السور المتواصلة
                </h3>
                <span className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                  {toArabicIndicDigits(selectedReciterPlayableQueue.length)} سورة
                </span>
              </div>
              <div className="max-h-[300px] overflow-y-auto divide-y divide-[#D8E3DC] dark:divide-[#1A332A]">
                {selectedReciterPlayableQueue.map((surahNum) => {
                  const meta = SURAHS_META.find((s) => s.number === surahNum);
                  if (!meta) return null;
                  const active = surahNum === selectedSurahNumber;
                  const cached = cachedAudioSet.has(getSurahAudioUrl(surahNum, selectedReciter));
                  return (
                    <button
                      key={surahNum}
                      type="button"
                      onClick={() => onSelectSurahAndPlay(surahNum)}
                      className={`w-full px-4 py-2.5 min-h-[46px] flex items-center justify-between gap-3 text-right transition-colors ${
                        active
                          ? 'bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693]'
                          : 'hover:bg-[#F2F6F4] dark:hover:bg-[#132B23] text-[#0E1D17] dark:text-[#EDF5F1]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs text-[#62776E] dark:text-[#758E83] tabular-nums w-7 shrink-0">
                          {toArabicIndicDigits(surahNum)}
                        </span>
                        <span className="font-amiri text-base font-bold truncate">
                          سورة {meta.name}
                        </span>
                      </div>
                      <span className="text-[11px] shrink-0 whitespace-nowrap">
                        {cached ? (
                          <span className="text-[#0B5D47] dark:text-[#2AD693] font-medium">
                            محفوظة بدون نت
                          </span>
                        ) : active ? (
                          <span className="font-medium">محددة</span>
                        ) : (
                          <span className="text-[#62776E] dark:text-[#758E83]">تشغيل</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
          </div>
        </div>
      )}

      {/* Mode 2: 24/7 Live Radio Stations */}
      {mode === 'live' && (
        <section className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                محطات البث الإذاعي المباشر
              </h2>
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 tabular-nums">
                {toArabicIndicDigits(stations.length)} إذاعة قرآنية متواصلة على مدار الساعة بما فيها الإذاعة المصرية
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search
                className="w-4 h-4 text-[#62776E] dark:text-[#758E83] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={stationSearch}
                onChange={(e) => setStationSearch(e.target.value)}
                placeholder="ابحث عن إذاعة أو قارئ..."
                aria-label="ابحث في الإذاعات المباشرة"
                className="w-full min-h-[42px] pr-10 pl-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
              />
            </div>
          </div>

          {/* Egyptian Cairo Quran Radio Featured Quick Banner */}
          {(() => {
            const cairoStation = stations.find((s) => s.id === 'radio-egypt-cairo');
            if (!cairoStation) return null;
            const isCairoActive = selectedStation.id === cairoStation.id;
            return (
              <div className="rounded-xl border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-[#0B5D47]/6 dark:bg-[#2AD693]/10 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] flex items-center justify-center shrink-0">
                    <Radio className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                      {cairoStation.nameAr}
                    </h3>
                    <p className="text-xs text-[#495E55] dark:text-[#93ACA1] truncate">
                      {cairoStation.subtitleAr}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    isCairoActive && isPlaying ? onTogglePlay() : onSelectStation(cairoStation, true)
                  }
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  {isCairoActive && isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" aria-hidden="true" />
                      <span>إيقاف الإذاعة المصرية</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>تشغيل إذاعة القاهرة الآن</span>
                    </>
                  )}
                </button>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-1 p-1 bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] rounded-xl">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'egypt', label: 'إذاعة مصر' },
                { id: 'haramain', label: 'الحرمين' },
                { id: 'classic', label: 'التراثية' },
                { id: 'contemporary', label: 'معاصرون' },
                { id: 'general', label: 'إذاعات عامة' },
              ] as { id: StationFilterTab; label: string }[]
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setStationFilter(cat.id)}
                className={`min-h-[38px] px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  stationFilter === cat.id
                    ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm'
                    : 'text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {filteredStations.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#495E55] dark:text-[#93ACA1]">
              لا توجد إذاعة مطابقة لبحثك.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[540px] overflow-y-auto pl-1">
              {filteredStations.slice(0, 90).map((station) => {
                const active = station.id === selectedStation.id;
                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => onSelectStation(station, true)}
                    className={`text-right rounded-xl border p-4 flex items-center justify-between gap-3 transition-colors ${
                      active
                        ? 'border-[#0B5D47] bg-[#0B5D47]/10 dark:border-[#2AD693] dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693]'
                        : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47]/40 text-[#0E1D17] dark:text-[#EDF5F1]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-amiri text-lg font-bold truncate">{station.nameAr}</div>
                      <div className="text-xs text-[#495E55] dark:text-[#93ACA1] truncate mt-0.5">
                        {station.subtitleAr}
                      </div>
                    </div>
                    <div className="w-9 h-9 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] flex items-center justify-center shrink-0">
                      {active && isPlaying ? (
                        <Pause className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                      ) : (
                        <Play className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
