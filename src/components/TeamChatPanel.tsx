import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BellRing,
  Check,
  CheckSquare,
  Copy,
  Edit3,
  HeartHandshake,
  Lock,
  Megaphone,
  MessageSquare,
  Pin,
  PinOff,
  Plus,
  Reply,
  Search,
  Send,
  Shield,
  SmilePlus,
  Sparkles,
  Trash2,
  Unlock,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import {
  AppSupervisorRecord,
  OWNER_ANALYTICS_EMAIL,
  SupervisorChannel,
  SupervisorInviteRecord,
  SupervisorMessage,
  SupervisorMessageType,
  createOrGetDirectSupervisorChannel,
  createSupervisorGroupChannel,
  deleteSupervisorChannel,
  deleteSupervisorMessage,
  editSupervisorMessage,
  ensureTeamAllChannel,
  sendSupervisorMessage,
  subscribeChannelMessages,
  subscribeSupervisorChannels,
  toggleSupervisorMessageReaction,
  updateSupervisorChannelControls,
} from '../services/firestoreSync';
import { toArabicIndicDigits } from '../data/quranData';
import { copyTextToClipboard } from '../utils/publicAppUrl';

interface TeamChatPanelProps {
  user: User;
  isOwnerAdmin: boolean;
  mySupervisorRecord?: AppSupervisorRecord | null;
  supervisorsRoster?: AppSupervisorRecord[];
  invitesList?: SupervisorInviteRecord[];
  preferredChannelId?: string | null;
}

type MessageFilterId = 'all' | 'urgent' | 'task' | 'announcement' | 'dua';

const REACTION_EMOJIS = ['👍', '❤️', '🤲', '✅', '🔥'];

const QUICK_TEMPLATES: { label: string; text: string; type: SupervisorMessageType }[] = [
  {
    label: 'شكر للفريق',
    text: 'جزاكم الله خيراً على مجهودكم المبارك ومتابعتكم المستمرة للتطبيق.',
    type: 'text',
  },
  {
    label: 'جاهز للنشر',
    text: 'تمت مراجعة المحتوى اليومي وهو جاهز للنشر الآن بإذن الله.',
    type: 'task',
  },
  {
    label: 'متابعة التعليقات',
    text: 'يرجى متابعة تقييمات وتعليقات المستخدمين اليوم والرد على أي ملاحظات مهمة.',
    type: 'task',
  },
  {
    label: 'دعاء مشترك',
    text: 'اللهم بارك لنا في أوقاتنا وأعمالنا، واجعل هذا العمل خالصاً لوجهك الكريم ونافعاً للمسلمين في كل مكان.',
    type: 'dua',
  },
];

const MESSAGE_TYPE_META: Record<
  SupervisorMessageType,
  { label: string; icon: React.ComponentType<{ className?: string }>; badgeClass: string }
> = {
  text: {
    label: 'رسالة',
    icon: MessageSquare,
    badgeClass: 'bg-[#0B5D47]/12 text-[#0B5D47] dark:bg-[#1EC987]/18 dark:text-[#2AD693]',
  },
  announcement: {
    label: 'إعلان',
    icon: Megaphone,
    badgeClass: 'bg-[#B78428]/18 text-[#996B1D] dark:bg-[#E3BF73]/22 dark:text-[#E3BF73]',
  },
  task: {
    label: 'مهمة',
    icon: CheckSquare,
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:bg-sky-400/20 dark:text-sky-300',
  },
  dua: {
    label: 'دعاء',
    icon: HeartHandshake,
    badgeClass: 'bg-emerald-500/15 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-200',
  },
};

