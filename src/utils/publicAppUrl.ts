export const OFFICIAL_SHARED_APP_URL =
  'https://ais-pre-ahuys7suc2qw3jsnkm7zvi-202962924598.europe-west3.run.app';

export const RECOMMENDED_FIREBASE_SITE_URL = 'https://alhamdulillah.web.app';
export const SERVER_VERSION_STORAGE_KEY = 'alhamdulillah_latest_server_version';

export function getCachedServerBuildVersion(): string | null {
  try {
    const val = localStorage.getItem(SERVER_VERSION_STORAGE_KEY)?.trim() ?? '';
    return val && val !== 'dev' ? val : null;
  } catch {
    return null;
  }
}

export function saveCachedServerBuildVersion(version: string): void {
  try {
    if (version && version !== 'dev') {
      localStorage.setItem(SERVER_VERSION_STORAGE_KEY, version.trim());
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Always resolves to the single official public URL for "الحمدلله" so every share,
 * QR code, invite message, and update redirect points to the same canonical link.
 * - Priority 1: Explicit VITE_PUBLIC_APP_URL env override
 * - Priority 2: OFFICIAL_SHARED_APP_URL (ais-pre-...)
 */
export function resolvePublicAppUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_PUBLIC_APP_URL
      ? String(import.meta.env.VITE_PUBLIC_APP_URL).trim()
      : '';

  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }

  return OFFICIAL_SHARED_APP_URL;
}

/**
 * Returns a version-aware URL on the official shared link (`/?v=<build>`) so recipients
 * and installed PWAs bypass stale cached previews and load the newest published update.
 */
export function resolveVersionedShareUrl(version?: string | null): string {
  const base = resolvePublicAppUrl().replace(/\/+$/, '');
  const cleanVer =
    (typeof version === 'string' ? version.trim() : '') || getCachedServerBuildVersion() || '';
  if (!cleanVer || cleanVer === 'dev') {
    return `${base}/`;
  }
  const shortVer = cleanVer.slice(0, 8);
  return `${base}/?v=${encodeURIComponent(shortVer)}`;
}

export function buildShareInviteText(shareUrl: string): string {
  return [
    'تطبيق «الحمدلله» — رفيق المسلم اليومي (متاح مجاناً في جميع دول العالم، ويعمل بدون نت):',
    '• القرآن الكريم بالتفسير والتلاوات',
    '• مواقيت الصلاة العالمية وأصوات الأذان الخاشعة والتنبيه قبل الصلاة',
    '• الأذكار والمسبحة والقبلة والتقويم الهجري والمساعد الذكي الشامل',
    '',
    `افتح التطبيق وشاركه مع الجميع حول العالم: ${shareUrl}`,
  ].join('\n');
}

export function isAiStudioDevPreview(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.startsWith('ais-dev-');
}

export function isAiStudioHosted(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hostname.includes('ais-dev-') ||
    window.location.hostname.includes('ais-pre-')
  );
}

/**
 * Copies text reliably using Clipboard API with an automatic hidden-textarea fallback
 * for restricted webviews, iframes, and older mobile browsers.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to textarea fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export async function fetchLatestServerBuildVersion(): Promise<string | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return getCachedServerBuildVersion();
  }
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), 4000) : null;
  try {
    const res = await fetch(`/api/app-version?t=${Date.now()}`, {
      cache: 'no-store',
      ...(controller ? { signal: controller.signal } : {}),
    });
    if (!res.ok) return getCachedServerBuildVersion();
    const data = (await res.json()) as { ok?: boolean; version?: string };
    const v = typeof data?.version === 'string' ? data.version.trim() : '';
    if (v && v !== 'dev') {
      saveCachedServerBuildVersion(v);
      return v;
    }
    return getCachedServerBuildVersion();
  } catch {
    return getCachedServerBuildVersion();
  } finally {
    if (timer !== null) window.clearTimeout(timer);
  }
}

/**
 * Checks for the latest server build, clears only stale app shell/precache/runtime/image caches
 * (preserving offline Quran, Adhan, Salawat, wallpapers, and reminder schedules), unregisters
 * stale service workers, and reloads the same URL freshly when online.
 */
export async function performSafeManualUpdate(): Promise<{
  latestVersion: string | null;
  reloaded: boolean;
}> {
  const latestVersion = await fetchLatestServerBuildVersion();
  try {
    if (typeof caches !== 'undefined') {
      const names = await caches.keys().catch(() => [] as string[]);
      await Promise.all(
        names
          .filter(
            (name) =>
              name.startsWith('workbox-precache-') ||
              name.startsWith('pages-runtime-cache') ||
              name.startsWith('app-static-assets-cache') ||
              name.startsWith('app-images-cache')
          )
          .map((name) => caches.delete(name).catch(() => false))
      );
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.onLine) {
      const regs = await navigator.serviceWorker.getRegistrations().catch(() => []);
      await Promise.all(
        regs.map(async (reg) => {
          try {
            await reg.update().catch(() => {});
            if (reg.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            await reg.unregister().catch(() => {});
          } catch {
            // ignore
          }
        })
      );
    }
    if (typeof navigator !== 'undefined' && navigator.onLine && typeof window !== 'undefined') {
      try {
        sessionStorage.removeItem('alhamdulillah_reloaded_for_version');
        sessionStorage.removeItem('alhamdulillah_sw_reload_ts');
        localStorage.setItem('alhamdulillah_just_updated_toast', '1');
      } catch {
        // ignore storage errors
      }
      const nextUrl = new URL(window.location.href);
      if (latestVersion) {
        nextUrl.searchParams.set('v', latestVersion.slice(0, 8));
      }
      nextUrl.searchParams.set('_u', String(Date.now()).slice(-7));
      window.location.replace(nextUrl.toString());
      return { latestVersion, reloaded: true };
    }
  } catch {
    // ignore errors and return version
  }
  return { latestVersion, reloaded: false };
}

