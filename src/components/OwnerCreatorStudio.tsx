import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BellRing,
  Check,
  Edit3,
  Film,
  Flame,
  Megaphone,
  MessageSquare,
  MessageSquareHeart,
  PauseCircle,
  Pin,
  PlayCircle,
  Plus,
  RefreshCw,
  Rocket,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  AppReviewRecord,
  AppSupervisorRecord,
  CommunityChallengeItem,
  OWNER_ANALYTICS_EMAIL,
  OwnerContentItem,
  OwnerContentKind,
  OwnerCtaTab,
  OwnerVideoCategory,
  OwnerVideoItem,
  SupervisorInviteRecord,
  broadcastInstantAppUpdate,
  deleteAppReview,
  deleteCommunityChallenge,
  deleteOwnerContentItem,
  deleteOwnerVideoItem,
  saveCommunityChallenge,
  saveOwnerContentItem,
  saveOwnerVideoItem,
  subscribeAllChallengesAdmin,
  subscribeAllOwnerContentAdmin,
  subscribeAllOwnerVideosAdmin,
  subscribeAllSupervisorsTeam,
  subscribePublicAppReviews,
  subscribeSupervisorInvitesAdmin,
  syncSupervisorsToServer,
} from '../services/firestoreSync';
import { OwnerSupervisorsManager } from './OwnerSupervisorsManager';
import { TeamChatPanel } from './TeamChatPanel';
import { OwnerCommunityControlPanel } from './OwnerCommunityControlPanel';
import { toArabicIndicDigits } from '../data/quranData';

interface OwnerCreatorStudioProps {
  user: User | null;
  supervisorRecord?: AppSupervisorRecord | null;
}

type StudioTab =
  | 'content'
  | 'videos'
  | 'challenges'
  | 'push'
  | 'reviews'
  | 'supervisors'
  | 'community_admin'
  | 'messaging';

interface OwnerPushStats {
  totalEnabled: number;
  webPushCount: number;
  fcmCount: number;
  webPushConfigured: boolean;
  fcmConfigured: boolean;
  cities: { name: string; count: number }[];
}

const KIND_OPTIONS: { id: OwnerContentKind; label: string }[] = [
  { id: 'broadcast', label: 'رسالة وإعلان رئيسي' },
  { id: 'promo', label: 'ترويج وإعلان مخصص' },
  { id: 'dhikr', label: 'ذكر مضاف للجميع' },
  { id: 'dua', label: 'دعاء مختار' },
  { id: 'quote', label: 'حكمة واقتباس' },
];

const VIDEO_CATEGORY_OPTIONS: { id: OwnerVideoCategory; label: string }[] = [
  { id: 'quran', label: 'تلاوة قرآنية' },
  { id: 'dua', label: 'دعاء وموعظة' },
  { id: 'reminder', label: 'تذكير سريع' },
  { id: 'announcement', label: 'ترويج وإعلان' },
  { id: 'general', label: 'منوعات إسلامية' },
];

const CTA_TAB_OPTIONS: { id: OwnerCtaTab; label: string }[] = [
  { id: 'none', label: 'بدون زر انتقال' },
  { id: 'ai_scholar', label: 'العالم الإسلامي الذكي' },
  { id: 'quiz', label: 'المسابقة الإسلامية' },
  { id: 'adhkar', label: 'قسم الأذكار' },
  { id: 'quran', label: 'المصحف الكريم' },
  { id: 'tasbih', label: 'المسبحة الإلكترونية' },
  { id: 'prayers', label: 'مواقيت الصلاة' },
  { id: 'radio', label: 'الإذاعة القرآنية' },
  { id: 'treasures', label: 'الواحة والتقويم الهجري' },
];

const PUSH_TARGET_TABS: { id: Exclude<OwnerCtaTab, 'none'>; label: string }[] = [
  { id: 'home', label: 'الشاشة الرئيسية' },
  { id: 'ai_scholar', label: 'العالم الإسلامي الذكي' },
  { id: 'quiz', label: 'المسابقة الإسلامية' },
  { id: 'prayers', label: 'مواقيت الصلاة' },
  { id: 'quran', label: 'المصحف الكريم' },
  { id: 'adhkar', label: 'الأذكار' },
  { id: 'tasbih', label: 'المسبحة الإلكترونية' },
  { id: 'radio', label: 'الإذاعة القرآنية' },
  { id: 'treasures', label: 'الواحة والتقويم الهجري' },
];

const CONTENT_TEMPLATES: {
  label: string;
  kind: OwnerContentKind;
  title: string;
  body: string;
  reference: string;
  ctaTab: OwnerCtaTab;
}[] = [
  {
    label: 'تذكير الصلاة على النبي ﷺ',
    kind: 'broadcast',
    title: 'أكثروا من الصلاة على الحبيب ﷺ',
    body: 'اللهم صلِّ وسلم وبارك على نبينا محمد عدد ما ذكره الذاكرون وغفل عن ذكره الغافلون. شارك الآن في الذكر واجعل لسانك رطباً به.',
    reference: 'توجيه من تطبيق الحمدلله',
    ctaTab: 'adhkar',
  },
  {
    label: 'نور سورة الكهف',
    kind: 'broadcast',
    title: 'نور ما بين الجمعتين · سورة الكهف',
    body: 'تقبّل الله طاعتكم! لا تنسَ قراءة سورة الكهف والدعاء في ساعة الإجابة، جعل الله أيامكم كلها طمأنينة وبركة.',
    reference: 'إدارة تطبيق الحمدلله',
    ctaTab: 'quran',
  },
  {
    label: 'دعاء الفرج والسكينة',
    kind: 'dua',
    title: 'دعاء تفريج الهم والسكينة',
    body: 'اللهم إني أسألك رحمة من عندك تهدي بها قلبي، وتجمع بها أمري، وتلمُّ بها شعثي، وترد بها ألفتي، وتصلح بها ديني، وتحفظ بها غائبي.',
    reference: 'دعاء مأثور مختار للمستخدمين',
    ctaTab: 'none',
  },
  {
    label: 'حكمة ٢٤ ساعة في معية الله',
    kind: 'quote',
    title: 'القلب الذاكر لا يضيع',
    body: 'من أدام الحمدَ تتابعت عليه الخيرات، ومن أدام الاستغفار فُتحت له المغاليق، فكن مع الله في كل ساعة من يومك.',
    reference: 'مقتطفات إيمانية مختارة',
    ctaTab: 'tasbih',
  },
];

const CHALLENGE_TEMPLATES = [
  {
    label: 'الصلاة على النبي ﷺ',
    title: 'تحدي المليون صلاة على النبي ﷺ',
    description: 'نجمع صلواتنا على الحبيب المصطفى ﷺ على مدار ٢٤ ساعة',
    dhikrPhrase: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ',
    targetPerUser: 100,
    goalTotal: 10000,
  },
  {
    label: 'الاستغفار بالأسحار',
    title: 'تحدي الاستغفار والتوبة',
    description: 'لنجعل كل ساعة مليئة بالاستغفار وطلب المغفرة والرزق',
    dhikrPhrase: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ',
    targetPerUser: 33,
    goalTotal: 5000,
  },
  {
    label: 'الباقيات الصالحات',
    title: 'تحدي سبحان الله وبحمده',
    description: 'كلمة خفيفة على اللسان ثقيلة في الميزان — شارك بـ ٣٣ مرة الآن',
    dhikrPhrase: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    targetPerUser: 33,
    goalTotal: 3000,
  },
];

