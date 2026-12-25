import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Edit3,
  Link2,
  Lock,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Plus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  AppSupervisorRecord,
  DEFAULT_SUPERVISOR_PERMISSIONS,
  OWNER_ANALYTICS_EMAIL,
  SUPERVISOR_PERMISSION_META,
  SupervisorInviteRecord,
  SupervisorPermissionKey,
  SupervisorPermissions,
  createOrGetDirectSupervisorChannel,
  deleteSupervisorInviteAndLink,
  saveSupervisorInviteAndSync,
} from '../services/firestoreSync';
import { toArabicIndicDigits } from '../data/quranData';

interface OwnerSupervisorsManagerProps {
  user: User;
  invitesList: SupervisorInviteRecord[];
  supervisorsRoster: AppSupervisorRecord[];
  onOpenDirectChannel: (channelId: string) => void;
}

export const OwnerSupervisorsManager: React.FC<OwnerSupervisorsManagerProps> = ({
  user,
  invitesList,
  supervisorsRoster,
  onOpenDirectChannel,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('مشرف محتوى');
  const [permissions, setPermissions] = useState<SupervisorPermissions>({
    ...DEFAULT_SUPERVISOR_PERMISSIONS,
  });
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  const isOwnerAdmin =
    Boolean(user.emailVerified) && user.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL;

  if (!isOwnerAdmin) return null;

  const resetForm = () => {
    setEditingId(null);
    setEmail('');
    setName('');
    setRoleTitle('مشرف محتوى');
    setPermissions({ ...DEFAULT_SUPERVISOR_PERMISSIONS });
    setIsActive(true);
  };

  const togglePerm = (key: SupervisorPermissionKey) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setGroupPerms = (group: 'content' | 'chat' | 'all', enabled: boolean) => {
    setPermissions((prev) => {
      const next = { ...prev };
      for (const meta of SUPERVISOR_PERMISSION_META) {
        if (group === 'all' || (meta.group ?? 'content') === group) {
          next[meta.key] = enabled;
        }
      }
      return next;
    });
  };

  const contentPermMeta = SUPERVISOR_PERMISSION_META.filter((m) => (m.group ?? 'content') === 'content');
  const chatPermMeta = SUPERVISOR_PERMISSION_META.filter((m) => m.group === 'chat');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !name.trim()) {
      setNotice({ text: 'يرجى إدخال البريد الإلكتروني (Gmail) واسم المشرف بشكل صحيح.', isError: true });
      return;
    }
    if (cleanEmail === OWNER_ANALYTICS_EMAIL) {
      setNotice({ text: 'هذا البريد هو حساب المالك الرئيسي بالفعل.', isError: true });
      return;
    }

    setSaving(true);
    try {
      const idToken = await user.getIdToken();
      await saveSupervisorInviteAndSync({
        ownerUid: user.uid,
        idToken,
        existingId: editingId ?? undefined,
        email: cleanEmail,
        name: name.trim(),
        roleTitle: roleTitle.trim() || 'مشرف',
        permissions,
        isActive,
        allCurrentInvites: invitesList,
      });
      const wasEdit = Boolean(editingId);
      resetForm();
      setNotice({
        text: wasEdit
          ? 'تم تحديث بيانات وصلاحيات المشرف وربطها فوراً في القواعد والخادم.'
          : 'تمت إضافة المشرف وربط صلاحياته! بمجرد تسجيل دخوله بنفس الإيميل ستُفتح له لوحة المشرفين.',
      });
    } catch {
      setNotice({ text: 'تعذر حفظ بيانات المشرف حالياً.', isError: true });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (inv: SupervisorInviteRecord) => {
    setNotice(null);
    try {
      const idToken = await user.getIdToken();
      await saveSupervisorInviteAndSync({
        ownerUid: user.uid,
        idToken,
        existingId: inv.id,
        email: inv.email,
        name: inv.name,
        roleTitle: inv.roleTitle,
        permissions: inv.permissions,
        isActive: !inv.isActive,
        allCurrentInvites: invitesList,
      });
      setNotice({
        text: !inv.isActive
          ? `تم تفعيل حساب المشرف «${inv.name}» وإعادة صلاحياته.`
          : `تم إيقاف حساب المشرف «${inv.name}» وسحب صلاحياته مؤقتاً.`,
      });
    } catch {
      setNotice({ text: 'تعذر تغيير حالة المشرف.', isError: true });
    }
  };

  const handleDelete = async (inv: SupervisorInviteRecord) => {
    setNotice(null);
    try {
      const idToken = await user.getIdToken();
      await deleteSupervisorInviteAndLink({
        idToken,
        invite: inv,
        allCurrentInvites: invitesList,
      });
      if (editingId === inv.id) resetForm();
      setNotice({ text: `تم حذف المشرف «${inv.name}» وفصل صلاحياته نهائياً.` });
    } catch {
      setNotice({ text: 'تعذر حذف المشرف حالياً.', isError: true });
    }
  };

  const handleMessageSupervisorDirect = async (inv: SupervisorInviteRecord) => {
    const matchedSup =
      supervisorsRoster.find((s) => s.inviteId === inv.id || s.uid === inv.linkedUid) ?? null;
    const targetUid = matchedSup?.uid || inv.linkedUid;
    if (!targetUid) {
      setNotice({
        text: `المشرف «${inv.name}» لم يفتح التطبيق بحسابه بعد؛ يمكنك مراسلته حالياً في «غرفة الإدارة والمشرفين الموحدة» أو بعد أول تسجيل دخول له.`,
        isError: true,
      });
      return;
    }
    try {
      const ch = await createOrGetDirectSupervisorChannel({
        ownerUid: user.uid,
        supervisorUid: targetUid,
        supervisorName: inv.name,
        supervisorRoleTitle: inv.roleTitle,
      });
      onOpenDirectChannel(ch.id);
    } catch {
      setNotice({ text: 'تعذر فتح المحادثة الخاصة.', isError: true });
    }
  };

  return (
    <div className="space-y-5">
      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold ${
            notice.isError
              ? 'border-red-300 dark:border-red-800/60 bg-red-50/90 dark:bg-red-950/30 text-red-700 dark:text-red-300'
              : 'border-[#0B5D47]/30 dark:border-[#2AD693]/35 bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 text-[#0B5D47] dark:text-[#2AD693]'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Add / Edit Supervisor Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
              <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                {editingId ? 'تعديل صلاحيات المشرف' : 'إضافة مشرف جديد'}
              </h3>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-[#B78428] dark:text-[#E3BF73] hover:underline"
              >
                إلغاء التعديل
              </button>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                بريد المشرف الإلكتروني (Google Gmail) *
              </label>
              <input
                type="email"
                dir="ltr"
                required
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="supervisor@gmail.com"
                disabled={Boolean(editingId)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] disabled:opacity-60"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  اسم المشرف *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="الشيخ / أحمد"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] block mb-1">
                  المسمى الوظيفي
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="مشرف محتوى / فيديوهات"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1]"
                />
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#B78428] dark:text-[#E3BF73]">
                  الصلاحيات المرتبطة (تُطبَّق تلقائياً في قاعدة البيانات والخادم):
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGroupPerms('chat', true)}
                    className="px-2 py-1 rounded-lg border border-[#0B5D47]/35 dark:border-[#1EC987]/40 bg-[#0B5D47]/10 dark:bg-[#1EC987]/15 text-[10px] font-bold text-[#0B5D47] dark:text-[#2AD693] hover:bg-[#0B5D47]/15"
                  >
                    كل الدردشة
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupPerms('all', true)}
                    className="px-2 py-1 rounded-lg border border-[#D4AF5A]/45 bg-[#B78428]/10 text-[10px] font-bold text-[#B78428] dark:text-[#E3BF73] hover:bg-[#B78428]/15"
                  >
                    تفعيل الكل
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupPerms('all', false)}
                    className="px-2 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[10px] font-semibold text-[#495E55] dark:text-[#93ACA1] hover:text-red-600"
                  >
                    إلغاء الكل
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
                  <span>صلاحيات المحتوى والإدارة</span>
                </span>
                {contentPermMeta.map((meta) => {
                  const enabled = permissions[meta.key];
                  return (
                    <button
                      key={meta.key}
                      type="button"
                      onClick={() => togglePerm(meta.key)}
                      className={`w-full text-right rounded-xl border p-2.5 flex items-start gap-2.5 transition-colors ${
                        enabled
                          ? 'bg-[#0B5D47]/10 dark:bg-[#1EC987]/15 border-[#0B5D47]/45 dark:border-[#1EC987]/45'
                          : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                          enabled
                            ? 'bg-[#0B5D47] border-[#0B5D47] text-white dark:bg-[#1EC987] dark:border-[#1EC987] dark:text-[#06110D]'
                            : 'border-[#C4D4CA] dark:border-[#254439]'
                        }`}
                      >
                        {enabled && <Check className="w-3 h-3" aria-hidden="true" />}
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] block">
                          {meta.label}
                        </span>
                        <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1] block leading-snug">
                          {meta.description}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
                    <MessageSquare className="w-3.5 h-3.5 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
                    <span>صلاحيات الدردشة والتحكم بالقنوات</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setGroupPerms('chat', false)}
                    className="text-[10px] font-semibold text-[#495E55] dark:text-[#93ACA1] hover:underline"
                  >
                    إيقاف الدردشة
                  </button>
                </div>
                {chatPermMeta.map((meta) => {
                  const enabled = permissions[meta.key];
                  return (
                    <button
                      key={meta.key}
                      type="button"
                      onClick={() => togglePerm(meta.key)}
                      className={`w-full text-right rounded-xl border p-2.5 flex items-start gap-2.5 transition-colors ${
                        enabled
                          ? 'bg-[#B78428]/12 dark:bg-[#E3BF73]/15 border-[#B78428]/45 dark:border-[#E3BF73]/45'
                          : 'bg-white dark:bg-[#0D1E18] border-[#D8E3DC] dark:border-[#254439]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                          enabled
                            ? 'bg-[#B78428] border-[#B78428] text-white dark:bg-[#E3BF73] dark:border-[#E3BF73] dark:text-[#06110D]'
                            : 'border-[#C4D4CA] dark:border-[#254439]'
                        }`}
                      >
                        {enabled && <Check className="w-3 h-3" aria-hidden="true" />}
                      </span>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1] block">
                          {meta.label}
                        </span>
                        <span className="text-[11px] text-[#495E55] dark:text-[#93ACA1] block leading-snug">
                          {meta.description}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded accent-[#0B5D47]"
              />
              <span>الحساب نشط ومفعّل فوراً</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {editingId ? <ShieldCheck className="w-4 h-4" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
            <span>{saving ? 'جاري الحفظ والربط...' : editingId ? 'حفظ صلاحيات المشرف' : 'إضافة وربط المشرف الآن'}</span>
          </button>
        </form>

        {/* Supervisors List */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-2">
              <Users className="w-5 h-5 text-[#B78428] dark:text-[#E3BF73]" aria-hidden="true" />
              <span>فريق المشرفين المربوطين ({toArabicIndicDigits(invitesList.length)})</span>
            </h3>
          </div>

          {invitesList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#C4D4CA] dark:border-[#254439] p-6 text-center text-xs text-[#495E55] dark:text-[#93ACA1]">
              لم تضف أي مشرف بعد. أضف إيميل المشرف وصلاحياته من النموذج، وبمجرد دخوله التطبيق سيحصل تلقائياً على لوحة الإشراف الخاصة به.
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {invitesList.map((inv) => {
                const matchedSup = supervisorsRoster.find(
                  (s) => s.inviteId === inv.id || s.uid === inv.linkedUid
                );
                const isLinked = Boolean(inv.linkedUid || matchedSup?.uid);
                const enabledCount = SUPERVISOR_PERMISSION_META.filter(
                  (m) => inv.permissions[m.key]
                ).length;

                return (
                  <div
                    key={inv.id}
                    className={`rounded-2xl border p-4 space-y-3 ${
                      inv.isActive
                        ? 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D]'
                        : 'border-red-300/60 dark:border-red-900/50 bg-[#F2F6F4]/60 dark:bg-[#06110D]/60 opacity-80'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-sm text-[#0E1D17] dark:text-[#EDF5F1]">
                            {inv.name}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#B78428]/15 text-[#B78428] dark:text-[#E3BF73]">
                            {inv.roleTitle}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              isLinked
                                ? 'bg-[#0B5D47]/15 text-[#0B5D47] dark:bg-[#2AD693]/15 dark:text-[#2AD693]'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            <Link2 className="w-3 h-3" aria-hidden="true" />
                            <span>{isLinked ? 'مربوط ونشط' : 'بانتظار دخول المشرف'}</span>
                          </span>
                        </div>
                        <p dir="ltr" className="text-xs text-[#495E55] dark:text-[#93ACA1] text-right truncate">
                          {inv.email}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleMessageSupervisorDirect(inv)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:text-[#06110D] text-white text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <MessageSquare className="w-3 h-3" aria-hidden="true" />
                          <span>رسالة خاصة</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(inv.id);
                            setEmail(inv.email);
                            setName(inv.name);
                            setRoleTitle(inv.roleTitle);
                            setPermissions({ ...inv.permissions });
                            setIsActive(inv.isActive);
                          }}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#B78428] dark:text-[#E3BF73] inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>تعديل</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleActive(inv)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[11px] font-semibold text-[#0E1D17] dark:text-[#EDF5F1] inline-flex items-center gap-1"
                        >
                          {inv.isActive ? (
                            <>
                              <PauseCircle className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                              <span>إيقاف</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3.5 h-3.5 text-[#0B5D47]" aria-hidden="true" />
                              <span>تفعيل</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(inv)}
                          aria-label="حذف المشرف"
                          className="min-h-[34px] min-w-[34px] rounded-lg border border-red-300 dark:border-red-800/60 text-red-700 dark:text-red-300 flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1] ml-1">
                        الصلاحيات ({toArabicIndicDigits(enabledCount)}):
                      </span>
                      {SUPERVISOR_PERMISSION_META.filter((m) => inv.permissions[m.key]).map((m) => (
                        <span
                          key={m.key}
                          className="px-2 py-0.5 rounded-md border border-[#D8E3DC] dark:border-[#254439] bg-white dark:bg-[#0D1E18] text-[10px] font-semibold text-[#0B5D47] dark:text-[#2AD693]"
                        >
                          {m.label}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
