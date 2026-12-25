import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Image as ImageIcon,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ADHKAR_CATEGORIES,
  ADHKAR_ITEMS,
  DhikrCategoryId,
  DhikrItem,
} from '../data/adhkarData';
import {
  SALAWAT_INTERVAL_OPTIONS,
  SALAWAT_VOICES,
  SalawatVoiceId,
  cacheAllSalawatVoicesOffline,
  getCachedSalawatVoiceIds,
} from '../data/salawatData';
import type { ReminderPeriod } from './AdhkarReminderModal';
import { InlineResetButton } from './InlineResetButton';
import { ShareCardModal, ShareCardPayload } from './ShareCardModal';
import {
  playDhikrOfflineAudio,
  stopAdhkarSpeech,
  subscribeAdhkarPlayback,
} from '../utils/adhkarAudio';
import { cacheAllCoreArabicPhrases } from '../utils/arabicAnnouncement';
import { DhikrAndPrePrayerPanel } from './DhikrAndPrePrayerPanel';
import type { PersonalCompanionSettings } from '../utils/personalCompanion';

interface AdhkarViewProps {
  counts: Record<string, number>;
  onIncrement: (id: string, target: number) => void;
  onResetItem: (id: string) => void;
  onResetCategory: (ids: string[]) => void;
  initialCategory?: DhikrCategoryId;
  remindersEnabled: boolean;
  onToggleReminders: () => void;
  onPreviewReminder: (period: ReminderPeriod) => void;
  customAdhkar: DhikrItem[];
  onAddCustomDhikr: (item: Omit<DhikrItem, 'id' | 'isCustom'>) => void;
  onDeleteCustomDhikr: (id: string) => void;
  salawatEnabled: boolean;
  onToggleSalawat: () => void;
  salawatIntervalMinutes: number;
  onChangeSalawatInterval: (minutes: number) => void;
  salawatSoundEnabled: boolean;
  onToggleSalawatSound: () => void;
  salawatVoiceId: SalawatVoiceId;
  onSelectSalawatVoice: (voiceId: SalawatVoiceId) => void;
  salawatAudioPlaying: boolean;
  playingSalawatVoiceId: SalawatVoiceId | null;
  onPreviewSalawatVoiceById: (voiceId: SalawatVoiceId) => void;
  onStopSalawatVoice: () => void;
  onPreviewSalawat: () => void;
  todaySalawatCount: number;
  onResetAdhkarSection?: () => void | Promise<void>;
  companionSettings?: PersonalCompanionSettings;
  onUpdateCompanionSettings?: (patch: Partial<PersonalCompanionSettings>) => void;
  nextPrayerNameAr?: string;
  nextPrayerFormattedTime?: string;
  onPreviewPrePrayerNotification?: () => void;
}

function normalizeArabicText(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ﷺ/g, '')
    .toLowerCase()
    .trim();
}

