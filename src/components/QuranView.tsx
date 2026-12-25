import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  Headphones,
  Image as ImageIcon,
  List,
  Mic,
  Minimize2,
  Pause,
  Play,
  Repeat,
  RotateCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Tag,
  Trash2,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import {
  AyahItem,
  CURATED_RECITERS,
  DEFAULT_RECITER_ID,
  ReciterCategory,
  ReciterInfo,
  SURAHS_META,
  downloadSurahAudioOffline,
  fetchAllQuranReciters,
  fetchSurahAyahs,
  getFirstAvailableSurahForReciter,
  getSurahAudioUrl,
  isSurahAvailableForReciter,
  listCachedAudioUrls,
  removeSurahAudioOffline,
  toArabicIndicDigits,
} from '../data/quranData';
import {
  AYAH_RECITERS,
  AyahReciterInfo,
  AyahTafsirItem,
  TAFSIR_EDITIONS,
  TabariTafsirTrack,
  TafsirEditionId,
  fetchSurahTafsir,
  fetchTabariAudioTafsir,
  findTabariTracksForSurah,
  getAyahAudioUrl,
  inferAyahReciterFromFullReciter,
  pickTabariTrackForAyah,
  speakArabicTafsir,
  stopArabicSpeech,
} from '../data/tafsirData';
import {
  DEFAULT_WIRD_SETTINGS,
  MUSHAF_TAG_STYLES,
  MushafTag,
  MushafTagColorId,
  QuranFontType,
  WirdReminderSettings,
  loadMushafTags,
  loadQuranFontType,
  saveMushafTags,
  saveQuranFontType,
} from '../data/wirdAndDuaData';
import { KhatmDuaAndWirdPanel } from './KhatmDuaAndWirdPanel';
import { TaahadQuranPanel } from './TaahadQuranPanel';
import { InlineResetButton } from './InlineResetButton';
import { ShareCardModal, ShareCardPayload } from './ShareCardModal';

interface QuranViewProps {
  selectedSurah: number;
  onSelectSurah: (surahNumber: number) => void;
  bookmark: { surahNumber: number; ayahNumber: number } | null;
  onSaveBookmark: (surahNumber: number, ayahNumber: number) => void;
  onPauseRadio?: () => void;
  onAudioCacheChanged?: () => void;
  wirdSettings?: WirdReminderSettings;
  todayDateKey?: string;
  onUpdateWirdSettings?: (patch: Partial<WirdReminderSettings>) => void;
  onCompleteTodayWird?: () => void;
  onPreviewWirdReminder?: () => void;
  onResetQuranSection?: () => void | Promise<void>;
  quranResetVersion?: number;
}

type FontScale = 'sm' | 'md' | 'lg';
type RevelationFilter = 'all' | 'مكية' | 'مدنية';
type ReciterFilter = 'all' | ReciterCategory;
type PlaybackMode = 'surah' | 'ayah';
type ExplainPhase = 'idle' | 'reciting' | 'speaking' | 'mp3';
type QuranWorkspaceTab = 'mushaf' | 'taahad' | 'tafsir' | 'wird_dua' | 'tags';

const RECITER_ID_STORAGE_KEY = 'alhamdulillah_reciter_id';
const RECITER_OBJ_STORAGE_KEY = 'alhamdulillah_reciter_obj';
const TAFSIR_EDITION_STORAGE_KEY = 'alhamdulillah_tafsir_edition';

function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim();
}

function loadInitialReciter(): ReciterInfo {
  try {
    const savedObjRaw = localStorage.getItem(RECITER_OBJ_STORAGE_KEY);
    if (savedObjRaw) {
      const parsed = JSON.parse(savedObjRaw) as ReciterInfo;
      if (parsed?.id && parsed?.serverUrl && parsed?.nameAr) {
        return parsed;
      }
    }
    const savedId = localStorage.getItem(RECITER_ID_STORAGE_KEY);
    if (savedId) {
      const found = CURATED_RECITERS.find((r) => r.id === savedId);
      if (found) return found;
    }
  } catch {
    // ignore storage errors
  }
  return CURATED_RECITERS.find((r) => r.id === DEFAULT_RECITER_ID) ?? CURATED_RECITERS[0];
}

function loadInitialTafsirEdition(): TafsirEditionId {
  try {
    const saved = localStorage.getItem(TAFSIR_EDITION_STORAGE_KEY);
    if (saved && TAFSIR_EDITIONS.some((e) => e.id === saved)) {
      return saved as TafsirEditionId;
    }
  } catch {
    // ignore
  }
  return 'ar.muyassar';
}

const QUICK_RECITER_IDS = [
  'maher-muaiqly-r1',
  'maher-muaiqly-r3',
  'minshawi-1967-r4',
  'abdulbasit-mujawad-r1',
  'muhammad-refaat-r1',
  'mustafa-ismail-mujawad-r2',
  'ali-jaber-r1',
  'yasser-dosari-r1',
];

