import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';

export type CommunitySpaceType = 'channel' | 'group';
export type CommunityMessageType = 'text' | 'announcement' | 'task' | 'dua';
export type CommunitySenderRole = 'owner' | 'creator' | 'member';

export interface MemberProfile {
  uid: string;
  memberNumber: string; // 6 digits
  displayName: string;
}

export interface CommunitySpace {
  id: string;
  type: CommunitySpaceType;
  title: string;
  description: string;
  creatorUid: string;
  creatorName: string;
  creatorMemberNumber: string;
  memberUids: string[];
  memberNumbers: string[];
  memberNames: Record<string, { name: string; num: string }>;
  isPublic: boolean;
  isLocked: boolean;
  isSuspended: boolean;
  isFeatured: boolean;
  pinnedMessageId?: string;
  pinnedMessageText?: string;
  pinnedMessageBy?: string;
  lastMessageText: string;
  lastMessageSenderName: string;
  lastMessageAtMs: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CommunityMessage {
  id: string;
  spaceId: string;
  senderUid: string;
  senderName: string;
  senderMemberNumber: string;
  senderRole: CommunitySenderRole;
  text: string;
  messageType: CommunityMessageType;
  replyToId?: string;
  replyToText?: string;
  replyToSender?: string;
  reactions?: Record<string, string[]>;
  editedAtMs?: number;
  createdAtMs: number;
}

export type HomeBoardActionType =
  | 'none'
  | 'chat'
  | 'quran'
  | 'taahad'
  | 'prayers'
  | 'adhkar'
  | 'tasbih'
  | 'qibla'
  | 'quiz'
  | 'radio'
  | 'ai_scholar';

export interface OwnerHomeBoard {
  id: 'homeBoard';
  showPrayerStrip: boolean;
  showShortcutsStrip: boolean;
  showFeaturedCard: boolean;
  featuredBadge: string;
  featuredTitle: string;
  featuredBody: string;
  featuredActionType: HomeBoardActionType;
  featuredSpaceId: string;
  dailyGoalEnabled: boolean;
  dailyGoalTitle: string;
  dailyGoalSubtitle: string;
  dailyGoalTarget: number;
  bannerEnabled: boolean;
  bannerText: string;
  aiAssistantEnabled: boolean;
  communityChatEnabled: boolean;
  allowNewSpacesCreation: boolean;
  floatingButtonsLocked: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  globalFloatNotice: string;
  ownerFeaturedSurah: number;
  taahadFeaturedEnabled: boolean;
  updatedAtMs: number;
}

export const DEFAULT_OWNER_HOME_BOARD: OwnerHomeBoard = {
  id: 'homeBoard',
  showPrayerStrip: true,
  showShortcutsStrip: true,
  showFeaturedCard: true,
  featuredBadge: 'إشراف المالك · المجتمع',
  featuredTitle: 'تواصل عبر القنوات والمجموعات بالأرقام فقط',
  featuredBody:
    'أنشئ قناتك أو مجموعتك الخاصة وأضف أحبابك برقم العضوية المكون من ٦ أرقام بكل خصوصية وأمان، وتابع أوقات الصلاة والأذكار يومياً.',
  featuredActionType: 'chat',
  featuredSpaceId: '',
  dailyGoalEnabled: true,
  dailyGoalTitle: 'هدف الذكر اليومي المشترك',
  dailyGoalSubtitle: 'أكثر من قول: سبحان الله وبحمده، سبحان الله العظيم',
  dailyGoalTarget: 100,
  bannerEnabled: false,
  bannerText: '',
  aiAssistantEnabled: true,
  communityChatEnabled: true,
  allowNewSpacesCreation: true,
  floatingButtonsLocked: false,
  maintenanceMode: false,
  maintenanceMessage: '',
  globalFloatNotice: '',
  ownerFeaturedSurah: 18,
  taahadFeaturedEnabled: true,
  updatedAtMs: 0,
};

function clampStr(val: string, maxLen: number): string {
  return String(val || '').slice(0, maxLen);
}

function extractTsMs(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (raw && typeof raw === 'object' && 'toMillis' in raw && typeof (raw as { toMillis: () => number }).toMillis === 'function') {
    return (raw as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function parseReactions(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(v)) {
      const uids = v.filter((u): u is string => typeof u === 'string' && u.length > 0).slice(0, 50);
      if (uids.length > 0) out[k.slice(0, 8)] = uids;
    }
  }
  return out;
}

function parseMemberNames(raw: unknown): Record<string, { name: string; num: string }> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, { name: string; num: string }> = {};
  for (const [uid, val] of Object.entries(raw as Record<string, unknown>)) {
    if (val && typeof val === 'object') {
      const o = val as Record<string, unknown>;
      out[uid] = {
        name: typeof o.name === 'string' ? o.name.slice(0, 80) : 'عضو',
        num: typeof o.num === 'string' && /^\d{6}$/.test(o.num) ? o.num : '000000',
      };
    } else if (typeof val === 'string') {
      out[uid] = { name: val.slice(0, 80), num: '000000' };
    }
  }
  return out;
}

function parseSpaceDoc(id: string, d: Record<string, unknown>): CommunitySpace {
  const createdAtMs = extractTsMs(d.createdAt);
  const updatedAtMs = extractTsMs(d.updatedAt);
  return {
    id,
    type: d.type === 'channel' ? 'channel' : 'group',
    title: typeof d.title === 'string' ? d.title : 'محادثة',
    description: typeof d.description === 'string' ? d.description : '',
    creatorUid: typeof d.creatorUid === 'string' ? d.creatorUid : '',
    creatorName: typeof d.creatorName === 'string' ? d.creatorName : 'عضو',
    creatorMemberNumber:
      typeof d.creatorMemberNumber === 'string' && /^\d{6}$/.test(d.creatorMemberNumber)
        ? d.creatorMemberNumber
        : '100000',
    memberUids: Array.isArray(d.memberUids)
      ? d.memberUids.filter((u): u is string => typeof u === 'string' && u.length > 0)
      : [],
    memberNumbers: Array.isArray(d.memberNumbers)
      ? d.memberNumbers.filter((n): n is string => typeof n === 'string' && /^\d{6}$/.test(n))
      : [],
    memberNames: parseMemberNames(d.memberNames),
    isPublic: Boolean(d.isPublic),
    isLocked: Boolean(d.isLocked),
    isSuspended: Boolean(d.isSuspended),
    isFeatured: Boolean(d.isFeatured),
    pinnedMessageId: typeof d.pinnedMessageId === 'string' ? d.pinnedMessageId : undefined,
    pinnedMessageText: typeof d.pinnedMessageText === 'string' ? d.pinnedMessageText : undefined,
    pinnedMessageBy: typeof d.pinnedMessageBy === 'string' ? d.pinnedMessageBy : undefined,
    lastMessageText: typeof d.lastMessageText === 'string' ? d.lastMessageText : '',
    lastMessageSenderName: typeof d.lastMessageSenderName === 'string' ? d.lastMessageSenderName : '',
    lastMessageAtMs: typeof d.lastMessageAtMs === 'number' ? d.lastMessageAtMs : updatedAtMs,
    createdAtMs,
    updatedAtMs,
  };
}

function generateSixDigitNumber(): string {
  return String(100000 + Math.floor(Math.random() * 900000));
}

/**
 * Ensures the signed-in user has a permanent unique 6-digit numeric member ID
 * with zero email or phone PII stored in public directories.
 */
export async function ensureMyMemberProfile(
  uid: string,
  preferredDisplayName: string
): Promise<MemberProfile> {
  const cleanName = clampStr((preferredDisplayName || 'عضو الحمدلله').trim() || 'عضو الحمدلله', 80);
  const profileRef = doc(db, 'userPublicProfiles', uid);
  const existingSnap = await getDoc(profileRef);
  if (existingSnap.exists()) {
    const d = existingSnap.data();
    const num = typeof d.memberNumber === 'string' && /^\d{6}$/.test(d.memberNumber) ? d.memberNumber : '';
    if (num) {
      return {
        uid,
        memberNumber: num,
        displayName: typeof d.displayName === 'string' && d.displayName ? d.displayName : cleanName,
      };
    }
  }

  // Generate an unused 6-digit member number (retry on rare collision)
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = generateSixDigitNumber();
    const numRef = doc(db, 'memberNumbers', candidate);
    const numSnap = await getDoc(numRef);
    if (numSnap.exists()) continue;

    const batch = writeBatch(db);
    batch.set(numRef, {
      memberNumber: candidate,
      uid,
      displayName: cleanName,
      createdAt: serverTimestamp(),
    });
    batch.set(profileRef, {
      uid,
      memberNumber: candidate,
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { uid, memberNumber: candidate, displayName: cleanName };
  }

  throw new Error('Could not allocate unique member number');
}

export async function lookupMemberByNumber(rawNumber: string): Promise<MemberProfile | null> {
  const cleaned = rawNumber.replace(/[^\d]/g, '').slice(0, 6);
  if (!/^\d{6}$/.test(cleaned)) return null;
  const snap = await getDoc(doc(db, 'memberNumbers', cleaned));
  if (!snap.exists()) return null;
  const d = snap.data();
  if (typeof d.uid !== 'string' || !d.uid) return null;
  return {
    uid: d.uid,
    memberNumber: cleaned,
    displayName: typeof d.displayName === 'string' && d.displayName ? d.displayName : 'عضو',
  };
}

export async function updateMyMemberDisplayName(
  profile: MemberProfile,
  newName: string
): Promise<MemberProfile> {
  const cleanName = clampStr(newName.trim() || profile.displayName, 80);
  const batch = writeBatch(db);
  batch.update(doc(db, 'userPublicProfiles', profile.uid), {
    displayName: cleanName,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'memberNumbers', profile.memberNumber), {
    displayName: cleanName,
  });
  await batch.commit();
  return { ...profile, displayName: cleanName };
}

export async function createCommunitySpace(params: {
  creator: MemberProfile;
  type: CommunitySpaceType;
  title: string;
  description: string;
  isPublic: boolean;
  extraMembers: MemberProfile[];
}): Promise<CommunitySpace> {
  const spaceId = `sp_${params.type === 'channel' ? 'ch' : 'gr'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanTitle = clampStr(
    params.title.trim() || (params.type === 'channel' ? 'قناة جديدة' : 'مجموعة جديدة'),
    100
  );
  const cleanDesc = clampStr(params.description.trim(), 300);

  const memberMap = new Map<string, MemberProfile>();
  memberMap.set(params.creator.uid, params.creator);
  for (const m of params.extraMembers) {
    if (m.uid && /^\d{6}$/.test(m.memberNumber)) memberMap.set(m.uid, m);
  }
  const allMembers = Array.from(memberMap.values()).slice(0, 100);
  const memberUids = allMembers.map((m) => m.uid);
  const memberNumbers = Array.from(new Set(allMembers.map((m) => m.memberNumber))).slice(0, 100);
  const memberNames: Record<string, { name: string; num: string }> = {};
  for (const m of allMembers) {
    memberNames[m.uid] = { name: clampStr(m.displayName, 80), num: m.memberNumber };
  }

  const payload = {
    id: spaceId,
    type: params.type,
    title: cleanTitle,
    description: cleanDesc,
    creatorUid: params.creator.uid,
    creatorName: clampStr(params.creator.displayName, 80),
    creatorMemberNumber: params.creator.memberNumber,
    memberUids,
    memberNumbers,
    memberNames,
    isPublic: params.isPublic,
    isLocked: false,
    isSuspended: false,
    isFeatured: false,
    lastMessageText: '',
    lastMessageSenderName: '',
    lastMessageAtMs: Date.now(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'communitySpaces', spaceId), payload);

  return {
    ...payload,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export function subscribeCommunitySpaces(params: {
  uid: string;
  isOwner: boolean;
  onData: (spaces: CommunitySpace[]) => void;
}): () => void {
  if (!params.uid) {
    params.onData([]);
    return () => {};
  }

  if (params.isOwner) {
    const q = query(collection(db, 'communitySpaces'), orderBy('updatedAt', 'desc'), limit(80));
    return onSnapshot(
      q,
      (snap) => {
        const list: CommunitySpace[] = [];
        snap.forEach((docSnap) => list.push(parseSpaceDoc(docSnap.id, docSnap.data())));
        list.sort((a, b) => (b.lastMessageAtMs || b.updatedAtMs) - (a.lastMessageAtMs || a.updatedAtMs));
        params.onData(list);
      },
      () => {}
    );
  }

  const mineMap = new Map<string, CommunitySpace>();
  const pubMap = new Map<string, CommunitySpace>();
  const emit = () => {
    const combined = new Map<string, CommunitySpace>();
    for (const [k, v] of pubMap.entries()) combined.set(k, v);
    for (const [k, v] of mineMap.entries()) combined.set(k, v);
    const sorted = Array.from(combined.values()).sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return (b.lastMessageAtMs || b.updatedAtMs) - (a.lastMessageAtMs || a.updatedAtMs);
    });
    params.onData(sorted);
  };

  const unsubMine = onSnapshot(
    query(collection(db, 'communitySpaces'), where('memberUids', 'array-contains', params.uid), limit(60)),
    (snap) => {
      mineMap.clear();
      snap.forEach((d) => mineMap.set(d.id, parseSpaceDoc(d.id, d.data())));
      emit();
    },
    () => {}
  );

  const unsubPub = onSnapshot(
    query(
      collection(db, 'communitySpaces'),
      where('isPublic', '==', true),
      where('isSuspended', '==', false),
      limit(50)
    ),
    (snap) => {
      pubMap.clear();
      snap.forEach((d) => pubMap.set(d.id, parseSpaceDoc(d.id, d.data())));
      emit();
    },
    () => {}
  );

  return () => {
    unsubMine();
    unsubPub();
  };
}

export function subscribeSpaceMessages(
  spaceId: string,
  onData: (messages: CommunityMessage[]) => void
): () => void {
  const safeId = clampStr(spaceId.replace(/[^a-zA-Z0-9_-]/g, ''), 128);
  if (!safeId) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, 'communitySpaces', safeId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CommunityMessage[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const mt = d.messageType;
        const messageType: CommunityMessageType =
          mt === 'announcement' || mt === 'task' || mt === 'dua' ? mt : 'text';
        const sr = d.senderRole;
        const senderRole: CommunitySenderRole =
          sr === 'owner' || sr === 'creator' ? sr : 'member';
        list.push({
          id: docSnap.id,
          spaceId: safeId,
          senderUid: typeof d.senderUid === 'string' ? d.senderUid : '',
          senderName: typeof d.senderName === 'string' ? d.senderName : 'عضو',
          senderMemberNumber:
            typeof d.senderMemberNumber === 'string' && /^\d{6}$/.test(d.senderMemberNumber)
              ? d.senderMemberNumber
              : '000000',
          senderRole,
          text: typeof d.text === 'string' ? d.text : '',
          messageType,
          replyToId: typeof d.replyToId === 'string' ? d.replyToId : undefined,
          replyToText: typeof d.replyToText === 'string' ? d.replyToText : undefined,
          replyToSender: typeof d.replyToSender === 'string' ? d.replyToSender : undefined,
          reactions: parseReactions(d.reactions),
          editedAtMs: typeof d.editedAtMs === 'number' ? d.editedAtMs : undefined,
          createdAtMs: extractTsMs(d.createdAt),
        });
      });
      onData(list);
    },
    () => {}
  );
}

export async function sendCommunityMessage(params: {
  space: CommunitySpace;
  sender: MemberProfile;
  senderRole: CommunitySenderRole;
  text: string;
  messageType?: CommunityMessageType;
  replyTo?: { id: string; text: string; senderName: string } | null;
}): Promise<void> {
  const cleanText = clampStr(params.text.trim(), 1500);
  if (!cleanText) return;
  const msgId = `cm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const payload: Record<string, unknown> = {
    id: msgId,
    spaceId: params.space.id,
    senderUid: params.sender.uid,
    senderName: clampStr(params.sender.displayName, 80),
    senderMemberNumber: params.sender.memberNumber,
    senderRole: params.senderRole,
    text: cleanText,
    messageType: params.messageType ?? 'text',
    createdAt: serverTimestamp(),
  };
  if (params.replyTo?.id) {
    payload.replyToId = clampStr(params.replyTo.id, 128);
    payload.replyToText = clampStr(params.replyTo.text, 240);
    payload.replyToSender = clampStr(params.replyTo.senderName, 80);
  }

  await setDoc(doc(db, 'communitySpaces', params.space.id, 'messages', msgId), payload);
  await updateDoc(doc(db, 'communitySpaces', params.space.id), {
    lastMessageText: clampStr(cleanText, 400),
    lastMessageSenderName: clampStr(params.sender.displayName, 80),
    lastMessageAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  });
}

export async function editCommunityMessage(params: {
  spaceId: string;
  messageId: string;
  text: string;
}): Promise<void> {
  const cleanText = clampStr(params.text.trim(), 1500);
  if (!cleanText) return;
  await updateDoc(doc(db, 'communitySpaces', params.spaceId, 'messages', params.messageId), {
    text: cleanText,
    editedAtMs: Date.now(),
  });
}

export async function deleteCommunityMessage(spaceId: string, messageId: string): Promise<void> {
  await deleteDoc(doc(db, 'communitySpaces', spaceId, 'messages', messageId));
}

export async function toggleCommunityReaction(params: {
  spaceId: string;
  message: CommunityMessage;
  emoji: string;
  uid: string;
}): Promise<void> {
  const ALLOWED = ['👍', '❤️', '🤲', '✅', '🔥'];
  if (!ALLOWED.includes(params.emoji)) return;
  const current: Record<string, string[]> = { ...(params.message.reactions ?? {}) };
  const list = Array.isArray(current[params.emoji]) ? [...current[params.emoji]] : [];
  const next = list.includes(params.uid)
    ? list.filter((u) => u !== params.uid)
    : [...list, params.uid].slice(0, 50);
  if (next.length > 0) current[params.emoji] = next;
  else delete current[params.emoji];
  await updateDoc(doc(db, 'communitySpaces', params.spaceId, 'messages', params.message.id), {
    reactions: current,
  });
}

export async function addMemberToSpace(
  space: CommunitySpace,
  member: MemberProfile
): Promise<void> {
  if (space.memberUids.includes(member.uid)) return;
  const nextUids = Array.from(new Set([...space.memberUids, member.uid])).slice(0, 100);
  const nextNums = Array.from(new Set([...space.memberNumbers, member.memberNumber])).slice(0, 100);
  const nextNames = {
    ...space.memberNames,
    [member.uid]: { name: clampStr(member.displayName, 80), num: member.memberNumber },
  };
  await updateDoc(doc(db, 'communitySpaces', space.id), {
    memberUids: nextUids,
    memberNumbers: nextNums,
    memberNames: nextNames,
    updatedAt: serverTimestamp(),
  });
}

export async function removeMemberFromSpace(
  space: CommunitySpace,
  targetUid: string
): Promise<void> {
  if (targetUid === space.creatorUid) return;
  const nextUids = space.memberUids.filter((u) => u !== targetUid);
  const targetNum = space.memberNames[targetUid]?.num;
  const nextNums = targetNum
    ? space.memberNumbers.filter((n) => n !== targetNum)
    : space.memberNumbers;
  const nextNames = { ...space.memberNames };
  delete nextNames[targetUid];
  await updateDoc(doc(db, 'communitySpaces', space.id), {
    memberUids: nextUids,
    memberNumbers: nextNums,
    memberNames: nextNames,
    updatedAt: serverTimestamp(),
  });
}

export async function updateCommunitySpaceControls(
  spaceId: string,
  patch: {
    title?: string;
    description?: string;
    isPublic?: boolean;
    isLocked?: boolean;
    isSuspended?: boolean;
    isFeatured?: boolean;
    pinnedMessageId?: string;
    pinnedMessageText?: string;
    pinnedMessageBy?: string;
  }
): Promise<void> {
  const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.title === 'string' && patch.title.trim()) {
    updates.title = clampStr(patch.title.trim(), 100);
  }
  if (typeof patch.description === 'string') {
    updates.description = clampStr(patch.description.trim(), 300);
  }
  if (typeof patch.isPublic === 'boolean') updates.isPublic = patch.isPublic;
  if (typeof patch.isLocked === 'boolean') updates.isLocked = patch.isLocked;
  if (typeof patch.isSuspended === 'boolean') updates.isSuspended = patch.isSuspended;
  if (typeof patch.isFeatured === 'boolean') updates.isFeatured = patch.isFeatured;
  if (typeof patch.pinnedMessageId === 'string') {
    updates.pinnedMessageId = clampStr(patch.pinnedMessageId, 128);
  }
  if (typeof patch.pinnedMessageText === 'string') {
    updates.pinnedMessageText = clampStr(patch.pinnedMessageText, 300);
  }
  if (typeof patch.pinnedMessageBy === 'string') {
    updates.pinnedMessageBy = clampStr(patch.pinnedMessageBy, 80);
  }
  await updateDoc(doc(db, 'communitySpaces', spaceId), updates);
}

export async function deleteCommunitySpace(spaceId: string): Promise<void> {
  await deleteDoc(doc(db, 'communitySpaces', spaceId));
}

// =========================================================
// Owner-Supervised Home Screen Board Config
// =========================================================
const VALID_HOME_ACTIONS = new Set<HomeBoardActionType>([
  'none',
  'chat',
  'quran',
  'taahad',
  'prayers',
  'adhkar',
  'tasbih',
  'qibla',
  'quiz',
  'radio',
  'ai_scholar',
]);

export function subscribeOwnerHomeBoard(onData: (board: OwnerHomeBoard) => void): () => void {
  const ref = doc(db, 'appPublicConfig', 'homeBoard');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_OWNER_HOME_BOARD);
        return;
      }
      const d = snap.data();
      const rawAction = String(d.featuredActionType || 'chat') as HomeBoardActionType;
      const rawSurah =
        typeof d.ownerFeaturedSurah === 'number' && Number.isFinite(d.ownerFeaturedSurah)
          ? Math.max(1, Math.min(114, Math.floor(d.ownerFeaturedSurah)))
          : DEFAULT_OWNER_HOME_BOARD.ownerFeaturedSurah;
      onData({
        id: 'homeBoard',
        showPrayerStrip: d.showPrayerStrip !== false,
        showShortcutsStrip: d.showShortcutsStrip !== false,
        showFeaturedCard: d.showFeaturedCard !== false,
        featuredBadge:
          typeof d.featuredBadge === 'string' && d.featuredBadge
            ? d.featuredBadge
            : DEFAULT_OWNER_HOME_BOARD.featuredBadge,
        featuredTitle:
          typeof d.featuredTitle === 'string' && d.featuredTitle
            ? d.featuredTitle
            : DEFAULT_OWNER_HOME_BOARD.featuredTitle,
        featuredBody:
          typeof d.featuredBody === 'string'
            ? d.featuredBody
            : DEFAULT_OWNER_HOME_BOARD.featuredBody,
        featuredActionType: VALID_HOME_ACTIONS.has(rawAction) ? rawAction : 'chat',
        featuredSpaceId: typeof d.featuredSpaceId === 'string' ? d.featuredSpaceId : '',
        dailyGoalEnabled: d.dailyGoalEnabled !== false,
        dailyGoalTitle:
          typeof d.dailyGoalTitle === 'string' && d.dailyGoalTitle
            ? d.dailyGoalTitle
            : DEFAULT_OWNER_HOME_BOARD.dailyGoalTitle,
        dailyGoalSubtitle:
          typeof d.dailyGoalSubtitle === 'string'
            ? d.dailyGoalSubtitle
            : DEFAULT_OWNER_HOME_BOARD.dailyGoalSubtitle,
        dailyGoalTarget:
          typeof d.dailyGoalTarget === 'number' && d.dailyGoalTarget >= 0
            ? Math.min(100000, Math.floor(d.dailyGoalTarget))
            : DEFAULT_OWNER_HOME_BOARD.dailyGoalTarget,
        bannerEnabled: Boolean(d.bannerEnabled),
        bannerText: typeof d.bannerText === 'string' ? d.bannerText : '',
        aiAssistantEnabled: d.aiAssistantEnabled !== false,
        communityChatEnabled: d.communityChatEnabled !== false,
        allowNewSpacesCreation: d.allowNewSpacesCreation !== false,
        floatingButtonsLocked: Boolean(d.floatingButtonsLocked),
        maintenanceMode: Boolean(d.maintenanceMode),
        maintenanceMessage: typeof d.maintenanceMessage === 'string' ? d.maintenanceMessage : '',
        globalFloatNotice: typeof d.globalFloatNotice === 'string' ? d.globalFloatNotice : '',
        ownerFeaturedSurah: rawSurah,
        taahadFeaturedEnabled: d.taahadFeaturedEnabled !== false,
        updatedAtMs: extractTsMs(d.updatedAt),
      });
    },
    () => {
      onData(DEFAULT_OWNER_HOME_BOARD);
    }
  );
}

