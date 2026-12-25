import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Ban,
  BookOpen,
  Check,
  ExternalLink,
  Globe,
  LayoutDashboard,
  Lock,
  Megaphone,
  MessageCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  Users,
  Wrench,
} from 'lucide-react';
import {
  CommunitySpace,
  DEFAULT_OWNER_HOME_BOARD,
  HomeBoardActionType,
  OwnerHomeBoard,
  deleteCommunitySpace,
  saveOwnerHomeBoard,
  subscribeCommunitySpaces,
  subscribeOwnerHomeBoard,
  updateCommunitySpaceControls,
} from '../services/communityChat';
import { SURAHS_META, toArabicIndicDigits } from '../data/quranData';
import { resetAllFloatingButtonPositions } from '../hooks/useDraggableFloatingButton';

interface OwnerCommunityControlPanelProps {
  user: User | null;
}

const ACTION_OPTIONS: { id: HomeBoardActionType; label: string }[] = [
  { id: 'chat', label: 'فتح القنوات والدردشة العائمة' },
  { id: 'taahad', label: 'قسم تعاهد وحفظ القرآن' },
  { id: 'prayers', label: 'صفحة مواقيت الصلاة والأذان' },
  { id: 'quran', label: 'المصحف الكريم' },
  { id: 'adhkar', label: 'الأذكار اليومية' },
  { id: 'tasbih', label: 'المسبحة الإلكترونية' },
  { id: 'qibla', label: 'اتجاه القبلة' },
  { id: 'quiz', label: 'المسابقة الإسلامية' },
  { id: 'radio', label: 'إذاعة القرآن' },
  { id: 'ai_scholar', label: 'العالم الذكي' },
  { id: 'none', label: 'بدون زر انتقال' },
];

