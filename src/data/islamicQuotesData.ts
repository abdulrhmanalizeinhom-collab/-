export type QuoteTopicId =
  | 'serenity'
  | 'patience'
  | 'tawakkul'
  | 'gratitude'
  | 'character';

export interface IslamicQuoteItem {
  id: string;
  topic: QuoteTopicId;
  text: string;
  author: string;
  sourceHint: string;
}

export const QUOTE_TOPICS: { id: QuoteTopicId; label: string }[] = [
  { id: 'serenity', label: 'السكينة والطمأنينة' },
  { id: 'patience', label: 'الصبر والرضا' },
  { id: 'tawakkul', label: 'التوكل والدعاء' },
  { id: 'gratitude', label: 'الحمد والشكر' },
  { id: 'character', label: 'تزكية النفس' },
];

export const ISLAMIC_QUOTES: IslamicQuoteItem[] = [
  {
    id: 'q1',
    topic: 'serenity',
    text: 'في القلب شعث لا يلمه إلا الإقبال على الله، وفيه وحشة لا يزيلها إلا الأنس به في خلوته.',
    author: 'ابن القيم رحمه الله',
    sourceHint: 'مدارج السالكين',
  },
  {
    id: 'q2',
    topic: 'tawakkul',
    text: 'لو توكلتم على الله حق توكله لرضيتم بما قسم لكم، ولوجدتم برد اليقين في أشد الأزمات.',
    author: 'الحسن البصري رحمه الله',
    sourceHint: 'حكم ومواعظ',
  },
  {
    id: 'q3',
    topic: 'patience',
    text: 'إن مع العسر يسراً؛ فلا تضق ذرعاً بضيقٍ يعقبه فرج الله الواسع، فما سُدّ بابٌ إلا فُتح خيرٌ منه.',
    author: 'عمر بن الخطاب رضي الله عنه',
    sourceHint: 'مأثور الصحابة',
  },
  {
    id: 'q4',
    topic: 'gratitude',
    text: 'تذكر أن كل نفسٍ تتنفسه نعمة، وكل عافيةٍ تستقر في بدنك فضل، فابدأ يومك بقولك: الحمدلله.',
    author: 'حكمة إسلامية',
    sourceHint: 'آداب الذكر اليومي',
  },
  {
    id: 'q5',
    topic: 'serenity',
    text: 'من أدام الحمد تتابعت عليه الخيرات، ومن أدام الاستغفار فُتحت له المغاليق، ومن أدام الصلاة على النبي ﷺ كُفي همّه.',
    author: 'تأملات إيمانية',
    sourceHint: 'فضائل الأذكار',
  },
  {
    id: 'q6',
    topic: 'tawakkul',
    text: 'اطلب قلبك في ثلاثة مواطن: عند سماع القرآن، وفي مجالس الذكر، وفي أوقات الخلوة؛ فإن لم تجده فسل الله أن يمنّ عليك بقلب.',
    author: 'ابن القيم رحمه الله',
    sourceHint: 'الفوائد',
  },
  {
    id: 'q7',
    topic: 'patience',
    text: 'الصبر ليس عجزاً بل ثبات قلبٍ يوقن أن تدبير الله ألطف من أمانيه، وأن اختيار الله أرحم من ظنونه.',
    author: 'الشافعي رحمه الله',
    sourceHint: 'الآداب والرقائق',
  },
  {
    id: 'q8',
    topic: 'character',
    text: 'أفضل القلوب قلبٌ نقيّ لا يحمل غلاً لأحد، وأجمل الألسنة لسانٌ رطبٌ بذكر الله وكلمةٍ طيبة.',
    author: 'ابن عباس رضي الله عنهما',
    sourceHint: 'مأثورات السلف',
  },
  {
    id: 'q9',
    topic: 'gratitude',
    text: 'ما أنعم الله على عبدٍ نعمةً فعلم أنها من الله وحده إلا كتب الله له شكرها قبل أن يحمده عليها.',
    author: 'عمر بن عبد العزيز رحمه الله',
    sourceHint: 'حلية الأولياء',
  },
  {
    id: 'q10',
    topic: 'serenity',
    text: 'ما غُلق بابٌ بين العبد وربه إلا فتحته ركعةٌ في جوف الليل أو دعوةٌ صادقة في السجود.',
    author: 'الفضيل بن عياض رحمه الله',
    sourceHint: 'الرقائق والخشوع',
  },
  {
    id: 'q11',
    topic: 'tawakkul',
    text: 'من رضي بالله وكيلاً كفاه، ومن استعان بالله أعانه، ومن سار إلى الله وصل ولو كان بطيء الخطى.',
    author: 'ابن تيمية رحمه الله',
    sourceHint: 'مجموع الفتاوى',
  },
  {
    id: 'q12',
    topic: 'character',
    text: 'ليكن حظ المؤمن منك ثلاثاً: إن لم تنفعه فلا تضره، وإن لم تفرحه فلا تغمه، وإن لم تمدحه فلا تذمه.',
    author: 'يحيى بن معاذ رحمه الله',
    sourceHint: 'صفة الصفوة',
  },
  {
    id: 'q13',
    topic: 'patience',
    text: 'لا تكرهوا الملمات التي تصيبكم، فلرب أمرٍ تكرهه في ظاهره يكون فيه نجاتك ورفعتك عند الله.',
    author: 'الحسن البصري رحمه الله',
    sourceHint: 'الزهد والرقائق',
  },
  {
    id: 'q14',
    topic: 'gratitude',
    text: 'النعمة إذا شُكرت قَرّت وبارك الله فيها، وإذا نُسيت فَرّت؛ فقيدوا نعم الله بالشكر والعمل الصالح.',
    author: 'علي بن أبي طالب رضي الله عنه',
    sourceHint: 'مأثور الصحابة',
  },
  {
    id: 'q15',
    topic: 'serenity',
    text: 'إذا أردت أن تعلم منزلتك عند الله فانظر فيما أقامك فيه: فإن شغلك بطاعته وذكره فابشر بالخير.',
    author: 'ابن عطاء الله رحمه الله',
    sourceHint: 'الحكم والرقائق',
  },
  {
    id: 'q16',
    topic: 'tawakkul',
    text: 'الدعاء سلاح المؤمن؛ لا تستعظم حاجتك فخزائن الله ملأى، ولا تستقل ذكرك فالله شكورٌ عليم.',
    author: 'سفيان الثوري رحمه الله',
    sourceHint: 'كتاب الدعاء',
  },
  {
    id: 'q17',
    topic: 'character',
    text: 'الكلمة الطيبة صدقةٌ لا تُنقص مالك بل تزيد قدرك وتُصلح ذات البين وتُدخل السرور على قلب مسلم.',
    author: 'تأملات في السنة',
    sourceHint: 'أدب المسلم',
  },
  {
    id: 'q18',
    topic: 'patience',
    text: 'ما دام القلب معلقاً بالله فلا خوف من تقلب الدنيا، فكل ما أصابك بقدر الله ورحمته بك.',
    author: 'ابن القيم رحمه الله',
    sourceHint: 'زاد المعاد',
  },
  {
    id: 'q19',
    topic: 'gratitude',
    text: 'الحمدلله في السراء والضراء، الحمدلله على ما علمنا من لطفه وعلى ما ستره عنا من فضله.',
    author: 'تأملات إيمانية',
    sourceHint: 'أذكار الحمد',
  },
  {
    id: 'q20',
    topic: 'serenity',
    text: 'القرب من القرآن يزيل صدأ القلوب، ويملأ اليوم بركةً واتساعاً في الوقت وصفاءً في الذهن.',
    author: 'عثمان بن عفان رضي الله عنه',
    sourceHint: 'فضائل القرآن',
  },
];

const FAV_QUOTES_KEY = 'alhamdulillah_fav_quotes_v1';

export function loadFavoriteQuoteIds(): string[] {
  try {
    const raw = localStorage.getItem(FAV_QUOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavoriteQuoteIds(ids: string[]): void {
  try {
    localStorage.setItem(FAV_QUOTES_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}
