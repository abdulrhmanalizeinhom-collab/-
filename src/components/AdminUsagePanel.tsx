import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Activity,
  BarChart3,
  Cloud,
  Download,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  AppUsageAnalytics,
  OWNER_ANALYTICS_EMAIL,
  VisitorDeviceInfo,
  fetchAppUsageAnalytics,
  publishPublicAppStatsSummary,
} from '../services/firestoreSync';
import { usePublicAppStats } from '../hooks/usePublicAppStats';
import { toArabicIndicDigits } from '../data/quranData';

interface AdminUsagePanelProps {
  user: User | null;
  todayDateKey: string;
  cityNameAr?: string;
  notificationsGranted?: boolean;
  onSignIn: () => Promise<void>;
}

function isLiveNow(lastSeenIso: string): boolean {
  if (!lastSeenIso || lastSeenIso.length < 16) return false;
  const parsed = Date.parse(lastSeenIso.endsWith('Z') ? lastSeenIso : `${lastSeenIso}Z`);
  if (!Number.isFinite(parsed)) return false;
  const diffMs = Date.now() - parsed;
  return diffMs >= -120_000 && diffMs <= 15 * 60_000;
}

function isRealVisitorEntry(dev: VisitorDeviceInfo): boolean {
  if (!dev.isRealHardware) return false;
  if (/HeadlessChrome|Puppeteer|Playwright|Selenium/i.test(dev.browserName)) return false;
  if (/SwiftShader|llvmpipe|Mesa OffScreen/i.test(dev.gpuInfo)) return false;
  return true;
}

