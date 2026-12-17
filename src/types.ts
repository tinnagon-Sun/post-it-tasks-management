export type TaskStatus = 'todo' | 'doing' | 'done';

export type PostItColor = 'yellow' | 'mint' | 'sky' | 'coral' | 'lavender' | 'peach';

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  orderDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: TaskStatus;
  color: PostItColor;
  createdAt: string;
  updatedAt: string;
  completedAt: string;
  notifiedMilestones: number[]; // e.g. [7, 3, 2, 1, 0]
}

export type SortOption = 'due_asc' | 'due_desc' | 'order_desc' | 'order_asc';

export type TaskFilter = 'all' | 'todo' | 'doing' | 'done' | 'overdue';

export type AppTab = 'whiteboard' | 'tasks' | 'calendar' | 'summary';

export interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  onConfirm: () => Promise<void>;
}

export interface SpreadsheetInfo {
  spreadsheetId: string;
  title: string;
  sheetTitle: string;
  url: string;
}

export const POST_IT_COLORS: Record<
  PostItColor,
  {
    label: string;
    bg: string;
    border: string;
    swatch: string;
    tape: string;
  }
> = {
  yellow: {
    label: 'เหลืองพาสเทล',
    bg: 'bg-[#FEF3C7]',
    border: 'border-[#FDE68A]',
    swatch: 'bg-[#FDE047]',
    tape: 'bg-amber-300/60',
  },
  mint: {
    label: 'เขียวมินต์',
    bg: 'bg-[#D1FAE5]',
    border: 'border-[#A7F3D0]',
    swatch: 'bg-[#6EE7B7]',
    tape: 'bg-emerald-300/60',
  },
  sky: {
    label: 'ฟ้าอ่อน',
    bg: 'bg-[#E0F2FE]',
    border: 'border-[#BAE6FD]',
    swatch: 'bg-[#7DD3FC]',
    tape: 'bg-sky-300/60',
  },
  coral: {
    label: 'ชมพูพีช',
    bg: 'bg-[#FFE4E6]',
    border: 'border-[#FECDD3]',
    swatch: 'bg-[#FDA4AF]',
    tape: 'bg-rose-300/60',
  },
  lavender: {
    label: 'ม่วงลาเวนเดอร์',
    bg: 'bg-[#EDE9FE]',
    border: 'border-[#DDD6FE]',
    swatch: 'bg-[#C4B5FD]',
    tape: 'bg-violet-300/60',
  },
  peach: {
    label: 'ส้มนวล',
    bg: 'bg-[#FFEDD5]',
    border: 'border-[#FED7AA]',
    swatch: 'bg-[#FDBA74]',
    tape: 'bg-orange-300/60',
  },
};

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'ยังไม่ทำ',
  doing: 'กำลังทำ',
  done: 'เสร็จสิ้น',
};