export const TeamChatPanel: React.FC<TeamChatPanelProps> = ({
  user,
  isOwnerAdmin,
  mySupervisorRecord,
  supervisorsRoster = [],
  invitesList = [],
  preferredChannelId,
}) => {
  const [channels, setChannels] = useState<SupervisorChannel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string>('');
  const [messages, setMessages] = useState<SupervisorMessage[]>([]);
  const [draftText, setDraftText] = useState('');
  const [messageType, setMessageType] = useState<SupervisorMessageType>('text');
  const [urgentMode, setUrgentMode] = useState(true);
  const [sending, setSending] = useState(false);

  // Search & filter inside active conversation
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<MessageFilterId>('all');
  const [showTemplates, setShowTemplates] = useState(false);

  // Reply, edit, reactions, copy, inline delete confirmation
  const [replyTarget, setReplyTarget] = useState<SupervisorMessage | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [reactionPickerForId, setReactionPickerForId] = useState<string | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState<string | null>(null);
  const [confirmDeleteChannelId, setConfirmDeleteChannelId] = useState<string | null>(null);

  // Group builder & channel controls
  const [showGroupBuilder, setShowGroupBuilder] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [selectedGroupUids, setSelectedGroupUids] = useState<string[]>([]);
  const [creatingGroup, setCreatingGroup] = useState(false);

  // Banner editor
  const [showBannerEditor, setShowBannerEditor] = useState(false);
  const [bannerDraft, setBannerDraft] = useState('');
  const [savingControl, setSavingControl] = useState(false);

  // Owner group member manager
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [memberDraftUids, setMemberDraftUids] = useState<string[]>([]);

  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Effective owner-granted chat permissions
  const perms = mySupervisorRecord?.permissions;
  const canMessageTeam = isOwnerAdmin || perms?.canMessageTeam !== false;
  const canCreateGroups = isOwnerAdmin || Boolean(perms?.canCreateGroups);
  const canPinMessages = isOwnerAdmin || Boolean(perms?.canPinMessages);
  const canDeleteMessages = isOwnerAdmin || Boolean(perms?.canDeleteMessages);
  const canLockChannels = isOwnerAdmin || Boolean(perms?.canLockChannels);
  const canSendAnnouncements = isOwnerAdmin || Boolean(perms?.canSendAnnouncements);

  useEffect(() => {
    if (!user.uid) return;
    if (isOwnerAdmin) {
      ensureTeamAllChannel(user.uid).catch(() => {});
    }
    const unsub = subscribeSupervisorChannels({
      uid: user.uid,
      isOwner: isOwnerAdmin,
      onData: (list) => {
        setChannels(list);
        setActiveChannelId((prev) => {
          if (preferredChannelId && list.some((c) => c.id === preferredChannelId)) {
            return preferredChannelId;
          }
          if (prev && list.some((c) => c.id === prev)) return prev;
          return list[0]?.id ?? '';
        });
      },
    });
    return () => unsub();
  }, [user.uid, isOwnerAdmin, preferredChannelId]);

  useEffect(() => {
    if (preferredChannelId && channels.some((c) => c.id === preferredChannelId)) {
      setActiveChannelId(preferredChannelId);
    }
  }, [preferredChannelId, channels]);

  useEffect(() => {
    setReplyTarget(null);
    setEditingMessageId(null);
    setReactionPickerForId(null);
    setConfirmDeleteMsgId(null);
    setShowBannerEditor(false);
    setShowMembersModal(false);
    if (!activeChannelId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeChannelMessages(activeChannelId, (list) => {
      setMessages(list);
      window.setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 60);
    });
    return () => unsub();
  }, [activeChannelId]);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) ?? null,
    [channels, activeChannelId]
  );

  // Linked supervisors eligible for 1-on-1 DMs & group selection
  const linkedSupervisors = useMemo(() => {
    const map = new Map<string, { uid: string; name: string; roleTitle: string; isActive: boolean }>();
    for (const sup of supervisorsRoster) {
      map.set(sup.uid, {
        uid: sup.uid,
        name: sup.name,
        roleTitle: sup.roleTitle,
        isActive: sup.isActive,
      });
    }
    for (const inv of invitesList) {
      if (inv.linkedUid && !map.has(inv.linkedUid)) {
        map.set(inv.linkedUid, {
          uid: inv.linkedUid,
          name: inv.name,
          roleTitle: inv.roleTitle,
          isActive: inv.isActive,
        });
      }
    }
    return Array.from(map.values()).filter((s) => s.uid !== user.uid);
  }, [supervisorsRoster, invitesList, user.uid]);

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((msg) => {
      if (typeFilter === 'urgent' && msg.priority !== 'urgent') return false;
      if (
        (typeFilter === 'task' || typeFilter === 'announcement' || typeFilter === 'dua') &&
        msg.messageType !== typeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        msg.text.toLowerCase().includes(q) ||
        msg.senderName.toLowerCase().includes(q) ||
        msg.senderRole.toLowerCase().includes(q)
      );
    });
  }, [messages, searchQuery, typeFilter]);

  const senderName = isOwnerAdmin
    ? 'المالك'
    : mySupervisorRecord?.name || user.displayName || 'مشرف';
  const senderRole = isOwnerAdmin
    ? 'المالك'
    : mySupervisorRecord?.roleTitle || 'مشرف';
  const isOwnerEmail = user.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL;
  const senderLabelRole = isOwnerEmail || isOwnerAdmin ? 'المالك' : senderRole;

  const isLockedForMe = Boolean(activeChannel?.isLocked) && !isOwnerAdmin && !canLockChannels;
  const composerDisabled = !canMessageTeam || isLockedForMe;

  const showTempNotice = (text: string, isError = false) => {
    setNotice({ text, isError });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  };

  const handleOpenDirectChat = async (sup: { uid: string; name: string; roleTitle: string }) => {
    if (!isOwnerAdmin) return;
    try {
      const ch = await createOrGetDirectSupervisorChannel({
        ownerUid: user.uid,
        supervisorUid: sup.uid,
        supervisorName: sup.name,
        supervisorRoleTitle: sup.roleTitle,
      });
      setActiveChannelId(ch.id);
    } catch {
      showTempNotice('تعذر فتح المحادثة الخاصة حالياً.', true);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateGroups || !groupTitle.trim()) return;
    setCreatingGroup(true);
    try {
      const ch = await createSupervisorGroupChannel({
        ownerUid: user.uid,
        title: groupTitle,
        description: groupDesc,
        memberUids: selectedGroupUids,
      });
      setGroupTitle('');
      setGroupDesc('');
      setSelectedGroupUids([]);
      setShowGroupBuilder(false);
      setActiveChannelId(ch.id);
      showTempNotice('تم إنشاء مجموعة العمل بنجاح.');
    } catch {
      showTempNotice('تعذر إنشاء المجموعة. تأكد من صلاحية إنشاء المجموعات.', true);
    } finally {
      setCreatingGroup(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChannel || !draftText.trim() || sending || composerDisabled) return;
    setSending(true);
    try {
      const idToken = await user.getIdToken();
      const effectiveType: SupervisorMessageType =
        messageType === 'announcement' && !canSendAnnouncements ? 'text' : messageType;
      const effectivePriority: 'normal' | 'urgent' =
        effectiveType === 'announcement' ? 'urgent' : urgentMode ? 'urgent' : 'normal';

      await sendSupervisorMessage({
        channel: activeChannel,
        senderUid: user.uid,
        senderName,
        senderRole,
        text: draftText,
        priority: effectivePriority,
        messageType: effectiveType,
        replyTo: replyTarget
          ? {
              id: replyTarget.id,
              text: replyTarget.text,
              senderName: replyTarget.senderName,
            }
          : null,
        idToken,
      });
      setDraftText('');
      setReplyTarget(null);
      setMessageType('text');
      setShowTemplates(false);
    } catch {
      showTempNotice('تعذر إرسال الرسالة. تأكد من حالة القناة وصلاحياتك.', true);
    } finally {
      setSending(false);
    }
  };

  const handleToggleLock = async () => {
    if (!activeChannel || !canLockChannels || savingControl) return;
    setSavingControl(true);
    try {
      const nextLocked = !activeChannel.isLocked;
      await updateSupervisorChannelControls({
        channelId: activeChannel.id,
        isLocked: nextLocked,
      });
      showTempNotice(
        nextLocked
          ? 'تم قفل الكتابة في القناة وتحويلها لوضع القراءة والإعلانات فقط.'
          : 'تم فتح الكتابة في القناة لجميع الأعضاء المصرح لهم.'
      );
    } catch {
      showTempNotice('تعذر تغيير حالة قفل القناة.', true);
    } finally {
      setSavingControl(false);
    }
  };

  const handlePinMessage = async (msg: SupervisorMessage) => {
    if (!activeChannel || !canPinMessages || savingControl) return;
    setSavingControl(true);
    try {
      const isAlreadyPinned = activeChannel.pinnedMessageId === msg.id;
      await updateSupervisorChannelControls({
        channelId: activeChannel.id,
        pinnedMessageId: isAlreadyPinned ? '' : msg.id,
        pinnedMessageText: isAlreadyPinned ? '' : msg.text.slice(0, 280),
        pinnedMessageBy: isAlreadyPinned ? '' : senderName,
      });
      showTempNotice(isAlreadyPinned ? 'تم إلغاء تثبيت الرسالة.' : 'تم تثبيت الرسالة أعلى المحادثة.');
    } catch {
      showTempNotice('تعذر تحديث الرسالة المثبتة.', true);
    } finally {
      setSavingControl(false);
    }
  };

  const handleUnpinBanner = async () => {
    if (!activeChannel || !canPinMessages || savingControl) return;
    setSavingControl(true);
    try {
      await updateSupervisorChannelControls({
        channelId: activeChannel.id,
        pinnedMessageId: '',
        pinnedMessageText: '',
        pinnedMessageBy: '',
      });
      showTempNotice('تم إلغاء تثبيت الرسالة.');
    } catch {
      showTempNotice('تعذر إلغاء التثبيت.', true);
    } finally {
      setSavingControl(false);
    }
  };

  const handleSaveAnnouncementBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChannel || !canPinMessages || savingControl) return;
    setSavingControl(true);
    try {
      await updateSupervisorChannelControls({
        channelId: activeChannel.id,
        announcementBanner: bannerDraft.trim().slice(0, 300),
      });
      setShowBannerEditor(false);
      showTempNotice(
        bannerDraft.trim() ? 'تم تحديث شريط الإعلان أعلى القناة.' : 'تم إزالة شريط الإعلان.'
      );
    } catch {
      showTempNotice('تعذر حفظ شريط الإعلان.', true);
    } finally {
      setSavingControl(false);
    }
  };

  const handleSaveMembers = async () => {
    if (!activeChannel || !isOwnerAdmin || savingControl) return;
    setSavingControl(true);
    try {
      const merged = Array.from(new Set([user.uid, ...memberDraftUids]));
      await updateSupervisorChannelControls({
        channelId: activeChannel.id,
        memberUids: merged,
      });
      setShowMembersModal(false);
      showTempNotice('تم تحديث أعضاء المجموعة بنجاح.');
    } catch {
      showTempNotice('تعذر تحديث أعضاء المجموعة.', true);
    } finally {
      setSavingControl(false);
    }
  };

  const handleSaveEditMessage = async (msg: SupervisorMessage) => {
    if (!activeChannel || !editingText.trim()) return;
    try {
      await editSupervisorMessage({
        channelId: activeChannel.id,
        messageId: msg.id,
        text: editingText,
      });
      setEditingMessageId(null);
      setEditingText('');
      showTempNotice('تم تعديل الرسالة بنجاح.');
    } catch {
      showTempNotice('تعذر تعديل الرسالة.', true);
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!activeChannel) return;
    try {
      await deleteSupervisorMessage({ channelId: activeChannel.id, messageId: msgId });
      setConfirmDeleteMsgId(null);
      showTempNotice('تم حذف الرسالة.');
    } catch {
      showTempNotice('تعذر حذف الرسالة.', true);
    }
  };

  const handleToggleReaction = async (msg: SupervisorMessage, emoji: string) => {
    if (!activeChannel) return;
    setReactionPickerForId(null);
    try {
      await toggleSupervisorMessageReaction({
        channelId: activeChannel.id,
        message: msg,
        emoji,
        uid: user.uid,
      });
    } catch {
      showTempNotice('تعذر إضافة التفاعل.', true);
    }
  };

  const handleCopyMessage = async (msg: SupervisorMessage) => {
    const ok = await copyTextToClipboard(msg.text);
    if (ok) {
      setCopiedMessageId(msg.id);
      window.setTimeout(() => {
        setCopiedMessageId((curr) => (curr === msg.id ? null : curr));
      }, 1800);
    }
  };

  const handleDeleteChannelConfirm = async (channelId: string) => {
    try {
      await deleteSupervisorChannel(channelId);
      setConfirmDeleteChannelId(null);
      showTempNotice('تم حذف القناة.');
    } catch {
      showTempNotice('تعذر حذف القناة.', true);
    }
  };

  const formatMsgTime = (ms: number) => {
    if (!ms || ms <= 0) return '';
    try {
      return new Date(ms).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const activePermissionBadges = [
    canPinMessages ? 'تثبيت' : null,
    canLockChannels ? 'قفل القنوات' : null,
    canDeleteMessages ? 'حذف' : null,
    canCreateGroups ? 'إنشاء مجموعات' : null,
    canSendAnnouncements ? 'إعلانات' : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-4">
      {notice && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            notice.isError
              ? 'border-red-300 dark:border-red-800/60 bg-red-50/90 dark:bg-red-950/30 text-red-700 dark:text-red-300'
              : 'border-[#0B5D47]/30 dark:border-[#2AD693]/35 bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Owner DM Quick Launch & Authorized Group Builder */}
      {(isOwnerAdmin || canCreateGroups) && (
        <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              <Lock className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
              <span>
                {isOwnerAdmin
                  ? 'التحكم الكامل في محادثات ومجموعات المشرفين'
                  : 'إنشاء وإدارة مجموعات التنسيق المصرح لك بها'}
              </span>
            </div>
            {canCreateGroups && (
              <button
                type="button"
                onClick={() => setShowGroupBuilder((v) => !v)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:text-[#06110D] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                {showGroupBuilder ? (
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{showGroupBuilder ? 'إغلاق' : 'إنشاء مجموعة جديدة'}</span>
              </button>
            )}
          </div>

          {isOwnerAdmin && linkedSupervisors.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] ml-1">
                رسالة خاصة لـ:
              </span>
              {linkedSupervisors.map((sup) => (
                <button
                  key={sup.uid}
                  type="button"
                  onClick={() => handleOpenDirectChat(sup)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1.5 hover:border-[#0B5D47]"
                >
                  <UserCheck className="w-3 h-3" aria-hidden="true" />
                  <span>{sup.name}</span>
                  <span className="opacity-70">({sup.roleTitle})</span>
                </button>
              ))}
            </div>
          )}

          {showGroupBuilder && canCreateGroups && (
            <form
              onSubmit={handleCreateGroup}
              className="rounded-xl border border-[#D4AF5A]/45 bg-white dark:bg-[#0D1E18] p-3.5 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                    اسم المجموعة *
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    required
                    value={groupTitle}
                    onChange={(e) => setGroupTitle(e.target.value)}
                    placeholder="مثال: فريق المحتوى والفيديوهات"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                    وصف قصير
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={groupDesc}
                    onChange={(e) => setGroupDesc(e.target.value)}
                    placeholder="مثال: متابعة المنشورات اليومية"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                  />
                </div>
              </div>

              {linkedSupervisors.length > 0 && (
                <div>
                  <span className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1.5">
                    اختر المشرفين المشاركين في المجموعة:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {linkedSupervisors.map((sup) => {
                      const picked = selectedGroupUids.includes(sup.uid);
                      return (
                        <button
                          key={sup.uid}
                          type="button"
                          onClick={() =>
                            setSelectedGroupUids((prev) =>
                              picked ? prev.filter((id) => id !== sup.uid) : [...prev, sup.uid]
                            )
                          }
                          className={`min-h-[34px] px-3 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 ${
                            picked
                              ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                              : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#0E1D17] dark:text-[#EDF5F1]'
                          }`}
                        >
                          {picked && <Check className="w-3 h-3" aria-hidden="true" />}
                          <span>{sup.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={creatingGroup || !groupTitle.trim()}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#B78428] hover:bg-[#996B1D] dark:bg-[#E3BF73] dark:text-[#06110D] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>{creatingGroup ? 'جاري إنشاء المجموعة...' : 'تأكيد إنشاء المجموعة'}</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* Main Split Chat Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Channels Sidebar */}
        <aside className="lg:col-span-4 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-3 space-y-2 max-h-[580px] overflow-y-auto">
          <div className="flex items-center justify-between px-1 pb-1 border-b border-[#D8E3DC]/70 dark:border-[#1A332A]">
            <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              القنوات والمحادثات ({toArabicIndicDigits(channels.length)})
            </span>
            <span className="text-[10px] font-semibold text-[#B78428] dark:text-[#E3BF73]">
              مشفّرة للفريق
            </span>
          </div>

          {channels.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#C4D4CA] dark:border-[#254439] p-5 text-center text-xs text-[#495E55] dark:text-[#93ACA1]">
              لا توجد قنوات حالياً. أضف مشرفاً أو أنشئ مجموعة أو محادثة خاصة لبدء التواصل الفوري.
            </div>
          ) : (
            channels.map((ch) => {
              const selected = ch.id === activeChannelId;
              const isConfirmingDel = confirmDeleteChannelId === ch.id;
              return (
                <div
                  key={ch.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    selected
                      ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987]/18 dark:border-[#1EC987] dark:text-[#EDF5F1]'
                      : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#0E1D17] dark:text-[#EDF5F1]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveChannelId(ch.id)}
                      className="flex-1 text-right min-w-0"
                    >
                      <div className="flex items-center gap-1.5">
                        {ch.type === 'direct' ? (
                          <Lock className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
                        ) : (
                          <Users className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
                        )}
                        <span className="text-xs font-bold truncate">{ch.title}</span>
                        {ch.isLocked && (
                          <Lock
                            className={`w-3 h-3 shrink-0 ${
                              selected ? 'text-amber-300' : 'text-amber-600 dark:text-amber-400'
                            }`}
                            aria-label="مقفلة"
                          />
                        )}
                        {ch.pinnedMessageText && (
                          <Pin
                            className={`w-3 h-3 shrink-0 ${
                              selected ? 'text-emerald-200' : 'text-[#0B5D47] dark:text-[#2AD693]'
                            }`}
                            aria-label="توجد رسالة مثبتة"
                          />
                        )}
                      </div>
                      <p
                        className={`text-[11px] mt-1 truncate ${
                          selected
                            ? 'text-white/80 dark:text-[#BFD3CB]'
                            : 'text-[#495E55] dark:text-[#93ACA1]'
                        }`}
                      >
                        {ch.lastMessageText
                          ? `${ch.lastMessageSenderName}: ${ch.lastMessageText}`
                          : ch.description || 'لا توجد رسائل بعد'}
                      </p>
                    </button>

                    {isOwnerAdmin && ch.id !== 'team_all' && (
                      <div className="flex items-center gap-1 shrink-0">
                        {isConfirmingDel ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeleteChannelConfirm(ch.id)}
                              className="px-2 py-1 rounded-md bg-red-600 text-white text-[10px] font-bold"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteChannelId(null)}
                              className="px-1.5 py-1 rounded-md bg-black/15 text-[10px]"
                            >
                              إلغاء
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteChannelId(ch.id)}
                            aria-label="حذف القناة"
                            className={`p-1.5 rounded-lg ${
                              selected
                                ? 'text-white/80 hover:bg-white/15'
                                : 'text-red-600 dark:text-red-400 hover:bg-red-500/10'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </aside>

        {/* Active Conversation Thread */}
        <div className="lg:col-span-8 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] flex flex-col min-h-[500px] max-h-[680px] overflow-hidden">
          {activeChannel ? (
            <>
              {/* Thread Header + Channel Controls */}
              <div className="px-4 py-3 border-b border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {activeChannel.type === 'direct' ? (
                        <Lock className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
                      ) : (
                        <Users className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                      )}
                      <h4 className="font-bold text-sm text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                        {activeChannel.title}
                      </h4>
                      {activeChannel.isLocked && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>مقفلة للإعلان</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1] truncate">
                      {activeChannel.isTeamWide
                        ? 'متاح لجميع المشرفين المفعّلين والمالك'
                        : activeChannel.type === 'direct'
                        ? 'محادثة خاصة ١ إلى ١ بين المالك والمشرف'
                        : `مجموعة مخصصة (${toArabicIndicDigits(activeChannel.memberUids.length)} أعضاء)`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {canPinMessages && (
                      <button
                        type="button"
                        onClick={() => {
                          setBannerDraft(activeChannel.announcementBanner || '');
                          setShowBannerEditor((v) => !v);
                        }}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D] text-[11px] font-bold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1 hover:border-[#B78428]"
                        title="شريط إعلان القناة"
                      >
                        <Megaphone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>إعلان القناة</span>
                      </button>
                    )}

                    {canLockChannels && (
                      <button
                        type="button"
                        disabled={savingControl}
                        onClick={handleToggleLock}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-60 ${
                          activeChannel.isLocked
                            ? 'border-[#0B5D47]/40 bg-[#0B5D47]/10 text-[#0B5D47] dark:text-[#2AD693]'
                            : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {activeChannel.isLocked ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>فتح الكتابة</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>قفل الكتابة</span>
                          </>
                        )}
                      </button>
                    )}

                    {isOwnerAdmin && activeChannel.type === 'group' && !activeChannel.isTeamWide && (
                      <button
                        type="button"
                        onClick={() => {
                          setMemberDraftUids(activeChannel.memberUids);
                          setShowMembersModal((v) => !v);
                        }}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D] text-[11px] font-bold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1"
                      >
                        <UserCog className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>الأعضاء</span>
                      </button>
                    )}

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] text-[11px] font-bold">
                      <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{senderLabelRole}</span>
                    </span>
                  </div>
                </div>

                {/* Search & Message Filter Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <div className="relative flex-1 min-w-[160px]">
                    <Search
                      className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-[#495E55] dark:text-[#93ACA1]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث داخل الرسائل..."
                      className="w-full min-h-[34px] pr-8 pl-3 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D] text-[11px] text-[#0E1D17] dark:text-[#EDF5F1]"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        { id: 'all', label: 'الكل' },
                        { id: 'urgent', label: 'عاجل' },
                        { id: 'announcement', label: 'إعلانات' },
                        { id: 'task', label: 'مهام' },
                        { id: 'dua', label: 'دعاء' },
                      ] as { id: MessageFilterId; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTypeFilter(f.id)}
                        className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-bold border transition-colors ${
                          typeFilter === f.id
                            ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                            : 'bg-[#F8FBF9] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Owner Group Member Management Drawer */}
                {showMembersModal && isOwnerAdmin && activeChannel.type === 'group' && (
                  <div className="rounded-xl border border-[#0B5D47]/35 bg-[#F2F6F4] dark:bg-[#06110D] p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                        تعديل أعضاء المجموعة ({toArabicIndicDigits(memberDraftUids.length)})
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowMembersModal(false)}
                        className="p-1 text-[#495E55] dark:text-[#93ACA1]"
                        aria-label="إغلاق"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {linkedSupervisors.length === 0 ? (
                      <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                        لا يوجد مشرفون مربوطون بعد.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {linkedSupervisors.map((sup) => {
                          const picked = memberDraftUids.includes(sup.uid);
                          return (
                            <button
                              key={sup.uid}
                              type="button"
                              onClick={() =>
                                setMemberDraftUids((prev) =>
                                  picked ? prev.filter((id) => id !== sup.uid) : [...prev, sup.uid]
                                )
                              }
                              className={`min-h-[34px] px-3 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 ${
                                picked
                                  ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                                  : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439] text-[#0E1D17] dark:text-[#EDF5F1]'
                              }`}
                            >
                              {picked && <Check className="w-3 h-3" aria-hidden="true" />}
                              <span>{sup.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={savingControl}
                      onClick={handleSaveMembers}
                      className="min-h-[36px] px-4 rounded-lg bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold disabled:opacity-60"
                    >
                      حفظ الأعضاء
                    </button>
                  </div>
                )}

                {/* Editable Announcement Banner */}
                {showBannerEditor && canPinMessages && (
                  <form
                    onSubmit={handleSaveAnnouncementBanner}
                    className="rounded-xl border border-[#D4AF5A]/50 bg-[#B78428]/8 p-2.5 flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      maxLength={300}
                      value={bannerDraft}
                      onChange={(e) => setBannerDraft(e.target.value)}
                      placeholder="اكتب نص شريط الإعلان الثابت أعلى القناة (اتركه فارغاً للإزالة)..."
                      className="flex-1 min-w-[200px] min-h-[38px] px-3 rounded-lg border border-[#D4AF5A]/45 bg-white dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                    />
                    <button
                      type="submit"
                      disabled={savingControl}
                      className="min-h-[38px] px-3.5 rounded-lg bg-[#B78428] dark:bg-[#E3BF73] text-white dark:text-[#06110D] text-xs font-bold"
                    >
                      حفظ
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowBannerEditor(false)}
                      className="min-h-[38px] px-2.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] text-xs text-[#495E55] dark:text-[#93ACA1]"
                    >
                      إلغاء
                    </button>
                  </form>
                )}

                {/* Active Announcement Banner Display */}
                {activeChannel.announcementBanner && !showBannerEditor && (
                  <div className="rounded-xl border border-[#D4AF5A]/45 bg-[#B78428]/12 dark:bg-[#E3BF73]/12 px-3 py-2 flex items-start gap-2 text-xs text-[#6E4D14] dark:text-[#F0D594]">
                    <Megaphone className="w-4 h-4 shrink-0 mt-0.5 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
                    <p className="flex-1 leading-relaxed font-semibold">
                      {activeChannel.announcementBanner}
                    </p>
                  </div>
                )}

                {/* Pinned Message Bar */}
                {activeChannel.pinnedMessageText && (
                  <div className="rounded-xl border border-[#0B5D47]/30 dark:border-[#1EC987]/35 bg-[#0B5D47]/8 dark:bg-[#1EC987]/10 px-3 py-2 flex items-start justify-between gap-2 text-xs">
                    <div className="flex items-start gap-2 min-w-0">
                      <Pin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-[#0B5D47] dark:text-[#2AD693] block">
                          رسالة مثبتة {activeChannel.pinnedMessageBy ? `بواسطة ${activeChannel.pinnedMessageBy}` : ''}
                        </span>
                        <p className="text-[11px] text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                          {activeChannel.pinnedMessageText}
                        </p>
                      </div>
                    </div>
                    {canPinMessages && (
                      <button
                        type="button"
                        onClick={handleUnpinBanner}
                        aria-label="إلغاء التثبيت"
                        className="p-1 rounded-lg text-[#495E55] hover:text-red-600 dark:text-[#93ACA1]"
                      >
                        <PinOff className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Messages Thread */}
              <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                {filteredMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#495E55] dark:text-[#93ACA1] py-10">
                    <MessageSquare className="w-8 h-8 opacity-40 mb-2" aria-hidden="true" />
                    <p>
                      {messages.length === 0
                        ? 'ابدأ المراسلة الآن — ستصل الرسائل فورياً مع تنبيه خارج التطبيق للأعضاء.'
                        : 'لا توجد رسائل مطابقة للبحث أو التصفية الحالية.'}
                    </p>
                  </div>
                ) : (
                  filteredMessages.map((msg) => {
                    const isMine = msg.senderUid === user.uid;
                    const isEditing = editingMessageId === msg.id;
                    const isPinned = activeChannel.pinnedMessageId === msg.id;
                    const typeMeta = MESSAGE_TYPE_META[msg.messageType || 'text'];
                    const TypeIcon = typeMeta.icon;
                    const canEditMsg = isMine || isOwnerAdmin;
                    const canDeleteMsg = isMine || isOwnerAdmin || canDeleteMessages;
                    const reactionEntries = Object.entries(msg.reactions ?? {}).filter(
                      ([, users]) => Array.isArray(users) && users.length > 0
                    );

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-start' : 'items-end'}`}
                      >
                        <div
                          className={`max-w-[90%] sm:max-w-[82%] rounded-2xl px-3.5 py-2.5 space-y-1.5 border ${
                            msg.messageType === 'announcement'
                              ? 'bg-[#B78428]/14 dark:bg-[#E3BF73]/16 text-[#0E1D17] dark:text-[#EDF5F1] border-[#D4AF5A]/60'
                              : isMine
                              ? 'bg-[#0B5D47] text-white border-[#0B5D47] dark:bg-[#1EC987] dark:text-[#06110D] dark:border-[#1EC987]'
                              : 'bg-white dark:bg-[#0D1E18] text-[#0E1D17] dark:text-[#EDF5F1] border-[#D8E3DC] dark:border-[#254439]'
                          }`}
                        >
                          {/* Sender & Type Meta */}
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold">
                            <span className="opacity-90">
                              {msg.senderName} · {msg.senderRole}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {msg.messageType && msg.messageType !== 'text' && (
                                <span
                                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md ${
                                    isMine && msg.messageType !== 'announcement'
                                      ? 'bg-white/20 text-white dark:bg-black/15 dark:text-[#06110D]'
                                      : typeMeta.badgeClass
                                  }`}
                                >
                                  <TypeIcon className="w-2.5 h-2.5" aria-hidden="true" />
                                  <span>{typeMeta.label}</span>
                                </span>
                              )}
                              {msg.priority === 'urgent' && (
                                <span
                                  className={`inline-flex items-center gap-0.5 ${
                                    isMine && msg.messageType !== 'announcement'
                                      ? 'text-amber-200 dark:text-amber-900'
                                      : 'text-amber-600 dark:text-amber-300'
                                  }`}
                                >
                                  <BellRing className="w-3 h-3" aria-hidden="true" />
                                  <span>عاجل</span>
                                </span>
                              )}
                              {isPinned && (
                                <Pin className="w-3 h-3 opacity-85" aria-label="مثبتة" />
                              )}
                            </div>
                          </div>

                          {/* Quoted Reply Block */}
                          {msg.replyToText && (
                            <div
                              className={`rounded-lg px-2.5 py-1.5 border-r-2 text-[11px] leading-snug ${
                                isMine && msg.messageType !== 'announcement'
                                  ? 'bg-white/15 border-white/60 text-white/90 dark:bg-black/10 dark:border-[#06110D]/50 dark:text-[#06110D]'
                                  : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#0B5D47] dark:border-[#2AD693] text-[#495E55] dark:text-[#B9CFC6]'
                              }`}
                            >
                              <span className="font-bold block text-[10px] opacity-85">
                                رد على {msg.replyToSender || 'عضو'}
                              </span>
                              <span className="line-clamp-2">{msg.replyToText}</span>
                            </div>
                          )}

                          {/* Body or Inline Editor */}
                          {isEditing ? (
                            <div className="space-y-1.5 pt-1">
                              <textarea
                                rows={2}
                                maxLength={1500}
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                className="w-full rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] px-2.5 py-1.5 text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditMessage(msg)}
                                  className="px-2.5 py-1 rounded-md bg-[#B78428] text-white text-[10px] font-bold"
                                >
                                  حفظ التعديل
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMessageId(null);
                                    setEditingText('');
                                  }}
                                  className="px-2 py-1 rounded-md bg-black/15 text-[10px] font-semibold"
                                >
                                  إلغاء
                                </button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line break-words">
                              {msg.text}
                            </p>
                          )}

                          {/* Timestamp & Edited Flag */}
                          <div className="flex items-center justify-between gap-2 text-[10px] opacity-75">
                            <span className="tabular-nums">
                              {formatMsgTime(msg.createdAtMs)}
                              {msg.editedAtMs ? ' · معدّلة' : ''}
                            </span>
                          </div>

                          {/* Existing Reactions Row */}
                          {reactionEntries.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 pt-0.5">
                              {reactionEntries.map(([emoji, uids]) => {
                                const reacted = uids.includes(user.uid);
                                return (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => handleToggleReaction(msg, emoji)}
                                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] border ${
                                      reacted
                                        ? 'border-[#D4AF5A] bg-[#B78428]/25 font-bold'
                                        : 'border-black/10 dark:border-white/15 bg-black/5 dark:bg-white/10'
                                    }`}
                                  >
                                    <span>{emoji}</span>
                                    <span className="text-[10px] tabular-nums">{toArabicIndicDigits(uids.length)}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Compact Action Bar Below Bubble */}
                        <div className="flex flex-wrap items-center gap-1 mt-1 px-1 text-[#495E55] dark:text-[#93ACA1]">
                          <button
                            type="button"
                            onClick={() => setReplyTarget(msg)}
                            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center gap-0.5 text-[10px]"
                            title="رد"
                          >
                            <Reply className="w-3 h-3" aria-hidden="true" />
                            <span>رد</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setReactionPickerForId((curr) => (curr === msg.id ? null : msg.id))
                            }
                            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center gap-0.5 text-[10px]"
                            title="تفاعل"
                          >
                            <SmilePlus className="w-3 h-3" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg)}
                            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center gap-0.5 text-[10px]"
                            title="نسخ"
                          >
                            {copiedMessageId === msg.id ? (
                              <Check className="w-3 h-3 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3 h-3" aria-hidden="true" />
                            )}
                          </button>

                          {canPinMessages && (
                            <button
                              type="button"
                              onClick={() => handlePinMessage(msg)}
                              className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center gap-0.5 text-[10px]"
                              title={isPinned ? 'إلغاء التثبيت' : 'تثبيت الرسالة'}
                            >
                              {isPinned ? (
                                <PinOff className="w-3 h-3 text-[#B78428]" aria-hidden="true" />
                              ) : (
                                <Pin className="w-3 h-3" aria-hidden="true" />
                              )}
                            </button>
                          )}

                          {canEditMsg && !isEditing && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMessageId(msg.id);
                                setEditingText(msg.text);
                              }}
                              className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 inline-flex items-center gap-0.5 text-[10px]"
                              title="تعديل"
                            >
                              <Edit3 className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}

                          {canDeleteMsg &&
                            (confirmDeleteMsgId === msg.id ? (
                              <span className="inline-flex items-center gap-1 text-[10px]">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(msg.id)}
                                  className="px-1.5 py-0.5 rounded bg-red-600 text-white font-bold"
                                >
                                  حذف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteMsgId(null)}
                                  className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10"
                                >
                                  إلغاء
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMsgId(msg.id)}
                                className="p-1 rounded-md hover:bg-red-500/10 text-red-600 dark:text-red-400 inline-flex items-center"
                                title="حذف الرسالة"
                              >
                                <Trash2 className="w-3 h-3" aria-hidden="true" />
                              </button>
                            ))}

                          {reactionPickerForId === msg.id && (
                            <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] px-1.5 py-0.5 shadow-sm">
                              {REACTION_EMOJIS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => handleToggleReaction(msg, emoji)}
                                  className="w-6 h-6 rounded hover:bg-[#F2F6F4] dark:hover:bg-[#1A332A] text-sm flex items-center justify-center"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer Area */}
              <form
                onSubmit={handleSend}
                className="p-3 border-t border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] space-y-2"
              >
                {/* Supervisor Effective Permissions Strip (subtle) */}
                {!isOwnerAdmin && activePermissionBadges.length > 0 && (
                  <div className="text-[10px] text-[#495E55] dark:text-[#93ACA1]">
                    صلاحياتك في الدردشة: {activePermissionBadges.join(' · ')}
                  </div>
                )}

                {/* Locked / Restricted Notice */}
                {composerDisabled && (
                  <div className="rounded-xl border border-amber-400/45 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-200 flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {!canMessageTeam
                        ? 'تم إيقاف صلاحية الإرسال في الدردشة لحسابك من قِبل المالك.'
                        : 'هذه القناة مقفلة حالياً لوضع الإعلانات والقراءة فقط من قِبل الإدارة.'}
                    </span>
                  </div>
                )}

                {/* Reply Preview */}
                {replyTarget && (
                  <div className="rounded-lg border border-[#0B5D47]/30 bg-[#0B5D47]/8 dark:bg-[#1EC987]/10 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <span className="font-bold text-[#0B5D47] dark:text-[#2AD693] block">
                        الرد على: {replyTarget.senderName}
                      </span>
                      <p className="text-[#495E55] dark:text-[#BFD3CB] truncate">
                        {replyTarget.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyTarget(null)}
                      aria-label="إلغاء الرد"
                      className="p-1 text-[#495E55] dark:text-[#93ACA1]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Quick Templates Row */}
                {showTemplates && !composerDisabled && (
                  <div className="flex flex-wrap gap-1.5 pb-0.5">
                    {QUICK_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => {
                          setDraftText(tpl.text);
                          setMessageType(tpl.type);
                          setShowTemplates(false);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D] text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693] hover:border-[#0B5D47]"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Message Type & Urgent Controls */}
                {!composerDisabled && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      {(['text', 'task', 'dua', ...(canSendAnnouncements ? ['announcement'] : [])] as SupervisorMessageType[]).map(
                        (t) => {
                          const meta = MESSAGE_TYPE_META[t];
                          const Icon = meta.icon;
                          const active = messageType === t;
                          return (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setMessageType(t)}
                              className={`min-h-[28px] px-2.5 rounded-lg border text-[10px] font-bold inline-flex items-center gap-1 ${
                                active
                                  ? t === 'announcement'
                                    ? 'bg-[#B78428] border-[#B78428] text-white dark:bg-[#E3BF73] dark:text-[#06110D]'
                                    : 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                                  : 'bg-[#F8FBF9] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1]'
                              }`}
                            >
                              <Icon className="w-3 h-3" aria-hidden="true" />
                              <span>{meta.label}</span>
                            </button>
                          );
                        }
                      )}
                      <button
                        type="button"
                        onClick={() => setShowTemplates((v) => !v)}
                        className="min-h-[28px] px-2.5 rounded-lg border border-[#D4AF5A]/45 bg-[#B78428]/10 text-[#B78428] dark:text-[#E3BF73] text-[10px] font-bold inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        <span>قوالب جاهزة</span>
                      </button>
                    </div>

                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={urgentMode || messageType === 'announcement'}
                        disabled={messageType === 'announcement'}
                        onChange={(e) => setUrgentMode(e.target.checked)}
                        className="rounded accent-[#B78428]"
                      />
                      <span>إشعار فوري خارج التطبيق</span>
                    </label>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={1500}
                    disabled={composerDisabled}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={
                      composerDisabled
                        ? 'الكتابة غير متاحة حالياً...'
                        : messageType === 'announcement'
                        ? 'اكتب الإعلان العاجل للمشرفين...'
                        : messageType === 'task'
                        ? 'اكتب تفاصيل المهمة أو التكليف...'
                        : 'اكتب رسالتك هنا للمشرفين أو المالك...'
                    }
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draftText.trim() || composerDisabled}
                    className="min-h-[44px] px-4 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:text-[#06110D] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{sending ? '...' : 'إرسال'}</span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-xs text-[#495E55] dark:text-[#93ACA1]">
              اختر محادثة أو مجموعة من القائمة لبدء التواصل.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
