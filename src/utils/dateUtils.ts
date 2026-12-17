import { STATUS_LABELS, TaskItem } from '../types';

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_DAYS_FULL = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
export const THAI_DAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

export function getTodayStr(): string {
  const now = new Date();
  return formatLocalYMD(now);
}

export function addDaysToStr(dateStr: string, days: number): string {
  const date = parseLocalYMD(dateStr);
  date.setDate(date.getDate() + days);
  return formatLocalYMD(date);
}

export function formatLocalYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalYMD(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function formatThaiShortDate(dateStr: string): string {
  if (!dateStr) return '-';
  const d = parseLocalYMD(dateStr);
  return `${d.getDate()} ${THAI_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear() + 543}`;
}

export function formatThaiCompactDate(dateStr: string): string {
  if (!dateStr) return '-';
  const d = parseLocalYMD(dateStr);
  return `${d.getDate()} ${THAI_MONTHS_SHORT[d.getMonth()]}`;
}

export function formatThaiFullDate(dateStr: string): string {
  if (!dateStr) return '-';
  const d = parseLocalYMD(dateStr);
  return `วัน${THAI_DAYS_FULL[d.getDay()]}ที่ ${d.getDate()} ${THAI_MONTHS_FULL[d.getMonth()]} ${d.getFullYear() + 543}`;
}

export function formatThaiMonthYear(year: number, monthIndex: number): string {
  return `${THAI_MONTHS_FULL[monthIndex]} ${year + 543}`;
}

export function getDaysDifference(fromStr: string, toStr: string): number {
  const from = parseLocalYMD(fromStr);
  const to = parseLocalYMD(toStr);
  const diffMs = to.getTime() - from.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getDaysRemaining(dueDateStr: string): number {
  return getDaysDifference(getTodayStr(), dueDateStr);
}

export function getTotalDurationDays(orderDateStr: string, dueDateStr: string): number {
  const diff = getDaysDifference(orderDateStr, dueDateStr);
  return Math.max(1, diff + 1);
}

export interface UrgencyInfo {
  isOverdue: boolean;
  daysRemaining: number;
  label: string;
  severity: 'done' | 'overdue' | 'today' | 'critical' | 'warning' | 'upcoming' | 'normal';
  badgeClass: string;
  textClass: string;
}

export function getUrgencyInfo(task: TaskItem): UrgencyInfo {
  if (task.status === 'done') {
    return {
      isOverdue: false,
      daysRemaining: 0,
      label: 'เสร็จสิ้นแล้ว',
      severity: 'done',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      textClass: 'text-emerald-700',
    };
  }

  const days = getDaysRemaining(task.dueDate);

  if (days < 0) {
    return {
      isOverdue: true,
      daysRemaining: days,
      label: `เลยกำหนด ${Math.abs(days)} วัน`,
      severity: 'overdue',
      badgeClass: 'bg-red-600 text-white border-red-700',
      textClass: 'text-red-700',
    };
  }

  if (days === 0) {
    return {
      isOverdue: false,
      daysRemaining: 0,
      label: 'ครบกำหนดวันนี้',
      severity: 'today',
      badgeClass: 'bg-red-100 text-red-800 border-red-300',
      textClass: 'text-red-700',
    };
  }

  if (days === 1) {
    return {
      isOverdue: false,
      daysRemaining: 1,
      label: 'เหลือ 1 วันสุดท้าย',
      severity: 'critical',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
      textClass: 'text-rose-700',
    };
  }

  if (days <= 3) {
    return {
      isOverdue: false,
      daysRemaining: days,
      label: `เหลือ ${days} วัน`,
      severity: 'warning',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
      textClass: 'text-amber-800',
    };
  }

  if (days <= 7) {
    return {
      isOverdue: false,
      daysRemaining: days,
      label: `ใกล้กำหนด (${days} วัน)`,
      severity: 'upcoming',
      badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
      textClass: 'text-sky-800',
    };
  }

  return {
    isOverdue: false,
    daysRemaining: days,
    label: `เหลือ ${days} วัน`,
    severity: 'normal',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    textClass: 'text-slate-700',
  };
}

export const ALERT_MILESTONES = [7, 3, 2, 1, 0];

export function getMilestoneMatch(daysRemaining: number): number | null {
  if (daysRemaining < 0) return -1;
  if (ALERT_MILESTONES.includes(daysRemaining)) return daysRemaining;
  return null;
}

export function getWeekRange(baseDateStr: string): { start: string; end: string } {
  const date = parseLocalYMD(baseDateStr);
  const day = date.getDay(); // 0 = Sun, 1 = Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(date);
  start.setDate(date.getDate() + diffToMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return {
    start: formatLocalYMD(start),
    end: formatLocalYMD(end),
  };
}

export function isWithinDateRange(dateStr: string, start: string, end: string): boolean {
  return dateStr >= start && dateStr <= end;
}

function formatTaskAlertLines(task: TaskItem, extraNote?: string): string[] {
  const statusText = STATUS_LABELS[task.status];
  const detailText = task.description?.trim() || 'ไม่ได้ระบุรายละเอียดเพิ่มเติม';
  const suffix = extraNote ? ` (${extraNote})` : '';
  return [
    `• ${task.title} [สถานะ: ${statusText}]${suffix}`,
    `  รายละเอียด: ${detailText}`,
    `  สั่ง ${formatThaiCompactDate(task.orderDate)} · ส่ง ${formatThaiCompactDate(task.dueDate)}`,
  ];
}

export function buildLineAlertMessage(tasks: TaskItem[]): string {
  const todayStr = getTodayStr();
  const active = tasks.filter((t) => t.status !== 'done');

  const overdue = active.filter((t) => getDaysRemaining(t.dueDate) < 0);
  const dueToday = active.filter((t) => getDaysRemaining(t.dueDate) === 0);
  const due1 = active.filter((t) => getDaysRemaining(t.dueDate) === 1);
  const due2 = active.filter((t) => getDaysRemaining(t.dueDate) === 2);
  const due3 = active.filter((t) => getDaysRemaining(t.dueDate) === 3);
  const due7 = active.filter((t) => getDaysRemaining(t.dueDate) === 7);

  const lines: string[] = [
    `📌 แจ้งเตือนกำหนดส่งงาน (${formatThaiShortDate(todayStr)})`,
    '',
  ];

  if (overdue.length > 0) {
    lines.push(`🚨 เลยกำหนดส่ง (${overdue.length} งาน):`);
    overdue.forEach((t) => {
      lines.push(...formatTaskAlertLines(t, `เลยมา ${Math.abs(getDaysRemaining(t.dueDate))} วัน`));
    });
    lines.push('');
  }

  if (dueToday.length > 0) {
    lines.push(`⏰ ครบกำหนดวันนี้ (${dueToday.length} งาน):`);
    dueToday.forEach((t) => {
      lines.push(...formatTaskAlertLines(t, 'ส่งวันนี้'));
    });
    lines.push('');
  }

  if (due1.length > 0) {
    lines.push(`🔴 เหลือ 1 วันสุดท้าย (${due1.length} งาน):`);
    due1.forEach((t) => {
      lines.push(...formatTaskAlertLines(t, 'อีก 1 วัน'));
    });
    lines.push('');
  }

  if (due2.length > 0) {
    lines.push(`🟠 เหลืออีก 2 วัน (${due2.length} งาน):`);
    due2.forEach((t) => {
      lines.push(...formatTaskAlertLines(t, 'อีก 2 วัน'));
    });
    lines.push('');
  }

  if (due3.length > 0) {
    lines.push(`🟡 เหลืออีก 3 วัน (${due3.length} งาน):`);
    due3.forEach((t) => {
      lines.push(...formatTaskAlertLines(t, 'อีก 3 วัน'));
    });
    lines.push('');
  }

  if (due7.length > 0) {
    lines.push(`🔵 แจ้งเตือนล่วงหน้า 7 วัน (${due7.length} งาน):`);
    due7.forEach((t) => {
      lines.push(...formatTaskAlertLines(t, 'อีก 7 วัน'));
    });
    lines.push('');
  }

  if (
    overdue.length === 0 &&
    dueToday.length === 0 &&
    due1.length === 0 &&
    due2.length === 0 &&
    due3.length === 0 &&
    due7.length === 0
  ) {
    lines.push(`✅ วันนี้ไม่มีงานที่ถึงเกณฑ์แจ้งเตือน (7/3/2/1 วัน หรือเลยกำหนด)`);
    lines.push(`งานค้างทั้งหมดบนบอร์ด: ${active.length} งาน`);
  }

  return lines.join('\n').trim();
}

export function buildSummaryMessage(tasks: TaskItem[], mode: 'daily' | 'weekly'): string {
  const todayStr = getTodayStr();
  const week = getWeekRange(todayStr);

  const isInPeriod = (dateStr: string) =>
    mode === 'daily' ? dateStr === todayStr : isWithinDateRange(dateStr, week.start, week.end);

  const orderedInPeriod = tasks.filter((t) => isInPeriod(t.orderDate));
  const dueInPeriod = tasks.filter((t) => isInPeriod(t.dueDate));
  const completedInPeriod = tasks.filter(
    (t) => t.status === 'done' && t.completedAt && isInPeriod(t.completedAt.slice(0, 10))
  );
  const overdueActive = tasks.filter((t) => t.status !== 'done' && getDaysRemaining(t.dueDate) < 0);
  const activeCount = tasks.filter((t) => t.status !== 'done').length;

  const header =
    mode === 'daily'
      ? `📊 สรุปงานประจำวัน (${formatThaiShortDate(todayStr)})`
      : `📊 สรุปงานประจำสัปดาห์ (${formatThaiCompactDate(week.start)} - ${formatThaiShortDate(week.end)})`;

  const lines: string[] = [
    header,
    '',
    `• งานที่สั่งเข้ามา: ${orderedInPeriod.length} งาน`,
    `• งานที่กำหนดส่งในช่วงนี้: ${dueInPeriod.length} งาน`,
    `• งานที่ทำเสร็จแล้ว: ${completedInPeriod.length} งาน`,
    `• งานค้างทั้งหมดบนบอร์ด: ${activeCount} งาน`,
    `• งานเลยกำหนดส่ง: ${overdueActive.length} งาน`,
  ];

  if (dueInPeriod.length > 0) {
    lines.push('', 'รายการครบกำหนดในช่วงนี้:');
    dueInPeriod.forEach((t) => {
      lines.push(...formatTaskAlertLines(t));
    });
  }

  return lines.join('\n');
}
