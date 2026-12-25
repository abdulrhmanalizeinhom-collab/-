import { toArabicIndicDigits } from '../data/quranData';
import { loadTaahadState } from './taahadTracker';
import { loadWirdSettings } from '../data/wirdAndDuaData';

export type CommitmentStageId =
  | 'seed'
  | 'steady'
  | 'consistent'
  | 'perseverant'
  | 'radiant'
  | 'exemplar';

export interface CommitmentStageDef {
  id: CommitmentStageId;
  order: number;
  titleAr: string;
  subtitleAr: string;
  minPoints: number;
  badgeClass: string;
  accentHex: string;
  ringHex: string;
}

export const COMMITMENT_STAGES: CommitmentStageDef[] = [
  {
    id: 'seed',
    order: 1,
    titleAr: 'بذرة الخير',
    subtitleAr: 'بداية الطريق المبارك',
    minPoints: 0,
    badgeClass:
      'bg-[#EBF2EE] text-[#2F5244] border-[#C4D4CA] dark:bg-[#0D261F] dark:text-[#A9C9BC] dark:border-[#24473B]',
    accentHex: '#4E7A68',
    ringHex: '#7FA394',
  },
  {
    id: 'steady',
    order: 2,
    titleAr: 'خطوة ثابتة',
    subtitleAr: 'أول إشراقة مواظبة',
    minPoints: 50,
    badgeClass:
      'bg-[#E1F3EC] text-[#0B5D47] border-[#9AD2BC] dark:bg-[#0A3528] dark:text-[#6EE7B7] dark:border-[#1E6A52]',
    accentHex: '#0B5D47',
    ringHex: '#2AD693',
  },
  {
    id: 'consistent',
    order: 3,
    titleAr: 'المواظب',
    subtitleAr: 'ثبات في الذكر والطاعة',
    minPoints: 150,
    badgeClass:
      'bg-[#E3F1F8] text-[#155E75] border-[#9CCBE0] dark:bg-[#0B2D3D] dark:text-[#7DD3FC] dark:border-[#1E5C78]',
    accentHex: '#155E75',
    ringHex: '#38BDF8',
  },
  {
    id: 'perseverant',
    order: 4,
    titleAr: 'المثابر',
    subtitleAr: 'علو همة واستمرارية',
    minPoints: 350,
    badgeClass:
      'bg-[#FBF1DA] text-[#8F6113] border-[#E4C275] dark:bg-[#342609] dark:text-[#F5D996] dark:border-[#8C6821]',
    accentHex: '#B78428',
    ringHex: '#E3BF73',
  },
  {
    id: 'radiant',
    order: 5,
    titleAr: 'نور الهمة',
    subtitleAr: 'التزام راسخ بالقرآن والذكر',
    minPoints: 700,
    badgeClass:
      'bg-[#F7E8D6] text-[#9A3412] border-[#E3B489] dark:bg-[#361B0D] dark:text-[#FDBA74] dark:border-[#9A4E22]',
    accentHex: '#C2591A',
    ringHex: '#FB923C',
  },
  {
    id: 'exemplar',
    order: 6,
    titleAr: 'قدوة الإحسان',
    subtitleAr: 'قمة الثبات والالتزام',
    minPoints: 1200,
    badgeClass:
      'bg-gradient-to-l from-[#0B5D47] to-[#134E3E] text-[#FBE7B2] border-[#D4AF5A] dark:from-[#D4AF5A] dark:to-[#E7C97E] dark:text-[#05231B] dark:border-[#F5D996]',
    accentHex: '#D4AF5A',
    ringHex: '#F5D996',
  },
];

export const VALID_COMMITMENT_STAGE_IDS: CommitmentStageId[] = COMMITMENT_STAGES.map((s) => s.id);

export function getCommitmentStageById(stageId?: string): CommitmentStageDef {
  return COMMITMENT_STAGES.find((s) => s.id === stageId) ?? COMMITMENT_STAGES[0];
}

export interface CommitmentOverrides {
  totalTasbihCount?: number;
  khatmaPagesRead?: number;
  wirdStreakDays?: number;
  todaySalawatCount?: number;
  completedAdhkarCount?: number;
  completedPrayersCount?: number;
}

export interface CommitmentSnapshot {
  points: number;
  stage: CommitmentStageDef;
  nextStage: CommitmentStageDef | null;
  progressPct: number;
  pointsToNext: number;
  streakDays: number;
  totalTasbihCount: number;
  khatmaPagesRead: number;
  taahadLetters: number;
  taahadMasteredSurahs: number;
  completedPrayersCount: number;
  todaySalawatCount: number;
  completedAdhkarCount: number;
}

