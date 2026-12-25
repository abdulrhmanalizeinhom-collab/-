import React, { useEffect, useState } from 'react';
import { PrayerItem, formatCountdown, getNextPrayerInfo } from '../utils/prayerTimes';

interface LivePrayerCountdownProps {
  prayerItems: PrayerItem[];
  timeZone: string;
  className?: string;
}

export const LivePrayerCountdown: React.FC<LivePrayerCountdownProps> = ({
  prayerItems,
  timeZone,
  className = 'mt-0.5 text-2xl sm:text-3xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums tracking-tight',
}) => {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    () => getNextPrayerInfo(new Date(), timeZone, prayerItems).remainingSeconds
  );

  useEffect(() => {
    const sync = () => {
      setRemainingSeconds(
        getNextPrayerInfo(new Date(), timeZone, prayerItems).remainingSeconds
      );
    };
    sync();
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, [prayerItems, timeZone]);

  return (
    <p dir="ltr" className={className}>
      {formatCountdown(remainingSeconds)}
    </p>
  );
};
