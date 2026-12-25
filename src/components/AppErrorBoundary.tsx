import React from 'react';
import { RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'حدث خطأ غير متوقع في عرض الصفحة.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('AppErrorBoundary caught error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetCacheAndReload = async () => {
    try {
      if ('caches' in window) {
        const names = await caches.keys();
        await Promise.all(
          names
            .filter((name) => name !== 'alhamdulillah-wallpapers-v1')
            .map((name) => caches.delete(name))
        );
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
      }
    } catch {
      // ignore cleanup failures
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        dir="rtl"
        className="min-h-screen flex items-center justify-center bg-[#04261F] text-[#FAF6EE] p-5"
      >
        <div className="w-full max-w-md rounded-3xl border border-[#D4AF5A]/45 bg-[#08352B] p-6 sm:p-7 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#D4AF5A]/20 border border-[#D4AF5A]/50 text-[#E7C97E] flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="font-amiri text-2xl sm:text-3xl font-bold text-[#FAF6EE]">
              عذراً، حدث تعثر مؤقت
            </h1>
            <p className="text-xs sm:text-sm text-[#D7E6DF] leading-relaxed">
              بياناتك وأذكارك ومصحفك محفوظة بأمان. اضغط لإعادة تحميل تطبيق «الحمدلله» فوراً.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#D4AF5A] hover:bg-[#E7C97E] text-[#04261F] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>إعادة تحميل التطبيق</span>
            </button>

            <button
              type="button"
              onClick={() => void this.handleResetCacheAndReload()}
              className="w-full min-h-[42px] px-4 py-2 rounded-2xl border border-[#D4AF5A]/35 bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#FAF6EE] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Trash2 className="w-4 h-4 text-[#E7C97E]" aria-hidden="true" />
              <span>تحديث الذاكرة المؤقتة والمحاولة</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
