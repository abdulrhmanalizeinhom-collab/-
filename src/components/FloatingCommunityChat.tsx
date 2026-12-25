import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  Ban,
  Check,
  CheckCheck,
  CheckSquare,
  Copy,
  Edit3,
  Globe,
  GripVertical,
  HeartHandshake,
  Info,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  Pin,
  PinOff,
  Plus,
  Reply,
  Search,
  Send,
  ShieldCheck,
  SmilePlus,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { OWNER_ANALYTICS_EMAIL } from '../services/firestoreSync';
import {
  CommunityMessage,
  CommunityMessageType,
  CommunitySenderRole,
  CommunitySpace,
  CommunitySpaceType,
  MemberProfile,
  addMemberToSpace,
  createCommunitySpace,
  deleteCommunityMessage,
  deleteCommunitySpace,
  editCommunityMessage,
  ensureMyMemberProfile,
  lookupMemberByNumber,
  removeMemberFromSpace,
  sendCommunityMessage,
  subscribeCommunitySpaces,
  subscribeSpaceMessages,
  toggleCommunityReaction,
  updateCommunitySpaceControls,
  updateMyMemberDisplayName,
} from '../services/communityChat';
import { copyTextToClipboard } from '../utils/publicAppUrl';
import { toArabicIndicDigits } from '../data/quranData';
import { useDraggableFloatingButton } from '../hooks/useDraggableFloatingButton';

interface FloatingCommunityChatProps {
  user: User | null;
  onSignIn: () => Promise<void>;
  preferredName?: string;
  raised?: boolean;
  externalOpenRequest?: { spaceId?: string; nonce: number } | null;
  hidden?: boolean;
  floatingLocked?: boolean;
  allowCreateSpace?: boolean;
  ownerNotice?: string;
}

type ListFilter = 'all' | 'group' | 'channel' | 'mine';

const REACTION_EMOJIS = ['👍', '❤️', '🤲', '✅', '🔥'];

const QUICK_TEMPLATES: { label: string; text: string; type: CommunityMessageType }[] = [
  { label: 'السلام عليكم', text: 'السلام عليكم ورحمة الله وبركاته، حيّاكم الله جميعاً.', type: 'text' },
  { label: 'جزاكم الله خيراً', text: 'جزاكم الله خيراً وبارك في جهودكم وأوقاتكم.', type: 'text' },
  { label: 'تقبل الله طاعتكم', text: 'تقبل الله منا ومنكم صالح الأعمال والطاعات.', type: 'dua' },
  { label: 'تذكير بالأذكار', text: 'تذكير لطيف: لا تنسوا أذكار الصباح والمساء والاستغفار اليوم.', type: 'task' },
];

const MSG_TYPE_META: Record<CommunityMessageType, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  text: { label: 'رسالة', icon: MessageCircle },
  announcement: { label: 'إعلان', icon: Megaphone },
  task: { label: 'تذكير', icon: CheckSquare },
  dua: { label: 'دعاء', icon: HeartHandshake },
};