export const QuranView: React.FC<QuranViewProps> = ({
  selectedSurah,
  onSelectSurah,
  bookmark,
  onSaveBookmark,
  onPauseRadio,
  onAudioCacheChanged,
  wirdSettings = DEFAULT_WIRD_SETTINGS,
  todayDateKey = '',
  onUpdateWirdSettings,
  onCompleteTodayWird,
  onPreviewWirdReminder,
  onResetQuranSection,
  quranResetVersion = 0,
}) => {
  const [quranTab, setQuranTab] = useState<QuranWorkspaceTab>(() => {
    try {
      const pending = sessionStorage.getItem('alhamdulillah_pending_quran_tab');
      if (pending === 'taahad' || pending === 'mushaf' || pending === 'tafsir' || pending === 'wird_dua' || pending === 'tags') {
        sessionStorage.removeItem('alhamdulillah_pending_quran_tab');
        return pending;
      }
    } catch {
      // ignore
    }
    return 'mushaf';
  });

  useEffect(() => {
    const onOpenTab = (e: Event) => {
      const tab = (e as CustomEvent<{ tab?: QuranWorkspaceTab }>).detail?.tab;
      if (tab === 'taahad' || tab === 'mushaf' || tab === 'tafsir' || tab === 'wird_dua' || tab === 'tags') {
        setQuranTab(tab);
        setFocusMode(false);
      }
    };
    window.addEventListener('alhamdulillah:open-quran-tab', onOpenTab);
    return () => window.removeEventListener('alhamdulillah:open-quran-tab', onOpenTab);
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [revFilter, setRevFilter] = useState<RevelationFilter>('all');
  const [fontScale, setFontScale] = useState<FontScale>('md');
  const [fontType, setFontType] = useState<QuranFontType>(loadQuranFontType);
  const [showFontPreviewPanel, setShowFontPreviewPanel] = useState(false);
  const [showAudioDetails, setShowAudioDetails] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [copiedAyah, setCopiedAyah] = useState(false);
  const [mobileSurahDrawerOpen, setMobileSurahDrawerOpen] = useState(false);

  // Multi-tag Mushaf bookmarks
  const [mushafTags, setMushafTags] = useState<MushafTag[]>(loadMushafTags);
  const [tagColorFilter, setTagColorFilter] = useState<'all' | MushafTagColorId>('all');
  const [tagEditorOpen, setTagEditorOpen] = useState(false);
  const [draftTagColor, setDraftTagColor] = useState<MushafTagColorId>('emerald');
  const [draftTagLabel, setDraftTagLabel] = useState('');
  const pendingScrollAyahRef = useRef<number | null>(null);

  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Reciters & Full-Surah Audio player state
  const [recitersCatalog, setRecitersCatalog] = useState<ReciterInfo[]>(CURATED_RECITERS);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [selectedReciter, setSelectedReciter] = useState<ReciterInfo>(loadInitialReciter);
  const [reciterModalOpen, setReciterModalOpen] = useState(false);
  const [reciterSearch, setReciterSearch] = useState('');
  const [reciterFilter, setReciterFilter] = useState<ReciterFilter>('all');
  const [onlyAvailableForSurah, setOnlyAvailableForSurah] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pendingAutoPlayRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [cachedAudioSet, setCachedAudioSet] = useState<Set<string>>(() => new Set());
  const [downloadingSingle, setDownloadingSingle] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);
  const batchCancelRef = useRef(false);

  // Surah & Ayah Repetition state
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('surah');
  const [surahRepeatTarget, setSurahRepeatTarget] = useState<number>(1); // 0 = infinity
  const [surahRepeatDone, setSurahRepeatDone] = useState<number>(1);

  const surahMeta = useMemo(
    () => SURAHS_META.find((s) => s.number === selectedSurah) ?? SURAHS_META[0],
    [selectedSurah]
  );

  const [ayahReciter, setAyahReciter] = useState<AyahReciterInfo>(() =>
    inferAyahReciterFromFullReciter(selectedReciter.id, selectedReciter.nameAr)
  );
  const [rangeStart, setRangeStart] = useState<number>(1);
  const [rangeEnd, setRangeEnd] = useState<number>(surahMeta.ayahCount);
  const [activeAyahNumber, setActiveAyahNumber] = useState<number>(1);
  const [ayahRepeatTarget, setAyahRepeatTarget] = useState<number>(3);
  const [ayahRepeatDone, setAyahRepeatDone] = useState<number>(1);
  const [rangeRepeatTarget, setRangeRepeatTarget] = useState<number>(1); // 0 = infinity
  const [rangeRepeatDone, setRangeRepeatDone] = useState<number>(1);
  const [ayahPlaying, setAyahPlaying] = useState<boolean>(false);
  const [ayahLoading, setAyahLoading] = useState<boolean>(false);
  const ayahAudioRef = useRef<HTMLAudioElement | null>(null);
  const ayahAutoPlayRef = useRef(false);
  const ayahSpanRefs = useRef<Record<number, HTMLSpanElement | null>>({});

  // Selected Ayah for actions & Tafsir
  const [selectedTafsirAyah, setSelectedTafsirAyah] = useState<number>(() =>
    bookmark?.surahNumber === selectedSurah ? bookmark.ayahNumber : 1
  );
  const [tafsirEdition, setTafsirEdition] = useState<TafsirEditionId>(loadInitialTafsirEdition);
  const [tafsirViewMode, setTafsirViewMode] = useState<'single' | 'surah'>('single');
  const [tafsirSearchQuery, setTafsirSearchQuery] = useState('');
  const [tafsirAyahs, setTafsirAyahs] = useState<AyahTafsirItem[]>([]);
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [tafsirError, setTafsirError] = useState<string | null>(null);
  const tafsirSectionRef = useRef<HTMLElement | null>(null);
  const [shareCardPayload, setShareCardPayload] = useState<ShareCardPayload | null>(null);

  // Sheikh Audio Tafsir (Tabari MP3 + Ayah-Recite-and-Explain)
  const [tabariCatalog, setTabariCatalog] = useState<TabariTafsirTrack[]>([]);
  const [tabariPlaying, setTabariPlaying] = useState(false);
  const [tabariLoading, setTabariLoading] = useState(false);
  const [tabariProgress, setTabariProgress] = useState(0);
  const [tabariDuration, setTabariDuration] = useState(0);
  const [tabariError, setTabariError] = useState<string | null>(null);
  const [selectedTabariTrackId, setSelectedTabariTrackId] = useState<number | null>(null);
  const tabariAudioRef = useRef<HTMLAudioElement | null>(null);
  const tabariAutoPlayRef = useRef(false);

  useEffect(() => {
    if (quranResetVersion === 0) return;
    setFontType('uthmani');
    setFontScale('md');
    setMushafTags([]);
    setTagColorFilter('all');
    setTafsirEdition('ar.muyassar');
    setSelectedReciter(
      CURATED_RECITERS.find((r) => r.id === DEFAULT_RECITER_ID) ?? CURATED_RECITERS[0]
    );
    setFocusMode(false);
    setPlaybackMode('surah');
    setSurahRepeatTarget(1);
    setAyahRepeatTarget(3);
  }, [quranResetVersion]);

  const [explainPhase, setExplainPhase] = useState<ExplainPhase>('idle');
  const explainPendingRef = useRef(false);

  // Reset range & selected ayah when surah changes
  useEffect(() => {
    const targetFromPending = pendingScrollAyahRef.current;
    const initialAyah =
      targetFromPending && targetFromPending <= surahMeta.ayahCount
        ? targetFromPending
        : bookmark?.surahNumber === selectedSurah && bookmark.ayahNumber <= surahMeta.ayahCount
        ? bookmark.ayahNumber
        : 1;
    setRangeStart(1);
    setRangeEnd(surahMeta.ayahCount);
    setActiveAyahNumber(initialAyah);
    setSelectedTafsirAyah(initialAyah);
    setAyahRepeatDone(1);
    setRangeRepeatDone(1);
    setSurahRepeatDone(1);
    setAyahPlaying(false);
    setAyahLoading(false);
    ayahAutoPlayRef.current = false;
    explainPendingRef.current = false;
    setExplainPhase('idle');
    stopArabicSpeech();
  }, [selectedSurah, surahMeta.ayahCount, bookmark]);

  // Scroll to a jumped tagged Ayah once Ayahs finish loading
  useEffect(() => {
    const target = pendingScrollAyahRef.current;
    if (!target || loading || ayahs.length === 0 || quranTab !== 'mushaf') return;
    const el = ayahSpanRefs.current[target];
    if (el) {
      pendingScrollAyahRef.current = null;
      requestAnimationFrame(() => {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
  }, [loading, ayahs, quranTab]);

  const handleChangeFontType = (next: QuranFontType) => {
    setFontType(next);
    saveQuranFontType(next);
  };

  const handleSaveMushafTag = (
    surahNumber: number,
    ayahNumber: number,
    colorId: MushafTagColorId,
    customLabel?: string
  ) => {
    const styleMeta = MUSHAF_TAG_STYLES.find((s) => s.id === colorId) ?? MUSHAF_TAG_STYLES[0];
    const cleanLabel = customLabel?.trim() || styleMeta.defaultLabel;
    const existingIdx = mushafTags.findIndex(
      (t) => t.surahNumber === surahNumber && t.ayahNumber === ayahNumber
    );
    let nextTags: MushafTag[];
    if (existingIdx >= 0) {
      nextTags = mushafTags.map((t, idx) =>
        idx === existingIdx
          ? { ...t, colorId, label: cleanLabel, createdAt: Date.now() }
          : t
      );
    } else {
      const newTag: MushafTag = {
        id: `tag_${surahNumber}_${ayahNumber}_${Date.now()}`,
        surahNumber,
        ayahNumber,
        label: cleanLabel,
        colorId,
        createdAt: Date.now(),
      };
      nextTags = [newTag, ...mushafTags];
    }
    setMushafTags(nextTags);
    saveMushafTags(nextTags);
    onSaveBookmark(surahNumber, ayahNumber);
    setTagEditorOpen(false);
    setDraftTagLabel('');
  };

  const handleRemoveMushafTag = (tagId: string) => {
    const nextTags = mushafTags.filter((t) => t.id !== tagId);
    setMushafTags(nextTags);
    saveMushafTags(nextTags);
  };

  const handleJumpToTag = (surahNumber: number, ayahNumber: number) => {
    pendingScrollAyahRef.current = ayahNumber;
    setSelectedTafsirAyah(ayahNumber);
    setActiveAyahNumber(ayahNumber);
    onSaveBookmark(surahNumber, ayahNumber);
    setQuranTab('mushaf');
    if (surahNumber !== selectedSurah) {
      onSelectSurah(surahNumber);
    } else {
      requestAnimationFrame(() => {
        ayahSpanRefs.current[ayahNumber]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        pendingScrollAyahRef.current = null;
      });
    }
  };

  // Keep ayah reciter aligned when main reciter changes
  useEffect(() => {
    setAyahReciter(inferAyahReciterFromFullReciter(selectedReciter.id, selectedReciter.nameAr));
  }, [selectedReciter]);

  const stopAllOtherAudio = useCallback(
    (except?: 'surah' | 'ayah' | 'tabari') => {
      onPauseRadio?.();
      if (except !== 'surah' && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
      if (except !== 'ayah' && ayahAudioRef.current && !ayahAudioRef.current.paused) {
        ayahAudioRef.current.pause();
        setAyahPlaying(false);
        ayahAutoPlayRef.current = false;
      }
      if (except !== 'tabari' && tabariAudioRef.current && !tabariAudioRef.current.paused) {
        tabariAudioRef.current.pause();
        setTabariPlaying(false);
      }
      stopArabicSpeech();
      if (except !== 'ayah') {
        explainPendingRef.current = false;
        setExplainPhase((prev) => (prev === 'speaking' || prev === 'reciting' ? 'idle' : prev));
      }
    },
    [onPauseRadio]
  );

  // Pause all Quran audio when Radio starts
  useEffect(() => {
    const handlePauseQuran = () => {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
      if (ayahAudioRef.current && !ayahAudioRef.current.paused) {
        ayahAudioRef.current.pause();
        setAyahPlaying(false);
        ayahAutoPlayRef.current = false;
      }
      if (tabariAudioRef.current && !tabariAudioRef.current.paused) {
        tabariAudioRef.current.pause();
        setTabariPlaying(false);
      }
      explainPendingRef.current = false;
      setExplainPhase('idle');
      stopArabicSpeech();
    };
    window.addEventListener('alhamdulillah:pause-quran-player', handlePauseQuran);
    return () => window.removeEventListener('alhamdulillah:pause-quran-player', handlePauseQuran);
  }, []);

  const isCurrentSurahAvailable = useMemo(
    () => isSurahAvailableForReciter(selectedSurah, selectedReciter),
    [selectedSurah, selectedReciter]
  );

  const firstAvailableSurah = useMemo(
    () => getFirstAvailableSurahForReciter(selectedReciter),
    [selectedReciter]
  );

  const firstAvailableSurahMeta = useMemo(
    () => SURAHS_META.find((s) => s.number === firstAvailableSurah) ?? SURAHS_META[0],
    [firstAvailableSurah]
  );

  const quickReciters = useMemo(() => {
    const base = QUICK_RECITER_IDS.map((id) => recitersCatalog.find((r) => r.id === id)).filter(
      Boolean
    ) as ReciterInfo[];
    if (!base.some((r) => r.id === selectedReciter.id)) {
      return [selectedReciter, ...base];
    }
    return base;
  }, [recitersCatalog, selectedReciter]);

  const filteredSurahs = useMemo(() => {
    const q = normalizeArabic(searchQuery);
    return SURAHS_META.filter((s) => {
      if (revFilter !== 'all' && s.revelationType !== revFilter) return false;
      if (!q) return true;
      return normalizeArabic(s.name).includes(q) || String(s.number) === q;
    });
  }, [searchQuery, revFilter]);

  const filteredReciters = useMemo(() => {
    const q = normalizeArabic(reciterSearch);
    return recitersCatalog.filter((r) => {
      if (reciterFilter !== 'all' && r.category !== reciterFilter) return false;
      if (onlyAvailableForSurah && !isSurahAvailableForReciter(selectedSurah, r)) return false;
      if (!q) return true;
      return normalizeArabic(r.nameAr).includes(q) || normalizeArabic(r.styleAr).includes(q);
    });
  }, [recitersCatalog, reciterFilter, onlyAvailableForSurah, reciterSearch, selectedSurah]);

  // Load full mp3quran.net reciters catalog + Tabari Audio Tafsir catalog in background
  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    fetchAllQuranReciters()
      .then((all) => {
        if (!active) return;
        setRecitersCatalog(all);
        setCatalogLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setCatalogLoading(false);
      });

    fetchTabariAudioTafsir()
      .then((tracks) => {
        if (active) setTabariCatalog(tracks);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Close reciter modal on Escape
  useEffect(() => {
    if (!reciterModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setReciterModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reciterModalOpen]);

  // Load Surah Ayahs
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchSurahAyahs(selectedSurah)
      .then((data) => {
        if (!active) return;
        setAyahs(data);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('تعذر تحميل آيات السورة في الوقت الحالي. تأكد من الاتصال بالإنترنت وأعد المحاولة.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSurah, reloadKey]);

  // Load Arabic Tafsir for current Surah & edition
  useEffect(() => {
    let active = true;
    setTafsirLoading(true);
    setTafsirError(null);

    fetchSurahTafsir(selectedSurah, tafsirEdition)
      .then((list) => {
        if (!active) return;
        setTafsirAyahs(list);
        setTafsirLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setTafsirAyahs([]);
        setTafsirLoading(false);
        setTafsirError(
          'تعذر تحميل التفسير المكتوب حالياً. تأكد من الاتصال بالإنترنت لتحميله وحفظه للقراءة بدون نت.'
        );
      });

    return () => {
      active = false;
    };
  }, [selectedSurah, tafsirEdition]);

  const surahTabariTracks = useMemo(
    () => findTabariTracksForSurah(tabariCatalog, selectedSurah),
    [tabariCatalog, selectedSurah]
  );

  const activeTabariTrack = useMemo(() => {
    if (surahTabariTracks.length === 0) return null;
    if (selectedTabariTrackId !== null) {
      const explicit = surahTabariTracks.find((t) => t.id === selectedTabariTrackId);
      if (explicit) return explicit;
    }
    return pickTabariTrackForAyah(surahTabariTracks, selectedTafsirAyah);
  }, [surahTabariTracks, selectedTabariTrackId, selectedTafsirAyah]);

  // Auto-sync Tabari track when selectedTafsirAyah changes unless user locked another episode
  useEffect(() => {
    const matched = pickTabariTrackForAyah(surahTabariTracks, selectedTafsirAyah);
    if (matched) {
      setSelectedTabariTrackId(matched.id);
    } else {
      setSelectedTabariTrackId(null);
    }
  }, [surahTabariTracks, selectedTafsirAyah]);

  // Reload Tabari audio element when active track changes
  useEffect(() => {
    const audio = tabariAudioRef.current;
    const shouldPlay = tabariAutoPlayRef.current;
    tabariAutoPlayRef.current = false;
    if (!audio) return;

    audio.pause();
    audio.currentTime = 0;
    audio.load();
    setTabariPlaying(false);
    setTabariLoading(false);
    setTabariProgress(0);
    setTabariDuration(0);
    setTabariError(null);

    if (shouldPlay && activeTabariTrack) {
      stopAllOtherAudio('tabari');
      setTabariLoading(true);
      audio
        .play()
        .then(() => {
          setTabariPlaying(true);
          setTabariLoading(false);
        })
        .catch(() => {
          setTabariPlaying(false);
          setTabariLoading(false);
          setTabariError('تعذر تشغيل التفسير الصوتي حالياً.');
        });
    }
  }, [activeTabariTrack?.url, stopAllOtherAudio]);

  const refreshCachedAudioList = async () => {
    const urls = await listCachedAudioUrls();
    setCachedAudioSet(new Set(urls));
    onAudioCacheChanged?.();
  };

  useEffect(() => {
    refreshCachedAudioList();
  }, []);

  const currentAudioUrl = useMemo(
    () => getSurahAudioUrl(selectedSurah, selectedReciter),
    [selectedSurah, selectedReciter]
  );
  const isCurrentAudioCached = cachedAudioSet.has(currentAudioUrl);

  const currentAyahAudioUrl = useMemo(
    () => getAyahAudioUrl(selectedSurah, activeAyahNumber, ayahReciter.folder),
    [selectedSurah, activeAyahNumber, ayahReciter.folder]
  );

  const handleToggleOfflineSurahAudio = async () => {
    if (!isCurrentSurahAvailable) return;
    setAudioError(null);
    if (isCurrentAudioCached) {
      await removeSurahAudioOffline(currentAudioUrl);
      await refreshCachedAudioList();
      return;
    }
    setDownloadingSingle(true);
    try {
      await downloadSurahAudioOffline(currentAudioUrl);
      await refreshCachedAudioList();
    } catch {
      setAudioError('تعذر حفظ السورة حالياً. تأكد من الاتصال بالإنترنت أثناء التحميل الأول.');
    } finally {
      setDownloadingSingle(false);
    }
  };

  const handleDownloadJuzAmmaOffline = async () => {
    if (batchProgress) {
      batchCancelRef.current = true;
      return;
    }
    const targetSurahs = [
      1, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99,
      100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114,
    ].filter((num) => isSurahAvailableForReciter(num, selectedReciter));

    batchCancelRef.current = false;
    setBatchProgress({ done: 0, total: targetSurahs.length });

    let done = 0;
    for (const num of targetSurahs) {
      if (batchCancelRef.current) break;
      const url = getSurahAudioUrl(num, selectedReciter);
      if (!cachedAudioSet.has(url)) {
        try {
          await downloadSurahAudioOffline(url);
        } catch {
          // continue batch for remaining surahs
        }
      }
      done += 1;
      setBatchProgress({ done, total: targetSurahs.length });
    }

    await refreshCachedAudioList();
    setBatchProgress(null);
  };

  // Reset and reload full-surah audio when switching surah or reciter
  useEffect(() => {
    const audio = audioRef.current;
    const shouldAutoPlay = pendingAutoPlayRef.current;
    pendingAutoPlayRef.current = false;

    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      audio.load();
    }
    setIsPlaying(false);
    setAudioLoading(false);
    setAudioProgress(0);
    setAudioDuration(0);
    setAudioError(null);
    setSurahRepeatDone(1);

    if (shouldAutoPlay && audio && isSurahAvailableForReciter(selectedSurah, selectedReciter)) {
      stopAllOtherAudio('surah');
      setAudioLoading(true);
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
          setAudioLoading(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setAudioLoading(false);
        });
    }
  }, [selectedSurah, selectedReciter, stopAllOtherAudio]);

  // Reload per-ayah audio when ayah URL changes
  useEffect(() => {
    const audio = ayahAudioRef.current;
    const shouldAutoPlay = ayahAutoPlayRef.current;
    ayahAutoPlayRef.current = false;
    if (!audio) return;

    audio.pause();
    audio.currentTime = 0;
    audio.load();
    setAyahPlaying(false);
    setAyahLoading(false);

    if (shouldAutoPlay) {
      setAyahLoading(true);
      audio
        .play()
        .then(() => {
          setAyahPlaying(true);
          setAyahLoading(false);
        })
        .catch(() => {
          setAyahPlaying(false);
          setAyahLoading(false);
          explainPendingRef.current = false;
          setExplainPhase('idle');
          setAudioError('تعذر تشغيل تلاوة الآية حالياً.');
        });
    }
  }, [currentAyahAudioUrl]);

  // Scroll active Ayah into view gently during Ayah-by-Ayah repetition
  useEffect(() => {
    if (playbackMode !== 'ayah' || !ayahPlaying) return;
    const el = ayahSpanRefs.current[activeAyahNumber];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeAyahNumber, ayahPlaying, playbackMode]);

  const handleSelectReciter = (reciter: ReciterInfo, autoPlay = false) => {
    if (isPlaying || autoPlay) {
      pendingAutoPlayRef.current = true;
    }
    setSelectedReciter(reciter);
    try {
      localStorage.setItem(RECITER_ID_STORAGE_KEY, reciter.id);
      localStorage.setItem(RECITER_OBJ_STORAGE_KEY, JSON.stringify(reciter));
    } catch {
      // ignore storage errors
    }
  };

  const togglePlayAudio = async () => {
    const audio = audioRef.current;
    if (!audio || !isCurrentSurahAvailable) return;
    setAudioError(null);

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      stopAllOtherAudio('surah');
      setAudioLoading(true);
      await audio.play();
      setIsPlaying(true);
      setAudioLoading(false);
    } catch {
      setAudioLoading(false);
      setIsPlaying(false);
      setAudioError('تعذر تشغيل التلاوة الصوتية حالياً.');
    }
  };

  const handleStartAyahPlayback = async (startFromAyah?: number) => {
    setAudioError(null);
    stopAllOtherAudio('ayah');
    explainPendingRef.current = false;
    setExplainPhase('idle');

    const safeStart = Math.max(1, Math.min(surahMeta.ayahCount, rangeStart));
    const safeEnd = Math.max(safeStart, Math.min(surahMeta.ayahCount, rangeEnd));
    setRangeStart(safeStart);
    setRangeEnd(safeEnd);

    const targetAyah =
      startFromAyah !== undefined
        ? Math.max(1, Math.min(surahMeta.ayahCount, startFromAyah))
        : activeAyahNumber >= safeStart && activeAyahNumber <= safeEnd
        ? activeAyahNumber
        : safeStart;

    setPlaybackMode('ayah');
    setAyahRepeatDone(1);
    setRangeRepeatDone(1);

    if (targetAyah !== activeAyahNumber) {
      ayahAutoPlayRef.current = true;
      setActiveAyahNumber(targetAyah);
      return;
    }

    const audio = ayahAudioRef.current;
    if (!audio) return;
    if (ayahPlaying && startFromAyah === undefined) {
      audio.pause();
      setAyahPlaying(false);
      return;
    }

    try {
      setAyahLoading(true);
      audio.currentTime = 0;
      await audio.play();
      setAyahPlaying(true);
      setAyahLoading(false);
    } catch {
      setAyahLoading(false);
      setAyahPlaying(false);
      setAudioError('تعذر تشغيل تلاوة الآية حالياً.');
    }
  };

  const handleStopAyahPlayback = () => {
    ayahAutoPlayRef.current = false;
    explainPendingRef.current = false;
    setExplainPhase('idle');
    stopArabicSpeech();
    if (ayahAudioRef.current) {
      ayahAudioRef.current.pause();
      ayahAudioRef.current.currentTime = 0;
    }
    setAyahPlaying(false);
    setAyahLoading(false);
  };

  const selectedAyahObj = useMemo(
    () => ayahs.find((a) => a.numberInSurah === selectedTafsirAyah) ?? null,
    [ayahs, selectedTafsirAyah]
  );

  const selectedAyahTafsir = useMemo(
    () => tafsirAyahs.find((t) => t.numberInSurah === selectedTafsirAyah) ?? null,
    [tafsirAyahs, selectedTafsirAyah]
  );

  const triggerTabariExplanation = useCallback(() => {
    const audio = tabariAudioRef.current;
    const matched = pickTabariTrackForAyah(surahTabariTracks, selectedTafsirAyah);
    if (!audio || !matched) {
      setExplainPhase('idle');
      return;
    }

    setExplainPhase('mp3');
    if (activeTabariTrack?.id !== matched.id) {
      tabariAutoPlayRef.current = true;
      setSelectedTabariTrackId(matched.id);
      return;
    }

    stopAllOtherAudio('tabari');
    setTabariLoading(true);
    audio
      .play()
      .then(() => {
        setTabariPlaying(true);
        setTabariLoading(false);
      })
      .catch(() => {
        setTabariPlaying(false);
        setTabariLoading(false);
        setExplainPhase('idle');
        setTabariError('تعذر تشغيل التفسير الصوتي حالياً.');
      });
  }, [surahTabariTracks, selectedTafsirAyah, activeTabariTrack?.id, stopAllOtherAudio]);

  const explainSpecificAyahWithVoice = async (targetAyahNum: number) => {
    setAudioError(null);
    setTabariError(null);

    if (explainPhase !== 'idle' && targetAyahNum === selectedTafsirAyah) {
      handleStopAyahPlayback();
      if (tabariAudioRef.current) {
        tabariAudioRef.current.pause();
      }
      setTabariPlaying(false);
      return;
    }

    setSelectedTafsirAyah(targetAyahNum);
    stopAllOtherAudio('ayah');
    explainPendingRef.current = true;
    setExplainPhase('reciting');
    setAyahRepeatDone(1);
    setRangeRepeatDone(1);

    if (activeAyahNumber !== targetAyahNum) {
      ayahAutoPlayRef.current = true;
      setActiveAyahNumber(targetAyahNum);
      return;
    }

    const audio = ayahAudioRef.current;
    if (!audio) return;
    try {
      setAyahLoading(true);
      audio.currentTime = 0;
      await audio.play();
      setAyahPlaying(true);
      setAyahLoading(false);
    } catch {
      explainPendingRef.current = false;
      setExplainPhase('idle');
      setAyahLoading(false);
      setAyahPlaying(false);
      setAudioError('تعذر تشغيل صوت الآية حالياً.');
    }
  };

  const handleExplainAyahWithVoice = () => explainSpecificAyahWithVoice(selectedTafsirAyah);

  const handleAyahAudioEnded = () => {
    setAyahPlaying(false);

    // Case 1: Combined "Sheikh Recites & Explains the Ayah" flow
    if (explainPendingRef.current) {
      explainPendingRef.current = false;
      const tafsirText = selectedAyahTafsir?.text;
      if (tafsirText) {
        const startedSpeech = speakArabicTafsir(
          `تفسير الآية ${toArabicIndicDigits(selectedTafsirAyah)} من سورة ${surahMeta.name}. ${tafsirText}`,
          () => setExplainPhase('speaking'),
          () => setExplainPhase('idle'),
          () => triggerTabariExplanation()
        );
        if (startedSpeech) {
          setExplainPhase('speaking');
          return;
        }
      }
      triggerTabariExplanation();
      return;
    }

    // Case 2: Ayah & Range Repetition mode
    if (ayahRepeatDone < ayahRepeatTarget) {
      setAyahRepeatDone((c) => c + 1);
      const audio = ayahAudioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio
          .play()
          .then(() => setAyahPlaying(true))
          .catch(() => setAyahPlaying(false));
      }
      return;
    }

    const safeStart = Math.max(1, Math.min(surahMeta.ayahCount, rangeStart));
    const safeEnd = Math.max(safeStart, Math.min(surahMeta.ayahCount, rangeEnd));

    if (activeAyahNumber < safeEnd) {
      setAyahRepeatDone(1);
      ayahAutoPlayRef.current = true;
      setActiveAyahNumber(activeAyahNumber + 1);
      return;
    }

    // Reached end of range
    const shouldLoopRange = rangeRepeatTarget === 0 || rangeRepeatDone < rangeRepeatTarget;
    if (shouldLoopRange) {
      setAyahRepeatDone(1);
      setRangeRepeatDone((r) => r + 1);
      if (safeStart === activeAyahNumber) {
        const audio = ayahAudioRef.current;
        if (audio) {
          audio.currentTime = 0;
          audio
            .play()
            .then(() => setAyahPlaying(true))
            .catch(() => setAyahPlaying(false));
        }
      } else {
        ayahAutoPlayRef.current = true;
        setActiveAyahNumber(safeStart);
      }
      return;
    }

    // Completed all repeats
    setAyahRepeatDone(1);
    setRangeRepeatDone(1);
  };

  const toggleTabariPlay = async () => {
    const audio = tabariAudioRef.current;
    if (!audio || !activeTabariTrack) return;
    setTabariError(null);

    if (tabariPlaying) {
      audio.pause();
      setTabariPlaying(false);
      if (explainPhase === 'mp3') setExplainPhase('idle');
      return;
    }

    try {
      stopAllOtherAudio('tabari');
      setTabariLoading(true);
      await audio.play();
      setTabariPlaying(true);
      setTabariLoading(false);
    } catch {
      setTabariLoading(false);
      setTabariPlaying(false);
      setTabariError('تعذر تشغيل التفسير الصوتي حالياً.');
    }
  };

  const formatAudioTime = (sec: number) => {
    if (!isFinite(sec) || sec <= 0) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const textSizeClass =
    fontScale === 'sm'
      ? 'text-xl sm:text-2xl leading-[2.3]'
      : fontScale === 'lg'
      ? 'text-3xl sm:text-[34px] leading-[2.4]'
      : 'text-2xl sm:text-[28px] leading-[2.35]';

  const quranFontClass = fontType === 'uthmani' ? 'font-uthmani' : 'font-quran-default';

  const currentEditionInfo =
    TAFSIR_EDITIONS.find((e) => e.id === tafsirEdition) ?? TAFSIR_EDITIONS[0];

  const selectedAyahTag = useMemo(
    () =>
      mushafTags.find(
        (t) => t.surahNumber === selectedSurah && t.ayahNumber === selectedTafsirAyah
      ) ?? null,
    [mushafTags, selectedSurah, selectedTafsirAyah]
  );

  const filteredMushafTags = useMemo(() => {
    if (tagColorFilter === 'all') return mushafTags;
    return mushafTags.filter((t) => t.colorId === tagColorFilter);
  }, [mushafTags, tagColorFilter]);

  const previewSampleText =
    ayahs[0]?.text ??
    'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ﴿٢﴾ الرَّحْمَٰنِ الرَّحِيمِ ﴿٣﴾';

  return (
    <div className="space-y-6">
      {/* Compact Header + Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
        <div>
          <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#123A2E] dark:text-[#FBF7EE]">
            القرآن الكريم
          </h1>
          <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#C5D8D0] mt-0.5">
            المصحف · العلامات · التفسير الصوتي · دعاء الختم والورد اليومي
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setQuranTab('mushaf');
              setFocusMode((v) => !v);
            }}
            aria-pressed={focusMode}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              focusMode
                ? 'bg-[#123A2E] border-[#D4AF5A]/50 text-[#FBF7EE] dark:bg-[#D4AF5A] dark:border-[#E7C97E] dark:text-[#08221B]'
                : 'border-[#D4AF5A]/35 dark:border-[#D4AF5A]/30 bg-[#FAF6EE] dark:bg-[#0B2D24] text-[#123A2E] dark:text-[#E7C97E] hover:bg-[#EFE7D5] dark:hover:bg-[#123A2E]'
            }`}
          >
            {focusMode ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{focusMode ? 'إنهاء القراءة الهادئة' : 'وضع القراءة الهادئة'}</span>
          </button>

          {bookmark && (
            <button
              type="button"
              onClick={() => handleJumpToTag(bookmark.surahNumber, bookmark.ayahNumber)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-[#D4AF5A]/45 dark:border-[#E7C97E]/40 bg-[#FAF6EE] dark:bg-[#0B2D24] text-xs font-semibold text-[#8C6416] dark:text-[#E7C97E] hover:bg-[#EFE7D5] dark:hover:bg-[#123A2E] transition-colors whitespace-nowrap shrink-0"
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                آخر موضع: {SURAHS_META.find((s) => s.number === bookmark.surahNumber)?.name} ({toArabicIndicDigits(bookmark.ayahNumber)})
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileSurahDrawerOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[#123A2E] border border-[#D4AF5A]/45 dark:bg-[#D4AF5A] text-[#FBF7EE] dark:text-[#08221B] text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <List className="w-4 h-4" aria-hidden="true" />
            <span>فهرس السور: {surahMeta.name}</span>
          </button>

          {onResetQuranSection && (
            <InlineResetButton
              label="إعادة ضبط المصحف"
              confirmLabel="تصفير العلامات والختمة والخط؟"
              onConfirmReset={onResetQuranSection}
            />
          )}
        </div>
      </div>

      {/* Top Segmented Workspace Tabs — Zero Scrolling Required */}
      {!focusMode && (
      <nav
        aria-label="أقسام المصحف والقرآن"
        className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 bg-[#FAF6EE]/90 dark:bg-[#0B2D24]/90 backdrop-blur-sm border border-[#D4AF5A]/35 dark:border-[#D4AF5A]/25 rounded-2xl"
      >
        {(
          [
            { id: 'mushaf', label: 'المصحف والتلاوة', icon: BookOpen },
            { id: 'taahad', label: 'تعاهد وحفظ', icon: Award },
            { id: 'tafsir', label: 'التفسير والصوت', icon: Mic },
            { id: 'wird_dua', label: 'الورد ودعاء الختم', icon: Sparkles },
            {
              id: 'tags',
              label: `العلامات (${toArabicIndicDigits(mushafTags.length)})`,
              icon: Tag,
            },
          ] as { id: QuranWorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = quranTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setQuranTab(tab.id)}
              className={`min-h-[42px] px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                tab.id === 'tags' ? 'col-span-2 sm:col-span-1' : ''
              } ${
                active
                  ? 'bg-[#123A2E] text-[#FBF7EE] border border-[#D4AF5A]/45 dark:bg-[#D4AF5A] dark:text-[#08221B]'
                  : 'text-[#495E55] dark:text-[#C5D8D0] hover:text-[#123A2E] dark:hover:text-[#FBF7EE] hover:bg-[#EFE7D5]/60 dark:hover:bg-[#123A2E]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
      )}

      {/* Tab 2: Taahad Quran (Memorization, Masking Trainer, Letter & Hasanat Counter, Spaced Repetition) */}
      {quranTab === 'taahad' && (
        <TaahadQuranPanel
          selectedSurah={selectedSurah}
          onSelectSurah={onSelectSurah}
          quranFontType={fontType === 'uthmani' ? 'uthmani' : 'default'}
        />
      )}

      {/* Tab 3: Daily Wird Reminder & Khatm Al-Quran Dua */}
      {quranTab === 'wird_dua' && (
        <KhatmDuaAndWirdPanel
          wirdSettings={wirdSettings}
          todayDateKey={todayDateKey}
          quranFontType={fontType}
          onUpdateWirdSettings={(patch) => onUpdateWirdSettings?.(patch)}
          onCompleteTodayWird={() => onCompleteTodayWird?.()}
          onPreviewWirdReminder={() => onPreviewWirdReminder?.()}
          onOpenMushafForWird={() => setQuranTab('mushaf')}
        />
      )}

      {/* Tab 4: Saved Mushaf Tags Picker (العلامات 🏷) */}
      {quranTab === 'tags' && (
        <section className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
            <div>
              <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                علامات المصحف المحفوظة 🏷
              </h2>
              <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                اختر أي علامة للانتقال المباشر إلى الآية في المصحف الشريف
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTagColorFilter('all')}
                className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-medium whitespace-nowrap ${
                  tagColorFilter === 'all'
                    ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                    : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#1A332A] text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                الكل ({toArabicIndicDigits(mushafTags.length)})
              </button>
              {MUSHAF_TAG_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setTagColorFilter(st.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                    tagColorFilter === st.id
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                      : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#1A332A] text-[#495E55] dark:text-[#93ACA1]'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${st.dotClass}`} aria-hidden="true" />
                  <span>{st.nameAr}</span>
                </button>
              ))}
            </div>
          </div>

          {filteredMushafTags.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-[#495E55] dark:text-[#93ACA1]">
                لا توجد علامات محفوظة في هذا التصنيف بعد. اضغط على أي آية في المصحف ثم اختر «تحديد علامة 🏷».
              </p>
              <button
                type="button"
                onClick={() => setQuranTab('mushaf')}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-semibold"
              >
                الانتقال إلى المصحف لتحديد علامة
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredMushafTags.map((tag) => {
                const style =
                  MUSHAF_TAG_STYLES.find((s) => s.id === tag.colorId) ?? MUSHAF_TAG_STYLES[0];
                const tagSurah = SURAHS_META.find((s) => s.number === tag.surahNumber);
                return (
                  <div
                    key={tag.id}
                    className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold ${style.badgeClass}`}
                        >
                          <span>🏷</span>
                          <span>{tag.label}</span>
                        </span>
                        <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                          {style.nameAr}
                        </span>
                      </div>
                      <p className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                        سورة {tagSurah?.name ?? ''} · الآية {toArabicIndicDigits(tag.ayahNumber)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleJumpToTag(tag.surahNumber, tag.ayahNumber)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-semibold whitespace-nowrap"
                      >
                        فتح الآية
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveMushafTag(tag.id)}
                        aria-label="حذف العلامة"
                        className="min-h-[38px] min-w-[38px] rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] flex items-center justify-center text-[#495E55] hover:text-red-700 dark:text-[#93ACA1] dark:hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {(quranTab === 'mushaf' || quranTab === 'tafsir') && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Surah Index Sidebar (hidden in Serenity Focus mode and on mobile) */}
        <aside className={`${focusMode ? 'hidden' : 'hidden lg:block lg:col-span-4'} bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl overflow-hidden`}>
          <div className="p-4 border-b border-[#D8E3DC] dark:border-[#1A332A] space-y-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#62776E] dark:text-[#758E83] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم السورة أو رقمها..."
                aria-label="ابحث عن سورة"
                className="w-full min-h-[42px] pr-10 pl-3 py-2 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1] placeholder:text-[#62776E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5D47]"
              />
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] rounded-lg">
              {(['all', 'مكية', 'مدنية'] as RevelationFilter[]).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setRevFilter(filter)}
                  className={`min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    revFilter === filter
                      ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm'
                      : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                  }`}
                >
                  {filter === 'all' ? 'الكل (١١٤)' : filter}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[640px] overflow-y-auto divide-y divide-[#D8E3DC] dark:divide-[#1A332A]">
            {filteredSurahs.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#495E55] dark:text-[#93ACA1]">
                لا توجد سورة مطابقة لبحثك.
              </p>
            ) : (
              filteredSurahs.map((s) => {
                const isSelected = s.number === selectedSurah;
                const surahSupported = isSurahAvailableForReciter(s.number, selectedReciter);
                const surahHasTags = mushafTags.some((t) => t.surahNumber === s.number);
                return (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => onSelectSurah(s.number)}
                    className={`w-full px-4 py-3 min-h-[54px] flex items-center justify-between gap-3 text-right transition-colors ${
                      isSelected
                        ? 'bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693]'
                        : 'hover:bg-[#F2F6F4] dark:hover:bg-[#132B23] text-[#0E1D17] dark:text-[#EDF5F1]'
                    } ${!surahSupported ? 'opacity-55' : ''}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-lg border border-[#D8E3DC] dark:border-[#254439] flex items-center justify-center text-xs font-medium tabular-nums shrink-0">
                        {toArabicIndicDigits(s.number)}
                      </span>
                      <span className="font-amiri text-lg font-bold truncate">
                        سورة {s.name} {surahHasTags ? '🏷' : ''}
                      </span>
                    </div>
                    <span className="text-xs text-[#495E55] dark:text-[#93ACA1] whitespace-nowrap shrink-0 tabular-nums">
                      {s.revelationType} · {toArabicIndicDigits(s.ayahCount)} آية
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Mushaf Reading Canvas + Tafsir Column */}
        <div className={focusMode ? 'lg:col-span-12 max-w-4xl mx-auto w-full space-y-6' : 'lg:col-span-8 space-y-6'}>
          <section className={`${quranTab === 'mushaf' ? 'block' : 'hidden'} bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl overflow-hidden`}>
            {/* Surah Header + Font Type & Preview Controls */}
            <div className="p-4 sm:p-6 border-b border-[#D8E3DC] dark:border-[#1A332A] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-amiri text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    سورة {surahMeta.name}
                  </h2>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                    السورة رقم {toArabicIndicDigits(surahMeta.number)} · {surahMeta.revelationType} ·{' '}
                    {toArabicIndicDigits(surahMeta.ayahCount)} آية
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Quick Font Switcher + Preview Trigger */}
                  <button
                    type="button"
                    onClick={() => setShowFontPreviewPanel((v) => !v)}
                    aria-expanded={showFontPreviewPanel}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      showFontPreviewPanel
                        ? 'border-[#0B5D47] bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693] dark:bg-[#2AD693]/15 dark:text-[#2AD693]'
                        : 'border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-[#0E1D17] dark:text-[#EDF5F1]'
                    }`}
                  >
                    <Type className="w-3.5 h-3.5 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
                    <span>الخط: {fontType === 'uthmani' ? 'العثماني' : 'الافتراضي'} · معاينة</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${showFontPreviewPanel ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </button>

                  {/* Font Scale Segmented Control */}
                  <div className="flex items-center gap-1 p-1 bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] rounded-lg">
                    {(['sm', 'md', 'lg'] as FontScale[]).map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => setFontScale(scale)}
                        className={`min-h-[34px] px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          fontScale === scale
                            ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm'
                            : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                        }`}
                      >
                        {scale === 'sm' ? 'صغير' : scale === 'md' ? 'متوسط' : 'كبير'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Font Type Chooser + Live Ayah Preview Box */}
              {showFontPreviewPanel && (
                <div className="p-4 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#B78428]/35 dark:border-[#E3BF73]/35 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                      اختيار خط المصحف مع المعاينة المباشرة
                    </span>
                    <div className="grid grid-cols-2 gap-1 p-1 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-lg">
                      <button
                        type="button"
                        onClick={() => handleChangeFontType('uthmani')}
                        className={`min-h-[36px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                          fontType === 'uthmani'
                            ? 'bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D]'
                            : 'text-[#495E55] dark:text-[#93ACA1]'
                        }`}
                      >
                        الخط العثماني
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChangeFontType('default')}
                        className={`min-h-[36px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                          fontType === 'default'
                            ? 'bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D]'
                            : 'text-[#495E55] dark:text-[#93ACA1]'
                        }`}
                      >
                        الخط الافتراضي
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-lg bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#B78428] dark:text-[#E3BF73] font-semibold">
                      <span>معاينة الخط المختار</span>
                      <span>{fontType === 'uthmani' ? 'الخط العثماني للمصحف' : 'الخط الافتراضي الواضح'}</span>
                    </div>
                    <p className={`${quranFontClass} ${textSizeClass} text-right text-[#0E1D17] dark:text-[#EDF5F1]`}>
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿١﴾ {previewSampleText}
                    </p>
                  </div>
                </div>
              )}

              {/* Compact Audio Recitation Bar + Expandable Repeat & Offline Details */}
              <div className={`${focusMode ? 'hidden' : ''} p-3.5 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] space-y-3`}>
                {/* Playback Mode Switcher + Toggle Advanced */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex-1 min-w-[230px] grid grid-cols-2 gap-1 p-1 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        if (ayahPlaying) handleStopAyahPlayback();
                        setPlaybackMode('surah');
                      }}
                      className={`min-h-[36px] px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        playbackMode === 'surah'
                          ? 'bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D]'
                          : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                      }`}
                    >
                      السورة كاملة
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isPlaying && audioRef.current) {
                          audioRef.current.pause();
                          setIsPlaying(false);
                        }
                        setPlaybackMode('ayah');
                      }}
                      className={`min-h-[36px] px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        playbackMode === 'ayah'
                          ? 'bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D]'
                          : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                      }`}
                    >
                      آية بآية (تكرار)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAudioDetails((v) => !v)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showAudioDetails ? 'إخفاء القراء والتكرار' : 'القراء والتكرار والحفظ'}</span>
                  </button>
                </div>

                {playbackMode === 'surah' ? (
                  <>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={togglePlayAudio}
                        disabled={audioLoading || !isCurrentSurahAvailable}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0B5D47] hover:bg-[#084736] disabled:opacity-50 disabled:cursor-not-allowed dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="w-4 h-4" aria-hidden="true" />
                            <span>إيقاف مؤقت</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4" aria-hidden="true" />
                            <span>
                              {!isCurrentSurahAvailable
                                ? 'غير متوفرة'
                                : audioLoading
                                ? 'جاري التحميل...'
                                : 'استماع للسورة'}
                            </span>
                          </>
                        )}
                      </button>

                      <div className="flex-1 min-w-[160px] flex items-center gap-3">
                        <Volume2 className="w-4 h-4 text-[#495E55] dark:text-[#93ACA1] shrink-0" aria-hidden="true" />
                        <input
                          type="range"
                          min={0}
                          max={audioDuration || 100}
                          value={audioProgress}
                          disabled={!isCurrentSurahAvailable}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (audioRef.current) {
                              audioRef.current.currentTime = val;
                            }
                            setAudioProgress(val);
                          }}
                          aria-label="شريط تقدم التلاوة"
                          className="w-full accent-[#0B5D47] dark:accent-[#2AD693] cursor-pointer disabled:opacity-40"
                        />
                        <span dir="ltr" className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums shrink-0">
                          {formatAudioTime(audioProgress)} / {formatAudioTime(audioDuration)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setReciterModalOpen(true)}
                        className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] hover:border-[#0B5D47] dark:hover:border-[#2AD693] text-right inline-flex items-center gap-2.5 transition-colors shrink-0 max-w-full"
                      >
                        <Headphones className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] truncate max-w-[180px] sm:max-w-[230px]">
                            {selectedReciter.nameAr}
                          </div>
                          <div className="text-[11px] text-[#495E55] dark:text-[#93ACA1] truncate max-w-[180px] sm:max-w-[230px]">
                            {selectedReciter.styleAr}
                          </div>
                        </div>
                        <ChevronDown className="w-4 h-4 text-[#62776E] dark:text-[#93ACA1] shrink-0" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleOfflineSurahAudio}
                        disabled={!isCurrentSurahAvailable || downloadingSingle}
                        title={isCurrentAudioCached ? 'إزالة التلاوة المحفوظة من الجهاز' : 'حفظ السورة للاستماع بدون نت'}
                        className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                          isCurrentAudioCached
                            ? 'border-[#0B5D47]/40 bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693]/40 dark:bg-[#2AD693]/10 dark:text-[#2AD693]'
                            : 'border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                        }`}
                      >
                        {isCurrentAudioCached ? (
                          <>
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>محفوظة بدون نت</span>
                            <Trash2 className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{downloadingSingle ? 'جاري الحفظ...' : 'حفظ بدون نت'}</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Surah Repeat Counter Controls (inside expandable details) */}
                    {showAudioDetails && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                          <Repeat className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                          <span>تكرار السورة:</span>
                        </span>
                        {[
                          { val: 1, label: '١' },
                          { val: 2, label: '٢' },
                          { val: 3, label: '٣' },
                          { val: 5, label: '٥' },
                          { val: 10, label: '١٠' },
                          { val: 0, label: '∞ مستمر' },
                        ].map((opt) => (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => {
                              setSurahRepeatTarget(opt.val);
                              setSurahRepeatDone(1);
                            }}
                            className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium tabular-nums transition-colors whitespace-nowrap ${
                              surahRepeatTarget === opt.val
                                ? 'bg-[#0B5D47] dark:bg-[#1EC987] border-[#0B5D47] dark:border-[#1EC987] text-white dark:text-[#06110D]'
                                : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                        <label className="inline-flex items-center gap-1.5 text-xs text-[#495E55] dark:text-[#93ACA1]">
                          <span>مخصص:</span>
                          <input
                            type="number"
                            min={1}
                            max={99}
                            value={surahRepeatTarget === 0 ? '' : surahRepeatTarget}
                            placeholder="∞"
                            onChange={(e) => {
                              const n = Math.max(1, Math.min(99, Number(e.target.value) || 1));
                              setSurahRepeatTarget(n);
                              setSurahRepeatDone(1);
                            }}
                            aria-label="عدد تكرارات السورة"
                            className="w-14 min-h-[34px] px-2 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-center text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums"
                          />
                        </label>
                      </div>

                      {(surahRepeatTarget === 0 || surahRepeatTarget > 1) && (
                        <span className="text-xs font-medium text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                          {surahRepeatTarget === 0
                            ? `التكرار ${toArabicIndicDigits(surahRepeatDone)} · مستمر ∞`
                            : `التكرار ${toArabicIndicDigits(surahRepeatDone)} من ${toArabicIndicDigits(surahRepeatTarget)}`}
                        </span>
                      )}
                    </div>
                    )}
                  </>
                ) : (
                  /* Ayah-by-Ayah Memorization & Repeat Mode */
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => (ayahPlaying ? handleStopAyahPlayback() : handleStartAyahPlayback())}
                        disabled={ayahLoading}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-[#0B5D47] hover:bg-[#084736] disabled:opacity-50 dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                      >
                        {ayahPlaying ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                            <span>إيقاف التكرار</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4" aria-hidden="true" />
                            <span>{ayahLoading ? 'جاري التحميل...' : 'تشغيل التكرار'}</span>
                          </>
                        )}
                      </button>

                      <div className="flex-1 min-w-[200px]">
                        <select
                          value={ayahReciter.id}
                          onChange={(e) => {
                            const found = AYAH_RECITERS.find((r) => r.id === e.target.value);
                            if (found) setAyahReciter(found);
                          }}
                          aria-label="قارئ الآيات"
                          className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1]"
                        >
                          {AYAH_RECITERS.map((r) => (
                            <option key={r.id} value={r.id}>
                              الشيخ {r.nameAr} ({r.styleAr})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="text-xs font-medium text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                        الآية {toArabicIndicDigits(activeAyahNumber)} · تكرار{' '}
                        {toArabicIndicDigits(ayahRepeatDone)}/{toArabicIndicDigits(ayahRepeatTarget)}
                        {rangeRepeatTarget === 0
                          ? ` · المقطع ∞`
                          : rangeRepeatTarget > 1
                          ? ` · المقطع ${toArabicIndicDigits(rangeRepeatDone)}/${toArabicIndicDigits(rangeRepeatTarget)}`
                          : ''}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A]">
                      <label className="space-y-1 block">
                        <span className="text-[11px] font-medium text-[#495E55] dark:text-[#93ACA1]">
                          من آية
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={surahMeta.ayahCount}
                          value={rangeStart}
                          onChange={(e) => {
                            const v = Math.max(1, Math.min(surahMeta.ayahCount, Number(e.target.value) || 1));
                            setRangeStart(v);
                            if (v > rangeEnd) setRangeEnd(v);
                            setActiveAyahNumber(v);
                          }}
                          className="w-full min-h-[40px] px-3 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums"
                        />
                      </label>

                      <label className="space-y-1 block">
                        <span className="text-[11px] font-medium text-[#495E55] dark:text-[#93ACA1]">
                          إلى آية
                        </span>
                        <input
                          type="number"
                          min={rangeStart}
                          max={surahMeta.ayahCount}
                          value={rangeEnd}
                          onChange={(e) => {
                            const v = Math.max(
                              rangeStart,
                              Math.min(surahMeta.ayahCount, Number(e.target.value) || surahMeta.ayahCount)
                            );
                            setRangeEnd(v);
                          }}
                          className="w-full min-h-[40px] px-3 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums"
                        />
                      </label>

                      <label className="space-y-1 block">
                        <span className="text-[11px] font-medium text-[#495E55] dark:text-[#93ACA1]">
                          تكرار كل آية
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={ayahRepeatTarget}
                          onChange={(e) => {
                            const v = Math.max(1, Math.min(99, Number(e.target.value) || 1));
                            setAyahRepeatTarget(v);
                            setAyahRepeatDone(1);
                          }}
                          className="w-full min-h-[40px] px-3 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums"
                        />
                      </label>

                      <label className="space-y-1 block">
                        <span className="text-[11px] font-medium text-[#495E55] dark:text-[#93ACA1]">
                          تكرار المقطع (٠ = ∞)
                        </span>
                        <input
                          type="number"
                          min={0}
                          max={99}
                          value={rangeRepeatTarget}
                          onChange={(e) => {
                            const v = Math.max(0, Math.min(99, Number(e.target.value) || 0));
                            setRangeRepeatTarget(v);
                            setRangeRepeatDone(1);
                          }}
                          className="w-full min-h-[40px] px-3 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-[#495E55] dark:text-[#93ACA1]">ضبط سريع لتكرار الآية:</span>
                      {[1, 3, 5, 7, 10].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            setAyahRepeatTarget(n);
                            setAyahRepeatDone(1);
                          }}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                            ayahRepeatTarget === n
                              ? 'bg-[#0B5D47] dark:bg-[#1EC987] border-[#0B5D47] dark:border-[#1EC987] text-white dark:text-[#06110D]'
                              : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                          }`}
                        >
                          {toArabicIndicDigits(n)}×
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Hidden Audio Elements for Full Surah & Per-Ayah Recitation */}
                <audio
                  ref={audioRef}
                  src={currentAudioUrl}
                  preload="none"
                  onTimeUpdate={() => {
                    if (audioRef.current) {
                      setAudioProgress(audioRef.current.currentTime);
                    }
                  }}
                  onLoadedMetadata={() => {
                    if (audioRef.current) {
                      setAudioDuration(audioRef.current.duration);
                    }
                  }}
                  onEnded={() => {
                    refreshCachedAudioList();
                    const shouldRepeat =
                      surahRepeatTarget === 0 || surahRepeatDone < surahRepeatTarget;
                    if (shouldRepeat && audioRef.current) {
                      setSurahRepeatDone((c) => c + 1);
                      audioRef.current.currentTime = 0;
                      audioRef.current
                        .play()
                        .then(() => setIsPlaying(true))
                        .catch(() => setIsPlaying(false));
                    } else {
                      setIsPlaying(false);
                      setSurahRepeatDone(1);
                    }
                  }}
                  onError={() => {
                    setIsPlaying(false);
                    setAudioLoading(false);
                    if (typeof navigator !== 'undefined' && !navigator.onLine && !isCurrentAudioCached) {
                      setAudioError(
                        'تلاوة هذه السورة غير محفوظة بعد على جهازك. قراءة الآيات تعمل بدون نت، ويمكنك حفظ التلاوة الصوتية عند عودة الاتصال.'
                      );
                    } else {
                      setAudioError('تعذر تحميل ملف الصوت لهذا القارئ حالياً.');
                    }
                  }}
                />

                <audio
                  ref={ayahAudioRef}
                  src={currentAyahAudioUrl}
                  preload="none"
                  onEnded={handleAyahAudioEnded}
                  onError={() => {
                    setAyahPlaying(false);
                    setAyahLoading(false);
                    explainPendingRef.current = false;
                    setExplainPhase('idle');
                    setAudioError('تعذر تحميل صوت هذه الآية. تأكد من الاتصال بالإنترنت.');
                  }}
                />

                {showAudioDetails && (
                  <>
                    {/* Quick Switch Strip: Maher Al-Muaiqly & Rare Masters */}
                    <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A]">
                      {quickReciters.map((reciter) => {
                        const active = reciter.id === selectedReciter.id;
                        const shortLabel =
                          reciter.id === 'maher-muaiqly-r3'
                            ? 'ماهر المعيقلي (مجود)'
                            : reciter.id === 'minshawi-1967-r4'
                            ? 'المنشاوي (تسجيل ١٩٦٧)'
                            : reciter.id === 'abdulbasit-mujawad-r1'
                            ? 'عبدالباسط (مجود)'
                            : reciter.id === 'mustafa-ismail-mujawad-r2'
                            ? 'مصطفى إسماعيل (مجود)'
                            : reciter.nameAr;

                        return (
                          <button
                            key={reciter.id}
                            type="button"
                            onClick={() => handleSelectReciter(reciter)}
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                              active
                                ? 'bg-[#0B5D47] dark:bg-[#1EC987] border-[#0B5D47] dark:border-[#1EC987] text-white dark:text-[#06110D]'
                                : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1] hover:border-[#0B5D47]/60'
                            }`}
                          >
                            {shortLabel}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setReciterModalOpen(true)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-dashed border-[#B78428] dark:border-[#E3BF73] bg-white dark:bg-[#0D1E18] text-xs font-medium text-[#B78428] dark:text-[#E3BF73] hover:bg-[#B78428]/10 whitespace-nowrap shrink-0 transition-colors"
                      >
                        كل القراء والنوادر ({toArabicIndicDigits(recitersCatalog.length)})
                      </button>
                    </div>

                    {/* Offline Readiness & Juz Amma Audio Downloader */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A] text-xs">
                      <span className="text-[#495E55] dark:text-[#93ACA1]">
                        المصحف مكتوباً (١١٤ سورة) يعمل بدون نت · التلاوات المحفوظة:{' '}
                        <strong className="text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                          {toArabicIndicDigits(cachedAudioSet.size)}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleDownloadJuzAmmaOffline}
                        className="min-h-[36px] px-3 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] hover:bg-[#0B5D47]/10 font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {batchProgress
                            ? `إيقاف الحفظ (${toArabicIndicDigits(batchProgress.done)} / ${toArabicIndicDigits(batchProgress.total)})`
                            : `حفظ جزء عمّ لـ ${selectedReciter.nameAr} بدون نت`}
                        </span>
                      </button>
                    </div>
                  </>
                )}
              </div>

              {playbackMode === 'surah' && !isCurrentSurahAvailable && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[#B78428]/40 bg-[#B78428]/10 dark:bg-[#E3BF73]/10 text-xs text-[#495E55] dark:text-[#E5DFD2]">
                  <span>
                    سورة {surahMeta.name} غير مدرجة ضمن التسجيلات النادرة المتوفرة حالياً للشيخ{' '}
                    <strong className="text-[#0E1D17] dark:text-[#EDF5F1]">{selectedReciter.nameAr}</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      pendingAutoPlayRef.current = true;
                      onSelectSurah(firstAvailableSurah);
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] font-medium whitespace-nowrap shrink-0"
                  >
                    تشغيل سورة {firstAvailableSurahMeta.name}
                  </button>
                </div>
              )}

              {audioError && <p className="text-xs text-red-700 dark:text-red-400">{audioError}</p>}
            </div>

            {/* Ayahs Body */}
            <div className="p-6 sm:p-8 lg:p-10">
              {loading ? (
                <div className="py-16 text-center space-y-3">
                  <p className="text-sm text-[#495E55] dark:text-[#93ACA1]">
                    جاري تحميل آيات سورة {surahMeta.name}...
                  </p>
                </div>
              ) : error ? (
                <div className="py-16 text-center space-y-4">
                  <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
                  <button
                    type="button"
                    onClick={() => setReloadKey((k) => k + 1)}
                    className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-[#0B5D47] text-white text-sm font-medium"
                  >
                    <RotateCw className="w-4 h-4" aria-hidden="true" />
                    <span>إعادة المحاولة</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Interactive Action Bar + Mushaf Tagging for Currently Selected Ayah */}
                  <div className="p-3 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <span className="text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                        الآية المختارة:{' '}
                        <strong className="text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                          ﴿{toArabicIndicDigits(selectedTafsirAyah)}﴾
                        </strong>
                        {selectedAyahTag && (
                          <span className="mr-2 text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73]">
                            🏷 {selectedAyahTag.label}
                          </span>
                        )}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartAyahPlayback(selectedTafsirAyah)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] hover:border-[#0B5D47] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Repeat className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                          <span>تكرار الآية</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleExplainAyahWithVoice}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {explainPhase === 'idle'
                              ? 'الشيخ يقرأ ويفسر'
                              : 'إيقاف القراءة والتفسير'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setQuranTab('tafsir')}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-medium text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>تفسير الآية</span>
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            const ayahObj = ayahs.find((a) => a.numberInSurah === selectedTafsirAyah);
                            if (!ayahObj) return;
                            const shareText = `﴿${ayahObj.text}﴾\n[سورة ${surahMeta.name}: ${toArabicIndicDigits(selectedTafsirAyah)}]`;
                            try {
                              await navigator.clipboard.writeText(shareText);
                              setCopiedAyah(true);
                              setTimeout(() => setCopiedAyah(false), 1800);
                            } catch {
                              // ignore clipboard error
                            }
                          }}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] hover:border-[#0B5D47] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          {copiedAyah ? (
                            <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-[#495E55] dark:text-[#93ACA1]" aria-hidden="true" />
                          )}
                          <span>{copiedAyah ? 'تم النسخ' : 'نسخ الآية'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const ayahObj = ayahs.find((a) => a.numberInSurah === selectedTafsirAyah);
                            if (!ayahObj) return;
                            setShareCardPayload({
                              kindLabel: 'آية كريمة',
                              title: `سورة ${surahMeta.name}`,
                              bodyText: `﴿ ${ayahObj.text} ﴾`,
                              reference: `سورة ${surahMeta.name} · الآية ${toArabicIndicDigits(selectedTafsirAyah)}`,
                            });
                          }}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] hover:border-[#B78428] text-xs font-medium text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>بطاقة</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (selectedAyahTag) {
                              setDraftTagColor(selectedAyahTag.colorId);
                              setDraftTagLabel(selectedAyahTag.label);
                            }
                            setTagEditorOpen((v) => !v);
                          }}
                          className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                            tagEditorOpen || selectedAyahTag
                              ? 'border-[#B78428] bg-[#B78428]/12 text-[#B78428] dark:border-[#E3BF73] dark:bg-[#E3BF73]/15 dark:text-[#E3BF73]'
                              : 'border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[#B78428] dark:text-[#E3BF73]'
                          }`}
                        >
                          <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{selectedAyahTag ? 'تعديل العلامة 🏷' : 'تحديد علامة 🏷'}</span>
                        </button>
                      </div>
                    </div>

                    {tagEditorOpen && (
                      <div className="pt-3 border-t border-[#D8E3DC] dark:border-[#1A332A] space-y-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {MUSHAF_TAG_STYLES.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setDraftTagColor(st.id)}
                              className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
                                draftTagColor === st.id
                                  ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                                  : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                              }`}
                            >
                              <span className={`w-2 h-2 rounded-full ${st.dotClass}`} aria-hidden="true" />
                              <span>{st.nameAr}</span>
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={draftTagLabel}
                            onChange={(e) => setDraftTagLabel(e.target.value)}
                            placeholder="اسم العلامة (اختياري، مثل: ورد الفجر)"
                            className="flex-1 min-w-[180px] min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveMushafTag(
                                selectedSurah,
                                selectedTafsirAyah,
                                draftTagColor,
                                draftTagLabel
                              )
                            }
                            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#B78428] hover:bg-[#826630] dark:bg-[#E3BF73] dark:text-[#06110D] text-white text-xs font-semibold whitespace-nowrap"
                          >
                            حفظ العلامة 🏷
                          </button>
                          {selectedAyahTag && (
                            <button
                              type="button"
                              onClick={() => {
                                handleRemoveMushafTag(selectedAyahTag.id);
                                setTagEditorOpen(false);
                              }}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-medium text-red-700 dark:text-red-400 whitespace-nowrap"
                            >
                              إزالة
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {selectedSurah !== 1 && selectedSurah !== 9 && (
                    <p
                      className={`${quranFontClass} text-2xl sm:text-3xl text-center text-[#0B5D47] dark:text-[#2AD693] pb-4 border-b border-[#D8E3DC] dark:border-[#1A332A]`}
                    >
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                  )}

                  <div className={`${quranFontClass} text-right text-[#0E1D17] dark:text-[#EDF5F1] ${textSizeClass}`}>
                    {ayahs.map((ayah) => {
                      const isBookmarked =
                        bookmark?.surahNumber === selectedSurah &&
                        bookmark?.ayahNumber === ayah.numberInSurah;
                      const ayahTag = mushafTags.find(
                        (t) => t.surahNumber === selectedSurah && t.ayahNumber === ayah.numberInSurah
                      );
                      const ayahTagStyle = ayahTag
                        ? MUSHAF_TAG_STYLES.find((s) => s.id === ayahTag.colorId)
                        : null;
                      const isActiveReciting =
                        (ayahPlaying || explainPhase === 'reciting' || playbackMode === 'ayah') &&
                        activeAyahNumber === ayah.numberInSurah;
                      const isSelectedForTafsir = selectedTafsirAyah === ayah.numberInSurah;

                      return (
                        <span
                          key={ayah.numberInSurah}
                          ref={(el) => {
                            ayahSpanRefs.current[ayah.numberInSurah] = el;
                          }}
                          onClick={() => {
                            setSelectedTafsirAyah(ayah.numberInSurah);
                            if (!ayahPlaying && explainPhase === 'idle') {
                              setActiveAyahNumber(ayah.numberInSurah);
                            }
                          }}
                          title={ayahTag ? `🏷 ${ayahTag.label}` : 'اضغط لاختيار الآية أو تحديد علامة 🏷'}
                          className={`cursor-pointer rounded px-1 transition-colors hover:bg-[#0B5D47]/10 dark:hover:bg-[#2AD693]/10 ${
                            isActiveReciting
                              ? 'bg-[#0B5D47]/15 dark:bg-[#2AD693]/18 ring-1 ring-[#0B5D47]/40 dark:ring-[#2AD693]/40'
                              : ayahTagStyle
                              ? ayahTagStyle.ayahHighlightClass
                              : isSelectedForTafsir
                              ? 'bg-[#B78428]/15 dark:bg-[#E3BF73]/18'
                              : isBookmarked
                              ? 'bg-[#B78428]/10 dark:bg-[#E3BF73]/12'
                              : ''
                          }`}
                        >
                          {ayah.text}{' '}
                          <span className="text-[#B78428] dark:text-[#E3BF73] font-normal mx-1 select-none tabular-nums">
                            ﴿{toArabicIndicDigits(ayah.numberInSurah)}﴾
                            {(ayahTag || isBookmarked) && (
                              <span
                                className="inline-block mr-0.5 text-sm align-middle"
                                aria-label="آية معلمة"
                              >
                                🏷
                              </span>
                            )}
                          </span>{' '}
                        </span>
                      );
                    })}
                  </div>

                  <p className="text-xs text-[#62776E] dark:text-[#758E83] pt-4 border-t border-[#D8E3DC] dark:border-[#1A332A]">
                    اضغط على أي آية لتحديد علامة 🏷 أو عرض تفسيرها أو الاستماع للشيخ يقرأ ويفسر.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Full Quran Tafsir (All 114 Surahs) & Sheikh Recite-and-Explain Audio Panel (Tab 2) */}
          <section
            ref={tafsirSectionRef}
            className={`${quranTab === 'tafsir' ? 'block' : 'hidden'} bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-5 sm:p-6 space-y-5`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 flex items-center justify-center text-[#0B5D47] dark:text-[#2AD693] shrink-0">
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    تفسير القرآن الكريم كاملاً (١١٤ سورة) والبيان الصوتي
                  </h3>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                    تفسير سورة {surahMeta.name} ({toArabicIndicDigits(surahMeta.ayahCount)} آية) ·{' '}
                    {currentEditionInfo.nameAr}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedSurah}
                  onChange={(e) => {
                    onSelectSurah(Number(e.target.value));
                    setTafsirSearchQuery('');
                  }}
                  aria-label="اختر السورة للتفسير من القرآن الكريم كله"
                  className="min-h-[42px] px-3 py-2 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693]"
                >
                  {SURAHS_META.map((s) => (
                    <option key={s.number} value={s.number}>
                      {toArabicIndicDigits(s.number)}. سورة {s.name} ({toArabicIndicDigits(s.ayahCount)} آية)
                    </option>
                  ))}
                </select>

                <select
                  value={tafsirEdition}
                  onChange={(e) => {
                    const next = e.target.value as TafsirEditionId;
                    setTafsirEdition(next);
                    try {
                      localStorage.setItem(TAFSIR_EDITION_STORAGE_KEY, next);
                    } catch {
                      // ignore
                    }
                  }}
                  aria-label="اختر كتاب التفسير"
                  className="min-h-[42px] px-3 py-2 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  {TAFSIR_EDITIONS.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.nameAr}
                    </option>
                  ))}
                </select>

                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={selectedTafsirAyah <= 1}
                    onClick={() => setSelectedTafsirAyah((n) => Math.max(1, n - 1))}
                    aria-label="الآية السابقة"
                    className="w-10 h-[42px] rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] disabled:opacity-40 flex items-center justify-center text-[#0E1D17] dark:text-[#EDF5F1]"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <select
                    value={selectedTafsirAyah}
                    onChange={(e) => setSelectedTafsirAyah(Number(e.target.value))}
                    aria-label="اختر رقم الآية للتفسير"
                    className="min-h-[42px] px-2.5 py-2 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums"
                  >
                    {Array.from({ length: surahMeta.ayahCount }, (_, idx) => idx + 1).map((num) => (
                      <option key={num} value={num}>
                        آية {toArabicIndicDigits(num)}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={selectedTafsirAyah >= surahMeta.ayahCount}
                    onClick={() =>
                      setSelectedTafsirAyah((n) => Math.min(surahMeta.ayahCount, n + 1))
                    }
                    aria-label="الآية التالية"
                    className="w-10 h-[42px] rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] disabled:opacity-40 flex items-center justify-center text-[#0E1D17] dark:text-[#EDF5F1]"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* View Mode Toggle: Focused Ayah vs Full Surah Tafsir */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] rounded-xl">
              <button
                type="button"
                onClick={() => setTafsirViewMode('single')}
                className={`min-h-[40px] px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  tafsirViewMode === 'single'
                    ? 'bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D]'
                    : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                }`}
              >
                الآية المختارة والبيان الصوتي
              </button>
              <button
                type="button"
                onClick={() => setTafsirViewMode('surah')}
                className={`min-h-[40px] px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  tafsirViewMode === 'surah'
                    ? 'bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D]'
                    : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                }`}
              >
                تفسير سورة {surahMeta.name} كاملة ({toArabicIndicDigits(surahMeta.ayahCount)} آية)
              </button>
            </div>

            {tafsirViewMode === 'single' ? (
              <>
                {/* Ayah Text + Recite-and-Explain Trigger */}
                {selectedAyahObj && (
                  <div className="p-4 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] space-y-3">
                    <p className="font-amiri text-2xl leading-[2.2] text-[#0E1D17] dark:text-[#EDF5F1]">
                      {selectedAyahObj.text}{' '}
                      <span className="text-[#B78428] dark:text-[#E3BF73] tabular-nums">
                        ﴿{toArabicIndicDigits(selectedAyahObj.numberInSurah)}﴾
                      </span>
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A]">
                      <button
                        type="button"
                        onClick={handleExplainAyahWithVoice}
                        className={`min-h-[44px] px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                          explainPhase !== 'idle'
                            ? 'bg-red-700 hover:bg-red-800 text-white'
                            : 'bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D]'
                        }`}
                      >
                        {explainPhase !== 'idle' ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                            <span>
                              {explainPhase === 'reciting'
                                ? 'الشيخ يقرأ الآية الآن... (اضغط للإيقاف)'
                                : explainPhase === 'speaking'
                                ? 'تفسير الآية بالصوت... (اضغط للإيقاف)'
                                : 'تفسير الشيخ بالصوت... (اضغط للإيقاف)'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-4 h-4" aria-hidden="true" />
                            <span>صوت شيخ يقرأ الآية ثم يفسرها</span>
                          </>
                        )}
                      </button>

                      <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                        تلاوة الشيخ {ayahReciter.nameAr} · يتلو الآية ثم يُسمعك التفسير
                      </span>
                    </div>
                  </div>
                )}

                {/* Written Tafsir Body */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#495E55] dark:text-[#93ACA1]">
                    <span className="font-semibold text-[#0B5D47] dark:text-[#2AD693]">
                      {currentEditionInfo.nameAr}
                    </span>
                    <span>{currentEditionInfo.authorAr}</span>
                  </div>

                  {tafsirLoading ? (
                    <p className="py-6 text-center text-sm text-[#495E55] dark:text-[#93ACA1]">
                      جاري تحميل تفسير سورة {surahMeta.name}...
                    </p>
                  ) : tafsirError ? (
                    <p className="py-4 text-xs text-red-700 dark:text-red-400">{tafsirError}</p>
                  ) : selectedAyahTafsir ? (
                    <p className="text-base sm:text-lg leading-[2] text-[#0E1D17] dark:text-[#EDF5F1] bg-[#F2F6F4]/70 dark:bg-[#06110D]/70 p-4 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A]">
                      {selectedAyahTafsir.text}
                    </p>
                  ) : (
                    <p className="py-4 text-sm text-[#495E55] dark:text-[#93ACA1]">
                      لم يتم العثور على نص التفسير لهذه الآية.
                    </p>
                  )}
                </div>
              </>
            ) : (
              /* Full-Surah Tafsir View across all Ayahs of the selected Surah */
              <div className="space-y-4">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-[#62776E] dark:text-[#758E83] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={tafsirSearchQuery}
                    onChange={(e) => setTafsirSearchQuery(e.target.value)}
                    placeholder={`ابحث في آيات وتفسير سورة ${surahMeta.name}...`}
                    aria-label="ابحث في تفسير السورة"
                    className="w-full min-h-[42px] pr-10 pl-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1] placeholder:text-[#62776E]"
                  />
                </div>

                {tafsirLoading ? (
                  <p className="py-8 text-center text-sm text-[#495E55] dark:text-[#93ACA1]">
                    جاري تحميل تفسير سورة {surahMeta.name} كاملة...
                  </p>
                ) : tafsirError ? (
                  <p className="py-4 text-xs text-red-700 dark:text-red-400">{tafsirError}</p>
                ) : (
                  <div className="max-h-[620px] overflow-y-auto divide-y divide-[#D8E3DC] dark:divide-[#1A332A] border border-[#D8E3DC] dark:border-[#1A332A] rounded-xl">
                    {ayahs
                      .filter((ayah) => {
                        const q = normalizeArabic(tafsirSearchQuery);
                        if (!q) return true;
                        const tafText =
                          tafsirAyahs.find((t) => t.numberInSurah === ayah.numberInSurah)?.text ??
                          '';
                        return (
                          normalizeArabic(ayah.text).includes(q) ||
                          normalizeArabic(tafText).includes(q) ||
                          String(ayah.numberInSurah) === q
                        );
                      })
                      .map((ayah) => {
                        const tafText =
                          tafsirAyahs.find((t) => t.numberInSurah === ayah.numberInSurah)?.text ??
                          '';
                        const isThisExplaining =
                          explainPhase !== 'idle' && selectedTafsirAyah === ayah.numberInSurah;
                        return (
                          <div
                            key={ayah.numberInSurah}
                            className="p-4 sm:p-5 space-y-3 bg-white dark:bg-[#0D1E18]"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#B78428] dark:text-[#E3BF73] tabular-nums">
                                سورة {surahMeta.name} · الآية {toArabicIndicDigits(ayah.numberInSurah)}
                              </span>
                              <button
                                type="button"
                                onClick={() => explainSpecificAyahWithVoice(ayah.numberInSurah)}
                                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                                  isThisExplaining
                                    ? 'bg-red-700 text-white'
                                    : 'bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693]'
                                }`}
                              >
                                {isThisExplaining ? (
                                  <>
                                    <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                                    <span>إيقاف</span>
                                  </>
                                ) : (
                                  <>
                                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>الشيخ يقرأ ويفسر</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <p className="font-amiri text-xl sm:text-2xl leading-[2.1] text-[#0E1D17] dark:text-[#EDF5F1]">
                              {ayah.text}{' '}
                              <span className="text-[#B78428] dark:text-[#E3BF73] tabular-nums">
                                ﴿{toArabicIndicDigits(ayah.numberInSurah)}﴾
                              </span>
                            </p>
                            {tafText && (
                              <p className="text-sm sm:text-base leading-[1.9] text-[#495E55] dark:text-[#D5CFC4] bg-[#F2F6F4] dark:bg-[#06110D] p-3.5 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A]">
                                {tafText}
                              </p>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}

            {/* Real Recorded Sheikh Audio Tafsir (Al-Tabari Summary) */}
            <div className="p-4 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    تفسير صوتي مسجل بصوت الشيخ · الخلاصة من تفسير الطبري
                  </h4>
                  <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                    {activeTabariTrack
                      ? `المقطع المختار: ${activeTabariTrack.nameAr}`
                      : 'جاري تحميل فهرس التفسير الصوتي لسور القرآن...'}
                  </p>
                </div>

                {surahTabariTracks.length > 1 && (
                  <select
                    value={activeTabariTrack?.id ?? ''}
                    onChange={(e) => {
                      const nextId = Number(e.target.value);
                      if (tabariPlaying) tabariAutoPlayRef.current = true;
                      setSelectedTabariTrackId(nextId);
                    }}
                    aria-label="اختر مقطع التفسير الصوتي"
                    className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1]"
                  >
                    {surahTabariTracks.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.nameAr}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={toggleTabariPlay}
                  disabled={!activeTabariTrack || tabariLoading}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#B78428] hover:bg-[#826630] disabled:opacity-50 dark:bg-[#E3BF73] dark:hover:bg-[#E2C68D] text-white dark:text-[#06110D] text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  {tabariPlaying ? (
                    <>
                      <Pause className="w-4 h-4" aria-hidden="true" />
                      <span>إيقاف التفسير</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>{tabariLoading ? 'جاري التحميل...' : 'استماع لتفسير الشيخ'}</span>
                    </>
                  )}
                </button>

                <div className="flex-1 min-w-[160px] flex items-center gap-3">
                  <Volume2 className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
                  <input
                    type="range"
                    min={0}
                    max={tabariDuration || 100}
                    value={tabariProgress}
                    disabled={!activeTabariTrack}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (tabariAudioRef.current) {
                        tabariAudioRef.current.currentTime = val;
                      }
                      setTabariProgress(val);
                    }}
                    aria-label="شريط تقدم التفسير الصوتي"
                    className="w-full accent-[#B78428] dark:accent-[#E3BF73] cursor-pointer disabled:opacity-40"
                  />
                  <span dir="ltr" className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums shrink-0">
                    {formatAudioTime(tabariProgress)} / {formatAudioTime(tabariDuration)}
                  </span>
                </div>
              </div>

              {tabariError && <p className="text-xs text-red-700 dark:text-red-400">{tabariError}</p>}

              <audio
                ref={tabariAudioRef}
                src={activeTabariTrack?.url}
                preload="none"
                onTimeUpdate={() => {
                  if (tabariAudioRef.current) {
                    setTabariProgress(tabariAudioRef.current.currentTime);
                  }
                }}
                onLoadedMetadata={() => {
                  if (tabariAudioRef.current) {
                    setTabariDuration(tabariAudioRef.current.duration);
                  }
                }}
                onEnded={() => {
                  setTabariPlaying(false);
                  if (explainPhase === 'mp3') setExplainPhase('idle');
                }}
                onError={() => {
                  setTabariPlaying(false);
                  setTabariLoading(false);
                  if (explainPhase === 'mp3') setExplainPhase('idle');
                  setTabariError('تعذر تشغيل التفسير الصوتي حالياً. تأكد من الاتصال بالإنترنت.');
                }}
              />
            </div>
          </section>
        </div>
      </div>
      )}

      {/* Mobile Searchable Surah Index Drawer */}
      {mobileSurahDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 lg:hidden"
          onClick={() => setMobileSurahDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-surah-drawer-title"
        >
          <div
            className="w-full sm:max-w-lg max-h-[85vh] bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-between gap-3">
              <h2
                id="mobile-surah-drawer-title"
                className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
              >
                فهرس سور القرآن الكريم (١١٤)
              </h2>
              <button
                type="button"
                onClick={() => setMobileSurahDrawerOpen(false)}
                aria-label="إغلاق فهرس السور"
                className="w-9 h-9 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3.5 border-b border-[#D8E3DC] dark:border-[#1A332A] space-y-2.5 bg-[#F2F6F4] dark:bg-[#06110D]">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#62776E] dark:text-[#758E83] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم السورة أو رقمها..."
                  className="w-full min-h-[40px] pr-9 pl-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-lg">
                {(['all', 'مكية', 'مدنية'] as RevelationFilter[]).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setRevFilter(filter)}
                    className={`min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      revFilter === filter
                        ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                        : 'text-[#495E55] dark:text-[#93ACA1]'
                    }`}
                  >
                    {filter === 'all' ? 'الكل (١١٤)' : filter}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#D8E3DC] dark:divide-[#1A332A]">
              {filteredSurahs.map((s) => {
                const isSelected = s.number === selectedSurah;
                const surahHasTags = mushafTags.some((t) => t.surahNumber === s.number);
                return (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => {
                      onSelectSurah(s.number);
                      setMobileSurahDrawerOpen(false);
                    }}
                    className={`w-full px-4 py-3 min-h-[52px] flex items-center justify-between gap-3 text-right ${
                      isSelected
                        ? 'bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693]'
                        : 'text-[#0E1D17] dark:text-[#EDF5F1]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg border border-[#D8E3DC] dark:border-[#254439] flex items-center justify-center text-xs tabular-nums shrink-0">
                        {toArabicIndicDigits(s.number)}
                      </span>
                      <span className="font-amiri text-lg font-bold truncate">
                        سورة {s.name} {surahHasTags ? '🏷' : ''}
                      </span>
                    </div>
                    <span className="text-xs text-[#495E55] dark:text-[#93ACA1] whitespace-nowrap shrink-0 tabular-nums">
                      {s.revelationType} · {toArabicIndicDigits(s.ayahCount)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Searchable Reciters & Rare Voices Modal */}
      {reciterModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => setReciterModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reciter-modal-title"
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-[#D8E3DC] dark:border-[#1A332A] flex items-start justify-between gap-4">
              <div>
                <h2
                  id="reciter-modal-title"
                  className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  مكتبة القراء والأصوات النادرة
                </h2>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                  {catalogLoading
                    ? 'جاري مزامنة جميع قراء المصحف الشريف...'
                    : `${toArabicIndicDigits(recitersCatalog.length)} تلاوة ومصحفاً معتمداً · اختر الصوت للاستماع الفوري`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReciterModalOpen(false)}
                aria-label="إغلاق مكتبة القراء"
                className="min-h-[44px] min-w-[44px] rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1] hover:bg-[#F2F6F4] dark:hover:bg-[#132B23] transition-colors shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Search & Category Filters */}
            <div className="p-4 border-b border-[#D8E3DC] dark:border-[#1A332A] space-y-3 bg-[#F2F6F4] dark:bg-[#06110D]">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#62776E] dark:text-[#758E83] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={reciterSearch}
                  onChange={(e) => setReciterSearch(e.target.value)}
                  placeholder="ابحث باسم القارئ أو الرواية (مثل: ماهر، المنشاوي، رفعت، مجود، ورش)..."
                  aria-label="ابحث عن قارئ"
                  autoFocus
                  className="w-full min-h-[44px] pr-10 pl-3 py-2 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] text-sm text-[#0E1D17] dark:text-[#EDF5F1] placeholder:text-[#62776E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5D47]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'rare_classic', label: 'أصوات نادرة وتراثية' },
                      { id: 'haramain', label: 'أئمة الحرمين' },
                      { id: 'contemporary', label: 'تلاوات معاصرة' },
                    ] as { id: ReciterFilter; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setReciterFilter(tab.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                        reciterFilter === tab.id
                          ? 'bg-[#0B5D47] dark:bg-[#1EC987] border-[#0B5D47] dark:border-[#1EC987] text-white dark:text-[#06110D]'
                          : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#1A332A] text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-[#495E55] dark:text-[#93ACA1] cursor-pointer select-none min-h-[36px]">
                  <input
                    type="checkbox"
                    checked={onlyAvailableForSurah}
                    onChange={(e) => setOnlyAvailableForSurah(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0B5D47] dark:accent-[#2AD693]"
                  />
                  <span>متاح لسورة {surahMeta.name} فقط</span>
                </label>
              </div>
            </div>

            {/* Reciters List */}
            <div className="flex-1 overflow-y-auto divide-y divide-[#D8E3DC] dark:divide-[#1A332A]">
              {filteredReciters.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="text-sm text-[#495E55] dark:text-[#93ACA1]">
                    لا يوجد قارئ مطابق لبحثك الحالي.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setReciterSearch('');
                      setReciterFilter('all');
                      setOnlyAvailableForSurah(false);
                    }}
                    className="min-h-[38px] px-4 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] text-xs font-medium text-[#0B5D47] dark:text-[#2AD693]"
                  >
                    عرض جميع القراء
                  </button>
                </div>
              ) : (
                filteredReciters.map((reciter) => {
                  const isActive = reciter.id === selectedReciter.id;
                  const availableHere = isSurahAvailableForReciter(selectedSurah, reciter);
                  return (
                    <button
                      key={reciter.id}
                      type="button"
                      onClick={() => {
                        handleSelectReciter(reciter, availableHere);
                        setReciterModalOpen(false);
                      }}
                      className={`w-full px-4 sm:px-5 py-3.5 min-h-[64px] flex items-center justify-between gap-4 text-right transition-colors ${
                        isActive
                          ? 'bg-[#0B5D47]/10 dark:bg-[#2AD693]/12'
                          : 'hover:bg-[#F2F6F4] dark:hover:bg-[#132B23]'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`font-amiri text-lg font-bold ${
                              isActive
                                ? 'text-[#0B5D47] dark:text-[#2AD693]'
                                : 'text-[#0E1D17] dark:text-[#EDF5F1]'
                            }`}
                          >
                            {reciter.nameAr}
                          </span>
                          {reciter.isRare && (
                            <span className="text-[11px] font-medium text-[#B78428] dark:text-[#E3BF73]">
                              · تلاوة نادرة
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#495E55] dark:text-[#93ACA1] truncate">
                          {reciter.styleAr}
                          {!availableHere ? ` · سورة ${surahMeta.name} غير مسجلة` : ''}
                        </p>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B5D47] dark:text-[#2AD693] whitespace-nowrap">
                            <Check className="w-4 h-4" aria-hidden="true" />
                            <span>المختار</span>
                          </span>
                        ) : (
                          <span className="text-xs text-[#62776E] dark:text-[#758E83] whitespace-nowrap">
                            {availableHere ? 'استماع' : 'اختيار'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <ShareCardModal
        payload={shareCardPayload}
        onClose={() => setShareCardPayload(null)}
      />
    </div>
  );
};