function readLocalNumber(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function countTodayCompletedPrayersLocal(): number {
  try {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const dateKey = `${y}-${m}-${d}`;
    const raw = localStorage.getItem(`alhamdulillah_completed_prayers_${dateKey}`);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return 0;
    return Object.values(parsed).filter(Boolean).length;
  } catch {
    return 0;
  }
}

export function computeCommitmentSnapshot(overrides?: CommitmentOverrides): CommitmentSnapshot {
  const taahad = loadTaahadState();
  const wird = loadWirdSettings();

  const totalTasbihCount = Math.max(
    0,
    Math.floor(overrides?.totalTasbihCount ?? readLocalNumber('alhamdulillah_tasbih_total'))
  );
  const khatmaPagesRead = Math.max(
    0,
    Math.floor(overrides?.khatmaPagesRead ?? readLocalNumber('alhamdulillah_khatma_pages'))
  );
  const wirdStreak = Math.max(0, Math.floor(overrides?.wirdStreakDays ?? wird.streakDays ?? 0));
  const streakDays = Math.max(wirdStreak, Math.max(0, Math.floor(taahad.streakDays || 0)));
  const taahadLetters = Math.max(0, Math.floor(taahad.totalLetters || 0));

  const masteryValues = Object.values(taahad.surahMastery || {});
  const taahadMasteredSurahs = masteryValues.filter((m) => m?.level === 'mastered').length;
  const taahadFirmSurahs = masteryValues.filter((m) => m?.level === 'firm').length;

  const completedPrayersCount = Math.max(
    0,
    Math.floor(overrides?.completedPrayersCount ?? countTodayCompletedPrayersLocal())
  );
  const todaySalawatCount = Math.max(0, Math.floor(overrides?.todaySalawatCount ?? 0));
  const completedAdhkarCount = Math.max(0, Math.floor(overrides?.completedAdhkarCount ?? 0));

  const rawPoints =
    completedPrayersCount * 10 +
    streakDays * 15 +
    khatmaPagesRead * 4 +
    Math.floor(taahadLetters / 100) * 3 +
    taahadMasteredSurahs * 20 +
    taahadFirmSurahs * 10 +
    Math.floor(totalTasbihCount / 33) * 2 +
    Math.floor(todaySalawatCount / 10) * 2 +
    completedAdhkarCount * 4;

  const points = Math.max(0, Math.min(1000000, Math.round(rawPoints)));

  let currentIdx = 0;
  for (let i = 0; i < COMMITMENT_STAGES.length; i += 1) {
    if (points >= COMMITMENT_STAGES[i].minPoints) {
      currentIdx = i;
    }
  }
  const stage = COMMITMENT_STAGES[currentIdx];
  const nextStage = currentIdx < COMMITMENT_STAGES.length - 1 ? COMMITMENT_STAGES[currentIdx + 1] : null;

  const progressPct = nextStage
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round(((points - stage.minPoints) / (nextStage.minPoints - stage.minPoints)) * 100)
        )
      )
    : 100;
  const pointsToNext = nextStage ? Math.max(0, nextStage.minPoints - points) : 0;

  return {
    points,
    stage,
    nextStage,
    progressPct,
    pointsToNext,
    streakDays,
    totalTasbihCount,
    khatmaPagesRead,
    taahadLetters,
    taahadMasteredSurahs,
    completedPrayersCount,
    todaySalawatCount,
    completedAdhkarCount,
  };
}

