import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Compass, Globe, LocateFixed } from 'lucide-react';
import { CityLocation } from '../utils/prayerTimes';
import { GlobalLocationPicker } from './GlobalLocationPicker';
import {
  calculateDistanceToMakkahKm,
  calculateQiblaBearing,
  getArabicDirectionLabel,
} from '../utils/qibla';

interface QiblaViewProps {
  city: CityLocation;
  onSelectCity: (city: CityLocation) => void;
  onAutoDetectLocation: () => Promise<boolean>;
}

type SensorState = 'idle' | 'checking' | 'active' | 'unavailable';

export const QiblaView: React.FC<QiblaViewProps> = ({
  city,
  onSelectCity,
  onAutoDetectLocation,
}) => {
  const [deviceHeading, setDeviceHeading] = useState<number>(0);
  const [sensorState, setSensorState] = useState<SensorState>('idle');
  const [sensorMessage, setSensorMessage] = useState<string | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const dialRef = useRef<SVGSVGElement | null>(null);
  const isDraggingRef = useRef(false);

  const bearing = calculateQiblaBearing(city.lat, city.lng);
  const distanceKm = calculateDistanceToMakkahKm(city.lat, city.lng);
  const directionLabel = getArabicDirectionLabel(bearing);

  // Relative angle of Qibla relative to top of screen (when user faces deviceHeading)
  const relativeQiblaAngle = (bearing - deviceHeading + 360) % 360;
  const alignmentDiff = Math.min(relativeQiblaAngle, 360 - relativeQiblaAngle);
  const isAligned = alignmentDiff <= 5;

  useEffect(() => {
    if (sensorState !== 'checking' && sensorState !== 'active') return;

    let receivedValidReading = false;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      const webkitHeading = (e as DeviceOrientationEvent & { webkitCompassHeading?: number })
        .webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        receivedValidReading = true;
        setSensorState('active');
        setSensorMessage('البوصلة المغناطيسية متصلة وتتحرك مع دوران هاتفك.');
        setDeviceHeading(Math.round(webkitHeading));
      } else if (typeof e.alpha === 'number' && e.alpha !== null) {
        receivedValidReading = true;
        setSensorState('active');
        setSensorMessage('البوصلة متصلة وتتحرك مع دوران جهازك.');
        setDeviceHeading(Math.round((360 - e.alpha) % 360));
      }
    };

    window.addEventListener('deviceorientationabsolute' as keyof WindowEventMap, handleOrientation as EventListener, true);
    window.addEventListener('deviceorientation', handleOrientation, true);

    const timeout = setTimeout(() => {
      if (!receivedValidReading) {
        setSensorState('unavailable');
        setSensorMessage(
          'هذا الجهاز أو المتصفح لا يوفر قراءة بوصلة مغناطيسية مباشرة. يمكنك تدوير قرص البوصلة يدوياً باللمس أو الفأرة باتجاه الشمال لمعرفة القبلة بدقة.'
        );
      }
    }, 1500);

    return () => {
      clearTimeout(timeout);
      window.removeEventListener('deviceorientationabsolute' as keyof WindowEventMap, handleOrientation as EventListener, true);
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [sensorState]);

  const enableLiveCompass = async () => {
    setSensorMessage(null);
    const DeviceOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (DeviceOrient && typeof DeviceOrient.requestPermission === 'function') {
      try {
        const res = await DeviceOrient.requestPermission();
        if (res === 'granted') {
          setSensorState('checking');
        } else {
          setSensorState('unavailable');
          setSensorMessage('لم يتم منح إذن البوصلة. يمكنك استخدام القرص التفاعلي يدوياً.');
        }
      } catch {
        setSensorState('unavailable');
        setSensorMessage('تعذر تشغيل مستشعر البوصلة على هذا الجهاز.');
      }
    } else if ('DeviceOrientationEvent' in window) {
      setSensorState('checking');
    } else {
      setSensorState('unavailable');
      setSensorMessage('المتصفح الحالي لا يدعم مستشعر البوصلة.');
    }
  };

  const updateHeadingFromPointer = (clientX: number, clientY: number) => {
    if (!dialRef.current) return;
    const rect = dialRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angleRad = Math.atan2(clientX - cx, -(clientY - cy));
    const deg = ((angleRad * 180) / Math.PI + 360) % 360;
    if (sensorState === 'active') setSensorState('idle');
    setDeviceHeading(Math.round(deg));
  };

  const handleAutoLocate = async () => {
    setLocLoading(true);
    await onAutoDetectLocation();
    setLocLoading(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D4AF5A]/30 dark:border-[#D4AF5A]/25 pb-6">
        <div>
          <h1 className="font-amiri text-3xl sm:text-4xl font-bold text-[#123A2E] dark:text-[#FBF7EE]">
            اتجاه القبلة الشريفة
          </h1>
          <p className="text-sm text-[#495E55] dark:text-[#C5D8D0] mt-1">
            بوصلة القبلة التفاعلية لمدينة {city.nameAr} ({city.countryAr})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLocationPickerOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-xl border border-[#D4AF5A]/35 dark:border-[#D4AF5A]/30 bg-[#FAF6EE] dark:bg-[#0B2D24] hover:border-[#123A2E] dark:hover:border-[#E7C97E] text-xs font-semibold text-[#123A2E] dark:text-[#FBF7EE] transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-4 h-4 text-[#123A2E] dark:text-[#E7C97E]" aria-hidden="true" />
            <span>تغيير الدولة والمحافظة</span>
          </button>

          <button
            type="button"
            onClick={handleAutoLocate}
            disabled={locLoading}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-xl bg-[#123A2E] hover:bg-[#0D2B22] border border-[#D4AF5A]/45 dark:bg-[#D4AF5A] dark:hover:bg-[#E7C97E] text-[#FAF6EE] dark:text-[#08221B] text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
            <span>{locLoading ? 'جاري التحديد...' : 'تحديد موقعي الآن'}</span>
          </button>
        </div>
      </div>

      {locationPickerOpen && (
        <div className="rounded-2xl border border-[#D8E3DC] dark:border-[#1A332A] bg-white dark:bg-[#0D1E18] p-5 sm:p-6">
          <GlobalLocationPicker
            currentCity={city}
            onSelectCity={onSelectCity}
            onAutoDetectLocation={onAutoDetectLocation}
            onClose={() => setLocationPickerOpen(false)}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Interactive Compass Dial */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-between space-y-6">
          {/* Top Alignment Banner */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D8E3DC] dark:border-[#1A332A]">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              {isAligned ? (
                <span className="inline-flex items-center gap-1.5 text-[#0B5D47] dark:text-[#2AD693]">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>اتجاهك متطابق مع القبلة الآن</span>
                </span>
              ) : (
                <span className="text-[#495E55] dark:text-[#93ACA1]">
                  اسحب قرص البوصلة أو حرّك شريط الشمال لمطابقة اتجاهك
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
              زاوية القبلة: {bearing.toFixed(1)}°
            </span>
          </div>

          {/* Interactive SVG Compass */}
          <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center touch-none select-none">
            {/* Fixed Top Target Pointer (Where phone/user is facing) */}
            <div
              className={`absolute -top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[12px] border-l-transparent border-r-transparent transition-colors ${
                isAligned
                  ? 'border-t-[#0B5D47] dark:border-t-[#2AD693]'
                  : 'border-t-[#B78428] dark:border-t-[#E3BF73]'
              }`}
              aria-hidden="true"
            />

            <svg
              ref={dialRef}
              viewBox="0 0 320 320"
              onPointerDown={(e) => {
                isDraggingRef.current = true;
                (e.target as Element).setPointerCapture?.(e.pointerId);
                updateHeadingFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (isDraggingRef.current) {
                  updateHeadingFromPointer(e.clientX, e.clientY);
                }
              }}
              onPointerUp={() => {
                isDraggingRef.current = false;
              }}
              className="w-full h-full cursor-grab active:cursor-grabbing"
            >
              <circle
                cx="160"
                cy="160"
                r="146"
                fill="none"
                strokeWidth="2"
                className={
                  isAligned
                    ? 'stroke-[#0B5D47] dark:stroke-[#2AD693]'
                    : 'stroke-[#C4D4CA] dark:stroke-[#254439]'
                }
              />
              <circle
                cx="160"
                cy="160"
                r="120"
                fill="none"
                strokeWidth="1"
                strokeDasharray="3 5"
                className="stroke-[#D8E3DC] dark:stroke-[#1A332A]"
              />

              {/* Rotating Compass Rose */}
              <g transform={`rotate(${-deviceHeading} 160 160)`}>
                <text x="160" y="34" textAnchor="middle" className="fill-[#0B5D47] dark:fill-[#2AD693] text-sm font-bold">
                  شمال
                </text>
                <text x="286" y="165" textAnchor="middle" className="fill-[#495E55] dark:fill-[#93ACA1] text-xs font-medium">
                  شرق
                </text>
                <text x="160" y="294" textAnchor="middle" className="fill-[#495E55] dark:fill-[#93ACA1] text-xs font-medium">
                  جنوب
                </text>
                <text x="34" y="165" textAnchor="middle" className="fill-[#495E55] dark:fill-[#93ACA1] text-xs font-medium">
                  غرب
                </text>

                {Array.from({ length: 36 }).map((_, idx) => {
                  const deg = idx * 10;
                  const major = idx % 9 === 0;
                  return (
                    <line
                      key={deg}
                      x1="160"
                      y1={major ? 14 : 18}
                      x2="160"
                      y2={major ? 24 : 22}
                      transform={`rotate(${deg} 160 160)`}
                      className={major ? 'stroke-[#B78428] dark:stroke-[#E3BF73]' : 'stroke-[#C4D4CA] dark:stroke-[#254439]'}
                      strokeWidth={major ? 2 : 1}
                    />
                  );
                })}
              </g>

              {/* Qibla Needle */}
              <g transform={`rotate(${relativeQiblaAngle} 160 160)`}>
                <polygon
                  points="160,44 170,160 160,148 150,160"
                  className="fill-[#0B5D47] dark:fill-[#2AD693]"
                />
                <polygon
                  points="160,260 166,160 160,170 154,160"
                  className="fill-[#C4D4CA] dark:fill-[#254439]"
                />
                <rect
                  x="151"
                  y="30"
                  width="18"
                  height="18"
                  rx="3"
                  className="fill-[#0E1D17] dark:fill-[#EDF5F1] stroke-[#B78428] dark:stroke-[#E3BF73]"
                  strokeWidth="1.5"
                />
              </g>

              <circle cx="160" cy="160" r="7" className="fill-[#B78428] dark:fill-[#E3BF73]" />
            </svg>
          </div>

          {/* Controls */}
          <div className="w-full max-w-md space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#495E55] dark:text-[#93ACA1]">
                <span>اتجاهك الحالي من الشمال</span>
                <span className="tabular-nums font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">
                  {deviceHeading}° ({getArabicDirectionLabel(deviceHeading)})
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={359}
                value={deviceHeading}
                onChange={(e) => {
                  if (sensorState === 'active') setSensorState('idle');
                  setDeviceHeading(Number(e.target.value));
                }}
                aria-label="تدوير اتجاه البوصلة"
                className="w-full accent-[#0B5D47] dark:accent-[#2AD693] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {[
                { label: 'شمال', deg: 0 },
                { label: 'شرق', deg: 90 },
                { label: 'جنوب', deg: 180 },
                { label: 'غرب', deg: 270 },
                { label: 'القبلة', deg: Math.round(bearing) },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    if (sensorState === 'active') setSensorState('idle');
                    setDeviceHeading(preset.deg);
                  }}
                  className={`min-h-[36px] px-2 py-1 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    preset.label === 'القبلة'
                      ? 'border-[#0B5D47]/40 bg-[#0B5D47]/10 text-[#0B5D47] dark:border-[#2AD693]/40 dark:bg-[#2AD693]/10 dark:text-[#2AD693]'
                      : 'border-[#D8E3DC] dark:border-[#1A332A] bg-[#F2F6F4] dark:bg-[#06110D] text-[#495E55] dark:text-[#93ACA1] hover:text-[#0E1D17] dark:hover:text-[#EDF5F1]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={enableLiveCompass}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#0B5D47] hover:bg-[#084736] dark:bg-[#1EC987] dark:hover:bg-[#2AD693] text-white dark:text-[#06110D] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>
                {sensorState === 'active'
                  ? 'البوصلة الحية تعمل الآن'
                  : sensorState === 'checking'
                  ? 'جاري فحص مستشعر البوصلة...'
                  : 'تفعيل البوصلة المغناطيسية (للهواتف)'}
              </span>
            </button>

            {sensorMessage && (
              <p className="text-xs leading-relaxed text-center text-[#B78428] dark:text-[#E3BF73]">
                {sensorMessage}
              </p>
            )}
          </div>
        </div>

        {/* Bearing Metrics & Orientation Guide */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0D1E18] border border-[#D8E3DC] dark:border-[#1A332A] rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            <h2 className="font-amiri text-2xl font-bold text-[#0E1D17] dark:text-[#EDF5F1]">
              بيانات القبلة وإرشادات التوجيه
            </h2>

            <dl className="divide-y divide-[#D8E3DC] dark:divide-[#1A332A] text-sm">
              <div className="py-4 flex items-center justify-between gap-4">
                <dt className="text-[#495E55] dark:text-[#93ACA1]">زاوية القبلة من الشمال الحقيقي</dt>
                <dd className="text-xl font-bold text-[#0B5D47] dark:text-[#2AD693] tabular-nums">
                  {bearing.toFixed(1)}°
                </dd>
              </div>

              <div className="py-4 flex items-center justify-between gap-4">
                <dt className="text-[#495E55] dark:text-[#93ACA1]">الاتجاه العام</dt>
                <dd className="font-semibold text-[#0E1D17] dark:text-[#EDF5F1]">{directionLabel}</dd>
              </div>

              <div className="py-4 flex items-center justify-between gap-4">
                <dt className="text-[#495E55] dark:text-[#93ACA1]">المسافة إلى الكعبة المشرفة</dt>
                <dd className="font-semibold text-[#0E1D17] dark:text-[#EDF5F1] tabular-nums">
                  {distanceKm.toLocaleString('ar-EG')} كم
                </dd>
              </div>

              <div className="py-4 flex items-center justify-between gap-4">
                <dt className="text-[#495E55] dark:text-[#93ACA1]">إحداثيات موقعك</dt>
                <dd dir="ltr" className="text-xs text-[#495E55] dark:text-[#93ACA1] tabular-nums">
                  {city.lat.toFixed(3)}°, {city.lng.toFixed(3)}°
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl bg-[#F2F6F4] dark:bg-[#06110D] border border-[#D8E3DC] dark:border-[#1A332A] p-4 space-y-2">
            <p className="text-xs font-semibold text-[#0B5D47] dark:text-[#2AD693]">
              كيف تعرف القبلة بدون بوصلة؟
            </p>
            <p className="text-xs leading-relaxed text-[#495E55] dark:text-[#93ACA1]">
              اتجاه القبلة في {city.nameAr} هو <strong>{directionLabel}</strong> بزاوية{' '}
              <span className="tabular-nums font-semibold">{Math.round(bearing)}°</span> من الشمال مع عقارب الساعة.
              عند معرفة جهة الشمال أو شروق الشمس (الشرق)، أدر القرص التفاعلي في البوصلة لتطابق جهة الشمال، وسيشير المؤشر الأخضر ذو الرمز الأسود مباشرة إلى الكعبة المشرفة.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