export const FloatingCommunityChat: React.FC<FloatingCommunityChatProps> = ({
  user,
  onSignIn,
  preferredName = '',
  raised = false,
  externalOpenRequest = null,
  hidden = false,
  floatingLocked = false,
  allowCreateSpace = true,
  ownerNotice = '',
}) => {
  const [open, setOpen] = useState(false);
  const fabDrag = useDraggableFloatingButton({
    storageId: 'community_chat',
    side: 'right',
    raised,
    locked: floatingLocked,
    buttonWidth: 148,
    buttonHeight: 54,
  });
  const [myProfile, setMyProfile] = useState<MemberProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [editingMyName, setEditingMyName] = useState(false);
  const [myNameDraft, setMyNameDraft] = useState('');

  const [spaces, setSpaces] = useState<CommunitySpace[]>([]);
  const [activeSpaceId, setActiveSpaceId] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [listFilter, setListFilter] = useState<ListFilter>('all');
  const [listSearch, setListSearch] = useState('');

  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [threadSearchOpen, setThreadSearchOpen] = useState(false);
  const [threadSearch, setThreadSearch] = useState('');

  const [draft, setDraft] = useState('');
  const [msgType, setMsgType] = useState<CommunityMessageType>('text');
  const [showTemplates, setShowTemplates] = useState(false);
  const [replyTarget, setReplyTarget] = useState<CommunityMessage | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingMsgText, setEditingMsgText] = useState('');
  const [reactionPickerId, setReactionPickerId] = useState<string | null>(null);
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Create Space Modal/Sheet state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newType, setNewType] = useState<CommunitySpaceType>('group');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newIsPublic, setNewIsPublic] = useState(true);
  const [lookupInput, setLookupInput] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [pendingMembers, setPendingMembers] = useState<MemberProfile[]>([]);
  const [creatingSpace, setCreatingSpace] = useState(false);

  // Space Info / Add Member by numeric ID drawer
  const [showSpaceInfo, setShowSpaceInfo] = useState(false);
  const [addNumInput, setAddNumInput] = useState('');
  const [addingMember, setAddingMember] = useState(false);
  const [confirmDeleteSpace, setConfirmDeleteSpace] = useState(false);

  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const isOwnerAdmin =
    Boolean(user?.emailVerified) && user?.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL;

  const showToast = (text: string, isError = false) => {
    setNotice({ text, isError });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  // Handle external open requests (e.g., from Home featured card or Owner moderation panel)
  useEffect(() => {
    if (!externalOpenRequest) return;
    setOpen(true);
    if (externalOpenRequest.spaceId) {
      setActiveSpaceId(externalOpenRequest.spaceId);
      setMobileShowThread(true);
    }
  }, [externalOpenRequest]);

  useEffect(() => {
    const onOpenEvent = (ev: Event) => {
      const detail = (ev as CustomEvent<{ spaceId?: string }>).detail;
      setOpen(true);
      if (detail?.spaceId) {
        setActiveSpaceId(detail.spaceId);
        setMobileShowThread(true);
      }
    };
    window.addEventListener('alhamdulillah:open-community-chat', onOpenEvent);
    return () => window.removeEventListener('alhamdulillah:open-community-chat', onOpenEvent);
  }, []);

  // Assign / load user's unique 6-digit numeric member ID when signed in & opened
  useEffect(() => {
    if (!user?.uid || !user.emailVerified) {
      setMyProfile(null);
      return;
    }
    if (!open && spaces.length === 0 && !externalOpenRequest) return;
    let active = true;
    setProfileLoading(true);
    ensureMyMemberProfile(user.uid, preferredName || user.displayName || 'عضو الحمدلله')
      .then((prof) => {
        if (active) setMyProfile(prof);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.uid, user?.emailVerified, open, preferredName, user?.displayName, externalOpenRequest, spaces.length]);

  // Subscribe to spaces when signed in & open
  useEffect(() => {
    if (!user?.uid || !user.emailVerified) {
      setSpaces([]);
      return;
    }
    const unsub = subscribeCommunitySpaces({
      uid: user.uid,
      isOwner: isOwnerAdmin,
      onData: (list) => {
        setSpaces(list);
        setActiveSpaceId((prev) => {
          if (prev && list.some((s) => s.id === prev)) return prev;
          return list[0]?.id ?? '';
        });
      },
    });
    return () => unsub();
  }, [user?.uid, user?.emailVerified, isOwnerAdmin]);

  // Subscribe to active space messages
  useEffect(() => {
    setReplyTarget(null);
    setEditingMsgId(null);
    setReactionPickerId(null);
    setConfirmDeleteMsgId(null);
    setConfirmDeleteSpace(false);
    setShowSpaceInfo(false);
    if (!activeSpaceId || !open || !user?.uid) {
      setMessages([]);
      return;
    }
    const unsub = subscribeSpaceMessages(activeSpaceId, (list) => {
      setMessages(list);
      window.setTimeout(() => {
        endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 60);
    });
    return () => unsub();
  }, [activeSpaceId, open, user?.uid]);

  const activeSpace = useMemo(
    () => spaces.find((s) => s.id === activeSpaceId) ?? null,
    [spaces, activeSpaceId]
  );

  const filteredSpaces = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return spaces.filter((s) => {
      if (listFilter === 'group' && s.type !== 'group') return false;
      if (listFilter === 'channel' && s.type !== 'channel') return false;
      if (listFilter === 'mine' && s.creatorUid !== user?.uid && !s.memberUids.includes(user?.uid || '')) {
        return false;
      }
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.creatorMemberNumber.includes(q) ||
        s.memberNumbers.some((n) => n.includes(q))
      );
    });
  }, [spaces, listFilter, listSearch, user?.uid]);

  const filteredMessages = useMemo(() => {
    const q = threadSearch.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.text.toLowerCase().includes(q) ||
        m.senderName.toLowerCase().includes(q) ||
        m.senderMemberNumber.includes(q)
    );
  }, [messages, threadSearch]);

  if (hidden) return null;

  const isCreator = Boolean(activeSpace && user && activeSpace.creatorUid === user.uid);
  const isMember = Boolean(activeSpace && user && activeSpace.memberUids.includes(user.uid));
  const mySenderRole: CommunitySenderRole = isOwnerAdmin
    ? 'owner'
    : isCreator
    ? 'creator'
    : 'member';
  const canPostHere = Boolean(
    activeSpace &&
      myProfile &&
      (isOwnerAdmin ||
        (!activeSpace.isSuspended &&
          (isCreator || (activeSpace.type === 'group' && !activeSpace.isLocked && isMember))))
  );
  const canManageSpace = Boolean(activeSpace && (isOwnerAdmin || isCreator));

  const formatTime = (ms: number) => {
    if (!ms || ms <= 0) return '';
    try {
      return new Date(ms).toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const handleLookupPendingMember = async () => {
    const num = lookupInput.replace(/[^\d]/g, '').slice(0, 6);
    if (num.length !== 6) {
      showToast('أدخل رقم عضوية صحيح مكون من ٦ أرقام.', true);
      return;
    }
    setLookupBusy(true);
    try {
      const found = await lookupMemberByNumber(num);
      if (!found) {
        showToast(`لم يتم العثور على عضو بالرقم #${num}.`, true);
        return;
      }
      if (found.uid === user?.uid || pendingMembers.some((m) => m.uid === found.uid)) {
        showToast('هذا العضو مضاف بالفعل.', true);
        return;
      }
      setPendingMembers((prev) => [...prev, found]);
      setLookupInput('');
    } catch {
      showToast('تعذر البحث عن الرقم حالياً.', true);
    } finally {
      setLookupBusy(false);
    }
  };

  const handleCreateSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myProfile || !newTitle.trim() || creatingSpace) return;
    setCreatingSpace(true);
    try {
      const created = await createCommunitySpace({
        creator: myProfile,
        type: newType,
        title: newTitle,
        description: newDesc,
        isPublic: newIsPublic,
        extraMembers: pendingMembers,
      });
      setNewTitle('');
      setNewDesc('');
      setPendingMembers([]);
      setLookupInput('');
      setShowCreateForm(false);
      setActiveSpaceId(created.id);
      setMobileShowThread(true);
      showToast(newType === 'channel' ? 'تم إنشاء القناة بنجاح!' : 'تم إنشاء الجروب بنجاح!');
    } catch {
      showToast('تعذر إنشاء المساحة حالياً. تأكد من الاتصال بالإنترنت.', true);
    } finally {
      setCreatingSpace(false);
    }
  };

  const handleAddMemberInActive = async () => {
    if (!activeSpace || !canManageSpace) return;
    const num = addNumInput.replace(/[^\d]/g, '').slice(0, 6);
    if (num.length !== 6) {
      showToast('أدخل رقم عضو مكون من ٦ أرقام فقط.', true);
      return;
    }
    setAddingMember(true);
    try {
      const found = await lookupMemberByNumber(num);
      if (!found) {
        showToast(`لا يوجد عضو بالرقم #${num}.`, true);
        return;
      }
      if (activeSpace.memberUids.includes(found.uid)) {
        showToast('العضو موجود بالفعل داخل المحادثة.', true);
        return;
      }
      await addMemberToSpace(activeSpace, found);
      setAddNumInput('');
      showToast(`تمت إضافة «${found.displayName}» (#${found.memberNumber}) بنجاح.`);
    } catch {
      showToast('تعذر إضافة العضو.', true);
    } finally {
      setAddingMember(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSpace || !myProfile || !draft.trim() || !canPostHere || sending) return;
    setSending(true);
    try {
      await sendCommunityMessage({
        space: activeSpace,
        sender: myProfile,
        senderRole: mySenderRole,
        text: draft,
        messageType: msgType,
        replyTo: replyTarget
          ? { id: replyTarget.id, text: replyTarget.text, senderName: replyTarget.senderName }
          : null,
      });
      setDraft('');
      setReplyTarget(null);
      setMsgType('text');
      setShowTemplates(false);
    } catch {
      showToast('تعذر إرسال الرسالة. تأكد من حالة القناة وصلاحياتك.', true);
    } finally {
      setSending(false);
    }
  };

  const handleCopy = async (text: string, id: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    }
  };

  const handleSaveMyName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myProfile || !myNameDraft.trim()) return;
    try {
      const updated = await updateMyMemberDisplayName(myProfile, myNameDraft);
      setMyProfile(updated);
      setEditingMyName(false);
      showToast('تم تحديث اسمك الظاهر في القنوات والمجموعات.');
    } catch {
      showToast('تعذر تحديث الاسم.', true);
    }
  };

  return (
    <>
      {/* Draggable Floating WhatsApp-Style Launch Button */}
      {!open && (
        <button
          ref={fabDrag.btnRef}
          type="button"
          style={fabDrag.style}
          {...fabDrag.bindDrag}
          onClick={fabDrag.wrapClick(() => setOpen(true))}
          aria-label="افتح الدردشة والقنوات والجروبات العائمة"
          title={floatingLocked ? 'الدردشة والقنوات والجروبات' : 'اضغط للفتح أو اسحب لتحريك الزر في أي مكان'}
          className={`z-40 h-13 sm:h-14 pr-2.5 pl-4 rounded-full border-2 border-[#D4AF5A] bg-[#075E54] hover:bg-[#0B7366] text-white shadow-xl select-none inline-flex items-center gap-1.5 ${
            fabDrag.isDragging ? 'scale-[1.06] shadow-2xl ring-2 ring-[#E7C97E]/70' : 'hover:scale-[1.03] active:scale-[0.97]'
          }`}
        >
          {!floatingLocked && (
            <GripVertical className="w-3.5 h-3.5 text-[#E7C97E]/75 shrink-0" aria-hidden="true" />
          )}
          <span className="relative flex items-center justify-center w-7 h-7 rounded-full bg-white/15 shrink-0">
            <MessageCircle className="w-4.5 h-4.5" aria-hidden="true" />
            <span className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-[#25D366] border border-[#075E54]" />
          </span>
          <span className="text-xs sm:text-sm font-bold whitespace-nowrap">الدردشة</span>
          {spaces.length > 0 && (
            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#25D366] text-[#052E16] text-[10px] font-extrabold inline-flex items-center justify-center tabular-nums">
              {toArabicIndicDigits(spaces.length)}
            </span>
          )}
        </button>
      )}

      {/* Floating WhatsApp-Style Organized Workspace */}
      {open && (
        <section
          aria-label="الدردشة العائمة والقنوات والمجموعات"
          dir="rtl"
          className="fixed inset-0 sm:inset-auto sm:right-6 sm:bottom-6 z-50 sm:w-[780px] sm:max-w-[95vw] sm:h-[620px] sm:max-h-[84vh] sm:rounded-3xl border border-[#D4AF5A]/55 bg-[#F0F2F5] dark:bg-[#0B1412] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Top WhatsApp Emerald Bar */}
          <header className="px-4 py-3 bg-[#075E54] dark:bg-[#0D2B24] text-white flex items-center justify-between gap-2 border-b border-[#D4AF5A]/35 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#25D366]/20 border border-[#D4AF5A]/50 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 text-[#E7C97E]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-amiri text-lg sm:text-xl font-bold leading-none truncate">
                  مجتمع الحمدلله · القنوات والجروبات
                </h2>
                <div className="flex items-center gap-2 mt-1 text-[11px] text-white/85">
                  {isOwnerAdmin && (
                    <span className="inline-flex items-center gap-0.5 text-[#F4D992] font-bold">
                      <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                      <span>إشراف المالك</span>
                    </span>
                  )}
                  {myProfile && (
                    <button
                      type="button"
                      onClick={() => void handleCopy(myProfile.memberNumber, 'mynum')}
                      className="inline-flex items-center gap-1 bg-white/15 hover:bg-white/25 px-2 py-0.5 rounded-md font-mono font-bold text-[10px]"
                      title="انسخ رقم عضويتك لإضافتك في المجموعات"
                    >
                      <span dir="ltr">#{myProfile.memberNumber}</span>
                      {copiedId === 'mynum' ? (
                        <Check className="w-3 h-3 text-[#25D366]" aria-hidden="true" />
                      ) : (
                        <Copy className="w-2.5 h-2.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                  {profileLoading && <span className="opacity-75">جاري التجهيز...</span>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {user && myProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setMyNameDraft(myProfile.displayName);
                    setEditingMyName((v) => !v);
                  }}
                  aria-label="تعديل الاسم"
                  title="تعديل اسمك الظاهر"
                  className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
                >
                  <Edit3 className="w-4 h-4 text-[#E7C97E]" aria-hidden="true" />
                </button>
              )}
              {user && myProfile && (allowCreateSpace || isOwnerAdmin) && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm((v) => !v);
                    setMobileShowThread(false);
                  }}
                  className="h-8 px-2.5 rounded-full bg-[#25D366] hover:bg-[#1EBE5B] text-[#052E16] text-xs font-extrabold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>جديد</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق الدردشة"
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </header>

          {ownerNotice && (
            <div className="px-4 py-1.5 bg-[#D4AF5A]/22 dark:bg-[#D4AF5A]/15 border-b border-[#D4AF5A]/40 text-[11px] font-bold text-[#6E4D12] dark:text-[#F5D996] shrink-0">
              {ownerNotice}
            </div>
          )}

          {notice && (
            <div
              className={`px-4 py-2 text-xs font-semibold shrink-0 border-b ${
                notice.isError
                  ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900'
                  : 'bg-[#E7F8EE] dark:bg-[#0D3326] text-[#075E54] dark:text-[#6EE7B7] border-[#25D366]/30'
              }`}
            >
              {notice.text}
            </div>
          )}

          {editingMyName && myProfile && (
            <form
              onSubmit={handleSaveMyName}
              className="px-4 py-2.5 bg-white dark:bg-[#10241E] border-b border-[#D8E3DC] dark:border-[#1E3B31] flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                maxLength={80}
                value={myNameDraft}
                onChange={(e) => setMyNameDraft(e.target.value)}
                placeholder="اسمك الظاهر في الدردشة..."
                className="flex-1 min-h-[38px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F4F7F5] dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
              />
              <button
                type="submit"
                className="min-h-[38px] px-3.5 rounded-xl bg-[#075E54] text-white text-xs font-bold"
              >
                حفظ
              </button>
            </form>
          )}

          {/* Sign-in Gate for Guests */}
          {!user || !user.emailVerified ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-[#FAF6EE] dark:bg-[#081914]">
              <div className="w-16 h-16 rounded-full bg-[#075E54]/12 border border-[#D4AF5A]/45 flex items-center justify-center">
                <MessageCircle className="w-8 h-8 text-[#075E54] dark:text-[#25D366]" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-sm">
                <h3 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#F4F7F5]">
                  دردشة المجتمع الخاصة والآمنة
                </h3>
                <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#A8C0B5] leading-relaxed">
                  سجّل دخولك لتحصل فوراً على رقم عضوية خاص (٦ أرقام)، وأنشئ قناتك أو جروبك وأضف من تحب بالأرقام فقط دون كشف بريدك أو هاتفك، وتحت إشراف المالك الكامل.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="min-h-[46px] px-6 rounded-xl bg-[#075E54] hover:bg-[#0B7366] text-white text-sm font-bold inline-flex items-center gap-2 shadow-md"
              >
                <ShieldCheck className="w-4 h-4 text-[#E7C97E]" aria-hidden="true" />
                <span>تسجيل الدخول بحساب جوجل</span>
              </button>
            </div>
          ) : showCreateForm ? (
            /* Create New Channel / Group Sheet */
            <form
              onSubmit={handleCreateSpace}
              className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-white dark:bg-[#0D1E18]"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#F4F7F5]">
                  إنشاء قناة أو جروب جديد
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="text-xs font-semibold text-[#495E55] dark:text-[#93ACA1] hover:underline"
                >
                  إلغاء
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      id: 'group',
                      title: 'جروب نقاش',
                      desc: 'كل الأعضاء المضافين يكتبون ويتفاعلون',
                      icon: Users,
                    },
                    {
                      id: 'channel',
                      title: 'قناة بث',
                      desc: 'المنشئ والمالك ينشرون والجميع يقرأ ويتفاعل',
                      icon: Megaphone,
                    },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = newType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNewType(opt.id)}
                      className={`rounded-2xl border p-3 text-right transition-colors ${
                        active
                          ? 'border-[#075E54] bg-[#075E54]/10 dark:border-[#25D366] dark:bg-[#25D366]/12'
                          : 'border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D]'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-[#075E54] dark:text-[#25D366] mb-1" aria-hidden="true" />
                      <span className="text-xs font-bold text-[#0E1D17] dark:text-[#F4F7F5] block">
                        {opt.title}
                      </span>
                      <span className="text-[10px] text-[#495E55] dark:text-[#93ACA1] block leading-snug mt-0.5">
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={newType === 'channel' ? 'اسم القناة (مثال: فوائد وتذكيرات يومية)' : 'اسم الجروب (مثال: حلقة حفظ القرآن)'}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                />
                <input
                  type="text"
                  maxLength={300}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="وصف قصير (اختياري)..."
                  className="w-full min-h-[42px] px-3.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newIsPublic}
                  onChange={(e) => setNewIsPublic(e.target.checked)}
                  className="rounded accent-[#075E54]"
                />
                <span>عامة (يمكن للمستخدمين اكتشافها والانضمام إليها)</span>
              </label>

              {/* Add members ONLY by 6-digit numeric ID */}
              <div className="rounded-2xl border border-[#D4AF5A]/40 bg-[#FAF6EE] dark:bg-[#06110D] p-3.5 space-y-2.5">
                <div className="text-xs font-bold text-[#0E1D17] dark:text-[#F4F7F5] flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-[#075E54] dark:text-[#25D366]" aria-hidden="true" />
                  <span>إضافة أعضاء برقم العضوية (٦ أرقام فقط)</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={6}
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                    placeholder="482913"
                    className="flex-1 min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-sm font-mono text-center tracking-widest text-[#0E1D17] dark:text-[#EDF5F1]"
                  />
                  <button
                    type="button"
                    disabled={lookupBusy || lookupInput.length !== 6}
                    onClick={() => void handleLookupPendingMember()}
                    className="min-h-[42px] px-4 rounded-xl bg-[#075E54] text-white text-xs font-bold disabled:opacity-50"
                  >
                    {lookupBusy ? '...' : 'إضافة'}
                  </button>
                </div>
                {pendingMembers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {pendingMembers.map((m) => (
                      <span
                        key={m.uid}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#075E54]/12 text-[#075E54] dark:text-[#25D366] text-[11px] font-bold"
                      >
                        <span>{m.displayName}</span>
                        <span dir="ltr" className="font-mono opacity-80">#{m.memberNumber}</span>
                        <button
                          type="button"
                          onClick={() => setPendingMembers((prev) => prev.filter((x) => x.uid !== m.uid))}
                          aria-label="إزالة"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={creatingSpace || !newTitle.trim()}
                className="w-full min-h-[46px] rounded-xl bg-[#075E54] hover:bg-[#0B7366] text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{creatingSpace ? 'جاري الإنشاء...' : newType === 'channel' ? 'إنشاء القناة الآن' : 'إنشاء الجروب الآن'}</span>
              </button>
            </form>
          ) : (
            /* Classic WhatsApp Split Layout */
            <div className="flex-1 flex min-h-0 overflow-hidden">
              {/* Sidebar List */}
              <aside
                className={`${
                  mobileShowThread ? 'hidden sm:flex' : 'flex'
                } w-full sm:w-[275px] shrink-0 flex-col border-e border-[#D8E3DC] dark:border-[#1B352C] bg-white dark:bg-[#0D1E18]`}
              >
                {/* Search */}
                <div className="p-2.5 border-b border-[#E6ECE9] dark:border-[#1B352C] space-y-2">
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-[#495E55] dark:text-[#93ACA1]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={listSearch}
                      onChange={(e) => setListSearch(e.target.value)}
                      placeholder="ابحث بالاسم أو الرقم..."
                      className="w-full min-h-[36px] pr-8 pl-3 rounded-xl bg-[#F0F2F5] dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'all', label: 'الكل' },
                        { id: 'group', label: 'جروبات' },
                        { id: 'channel', label: 'قنوات' },
                        { id: 'mine', label: 'مشاركاتي' },
                      ] as { id: ListFilter; label: string }[]
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setListFilter(t.id)}
                        className={`min-h-[28px] rounded-lg text-[10px] font-bold transition-colors ${
                          listFilter === t.id
                            ? 'bg-[#075E54] text-white dark:bg-[#25D366] dark:text-[#052E16]'
                            : 'bg-[#F0F2F5] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Spaces List */}
                <div className="flex-1 overflow-y-auto divide-y divide-[#EEF2F0] dark:divide-[#152B24]">
                  {filteredSpaces.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#495E55] dark:text-[#93ACA1] space-y-2">
                      <MessageCircle className="w-8 h-8 mx-auto opacity-35" aria-hidden="true" />
                      <p>لا توجد قنوات أو جروبات هنا بعد. اضغط «+ جديد» لإنشاء أول مساحة لك.</p>
                    </div>
                  ) : (
                    filteredSpaces.map((sp) => {
                      const active = sp.id === activeSpaceId;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => {
                            setActiveSpaceId(sp.id);
                            setMobileShowThread(true);
                          }}
                          className={`w-full text-right px-3 py-3 flex items-center gap-2.5 transition-colors ${
                            active
                              ? 'bg-[#E7F4F1] dark:bg-[#13352B]'
                              : 'hover:bg-[#F5F7F6] dark:hover:bg-[#0F241D]'
                          }`}
                        >
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white ${
                              sp.isSuspended
                                ? 'bg-red-600/80'
                                : sp.type === 'channel'
                                ? 'bg-[#B78428]'
                                : 'bg-[#075E54]'
                            }`}
                          >
                            {sp.type === 'channel' ? (
                              <Megaphone className="w-4.5 h-4.5" aria-hidden="true" />
                            ) : (
                              <Users className="w-4.5 h-4.5" aria-hidden="true" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate inline-flex items-center gap-1">
                                {sp.isFeatured && <Star className="w-3 h-3 text-[#D4AF5A] fill-current shrink-0" aria-hidden="true" />}
                                {sp.title}
                              </span>
                              <span className="text-[10px] text-[#667781] dark:text-[#93ACA1] tabular-nums shrink-0">
                                {formatTime(sp.lastMessageAtMs || sp.updatedAtMs)}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-1 mt-0.5">
                              <p className="text-[11px] text-[#667781] dark:text-[#93ACA1] truncate">
                                {sp.isSuspended
                                  ? 'موقوفة من المالك'
                                  : sp.lastMessageText
                                  ? `${sp.lastMessageSenderName}: ${sp.lastMessageText}`
                                  : sp.description || (sp.type === 'channel' ? 'قناة بث' : 'جروب نقاش')}
                              </p>
                              <div className="flex items-center gap-1 shrink-0">
                                {sp.isLocked && <Lock className="w-3 h-3 text-amber-600" aria-hidden="true" />}
                                <span className="text-[10px] font-semibold text-[#667781] dark:text-[#93ACA1] tabular-nums">
                                  {toArabicIndicDigits(sp.memberUids.length)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </aside>

              {/* Active WhatsApp Thread */}
              <div
                className={`${
                  mobileShowThread ? 'flex' : 'hidden sm:flex'
                } flex-1 flex-col min-w-0 bg-[#EFEAE2] dark:bg-[#091612]`}
              >
                {activeSpace ? (
                  <>
                    {/* Thread Header */}
                    <div className="px-3 py-2.5 bg-[#F0F2F5] dark:bg-[#10241E] border-b border-[#D8E3DC] dark:border-[#1B352C] flex items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => setMobileShowThread(false)}
                          className="sm:hidden w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center shrink-0"
                          aria-label="رجوع للقائمة"
                        >
                          <ArrowRight className="w-4.5 h-4.5" aria-hidden="true" />
                        </button>
                        <div
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 text-white ${
                            activeSpace.type === 'channel' ? 'bg-[#B78428]' : 'bg-[#075E54]'
                          }`}
                        >
                          {activeSpace.type === 'channel' ? (
                            <Megaphone className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Users className="w-4 h-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                            {activeSpace.title}
                          </h4>
                          <p className="text-[10px] text-[#667781] dark:text-[#93ACA1] truncate">
                            {activeSpace.type === 'channel' ? 'قناة' : 'جروب'} · {toArabicIndicDigits(activeSpace.memberUids.length)} عضو · المنشئ #{activeSpace.creatorMemberNumber}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {!isMember && activeSpace.isPublic && !activeSpace.isSuspended && myProfile && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await addMemberToSpace(activeSpace, myProfile);
                                showToast('تم انضمامك بنجاح!');
                              } catch {
                                showToast('تعذر الانضمام.', true);
                              }
                            }}
                            className="h-8 px-2.5 rounded-lg bg-[#25D366] text-[#052E16] text-[11px] font-extrabold"
                          >
                            انضمام
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setThreadSearchOpen((v) => !v)}
                          aria-label="بحث داخل المحادثة"
                          className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#54656F] dark:text-[#B5C7BF]"
                        >
                          <Search className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowSpaceInfo((v) => !v)}
                          aria-label="معلومات وإدارة الأعضاء"
                          className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#54656F] dark:text-[#B5C7BF]"
                        >
                          <Info className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {threadSearchOpen && (
                      <div className="px-3 py-2 bg-white dark:bg-[#0D1E18] border-b border-[#D8E3DC] dark:border-[#1B352C]">
                        <input
                          type="text"
                          value={threadSearch}
                          onChange={(e) => setThreadSearch(e.target.value)}
                          placeholder="ابحث داخل الرسائل أو رقم العضو..."
                          className="w-full min-h-[34px] px-3 rounded-lg bg-[#F0F2F5] dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                        />
                      </div>
                    )}

                    {/* Suspended Notice */}
                    {activeSpace.isSuspended && (
                      <div className="px-3 py-2 bg-red-600/15 text-red-800 dark:text-red-200 text-[11px] font-bold flex items-center gap-1.5 border-b border-red-400/40">
                        <Ban className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>هذه المساحة موقوفة مؤقتاً بقرار إشرافي من المالك.</span>
                      </div>
                    )}

                    {/* Pinned Message Bar */}
                    {activeSpace.pinnedMessageText && (
                      <div className="px-3 py-2 bg-[#FFFBEB] dark:bg-[#172D24] border-b border-[#D4AF5A]/35 flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Pin className="w-3.5 h-3.5 text-[#B78428] shrink-0" aria-hidden="true" />
                          <span className="truncate text-[#0E1D17] dark:text-[#EDF5F1]">
                            {activeSpace.pinnedMessageText}
                          </span>
                        </div>
                        {canManageSpace && (
                          <button
                            type="button"
                            onClick={() =>
                              void updateCommunitySpaceControls(activeSpace.id, {
                                pinnedMessageId: '',
                                pinnedMessageText: '',
                                pinnedMessageBy: '',
                              })
                            }
                            aria-label="إلغاء التثبيت"
                            className="text-[#495E55] hover:text-red-600"
                          >
                            <PinOff className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Space Info / Members by Numeric ID / Owner Moderation Panel */}
                    {showSpaceInfo && (
                      <div className="px-3.5 py-3 bg-white dark:bg-[#0D1E18] border-b border-[#D8E3DC] dark:border-[#1B352C] space-y-3 max-h-[260px] overflow-y-auto shrink-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F0F2F5] dark:bg-[#06110D] text-[10px] font-bold">
                            {activeSpace.isPublic ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                            <span>{activeSpace.isPublic ? 'عامة' : 'خاصة'}</span>
                          </span>
                          {canManageSpace && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateCommunitySpaceControls(activeSpace.id, {
                                  isLocked: !activeSpace.isLocked,
                                })
                              }
                              className="px-2.5 py-1 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-[10px] font-bold inline-flex items-center gap-1"
                            >
                              {activeSpace.isLocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                              <span>{activeSpace.isLocked ? 'فتح الكتابة' : 'قفل الكتابة'}</span>
                            </button>
                          )}
                          {isOwnerAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateCommunitySpaceControls(activeSpace.id, {
                                    isFeatured: !activeSpace.isFeatured,
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg border border-[#D4AF5A]/50 bg-[#D4AF5A]/15 text-[#7C5613] dark:text-[#E7C97E] text-[10px] font-bold inline-flex items-center gap-1"
                              >
                                <Star className="w-3 h-3" />
                                <span>{activeSpace.isFeatured ? 'إلغاء التمييز' : 'تمييز بالرئيسية'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void updateCommunitySpaceControls(activeSpace.id, {
                                    isSuspended: !activeSpace.isSuspended,
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg border border-red-400/50 bg-red-500/10 text-red-700 dark:text-red-300 text-[10px] font-bold inline-flex items-center gap-1"
                              >
                                <Ban className="w-3 h-3" />
                                <span>{activeSpace.isSuspended ? 'إعادة التفعيل' : 'إيقاف مؤقت'}</span>
                              </button>
                            </>
                          )}
                          {isMember && !isCreator && myProfile && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await removeMemberFromSpace(activeSpace, myProfile.uid);
                                  showToast('تمت مغادرة المساحة.');
                                  setShowSpaceInfo(false);
                                } catch {
                                  showToast('تعذرت المغادرة.', true);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg border border-red-400/40 text-red-600 text-[10px] font-bold inline-flex items-center gap-1"
                            >
                              <LogOut className="w-3 h-3" />
                              <span>مغادرة</span>
                            </button>
                          )}
                        </div>

                        {canManageSpace && (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              dir="ltr"
                              maxLength={6}
                              value={addNumInput}
                              onChange={(e) => setAddNumInput(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
                              placeholder="أضف برقم 6 أرقام..."
                              className="flex-1 min-h-[36px] px-3 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-[#F8FBF9] dark:bg-[#06110D] text-xs font-mono"
                            />
                            <button
                              type="button"
                              disabled={addingMember || addNumInput.length !== 6}
                              onClick={() => void handleAddMemberInActive()}
                              className="min-h-[36px] px-3 rounded-lg bg-[#075E54] text-white text-[11px] font-bold disabled:opacity-50 inline-flex items-center gap-1"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>إضافة</span>
                            </button>
                          </div>
                        )}

                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-[#667781] dark:text-[#93ACA1]">
                            الأعضاء ({toArabicIndicDigits(activeSpace.memberUids.length)}):
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {activeSpace.memberUids.map((mUid) => {
                              const info = activeSpace.memberNames[mUid] ?? {
                                name: mUid === activeSpace.creatorUid ? activeSpace.creatorName : 'عضو',
                                num: mUid === activeSpace.creatorUid ? activeSpace.creatorMemberNumber : '------',
                              };
                              return (
                                <span
                                  key={mUid}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F0F2F5] dark:bg-[#06110D] text-[10px] font-semibold"
                                >
                                  <span>{info.name}</span>
                                  <span dir="ltr" className="font-mono opacity-75">#{info.num}</span>
                                  {canManageSpace && mUid !== activeSpace.creatorUid && (
                                    <button
                                      type="button"
                                      onClick={() => void removeMemberFromSpace(activeSpace, mUid)}
                                      className="text-red-600"
                                      aria-label="إزالة العضو"
                                    >
                                      <UserMinus className="w-3 h-3" />
                                    </button>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        {canManageSpace && (
                          <div className="pt-1 border-t border-[#E6ECE9] dark:border-[#1B352C]">
                            {confirmDeleteSpace ? (
                              <div className="flex items-center gap-2 text-[11px]">
                                <span className="text-red-600 font-bold">تأكيد حذف المساحة نهائياً؟</span>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await deleteCommunitySpace(activeSpace.id);
                                    setConfirmDeleteSpace(false);
                                    setMobileShowThread(false);
                                    showToast('تم حذف المساحة.');
                                  }}
                                  className="px-2.5 py-1 rounded bg-red-600 text-white font-bold"
                                >
                                  نعم، احذف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSpace(false)}
                                  className="px-2 py-1 rounded bg-black/10"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteSpace(true)}
                                className="text-[11px] font-bold text-red-600 inline-flex items-center gap-1 hover:underline"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف {activeSpace.type === 'channel' ? 'القناة' : 'الجروب'}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* WhatsApp Speech Bubbles Thread */}
                    <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2.5">
                      {filteredMessages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#54656F] dark:text-[#93ACA1] py-12">
                          <span className="px-3.5 py-2 rounded-xl bg-white/80 dark:bg-[#10241E] shadow-xs">
                            {messages.length === 0
                              ? 'لا توجد رسائل بعد — ابدأ المحادثة بالسلام والذكر الطيب.'
                              : 'لا توجد رسائل مطابقة للبحث.'}
                          </span>
                        </div>
                      ) : (
                        filteredMessages.map((msg) => {
                          const mine = msg.senderUid === user.uid;
                          const isEditing = editingMsgId === msg.id;
                          const isPinned = activeSpace.pinnedMessageId === msg.id;
                          const canDel = mine || isOwnerAdmin || isCreator;
                          const canEdit = mine || isOwnerAdmin;
                          const reactions = Object.entries(msg.reactions ?? {}).filter(
                            ([, arr]) => Array.isArray(arr) && arr.length > 0
                          );
                          const TypeIcon = MSG_TYPE_META[msg.messageType || 'text'].icon;

                          return (
                            <div
                              key={msg.id}
                              className={`flex flex-col ${mine ? 'items-start' : 'items-end'}`}
                            >
                              <div
                                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-3 py-2 shadow-xs space-y-1 ${
                                  mine
                                    ? 'bg-[#D9FDD3] dark:bg-[#0B5D47] text-[#111B21] dark:text-[#F4F7F5] rounded-tr-sm'
                                    : 'bg-white dark:bg-[#132B24] text-[#111B21] dark:text-[#F4F7F5] rounded-tl-sm'
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold">
                                  <span
                                    className={
                                      msg.senderRole === 'owner'
                                        ? 'text-[#B78428] dark:text-[#F4D992]'
                                        : 'text-[#075E54] dark:text-[#5EEAD4]'
                                    }
                                  >
                                    {msg.senderName}{' '}
                                    <span dir="ltr" className="font-mono opacity-75">
                                      #{msg.senderMemberNumber}
                                    </span>
                                    {msg.senderRole === 'owner'
                                      ? ' · المالك'
                                      : msg.senderRole === 'creator'
                                      ? ' · المنشئ'
                                      : ''}
                                  </span>
                                  {msg.messageType && msg.messageType !== 'text' && (
                                    <span className="inline-flex items-center gap-0.5 text-[#996B1D] dark:text-[#E7C97E]">
                                      <TypeIcon className="w-2.5 h-2.5" aria-hidden="true" />
                                      <span>{MSG_TYPE_META[msg.messageType].label}</span>
                                    </span>
                                  )}
                                </div>

                                {msg.replyToText && (
                                  <div className="rounded-lg bg-black/6 dark:bg-black/25 border-r-2 border-[#075E54] dark:border-[#25D366] px-2 py-1 text-[10px] leading-snug">
                                    <span className="font-bold block">{msg.replyToSender}</span>
                                    <span className="line-clamp-1 opacity-80">{msg.replyToText}</span>
                                  </div>
                                )}

                                {isEditing ? (
                                  <div className="space-y-1.5">
                                    <textarea
                                      rows={2}
                                      value={editingMsgText}
                                      onChange={(e) => setEditingMsgText(e.target.value)}
                                      className="w-full rounded-lg border border-[#D8E3DC] bg-white dark:bg-[#06110D] px-2 py-1 text-xs"
                                    />
                                    <div className="flex gap-1.5">
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await editCommunityMessage({
                                            spaceId: activeSpace.id,
                                            messageId: msg.id,
                                            text: editingMsgText,
                                          });
                                          setEditingMsgId(null);
                                          setEditingMsgText('');
                                        }}
                                        className="px-2 py-0.5 rounded bg-[#075E54] text-white text-[10px] font-bold"
                                      >
                                        حفظ
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingMsgId(null)}
                                        className="px-2 py-0.5 rounded bg-black/10 text-[10px]"
                                      >
                                        إلغاء
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-line break-words">
                                    {msg.text}
                                  </p>
                                )}

                                <div className="flex items-center justify-end gap-1 text-[10px] opacity-65 tabular-nums">
                                  {isPinned && <Pin className="w-2.5 h-2.5" aria-hidden="true" />}
                                  <span>
                                    {msg.editedAtMs ? 'معدّلة · ' : ''}
                                    {formatTime(msg.createdAtMs)}
                                  </span>
                                  {mine && <CheckCheck className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#6EE7B7]" aria-hidden="true" />}
                                </div>

                                {reactions.length > 0 && (
                                  <div className="flex flex-wrap gap-1 pt-0.5">
                                    {reactions.map(([emoji, uids]) => (
                                      <button
                                        key={emoji}
                                        type="button"
                                        onClick={() =>
                                          void toggleCommunityReaction({
                                            spaceId: activeSpace.id,
                                            message: msg,
                                            emoji,
                                            uid: user.uid,
                                          })
                                        }
                                        className={`px-1.5 py-0.5 rounded-full text-[10px] border inline-flex items-center gap-0.5 ${
                                          uids.includes(user.uid)
                                            ? 'border-[#D4AF5A] bg-[#D4AF5A]/20 font-bold'
                                            : 'border-black/10 bg-black/5'
                                        }`}
                                      >
                                        <span>{emoji}</span>
                                        <span>{toArabicIndicDigits(uids.length)}</span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Micro Actions */}
                              <div className="flex flex-wrap items-center gap-1 px-1 mt-0.5 text-[#54656F] dark:text-[#93ACA1]">
                                <button
                                  type="button"
                                  onClick={() => setReplyTarget(msg)}
                                  className="p-0.5 hover:text-[#075E54] inline-flex items-center gap-0.5 text-[10px]"
                                  title="رد"
                                >
                                  <Reply className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setReactionPickerId((p) => (p === msg.id ? null : msg.id))
                                  }
                                  className="p-0.5 hover:text-[#075E54]"
                                  title="تفاعل"
                                >
                                  <SmilePlus className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleCopy(msg.text, msg.id)}
                                  className="p-0.5 hover:text-[#075E54]"
                                  title="نسخ"
                                >
                                  {copiedId === msg.id ? (
                                    <Check className="w-3 h-3 text-[#25D366]" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                                {canManageSpace && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void updateCommunitySpaceControls(activeSpace.id, {
                                        pinnedMessageId: isPinned ? '' : msg.id,
                                        pinnedMessageText: isPinned ? '' : msg.text.slice(0, 260),
                                        pinnedMessageBy: isPinned ? '' : myProfile?.displayName || 'المشرف',
                                      })
                                    }
                                    className="p-0.5 hover:text-[#B78428]"
                                    title="تثبيت"
                                  >
                                    {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                                  </button>
                                )}
                                {canEdit && !isEditing && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMsgId(msg.id);
                                      setEditingMsgText(msg.text);
                                    }}
                                    className="p-0.5 hover:text-[#075E54]"
                                    title="تعديل"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                )}
                                {canDel &&
                                  (confirmDeleteMsgId === msg.id ? (
                                    <span className="inline-flex items-center gap-1 text-[10px]">
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await deleteCommunityMessage(activeSpace.id, msg.id);
                                          setConfirmDeleteMsgId(null);
                                        }}
                                        className="px-1.5 py-0.5 rounded bg-red-600 text-white font-bold"
                                      >
                                        حذف
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteMsgId(null)}
                                        className="px-1 py-0.5 rounded bg-black/10"
                                      >
                                        إلغاء
                                      </button>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteMsgId(msg.id)}
                                      className="p-0.5 text-red-600"
                                      title="حذف"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  ))}
                                {reactionPickerId === msg.id && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white dark:bg-[#10241E] border border-[#D8E3DC] shadow-sm">
                                    {REACTION_EMOJIS.map((em) => (
                                      <button
                                        key={em}
                                        type="button"
                                        onClick={() => {
                                          setReactionPickerId(null);
                                          void toggleCommunityReaction({
                                            spaceId: activeSpace.id,
                                            message: msg,
                                            emoji: em,
                                            uid: user.uid,
                                          });
                                        }}
                                        className="w-6 h-6 text-sm hover:scale-110"
                                      >
                                        {em}
                                      </button>
                                    ))}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={endRef} />
                    </div>

                    {/* WhatsApp-Style Composer */}
                    <form
                      onSubmit={handleSend}
                      className="p-2.5 bg-[#F0F2F5] dark:bg-[#10241E] border-t border-[#D8E3DC] dark:border-[#1B352C] space-y-1.5 shrink-0"
                    >
                      {replyTarget && (
                        <div className="rounded-lg bg-white dark:bg-[#06110D] border-r-2 border-[#075E54] px-2.5 py-1 flex items-center justify-between text-[11px]">
                          <div className="min-w-0">
                            <span className="font-bold text-[#075E54] dark:text-[#25D366] block">
                              رد على: {replyTarget.senderName}
                            </span>
                            <p className="truncate opacity-75">{replyTarget.text}</p>
                          </div>
                          <button type="button" onClick={() => setReplyTarget(null)}>
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      {showTemplates && canPostHere && (
                        <div className="flex flex-wrap gap-1">
                          {QUICK_TEMPLATES.map((t) => (
                            <button
                              key={t.label}
                              type="button"
                              onClick={() => {
                                setDraft(t.text);
                                setMsgType(t.type);
                                setShowTemplates(false);
                              }}
                              className="px-2 py-1 rounded-full bg-white dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#254439] text-[10px] font-bold text-[#075E54] dark:text-[#25D366]"
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {!canPostHere ? (
                        <div className="text-center py-2 text-[11px] font-semibold text-[#54656F] dark:text-[#93ACA1]">
                          {activeSpace.isSuspended
                            ? 'المساحة موقوفة مؤقتاً من المالك.'
                            : activeSpace.type === 'channel'
                            ? 'قناة بث: يمكن للمنشئ والمالك فقط النشر، ويمكنك التفاعل والنسخ.'
                            : activeSpace.isLocked
                            ? 'المجموعة مقفلة حالياً للقراءة فقط.'
                            : 'اضغط «انضمام» بالأعلى للمشاركة في هذا الجروب.'}
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                            {(['text', 'announcement', 'task', 'dua'] as CommunityMessageType[]).map(
                              (t) => (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => setMsgType(t)}
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                    msgType === t
                                      ? 'bg-[#075E54] text-white dark:bg-[#25D366] dark:text-[#052E16]'
                                      : 'bg-white dark:bg-[#06110D] text-[#54656F] dark:text-[#93ACA1]'
                                  }`}
                                >
                                  {MSG_TYPE_META[t].label}
                                </button>
                              )
                            )}
                            <button
                              type="button"
                              onClick={() => setShowTemplates((v) => !v)}
                              className="px-2 py-0.5 rounded-full bg-[#D4AF5A]/20 text-[#7C5613] dark:text-[#E7C97E] text-[10px] font-bold inline-flex items-center gap-0.5 shrink-0"
                            >
                              <Sparkles className="w-2.5 h-2.5" />
                              <span>قوالب</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              maxLength={1500}
                              value={draft}
                              onChange={(e) => setDraft(e.target.value)}
                              placeholder="اكتب رسالة..."
                              className="flex-1 min-h-[42px] px-4 rounded-full bg-white dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#254439] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={sending || !draft.trim()}
                              aria-label="إرسال"
                              className="w-11 h-11 rounded-full bg-[#075E54] hover:bg-[#0B7366] dark:bg-[#25D366] text-white dark:text-[#052E16] flex items-center justify-center shrink-0 disabled:opacity-50"
                            >
                              <Send className="w-4.5 h-4.5" aria-hidden="true" />
                            </button>
                          </div>
                        </>
                      )}
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-xs text-[#54656F] dark:text-[#93ACA1] space-y-2">
                    <MessageCircle className="w-10 h-10 opacity-30" aria-hidden="true" />
                    <p>اختر قناة أو جروباً، أو اضغط «+ جديد» لإنشاء مساحتك الخاصة.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
};