function buildCertCode(uid: string, stageOrder: number, points: number): string {
  const seed = `${uid.slice(0, 6)}-${stageOrder}-${points}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 999999;
  }
  return `ALM-${stageOrder}${String(hash).padStart(6, '0')}`;
}

export function generateCommitmentCertificateDataUrl(params: {
  uid: string;
  displayName: string;
  email: string;
  includeEmail: boolean;
  snapshot: CommitmentSnapshot;
}): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const { uid, displayName, email, includeEmail, snapshot } = params;
  const safeName = (displayName || 'مستخدم كريم').trim().slice(0, 48);
  const safeEmail = email.trim().slice(0, 72);

  // Background deep emerald atmospheric gradient
  const bg = ctx.createLinearGradient(0, 0, 1200, 760);
  bg.addColorStop(0, '#041C16');
  bg.addColorStop(0.5, '#09382B');
  bg.addColorStop(1, '#041813');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 760);

  // Subtle warm radial glow behind center emblem
  const glow = ctx.createRadialGradient(600, 290, 40, 600, 290, 460);
  glow.addColorStop(0, 'rgba(212, 175, 90, 0.24)');
  glow.addColorStop(0.55, 'rgba(42, 214, 147, 0.08)');
  glow.addColorStop(1, 'rgba(4, 28, 22, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1200, 760);

  // Subtle geometric lattice lines
  ctx.strokeStyle = 'rgba(212, 175, 90, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1200; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 80, 760);
    ctx.stroke();
  }

  // Outer & inner ornamental gold frames
  ctx.strokeStyle = '#D4AF5A';
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, 1136, 696);
  ctx.strokeStyle = 'rgba(245, 217, 150, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, 1104, 664);

  // Corner diamonds
  const corners: [number, number][] = [
    [48, 48],
    [1152, 48],
    [48, 712],
    [1152, 712],
  ];
  ctx.fillStyle = '#E7C97E';
  corners.forEach(([cx, cy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx + 10, cy);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx - 10, cy);
    ctx.closePath();
    ctx.fill();
  });

  // Top Header
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#E7C97E';
  ctx.font = 'bold 26px "Amiri", Georgia, serif';
  ctx.fillText('تطبيق الحمدلله · رفيقك الإيماني اليومي', 600, 108);

  ctx.fillStyle = '#FAF6EE';
  ctx.font = 'bold 54px "Amiri", Georgia, serif';
  ctx.fillText('شهادة التزام ومثابرة', 600, 182);

  // Decorative divider
  ctx.strokeStyle = '#D4AF5A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(390, 208);
  ctx.lineTo(810, 208);
  ctx.stroke();

  // Stage Badge Pill
  ctx.fillStyle = 'rgba(212, 175, 90, 0.16)';
  ctx.strokeStyle = snapshot.stage.ringHex;
  ctx.lineWidth = 2;
  const pillW = 360;
  const pillH = 54;
  ctx.beginPath();
  ctx.roundRect(600 - pillW / 2, 232, pillW, pillH, 27);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F5D996';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `المرحلة ${toArabicIndicDigits(snapshot.stage.order)} · ${snapshot.stage.titleAr}`,
    600,
    268
  );

  // Recipient statement
  ctx.fillStyle = '#CBE0D7';
  ctx.font = '24px system-ui, -apple-system, sans-serif';
  ctx.fillText('تُمنح هذه الشهادة التقديرية إلى', 600, 342);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 52px "Amiri", Georgia, serif';
  ctx.fillText(safeName, 600, 412);

  if (includeEmail && safeEmail) {
    ctx.direction = 'ltr';
    ctx.fillStyle = '#E3BF73';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(safeEmail, 600, 452);
    ctx.direction = 'rtl';
  }

  ctx.fillStyle = '#B7D4C8';
  ctx.font = '22px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `تقديراً لالتزامه المستمر ووصوله إلى مرحلة «${snapshot.stage.titleAr}» — ${snapshot.stage.subtitleAr}`,
    600,
    includeEmail && safeEmail ? 500 : 478
  );

  // Stats Row (4 clean cells)
  const statItems = [
    { label: 'نقاط الالتزام', val: toArabicIndicDigits(snapshot.points) },
    { label: 'أيام المواظبة', val: `${toArabicIndicDigits(snapshot.streakDays)} يوم` },
    { label: 'صفحات الختمة', val: toArabicIndicDigits(snapshot.khatmaPagesRead) },
    { label: 'مجموع التسبيح', val: toArabicIndicDigits(snapshot.totalTasbihCount) },
  ];
  const startX = 140;
  const cellW = 215;
  const gap = 20;
  const rowY = 540;
  statItems.forEach((st, idx) => {
    const x = startX + idx * (cellW + gap);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.strokeStyle = 'rgba(212, 175, 90, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, rowY, cellW, 92, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F5D996';
    ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.val, x + cellW / 2, rowY + 46);
    ctx.fillStyle = '#CBE0D7';
    ctx.font = '18px system-ui, -apple-system, sans-serif';
    ctx.fillText(st.label, x + cellW / 2, rowY + 76);
  });

  // Footer: date & verification code
  const formattedDate = new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
  const certCode = buildCertCode(uid, snapshot.stage.order, snapshot.points);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9FC4B5';
  ctx.font = '18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`تاريخ الإصدار: ${formattedDate}`, 1110, 680);

  ctx.textAlign = 'left';
  ctx.direction = 'ltr';
  ctx.fillStyle = '#E3BF73';
  ctx.font = '600 18px monospace';
  ctx.fillText(`ID: ${certCode}`, 90, 680);

  return canvas.toDataURL('image/png');
}