export const AdminUsagePanel: React.FC<AdminUsagePanelProps> = ({
  user,
  todayDateKey,
  onSignIn,
}) => {
  const isOwnerAdmin =
    Boolean(user?.emailVerified) && user?.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL;

  const { stats: publicStats } = usePublicAppStats();
  const [stats, setStats] = useState<AppUsageAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    if (!isOwnerAdmin) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await fetchAppUsageAnalytics(todayDateKey);
      setStats(data);
      const validReal = data.devices.filter((d) => isRealVisitorEntry(d));
      const sourceDevices = validReal.length > 0 ? validReal : data.devices;

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      const sevenDaysKey = sevenDaysAgo.toISOString().slice(0, 10);

      publishPublicAppStatsSummary({
        totalUsers: Math.max(
          sourceDevices.length,
          validReal.length === 0 ? data.totalDevices : sourceDevices.length
        ),
        activeToday: sourceDevices.filter((d) => d.lastDateKey === todayDateKey).length,
        activeLast7Days: sourceDevices.filter((d) => d.lastDateKey >= sevenDaysKey).length,
        installedPwaCount: sourceDevices.filter((d) => d.isInstalledPwa).length,
        signedInCount: sourceDevices.filter((d) => d.hasSignedIn || Boolean(d.userEmail)).length,
        liveNowCount: sourceDevices.filter((d) => isLiveNow(d.lastSeenIso)).length,
      }).catch(() => {});
    } catch (err) {
      if (err instanceof Error && err.message === 'OFFLINE_OR_NETWORK') {
        setErrorMsg('تعذر الاتصال بالإنترنت لتحديث إحصائيات المستخدمين حالياً. أعد المحاولة عند استقرار الشبكة.');
      } else {
        const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
        setErrorMsg(`تعذر تحميل إحصائيات المستخدمين حالياً${detail}.`);
      }
    } finally {
      setLoading(false);
    }
  }, [isOwnerAdmin, todayDateKey]);

  useEffect(() => {
    if (isOwnerAdmin) {
      loadStats();
    }
  }, [isOwnerAdmin, loadStats]);

  const realCount = useMemo(
    () => (stats?.devices ?? []).filter((d) => isRealVisitorEntry(d)).length,
    [stats]
  );

  const liveNowCount = useMemo(
    () => (stats?.devices ?? []).filter((d) => isRealVisitorEntry(d) && isLiveNow(d.lastSeenIso)).length,
    [stats]
  );

  const registeredAccounts = useMemo(() => {
    const map = new Map<
      string,
      { email: string; displayName: string; cityNameAr: string; lastDateKey: string }
    >();
    for (const d of stats?.devices ?? []) {
      const email = d.userEmail.trim();
      if (!email) continue;
      const key = email.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        if (!existing.displayName && d.userDisplayName) existing.displayName = d.userDisplayName;
        if (d.lastDateKey > existing.lastDateKey) existing.lastDateKey = d.lastDateKey;
      } else {
        map.set(key, {
          email,
          displayName: d.userDisplayName,
          cityNameAr: d.cityNameAr,
          lastDateKey: d.lastDateKey,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.lastDateKey.localeCompare(a.lastDateKey));
  }, [stats]);

  if (user && !isOwnerAdmin) {
    return null;
  }

  if (!user) {
    return (
      <section className="lg:col-span-2 glass-surface bg-white/75 dark:bg-[#04221B]/52 border border-[#D8E3DC] dark:border-[#D4AF5A]/30 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#B78428]/12 dark:bg-[#E3BF73]/12 text-[#B78428] dark:text-[#E3BF73] flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              ملخص أعداد المستخدمين والحسابات المسجلة (للمالك فقط)
            </h3>
            <p className="text-xs text-[#495E55] dark:text-[#C8DCD3] mt-0.5">
              لمعرفة إجمالي المستخدمين والحسابات المسجلة وتحديث الإحصائيات العامة، سجّل الدخول بحساب المالك.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSignIn}
          className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl bg-[#0B5D47] dark:bg-[#1EC987] text-xs font-bold text-white dark:text-[#04221B] hover:opacity-90 inline-flex items-center justify-center whitespace-nowrap"
        >
          تسجيل دخول المالك
        </button>
      </section>
    );
  }

  const totalUsersShown = Math.max(realCount, publicStats.totalUsers, stats?.totalDevices ?? 0);
  const liveNowShown = Math.max(liveNowCount, publicStats.liveNowCount);
  const activeTodayShown = Math.max(stats?.activeToday ?? 0, publicStats.activeToday);
  const active7dShown = Math.max(stats?.activeLast7Days ?? 0, publicStats.activeLast7Days);
  const signedShown = Math.max(stats?.signedInAccounts ?? 0, publicStats.signedInCount);
  const installedShown = Math.max(stats?.installedPwaCount ?? 0, publicStats.installedPwaCount);

  return (
    <section className="lg:col-span-2 glass-surface bg-white/75 dark:bg-[#04221B]/55 border border-[#0B5D47]/35 dark:border-[#D4AF5A]/45 rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D8E3DC] dark:border-[#D4AF5A]/22 pb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0B5D47]/12 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0B5D47] dark:text-[#2AD693]">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>لوحة المالك · إحصائيات عامة بدون سجل أجهزة</span>
            </div>
            <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              ملخص أعداد المستخدمين والحسابات
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {stats?.fetchedAtLabel && (
            <span className="text-[11px] text-[#495E55] dark:text-[#C8DCD3] tabular-nums">
              آخر تحديث: {stats.fetchedAtLabel}
            </span>
          )}
          <button
            type="button"
            onClick={loadStats}
            disabled={loading}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{loading ? 'جاري التحديث...' : 'تحديث الأعداد'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-300 bg-red-50 dark:border-red-800/50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border border-[#0B5D47]/35 dark:border-[#2AD693]/35 bg-[#0B5D47]/10 dark:bg-[#2AD693]/12 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693]">
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>إجمالي المستخدمين</span>
          </div>
          <p className="text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {toArabicIndicDigits(totalUsersShown)}
          </p>
        </div>

        <div className="rounded-xl border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4]/75 dark:bg-[#031B15]/58 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>نشط الآن</span>
          </div>
          <p className="text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {toArabicIndicDigits(liveNowShown)}
          </p>
        </div>

        <div className="rounded-xl border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4]/75 dark:bg-[#031B15]/58 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B78428] dark:text-[#E3BF73]">
            <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>نشطون اليوم</span>
          </div>
          <p className="text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {toArabicIndicDigits(activeTodayShown)}
          </p>
        </div>

        <div className="rounded-xl border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4]/75 dark:bg-[#031B15]/58 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#495E55] dark:text-[#C8DCD3]">
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>آخر ٧ أيام</span>
          </div>
          <p className="text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {toArabicIndicDigits(active7dShown)}
          </p>
        </div>

        <div className="rounded-xl border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4]/75 dark:bg-[#031B15]/58 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693]">
            <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>بحساب بريد</span>
          </div>
          <p className="text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {toArabicIndicDigits(signedShown)}
          </p>
        </div>

        <div className="rounded-xl border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4]/75 dark:bg-[#031B15]/58 p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B78428] dark:text-[#E3BF73]">
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مثبّت كتطبيق</span>
          </div>
          <p className="text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
            {toArabicIndicDigits(installedShown)}
          </p>
        </div>
      </div>

      {registeredAccounts.length > 0 && (
        <div className="rounded-xl border border-[#D8E3DC] dark:border-[#D4AF5A]/22 bg-[#F2F6F4]/75 dark:bg-[#031B15]/58 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
              <span>الحسابات المسجلة بالبريد الإلكتروني ({toArabicIndicDigits(registeredAccounts.length)})</span>
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {registeredAccounts.map((acc) => (
              <div
                key={acc.email}
                className="px-3 py-1.5 rounded-lg border border-[#D8E3DC] dark:border-[#D4AF5A]/25 bg-white/80 dark:bg-[#04221B]/65 text-[11px] text-right"
              >
                <span className="font-bold text-[#0B5D47] dark:text-[#2AD693] block">
                  {acc.displayName || acc.email}
                </span>
                <span className="text-[10px] text-[#495E55] dark:text-[#C8DCD3]" dir="ltr">
                  {acc.email}
                </span>
                {acc.cityNameAr && (
                  <span className="text-[10px] text-[#62776E] dark:text-[#A3BEB2] mr-1.5">
                    · {acc.cityNameAr}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
