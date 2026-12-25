import React, { useState } from 'react';
import { Cloud, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import type { User } from 'firebase/auth';
import { OWNER_ANALYTICS_EMAIL } from '../services/firestoreSync';

interface CloudAuthButtonProps {
  user: User | null;
  authReady: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  className?: string;
}

export const CloudAuthButton: React.FC<CloudAuthButtonProps> = ({
  user,
  authReady,
  onSignIn,
  onSignOut,
  className = '',
}) => {
  const [busy, setBusy] = useState(false);

  if (!authReady) return null;

  const isOwner =
    Boolean(user?.emailVerified) && user?.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL;

  const handleSignIn = async () => {
    setBusy(true);
    try {
      await onSignIn();
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await onSignOut();
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    return (
      <div className={`inline-flex items-center justify-between sm:justify-start gap-2 px-2.5 sm:px-3 py-1.5 min-h-[40px] rounded-xl border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-[#0B5D47]/8 dark:bg-[#2AD693]/10 text-xs min-w-0 ${className}`}>
        <div className="flex items-center gap-1.5 min-w-0">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'صورة الحساب'}
              className="w-5 h-5 rounded-full object-cover shrink-0 border border-[#0B5D47]/30"
            />
          ) : (
            <Cloud className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
          )}
          <span className="font-semibold text-[#0E1D17] dark:text-[#EDF5F1] max-w-[110px] truncate">
            {user.displayName?.split(' ')[0] || 'حسابك متزامن'}
          </span>
          {isOwner && (
            <ShieldCheck
              className="w-3.5 h-3.5 text-[#B78428] dark:text-[#E3BF73] shrink-0"
              aria-label="حساب المالك"
            />
          )}
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={busy}
          title="تسجيل الخروج"
          aria-label="تسجيل الخروج"
          className="text-[#495E55] dark:text-[#93ACA1] hover:text-red-700 dark:hover:text-red-400 p-1 rounded transition-colors shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSignIn}
      disabled={busy}
      className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-xl border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] hover:border-[#0B5D47] dark:hover:border-[#2AD693] text-xs font-semibold text-[#0E1D17] dark:text-[#EDF5F1] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${className}`}
    >
      <LogIn className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
      <span>{busy ? 'جاري الدخول...' : 'دخول ومزامنة'}</span>
    </button>
  );
};
