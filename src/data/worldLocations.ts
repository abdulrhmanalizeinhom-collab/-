import type { CalculationMethodId, CityLocation } from '../utils/prayerTimes';

function inferMethodHelper(
  countryCode: string | undefined,
  lat: number,
  lng: number
): CalculationMethodId {
  const cc = (countryCode || '').toUpperCase();
  if (cc === 'EG' || cc === 'SD' || cc === 'LY') return 'Egypt';
  if (['SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'YE'].includes(cc)) return 'UmmAlQura';
  if (['US', 'CA', 'MX'].includes(cc)) return 'ISNA';
  if (['PK', 'IN', 'BD', 'AF'].includes(cc)) return 'Karachi';
  if (lat >= 22 && lat <= 31.8 && lng >= 25 && lng <= 36) return 'Egypt';
  if (lat >= 15 && lat <= 32 && lng >= 34.5 && lng <= 56) return 'UmmAlQura';
  if (lng <= -50 && lat >= 15) return 'ISNA';
  return 'MWL';
}

export interface CountryGroup {
  countryAr: string;
  countryCode: string;
  regionOrder: number;
  cities: CityLocation[];
}

export const WORLD_CITIES: CityLocation[] = [
  // ======================== مصر — جميع المحافظات (27 محافظة) ========================
  { id: 'eg-cairo', nameAr: 'القاهرة', countryAr: 'مصر', lat: 30.0444, lng: 31.2357, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-giza', nameAr: 'الجيزة', countryAr: 'مصر', lat: 30.0131, lng: 31.2089, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-qalyubia', nameAr: 'القليوبية (بنها)', countryAr: 'مصر', lat: 30.466, lng: 31.1848, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-alexandria', nameAr: 'الإسكندرية', countryAr: 'مصر', lat: 31.2001, lng: 29.9187, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-beheira', nameAr: 'البحيرة (دمنهور)', countryAr: 'مصر', lat: 31.0409, lng: 30.47, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-matrouh', nameAr: 'مرسى مطروح', countryAr: 'مصر', lat: 31.3543, lng: 27.2373, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-kafr-el-sheikh', nameAr: 'كفر الشيخ', countryAr: 'مصر', lat: 31.1107, lng: 30.9388, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-gharbia', nameAr: 'الغربية (طنطا)', countryAr: 'مصر', lat: 30.7865, lng: 31.0004, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-dakahlia', nameAr: 'الدقهلية (المنصورة)', countryAr: 'مصر', lat: 31.0409, lng: 31.3785, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-damietta', nameAr: 'دمياط', countryAr: 'مصر', lat: 31.4175, lng: 31.8144, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-sharqia', nameAr: 'الشرقية (الزقازيق)', countryAr: 'مصر', lat: 30.5877, lng: 31.502, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-monufia', nameAr: 'المنوفية (شبين الكوم)', countryAr: 'مصر', lat: 30.5526, lng: 31.0101, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-port-said', nameAr: 'بورسعيد', countryAr: 'مصر', lat: 31.2653, lng: 32.3019, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-ismailia', nameAr: 'الإسماعيلية', countryAr: 'مصر', lat: 30.5965, lng: 32.2715, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-suez', nameAr: 'السويس', countryAr: 'مصر', lat: 29.9668, lng: 32.5498, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-north-sinai', nameAr: 'شمال سيناء (العريش)', countryAr: 'مصر', lat: 31.1321, lng: 33.8033, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-south-sinai', nameAr: 'جنوب سيناء (شرم الشيخ / الطور)', countryAr: 'مصر', lat: 27.9158, lng: 34.3299, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-faiyum', nameAr: 'الفيوم', countryAr: 'مصر', lat: 29.3084, lng: 30.8428, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-beni-suef', nameAr: 'بني سويف', countryAr: 'مصر', lat: 29.0661, lng: 31.0994, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-minya', nameAr: 'المنيا', countryAr: 'مصر', lat: 28.0871, lng: 30.7618, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-asyut', nameAr: 'أسيوط', countryAr: 'مصر', lat: 27.1783, lng: 31.1859, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-sohag', nameAr: 'سوهاج', countryAr: 'مصر', lat: 26.5591, lng: 31.6957, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-qena', nameAr: 'قنا', countryAr: 'مصر', lat: 26.1551, lng: 32.716, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-luxor', nameAr: 'الأقصر', countryAr: 'مصر', lat: 25.6872, lng: 32.6396, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-aswan', nameAr: 'أسوان', countryAr: 'مصر', lat: 24.0889, lng: 32.8998, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-red-sea', nameAr: 'البحر الأحمر (الغردقة)', countryAr: 'مصر', lat: 27.2579, lng: 33.8116, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },
  { id: 'eg-new-valley', nameAr: 'الوادي الجديد (الخارجة)', countryAr: 'مصر', lat: 25.439, lng: 30.5586, timeZone: 'Africa/Cairo', defaultMethod: 'Egypt' },

  // ======================== المملكة العربية السعودية ========================
  { id: 'makkah', nameAr: 'مكة المكرمة', countryAr: 'السعودية', lat: 21.4225, lng: 39.8262, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'madinah', nameAr: 'المدينة المنورة', countryAr: 'السعودية', lat: 24.4672, lng: 39.6112, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'riyadh', nameAr: 'الرياض', countryAr: 'السعودية', lat: 24.7136, lng: 46.6753, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-jeddah', nameAr: 'جدة', countryAr: 'السعودية', lat: 21.5433, lng: 39.1728, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-dammam', nameAr: 'الدمام (الشرقية)', countryAr: 'السعودية', lat: 26.4207, lng: 50.0888, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-khobar', nameAr: 'الخبر', countryAr: 'السعودية', lat: 26.2172, lng: 50.1971, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-taif', nameAr: 'الطائف', countryAr: 'السعودية', lat: 21.2854, lng: 40.4262, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-abha', nameAr: 'أبها (عسير)', countryAr: 'السعودية', lat: 18.2164, lng: 42.5053, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-tabuk', nameAr: 'تبوك', countryAr: 'السعودية', lat: 28.3838, lng: 36.555, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-qassim', nameAr: 'القصيم (بريدة)', countryAr: 'السعودية', lat: 26.326, lng: 43.975, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-hail', nameAr: 'حائل', countryAr: 'السعودية', lat: 27.5114, lng: 41.7208, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-jazan', nameAr: 'جازان', countryAr: 'السعودية', lat: 16.8894, lng: 42.5706, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-najran', nameAr: 'نجران', countryAr: 'السعودية', lat: 17.5656, lng: 44.2289, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-albahah', nameAr: 'الباحة', countryAr: 'السعودية', lat: 20.0129, lng: 41.4677, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-jouf', nameAr: 'الجوف (سكاكا)', countryAr: 'السعودية', lat: 29.9697, lng: 40.2064, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-arar', nameAr: 'الحدود الشمالية (عرعر)', countryAr: 'السعودية', lat: 30.9753, lng: 41.0381, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },
  { id: 'sa-yanbu', nameAr: 'ينبع', countryAr: 'السعودية', lat: 24.0232, lng: 38.19, timeZone: 'Asia/Riyadh', defaultMethod: 'UmmAlQura' },

  // ======================== الإمارات العربية المتحدة ========================
  { id: 'ae-abudhabi', nameAr: 'أبو ظبي', countryAr: 'الإمارات', lat: 24.4539, lng: 54.3773, timeZone: 'Asia/Dubai', defaultMethod: 'UmmAlQura' },
  { id: 'dubai', nameAr: 'دبي', countryAr: 'الإمارات', lat: 25.2048, lng: 55.2708, timeZone: 'Asia/Dubai', defaultMethod: 'UmmAlQura' },
  { id: 'ae-sharjah', nameAr: 'الشارقة', countryAr: 'الإمارات', lat: 25.3463, lng: 55.4209, timeZone: 'Asia/Dubai', defaultMethod: 'UmmAlQura' },
  { id: 'ae-alain', nameAr: 'العين', countryAr: 'الإمارات', lat: 24.1302, lng: 55.8023, timeZone: 'Asia/Dubai', defaultMethod: 'UmmAlQura' },
  { id: 'ae-ajman', nameAr: 'عجمان', countryAr: 'الإمارات', lat: 25.4052, lng: 55.5136, timeZone: 'Asia/Dubai', defaultMethod: 'UmmAlQura' },
  { id: 'ae-rak', nameAr: 'رأس الخيمة', countryAr: 'الإمارات', lat: 25.8007, lng: 55.9762, timeZone: 'Asia/Dubai', defaultMethod: 'UmmAlQura' },
  { id: 'ae-fujairah', nameAr: 'الفجيرة', countryAr: 'الإمارات', lat: 25.1288, lng: 56.3265, timeZone: 'Asia/Dubai', defaultMethod: 'UmmAlQura' },
  { id: 'ae-uaq', nameAr: 'أم القيوين', countryAr: 'الإمارات', lat: 25.5647, lng: 55.5552, timeZone: 'Asia/Dubai', defaultMethod: 'UmmAlQura' },

  // ======================== فلسطين ========================
  { id: 'jerusalem', nameAr: 'القدس الشريف', countryAr: 'فلسطين', lat: 31.7683, lng: 35.2137, timeZone: 'Asia/Jerusalem', defaultMethod: 'MWL' },
  { id: 'ps-gaza', nameAr: 'غزة', countryAr: 'فلسطين', lat: 31.5017, lng: 34.4668, timeZone: 'Asia/Gaza', defaultMethod: 'MWL' },
  { id: 'ps-hebron', nameAr: 'الخليل', countryAr: 'فلسطين', lat: 31.5326, lng: 35.0998, timeZone: 'Asia/Hebron', defaultMethod: 'MWL' },
  { id: 'ps-nablus', nameAr: 'نابلس', countryAr: 'فلسطين', lat: 32.2211, lng: 35.2544, timeZone: 'Asia/Hebron', defaultMethod: 'MWL' },
  { id: 'ps-ramallah', nameAr: 'رام الله', countryAr: 'فلسطين', lat: 31.9038, lng: 35.2034, timeZone: 'Asia/Hebron', defaultMethod: 'MWL' },

  // ======================== الأردن ========================
  { id: 'amman', nameAr: 'عمّان', countryAr: 'الأردن', lat: 31.9454, lng: 35.9284, timeZone: 'Asia/Amman', defaultMethod: 'MWL' },
  { id: 'jo-irbid', nameAr: 'إربد', countryAr: 'الأردن', lat: 32.5568, lng: 35.8469, timeZone: 'Asia/Amman', defaultMethod: 'MWL' },
  { id: 'jo-zarqa', nameAr: 'الزرقاء', countryAr: 'الأردن', lat: 32.0728, lng: 36.088, timeZone: 'Asia/Amman', defaultMethod: 'MWL' },
  { id: 'jo-aqaba', nameAr: 'العقبة', countryAr: 'الأردن', lat: 29.5321, lng: 35.0063, timeZone: 'Asia/Amman', defaultMethod: 'MWL' },

  // ======================== الكويت وقطر والبحرين وعمان واليمن ========================
  { id: 'kuwait', nameAr: 'مدينة الكويت', countryAr: 'الكويت', lat: 29.3759, lng: 47.9774, timeZone: 'Asia/Kuwait', defaultMethod: 'UmmAlQura' },
  { id: 'kw-ahmadi', nameAr: 'الأحمدي', countryAr: 'الكويت', lat: 29.0769, lng: 48.0839, timeZone: 'Asia/Kuwait', defaultMethod: 'UmmAlQura' },
  { id: 'kw-jahra', nameAr: 'الجهراء', countryAr: 'الكويت', lat: 29.3375, lng: 47.6581, timeZone: 'Asia/Kuwait', defaultMethod: 'UmmAlQura' },
  { id: 'doha', nameAr: 'الدوحة', countryAr: 'قطر', lat: 25.2854, lng: 51.531, timeZone: 'Asia/Qatar', defaultMethod: 'UmmAlQura' },
  { id: 'qa-wakrah', nameAr: 'الوكرة', countryAr: 'قطر', lat: 25.1715, lng: 51.6034, timeZone: 'Asia/Qatar', defaultMethod: 'UmmAlQura' },
  { id: 'bh-manama', nameAr: 'المنامة', countryAr: 'البحرين', lat: 26.2285, lng: 50.586, timeZone: 'Asia/Bahrain', defaultMethod: 'UmmAlQura' },
  { id: 'bh-muharraq', nameAr: 'المحرق', countryAr: 'البحرين', lat: 26.2572, lng: 50.6119, timeZone: 'Asia/Bahrain', defaultMethod: 'UmmAlQura' },
  { id: 'om-muscat', nameAr: 'مسقط', countryAr: 'سلطنة عُمان', lat: 23.588, lng: 58.3829, timeZone: 'Asia/Muscat', defaultMethod: 'UmmAlQura' },
  { id: 'om-salalah', nameAr: 'صلالة', countryAr: 'سلطنة عُمان', lat: 17.0151, lng: 54.0924, timeZone: 'Asia/Muscat', defaultMethod: 'UmmAlQura' },
  { id: 'om-sohar', nameAr: 'صحار', countryAr: 'سلطنة عُمان', lat: 24.3643, lng: 56.7468, timeZone: 'Asia/Muscat', defaultMethod: 'UmmAlQura' },
  { id: 'ye-sanaa', nameAr: 'صنعاء', countryAr: 'اليمن', lat: 15.3694, lng: 44.191, timeZone: 'Asia/Aden', defaultMethod: 'UmmAlQura' },
  { id: 'ye-aden', nameAr: 'عدن', countryAr: 'اليمن', lat: 12.7855, lng: 45.0187, timeZone: 'Asia/Aden', defaultMethod: 'UmmAlQura' },
  { id: 'ye-taiz', nameAr: 'تعز', countryAr: 'اليمن', lat: 13.5789, lng: 44.0219, timeZone: 'Asia/Aden', defaultMethod: 'UmmAlQura' },

  // ======================== العراق وسوريا ولبنان ========================
  { id: 'baghdad', nameAr: 'بغداد', countryAr: 'العراق', lat: 33.3152, lng: 44.3661, timeZone: 'Asia/Baghdad', defaultMethod: 'MWL' },
  { id: 'iq-basra', nameAr: 'البصرة', countryAr: 'العراق', lat: 30.5085, lng: 47.7804, timeZone: 'Asia/Baghdad', defaultMethod: 'MWL' },
  { id: 'iq-mosul', nameAr: 'الموصل (نينوى)', countryAr: 'العراق', lat: 36.335, lng: 43.1189, timeZone: 'Asia/Baghdad', defaultMethod: 'MWL' },
  { id: 'iq-erbil', nameAr: 'أربيل', countryAr: 'العراق', lat: 36.1911, lng: 44.0092, timeZone: 'Asia/Baghdad', defaultMethod: 'MWL' },
  { id: 'iq-najaf', nameAr: 'النجف', countryAr: 'العراق', lat: 32.0, lng: 44.33, timeZone: 'Asia/Baghdad', defaultMethod: 'MWL' },
  { id: 'damascus', nameAr: 'دمشق', countryAr: 'سوريا', lat: 33.5138, lng: 36.2765, timeZone: 'Asia/Damascus', defaultMethod: 'MWL' },
  { id: 'sy-aleppo', nameAr: 'حلب', countryAr: 'سوريا', lat: 36.2021, lng: 37.1343, timeZone: 'Asia/Damascus', defaultMethod: 'MWL' },
  { id: 'sy-homs', nameAr: 'حمص', countryAr: 'سوريا', lat: 34.7324, lng: 36.7137, timeZone: 'Asia/Damascus', defaultMethod: 'MWL' },
  { id: 'beirut', nameAr: 'بيروت', countryAr: 'لبنان', lat: 33.8938, lng: 35.5018, timeZone: 'Asia/Beirut', defaultMethod: 'MWL' },
  { id: 'lb-tripoli', nameAr: 'طرابلس', countryAr: 'لبنان', lat: 34.4367, lng: 35.8497, timeZone: 'Asia/Beirut', defaultMethod: 'MWL' },

  // ======================== السودان وليبيا وتونس والجزائر والمغرب وموريتانيا ========================
  { id: 'sd-khartoum', nameAr: 'الخرطوم', countryAr: 'السودان', lat: 15.5007, lng: 32.5599, timeZone: 'Africa/Khartoum', defaultMethod: 'Egypt' },
  { id: 'sd-omdurman', nameAr: 'أم درمان', countryAr: 'السودان', lat: 15.6445, lng: 32.4777, timeZone: 'Africa/Khartoum', defaultMethod: 'Egypt' },
  { id: 'sd-portsudan', nameAr: 'بورتسودان', countryAr: 'السودان', lat: 19.6158, lng: 37.2164, timeZone: 'Africa/Khartoum', defaultMethod: 'Egypt' },
  { id: 'ly-tripoli', nameAr: 'طرابلس', countryAr: 'ليبيا', lat: 32.8872, lng: 13.1913, timeZone: 'Africa/Tripoli', defaultMethod: 'Egypt' },
  { id: 'ly-benghazi', nameAr: 'بنغازي', countryAr: 'ليبيا', lat: 32.1194, lng: 20.0868, timeZone: 'Africa/Tripoli', defaultMethod: 'Egypt' },
  { id: 'tunis', nameAr: 'تونس العاصمة', countryAr: 'تونس', lat: 36.8065, lng: 10.1815, timeZone: 'Africa/Tunis', defaultMethod: 'MWL' },
  { id: 'tn-sfax', nameAr: 'صفاقس', countryAr: 'تونس', lat: 34.7406, lng: 10.7603, timeZone: 'Africa/Tunis', defaultMethod: 'MWL' },
  { id: 'tn-sousse', nameAr: 'سوسة', countryAr: 'تونس', lat: 35.8256, lng: 10.6411, timeZone: 'Africa/Tunis', defaultMethod: 'MWL' },
  { id: 'algiers', nameAr: 'الجزائر العاصمة', countryAr: 'الجزائر', lat: 36.7538, lng: 3.0588, timeZone: 'Africa/Algiers', defaultMethod: 'MWL' },
  { id: 'dz-oran', nameAr: 'وهران', countryAr: 'الجزائر', lat: 35.6969, lng: -0.6331, timeZone: 'Africa/Algiers', defaultMethod: 'MWL' },
  { id: 'dz-constantine', nameAr: 'قسنطينة', countryAr: 'الجزائر', lat: 36.365, lng: 6.6147, timeZone: 'Africa/Algiers', defaultMethod: 'MWL' },
  { id: 'rabat', nameAr: 'الرباط', countryAr: 'المغرب', lat: 34.0209, lng: -6.8416, timeZone: 'Africa/Casablanca', defaultMethod: 'MWL' },
  { id: 'ma-casablanca', nameAr: 'الدار البيضاء', countryAr: 'المغرب', lat: 33.5731, lng: -7.5898, timeZone: 'Africa/Casablanca', defaultMethod: 'MWL' },
  { id: 'ma-marrakesh', nameAr: 'مراكش', countryAr: 'المغرب', lat: 31.6295, lng: -7.9811, timeZone: 'Africa/Casablanca', defaultMethod: 'MWL' },
  { id: 'ma-fes', nameAr: 'فاس', countryAr: 'المغرب', lat: 34.0181, lng: -5.0078, timeZone: 'Africa/Casablanca', defaultMethod: 'MWL' },
  { id: 'ma-tangier', nameAr: 'طنجة', countryAr: 'المغرب', lat: 35.7595, lng: -5.834, timeZone: 'Africa/Casablanca', defaultMethod: 'MWL' },
  { id: 'mr-nouakchott', nameAr: 'نواكشوط', countryAr: 'موريتانيا', lat: 18.0735, lng: -15.9582, timeZone: 'Africa/Nouakchott', defaultMethod: 'MWL' },
  { id: 'so-mogadishu', nameAr: 'مقديشو', countryAr: 'الصومال', lat: 2.0469, lng: 45.3182, timeZone: 'Africa/Mogadishu', defaultMethod: 'MWL' },

  // ======================== تركيا وآسيا وإفريقيا ========================
  { id: 'istanbul', nameAr: 'إسطنبول', countryAr: 'تركيا', lat: 41.0082, lng: 28.9784, timeZone: 'Europe/Istanbul', defaultMethod: 'MWL' },
  { id: 'tr-ankara', nameAr: 'أنقرة', countryAr: 'تركيا', lat: 39.9334, lng: 32.8597, timeZone: 'Europe/Istanbul', defaultMethod: 'MWL' },
  { id: 'tr-izmir', nameAr: 'إزمير', countryAr: 'تركيا', lat: 38.4237, lng: 27.1428, timeZone: 'Europe/Istanbul', defaultMethod: 'MWL' },
  { id: 'tr-konya', nameAr: 'قونية', countryAr: 'تركيا', lat: 37.8746, lng: 32.4932, timeZone: 'Europe/Istanbul', defaultMethod: 'MWL' },
  { id: 'id-jakarta', nameAr: 'جاكرتا', countryAr: 'إندونيسيا', lat: -6.2088, lng: 106.8456, timeZone: 'Asia/Jakarta', defaultMethod: 'MWL' },
  { id: 'my-kualalumpur', nameAr: 'كوالالمبور', countryAr: 'ماليزيا', lat: 3.139, lng: 101.6869, timeZone: 'Asia/Kuala_Lumpur', defaultMethod: 'MWL' },
  { id: 'pk-islamabad', nameAr: 'إسلام آباد', countryAr: 'باكستان', lat: 33.6844, lng: 73.0479, timeZone: 'Asia/Karachi', defaultMethod: 'Karachi' },
  { id: 'pk-karachi', nameAr: 'كراتشي', countryAr: 'باكستان', lat: 24.8607, lng: 67.0011, timeZone: 'Asia/Karachi', defaultMethod: 'Karachi' },
  { id: 'pk-lahore', nameAr: 'لاهور', countryAr: 'باكستان', lat: 31.5204, lng: 74.3587, timeZone: 'Asia/Karachi', defaultMethod: 'Karachi' },
  { id: 'bd-dhaka', nameAr: 'دكا', countryAr: 'بنغلاديش', lat: 23.8103, lng: 90.4125, timeZone: 'Asia/Dhaka', defaultMethod: 'Karachi' },
  { id: 'in-delhi', nameAr: 'نيودلهي', countryAr: 'الهند', lat: 28.6139, lng: 77.209, timeZone: 'Asia/Kolkata', defaultMethod: 'Karachi' },
  { id: 'in-hyderabad', nameAr: 'حيدر آباد', countryAr: 'الهند', lat: 17.385, lng: 78.4867, timeZone: 'Asia/Kolkata', defaultMethod: 'Karachi' },

  // ======================== أوروبا وأمريكا وأستراليا ========================
  { id: 'london', nameAr: 'لندن', countryAr: 'المملكة المتحدة', lat: 51.5072, lng: -0.1276, timeZone: 'Europe/London', defaultMethod: 'MWL' },
  { id: 'uk-birmingham', nameAr: 'برمنغهام', countryAr: 'المملكة المتحدة', lat: 52.4862, lng: -1.8904, timeZone: 'Europe/London', defaultMethod: 'MWL' },
  { id: 'uk-manchester', nameAr: 'مانشستر', countryAr: 'المملكة المتحدة', lat: 53.4808, lng: -2.2426, timeZone: 'Europe/London', defaultMethod: 'MWL' },
  { id: 'fr-paris', nameAr: 'باريس', countryAr: 'فرنسا', lat: 48.8566, lng: 2.3522, timeZone: 'Europe/Paris', defaultMethod: 'MWL' },
  { id: 'fr-lyon', nameAr: 'ليون', countryAr: 'فرنسا', lat: 45.764, lng: 4.8357, timeZone: 'Europe/Paris', defaultMethod: 'MWL' },
  { id: 'de-berlin', nameAr: 'برلين', countryAr: 'ألمانيا', lat: 52.52, lng: 13.405, timeZone: 'Europe/Berlin', defaultMethod: 'MWL' },
  { id: 'de-munich', nameAr: 'ميونخ', countryAr: 'ألمانيا', lat: 48.1351, lng: 11.582, timeZone: 'Europe/Berlin', defaultMethod: 'MWL' },
  { id: 'de-frankfurt', nameAr: 'فرانكفورت', countryAr: 'ألمانيا', lat: 50.1109, lng: 8.6821, timeZone: 'Europe/Berlin', defaultMethod: 'MWL' },
  { id: 'nl-amsterdam', nameAr: 'أمستردام', countryAr: 'هولندا', lat: 52.3676, lng: 4.9041, timeZone: 'Europe/Amsterdam', defaultMethod: 'MWL' },
  { id: 'be-brussels', nameAr: 'بروكسل', countryAr: 'بلجيكا', lat: 50.8503, lng: 4.3517, timeZone: 'Europe/Brussels', defaultMethod: 'MWL' },
  { id: 'es-madrid', nameAr: 'مدريد', countryAr: 'إسبانيا', lat: 40.4168, lng: -3.7038, timeZone: 'Europe/Madrid', defaultMethod: 'MWL' },
  { id: 'it-rome', nameAr: 'روما', countryAr: 'إيطاليا', lat: 41.9028, lng: 12.4964, timeZone: 'Europe/Rome', defaultMethod: 'MWL' },
  { id: 'at-vienna', nameAr: 'فيينا', countryAr: 'النمسا', lat: 48.2082, lng: 16.3738, timeZone: 'Europe/Vienna', defaultMethod: 'MWL' },
  { id: 'ch-zurich', nameAr: 'زيورخ', countryAr: 'سويسرا', lat: 47.3769, lng: 8.5417, timeZone: 'Europe/Zurich', defaultMethod: 'MWL' },
  { id: 'se-stockholm', nameAr: 'ستوكهولم', countryAr: 'السويد', lat: 59.3293, lng: 18.0686, timeZone: 'Europe/Stockholm', defaultMethod: 'MWL' },
  { id: 'us-newyork', nameAr: 'نيويورك', countryAr: 'الولايات المتحدة', lat: 40.7128, lng: -74.006, timeZone: 'America/New_York', defaultMethod: 'ISNA' },
  { id: 'us-chicago', nameAr: 'شيكاغو', countryAr: 'الولايات المتحدة', lat: 41.8781, lng: -87.6298, timeZone: 'America/Chicago', defaultMethod: 'ISNA' },
  { id: 'us-detroit', nameAr: 'ديربورن / ديترويت', countryAr: 'الولايات المتحدة', lat: 42.3314, lng: -83.0458, timeZone: 'America/Detroit', defaultMethod: 'ISNA' },
  { id: 'us-losangeles', nameAr: 'لوس أنجلوس', countryAr: 'الولايات المتحدة', lat: 34.0522, lng: -118.2437, timeZone: 'America/Los_Angeles', defaultMethod: 'ISNA' },
  { id: 'us-houston', nameAr: 'هيوستن', countryAr: 'الولايات المتحدة', lat: 29.7604, lng: -95.3698, timeZone: 'America/Chicago', defaultMethod: 'ISNA' },
  { id: 'ca-toronto', nameAr: 'تورنتو', countryAr: 'كندا', lat: 43.6532, lng: -79.3832, timeZone: 'America/Toronto', defaultMethod: 'ISNA' },
  { id: 'ca-montreal', nameAr: 'مونتريال', countryAr: 'كندا', lat: 45.5017, lng: -73.5673, timeZone: 'America/Toronto', defaultMethod: 'ISNA' },
  { id: 'au-sydney', nameAr: 'سيدني', countryAr: 'أستراليا', lat: -33.8688, lng: 151.2093, timeZone: 'Australia/Sydney', defaultMethod: 'MWL' },
  { id: 'au-melbourne', nameAr: 'ملبورن', countryAr: 'أستراليا', lat: -37.8136, lng: 144.9631, timeZone: 'Australia/Melbourne', defaultMethod: 'MWL' },
];

export function normalizeArabicSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getCountryNames(): string[] {
  const seen = new Set<string>();
  const countries: string[] = [];
  for (const city of WORLD_CITIES) {
    if (!seen.has(city.countryAr)) {
      seen.add(city.countryAr);
      countries.push(city.countryAr);
    }
  }
  return countries;
}

export function filterOfflineLocations(
  query: string,
  countryFilter: string
): CityLocation[] {
  const normQ = normalizeArabicSearch(query);
  return WORLD_CITIES.filter((c) => {
    if (countryFilter && countryFilter !== 'ALL' && c.countryAr !== countryFilter) {
      return false;
    }
    if (!normQ) return true;
    const hay = normalizeArabicSearch(`${c.nameAr} ${c.countryAr}`);
    return hay.includes(normQ);
  });
}

interface OpenMeteoGeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  country_code?: string;
  admin1?: string;
  timezone?: string;
}

export async function searchGlobalLocationsOnline(query: string): Promise<CityLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  if (typeof navigator !== 'undefined' && !navigator.onLine) return [];

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      trimmed
    )}&count=12&language=ar&format=json`;
    const signal =
      typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
        ? AbortSignal.timeout(5000)
        : undefined;
    const res = await fetch(url, { signal });
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: OpenMeteoGeocodingResult[] };
    const results = data.results ?? [];

    return results
      .filter((r) => typeof r.latitude === 'number' && typeof r.longitude === 'number')
      .map((r) => {
        const defaultMethod: CalculationMethodId = inferMethodHelper(
          r.country_code,
          r.latitude,
          r.longitude
        );
        const namePart =
          r.admin1 && r.admin1 !== r.name ? `${r.name} (${r.admin1})` : r.name;
        return {
          id: `geo-${r.id}`,
          nameAr: namePart,
          countryAr: r.country || r.country_code || 'العالم',
          lat: r.latitude,
          lng: r.longitude,
          timeZone: r.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          defaultMethod,
        };
      });
  } catch {
    return [];
  }
}
