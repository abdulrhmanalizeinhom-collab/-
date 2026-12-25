export type AiModeId = 'general' | 'scholar' | 'quran_teacher' | 'summarizer' | 'dua_writer';

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
  mode?: AiModeId;
  mediaKind?: 'image' | 'video';
  mediaName?: string;
}

export interface AiModeMeta {
  id: AiModeId;
  label: string;
  shortLabel: string;
  description: string;
  placeholder: string;
}

export const AI_MODES: AiModeMeta[] = [
  {
    id: 'general',
    label: 'المساعد الشامل',
    shortLabel: 'شامل',
    description: 'ديني وعام: علوم، دراسة، برمجة، ترجمة وحياة يومية',
    placeholder: 'اسأل عن أي شيء في الدين أو العلم أو الدراسة أو الحياة...',
  },
  {
    id: 'scholar',
    label: 'العالم الشرعي',
    shortLabel: 'شرعي',
    description: 'القرآن، التفسير، الحديث، الفقه الميسر والسيرة',
    placeholder: 'اسأل في آية، حديث، فقه العبادة، أو السيرة...',
  },
  {
    id: 'quran_teacher',
    label: 'معلم الحفظ والتعاهد',
    shortLabel: 'تحفيظ',
    description: 'المتشابهات، تقسيم الآيات، الروابط وخطط المراجعة',
    placeholder: 'اطلب خطة حفظ سورة أو تفريق بين متشابهات...',
  },
  {
    id: 'summarizer',
    label: 'التلخيص والدراسة',
    shortLabel: 'تلخيص',
    description: 'تلخيص النصوص، جداول المذاكرة، وخرائط الأفكار',
    placeholder: 'اكتب موضوعاً أو نصاً لتلخيصه في نقاط مرتبة...',
  },
  {
    id: 'dua_writer',
    label: 'الأدعية والرسائل',
    shortLabel: 'أدعية',
    description: 'صياغة أدعية مؤثرة ورسائل شكر وتهنئة بليغة',
    placeholder: 'اكتب المناسبة أو حاجتك لصياغة دعاء أو رسالة...',
  },
];

export const AI_CHAT_STORAGE_KEY = 'alhamdulillah_islamic_ai_chat_v1';
export const AI_MODE_STORAGE_KEY = 'alhamdulillah_ai_mode_v1';
export const AI_CHAT_SYNC_EVENT = 'alhamdulillah:ai-chat-updated';
export const AI_OPEN_WIDGET_EVENT = 'alhamdulillah:open-ai-widget';

