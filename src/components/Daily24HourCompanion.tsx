import React, { useMemo } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  HeartHandshake,
  Moon,
  Radio,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import type { PrayerItem } from '../utils/prayerTimes';
import { toArabicIndicDigits } from '../data/quranData';
import type { DhikrCategoryId } from '../data/adhkarData';
import type { AppTab } from './TopBar';

interface Daily24HourCompanionProps {
  hours: number;
  isFriday: boolean;
  prayerItems: PrayerItem[];
  completedPrayers: Record<string, boolean>;
  completedAdhkarCount: number;
  todayTasbihCount: number;
  wirdCompletedToday: boolean;
  radioIsPlaying: boolean;
  onToggleRadioPlay: () => void;
  onOpenAdhkarCategory: (category: DhikrCategoryId) => void;
  onOpenSurah: (surahNumber: number) => void;
  onNavigate: (tab: AppTab) => void;
}

interface DayWindowSpec {
  id: 'suhoor' | 'fajr' | 'duha' | 'dhuhr' | 'asr' | 'maghrib' | 'night';
  label: string;
  title: string;
  worshipTip: string;
  actionLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  onAction: () => void;
  isActive: boolean;
  isDone: boolean;
}

export const Daily24HourCompanion: React.FC<Daily24HourCompanionProps> = ({
  hours,
  isFriday,
  prayerItems,
  completedPrayers,
  completedAdhkarCount,
  todayTasbihCount,
  wirdCompletedToday,
  radioIsPlaying,
  onToggleRadioPlay,
  onOpenAdhkarCategory,
  onOpenSurah,
  onNavigate,
}) => {
  const timesMap = useMemo(() => {
    const map: Record<string, number> = {
      fajr: 4.5,
      sunrise: 6,
      dhuhr: 12,
      asr: 15.5,
      maghrib: 18,
      isha: 19.5,
    };
    for (const p of prayerItems) {
      map[p.key] = p.timeHours;
    }
    return map;
  }, [prayerItems]);

  const currentWindowId = useMemo<DayWindowSpec['id']>(() => {
    if (hours >= 2.5 && hours < timesMap.fajr) return 'suhoor';
    if (hours >= timesMap.fajr && hours < timesMap.sunrise + 1.2) return 'fajr';
    if (hours >= timesMap.sunrise + 1.2 && hours < timesMap.dhuhr - 0.15) return 'duha';
    if (hours >= timesMap.dhuhr - 0.15 && hours < timesMap.asr) return 'dhuhr';
    if (hours >= timesMap.asr && hours < timesMap.maghrib) return 'asr';
    if (hours >= timesMap.maghrib && hours < timesMap.isha) return 'maghrib';
    return 'night';
  }, [hours, timesMap]);

  const windows: DayWindowSpec[] = [
    {
      id: 'suhoor',
      label: 'السَّحَر والتهجد',
      title: 'ثلث الليل الآخر واستجابة الدعاء',
      worshipTip: 'أفضل أوقات المناجاة والاستغفار وركعتين في جوف الليل قبل أذان الفجر.',
      actionLabel: 'أدعية ومناجاة مأثورة',
      icon: Sparkles,
      onAction: () => onOpenAdhkarCategory('duas'),
      isActive: currentWindowId === 'suhoor',
      isDone: Boolean(completedPrayers.fajr),
    },
    {
      id: 'fajr',
      label: 'الفجر والصباح',
      title: 'بداية اليوم المبارك وأذكار الصباح',
      worshipTip: 'صلاة الفجر في وقتها ثم حصّن يومك بأذكار الصباح وآية الكرسي والمعوذات.',
      actionLabel: 'ابدأ أذكار الصباح',
      icon: Sunrise,
      onAction: () => onOpenAdhkarCategory('morning'),
      isActive: currentWindowId === 'fajr',
      isDone: Boolean(completedPrayers.fajr) && completedAdhkarCount >= 3,
    },
    {
      id: 'duha',
      label: 'الضحى والإشراق',
      title: 'صلاة الأوابين والتسبيح أثناء العمل',
      worshipTip: 'ركعتا الضحى تجزئان عن صدقة ٣٦٠ مفصلاً، ورطّب لسانك بالتسبيح في يومك.',
      actionLabel: 'المسبحة الإلكترونية',
      icon: Sun,
      onAction: () => onNavigate('tasbih'),
      isActive: currentWindowId === 'duha',
      isDone: todayTasbihCount >= 33,
    },
    {
      id: 'dhuhr',
      label: 'الظهر والورد',
      title: isFriday ? 'جمعة مباركة · وقت سورة الكهف' : 'راحة القلب بذكر الله والورد القرآني',
      worshipTip: isFriday
        ? 'أكثر من الصلاة على النبي ﷺ واقرأ سورة الكهف لتنير ما بين الجمعتين.'
        : 'صلِّ الظهر واجعل لك ورداً من المصحف ولو صفحتين لتجديد نشاط روحك.',
      actionLabel: isFriday ? 'افتح سورة الكهف' : 'افتح المصحف الشريف',
      icon: BookOpen,
      onAction: () => onOpenSurah(isFriday ? 18 : 36),
      isActive: currentWindowId === 'dhuhr',
      isDone: Boolean(completedPrayers.dhuhr) || wirdCompletedToday,
    },
    {
      id: 'asr',
      label: 'العصر والمساء',
      title: 'ساعة السكينة وأذكار المساء',
      worshipTip: isFriday
        ? 'اغتنم ساعة الإجابة قبل المغرب مع أذكار المساء والدعاء لك ولأهلك.'
        : 'حافظ على صلاة العصر وأذكار المساء وقراءة آيات الطمأنينة قبل الغروب.',
      actionLabel: 'ابدأ أذكار المساء',
      icon: Sunset,
      onAction: () => onOpenAdhkarCategory('evening'),
      isActive: currentWindowId === 'asr',
      isDone: Boolean(completedPrayers.asr) && completedAdhkarCount >= 5,
    },
    {
      id: 'maghrib',
      label: 'المغرب والأوبة',
      title: 'أذكار ما بعد الصلاة وهدوء المساء',
      worshipTip: 'أتممت نهارك بحمد الله؛ لا تترك تسبيح ٣٣ بعد المغرب والاستماع للتلاوات الهادئة.',
      actionLabel: 'أذكار بعد الصلاة',
      icon: HeartHandshake,
      onAction: () => onOpenAdhkarCategory('after_prayer'),
      isActive: currentWindowId === 'maghrib',
      isDone: Boolean(completedPrayers.maghrib),
    },
    {
      id: 'night',
      label: 'العشاء والوتر',
      title: 'ختام اليوم بسورة الملك وأذكار النوم',
      worshipTip: 'الوتر وأذكار النوم وسورة الملك تمنحك نوماً هادئاً في حفظ الله حتى الفجر.',
      actionLabel: 'أذكار النوم وسورة الملك',
      icon: Moon,
      onAction: () => onOpenAdhkarCategory('sleep'),
      isActive: currentWindowId === 'night',
      isDone: Boolean(completedPrayers.isha),
    },
  ];

  const activeWindow = windows.find((w) => w.isActive) ?? windows[0];
  const ActiveIcon = activeWindow.icon;
  const doneCount = windows.filter((w) => w.isDone).length;

  return (
    <section
      aria-label="رفيقك الإيماني على مدار ٢٤ ساعة"
      className="rounded-2xl glass-surface border border-[#0B5D47]/30 dark:border-[#2AD693]/30 bg-white dark:bg-[#0D1E18] p-4 sm:p-6 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3.5 sm:gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#0B5D47] dark:bg-[#1EC987] text-white dark:text-[#06110D] flex items-center justify-center shrink-0">
            <ActiveIcon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#B78428] dark:text-[#E3BF73]">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>رفيقك ٢٤ ساعة بدون نت · وقت {activeWindow.label} الآن</span>
            </div>
            <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              {activeWindow.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#495E55] dark:text-[#93ACA1] leading-relaxed">
              {activeWindow.worshipTip}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={activeWindow.onAction}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs font-bold whitespace-nowrap"
          >
            {activeWindow.actionLabel}
          </button>

          <button
            type="button"
            onClick={onToggleRadioPlay}
            className={`w-full sm:w-auto min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              radioIsPlaying
                ? 'border-[#0B5D47] bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693] dark:bg-[#2AD693]/15 dark:text-[#2AD693]'
                : 'border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-[#0E1D17] dark:text-[#EDF5F1]'
            }`}
          >
            <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{radioIsPlaying ? 'البث القرآني يعمل' : 'تلاوة مستمرة ٢٤ ساعة'}</span>
          </button>
        </div>
      </div>

      {/* 24-Hour Continuous Rhythm Bar */}
      <div className="space-y-2 pt-3 border-t border-[#D8E3DC] dark:border-[#1A332A]">
        <div className="flex items-center justify-between text-[11px] font-semibold text-[#495E55] dark:text-[#93ACA1]">
          <span>إيقاع يومك الإيماني على مدار الساعة</span>
          <span className="text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
            {toArabicIndicDigits(doneCount)} من {toArabicIndicDigits(windows.length)} محطات مكتملة اليوم
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {windows.map((w) => {
            const Icon = w.icon;
            return (
              <button
                key={w.id}
                type="button"
                onClick={w.onAction}
                className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-right flex items-center justify-between gap-2 transition-colors ${
                  w.isActive
                    ? 'border-[#0B5D47] dark:border-[#2AD693] bg-[#0B5D47]/10 dark:bg-[#2AD693]/15 text-[#0B5D47] dark:text-[#2AD693]'
                    : w.isDone
                    ? 'border-[#B78428]/35 dark:border-[#E3BF73]/35 bg-[#F2F6F4] dark:bg-[#06110D] text-[#0E1D17] dark:text-[#EDF5F1]'
                    : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1]'
                }`}
              >
                <div className="min-w-0">
                  <span className="block text-[11px] font-bold truncate">{w.label}</span>
                  <span className="block text-[10px] opacity-80 truncate">
                    {w.isActive ? 'الوقت الحالي' : w.isDone ? 'مكتمل' : 'متاح الآن'}
                  </span>
                </div>
                {w.isDone ? (
                  <Check className="w-3.5 h-3.5 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
                ) : (
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
