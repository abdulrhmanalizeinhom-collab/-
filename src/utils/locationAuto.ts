import { CITIES, CalculationMethodId, CityLocation } from './prayerTimes';
import { WORLD_CITIES } from '../data/worldLocations';

const TIMEZONE_TO_CITY_ID: Record<string, string> = {
  // Middle East & Arab World
  'Asia/Makkah': 'makkah',
  'Asia/Riyadh': 'riyadh',
  'Africa/Cairo': 'eg-cairo',
  'Asia/Jerusalem': 'jerusalem',
  'Asia/Hebron': 'ps-hebron',
  'Asia/Gaza': 'ps-gaza',
  'Asia/Amman': 'amman',
  'Asia/Dubai': 'dubai',
  'Asia/Qatar': 'doha',
  'Asia/Kuwait': 'kuwait',
  'Asia/Bahrain': 'bh-manama',
  'Asia/Muscat': 'om-muscat',
  'Asia/Aden': 'ye-sanaa',
  'Asia/Beirut': 'beirut',
  'Asia/Damascus': 'damascus',
  'Asia/Baghdad': 'baghdad',
  'Africa/Khartoum': 'sd-khartoum',
  'Africa/Tripoli': 'ly-tripoli',
  'Africa/Tunis': 'tunis',
  'Africa/Algiers': 'algiers',
  'Africa/Casablanca': 'rabat',
  'Africa/Nouakchott': 'mr-nouakchott',
  'Africa/Mogadishu': 'so-mogadishu',
  'Africa/Djibouti': 'dj-djibouti',
  'Indian/Comoro': 'km-moroni',
  // Europe & Turkey
  'Europe/Istanbul': 'istanbul',
  'Europe/London': 'london',
  'Europe/Paris': 'fr-paris',
  'Europe/Berlin': 'de-berlin',
  'Europe/Madrid': 'es-madrid',
  'Europe/Rome': 'it-rome',
  'Europe/Amsterdam': 'nl-amsterdam',
  'Europe/Brussels': 'be-brussels',
  'Europe/Stockholm': 'se-stockholm',
  'Europe/Oslo': 'no-oslo',
  'Europe/Copenhagen': 'dk-copenhagen',
  'Europe/Zurich': 'ch-zurich',
  'Europe/Vienna': 'at-vienna',
  'Europe/Moscow': 'ru-moscow',
  // Asia & Oceania
  'Asia/Karachi': 'pk-karachi',
  'Asia/Kolkata': 'in-delhi',
  'Asia/Dhaka': 'bd-dhaka',
  'Asia/Jakarta': 'id-jakarta',
  'Asia/Kuala_Lumpur': 'my-kualalumpur',
  'Asia/Singapore': 'sg-singapore',
  'Asia/Tokyo': 'jp-tokyo',
  'Asia/Seoul': 'kr-seoul',
  'Asia/Shanghai': 'cn-beijing',
  'Asia/Bangkok': 'th-bangkok',
  'Asia/Manila': 'ph-manila',
  'Asia/Tashkent': 'uz-tashkent',
  'Asia/Baku': 'az-baku',
  'Asia/Tehran': 'ir-tehran',
  'Asia/Kabul': 'af-kabul',
  'Australia/Sydney': 'au-sydney',
  'Australia/Melbourne': 'au-melbourne',
  'Pacific/Auckland': 'nz-auckland',
  // Africa
  'Africa/Lagos': 'ng-lagos',
  'Africa/Johannesburg': 'za-johannesburg',
  'Africa/Nairobi': 'ke-nairobi',
  'Africa/Addis_Ababa': 'et-addis',
  'Africa/Dakar': 'sn-dakar',
  'Africa/Accra': 'gh-accra',
  // Americas
  'America/New_York': 'us-newyork',
  'America/Chicago': 'us-chicago',
  'America/Denver': 'us-denver',
  'America/Los_Angeles': 'us-losangeles',
  'America/Toronto': 'ca-toronto',
  'America/Vancouver': 'ca-vancouver',
  'America/Mexico_City': 'mx-mexico',
  'America/Sao_Paulo': 'br-saopaulo',
  'America/Argentina/Buenos_Aires': 'ar-buenosaires',
};

