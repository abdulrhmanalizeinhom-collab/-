import { useEffect, useState } from 'react';
import {
  PublicAppStats,
  fetchPublicAppStatsFromServer,
  mergePublicAppStats,
  readCachedPublicAppStats,
  subscribePublicAppStats,
  writeCachedPublicAppStats,
} from '../services/firestoreSync';

const EMPTY_PUBLIC_STATS: PublicAppStats = {
  totalUsers: 0,
  activeToday: 0,
  activeLast7Days: 0,
  installedPwaCount: 0,
  signedInCount: 0,
  liveNowCount: 0,
  updatedAtMs: 0,
};

export function usePublicAppStats() {
  const [firestoreStats, setFirestoreStats] = useState<PublicAppStats | null>(() =>
    readCachedPublicAppStats()
  );
  const [serverStats, setServerStats] = useState<PublicAppStats | null>(null);
  const [hasLoaded, setHasLoaded] = useState(() => Boolean(readCachedPublicAppStats()));

  useEffect(() => {
    let active = true;
    const unsub = subscribePublicAppStats((data) => {
      if (!active) return;
      if (data) {
        setFirestoreStats(data);
        setHasLoaded(true);
      }
    });

    const loadFromServer = async () => {
      const next = await fetchPublicAppStatsFromServer();
      if (!active || !next) return;
      setServerStats(next);
      setHasLoaded(true);
    };

    loadFromServer();
    const timer = window.setInterval(loadFromServer, 45_000);

    return () => {
      active = false;
      unsub();
      window.clearInterval(timer);
    };
  }, []);

  const merged = mergePublicAppStats(firestoreStats, serverStats);

  useEffect(() => {
    if (merged && merged.totalUsers > 0) {
      writeCachedPublicAppStats(merged);
    }
  }, [
    merged?.totalUsers,
    merged?.activeToday,
    merged?.activeLast7Days,
    merged?.installedPwaCount,
    merged?.signedInCount,
    merged?.liveNowCount,
  ]);

  return {
    stats: merged ?? EMPTY_PUBLIC_STATS,
    hasLoaded,
  };
}