const PUSH_TEMPLATES = [
  {
    label: 'تذكير الصلاة على النبي ﷺ',
    title: 'صلِّ على الحبيب محمد ﷺ',
    body: 'أكثر من الصلاة على النبي ﷺ الآن وشارك في أذكار اليوم.',
    targetTab: 'tasbih' as const,
  },
  {
    label: 'تحديث جديد للتطبيق',
    title: 'تحديث جديد في تطبيق الحمدلله',
    body: 'تمت إضافة تحسينات ومزايا جديدة! افتح التطبيق الآن للاستمتاع بها.',
    targetTab: 'home' as const,
  },
  {
    label: 'ساعة استجابة وذكر',
    title: 'تذكير بالدعاء والذكر',
    body: 'اغتنم هذه اللحظات المباركة بالحمد والاستغفار والدعاء.',
    targetTab: 'adhkar' as const,
  },
];

export const OwnerCreatorStudio: React.FC<OwnerCreatorStudioProps> = ({
  user,
  supervisorRecord = null,
}) => {
  const isOwnerAdmin =
    Boolean(user?.emailVerified) && user?.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL;
  const isActiveSupervisor = Boolean(
    !isOwnerAdmin && user?.emailVerified && supervisorRecord?.isActive
  );
  const canAccessStudio = isOwnerAdmin || isActiveSupervisor;

  const canContent = isOwnerAdmin || Boolean(isActiveSupervisor && supervisorRecord?.permissions.canPublishContent);
  const canVideos = isOwnerAdmin || Boolean(isActiveSupervisor && supervisorRecord?.permissions.canManageVideos);
  const canChallenges = isOwnerAdmin || Boolean(isActiveSupervisor && supervisorRecord?.permissions.canManageChallenges);
  const canPush = isOwnerAdmin || Boolean(isActiveSupervisor && supervisorRecord?.permissions.canSendPush);
  const canBroadcastUpdates =
    isOwnerAdmin || Boolean(isActiveSupervisor && supervisorRecord?.permissions.canBroadcastUpdates);
  const canReviews = isOwnerAdmin || Boolean(isActiveSupervisor && supervisorRecord?.permissions.canModerateReviews);
  const canMessaging =
    isOwnerAdmin || Boolean(isActiveSupervisor && supervisorRecord?.permissions.canMessageTeam);

  const availableTabs = useMemo<StudioTab[]>(() => {
    const tabs: StudioTab[] = [];
    if (canContent) tabs.push('content');
    if (canVideos) tabs.push('videos');
    if (canChallenges) tabs.push('challenges');
    if (canPush || canBroadcastUpdates) tabs.push('push');
    if (canReviews) tabs.push('reviews');
    if (isOwnerAdmin) tabs.push('supervisors');
    if (isOwnerAdmin) tabs.push('community_admin');
    if (canMessaging) tabs.push('messaging');
    return tabs;
  }, [
    canContent,
    canVideos,
    canChallenges,
    canPush,
    canBroadcastUpdates,
    canReviews,
    isOwnerAdmin,
    canMessaging,
  ]);

  const [studioTab, setStudioTab] = useState<StudioTab>(() =>
    isOwnerAdmin ? 'content' : availableTabs[0] ?? 'messaging'
  );

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.includes(studioTab)) {
      setStudioTab(availableTabs[0]);
    }
  }, [availableTabs, studioTab]);

  // Content Publisher state
  const [editingContentId, setEditingContentId] = useState<string | null>(null);
  const [contentKind, setContentKind] = useState<OwnerContentKind>('broadcast');
  const [contentTitle, setContentTitle] = useState('');
  const [contentBody, setContentBody] = useState('');
  const [contentReference, setContentReference] = useState('');
  const [contentCtaTab, setContentCtaTab] = useState<OwnerCtaTab>('none');
  const [contentActionUrl, setContentActionUrl] = useState('');
  const [contentCtaLabel, setContentCtaLabel] = useState('');
  const [contentImageUrl, setContentImageUrl] = useState('');
  const [contentPinned, setContentPinned] = useState(true);
  const [autoPushContent, setAutoPushContent] = useState(true);
  const [savingContent, setSavingContent] = useState(false);

  // Videos Studio state
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDescription, setVideoDescription] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoThumbnailUrl, setVideoThumbnailUrl] = useState('');
  const [videoCategory, setVideoCategory] = useState<OwnerVideoCategory>('general');
  const [videoPinned, setVideoPinned] = useState(true);
  const [autoPushVideo, setAutoPushVideo] = useState(true);
  const [savingVideo, setSavingVideo] = useState(false);

  // Challenge Builder state
  const [editingChallengeId, setEditingChallengeId] = useState<string | null>(null);
  const [challengeTitle, setChallengeTitle] = useState('');
  const [challengeDesc, setChallengeDesc] = useState('');
  const [challengePhrase, setChallengePhrase] = useState('');
  const [challengeTargetUser, setChallengeTargetUser] = useState(33);
  const [challengeGoalTotal, setChallengeGoalTotal] = useState(5000);
  const [savingChallenge, setSavingChallenge] = useState(false);

  // Instant Push Broadcast state
  const [pushTitle, setPushTitle] = useState('');
  const [pushBody, setPushBody] = useState('');
  const [pushTargetTab, setPushTargetTab] = useState<Exclude<OwnerCtaTab, 'none'>>('home');
  const [sendingPush, setSendingPush] = useState(false);
  const [pushStats, setPushStats] = useState<OwnerPushStats | null>(null);
  const [loadingPushStats, setLoadingPushStats] = useState(false);

  // Instant App Update Broadcast state
  const [updateTitle, setUpdateTitle] = useState('تحديث جديد لتطبيق «الحمدلله»');
  const [updateMessage, setUpdateMessage] = useState(
    'تم إضافة تحسينات جديدة في الأداء والإشعارات والمحتوى — يتم تطبيق التحديث الآن تلقائياً.'
  );
  const [updateAlsoSendPush, setUpdateAlsoSendPush] = useState(true);
  const [broadcastingUpdate, setBroadcastingUpdate] = useState(false);

  // Live collections
  const [contentList, setContentList] = useState<OwnerContentItem[]>([]);
  const [videosList, setVideosList] = useState<OwnerVideoItem[]>([]);
  const [challengesList, setChallengesList] = useState<CommunityChallengeItem[]>([]);
  const [reviewsList, setReviewsList] = useState<AppReviewRecord[]>([]);
  const [confirmDeleteReviewUid, setConfirmDeleteReviewUid] = useState<string | null>(null);

  // Supervisors & Team Messaging state
  const [invitesList, setInvitesList] = useState<SupervisorInviteRecord[]>([]);
  const [supervisorsRoster, setSupervisorsRoster] = useState<AppSupervisorRecord[]>([]);
  const [preferredChannelId, setPreferredChannelId] = useState<string | null>(null);

  const [statusNotice, setStatusNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  useEffect(() => {
    if (!canAccessStudio) return;
    let unsubContent: (() => void) | undefined;
    let unsubVideos: (() => void) | undefined;
    let unsubChallenges: (() => void) | undefined;
    let unsubReviews: (() => void) | undefined;
    let unsubInvites: (() => void) | undefined;
    let unsubSupervisors: (() => void) | undefined;

    if (canContent) {
      try {
        unsubContent = subscribeAllOwnerContentAdmin(setContentList);
      } catch {
        // ignore
      }
    }
    if (canVideos) {
      try {
        unsubVideos = subscribeAllOwnerVideosAdmin(setVideosList);
      } catch {
        // ignore
      }
    }
    if (canChallenges) {
      try {
        unsubChallenges = subscribeAllChallengesAdmin(setChallengesList);
      } catch {
        // ignore
      }
    }
    if (canReviews) {
      try {
        unsubReviews = subscribePublicAppReviews(setReviewsList);
      } catch {
        // ignore
      }
    }
    if (isOwnerAdmin) {
      try {
        unsubInvites = subscribeSupervisorInvitesAdmin((items) => {
          setInvitesList(items);
          user?.getIdToken().then((tok) => syncSupervisorsToServer(tok, items)).catch(() => {});
        });
      } catch {
        // ignore
      }
    }
    if (isOwnerAdmin || canMessaging) {
      try {
        unsubSupervisors = subscribeAllSupervisorsTeam(setSupervisorsRoster);
      } catch {
        // ignore
      }
    }

    return () => {
      unsubContent?.();
      unsubVideos?.();
      unsubChallenges?.();
      unsubReviews?.();
      unsubInvites?.();
      unsubSupervisors?.();
    };
  }, [
    canAccessStudio,
    canContent,
    canVideos,
    canChallenges,
    canReviews,
    isOwnerAdmin,
    canMessaging,
    user,
  ]);

  const loadPushStats = async () => {
    if (!user || !canPush) return;
    setLoadingPushStats(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/owner/push-stats', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as OwnerPushStats & { ok: boolean };
        if (data.ok) {
          setPushStats({
            totalEnabled: data.totalEnabled,
            webPushCount: data.webPushCount,
            fcmCount: data.fcmCount,
            webPushConfigured: data.webPushConfigured,
            fcmConfigured: data.fcmConfigured,
            cities: data.cities ?? [],
          });
        }
      }
    } catch {
      // ignore transient offline error
    } finally {
      setLoadingPushStats(false);
    }
  };

  useEffect(() => {
    if (studioTab === 'push' && canPush) {
      loadPushStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studioTab, canPush]);

  if (!canAccessStudio || !user || availableTabs.length === 0) {
    return null;
  }

  const resetContentForm = () => {
    setEditingContentId(null);
    setContentTitle('');
    setContentBody('');
    setContentReference('');
    setContentCtaTab('none');
    setContentActionUrl('');
    setContentCtaLabel('');
    setContentImageUrl('');
  };

  const resetVideoForm = () => {
    setEditingVideoId(null);
    setVideoTitle('');
    setVideoDescription('');
    setVideoUrl('');
    setVideoThumbnailUrl('');
    setVideoCategory('general');
  };

  const resetChallengeForm = () => {
    setEditingChallengeId(null);
    setChallengeTitle('');
    setChallengeDesc('');
    setChallengePhrase('');
    setChallengeTargetUser(33);
    setChallengeGoalTotal(5000);
  };

  const dispatchAutoOwnerPush = async (payload: {
    title: string;
    body: string;
    targetTab: OwnerCtaTab | 'home';
    actionUrl?: string;
  }) => {
    if (!user) return;
    try {
      const idToken = await user.getIdToken();
      await fetch('/api/owner/broadcast-push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          title: payload.title.trim().slice(0, 120),
          body: payload.body.trim().slice(0, 320),
          targetTab: payload.targetTab === 'none' ? 'home' : payload.targetTab,
          actionUrl: payload.actionUrl || '',
        }),
      });
    } catch {
      // non-blocking
    }
  };

  const handlePublishContent = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNotice(null);
    if (!contentTitle.trim() || !contentBody.trim()) {
      setStatusNotice({ text: 'يرجى كتابة العنوان ونص الرسالة أو الترويج قبل النشر.', isError: true });
      return;
    }

    setSavingContent(true);
    try {
      await saveOwnerContentItem(user.uid, {
        ...(editingContentId ? { id: editingContentId } : {}),
        kind: contentKind,
        title: contentTitle,
        body: contentBody,
        reference: contentReference || 'من صانع تطبيق الحمدلله',
        ctaTab: contentCtaTab,
        actionUrl: contentActionUrl,
        ctaLabel: contentCtaLabel,
        imageUrl: contentImageUrl,
        isPinned: contentPinned,
        isActive: true,
      });
      if (autoPushContent && !editingContentId) {
        void dispatchAutoOwnerPush({
          title: contentTitle,
          body: contentBody,
          targetTab: contentCtaTab === 'none' ? 'home' : contentCtaTab,
          actionUrl: contentActionUrl,
        });
      }
      const wasEditing = Boolean(editingContentId);
      resetContentForm();
      setStatusNotice({
        text: wasEditing
          ? 'تم تحديث المنشور وحفظ التعديلات لجميع المستخدمين بنجاح.'
          : 'تم نشر الإضافة للجميع وإرسالها إلى إشعارات التطبيق والأجهزة بنجاح!',
      });
    } catch {
      setStatusNotice({ text: 'تعذر النشر حالياً. تأكد من الاتصال بالإنترنت.', isError: true });
    } finally {
      setSavingContent(false);
    }
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNotice(null);
    if (!videoTitle.trim() || !videoUrl.trim()) {
      setStatusNotice({ text: 'يرجى إدخال عنوان الفيديو ورابط الفيديو المباشر.', isError: true });
      return;
    }
    setSavingVideo(true);
    try {
      await saveOwnerVideoItem(user.uid, {
        ...(editingVideoId ? { id: editingVideoId } : {}),
        title: videoTitle,
        description: videoDescription,
        videoUrl,
        thumbnailUrl: videoThumbnailUrl,
        category: videoCategory,
        isPinned: videoPinned,
        isActive: true,
      });
      if (autoPushVideo && !editingVideoId) {
        void dispatchAutoOwnerPush({
          title: `فيديو جديد: ${videoTitle}`,
          body: videoDescription || 'شاهد الفيديو الجديد الآن داخل تطبيق الحمدلله.',
          targetTab: 'home',
        });
      }
      const wasEditing = Boolean(editingVideoId);
      resetVideoForm();
      setStatusNotice({
        text: wasEditing
          ? 'تم تحديث الفيديو وحفظ التعديلات لجميع المستخدمين.'
          : 'تم نشر الفيديو لجميع المستخدمين بنجاح وإضافته لصندوق الإشعارات!',
      });
    } catch {
      setStatusNotice({ text: 'تعذر حفظ الفيديو حالياً. تأكد من الاتصال بالإنترنت.', isError: true });
    } finally {
      setSavingVideo(false);
    }
  };

  const handleToggleVideoActive = async (vid: OwnerVideoItem) => {
    try {
      await saveOwnerVideoItem(user.uid, {
        id: vid.id,
        title: vid.title,
        description: vid.description,
        videoUrl: vid.videoUrl,
        thumbnailUrl: vid.thumbnailUrl,
        category: vid.category,
        isPinned: vid.isPinned,
        isActive: !vid.isActive,
      });
    } catch {
      setStatusNotice({ text: 'تعذر تحديث حالة الفيديو.', isError: true });
    }
  };

  const handleToggleVideoPin = async (vid: OwnerVideoItem) => {
    try {
      await saveOwnerVideoItem(user.uid, {
        id: vid.id,
        title: vid.title,
        description: vid.description,
        videoUrl: vid.videoUrl,
        thumbnailUrl: vid.thumbnailUrl,
        category: vid.category,
        isPinned: !vid.isPinned,
        isActive: vid.isActive,
      });
    } catch {
      setStatusNotice({ text: 'تعذر تغيير تثبيت الفيديو.', isError: true });
    }
  };

  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNotice(null);
    if (!challengeTitle.trim() || !challengePhrase.trim()) {
      setStatusNotice({ text: 'يرجى إدخال عنوان التحدي ونص الذكر.', isError: true });
      return;
    }

    setSavingChallenge(true);
    try {
      await saveCommunityChallenge(user.uid, {
        ...(editingChallengeId ? { id: editingChallengeId } : {}),
        title: challengeTitle,
        description: challengeDesc || 'شارك معنا بالذكر في أي وقت خلال اليوم',
        dhikrPhrase: challengePhrase,
        targetPerUser: challengeTargetUser,
        goalTotal: challengeGoalTotal,
        isActive: true,
      });
      const wasEditing = Boolean(editingChallengeId);
      resetChallengeForm();
      setStatusNotice({
        text: wasEditing
          ? 'تم تعديل التحدي الجماعي بنجاح.'
          : 'تم إطلاق التحدي الإيماني الجماعي للجميع بنجاح!',
      });
    } catch {
      setStatusNotice({ text: 'تعذر إطلاق التحدي حالياً.', isError: true });
    } finally {
      setSavingChallenge(false);
    }
  };

  const handleSendInstantPush = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNotice(null);
    if (!pushTitle.trim() || !pushBody.trim()) {
      setStatusNotice({ text: 'يرجى كتابة عنوان الإشعار ونصه قبل الإرسال.', isError: true });
      return;
    }

    setSendingPush(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch('/api/owner/broadcast-push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          title: pushTitle.trim(),
          body: pushBody.trim(),
          targetTab: pushTargetTab,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        totalTargets?: number;
        sentCount?: number;
        failedCount?: number;
      };
      if (!res.ok || !data.ok) {
        setStatusNotice({
          text: 'تعذر إرسال الإشعار الفوري. تحقق من اتصال الخادم وصلاحية حساب المالك.',
          isError: true,
        });
      } else if ((data.totalTargets ?? 0) === 0) {
        setStatusNotice({
          text: 'لا توجد أجهزة مفعّلة لإشعارات الخلفية على الخادم حالياً (ينضم الجهاز تلقائياً عند تفعيل الإشعارات).',
        });
      } else {
        setPushTitle('');
        setPushBody('');
        setStatusNotice({
          text: `تم إرسال الإشعار الفوري بنجاح إلى ${toArabicIndicDigits(data.sentCount ?? 0)} من أصل ${toArabicIndicDigits(data.totalTargets ?? 0)} جهاز مشترك.`,
        });
        loadPushStats();
      }
    } catch {
      setStatusNotice({ text: 'حدث خطأ أثناء الاتصال بالخادم لإرسال الإشعار.', isError: true });
    } finally {
      setSendingPush(false);
    }
  };

  const handleToggleContentActive = async (item: OwnerContentItem) => {
    try {
      await saveOwnerContentItem(user.uid, {
        id: item.id,
        kind: item.kind,
        title: item.title,
        body: item.body,
        reference: item.reference,
        ctaTab: item.ctaTab,
        actionUrl: item.actionUrl,
        ctaLabel: item.ctaLabel,
        imageUrl: item.imageUrl,
        isPinned: item.isPinned,
        isActive: !item.isActive,
      });
    } catch {
      setStatusNotice({ text: 'تعذر تحديث حالة العنصر.', isError: true });
    }
  };

  const handleToggleContentPin = async (item: OwnerContentItem) => {
    try {
      await saveOwnerContentItem(user.uid, {
        id: item.id,
        kind: item.kind,
        title: item.title,
        body: item.body,
        reference: item.reference,
        ctaTab: item.ctaTab,
        isPinned: !item.isPinned,
        isActive: item.isActive,
      });
    } catch {
      setStatusNotice({ text: 'تعذر تغيير التثبيت.', isError: true });
    }
  };

  const handleToggleChallengeActive = async (ch: CommunityChallengeItem) => {
    try {
      await saveCommunityChallenge(user.uid, {
        id: ch.id,
        title: ch.title,
        description: ch.description,
        dhikrPhrase: ch.dhikrPhrase,
        targetPerUser: ch.targetPerUser,
        goalTotal: ch.goalTotal,
        isActive: !ch.isActive,
      });
    } catch {
      setStatusNotice({ text: 'تعذر تحديث حالة التحدي.', isError: true });
    }
  };

  const handleBroadcastInstantUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || broadcastingUpdate) return;
    setStatusNotice(null);
    setBroadcastingUpdate(true);
    try {
      const idToken = await user.getIdToken();
      const res = await broadcastInstantAppUpdate({
        idToken,
        title: updateTitle,
        message: updateMessage,
        sendPush: updateAlsoSendPush,
      });
      if (!res.ok) {
        setStatusNotice({ text: 'تعذر تعميم التحديث حالياً.', isError: true });
      } else {
        setStatusNotice({
          text: `تم تعميم التحديث الفوري للجميع! (${toArabicIndicDigits(res.liveClientsNotified ?? 0)} متصل حالياً · ${toArabicIndicDigits(res.pushSentCount ?? 0)} إشعار خارجي للأجهزة)`,
        });
      }
    } catch {
      setStatusNotice({ text: 'تعذر الاتصال بالخادم لتعميم التحديث.', isError: true });
    } finally {
      setBroadcastingUpdate(false);
    }
  };

  return (
    <section
      id="owner-creator-studio"
      aria-label="استوديو الإدارة والمشرفين التفاعلي"
      className="lg:col-span-2 glass-surface bg-white dark:bg-[#0D1E18] border-2 border-[#B78428]/45 dark:border-[#E3BF73]/45 rounded-2xl sm:rounded-3xl p-4 sm:p-7 space-y-5 sm:space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D8E3DC] dark:border-[#1A332A] pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#B78428] dark:text-[#E3BF73]">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-all">
              {isOwnerAdmin
                ? `استوديو المالك التفاعلي · ${OWNER_ANALYTICS_EMAIL}`
                : `بوابة المشرف المرتبطة · ${supervisorRecord?.name} (${supervisorRecord?.roleTitle})`}
            </span>
          </div>
          <h2 className="font-amiri text-xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
            {isOwnerAdmin
              ? 'إدارة المحتوى، المشرفين، التحديثات الفورية والإشعارات'
              : 'لوحة المشرف المعتمدة والتنسيق المباشر مع المالك'}
          </h2>
          <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1]">
            {isOwnerAdmin
              ? 'تحكم كامل في الرسائل المباشرة، الإشعارات الخارجية، التحديث الفوري، إضافة المشرفين والمراسلات.'
              : 'تظهر لك هنا الأقسام والصلاحيات المرتبطة بحسابك فقط مع المراسلات الخاصة والجماعية.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-bold tabular-nums">
          {canContent && (
            <span className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693]">
              المنشورات: {toArabicIndicDigits(contentList.length)}
            </span>
          )}
          {canVideos && (
            <span className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#123A2E]/12 dark:bg-[#D4AF5A]/15 text-[#123A2E] dark:text-[#E7C97E]">
              الفيديوهات: {toArabicIndicDigits(videosList.length)}
            </span>
          )}
          {canChallenges && (
            <span className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#B78428]/12 dark:bg-[#E3BF73]/15 text-[#B78428] dark:text-[#E3BF73]">
              التحديات: {toArabicIndicDigits(challengesList.length)}
            </span>
          )}
          {isOwnerAdmin && (
            <span className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] text-[#0E1D17] dark:text-[#EDF5F1]">
              المشرفون: {toArabicIndicDigits(invitesList.length)}
            </span>
          )}
        </div>
      </div>

      {/* Permission-Gated Studio Sub-Tabs */}
      <div
        role="tablist"
        aria-label="أدوات المالك والمشرفين"
        className="flex flex-wrap gap-1.5 p-1 rounded-2xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A]"
      >
        {canContent && (
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'content'}
            onClick={() => setStudioTab('content')}
            className={`flex-1 min-w-[130px] min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              studioTab === 'content'
                ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الرسائل والترويج</span>
          </button>
        )}

        {canVideos && (
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'videos'}
            onClick={() => setStudioTab('videos')}
            className={`flex-1 min-w-[130px] min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              studioTab === 'videos'
                ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <Film className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الفيديوهات</span>
          </button>
        )}

        {canChallenges && (
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'challenges'}
            onClick={() => setStudioTab('challenges')}
            className={`flex-1 min-w-[130px] min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              studioTab === 'challenges'
                ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>التحديات</span>
          </button>
        )}

        {(canPush || canBroadcastUpdates) && (
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'push'}
            onClick={() => setStudioTab('push')}
            className={`flex-1 min-w-[140px] min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              studioTab === 'push'
                ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>إشعار وتحديث فوري</span>
          </button>
        )}

        {canReviews && (
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'reviews'}
            onClick={() => setStudioTab('reviews')}
            className={`flex-1 min-w-[130px] min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              studioTab === 'reviews'
                ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <MessageSquareHeart className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>التعليقات</span>
          </button>
        )}

        {isOwnerAdmin && (
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'supervisors'}
            onClick={() => setStudioTab('supervisors')}
            className={`flex-1 min-w-[140px] min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              studioTab === 'supervisors'
                ? 'bg-[#B78428] text-white dark:bg-[#E3BF73] dark:text-[#06110D]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>المشرفون والصلاحيات</span>
          </button>
        )}

        {isOwnerAdmin && (
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'community_admin'}
            onClick={() => setStudioTab('community_admin')}
            className={`flex-1 min-w-[145px] min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              studioTab === 'community_admin'
                ? 'bg-[#075E54] text-white dark:bg-[#25D366] dark:text-[#06110D]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>المجتمع والرئيسية</span>
          </button>
        )}

        {canMessaging && (
          <button
            type="button"
            role="tab"
            aria-selected={studioTab === 'messaging'}
            onClick={() => setStudioTab('messaging')}
            className={`flex-1 min-w-[140px] min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              studioTab === 'messaging'
                ? 'bg-[#0B5D47] text-white dark:bg-[#1EC987] dark:text-[#06110D]'
                : 'text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
            }`}
          >
            <MessageSquare className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مراسلة ومجموعات</span>
          </button>
        )}
      </div>

      {statusNotice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
            statusNotice.isError
              ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/30 dark:text-red-300'
              : 'border-[#0B5D47]/35 bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693]/35 dark:bg-[#2AD693]/12 dark:text-[#2AD693]'
          }`}
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusNotice.text}</span>
        </div>
      )}

      {/* TAB 1: PUBLISH & EDIT MESSAGES / ADHKAR / DUAS / QUOTES */}
      {studioTab === 'content' && canContent && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          <form
            onSubmit={handlePublishContent}
            className="lg:col-span-6 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 space-y-4"
          >
            {editingContentId && (
              <div className="rounded-xl border border-[#B78428]/50 bg-[#B78428]/12 px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold text-[#B78428] dark:text-[#E3BF73]">
                <span>أنت تعدّل الآن منشوراً قائماً</span>
                <button
                  type="button"
                  onClick={resetContentForm}
                  className="inline-flex items-center gap-1 underline"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إلغاء التعديل</span>
                </button>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-xs font-bold text-[#B78428] dark:text-[#E3BF73] block">
                قوالب جاهزة ملهمة (اضغط لتعبئتها وتعديلها):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CONTENT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setContentKind(tpl.kind);
                      setContentTitle(tpl.title);
                      setContentBody(tpl.body);
                      setContentReference(tpl.reference);
                      setContentCtaTab(tpl.ctaTab);
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693] hover:border-[#0B5D47] whitespace-nowrap"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  نوع الإضافة
                </label>
                <select
                  value={contentKind}
                  onChange={(e) => setContentKind(e.target.value as OwnerContentKind)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  {KIND_OPTIONS.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  زر توجيهي داخل البطاقة
                </label>
                <select
                  value={contentCtaTab}
                  onChange={(e) => setContentCtaTab(e.target.value as OwnerCtaTab)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  {CTA_TAB_OPTIONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                العنوان الرئيسي
              </label>
              <input
                type="text"
                maxLength={120}
                value={contentTitle}
                onChange={(e) => setContentTitle(e.target.value)}
                placeholder="مثال: رسالة ترحيبية أو دعاء للجميع"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                النص أو الذكر أو الحكمة
              </label>
              <textarea
                rows={4}
                maxLength={1500}
                value={contentBody}
                onChange={(e) => setContentBody(e.target.value)}
                placeholder="اكتب الرسالة الإيمانية أو الذكر الذي يظهر لجميع المستخدمين..."
                className="w-full p-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <input
                type="text"
                maxLength={160}
                value={contentReference}
                onChange={(e) => setContentReference(e.target.value)}
                placeholder="المصدر أو التوقيع (اختياري)"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
              />

              <label className="flex items-center gap-2 text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] cursor-pointer px-2">
                <input
                  type="checkbox"
                  checked={contentPinned}
                  onChange={(e) => setContentPinned(e.target.checked)}
                  className="w-4 h-4 accent-[#0B5D47]"
                />
                <span>تثبيت في مقدمة الشاشة الرئيسية</span>
              </label>
            </div>

            <div className="rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white/70 dark:bg-[#0D1E18]/70 p-3 space-y-2.5">
              <p className="text-[11px] font-bold text-[#B78428] dark:text-[#E3BF73]">
                إعدادات الترويج والروابط الخارجية (اختياري — مثالي لترويج حساب أو منتج أو قناة):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="url"
                  maxLength={500}
                  value={contentActionUrl}
                  onChange={(e) => setContentActionUrl(e.target.value)}
                  placeholder="رابط خارجي للانتقال (https://...)"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                />
                <input
                  type="text"
                  maxLength={60}
                  value={contentCtaLabel}
                  onChange={(e) => setContentCtaLabel(e.target.value)}
                  placeholder="اسم الزر (مثال: تصفح الآن / تواصل)"
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>
              <input
                type="url"
                maxLength={500}
                value={contentImageUrl}
                onChange={(e) => setContentImageUrl(e.target.value)}
                placeholder="رابط صورة الترويج أو الإعلان (اختياري)"
                className="w-full min-h-[40px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
              />
              {!editingContentId && (
                <label className="flex items-center gap-2 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={autoPushContent}
                    onChange={(e) => setAutoPushContent(e.target.checked)}
                    className="w-4 h-4 accent-[#0B5D47]"
                  />
                  <span>إرسال إشعار فوري خارج التطبيق لجميع الأجهزة عند النشر</span>
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={savingContent}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>
                {savingContent
                  ? 'جاري الحفظ...'
                  : editingContentId
                  ? 'حفظ تعديلات المنشور للجميع'
                  : 'نشر الآن لجميع المستخدمين'}
              </span>
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              المنشورات والأذكار التي صنعتها ({toArabicIndicDigits(contentList.length)})
            </h3>

            {contentList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#C4D4CA] dark:border-[#254439] p-6 text-center text-xs text-[#495E55] dark:text-[#93ACA1]">
                لم تنشر أي رسالة أو ذكر عام بعد. اختر قالباً جاهزاً أو اكتب رسالتك الأولى وستصل فوراً للجميع!
              </div>
            ) : (
              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                {contentList.map((item) => {
                  const kindLabel = KIND_OPTIONS.find((k) => k.id === item.kind)?.label ?? item.kind;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-4 space-y-2.5 ${
                        item.isActive
                          ? 'border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#F2F6F4] dark:bg-[#06110D]'
                          : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4]/50 dark:bg-[#06110D]/40 opacity-70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-[#B78428] dark:text-[#E3BF73]">
                            {kindLabel}
                          </span>
                          {item.isPinned && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B5D47] dark:text-[#2AD693]">
                              <Pin className="w-3 h-3" aria-hidden="true" />
                              مثبّت
                            </span>
                          )}
                          <span className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1]">
                            · {item.isActive ? 'ظاهر للجميع' : 'مخفي مؤقتاً'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingContentId(item.id);
                              setContentKind(item.kind);
                              setContentTitle(item.title);
                              setContentBody(item.body);
                              setContentReference(item.reference);
                              setContentCtaTab(item.ctaTab);
                              setContentActionUrl(item.actionUrl || '');
                              setContentCtaLabel(item.ctaLabel || '');
                              setContentImageUrl(item.imageUrl || '');
                              setContentPinned(item.isPinned);
                            }}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleContentPin(item)}
                            title={item.isPinned ? 'إلغاء التثبيت' : 'تثبيت بالأعلى'}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] hover:text-[#0B5D47]"
                          >
                            {item.isPinned ? 'فك التثبيت' : 'تثبيت'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleContentActive(item)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1"
                          >
                            {item.isActive ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>إخفاء</span>
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>إظهار</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteOwnerContentItem(item.id)}
                            aria-label="حذف المنشور"
                            className="min-h-[34px] min-w-[34px] rounded-lg border border-red-300 dark:border-red-800/60 text-red-700 dark:text-red-300 flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <h4 className="font-amiri text-lg font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                        {item.body}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: OWNER VIDEOS MANAGER (FULL CONTROL FOR ALL USERS) */}
      {studioTab === 'videos' && canVideos && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          <form
            onSubmit={handleSaveVideo}
            className="lg:col-span-6 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 space-y-4"
          >
            {editingVideoId && (
              <div className="rounded-xl border border-[#B78428]/50 bg-[#B78428]/12 px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold text-[#B78428] dark:text-[#E3BF73]">
                <span>أنت تعدّل الآن فيديو قائماً</span>
                <button
                  type="button"
                  onClick={resetVideoForm}
                  className="inline-flex items-center gap-1 underline"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إلغاء التعديل</span>
                </button>
              </div>
            )}

            <div className="space-y-1">
              <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                إضافة أو تعديل فيديو لجميع المستخدمين
              </h3>
              <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                يدعم روابط YouTube أو TikTok أو ملفات MP4 المباشرة — يظهر في الواجهة ويبقى محفوظاً داخل التطبيق بدون نت.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  تصنيف الفيديو
                </label>
                <select
                  value={videoCategory}
                  onChange={(e) => setVideoCategory(e.target.value as OwnerVideoCategory)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  {VIDEO_CATEGORY_OPTIONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  عنوان الفيديو
                </label>
                <input
                  type="text"
                  maxLength={140}
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  placeholder="مثال: تلاوة خاشعة أو شرح ميزة جديدة"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                رابط الفيديو (YouTube / TikTok / MP4)
              </label>
              <input
                type="url"
                maxLength={600}
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... أو رابط mp4"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                رابط صورة مصغّرة للفيديو (اختياري)
              </label>
              <input
                type="url"
                maxLength={600}
                value={videoThumbnailUrl}
                onChange={(e) => setVideoThumbnailUrl(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs text-[#0E1D17] dark:text-[#EDF5F1]"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                وصف الفيديو (يظهر للمستخدمين حتى بدون نت)
              </label>
              <textarea
                rows={3}
                maxLength={800}
                value={videoDescription}
                onChange={(e) => setVideoDescription(e.target.value)}
                placeholder="نبذة مختصرة عن محتوى الفيديو أو فائدته..."
                className="w-full p-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] resize-none"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={videoPinned}
                  onChange={(e) => setVideoPinned(e.target.checked)}
                  className="w-4 h-4 accent-[#0B5D47]"
                />
                <span>تثبيت الفيديو في مقدمة قائمة الفيديوهات</span>
              </label>

              {!editingVideoId && (
                <label className="flex items-center gap-2 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoPushVideo}
                    onChange={(e) => setAutoPushVideo(e.target.checked)}
                    className="w-4 h-4 accent-[#0B5D47]"
                  />
                  <span>إرسال إشعار فوري لجميع المستخدمين عند نشر الفيديو</span>
                </label>
              )}
            </div>

            <button
              type="submit"
              disabled={savingVideo}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Film className="w-4 h-4" aria-hidden="true" />
              <span>
                {savingVideo
                  ? 'جاري الحفظ...'
                  : editingVideoId
                  ? 'حفظ تعديلات الفيديو'
                  : 'نشر الفيديو لجميع المستخدمين'}
              </span>
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              مكتبة فيديوهات المالك ({toArabicIndicDigits(videosList.length)})
            </h3>

            {videosList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#C4D4CA] dark:border-[#254439] p-6 text-center text-xs text-[#495E55] dark:text-[#93ACA1]">
                لم تنشر أي فيديو بعد. أضف أول فيديو هنا ليظهر للجميع مع تحكم كامل في التعديل والتثبيت والإخفاء والحذف!
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {videosList.map((vid) => {
                  const catLabel =
                    VIDEO_CATEGORY_OPTIONS.find((c) => c.id === vid.category)?.label ?? vid.category;
                  return (
                    <div
                      key={vid.id}
                      className={`rounded-2xl border p-4 space-y-2.5 ${
                        vid.isActive
                          ? 'border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#F2F6F4] dark:bg-[#06110D]'
                          : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4]/50 dark:bg-[#06110D]/40 opacity-70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                          <span className="text-[#B78428] dark:text-[#E3BF73]">{catLabel}</span>
                          {vid.isPinned && (
                            <span className="inline-flex items-center gap-1 text-[#0B5D47] dark:text-[#2AD693]">
                              <Pin className="w-3 h-3" aria-hidden="true" />
                              مثبّت
                            </span>
                          )}
                          <span className="text-[#495E55] dark:text-[#93ACA1]">
                            · {vid.isActive ? 'ظاهر للجميع' : 'مخفي مؤقتاً'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingVideoId(vid.id);
                              setVideoTitle(vid.title);
                              setVideoDescription(vid.description);
                              setVideoUrl(vid.videoUrl);
                              setVideoThumbnailUrl(vid.thumbnailUrl ?? '');
                              setVideoCategory(vid.category);
                              setVideoPinned(vid.isPinned);
                            }}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleVideoPin(vid)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1]"
                          >
                            {vid.isPinned ? 'فك التثبيت' : 'تثبيت'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleVideoActive(vid)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center gap-1"
                          >
                            {vid.isActive ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>إخفاء</span>
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>إظهار</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteOwnerVideoItem(vid.id)}
                            aria-label="حذف الفيديو"
                            className="min-h-[34px] min-w-[34px] rounded-lg border border-red-300 dark:border-red-800/60 text-red-700 dark:text-red-300 flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <h4 className="font-amiri text-lg font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                        {vid.title}
                      </h4>
                      {vid.description && (
                        <p className="text-xs text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
                          {vid.description}
                        </p>
                      )}
                      <p dir="ltr" className="text-[11px] text-[#0B5D47] dark:text-[#2AD693] truncate text-right">
                        {vid.videoUrl}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: COMMUNITY CHALLENGES BUILDER */}
      {studioTab === 'challenges' && canChallenges && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          <form
            onSubmit={handleCreateChallenge}
            className="lg:col-span-6 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 space-y-4"
          >
            {editingChallengeId && (
              <div className="rounded-xl border border-[#B78428]/50 bg-[#B78428]/12 px-3 py-2 flex items-center justify-between gap-2 text-xs font-bold text-[#B78428] dark:text-[#E3BF73]">
                <span>أنت تعدّل الآن تحدياً قائماً</span>
                <button
                  type="button"
                  onClick={resetChallengeForm}
                  className="inline-flex items-center gap-1 underline"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إلغاء التعديل</span>
                </button>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-xs font-bold text-[#B78428] dark:text-[#E3BF73] block">
                أفكار تحديات جماعية جاهزة (تجمع ذِكر كل المستخدمين في عداد مشترك):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CHALLENGE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setChallengeTitle(tpl.title);
                      setChallengeDesc(tpl.description);
                      setChallengePhrase(tpl.dhikrPhrase);
                      setChallengeTargetUser(tpl.targetPerUser);
                      setChallengeGoalTotal(tpl.goalTotal);
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693] hover:border-[#0B5D47] whitespace-nowrap"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                اسم التحدي الإيماني
              </label>
              <input
                type="text"
                maxLength={120}
                value={challengeTitle}
                onChange={(e) => setChallengeTitle(e.target.value)}
                placeholder="مثال: تحدي الصلاة على النبي ﷺ — على مدار ٢٤ ساعة"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                عبارة الذكر التي سيضغط عليها المستخدمون
              </label>
              <input
                type="text"
                maxLength={300}
                value={challengePhrase}
                onChange={(e) => setChallengePhrase(e.target.value)}
                placeholder="مثال: اللهم صلِّ وسلم على نبينا محمد ﷺ"
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm font-amiri text-[#0E1D17] dark:text-[#EDF5F1]"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                وصف مختصر محفّز للمشاركين
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={challengeDesc}
                onChange={(e) => setChallengeDesc(e.target.value)}
                placeholder="كلمة تشجيعية تحثّ المستخدمين على المشاركة اليومية..."
                className="w-full p-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs text-[#0E1D17] dark:text-[#EDF5F1] resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  ورد الفرد المقترح
                </label>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={challengeTargetUser}
                  onChange={(e) => setChallengeTargetUser(Math.max(1, Number(e.target.value) || 33))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-bold tabular-nums text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  الهدف الجماعي الكلي
                </label>
                <input
                  type="number"
                  min={10}
                  max={100000000}
                  value={challengeGoalTotal}
                  onChange={(e) => setChallengeGoalTotal(Math.max(10, Number(e.target.value) || 1000))}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-bold tabular-nums text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingChallenge}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#B78428] hover:bg-[#996B1D] dark:bg-[#E3BF73] dark:hover:bg-[#E5C98E] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>
                {savingChallenge
                  ? 'جاري الحفظ...'
                  : editingChallengeId
                  ? 'حفظ تعديلات التحدي'
                  : 'إطلاق التحدي التفاعلي للجميع'}
              </span>
            </button>
          </form>

          <div className="lg:col-span-6 space-y-3">
            <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              التحديات الإيمانية الجارية ({toArabicIndicDigits(challengesList.length)})
            </h3>

            {challengesList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#C4D4CA] dark:border-[#254439] p-6 text-center text-xs text-[#495E55] dark:text-[#93ACA1]">
                أطلق أول تحدٍ جماعي الآن ليتفاعل المستخدمون معه في القائمة الرئيسية مع عداد مشاركة حي!
              </div>
            ) : (
              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                {challengesList.map((ch) => {
                  const pct = Math.min(100, Math.round((ch.totalCompletions / Math.max(1, ch.goalTotal)) * 100));
                  return (
                    <div
                      key={ch.id}
                      className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Flame className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
                          <span className="font-bold text-sm text-[#0E1D17] dark:text-[#EDF5F1]">
                            {ch.title}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingChallengeId(ch.id);
                              setChallengeTitle(ch.title);
                              setChallengeDesc(ch.description);
                              setChallengePhrase(ch.dhikrPhrase);
                              setChallengeTargetUser(ch.targetPerUser);
                              setChallengeGoalTotal(ch.goalTotal);
                            }}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>تعديل</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleChallengeActive(ch)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693]"
                          >
                            {ch.isActive ? 'نشط · إيقاف' : 'متوقف · تفعيل'}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCommunityChallenge(ch.id)}
                            aria-label="حذف التحدي"
                            className="min-h-[34px] min-w-[34px] rounded-lg border border-red-300 dark:border-red-800/60 text-red-700 dark:text-red-300 flex items-center justify-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      <p className="font-amiri text-base text-[#0B5D47] dark:text-[#2AD693]">
                        {ch.dhikrPhrase}
                      </p>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                          <span>
                            مشاركون: {toArabicIndicDigits(ch.participantsCount)} · إجمالي الأذكار:{' '}
                            {toArabicIndicDigits(ch.totalCompletions)} / {toArabicIndicDigits(ch.goalTotal)}
                          </span>
                          <span>{toArabicIndicDigits(pct)}٪</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#D8E3DC] dark:bg-[#1A332A] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0B5D47] dark:bg-[#2AD693] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: INSTANT PUSH & LIVE UPDATE BROADCAST */}
      {studioTab === 'push' && (canPush || canBroadcastUpdates) && (
        <div className="space-y-5">
          {canBroadcastUpdates && (
            <form
              onSubmit={handleBroadcastInstantUpdate}
              className="rounded-2xl border-2 border-[#B78428]/55 dark:border-[#E3BF73]/55 bg-gradient-to-br from-[#FAF6EE] to-white dark:from-[#08241C] dark:to-[#06110D] p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#B78428] text-white dark:bg-[#E3BF73] dark:text-[#06110D] flex items-center justify-center shrink-0">
                    <Rocket className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                      تعميم ونشر التحديث الفوري لجميع المستخدمين
                    </h3>
                    <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1]">
                      يُحدّث نسخة التطبيق عند كل المتصلين لحظياً ويمسح الكاش القديم مع إرسال تنبيه خارج التطبيق.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                    عنوان التحديث الفوري
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={updateTitle}
                    onChange={(e) => setUpdateTitle(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={updateAlsoSendPush}
                      onChange={(e) => setUpdateAlsoSendPush(e.target.checked)}
                      className="w-4 h-4 accent-[#0B5D47]"
                    />
                    <span>إرسال إشعار خارج التطبيق لكل الأجهزة مع التحديث</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  رسالة تفاصيل التحديث
                </label>
                <textarea
                  rows={2}
                  maxLength={320}
                  value={updateMessage}
                  onChange={(e) => setUpdateMessage(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={broadcastingUpdate}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2 rounded-xl bg-[#B78428] hover:bg-[#996B1D] dark:bg-[#E3BF73] dark:hover:bg-[#E5C98E] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Rocket className="w-4 h-4" aria-hidden="true" />
                <span>{broadcastingUpdate ? 'جاري تعميم التحديث...' : 'نشر وتعميم التحديث للجميع الآن'}</span>
              </button>
            </form>
          )}

          {canPush && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
              <form
                onSubmit={handleSendInstantPush}
                className="lg:col-span-7 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 space-y-4"
              >
            <div className="space-y-2">
              <span className="text-xs font-bold text-[#B78428] dark:text-[#E3BF73] block">
                إشعارات سريعة جاهزة (تصل لشاشات القفل حتى لو التطبيق مغلق):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PUSH_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setPushTitle(tpl.title);
                      setPushBody(tpl.body);
                      setPushTargetTab(tpl.targetTab);
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#0B5D47] dark:text-[#2AD693] whitespace-nowrap"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  عنوان الإشعار
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={pushTitle}
                  onChange={(e) => setPushTitle(e.target.value)}
                  placeholder="مثال: تنبيه هام أو تذكير إيماني"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  عند الضغط على الإشعار يفتح قسم
                </label>
                <select
                  value={pushTargetTab}
                  onChange={(e) => setPushTargetTab(e.target.value as Exclude<OwnerCtaTab, 'none'>)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1]"
                >
                  {PUSH_TARGET_TABS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                نص الإشعار الخارجي
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={pushBody}
                onChange={(e) => setPushBody(e.target.value)}
                placeholder="اكتب الرسالة المختصرة التي ستظهر في شريط إشعارات جميع المستخدمين المشتركين..."
                className="w-full p-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={sendingPush}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <BellRing className="w-4 h-4" aria-hidden="true" />
              <span>{sendingPush ? 'جاري الإرسال لكل الأجهزة...' : 'إرسال إشعار فوري لجميع الأجهزة الآن'}</span>
            </button>
          </form>

          <div className="lg:col-span-5 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                جاهزية أجهزة الإشعارات
              </h3>
              <button
                type="button"
                onClick={loadPushStats}
                disabled={loadingPushStats}
                className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold inline-flex items-center gap-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingPushStats ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>تحديث</span>
              </button>
            </div>

            {pushStats ? (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                  <div className="rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] p-3">
                    <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1] block">
                      أجهزة مفعّلة للإشعارات
                    </span>
                    <span className="text-xl font-bold text-[#0B5D47] dark:text-[#2AD693]">
                      {toArabicIndicDigits(pushStats.totalEnabled)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] p-3">
                    <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1] block">
                      قنوات Web Push نشطة
                    </span>
                    <span className="text-xl font-bold text-[#B78428] dark:text-[#E3BF73]">
                      {toArabicIndicDigits(pushStats.webPushCount)}
                    </span>
                  </div>
                </div>

                {pushStats.cities.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#495E55] dark:text-[#93ACA1] block">
                      توزيع المشتركين حسب المدينة:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {pushStats.cities.map((c) => (
                        <span
                          key={c.name}
                          className="px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold"
                        >
                          {c.name}: {toArabicIndicDigits(c.count)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
                جاري فحص الأجهزة المشتركة في خدمة الإشعارات الخلفية...
              </p>
            )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PUBLIC REVIEWS MODERATION */}
      {studioTab === 'reviews' && canReviews && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              تعليقات وتقييمات المستخدمين الظاهرة للجميع ({toArabicIndicDigits(reviewsList.length)})
            </h3>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#495E55] dark:text-[#93ACA1]">
              <Sparkles className="w-3.5 h-3.5 text-[#B78428]" aria-hidden="true" />
              <span>يمكنك حذف أي تعليق غير لائق بصفتك المالك</span>
            </span>
          </div>

          {reviewsList.length === 0 ? (
            <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-6 text-center text-xs text-[#495E55] dark:text-[#93ACA1]">
              لا توجد تعليقات منشورة بعد.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[460px] overflow-y-auto pr-1">
              {reviewsList.map((rev) => (
                <div
                  key={rev.uid}
                  className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-[#0E1D17] dark:text-[#EDF5F1]">
                        {rev.authorName}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating
                                ? 'text-[#B78428] fill-[#B78428] dark:text-[#E3BF73] dark:fill-[#E3BF73]'
                                : 'text-[#C4D4CA] dark:text-[#254439]'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>

                  <div className="flex items-center justify-end pt-1">
                    {confirmDeleteReviewUid === rev.uid ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteAppReview(rev.uid);
                            setConfirmDeleteReviewUid(null);
                          }}
                          className="min-h-[34px] px-3 py-1 rounded-lg bg-red-700 text-white text-[11px] font-bold"
                        >
                          تأكيد الحذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteReviewUid(null)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] text-[11px] font-semibold"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteReviewUid(rev.uid)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-red-300 dark:border-red-800/60 text-red-700 dark:text-red-300 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>حذف التعليق</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: OWNER SUPERVISORS & LINKED PERMISSIONS */}
      {studioTab === 'supervisors' && isOwnerAdmin && (
        <OwnerSupervisorsManager
          user={user}
          invitesList={invitesList}
          supervisorsRoster={supervisorsRoster}
          onOpenDirectChannel={(channelId) => {
            setPreferredChannelId(channelId);
            setStudioTab('messaging');
          }}
        />
      )}

      {/* TAB 6B: OWNER COMMUNITY SPACES & HOME SCREEN BOARD */}
      {studioTab === 'community_admin' && isOwnerAdmin && (
        <OwnerCommunityControlPanel user={user} />
      )}

      {/* TAB 7: PRIVATE 1-ON-1 & GROUP TEAM MESSAGING */}
      {studioTab === 'messaging' && canMessaging && (
        <TeamChatPanel
          user={user}
          isOwnerAdmin={isOwnerAdmin}
          mySupervisorRecord={supervisorRecord}
          supervisorsRoster={supervisorsRoster}
          invitesList={invitesList}
          preferredChannelId={preferredChannelId}
        />
      )}
    </section>
  );
};
