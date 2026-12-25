export type QuizCategory = 'quran' | 'hadith' | 'seerah';
export type QuizCategoryFilter = 'all' | QuizCategory;
export type QuizDifficulty = 'easy' | 'medium' | 'hard';

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  difficulty: QuizDifficulty;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  source: string;
}

export const QUIZ_CATEGORY_LABELS: Record<QuizCategoryFilter, string> = {
  all: 'شاملة (قرآن + حديث + سيرة)',
  quran: 'القرآن الكريم',
  hadith: 'الحديث الشريف',
  seerah: 'السيرة النبوية',
};

export const QUIZ_DIFFICULTY_META: Record<
  QuizDifficulty,
  { label: string; subtitle: string; pointsPerQuestion: number }
> = {
  easy: {
    label: 'سهل',
    subtitle: 'معلومات أساسية مناسبة للجميع والأطفال',
    pointsPerQuestion: 10,
  },
  medium: {
    label: 'متوسط',
    subtitle: 'أسئلة ثقافية ومتنوعة لاختبار المعرفة',
    pointsPerQuestion: 15,
  },
  hard: {
    label: 'صعب',
    subtitle: 'تحدٍّ عميق في السور والأسانيد وأحداث السيرة',
    pointsPerQuestion: 20,
  },
};