export function loadAiMode(): AiModeId {
  try {
    const raw = localStorage.getItem(AI_MODE_STORAGE_KEY);
    if (
      raw === 'general' ||
      raw === 'scholar' ||
      raw === 'quran_teacher' ||
      raw === 'summarizer' ||
      raw === 'dua_writer'
    ) {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'general';
}

export function saveAiMode(mode: AiModeId): void {
  try {
    localStorage.setItem(AI_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

export function loadAiChatHistory(): AiChatMessage[] {
  try {
    const raw = localStorage.getItem(AI_CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is AiChatMessage =>
          m &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string'
      )
      .slice(-50);
  } catch {
    return [];
  }
}

export function saveAiChatHistory(messages: AiChatMessage[], sourceId?: string): void {
  const trimmed = messages.slice(-50);
  try {
    localStorage.setItem(AI_CHAT_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
  try {
    window.dispatchEvent(
      new CustomEvent(AI_CHAT_SYNC_EVENT, {
        detail: { messages: trimmed, sourceId },
      })
    );
  } catch {
    // ignore event dispatch errors
  }
}

export function dispatchOpenAiWidget(detail: {
  mode?: AiModeId;
  prompt?: string;
  surahContext?: string;
  autoSend?: boolean;
}): void {
  try {
    window.dispatchEvent(new CustomEvent(AI_OPEN_WIDGET_EVENT, { detail }));
  } catch {
    // ignore
  }
}

export const AI_QUICK_PROMPTS: {
  label: string;
  prompt: string;
  mode: AiModeId;
}[] = [
  // General
  { label: 'تنظيم الوقت والعبادة', prompt: 'رتب لي جدولاً يومياً بسيطاً يجمع بين الصلوات والورد والعمل أو الدراسة والنوم الكافي.', mode: 'general' },
  { label: 'حقائق علمية مدهشة', prompt: 'أعطني ٥ حقائق علمية دقيقة ومدهشة عن الكون والفضاء بلغة مبسطة.', mode: 'general' },
  { label: 'تطوير اللغة الإنجليزية', prompt: 'أعطني خطة عملية لتعلم الإنجليزية في ١٥ دقيقة يومياً.', mode: 'general' },
  { label: 'مساعدة في التقنية', prompt: 'ما أفضل ٥ نصائح لحماية حساباتي وخصوصيتي على الهاتف؟', mode: 'general' },
  // Scholar
  { label: 'فضل سورة الفاتحة', prompt: 'ما فضل سورة الفاتحة ومعانيها الأساسية باختصار موثق؟', mode: 'scholar' },
  { label: 'فروض الوضوء وسننه', prompt: 'اذكر فروض الوضوء وسننه بإيجاز واضح وسهل الحفظ.', mode: 'scholar' },
  { label: 'حساب زكاة المال', prompt: 'كيف أحسب زكاة المال ومتى تجب مع مثال رقمي مبسط؟', mode: 'scholar' },
  { label: 'أذكار تفريج الهم', prompt: 'اذكر أصح الأدعية والأذكار المأثورة لتفريج الهم والسكينة مع مصادرها.', mode: 'scholar' },
  // Quran Teacher
  { label: 'خطة حفظ جزء عمّ', prompt: 'ضع لي خطة عملية وميسرة لحفظ جزء عمّ وتثبيته خلال ٣٠ يوماً.', mode: 'quran_teacher' },
  { label: 'قاعدة المتشابهات', prompt: 'ما أفضل الطرق العلمية لضبط المتشابهات اللفظية في القرآن الكريم؟', mode: 'quran_teacher' },
  { label: 'مراجعة قريبة وبعيدة', prompt: 'اشرح لي أفضل نظام للجمع بين الحفظ الجديد والمراجعة القريبة والبعيدة يومياً.', mode: 'quran_teacher' },
  { label: 'نصائح عدم النسيان', prompt: 'كيف أمنع تفلت القرآن بعد حفظه؟ أعطني ٤ قواعد ذهبية عملية.', mode: 'quran_teacher' },
  // Summarizer
  { label: 'خطة مذاكرة سريعة', prompt: 'كيف أستخدم تقنية البومودورو والاستدعاء النشط للمذاكرة السريعة قبل الاختبار؟', mode: 'summarizer' },
  { label: 'ملخص سورة الكهف', prompt: 'لخّص قصص سورة الكهف الأربع والدروس العملية من كل قصة في نقاط.', mode: 'summarizer' },
  { label: 'أهم أركان الإنتاجية', prompt: 'لخّص أهم ٥ مبادئ للتركيز وإنجاز المهام دون تشتت.', mode: 'summarizer' },
  // Dua & Messages
  { label: 'دعاء للرزق والبركة', prompt: 'صُغ لي دعاءً جامعاً مأثوراً ومباحاً للرزق الحلال والبركة في الوقت والمال.', mode: 'dua_writer' },
  { label: 'دعاء للوالدين', prompt: 'اكتب لي دعاءً خاشعاً لبر الوالدين وطول عمرهما في طاعة الله.', mode: 'dua_writer' },
  { label: 'رسالة شكر مهذبة', prompt: 'اكتب رسالة شكر وتقدير راقية لصديق أو زميل ساعدني في وقت مهم.', mode: 'dua_writer' },
];