export const AdhkarView: React.FC<AdhkarViewProps> = ({
  counts,
  onIncrement,
  onResetItem,
  onResetCategory,
  initialCategory = 'morning',
  remindersEnabled,
  onToggleReminders,
  onPreviewReminder,
  customAdhkar,
  onAddCustomDhikr,
  onDeleteCustomDhikr,
  salawatEnabled,
  onToggleSalawat,
  salawatIntervalMinutes,
  onChangeSalawatInterval,
  salawatSoundEnabled,
  onToggleSalawatSound,
  salawatVoiceId,
  onSelectSalawatVoice,
  salawatAudioPlaying,
  playingSalawatVoiceId,
  onPreviewSalawatVoiceById,
  onStopSalawatVoice,
  onPreviewSalawat,
  todaySalawatCount,
  onResetAdhkarSection,
  companionSettings,
  onUpdateCompanionSettings,
  nextPrayerNameAr,
  nextPrayerFormattedTime,
  onPreviewPrePrayerNotification,
}) => {
  const [workspaceTab, setWorkspaceTab] = useState<'adhkar' | 'reminders'>('adhkar');
  const [activeCategory, setActiveCategory] = useState<DhikrCategoryId>(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchAll, setSearchAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playingDhikrId, setPlayingDhikrId] = useState<string | null>(null);
  const [shareCardPayload, setShareCardPayload] = useState<ShareCardPayload | null>(null);
  const [showSalawatConfig, setShowSalawatConfig] = useState(true);
  const [showSalawatVoices, setShowSalawatVoices] = useState(false);
  const [cachedSalawatIds, setCachedSalawatIds] = useState<SalawatVoiceId[]>([]);
  const [downloadingAllSalawat, setDownloadingAllSalawat] = useState(false);
  const [salawatBatchLabel, setSalawatBatchLabel] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeAdhkarPlayback((activeId) => setPlayingDhikrId(activeId));
    return () => {
      unsub();
      stopAdhkarSpeech();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getCachedSalawatVoiceIds()
      .then((ids) => {
        if (!cancelled) setCachedSalawatIds(ids);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [showSalawatVoices, salawatVoiceId]);

  const handleDownloadAllSalawatOffline = async () => {
    if (downloadingAllSalawat) return;
    setDownloadingAllSalawat(true);
    setSalawatBatchLabel('جاري حفظ التلاوات...');
    try {
      await cacheAllSalawatVoicesOffline((done, total) => {
        setSalawatBatchLabel(
          `تلاوات الصلاة على النبي ﷺ (${done.toLocaleString('ar-EG')}/${total.toLocaleString('ar-EG')})`
        );
      });
      const speechTexts = SALAWAT_VOICES.filter((v) => v.type === 'speech' && v.speechText).map(
        (v) => v.speechText as string
      );
      await cacheAllCoreArabicPhrases(speechTexts, (done, total) => {
        setSalawatBatchLabel(
          `التذكير المنطوق (${done.toLocaleString('ar-EG')}/${total.toLocaleString('ar-EG')})`
        );
      });
      const updated = await getCachedSalawatVoiceIds();
      setCachedSalawatIds(updated);
    } finally {
      setDownloadingAllSalawat(false);
      setSalawatBatchLabel(null);
    }
  };

  const selectedSalawatVoice = useMemo(
    () => SALAWAT_VOICES.find((v) => v.id === salawatVoiceId) ?? SALAWAT_VOICES[0],
    [salawatVoiceId]
  );

  // Add custom dhikr modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCategory, setNewCategory] = useState<DhikrCategoryId>(initialCategory);
  const [newTitle, setNewTitle] = useState('');
  const [newText, setNewText] = useState('');
  const [newTarget, setNewTarget] = useState(1);
  const [newReference, setNewReference] = useState('');

  useEffect(() => {
    setActiveCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    if (!showAddModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowAddModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAddModal]);

  const allItems = useMemo(
    () => [...customAdhkar, ...ADHKAR_ITEMS],
    [customAdhkar]
  );

  const activeCategoryMeta = useMemo(
    () => ADHKAR_CATEGORIES.find((c) => c.id === activeCategory) ?? ADHKAR_CATEGORIES[0],
    [activeCategory]
  );

  const categoryItems = useMemo(
    () => allItems.filter((item) => item.category === activeCategory),
    [allItems, activeCategory]
  );

  const normalizedQuery = normalizeArabicText(searchQuery);

  const displayedItems = useMemo(() => {
    const basePool = searchAll && normalizedQuery ? allItems : categoryItems;
    if (!normalizedQuery) return basePool;

    return basePool.filter((item) => {
      const hay = normalizeArabicText(
        `${item.title ?? ''} ${item.text} ${item.reference} ${item.virtue ?? ''}`
      );
      return hay.includes(normalizedQuery);
    });
  }, [allItems, categoryItems, normalizedQuery, searchAll]);

  const completedInCategory = categoryItems.filter(
    (item) => (counts[item.id] ?? 0) >= item.target
  ).length;
  const progressPercent =
    categoryItems.length > 0 ? Math.round((completedInCategory / categoryItems.length) * 100) : 0;

  const handleCopy = async (id: string, title: string | undefined, text: string) => {
    const content = title ? `${title}\n${text}` : text;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedText = newText.trim();
    if (!trimmedText) return;
    onAddCustomDhikr({
      category: newCategory,
      title: newTitle.trim() || 'ذكر مضاف',
      text: trimmedText,
      target: Math.max(1, Math.min(10000, newTarget || 1)),
      reference: newReference.trim() || 'إضافة شخصية',
    });
    setActiveCategory(newCategory);
    setNewTitle('');
    setNewText('');
    setNewTarget(1);
    setNewReference('');
    setShowAddModal(false);
  };

  const useTwoColumns =
    activeCategory === 'salawat' ||
    activeCategory === 'hisn_selected' ||
    activeCategory === 'duas' ||
    (searchAll && normalizedQuery.length > 0);

  return (
    <div className="space-y-6">
      {/* Clean Editorial Section Header — Only 2 Primary Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF5A]/30 dark:border-[#D4AF5A]/25 pb-5">
        <div className="space-y-1">
          <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-[#123A2E] dark:text-[#FBF7EE]">
            حصن المسلم والأذكار
          </h1>
          <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#C5D8D0]">
            {activeCategoryMeta.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setNewCategory(activeCategory);
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-[#123A2E] hover:bg-[#0D2B22] border border-[#D4AF5A]/45 dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-[#FAF6EE] dark:text-[#08221B] text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>إضافة ذكر أو دعاء</span>
          </button>

          <InlineResetButton
            label="تصفير عدادات القسم"
            confirmLabel="تصفير عدادات هذا القسم؟"
            onConfirmReset={() => onResetCategory(categoryItems.map((i) => i.id))}
          />
        </div>
      </div>

      {/* Workspace Segmented Switcher: Adhkar Reader vs Notifications & Voices */}
      <div
        role="tablist"
        aria-label="تنظيم صفحة الأذكار"
        className="grid grid-cols-2 gap-1.5 p-1 bg-[#FAF6EE] dark:bg-[#0B2D24] border border-[#D4AF5A]/35 dark:border-[#D4AF5A]/25 rounded-2xl max-w-md"
      >
        <button
          type="button"
          role="tab"
          aria-selected={workspaceTab === 'adhkar'}
          onClick={() => setWorkspaceTab('adhkar')}
          className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            workspaceTab === 'adhkar'
              ? 'bg-[#123A2E] text-[#FBF7EE] border border-[#D4AF5A]/45 dark:bg-[#D4AF5A] dark:text-[#08221B]'
              : 'text-[#495E55] dark:text-[#C5D8D0] hover:text-[#123A2E] dark:hover:text-[#FBF7EE]'
          }`}
        >
          <span>الأذكار والأدعية</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={workspaceTab === 'reminders'}
          onClick={() => setWorkspaceTab('reminders')}
          className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            workspaceTab === 'reminders'
              ? 'bg-[#123A2E] text-[#FBF7EE] border border-[#D4AF5A]/45 dark:bg-[#D4AF5A] dark:text-[#08221B]'
              : 'text-[#495E55] dark:text-[#C5D8D0] hover:text-[#123A2E] dark:hover:text-[#FBF7EE]'
          }`}
        >
          <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>التنبيهات والأصوات</span>
        </button>
      </div>

      {/* Tab 2: Reminders, Voices & Frequency Settings (Side-by-Side Desktop Split) */}
      {workspaceTab === 'reminders' && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Unified Reminders Bar: Morning/Evening Adhkar + Periodic Salawat */}
      <section
        aria-label="إعدادات تذكير الأذكار والصلاة على النبي"
        className="lg:col-span-6 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] px-4 sm:px-5 py-4 space-y-3.5"
      >
        {/* Row 1: Morning & Evening Adhkar Reminder */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#D8E3DC]/80 dark:border-[#1A332A]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 flex items-center justify-center text-[#0B5D47] dark:text-[#2AD693] shrink-0">
              {remindersEnabled ? (
                <Bell className="w-4 h-4" aria-hidden="true" />
              ) : (
                <BellOff className="w-4 h-4" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                تذكير أذكار الصباح والمساء اليومي
              </h2>
              <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                تنبيه تلقائي بعد الفجر وبعد العصر · الحالة: {remindersEnabled ? 'مفعّل' : 'متوقف'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleReminders}
              className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                remindersEnabled
                  ? 'border-[#0B5D47]/35 bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693]/35 dark:bg-[#2AD693]/10 dark:text-[#2AD693]'
                  : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
              }`}
            >
              {remindersEnabled ? 'مفعّل' : 'متوقف'}
            </button>

            <button
              type="button"
              onClick={() =>
                onPreviewReminder(activeCategory === 'evening' ? 'evening' : 'morning')
              }
              className="min-h-[36px] px-3 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] hover:bg-[#E6EFEA] dark:hover:bg-[#132B23] transition-colors whitespace-nowrap"
            >
              معاينة التنبيه
            </button>
          </div>
        </div>

        {/* Row 2: Periodic Salawat Reminder */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#B78428]/12 dark:bg-[#E3BF73]/15 flex items-center justify-center text-[#B78428] dark:text-[#E3BF73] shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-semibold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                تذكير الصلاة على النبي ﷺ · {selectedSalawatVoice.nameAr}
              </h2>
              <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                صلّيت اليوم:{' '}
                <strong className="text-[#0B5D47] dark:text-[#2AD693]">
                  {todaySalawatCount.toLocaleString('ar-EG')}
                </strong>{' '}
                · الحالة: {salawatEnabled ? 'مفعّل' : 'متوقف'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleSalawat}
              aria-pressed={salawatEnabled}
              className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                salawatEnabled
                  ? 'border-[#0B5D47]/35 bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693]/35 dark:bg-[#2AD693]/10 dark:text-[#2AD693]'
                  : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
              }`}
            >
              {salawatEnabled ? 'مفعّل' : 'متوقف'}
            </button>

            <button
              type="button"
              onClick={onPreviewSalawat}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-[#B78428] hover:bg-[#996B1D] text-white text-xs font-medium transition-colors whitespace-nowrap"
            >
              تذكير الآن
            </button>

            <button
              type="button"
              onClick={() => setShowSalawatConfig((v) => !v)}
              aria-expanded={showSalawatConfig}
              className="min-h-[36px] px-3 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>الأصوات والضبط</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showSalawatConfig ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {showSalawatConfig && (
          <div className="pt-3 border-t border-[#D8E3DC] dark:border-[#1A332A] space-y-3">
            {onResetAdhkarSection && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#D8E3DC]/70 dark:border-[#1A332A]">
                <span className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                  إعادة ضبط كل الأذكار والأدعية المضافة والتنبيهات محلياً
                </span>
                <InlineResetButton
                  label="إعادة ضبط كل الأذكار"
                  confirmLabel="مسح الأذكار المضافة وتصفير الكل؟"
                  onConfirmReset={onResetAdhkarSection}
                />
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="تكرار التذكير بالصلاة على النبي"
                value={salawatIntervalMinutes}
                onChange={(e) => onChangeSalawatInterval(Number(e.target.value))}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1]"
              >
                {SALAWAT_INTERVAL_OPTIONS.map((opt) => (
                  <option key={opt.minutes} value={opt.minutes}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onToggleSalawatSound}
                aria-label={salawatSoundEnabled ? 'كتم صوت التذكير' : 'تفعيل صوت التذكير'}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {salawatSoundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-[#62776E]" aria-hidden="true" />
                )}
                <span>{salawatSoundEnabled ? 'بصوت' : 'صامت'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSalawatVoices((v) => !v)}
                aria-expanded={showSalawatVoices}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#B78428]/45 dark:border-[#E3BF73]/45 bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>أصوات التذكير ({SALAWAT_VOICES.length.toLocaleString('ar-EG')})</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${showSalawatVoices ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Quick Voice Selector + Expandable Audition Grid for Salawat Voices */}
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="salawat-voice-select"
                className="text-xs font-medium text-[#495E55] dark:text-[#93ACA1]"
              >
                صوت تذكير النبي ﷺ:
              </label>
              <select
                id="salawat-voice-select"
                value={salawatVoiceId}
                onChange={(e) => onSelectSalawatVoice(e.target.value as SalawatVoiceId)}
                className="flex-1 min-w-[220px] min-h-[40px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-medium text-[#0E1D17] dark:text-[#EDF5F1]"
              >
                {SALAWAT_VOICES.map((voice) => (
                  <option key={voice.id} value={voice.id}>
                    {voice.nameAr} — {voice.subtitleAr}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  salawatAudioPlaying
                    ? onStopSalawatVoice()
                    : onPreviewSalawatVoiceById(salawatVoiceId)
                }
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  salawatAudioPlaying
                    ? 'border-red-700 bg-red-700 text-white'
                    : 'border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-[#0B5D47] dark:text-[#2AD693]'
                }`}
              >
                {salawatAudioPlaying ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>إيقاف الصوت</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تجربة الصوت المختار</span>
                  </>
                )}
              </button>
            </div>

            {showSalawatVoices && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D4AF5A]/35 bg-[#FAF6EE] dark:bg-[#0B2D24] px-3.5 py-2.5">
                  <span className="text-xs text-[#495E55] dark:text-[#C5D8D0] tabular-nums">
                    محفوظ بدون نت: {cachedSalawatIds.length.toLocaleString('ar-EG')} تلاوة + النغمات والأصوات المنطوقة
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadAllSalawatOffline}
                    disabled={downloadingAllSalawat}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#123A2E] hover:bg-[#0D2B22] border border-[#D4AF5A]/45 dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-[#FAF6EE] dark:text-[#08221B] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-65"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {downloadingAllSalawat && salawatBatchLabel
                        ? salawatBatchLabel
                        : 'حفظ كل أصوات التذكير بدون نت'}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-0.5">
                {SALAWAT_VOICES.map((voice) => {
                  const isSelected = voice.id === salawatVoiceId;
                  const isThisPlaying = salawatAudioPlaying && playingSalawatVoiceId === voice.id;
                  const isCachedOffline =
                    voice.type !== 'recitation' || cachedSalawatIds.includes(voice.id);
                  return (
                    <div
                      key={voice.id}
                      className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition-colors ${
                        isSelected
                          ? 'border-[#D4AF5A] dark:border-[#E7C97E] bg-[#123A2E]/6 dark:bg-[#D4AF5A]/12'
                          : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                            {voice.nameAr}
                          </p>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isCachedOffline && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#0B5D47] dark:text-[#2AD693] whitespace-nowrap">
                                <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                <span>بدون نت</span>
                              </span>
                            )}
                            {isSelected && (
                              <span className="text-[11px] font-semibold text-[#8C6416] dark:text-[#E7C97E] shrink-0">
                                ✓ المختار
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1] mt-0.5 leading-relaxed">
                          {voice.subtitleAr}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            isThisPlaying ? onStopSalawatVoice() : onPreviewSalawatVoiceById(voice.id)
                          }
                          className={`flex-1 min-h-[38px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                            isThisPlaying
                              ? 'border-red-700 bg-red-700 text-white'
                              : 'border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[#0E1D17] dark:text-[#EDF5F1]'
                          }`}
                        >
                          {isThisPlaying ? (
                            <>
                              <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                              <span>إيقاف</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                              <span>تجربة</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectSalawatVoice(voice.id)}
                          className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                            isSelected
                              ? 'bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D]'
                              : 'bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693]'
                          }`}
                        >
                          {isSelected ? 'معتمد' : 'اختيار'}
                        </button>
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {companionSettings && onUpdateCompanionSettings && (
        <div className="lg:col-span-6">
          <DhikrAndPrePrayerPanel
            compact
            companionSettings={companionSettings}
            onUpdateCompanionSettings={onUpdateCompanionSettings}
            salawatEnabled={salawatEnabled}
            onToggleSalawat={onToggleSalawat}
            salawatIntervalMinutes={salawatIntervalMinutes}
            onChangeSalawatInterval={onChangeSalawatInterval}
            salawatSoundEnabled={salawatSoundEnabled}
            onToggleSalawatSound={onToggleSalawatSound}
            nextPrayerNameAr={nextPrayerNameAr}
            nextPrayerFormattedTime={nextPrayerFormattedTime}
            onPreviewPrePrayer={onPreviewPrePrayerNotification}
            onPreviewDhikr={onPreviewSalawat}
          />
        </div>
      )}
      </div>
      )}

      {/* Tab 1: Category Tabs + Search Workspace Toolbar */}
      {workspaceTab === 'adhkar' && (
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="أقسام الأذكار والأدعية"
          className="flex flex-wrap items-center gap-2"
        >
          {ADHKAR_CATEGORIES.map((cat) => {
            const isActive = cat.id === activeCategory;
            const catCount = allItems.filter((i) => i.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 ${
                  isActive
                    ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                    : 'bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1] hover:bg-[#F2F6F4] dark:hover:bg-[#132B23]'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-xs tabular-nums ${
                    isActive ? 'text-white/80 dark:text-[#06110D]/75' : 'text-[#62776E] dark:text-[#758E83]'
                  }`}
                >
                  ({catCount})
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Progress Row */}
        <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#62776E] dark:text-[#758E83] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeCategory === 'hisn_selected'
                    ? 'ابحث في أدعية حصن المسلم (الكرب، المسجد، الاستخارة، السفر)...'
                    : 'ابحث في الأذكار والأدعية...'
                }
                aria-label="ابحث في الأذكار والأدعية"
                className="w-full min-h-[44px] pr-10 pl-9 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1] placeholder:text-[#62776E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5D47]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md flex items-center justify-center text-[#62776E] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setSearchAll(false)}
                className={`min-h-[36px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  !searchAll
                    ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm'
                    : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                }`}
              >
                القسم الحالي
              </button>
              <button
                type="button"
                onClick={() => setSearchAll(true)}
                className={`min-h-[36px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  searchAll
                    ? 'bg-white dark:bg-[#0D1E18] text-[#0B5D47] dark:text-[#2AD693] shadow-sm'
                    : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                }`}
              >
                جميع الأقسام
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 flex items-center justify-between lg:justify-end gap-4 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#D8E3DC] dark:border-[#1A332A]">
            <div className="text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums whitespace-nowrap">
              {normalizedQuery ? (
                <>
                  النتائج:{' '}
                  <span className="font-semibold text-[#0B5D47] dark:text-[#2AD693]">
                    {displayedItems.length}
                  </span>
                </>
              ) : (
                <>
                  أنجزت{' '}
                  <span className="font-semibold text-[#0B5D47] dark:text-[#2AD693]">
                    {completedInCategory}
                  </span>{' '}
                  من <span className="font-semibold">{categoryItems.length}</span>
                </>
              )}
            </div>
            <div className="w-36 sm:w-44 h-2 bg-[#F2F6F4] dark:bg-[#06110D] rounded-full overflow-hidden border border-[#D8E3DC] dark:border-[#1A332A]">
              <div
                className="h-full bg-[#0B5D47] dark:bg-[#2AD693] transition-all duration-200"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

      {/* Adhkar / Hisn Cards */}
      {displayedItems.length === 0 ? (
        <div className="bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-10 text-center space-y-4">
          <p className="text-base font-medium text-[#0E1D17] dark:text-[#EDF5F1]">
            لم يتم العثور على ذكر أو دعاء مطابق لـ «{searchQuery}»
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!searchAll && (
              <button
                type="button"
                onClick={() => setSearchAll(true)}
                className="px-4 py-2 min-h-[40px] rounded-lg bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D] text-xs font-medium"
              >
                البحث في جميع الأقسام
              </button>
            )}
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 min-h-[40px] rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] text-xs font-medium text-[#495E55] dark:text-[#93ACA1]"
            >
              مسح عبارة البحث
            </button>
          </div>
        </div>
      ) : (
        <div className={useTwoColumns ? 'grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch' : 'grid grid-cols-1 xl:grid-cols-2 gap-4 items-stretch'}>
          {displayedItems.map((item) => {
            const current = counts[item.id] ?? 0;
            const isDone = current >= item.target;
            const remaining = Math.max(0, item.target - current);
            const itemCategoryLabel = ADHKAR_CATEGORIES.find((c) => c.id === item.category)?.label;

            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-6 sm:p-7 flex flex-col justify-between transition-colors ${
                  isDone
                    ? 'bg-[#0B5D47]/6 dark:bg-[#2AD693]/8 border-[#0B5D47]/30 dark:border-[#2AD693]/30'
                    : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#1A332A]'
                }`}
              >
                <div className="space-y-3">
                  {(item.title || (searchAll && normalizedQuery) || item.isCustom) && (
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#D8E3DC]/70 dark:border-[#1A332A]/80">
                      <div className="flex items-baseline gap-2">
                        {item.title && (
                          <h2 className="font-amiri text-xl font-bold text-[#0B5D47] dark:text-[#2AD693]">
                            {item.title}
                          </h2>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#495E55] dark:text-[#93ACA1]">
                        {item.isCustom && <span>إضافة شخصية</span>}
                        {searchAll && normalizedQuery && itemCategoryLabel && (
                          <span>{itemCategoryLabel}</span>
                        )}
                      </div>
                    </div>
                  )}

                  <p className="font-amiri text-xl sm:text-[22px] leading-[2.1] text-[#0E1D17] dark:text-[#EDF5F1]">
                    {item.text}
                  </p>

                  {item.virtue && (
                    <p className="text-xs sm:text-sm text-[#B78428] dark:text-[#E3BF73] leading-relaxed">
                      {item.virtue}
                    </p>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-[#D8E3DC] dark:border-[#1A332A] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#495E55] dark:text-[#93ACA1] flex flex-wrap items-center gap-2">
                    <span>{item.reference}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">التكرار: {item.target}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomDhikr(item.id)}
                        aria-label={`حذف ${item.title ?? 'الذكر'}`}
                        className="min-h-[40px] min-w-[40px] rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] hover:text-red-700 dark:text-[#93ACA1] dark:hover:text-red-400 hover:bg-[#F2F6F4] dark:hover:bg-[#132B23] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        playingDhikrId === item.id
                          ? stopAdhkarSpeech()
                          : playDhikrOfflineAudio(item.id, item.text, item.title)
                      }
                      aria-label={
                        playingDhikrId === item.id ? 'إيقاف الصوت' : `استماع إلى ${item.title ?? 'الذكر'} بدون نت`
                      }
                      className={`min-h-[40px] px-3 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        playingDhikrId === item.id
                          ? 'border-red-700 bg-red-700 text-white'
                          : 'border-[#D8E3DC] dark:border-[#1A332A] text-[#0B5D47] dark:text-[#2AD693] hover:bg-[#F2F6F4] dark:hover:bg-[#132B23]'
                      }`}
                    >
                      {playingDhikrId === item.id ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          <span>إيقاف</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>استماع</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setShareCardPayload({
                          kindLabel: itemCategoryLabel || 'ذكر ودعاء',
                          title: item.title,
                          bodyText: item.text,
                          reference: item.reference,
                        })
                      }
                      aria-label={`صنع بطاقة مشاركة لـ ${item.title ?? 'الذكر'}`}
                      className="min-h-[40px] px-3 rounded-lg border border-[#B78428]/35 dark:border-[#E3BF73]/35 flex items-center justify-center gap-1.5 text-xs font-medium text-[#B78428] dark:text-[#E3BF73] hover:bg-[#B78428]/10 transition-colors whitespace-nowrap"
                    >
                      <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>بطاقة</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.title, item.text)}
                      aria-label={`نسخ ${item.title ?? 'الذكر'}`}
                      className="min-h-[40px] px-3 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center gap-1.5 text-xs font-medium text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1] hover:bg-[#F2F6F4] dark:hover:bg-[#132B23] transition-colors whitespace-nowrap"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>نسخ</span>
                        </>
                      )}
                    </button>

                    {current > 0 && (
                      <button
                        type="button"
                        onClick={() => onResetItem(item.id)}
                        aria-label="تصفير العداد"
                        className="min-h-[40px] min-w-[40px] rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] hover:bg-[#F2F6F4] dark:hover:bg-[#132B23] transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (!isDone) {
                          if (typeof navigator !== 'undefined' && navigator.vibrate) {
                            navigator.vibrate(12);
                          }
                          onIncrement(item.id, item.target);
                        }
                      }}
                      disabled={isDone}
                      className={`min-h-[40px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-transform active:scale-[0.98] tabular-nums whitespace-nowrap ${
                        isDone
                          ? 'bg-[#0B5D47] text-white dark:bg-[#2AD693] dark:text-[#06110D] cursor-default'
                          : 'bg-[#F2F6F4] dark:bg-[#06110D] border border-[#C4D4CA] dark:border-[#254439] text-[#0E1D17] dark:text-[#EDF5F1] hover:bg-[#E6EFEA] dark:hover:bg-[#132B23]'
                      }`}
                    >
                      {isDone ? (
                        <>
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>اكتمل ({item.target}/{item.target})</span>
                        </>
                      ) : (
                        <span>تسبيح · المتبقي {remaining}</span>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </div>
      )}

      {/* Modal: Add Custom Dhikr or Dua */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-dhikr-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] p-6 sm:p-7 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="add-dhikr-title" className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  إضافة ذكر أو دعاء جديد
                </h2>
                <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-1">
                  أضف أذكارك أو أدعيتك الخاصة وسيتم حفظها في جهازك تلقائياً
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-lg border border-[#D8E3DC] dark:border-[#1A332A] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleCreateCustom} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="custom-cat" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                    القسم
                  </label>
                  <select
                    id="custom-cat"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as DhikrCategoryId)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                  >
                    {ADHKAR_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="custom-count" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                    عدد التكرار المطلوب
                  </label>
                  <input
                    id="custom-count"
                    type="number"
                    min={1}
                    max={10000}
                    required
                    value={newTarget}
                    onChange={(e) => setNewTarget(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="custom-dhikr-title" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  عنوان الذكر أو الدعاء (اختياري)
                </label>
                <input
                  id="custom-dhikr-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="مثال: دعاء لوالديّ / دعاء تيسير الأمر"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="custom-dhikr-text" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  نص الذكر أو الدعاء *
                </label>
                <textarea
                  id="custom-dhikr-text"
                  rows={4}
                  required
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="اكتب الذكر أو الدعاء هنا..."
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="custom-dhikr-ref" className="block text-xs font-medium text-[#495E55] dark:text-[#93ACA1]">
                  المصدر أو الملاحظة (اختياري)
                </label>
                <input
                  id="custom-dhikr-ref"
                  type="text"
                  value={newReference}
                  onChange={(e) => setNewReference(e.target.value)}
                  placeholder="مثال: ورد يومي"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-sm font-medium transition-colors"
                >
                  حفظ وإضافة للقسم
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] px-5 rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] text-sm font-medium text-[#495E55] dark:text-[#93ACA1]"
                >
                  إلغاء
                </button>
              </div>
            </form>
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