export const ISLAMIC_QUIZ_QUESTIONS: QuizQuestion[] = [
  // ================= EASY: QURAN (5) =================
  {
    id: 'q-e-1',
    category: 'quran',
    difficulty: 'easy',
    question: 'ما هي أول سورة في ترتيب المصحف الشريف؟',
    options: ['سورة البقرة', 'سورة الفاتحة', 'سورة العلق', 'سورة الإخلاص'],
    correctIndex: 1,
    explanation: 'سورة الفاتحة هي أول سورة في المصحف الشريف وتُسمى أم الكتاب والسبع المثاني.',
    source: 'القرآن الكريم',
  },
  {
    id: 'q-e-2',
    category: 'quran',
    difficulty: 'easy',
    question: 'ما هي أطول سورة في القرآن الكريم؟',
    options: ['سورة آل عمران', 'سورة النساء', 'سورة البقرة', 'سورة الأعراف'],
    correctIndex: 2,
    explanation: 'سورة البقرة هي أطول سورة في القرآن الكريم وعدد آياتها ٢٨٦ آية.',
    source: 'القرآن الكريم',
  },
  {
    id: 'q-e-3',
    category: 'quran',
    difficulty: 'easy',
    question: 'كم عدد سور القرآن الكريم كاملة؟',
    options: ['١١٠ سور', '١١٤ سورة', '١٢٠ سورة', '١٠٠ سورة'],
    correctIndex: 1,
    explanation: 'يتكون المصحف الشريف من ١١٤ سورة تبدأ بالفاتحة وتنتهي بالناس.',
    source: 'علوم القرآن',
  },
  {
    id: 'q-e-4',
    category: 'quran',
    difficulty: 'easy',
    question: 'ما السورة التي تُعادل قراءتها ثلث القرآن الكريم؟',
    options: ['سورة الكوثر', 'سورة الفلق', 'سورة الإخلاص', 'سورة العصر'],
    correctIndex: 2,
    explanation: 'قال النبي ﷺ عن سورة الإخلاص: «والذي نفسي بيده إنها لتعدل ثلث القرآن».',
    source: 'صحيح البخاري',
  },
  {
    id: 'q-e-5',
    category: 'quran',
    difficulty: 'easy',
    question: 'في أي شهر أنزل الله القرآن الكريم؟',
    options: ['شهر شعبان', 'شهر رجب', 'شهر رمضان', 'شهر ذي الحجة'],
    correctIndex: 2,
    explanation: 'قال الله تعالى: ﴿شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ﴾.',
    source: 'سورة البقرة · آية ١٨٥',
  },

  // ================= EASY: HADITH (5) =================
  {
    id: 'h-e-1',
    category: 'hadith',
    difficulty: 'easy',
    question: 'كم عدد أركان الإسلام كما ورد في حديث «بُني الإسلام على خمس»؟',
    options: ['ثلاثة أركان', 'أربعة أركان', 'خمسة أركان', 'ستة أركان'],
    correctIndex: 2,
    explanation: 'أركان الإسلام خمسة: الشهادتان، وإقام الصلاة، وإيتاء الزكاة، وصوم رمضان، وحج البيت.',
    source: 'متفق عليه',
  },
  {
    id: 'h-e-2',
    category: 'hadith',
    difficulty: 'easy',
    question: 'قال النبي ﷺ: «تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ ...»؟',
    options: ['هدية', 'صدقة', 'كرامة', 'فرحة'],
    correctIndex: 1,
    explanation: 'البشاشة وطلاقة الوجه وإدخال السرور على الناس يُكتب للمسلم صدقة.',
    source: 'رواه الترمذي',
  },
  {
    id: 'h-e-3',
    category: 'hadith',
    difficulty: 'easy',
    question: 'ماذا قال النبي ﷺ عن المسلم الحق في حديث «المسلم من سلم المسلمون من...»؟',
    options: ['ماله وبيته', 'لسانه ويده', 'غضبه وعتابه', 'سفره وعمله'],
    correctIndex: 1,
    explanation: 'المسلم الحقيقي يكف أذى القول بلسانه وأذى الفعل بيده عن جميع الناس.',
    source: 'متفق عليه',
  },
  {
    id: 'h-e-4',
    category: 'hadith',
    difficulty: 'easy',
    question: 'ما الكلمة التي أخبر النبي ﷺ أنها «تملأ الميزان»؟',
    options: ['الحمد لله', 'ما شاء الله', 'تبارك الله', 'يا رحيم'],
    correctIndex: 0,
    explanation: 'قال النبي ﷺ: «الطهور شطر الإيمان، والحمد لله تملأ الميزان».',
    source: 'رواه مسلم',
  },
  {
    id: 'h-e-5',
    category: 'hadith',
    difficulty: 'easy',
    question: 'من أحق الناس بحسن صحابتك كما أوصى النبي ﷺ ثلاث مرات قبل الأب؟',
    options: ['العم', 'الجار', 'الأم', 'الصديق'],
    correctIndex: 2,
    explanation: 'أوصى النبي ﷺ بالأم ثلاث مرات ثم بالأب في الحديث المشهور لعظم فضلها.',
    source: 'متفق عليه',
  },

  // ================= EASY: SEERAH (5) =================
  {
    id: 's-e-1',
    category: 'seerah',
    difficulty: 'easy',
    question: 'في أي مدينة وُلد النبي محمد ﷺ؟',
    options: ['المدينة المنورة', 'مكة المكرمة', 'الطائف', 'القدس'],
    correctIndex: 1,
    explanation: 'وُلد النبي محمد ﷺ في مكة المكرمة في شهر ربيع الأول عام الفيل.',
    source: 'السيرة النبوية',
  },
  {
    id: 's-e-2',
    category: 'seerah',
    difficulty: 'easy',
    question: 'بماذا كان يُلقب النبي ﷺ قبل البعثة لصدقه وأمانته؟',
    options: ['الفاروق', 'سيف الله', 'الصادق الأمين', 'ذي النورين'],
    correctIndex: 2,
    explanation: 'اشتهر النبي ﷺ بين قريش قبل النبوة بلقب «الصادق الأمين».',
    source: 'السيرة النبوية',
  },
  {
    id: 's-e-3',
    category: 'seerah',
    difficulty: 'easy',
    question: 'ما اسم الغار الذي كان يتعبد فيه النبي ﷺ قبل نزول الوحي؟',
    options: ['غار ثور', 'غار حراء', 'غار أحد', 'غار بدر'],
    correctIndex: 1,
    explanation: 'نزل جبريل عليه السلام بالوحي أول مرة على النبي ﷺ في غار حراء بجبل النور.',
    source: 'صحيح البخاري',
  },
  {
    id: 's-e-4',
    category: 'seerah',
    difficulty: 'easy',
    question: 'ما اسم أولى زوجات النبي ﷺ وأول من آمن به من النساء؟',
    options: ['عائشة بنت أبي بكر', 'حفصة بنت عمر', 'خديجة بنت خويلد', 'أم سلمة'],
    correctIndex: 2,
    explanation: 'السيدة خديجة بنت خويلد رضي الله عنها كانت أول من آمن بالنبي ﷺ وآزرته بمالها ونفسها.',
    source: 'السيرة النبوية',
  },
  {
    id: 's-e-5',
    category: 'seerah',
    difficulty: 'easy',
    question: 'من هو الصحابي الذي رافق النبي ﷺ في الهجرة من مكة إلى المدينة؟',
    options: ['عمر بن الخطاب', 'أبو بكر الصديق', 'عثمان بن عفان', 'علي بن أبي طالب'],
    correctIndex: 1,
    explanation: 'أبو بكر الصديق رضي الله عنه كان رفيق النبي ﷺ في غار ثور وفي رحلة الهجرة.',
    source: 'صحيح البخاري',
  },

  // ================= MEDIUM: QURAN (5) =================
  {
    id: 'q-m-1',
    category: 'quran',
    difficulty: 'medium',
    question: 'ما السورة الوحيدة في القرآن الكريم التي لا تبدأ بالبسملة؟',
    options: ['سورة الأنفال', 'سورة التوبة', 'سورة النمل', 'سورة الرعد'],
    correctIndex: 1,
    explanation: 'سورة التوبة (براءة) لا تبدأ بـ«بسم الله الرحمن الرحيم»، بينما ذُكرت البسملة مرتين في سورة النمل.',
    source: 'علوم القرآن',
  },
  {
    id: 'q-m-2',
    category: 'quran',
    difficulty: 'medium',
    question: 'ما السورة التي ذُكرت فيها «بسم الله الرحمن الرحيم» مرتين؟',
    options: ['سورة النحل', 'سورة القصص', 'سورة النمل', 'سورة يوسف'],
    correctIndex: 2,
    explanation: 'وردت البسملة في بداية سورة النمل، ثم في رسالة نبي الله سليمان عليه السلام في الآية ٣٠.',
    source: 'سورة النمل · آية ٣٠',
  },
  {
    id: 'q-m-3',
    category: 'quran',
    difficulty: 'medium',
    question: 'ما أعظم آية في كتاب الله كما سأل النبي ﷺ أُبي بن كعب رضي الله عنه؟',
    options: ['آية الدَّين', 'آية الكرسي', 'خواتيم سورة البقرة', 'آية النور'],
    correctIndex: 1,
    explanation: 'آية الكرسي (البقرة: ٢٥٥) هي أعظم آية في القرآن لأنها تشتمل على توحيد الله وصفاته العظمى.',
    source: 'صحيح مسلم',
  },
  {
    id: 'q-m-4',
    category: 'quran',
    difficulty: 'medium',
    question: 'كم عدد أجزاء القرآن الكريم؟',
    options: ['٢٠ جزءاً', '٢٨ جزءاً', '٣٠ جزءاً', '٦٠ جزءاً'],
    correctIndex: 2,
    explanation: 'ينقسم القرآن الكريم إلى ٣٠ جزءاً و٦٠ حزباً لتسهيل الورد والختمة الشهرية.',
    source: 'علوم القرآن',
  },
  {
    id: 'q-m-5',
    category: 'quran',
    difficulty: 'medium',
    question: 'ما السورة التي نُصح بقراءتها كل يوم جمعة لتنير ما بين الجمعتين؟',
    options: ['سورة الملك', 'سورة يس', 'سورة الكهف', 'سورة الدخان'],
    correctIndex: 2,
    explanation: 'عن أبي سعيد الخدري رضي الله عنه: «من قرأ سورة الكهف يوم الجمعة أضاء له من النور ما بين الجمعتين».',
    source: 'رواه الحاكم والبيهقي وصححه الألباني',
  },

  // ================= MEDIUM: HADITH (5) =================
  {
    id: 'h-m-1',
    category: 'hadith',
    difficulty: 'medium',
    question: 'في حديث: «إنما الأعمال بالنيات»، من هو الصحابي راوي هذا الحديث العظيم؟',
    options: ['أبو هريرة', 'عمر بن الخطاب', 'أنس بن مالك', 'عبد الله بن عباس'],
    correctIndex: 1,
    explanation: 'روى أمير المؤمنين عمر بن الخطاب رضي الله عنه حديث «إنما الأعمال بالنيات» على منبر النبي ﷺ.',
    source: 'متفق عليه',
  },
  {
    id: 'h-m-2',
    category: 'hadith',
    difficulty: 'medium',
    question: 'ما هي الصلوات التي تُبنى بها «بيت في الجنة» لمن حافظ على ١٢ ركعة تطوعاً كل يوم؟',
    options: ['صلاة الضحى', 'السنن الرواتب', 'صلاة الاستسقاء', 'تحية المسجد'],
    correctIndex: 1,
    explanation: 'السنن الرواتب ١٢ ركعة: ٢ قبل الفجر، ٤ قبل الظهر و٢ بعده، ٢ بعد المغرب، ٢ بعد العشاء.',
    source: 'صحيح مسلم',
  },
  {
    id: 'h-m-3',
    category: 'hadith',
    difficulty: 'medium',
    question: 'ما هي الثلاث التي لا ينقطع أجرها عن الإنسان بعد موته؟',
    options: [
      'المال والمنصب والشهرة',
      'صدقة جارية وعلم يُنتفع به وولد صالح يدعو له',
      'الحج والعمرة والصيام',
      'الأرض والبيت والتجارة',
    ],
    correctIndex: 1,
    explanation: 'هذه الثلاث تبقى في ميزان الإنسان وتدر عليه الحسنات بعد رحيله عن الدنيا.',
    source: 'صحيح مسلم',
  },
  {
    id: 'h-m-4',
    category: 'hadith',
    difficulty: 'medium',
    question: 'ما هي الأذكار التي أخبر النبي ﷺ أنها «أحب الكلام إلى الله»؟',
    options: [
      'سبحان الله والحمد لله ولا إله إلا الله والله أكبر',
      'لاحول ولا قوة إلا بالله فقط',
      'أستغفر الله وأتوب إليه',
      'حسبي الله ونعم الوكيل',
    ],
    correctIndex: 0,
    explanation: 'الباقيات الصالحات الأربع هن أحب الكلام إلى الله ولا يضرّك بأيهن بدأت.',
    source: 'صحيح مسلم',
  },
  {
    id: 'h-m-5',
    category: 'hadith',
    difficulty: 'medium',
    question: 'متى يكون العبد «أقرب ما يكون من ربه» كما أخبر النبي ﷺ؟',
    options: ['عند السفر', 'وهو ساجد', 'عند الأكل', 'بعد الفجر'],
    correctIndex: 1,
    explanation: 'قال ﷺ: «أقرب ما يكون العبد من ربه وهو ساجد، فأكثروا الدعاء».',
    source: 'صحيح مسلم',
  },

  // ================= MEDIUM: SEERAH (5) =================
  {
    id: 's-m-1',
    category: 'seerah',
    difficulty: 'medium',
    question: 'ما اسم أول مسجد بُني في الإسلام عند وصول النبي ﷺ إلى المدينة؟',
    options: ['المسجد النبوي', 'مسجد قباء', 'مسجد القبلتين', 'مسجد الغمامة'],
    correctIndex: 1,
    explanation: 'أسّس النبي ﷺ مسجد قباء أولاً عند وصوله إلى قباء في طريقه إلى المدينة المنورة.',
    source: 'السيرة النبوية',
  },
  {
    id: 's-m-2',
    category: 'seerah',
    difficulty: 'medium',
    question: 'في أي سنة هجرية وقعت غزوة بدر الكبرى؟',
    options: ['السنة الأولى للهجرة', 'السنة الثانية للهجرة', 'السنة الخامسة للهجرة', 'السنة الثامنة للهجرة'],
    correctIndex: 1,
    explanation: 'وقعت غزوة بدر الكبرى في السابع عشر من رمضان في السنة الثانية للهجرة.',
    source: 'السيرة النبوية',
  },
  {
    id: 's-m-3',
    category: 'seerah',
    difficulty: 'medium',
    question: 'من هو الصحابي الذي أشار على النبي ﷺ بحفر الخندق حول المدينة؟',
    options: ['سعد بن معاذ', 'سلمان الفارسي', 'خالد بن الوليد', 'عمرو بن العاص'],
    correctIndex: 1,
    explanation: 'أشار سلمان الفارسي رضي الله عنه بحفر الخندق لأنها كانت من خطط الدفاع المعروفة عند الفرس.',
    source: 'السيرة النبوية',
  },
  {
    id: 's-m-4',
    category: 'seerah',
    difficulty: 'medium',
    question: 'من هو أول مؤذن في الإسلام اختاره النبي ﷺ؟',
    options: ['عبد الله بن أم مكتوم', 'بلال بن رباح', 'زيد بن حارثة', 'أبو محذورة'],
    correctIndex: 1,
    explanation: 'بلال بن رباح رضي الله عنه هو مؤذن النبي ﷺ الأول وصاحب الصوت الندي بالحق.',
    source: 'السيرة النبوية',
  },
  {
    id: 's-m-5',
    category: 'seerah',
    difficulty: 'medium',
    question: 'في أي عام هجري تم فتح مكة المكرمة؟',
    options: ['السنة السادسة للهجرة', 'السنة السابعة للهجرة', 'السنة الثامنة للهجرة', 'السنة العاشرة للهجرة'],
    correctIndex: 2,
    explanation: 'فُتحت مكة في شهر رمضان من السنة الثامنة للهجرة وعفا النبي ﷺ عن أهلها.',
    source: 'السيرة النبوية',
  },

  // ================= HARD: QURAN (5) =================
  {
    id: 'q-h-1',
    category: 'quran',
    difficulty: 'hard',
    question: 'كم عدد سجدات التلاوة في القرآن الكريم (على القول المشهور)؟',
    options: ['١٠ سجدات', '١٢ سجدة', '١٥ سجدة', '١٨ سجدة'],
    correctIndex: 2,
    explanation: 'المشهور في مصحف المدينة أن عدد مواضع سجدات التلاوة ١٥ موضعاً (منها سجدتان في سورة الحج).',
    source: 'فقه القرآن والتلاوة',
  },
  {
    id: 'q-h-2',
    category: 'quran',
    difficulty: 'hard',
    question: 'ما السورة التي أُطلق عليها في السنة اسم «سنام القرآن»؟',
    options: ['سورة الفاتحة', 'سورة البقرة', 'سورة الأنعام', 'سورة الرحمن'],
    correctIndex: 1,
    explanation: 'قال النبي ﷺ: «لكل شيء سنام وإن سنام القرآن سورة البقرة، من قرأها في بيته ليلاً لم يدخل الشيطان بيته ثلاث ليالٍ».',
    source: 'رواه الحاكم وابن حبان',
  },
  {
    id: 'q-h-3',
    category: 'quran',
    difficulty: 'hard',
    question: 'من هو الصحابي الوحيد الذي ذُكر اسمه صراحةً في القرآن الكريم؟',
    options: ['أبو بكر الصديق', 'عمر بن الخطاب', 'زيد بن حارثة', 'أسامة بن زيد'],
    correctIndex: 2,
    explanation: 'ذُكر اسم زيد بن حارثة رضي الله عنه في سورة الأحزاب آية ٣٧: ﴿فَلَمَّا قَضَىٰ زَيْدٌ مِّنْهَا وَطَرًا﴾.',
    source: 'سورة الأحزاب · آية ٣٧',
  },
  {
    id: 'q-h-4',
    category: 'quran',
    difficulty: 'hard',
    question: 'ما الآية التي اشتملت على جميع حروف اللغة العربية؟',
    options: [
      'آية الكرسي في البقرة',
      'الآية الأخيرة من سورة الفتح',
      'الآية الأولى من سورة آل عمران',
      'آية النور في سورة النور',
    ],
    correctIndex: 1,
    explanation: 'قوله تعالى: ﴿مُّحَمَّدٌ رَّسُولُ اللَّهِ وَالَّذِينَ مَعَهُ أَشِدَّاءُ عَلَى الْكُفَّارِ...﴾ (الفتح: ٢٩) تجمع كل حروف الهجاء.',
    source: 'لطائف القرآن',
  },
  {
    id: 'q-h-5',
    category: 'quran',
    difficulty: 'hard',
    question: 'ما السورة المدنية التي نزلت كاملة دفعة واحدة وشيعها سبعون ألف ملك؟',
    options: [
      'سورة المائدة (نزلت متفرقة)',
      'سورة الأنعام (مكية نزلت جملة)',
      'سورة النصر',
      'سورة الفتح',
    ],
    correctIndex: 1,
    explanation: 'وردت آثار عن نزول سورة الأنعام جملةً واحدة ليلاً معها سبعون ألف ملك يسبّحون، وهي سورة مكية.',
    source: 'تفسير ابن كثير',
  },

  // ================= HARD: HADITH (5) =================
  {
    id: 'h-h-1',
    category: 'hadith',
    difficulty: 'hard',
    question: 'من أكثر الصحابة رواية للحديث النبوي الشريف على الإطلاق؟',
    options: ['عبد الله بن عمر', 'أنس بن مالك', 'أبو هريرة', 'عائشة بنت أبي بكر'],
    correctIndex: 2,
    explanation: 'روى أبو هريرة رضي الله عنه نحو ٥٣٧٤ حديثاً لملازمته النبي ﷺ ودعاء النبي له بالحفظ.',
    source: 'علوم الحديث',
  },
  {
    id: 'h-h-2',
    category: 'hadith',
    difficulty: 'hard',
    question: 'ماذا يعني مصطلح «الحديث المتفق عليه» في كتب السنة؟',
    options: [
      'ما اتفق عليه أبو داود والنسائي',
      'ما اتفق على روايته البخاري ومسلم معاً',
      'ما رواه أربعة صحابة',
      'ما رواه أهل المدينة فقط',
    ],
    correctIndex: 1,
    explanation: '«متفق عليه» تعني أن الإمامين البخاري ومسلماً اتفقا على إخراج الحديث في صحيحيهما عن نفس الصحابي.',
    source: 'مصطلح الحديث',
  },
  {
    id: 'h-h-3',
    category: 'hadith',
    difficulty: 'hard',
    question: 'كم عدد أحاديث كتاب «الأربعين النووية» للإمام النووي مع زيادة ابن رجب؟',
    options: ['٤٠ حديثاً', '٤٢ حديثاً جمعها النووي (و٥٠ بزيادة ابن رجب)', '٦٠ حديثاً', '٣٣ حديثاً'],
    correctIndex: 1,
    explanation: 'جمع الإمام النووي ٤٢ حديثاً جامعاً لأصول الدين، وأكملها الحافظ ابن رجب الحنبلي إلى ٥٠ حديثاً.',
    source: 'جامع العلوم والحكم',
  },
  {
    id: 'h-h-4',
    category: 'hadith',
    difficulty: 'hard',
    question: 'ما هو «الحديث القدسي»؟',
    options: [
      'حديث رواه التابعون عن بعضهم',
      'ما يرويه النبي ﷺ عن ربه عز وجل بلفظ ليس من القرآن',
      'حديث في فضل بيت المقدس فقط',
      'تفسير الآيات المكية',
    ],
    correctIndex: 1,
    explanation: 'الحديث القدسي معناه من عند الله يرويه النبي ﷺ بقوله «قال الله تعالى» ولا يُتلى في الصلاة كالقرآن.',
    source: 'علوم الحديث',
  },
  {
    id: 'h-h-5',
    category: 'hadith',
    difficulty: 'hard',
    question: 'في حديث السبعة الذين يظلهم الله في ظله يوم لا ظل إلا ظله، ما وصف «الشاب» منهم؟',
    options: [
      'شاب سافر للتجارة',
      'شاب نشأ في عبادة الله',
      'شاب حفظ الشعر',
      'شاب ملك مالاً كثيراً',
    ],
    correctIndex: 1,
    explanation: 'منهم «شاب نشأ في عبادة ربه» لأن طاعة الله في زمن القوة والشباب علامة صدق وثبات.',
    source: 'متفق عليه',
  },

  // ================= HARD: SEERAH (5) =================
  {
    id: 's-h-1',
    category: 'seerah',
    difficulty: 'hard',
    question: 'من هو الصحابي الذي نام في فراش النبي ﷺ ليلة الهجرة ليردّ الأمانات لأهل مكة؟',
    options: ['حمزة بن عبد المطلب', 'علي بن أبي طالب', 'الزبير بن العوام', 'مصعب بن عمير'],
    correctIndex: 1,
    explanation: 'بات علي بن أبي طالب رضي الله عنه في فراش النبي ﷺ فداءً له وبقي ثلاثة أيام لرد أمانات أهل مكة.',
    source: 'السيرة النبوية',
  },
  {
    id: 's-h-2',
    category: 'seerah',
    difficulty: 'hard',
    question: 'من هو أول سفير في الإسلام أرسله النبي ﷺ إلى المدينة قبل الهجرة ليعلم أهلها القرآن؟',
    options: ['معاذ بن جبل', 'مصعب بن عمير', 'جعفر بن أبي طالب', 'سعد بن عبادة'],
    correctIndex: 1,
    explanation: 'أُرسل مصعب بن عمير رضي الله عنه بعد بيعة العقبة الأولى فأسلم على يديه كبار الأنصار.',
    source: 'السيرة النبوية',
  },
  {
    id: 's-h-3',
    category: 'seerah',
    difficulty: 'hard',
    question: 'في أي عام وُقع «صلح الحديبية» الذي سماه القرآن فتحاً مبيناً؟',
    options: ['السنة الرابعة للهجرة', 'السنة الخامسة للهجرة', 'السنة السادسة للهجرة', 'السنة السابعة للهجرة'],
    correctIndex: 2,
    explanation: 'وقع صلح الحديبية في ذي القعدة من السنة السادسة للهجرة، وتفرغ المسلمون بعده لنشر الدعوة.',
    source: 'السيرة النبوية',
  },
  {
    id: 's-h-4',
    category: 'seerah',
    difficulty: 'hard',
    question: 'ما اسم الناقة التي هاجر عليها النبي ﷺ وبركت في موضع المسجد النبوي؟',
    options: ['العضباء', 'القصواء', 'الدلدل', 'البراق'],
    correctIndex: 1,
    explanation: 'ناقة النبي ﷺ القصواء هي التي بركت في مربد الغلامين اليتيمين بالمدينة فبُني فيه المسجد النبوي.',
    source: 'صحيح البخاري',
  },
  {
    id: 's-h-5',
    category: 'seerah',
    difficulty: 'hard',
    question: 'من هو الصحابي الملقب بـ«أمين هذه الأمة» كما شهد له النبي ﷺ؟',
    options: ['سعيد بن زيد', 'أبو عبيدة بن الجراح', 'طلحة بن عبيد الله', 'أبو موسى الأشعري'],
    correctIndex: 1,
    explanation: 'قال النبي ﷺ: «لكل أمة أمين، وأمين هذه الأمة أبو عبيدة بن الجراح».',
    source: 'متفق عليه',
  },
];

export function buildQuizSession(
  category: QuizCategoryFilter,
  difficulty: QuizDifficulty
): QuizQuestion[] {
  const shuffle = <T,>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  if (category === 'all') {
    const q = shuffle(
      ISLAMIC_QUIZ_QUESTIONS.filter((item) => item.difficulty === difficulty && item.category === 'quran')
    ).slice(0, 4);
    const h = shuffle(
      ISLAMIC_QUIZ_QUESTIONS.filter((item) => item.difficulty === difficulty && item.category === 'hadith')
    ).slice(0, 4);
    const s = shuffle(
      ISLAMIC_QUIZ_QUESTIONS.filter((item) => item.difficulty === difficulty && item.category === 'seerah')
    ).slice(0, 4);
    return shuffle([...q, ...h, ...s]);
  }

  return shuffle(
    ISLAMIC_QUIZ_QUESTIONS.filter(
      (item) => item.difficulty === difficulty && item.category === category
    )
  );
}
