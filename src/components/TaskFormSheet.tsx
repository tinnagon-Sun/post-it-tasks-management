import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { POST_IT_COLORS, PostItColor, STATUS_LABELS, TaskItem, TaskStatus } from '../types';
import { addDaysToStr, getTodayStr, getTotalDurationDays } from '../utils/dateUtils';

interface TaskFormSheetProps {
  isOpen: boolean;
  initialDueDate?: string | null;
  onClose: () => void;
  onCreateTask: (task: TaskItem) => void;
}

export const TaskFormSheet: React.FC<TaskFormSheetProps> = ({
  isOpen,
  initialDueDate,
  onClose,
  onCreateTask,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [orderDate, setOrderDate] = useState(getTodayStr());
  const [dueDate, setDueDate] = useState(addDaysToStr(getTodayStr(), 3));
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [color, setColor] = useState<PostItColor>('yellow');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const today = getTodayStr();
      setTitle('');
      setDescription('');
      setOrderDate(today);
      setDueDate(initialDueDate || addDaysToStr(today, 3));
      setStatus('todo');
      setColor('yellow');
      setErrorMsg(null);
    }
  }, [isOpen, initialDueDate]);

  if (!isOpen) return null;

  const durationDays = orderDate && dueDate ? getTotalDurationDays(orderDate, dueDate) : 1;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('กรุณากรอกชื่องาน');
      return;
    }
    if (!orderDate || !dueDate) {
      setErrorMsg('กรุณาเลือกวันที่สั่งงานและวันที่กำหนดส่ง');
      return;
    }
    if (dueDate < orderDate) {
      setErrorMsg('วันที่กำหนดส่งต้องไม่มาก่อนวันที่สั่งงาน');
      return;
    }

    const nowIso = new Date().toISOString();
    const newTask: TaskItem = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      description: description.trim(),
      orderDate,
      dueDate,
      status,
      color,
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: status === 'done' ? nowIso : '',
      notifiedMilestones: [],
    };
    onCreateTask(newTask);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-task-heading"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 pt-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="create-task-heading" className="text-lg font-bold text-slate-900">
                บันทึกงานใหม่
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                แปะลงบนไวท์บอร์ดและบันทึกลง Google Sheets
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างเพิ่มงาน"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="new-task-title" className="block text-sm font-medium text-slate-800">
              ชื่องาน <span className="text-red-500">*</span>
            </label>
            <input
              id="new-task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น สรุปรายงานยอดขายประจำเดือน"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="new-task-desc" className="block text-sm font-medium text-slate-800">
              รายละเอียดงาน
            </label>
            <textarea
              id="new-task-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ระบุรายละเอียด ขอบเขตงาน หรือสิ่งที่ต้องส่ง..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="new-order-date" className="block text-sm font-medium text-slate-800">
                วันที่สั่งงาน
              </label>
              <input
                id="new-order-date"
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="new-due-date" className="block text-sm font-medium text-slate-800">
                วันที่กำหนดส่ง
              </label>
              <input
                id="new-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 tabular-nums"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
            <span>ระยะเวลาทำงานรวม</span>
            <span className="font-semibold text-slate-900 tabular-nums">{durationDays} วัน</span>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-800">สถานะเริ่มต้น</span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
              {(['todo', 'doing'] as TaskStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`min-h-[42px] px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    status === s
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-800">สีโพสต์อิท</span>
              <span className="text-xs text-slate-500">{POST_IT_COLORS[color].label}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {(Object.keys(POST_IT_COLORS) as PostItColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`เลือกสี${POST_IT_COLORS[c].label}`}
                  className={`w-11 h-11 rounded-xl ${POST_IT_COLORS[c].swatch} border-2 transition-transform cursor-pointer ${
                    color === c ? 'border-slate-900 scale-105' : 'border-transparent hover:scale-105'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>บันทึกงานและแปะโพสต์อิท</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