export function inferMethodByCountryOrCoords(
  countryCode: string | undefined,
  lat: number,
  lng: number
): CalculationMethodId {
  const cc = (countryCode || '').toUpperCase();
  if (cc === 'EG' || cc === 'SD' || cc === 'LY') return 'Egypt';
  if (['SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'YE'].includes(cc)) return 'UmmAlQura';
  if (['US', 'CA', 'MX'].includes(cc)) return 'ISNA';
  if (['PK', 'IN', 'BD', 'AF', 'NP', 'LK'].includes(cc)) return 'Karachi';

  // Geographic fallback if countryCode missing
  if (lat >= 22 && lat <= 31.8 && lng >= 25 && lng <= 36) return 'Egypt';
  if (lat >= 12.5 && lat <= 32.5 && lng >= 34.5 && lng <= 59.5) return 'UmmAlQura';
  if (lat >= 5 && lat <= 37 && lng >= 60 && lng <= 95) return 'Karachi';
  if (lng <= -50 && lat >= 12) return 'ISNA';
  return 'MWL';
}

export function detectDefaultCityFromTimezone(): CityLocation {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_TO_CITY_ID[tz]) {
      const targetId = TIMEZONE_TO_CITY_ID[tz];
      const matched =
        WORLD_CITIES.find((c) => c.id === targetId) ??
        CITIES.find((c) => c.id === targetId);
      if (matched) return matched;
    }
    if (tz) {
      if (tz.startsWith('America/')) {
        return {
          id: `auto-${tz}`,
          nameAr: 'التوقيت المحلي (الأمريكتين)',
          countryAr: tz.replace(/_/g, ' '),
          lat: tz.includes('Los_Angeles') || tz.includes('Vancouver') ? 34.0522 : tz.includes('Chicago') ? 41.8781 : tz.includes('Sao_Paulo') ? -23.5505 : 40.7128,
          lng: tz.includes('Los_Angeles') || tz.includes('Vancouver') ? -118.2437 : tz.includes('Chicago') ? -87.6298 : tz.includes('Sao_Paulo') ? -46.6333 : -74.006,
          timeZone: tz,
          defaultMethod: tz.includes('Sao_Paulo') || tz.includes('Argentina') ? 'MWL' : 'ISNA',
        };
      }
      if (tz.startsWith('Europe/')) {
        return {
          id: `auto-${tz}`,
          nameAr: 'التوقيت المحلي (أوروبا)',
          countryAr: tz.replace(/_/g, ' '),
          lat: 48.8566,
          lng: 2.3522,
          timeZone: tz,
          defaultMethod: 'MWL',
        };
      }
      if (tz.startsWith('Asia/')) {
        return {
          id: `auto-${tz}`,
          nameAr: 'التوقيت المحلي (آسيا)',
          countryAr: tz.replace(/_/g, ' '),
          lat: 21.4225,
          lng: 39.8262,
          timeZone: tz,
          defaultMethod: tz.includes('Karachi') || tz.includes('Kolkata') || tz.includes('Dhaka') ? 'Karachi' : 'MWL',
        };
      }
      if (tz.startsWith('Africa/')) {
        return {
          id: `auto-${tz}`,
          nameAr: 'التوقيت المحلي (إفريقيا)',
          countryAr: tz.replace(/_/g, ' '),
          lat: 6.5244,
          lng: 3.3792,
          timeZone: tz,
          defaultMethod: 'MWL',
        };
      }
      if (tz.startsWith('Australia/') || tz.startsWith('Pacific/')) {
        return {
          id: `auto-${tz}`,
          nameAr: 'التوقيت المحلي (أوقيانوسيا)',
          countryAr: tz.replace(/_/g, ' '),
          lat: -33.8688,
          lng: 151.2093,
          timeZone: tz,
          defaultMethod: 'MWL',
        };
      }
    }
  } catch {
    // ignore Intl errors
  }
  return CITIES.find((c) => c.id === 'makkah') ?? WORLD_CITIES[0];
}

export function findNearestPresetCity(lat: number, lng: number): CityLocation {
  let best = CITIES.find((c) => c.id === 'makkah') ?? WORLD_CITIES[0];
  let minDist = Infinity;
  for (const c of WORLD_CITIES) {
    const d = Math.hypot(c.lat - lat, c.lng - lng);
    if (d < minDist) {
      minDist = d;
      best = c;
    }
  }
  return best;
}

export async function reverseGeocodeArabic(
  lat: number,
  lng: number
): Promise<{ cityAr: string; countryAr: string; method: CalculationMethodId }> {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  if (typeof navigator === 'undefined' || navigator.onLine) {
    try {
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=ar`;
      const signal = typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(4000) : undefined;
      const res = await fetch(url, { signal });
      if (res.ok) {
        const data = await res.json();
        const cityAr = data.city || data.locality || data.principalSubdivision || 'موقعي الحالي';
        const countryAr = data.countryName || '';
        const method = inferMethodByCountryOrCoords(data.countryCode, lat, lng);
        return {
          cityAr,
          countryAr: countryAr || `${lat.toFixed(2)}°، ${lng.toFixed(2)}°`,
          method,
        };
      }
    } catch {
      // fallback if offline or timed out
    }
  }

  const nearest = findNearestPresetCity(lat, lng);
  const method = inferMethodByCountryOrCoords(undefined, lat, lng);
  return {
    cityAr: `بالقرب من ${nearest.nameAr}`,
    countryAr: `${lat.toFixed(2)}°، ${lng.toFixed(2)}° (${timeZone})`,
    method,
  };
}
