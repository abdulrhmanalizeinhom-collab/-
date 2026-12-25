import React, { useEffect, useMemo, useState } from 'react';
import { Check, Globe, LocateFixed, MapPin, Search, X } from 'lucide-react';
import type { CityLocation } from '../utils/prayerTimes';
import {
  WORLD_CITIES,
  filterOfflineLocations,
  getCountryNames,
  searchGlobalLocationsOnline,
} from '../data/worldLocations';
import { toArabicIndicDigits } from '../data/quranData';

interface GlobalLocationPickerProps {
  currentCity: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  onAutoDetectLocation: () => Promise<boolean>;
  onClose?: () => void;
  compact?: boolean;
}

const QUICK_COUNTRIES = [
  'ALL',
  'مصر',
  'السعودية',
  'الإمارات',
  'فلسطين',
  'الأردن',
  'الكويت',
  'قطر',
  'العراق',
  'المغرب',
  'الجزائر',
  'تركيا',
];

export const GlobalLocationPicker: React.FC<GlobalLocationPickerProps> = ({
  currentCity,
  onSelectCity,
  onAutoDetectLocation,
  onClose,
  compact = false,
}) => {
  const countries = useMemo(() => getCountryNames(), []);
  const [selectedCountry, setSelectedCountry] = useState<string>(() => {
    if (countries.includes(currentCity.countryAr)) return currentCity.countryAr;
    return 'ALL';
  });
  const [query, setQuery] = useState('');
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [onlineResults, setOnlineResults] = useState<CityLocation[]>([]);
  const [onlineSearching, setOnlineSearching] = useState(false);

  const offlineMatches = useMemo(() => {
    // If user searches globally, search across all countries first when query is non-empty
    const effectiveCountry = query.trim().length > 0 ? 'ALL' : selectedCountry;
    return filterOfflineLocations(query, effectiveCountry);
  }, [query, selectedCountry]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setOnlineResults([]);
      setOnlineSearching(false);
      return;
    }

    let cancelled = false;
    setOnlineSearching(true);
    const timer = setTimeout(async () => {
      const results = await searchGlobalLocationsOnline(trimmed);
      if (!cancelled) {
        setOnlineResults(results);
        setOnlineSearching(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleGpsClick = async () => {
    setLocLoading(true);
    setLocError(null);
    const ok = await onAutoDetectLocation();
    if (!ok) {
      setLocError(
        'تعذر التقاط موقعك تلقائياً — تأكد من منح إذن الموقع في المتصفح أو اختر محافظتك من القائمة أدناه.'
      );
    } else {
      onClose?.();
    }
    setLocLoading(false);
  };

  const handlePick = (city: CityLocation) => {
    onSelectCity(city);
    onClose?.();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-amiri text-xl sm:text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1] flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#0B5D47] dark:text-[#2AD693]" aria-hidden="true" />
            <span>اختر أي دولة أو محافظة أو مدينة</span>
          </h3>
          <p className="text-xs text-[#495E55] dark:text-[#93ACA1] mt-0.5 tabular-nums">
            يشمل جميع محافظات مصر الـ {toArabicIndicDigits(27)} و{toArabicIndicDigits(WORLD_CITIES.length)}+ مدينة عالمية بدون نت · مع بحث عالمي لأي منطقة
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGpsClick}
            disabled={locLoading}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <LocateFixed className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{locLoading ? 'جاري تحديد موقعك...' : 'تحديد موقعي الآن (GPS)'}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق قائمة المواقع"
              className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] flex items-center justify-center text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {locError && (
        <p className="text-xs text-red-700 dark:text-red-400 bg-red-500/8 border border-red-500/20 rounded-xl px-3.5 py-2.5">
          {locError}
        </p>
      )}

      {/* Search + Country Dropdown Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-7 relative">
          <Search
            className="w-4 h-4 text-[#62776E] dark:text-[#758E83] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم أي محافظة أو مدينة أو دولة (مثلاً: المنصورة، سوهاج، جدة، باريس)..."
            aria-label="ابحث عن محافظة أو مدينة أو دولة"
            className="w-full min-h-[44px] pr-10 pl-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs sm:text-sm text-[#0E1D17] dark:text-[#EDF5F1] placeholder:text-[#62776E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5D47]"
          />
        </div>

        <div className="md:col-span-5">
          <select
            aria-label="تصفية حسب الدولة"
            value={selectedCountry}
            onChange={(e) => {
              setSelectedCountry(e.target.value);
              setQuery('');
            }}
            className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] text-xs sm:text-sm font-medium text-[#0E1D17] dark:text-[#EDF5F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B5D47]"
          >
            <option value="ALL">جميع الدول ({toArabicIndicDigits(countries.length)} دولة)</option>
            {countries.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Country Tabs */}
      {!query.trim() && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {QUICK_COUNTRIES.map((cName) => {
            const active = selectedCountry === cName;
            const label = cName === 'ALL' ? 'كل الدول' : cName;
            return (
              <button
                key={cName}
                type="button"
                onClick={() => setSelectedCountry(cName)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#0B5D47] dark:bg-[#1EC987] border-[#0B5D47] dark:border-[#1EC987] text-white dark:text-[#06110D]'
                    : 'bg-[#F2F6F4] dark:bg-[#06110D] border-[#D8E3DC] dark:border-[#254439] text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {/* Offline Curated Cities & Governorates Grid */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          compact ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
        } gap-2.5 max-h-[320px] overflow-y-auto pr-0.5`}
      >
        {offlineMatches.map((item) => {
          const isCurrent = item.id === currentCity.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePick(item)}
              className={`min-h-[52px] px-3.5 py-2.5 rounded-xl border text-right flex items-center justify-between gap-2 transition-colors ${
                isCurrent
                  ? 'border-[#0B5D47] dark:border-[#2AD693] bg-[#0B5D47]/10 dark:bg-[#2AD693]/15'
                  : 'border-[#D8E3DC] dark:border-[#254439] bg-[#F2F6F4] dark:bg-[#06110D] hover:border-[#0B5D47]/60 dark:hover:border-[#2AD693]/60'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                  {item.nameAr}
                </p>
                <p className="text-[11px] text-[#495E55] dark:text-[#93ACA1] truncate">
                  {item.countryAr}
                </p>
              </div>
              {isCurrent ? (
                <Check className="w-4 h-4 text-[#0B5D47] dark:text-[#2AD693] shrink-0" aria-hidden="true" />
              ) : (
                <MapPin className="w-3.5 h-3.5 text-[#62776E] dark:text-[#758E83] shrink-0" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Live Global Online Search Fallback (for any town/district/country worldwide) */}
      {query.trim().length >= 2 && (
        <div className="pt-2 border-t border-[#D8E3DC] dark:border-[#1A332A] space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#495E55] dark:text-[#93ACA1]">
            <span className="font-semibold text-[#0B5D47] dark:text-[#2AD693]">
              نتائج البحث العالمي المفتوح (أي مدينة أو قرية في العالم)
            </span>
            {onlineSearching && <span>جاري البحث...</span>}
          </div>

          {!onlineSearching && onlineResults.length === 0 && offlineMatches.length === 0 && (
            <p className="text-xs text-[#495E55] dark:text-[#93ACA1]">
              لم يُعثر على نتائج مطابقة — جرّب كتابة اسم المحافظة أو الدولة بالعربية أو الإنجليزية، أو استخدم زر تحديد موقعي التلقائي (GPS).
            </p>
          )}

          {onlineResults.length > 0 && (
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                compact ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
              } gap-2.5`}
            >
              {onlineResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handlePick(item)}
                  className="min-h-[52px] px-3.5 py-2.5 rounded-xl border border-[#B78428]/30 dark:border-[#E3BF73]/30 bg-[#F7FAF8] dark:bg-[#10241D] hover:border-[#0B5D47] dark:hover:border-[#2AD693] text-right flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#0E1D17] dark:text-[#EDF5F1] truncate">
                      {item.nameAr}
                    </p>
                    <p className="text-[11px] text-[#B78428] dark:text-[#E3BF73] truncate">
                      {item.countryAr} · يُحفظ للاستخدام بدون نت
                    </p>
                  </div>
                  <Globe className="w-4 h-4 text-[#B78428] dark:text-[#E3BF73] shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