export async function saveOwnerHomeBoard(board: Omit<OwnerHomeBoard, 'id' | 'updatedAtMs'>): Promise<void> {
  const safeSurah =
    typeof board.ownerFeaturedSurah === 'number' && Number.isFinite(board.ownerFeaturedSurah)
      ? Math.max(1, Math.min(114, Math.floor(board.ownerFeaturedSurah)))
      : DEFAULT_OWNER_HOME_BOARD.ownerFeaturedSurah;
  await setDoc(doc(db, 'appPublicConfig', 'homeBoard'), {
    id: 'homeBoard',
    showPrayerStrip: Boolean(board.showPrayerStrip),
    showShortcutsStrip: Boolean(board.showShortcutsStrip),
    showFeaturedCard: Boolean(board.showFeaturedCard),
    featuredBadge: clampStr(board.featuredBadge.trim(), 60),
    featuredTitle: clampStr(board.featuredTitle.trim(), 120),
    featuredBody: clampStr(board.featuredBody.trim(), 400),
    featuredActionType: VALID_HOME_ACTIONS.has(board.featuredActionType)
      ? board.featuredActionType
      : 'chat',
    featuredSpaceId: clampStr(board.featuredSpaceId.trim(), 128),
    dailyGoalEnabled: Boolean(board.dailyGoalEnabled),
    dailyGoalTitle: clampStr(board.dailyGoalTitle.trim(), 120),
    dailyGoalSubtitle: clampStr(board.dailyGoalSubtitle.trim(), 240),
    dailyGoalTarget: Math.max(0, Math.min(100000, Math.floor(board.dailyGoalTarget || 0))),
    bannerEnabled: Boolean(board.bannerEnabled),
    bannerText: clampStr(board.bannerText.trim(), 240),
    aiAssistantEnabled: board.aiAssistantEnabled !== false,
    communityChatEnabled: board.communityChatEnabled !== false,
    allowNewSpacesCreation: board.allowNewSpacesCreation !== false,
    floatingButtonsLocked: Boolean(board.floatingButtonsLocked),
    maintenanceMode: Boolean(board.maintenanceMode),
    maintenanceMessage: clampStr(board.maintenanceMessage.trim(), 300),
    globalFloatNotice: clampStr(board.globalFloatNotice.trim(), 200),
    ownerFeaturedSurah: safeSurah,
    taahadFeaturedEnabled: board.taahadFeaturedEnabled !== false,
    updatedAt: serverTimestamp(),
  });
}