export const OwnerCommunityControlPanel: React.FC<OwnerCommunityControlPanelProps> = ({ user }) => {
  const [spaces, setSpaces] = useState<CommunitySpace[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'channel' | 'group' | 'suspended'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busySpaceId, setBusySpaceId] = useState<string | null>(null);

  const [bulkBusy, setBulkBusy] = useState(false);

  const [boardDraft, setBoardDraft] = useState<Omit<OwnerHomeBoard, 'id' | 'updatedAtMs'>>({
    showPrayerStrip: DEFAULT_OWNER_HOME_BOARD.showPrayerStrip,
    showShortcutsStrip: DEFAULT_OWNER_HOME_BOARD.showShortcutsStrip,
    showFeaturedCard: DEFAULT_OWNER_HOME_BOARD.showFeaturedCard,
    featuredBadge: DEFAULT_OWNER_HOME_BOARD.featuredBadge,
    featuredTitle: DEFAULT_OWNER_HOME_BOARD.featuredTitle,
    featuredBody: DEFAULT_OWNER_HOME_BOARD.featuredBody,
    featuredActionType: DEFAULT_OWNER_HOME_BOARD.featuredActionType,
    featuredSpaceId: DEFAULT_OWNER_HOME_BOARD.featuredSpaceId,
    dailyGoalEnabled: DEFAULT_OWNER_HOME_BOARD.dailyGoalEnabled,
    dailyGoalTitle: DEFAULT_OWNER_HOME_BOARD.dailyGoalTitle,
    dailyGoalSubtitle: DEFAULT_OWNER_HOME_BOARD.dailyGoalSubtitle,
    dailyGoalTarget: DEFAULT_OWNER_HOME_BOARD.dailyGoalTarget,
    bannerEnabled: DEFAULT_OWNER_HOME_BOARD.bannerEnabled,
    bannerText: DEFAULT_OWNER_HOME_BOARD.bannerText,
    aiAssistantEnabled: DEFAULT_OWNER_HOME_BOARD.aiAssistantEnabled,
    communityChatEnabled: DEFAULT_OWNER_HOME_BOARD.communityChatEnabled,
    allowNewSpacesCreation: DEFAULT_OWNER_HOME_BOARD.allowNewSpacesCreation,
    floatingButtonsLocked: DEFAULT_OWNER_HOME_BOARD.floatingButtonsLocked,
    maintenanceMode: DEFAULT_OWNER_HOME_BOARD.maintenanceMode,
    maintenanceMessage: DEFAULT_OWNER_HOME_BOARD.maintenanceMessage,
    globalFloatNotice: DEFAULT_OWNER_HOME_BOARD.globalFloatNotice,
    ownerFeaturedSurah: DEFAULT_OWNER_HOME_BOARD.ownerFeaturedSurah,
    taahadFeaturedEnabled: DEFAULT_OWNER_HOME_BOARD.taahadFeaturedEnabled,
  });
  const [savingBoard, setSavingBoard] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);

  const showNotice = (text: string, isError = false) => {
    setFeedback({ text, isError });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    if (!user?.uid) return;
    return subscribeCommunitySpaces({
      uid: user.uid,
      isOwner: true,
      onData: setSpaces,
    });
  }, [user?.uid]);

  useEffect(() => {
    return subscribeOwnerHomeBoard((loaded) => {
      setBoardDraft({
        showPrayerStrip: loaded.showPrayerStrip,
        showShortcutsStrip: loaded.showShortcutsStrip,
        showFeaturedCard: loaded.showFeaturedCard,
        featuredBadge: loaded.featuredBadge,
        featuredTitle: loaded.featuredTitle,
        featuredBody: loaded.featuredBody,
        featuredActionType: loaded.featuredActionType,
        featuredSpaceId: loaded.featuredSpaceId,
        dailyGoalEnabled: loaded.dailyGoalEnabled,
        dailyGoalTitle: loaded.dailyGoalTitle,
        dailyGoalSubtitle: loaded.dailyGoalSubtitle,
        dailyGoalTarget: loaded.dailyGoalTarget,
        bannerEnabled: loaded.bannerEnabled,
        bannerText: loaded.bannerText,
        aiAssistantEnabled: loaded.aiAssistantEnabled,
        communityChatEnabled: loaded.communityChatEnabled,
        allowNewSpacesCreation: loaded.allowNewSpacesCreation,
        floatingButtonsLocked: loaded.floatingButtonsLocked,
        maintenanceMode: loaded.maintenanceMode,
        maintenanceMessage: loaded.maintenanceMessage,
        globalFloatNotice: loaded.globalFloatNotice,
        ownerFeaturedSurah: loaded.ownerFeaturedSurah,
        taahadFeaturedEnabled: loaded.taahadFeaturedEnabled,
      });
    });
  }, []);

  const stats = useMemo(() => {
    return {
      total: spaces.length,
      channels: spaces.filter((s) => s.type === 'channel').length,
      groups: spaces.filter((s) => s.type === 'group').length,
      suspended: spaces.filter((s) => s.isSuspended).length,
    };
  }, [spaces]);

  const filteredSpaces = useMemo(() => {
    const q = search.trim().toLowerCase();
    return spaces.filter((sp) => {
      if (filterType === 'channel' && sp.type !== 'channel') return false;
      if (filterType === 'group' && sp.type !== 'group') return false;
      if (filterType === 'suspended' && !sp.isSuspended) return false;
      if (!q) return true;
      return (
        sp.title.toLowerCase().includes(q) ||
        sp.creatorName.toLowerCase().includes(q) ||
        sp.creatorMemberNumber.includes(q) ||
        sp.description.toLowerCase().includes(q)
      );
    });
  }, [spaces, search, filterType]);

  const runSpacePatch = async (
    sp: CommunitySpace,
    patch: Parameters<typeof updateCommunitySpaceControls>[1],
    okMsg: string
  ) => {
    setBusySpaceId(sp.id);
    try {
      await updateCommunitySpaceControls(sp.id, patch);
      showNotice(okMsg);
    } catch {
      showNotice('تعذّر تنفيذ الإجراء الآن. حاول مجدداً.', true);
    } finally {
      setBusySpaceId(null);
    }
  };

  const handleDeleteSpace = async (spaceId: string) => {
    setBusySpaceId(spaceId);
    try {
      await deleteCommunitySpace(spaceId);
      setConfirmDeleteId(null);
      showNotice('تم حذف القناة/المجموعة نهائياً.');
    } catch {
      showNotice('تعذّر حذف القناة/المجموعة.', true);
    } finally {
      setBusySpaceId(null);
    }
  };

  const openInFloatingChat = (spaceId: string) => {
    window.dispatchEvent(new CustomEvent('alhamdulillah:open-community-chat', { detail: { spaceId } }));
  };

  const handleBulkLockSpaces = async (lock: boolean) => {
    const targets = spaces.filter((sp) => Boolean(sp.isLocked) !== lock);
    if (targets.length === 0) {
      showNotice(lock ? 'جميع القنوات والمجموعات مقفولة بالفعل.' : 'جميع القنوات والمجموعات مفتوحة بالفعل.');
      return;
    }
    setBulkBusy(true);
    try {
      await Promise.all(
        targets.map((sp) => updateCommunitySpaceControls(sp.id, { isLocked: lock }))
      );
      showNotice(
        lock
          ? `تم قفل الكتابة في ${toArabicIndicDigits(targets.length)} قناة/مجموعة.`
          : `تم فتح الكتابة في ${toArabicIndicDigits(targets.length)} قناة/مجموعة.`
      );
    } catch {
      showNotice('تعذّر تنفيذ الإجراء الجماعي على بعض المساحات.', true);
    } finally {
      setBulkBusy(false);
    }
  };

  const handleResetFloatingPositions = () => {
    resetAllFloatingButtonPositions();
    showNotice('تمت إعادة أزرار الدردشة والذكاء العائمة لمكانها الافتراضي على هذا الجهاز.');
  };

  const handleSaveBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBoard(true);
    try {
      await saveOwnerHomeBoard(boardDraft);
      showNotice('تم حفظ وتحديث جميع إعدادات التحكم الفوري والشاشة الرئيسية للجميع.');
    } catch {
      showNotice('تعذّر حفظ إعدادات المالك. تأكد من صلاحية الحساب وتحديث قواعد القاعدة.', true);
    } finally {
      setSavingBoard(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-bold flex items-center gap-2 ${
            feedback.isError
              ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300'
              : 'border-[#0B5D47]/40 bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693]/40 dark:bg-[#2AD693]/12 dark:text-[#2AD693]'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* SECTION A: OWNER MODERATION OF ALL USER-CREATED CHANNELS & GROUPS */}
      <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
              <span>الإشراف الكامل على قنوات وجروبات المستخدمين</span>
            </h3>
            <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
              تظهر هنا كل قناة ومجموعة ينشئها المستخدمون بالأرقام مع صلاحية الفتح والقفل والتمييز والإيقاف والحذف.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
            <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#254439]">
              الكل: {toArabicIndicDigits(stats.total)}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#0B5D47]/10 text-[#0B5D47] dark:bg-[#2AD693]/15 dark:text-[#2AD693]">
              قنوات: {toArabicIndicDigits(stats.channels)}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#B78428]/12 text-[#B78428] dark:bg-[#E3BF73]/15 dark:text-[#E3BF73]">
              جروبات: {toArabicIndicDigits(stats.groups)}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-red-500/10 text-red-700 dark:text-red-300">
              موقوفة: {toArabicIndicDigits(stats.suspended)}
            </span>
            <button
              type="button"
              disabled={bulkBusy || spaces.length === 0}
              onClick={() => handleBulkLockSpaces(true)}
              className="min-h-[32px] px-2.5 py-1 rounded-lg border border-amber-400/70 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 hover:opacity-90 disabled:opacity-45"
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>قفل الكل</span>
            </button>
            <button
              type="button"
              disabled={bulkBusy || spaces.length === 0}
              onClick={() => handleBulkLockSpaces(false)}
              className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[#0B5D47]/50 bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1 hover:opacity-90 disabled:opacity-45"
            >
              <Unlock className="w-3 h-3" aria-hidden="true" />
              <span>فتح الكل</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#495E55] dark:text-[#93ACA1] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم القناة أو اسم المنشئ أو رقم العضوية (6 أرقام)..."
              className="w-full min-h-[42px] pr-9 pl-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'channel', label: 'قنوات' },
                { id: 'group', label: 'جروبات' },
                { id: 'suspended', label: 'موقوفة' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id)}
                className={`min-h-[42px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                  filterType === f.id
                    ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                    : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredSpaces.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#C4D4CA] dark:border-[#254439] p-6 text-center text-xs text-[#495E55] dark:text-[#93ACA1]">
            لا توجد قنوات أو مجموعات مطابقة حالياً.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {filteredSpaces.map((sp) => {
              const busy = busySpaceId === sp.id;
              return (
                <div
                  key={sp.id}
                  className={`rounded-xl border p-3.5 bg-white dark:bg-[#0D1E18] space-y-2.5 ${
                    sp.isSuspended
                      ? 'border-red-400/70 dark:border-red-700/70'
                      : sp.isFeatured
                      ? 'border-[#D4AF5A]'
                      : 'border-[#D8E3DC] dark:border-[#254439]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {sp.type === 'channel' ? (
                          <Megaphone className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                        ) : (
                          <Users className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
                        )}
                        <span className="font-bold text-sm text-[#0E1D17] dark:text-[#EDF5F1]">
                          {sp.title}
                        </span>
                        <span className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1]">
                          ({sp.type === 'channel' ? 'قناة' : 'جروب'})
                        </span>
                        {sp.isPublic && <Globe className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />}
                        {sp.isLocked && <Lock className="w-3.5 h-3.5 text-[#B78428]" aria-hidden="true" />}
                        {sp.isFeatured && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#D4AF5A]/20 text-[#8A5F14] dark:text-[#F5D996]">
                            مميزة
                          </span>
                        )}
                        {sp.isSuspended && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-red-500/15 text-red-700 dark:text-red-300">
                            موقوفة
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                        المنشئ: {sp.creatorName} · #{sp.creatorMemberNumber} · الأعضاء: {toArabicIndicDigits(sp.memberUids.length)}
                      </p>
                      {sp.lastMessageText && (
                        <p className="text-[11px] text-[#5B685F] dark:text-[#BFD3CB] truncate">
                          آخر رسالة: {sp.lastMessageSenderName}: {sp.lastMessageText}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openInFloatingChat(sp.id)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#075E54] hover:bg-[#0A7569] text-white text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>فتح</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runSpacePatch(
                            sp,
                            { isLocked: !sp.isLocked },
                            sp.isLocked ? 'تم فتح المحادثة.' : 'تم قفل الكتابة مؤقتاً.'
                          )
                        }
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                      >
                        {sp.isLocked ? (
                          <>
                            <Unlock className="w-3.5 h-3.5 text-[#0B5D47]" aria-hidden="true" />
                            <span>فتح القفل</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5 text-[#B78428]" aria-hidden="true" />
                            <span>قفل</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runSpacePatch(
                            sp,
                            { isFeatured: !sp.isFeatured },
                            sp.isFeatured ? 'تم إلغاء التمييز.' : 'تم تمييز المساحة بالأعلى.'
                          )
                        }
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50 ${
                          sp.isFeatured
                            ? 'border-[#D4AF5A] bg-[#D4AF5A]/20 text-[#8A5F14] dark:text-[#F5D996]'
                            : 'border-[#D8E3DC] dark:border-[#254439]'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{sp.isFeatured ? 'مميزة' : 'تمييز'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          runSpacePatch(
                            sp,
                            { isSuspended: !sp.isSuspended },
                            sp.isSuspended ? 'تمت إعادة تفعيل المساحة.' : 'تم إيقاف المساحة وإخفاؤها عن العامة.'
                          )
                        }
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-50 ${
                          sp.isSuspended
                            ? 'border-[#0B5D47] text-[#0B5D47] dark:text-[#2AD693]'
                            : 'border-amber-400 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{sp.isSuspended ? 'تفعيل' : 'إيقاف'}</span>
                      </button>

                      {confirmDeleteId === sp.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteSpace(sp.id)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-red-700 text-white text-[11px] font-bold"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[34px] px-2 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] text-[11px]"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(sp.id)}
                          aria-label="حذف المساحة"
                          className="min-h-[34px] min-w-[34px] rounded-lg border border-red-300 dark:border-red-800/60 text-red-700 dark:text-red-300 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION B: OWNER-SUPERVISED HOME SCREEN BOARD */}
      <form
        onSubmit={handleSaveBoard}
        className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 space-y-4"
      >
        <div className="space-y-1">
          <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
            <span>إعدادات الشاشة الرئيسية بإشراف المالك</span>
          </h3>
          <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
            تحكّم في ظهور مواقيت الصلاة، الاختصارات، الشريط العلوي، هدف الذكر اليومي، والبطاقة المميزة للجميع فوراً.
          </p>
        </div>

        {/* MASTER SYSTEM CONTROLS */}
        <div className="rounded-2xl border border-[#D4AF5A]/55 bg-gradient-to-br from-[#0D3328]/6 via-white to-[#FAF6EE]/60 dark:from-[#0D3328]/45 dark:via-[#0D1E18] dark:to-[#081C15] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h4 className="font-amiri text-lg font-bold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
                <span>مفاتيح التحكم الفوري الشاملة (للمالك فقط)</span>
              </h4>
              <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                تطبق فوراً على جميع المستخدمين عبر المزامنة المباشرة.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetFloatingPositions}
              className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-[11px] font-bold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>إعادة مكان الأزرار العائمة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(
              [
                {
                  key: 'aiAssistantEnabled',
                  label: 'تفعيل زر ومساعد الذكاء الاصطناعي',
                  hint: 'إظهار/إخفاء الزر العائم للجميع',
                },
                {
                  key: 'communityChatEnabled',
                  label: 'تفعيل زر الدردشة والقنوات العائمة',
                  hint: 'إظهار/إخفاء الدردشة للجميع',
                },
                {
                  key: 'allowNewSpacesCreation',
                  label: 'السماح بإنشاء قنوات وجروبات جديدة',
                  hint: 'يبقى المالك قادراً على الإنشاء دائماً',
                },
                {
                  key: 'floatingButtonsLocked',
                  label: 'قفل تحريك الأزرار العائمة',
                  hint: 'منع السحب وتثبيت الأزرار في مكانها',
                },
                {
                  key: 'taahadFeaturedEnabled',
                  label: 'إبراز سورة الأسبوع وتعاهد الحفظ',
                  hint: 'إظهار شارة السورة المختارة بالرئيسية',
                },
                {
                  key: 'maintenanceMode',
                  label: 'وضع الصيانة المؤقت للتطبيق',
                  hint: 'يعرض إشعار صيانة للزوار فقط (لا يمنع المالك)',
                  danger: true,
                },
              ] as const
            ).map((item) => {
              const checked = boardDraft[item.key];
              const isDanger = 'danger' in item && item.danger;
              return (
                <label
                  key={item.key}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                    isDanger && checked
                      ? 'border-red-400 bg-red-50/80 dark:border-red-700 dark:bg-red-950/35'
                      : checked
                      ? 'border-[#0B5D47]/45 bg-[#0B5D47]/6 dark:border-[#2AD693]/35 dark:bg-[#2AD693]/10'
                      : 'border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setBoardDraft((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className={`w-4 h-4 mt-0.5 ${isDanger ? 'accent-red-600' : 'accent-[#0B5D47]'}`}
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] leading-snug">
                      {item.label}
                    </span>
                    <span className="block text-[10px] text-[#495E55] dark:text-[#93ACA1] mt-0.5">
                      {item.hint}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-[#495E55] dark:text-[#93ACA1] inline-flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-[#B78428]" aria-hidden="true" />
                <span>رسالة تنويه داخل النوافذ العائمة (الذكاء + الدردشة)</span>
              </label>
              <input
                type="text"
                maxLength={200}
                value={boardDraft.globalFloatNotice}
                onChange={(e) =>
                  setBoardDraft((prev) => ({ ...prev, globalFloatNotice: e.target.value }))
                }
                placeholder="مثال: أرسل صورة أو فيديو للذكاء الاصطناعي ليشرحه لك فوراً!"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-[#495E55] dark:text-[#93ACA1] inline-flex items-center gap-1.5 mb-1">
                <BookOpen className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                <span>سورة الأسبوع المميزة بإشراف المالك</span>
              </label>
              <select
                value={boardDraft.ownerFeaturedSurah}
                onChange={(e) =>
                  setBoardDraft((prev) => ({
                    ...prev,
                    ownerFeaturedSurah: Math.max(1, Math.min(114, Number(e.target.value) || 18)),
                  }))
                }
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs font-semibold"
              >
                {SURAHS_META.map((s) => (
                  <option key={s.number} value={s.number}>
                    {toArabicIndicDigits(s.number)}. سورة {s.name} ({toArabicIndicDigits(s.ayahCount)} آية)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {boardDraft.maintenanceMode && (
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-red-700 dark:text-red-300 inline-flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                <span>رسالة وضع الصيانة للزوار</span>
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={boardDraft.maintenanceMessage}
                onChange={(e) =>
                  setBoardDraft((prev) => ({ ...prev, maintenanceMessage: e.target.value }))
                }
                placeholder="مثال: نجري الآن تحديثات سريعة لتحسين السرعة والمواقيت، سنعود بعد لحظات بإذن الله."
                className="w-full p-3 rounded-xl border border-red-300 dark:border-red-800/70 bg-white dark:bg-[#06110D] text-xs resize-none"
              />
            </div>
          )}
        </div>

        {/* Home Screen Display Switches */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(
            [
              { key: 'showPrayerStrip', label: 'إظهار مواقيت الصلاة في الرئيسية' },
              { key: 'showShortcutsStrip', label: 'إظهار شريط الاختصارات السريعة' },
              { key: 'showFeaturedCard', label: 'إظهار البطاقة المميزة بإشراف المالك' },
              { key: 'dailyGoalEnabled', label: 'إظهار بطاقة هدف الذكر اليومي' },
              { key: 'bannerEnabled', label: 'إظهار شريط الإعلان أعلى الاختصارات' },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center gap-2.5 p-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] cursor-pointer"
            >
              <input
                type="checkbox"
                checked={boardDraft[item.key]}
                onChange={(e) =>
                  setBoardDraft((prev) => ({ ...prev, [item.key]: e.target.checked }))
                }
                className="w-4 h-4 accent-[#0B5D47]"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        {/* Announcement Banner */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-[#495E55] dark:text-[#93ACA1] block">
            نص شريط الإعلان السريع
          </label>
          <input
            type="text"
            maxLength={240}
            value={boardDraft.bannerText}
            onChange={(e) => setBoardDraft((prev) => ({ ...prev, bannerText: e.target.value }))}
            placeholder="مثال: أهلاً بكم في التحديث الجديد — تواصلوا الآن عبر القنوات والجروبات بالأرقام!"
            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
          />
        </div>

        {/* Featured Card Fields */}
        <div className="rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white/80 dark:bg-[#0D1E18]/80 p-3.5 space-y-3">
          <p className="text-xs font-bold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1.5">
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>تخصيص البطاقة المميزة في الشاشة الرئيسية</span>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                الشارة العلوية
              </label>
              <input
                type="text"
                maxLength={60}
                value={boardDraft.featuredBadge}
                onChange={(e) => setBoardDraft((prev) => ({ ...prev, featuredBadge: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                الإجراء عند الضغط على الزر
              </label>
              <select
                value={boardDraft.featuredActionType}
                onChange={(e) =>
                  setBoardDraft((prev) => ({
                    ...prev,
                    featuredActionType: e.target.value as HomeBoardActionType,
                  }))
                }
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs font-semibold"
              >
                {ACTION_OPTIONS.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <input
            type="text"
            maxLength={120}
            value={boardDraft.featuredTitle}
            onChange={(e) => setBoardDraft((prev) => ({ ...prev, featuredTitle: e.target.value }))}
            placeholder="عنوان البطاقة المميزة"
            className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs font-semibold"
          />

          <textarea
            rows={2}
            maxLength={400}
            value={boardDraft.featuredBody}
            onChange={(e) => setBoardDraft((prev) => ({ ...prev, featuredBody: e.target.value }))}
            placeholder="وصف البطاقة المميزة..."
            className="w-full p-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs resize-none"
          />

          {boardDraft.featuredActionType === 'chat' && (
            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                ربط الزر بقناة أو مجموعة محددة (اختياري)
              </label>
              <select
                value={boardDraft.featuredSpaceId}
                onChange={(e) => setBoardDraft((prev) => ({ ...prev, featuredSpaceId: e.target.value }))}
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs"
              >
                <option value="">فتح قائمة الدردشة العامة</option>
                {spaces.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.type === 'channel' ? 'قناة: ' : 'جروب: '}
                    {sp.title} (#{sp.creatorMemberNumber})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Daily Goal Config */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
              عنوان هدف الذكر اليومي
            </label>
            <input
              type="text"
              maxLength={120}
              value={boardDraft.dailyGoalTitle}
              onChange={(e) => setBoardDraft((prev) => ({ ...prev, dailyGoalTitle: e.target.value }))}
              className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
              الذكر أو التوجيه
            </label>
            <input
              type="text"
              maxLength={240}
              value={boardDraft.dailyGoalSubtitle}
              onChange={(e) => setBoardDraft((prev) => ({ ...prev, dailyGoalSubtitle: e.target.value }))}
              className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
              العدد المستهدف يومياً
            </label>
            <input
              type="number"
              min={0}
              max={100000}
              value={boardDraft.dailyGoalTarget}
              onChange={(e) =>
                setBoardDraft((prev) => ({
                  ...prev,
                  dailyGoalTarget: Math.max(0, Math.min(100000, Number(e.target.value) || 0)),
                }))
              }
              className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs tabular-nums"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingBoard}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>{savingBoard ? 'جاري الحفظ...' : 'حفظ وتحديث الشاشة الرئيسية للجميع'}</span>
        </button>
      </form>
    </div>
  );
};
