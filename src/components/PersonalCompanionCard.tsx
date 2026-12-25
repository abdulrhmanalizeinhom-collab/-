import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellRing,
  Check,
  Edit3,
  Heart,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CompanionActionTarget,
  PersonalCompanionSettings,
  getSmartCompanionCareTip,
  getTimeAwareGreeting,
} from '../utils/personalCompanion';

interface PersonalCompanionCardProps {
  now: Date;
  hours: number;
  isFriday: boolean;
  settings: PersonalCompanionSettings;
  onUpdateSettings: (patch: Partial<PersonalCompanionSettings>) => void;
  notificationPermission: NotificationPermission | 'unsupported';
  prayerNotificationsEnabled: boolean;
  onEnableAllNotifications: () => Promise<void>;
  onSendSampleNotification: () => Promise<void>;
  completedObligatoryCount: number;
  completedAdhkarCount: number;
  wirdCompletedToday: boolean;
  wirdStreakDays: number;
  todayTasbihCount: number;
  qadaRemainingCount: number;
  nextPrayerNameAr: string;
  nextPrayerFormattedTime: string;
  onExecuteAction: (target: CompanionActionTarget) => void;
  onOpenNotificationSettings: () => void;
}

export const PersonalCompanionCard: React.FC<PersonalCompanionCardProps> = ({
  now,
  hours,
  isFriday,
  settings,
  onUpdateSettings,
  notificationPermission,
  prayerNotificationsEnabled,
  onEnableAllNotifications,
  onSendSampleNotification,
  completedObligatoryCount,
  completedAdhkarCount,
  wirdCompletedToday,
  wirdStreakDays,
  todayTasbihCount,
  qadaRemainingCount,
  nextPrayerNameAr,
  nextPrayerFormattedTime,
  onExecuteAction,
  onOpenNotificationSettings,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(settings.preferredName);
  const [enablingNotifs, setEnablingNotifs] = useState(false);
  const [testSent, setTestSent] = useState(false);

  const greeting = getTimeAwareGreeting(hours, settings.preferredName);
  const careTip = getSmartCompanionCareTip({
    now,
    hours,
    preferredName: settings.preferredName,
    isFriday,
    completedObligatoryCount,
    completedAdhkarCount,
    wirdCompletedToday,
    wirdStreakDays,
    todayTasbihCount,
    qadaRemainingCount,
    nextPrayerNameAr,
    nextPrayerFormattedTime,
  });

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({ preferredName: nameDraft.trim().slice(0, 40) });
    setEditingName(false);
  };

  const handleEnableAll = async () => {
    setEnablingNotifs(true);
    try {
      await onEnableAllNotifications();
    } finally {
      setEnablingNotifs(false);
    }
  };

  const handleTest = async () => {
    await onSendSampleNotification();
    setTestSent(true);
    setTimeout(() => setTestSent(false), 2400);
  };

  const allNotifsActive = notificationPermission === 'granted' && prayerNotificationsEnabled;
  const showPermissionInvite =
    notificationPermission !== 'unsupported' &&
    !allNotifsActive &&
    !settings.permissionBannerDismissed;

  return (
    <section
      aria-label="رفيقك الشخصي والتذكيرات"
      className="rounded-2xl glass-surface border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] p-4 sm:p-5 space-y-3.5"
    >
      {/* Top Row: Greeting & Mobile-Fit Action Grid */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
            <Heart className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
              <span className="font-bold text-[#B78428] dark:text-[#E3BF73]">رفيقك الشخصي</span>
              {allNotifsActive && (
                <>
                  <span aria-hidden="true" className="text-[#495E55]">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0B5D47] dark:text-[#2AD693]">
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>التنبيهات مفعّلة</span>
                  </span>
                </>
              )}
            </div>
            <h2 className="font-amiri text-xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] leading-snug truncate">
              {greeting}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
          {!editingName ? (
            <button
              type="button"
              onClick={() => {
                setNameDraft(settings.preferredName);
                setEditingName(true);
              }}
              className="min-h-[42px] sm:min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#495E55] dark:text-[#93ACA1] hover:text-[#0B5D47] dark:hover:text-[#2AD693] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{settings.preferredName ? 'تعديل الاسم' : 'أضف اسمك'}</span>
            </button>
          ) : (
            <form onSubmit={handleSaveName} className="col-span-2 flex items-center gap-1.5 w-full sm:w-auto">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="اسمك..."
                maxLength={40}
                autoFocus
                className="min-h-[42px] sm:min-h-[38px] flex-1 sm:w-36 px-3 py-1 rounded-xl border border-[#0B5D47] dark:border-[#2AD693] bg-[#F2F6F4] dark:bg-[#06110D] text-xs text-[#0E1D17] dark:text-[#EDF5F1] focus:outline-none min-w-0"
              />
              <button
                type="submit"
                className="min-h-[42px] sm:min-h-[38px] px-3.5 py-1 rounded-xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold whitespace-nowrap shrink-0"
              >
                حفظ
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                aria-label="إلغاء"
                className="min-h-[42px] sm:min-h-[38px] w-10 rounded-xl border border-[#D8E3DC] dark:border-[#254439] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </form>
          )}

          {allNotifsActive && (
            <button
              type="button"
              onClick={handleTest}
              className="min-h-[42px] sm:min-h-[38px] px-3 py-1.5 rounded-xl border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              {testSent ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>تم الإرسال</span>
                </>
              ) : (
                <>
                  <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>تجربة تنبيه</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNotificationSettings}
            className={`${
              !allNotifsActive && !editingName ? '' : allNotifsActive && !editingName ? 'col-span-2 sm:col-span-1' : 'col-span-2 sm:col-span-1'
            } min-h-[42px] sm:min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] hover:border-[#B78428] inline-flex items-center justify-center gap-1.5 whitespace-nowrap`}
          >
            <Settings className="w-3.5 h-3.5 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
            <span>ضبط التنبيهات</span>
          </button>
        </div>
      </div>

      {/* Slim One-Tap Notifications Prompt (Only when needed) */}
      {showPermissionInvite && (
        <div className="rounded-xl border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-[#0B5D47]/6 dark:bg-[#2AD693]/8 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <Bell className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-[#0E1D17] dark:text-[#EDF5F1] leading-snug">
              {notificationPermission === 'denied'
                ? 'التنبيهات محظورة من المتصفح — فعّلها من رمز القفل بجانب الرابط لتصلك مواقيت الصلاة والأذكار.'
                : 'اسمح بالإشعارات ليذكّرك التطبيق بالصلاة والأذكار والورد والجمعة في أوقاتها.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {notificationPermission !== 'denied' && (
              <button
                type="button"
                disabled={enablingNotifs}
                onClick={handleEnableAll}
                className="flex-1 sm:flex-initial min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60"
              >
                <BellRing className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{enablingNotifs ? 'جاري التفعيل...' : 'تفعيل التنبيهات'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onUpdateSettings({ permissionBannerDismissed: true })}
              className="min-h-[40px] sm:min-h-[36px] px-3 py-1 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-white/80 dark:bg-[#06110D]/70 text-[11px] font-medium text-[#495E55] dark:text-[#93ACA1] whitespace-nowrap"
            >
              إخفاء
            </button>
          </div>
        </div>
      )}

      {/* Contextual Smart Care Tip */}
      <div className="rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4]/90 dark:bg-[#06110D]/85 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <Sparkles
            className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              <span className="text-[#B78428] dark:text-[#E3BF73]">{careTip.contextLabel} · </span>
              {careTip.title}
            </p>
            <p className="text-xs text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
              {careTip.message}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onExecuteAction(careTip.actionTarget)}
          className="w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#254439] hover:border-[#0B5D47] dark:hover:border-[#2AD693] text-xs font-bold text-[#0B5D47] dark:text-[#2AD693] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <span>{careTip.actionLabel}</span>
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
