import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Trash2, X } from 'lucide-react';
import { POST_IT_COLORS, PostItColor, STATUS_LABELS, TaskItem, TaskStatus } from '../types';
import {
  formatThaiFullDate,
  getTotalDurationDays,
  getUrgencyInfo,
} from '../utils/dateUtils';

interface PostItDetailSheetProps {
  task: TaskItem | null;
  onClose: () => void;
  onSaveEdit: (updatedTask: TaskItem) => void;
  onMarkComplete: (task: TaskItem) => void;
  onDeleteTask: (task: TaskItem) => void;
}

export const PostItDetailSheet: React.FC<PostItDetailSheetProps> = ({
  task,
  onClose,
  onSaveEdit,
  onMarkComplete,
  onDeleteTask,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [orderDate, setOrderDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [color, setColor] = useState<PostItColor>('yellow');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setOrderDate(task.orderDate);
      setDueDate(task.dueDate);
      setStatus(task.status);
      setColor(task.color);
      setErrorMsg(null);
    }
  }, [task]);

  if (!task) return null;

  const previewTask: TaskItem = {
    ...task,
    title,
    description,
    orderDate,
    dueDate,
    status,
    color,
  };
  const palette = POST_IT_COLORS[color];
  const urgency = getUrgencyInfo(previewTask);
  const durationDays = orderDate && dueDate ? getTotalDurationDays(orderDate, dueDate) : 1;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('กรุณาระบุชื่องาน');
      return;
    }
    if (!orderDate || !dueDate) {
      setErrorMsg('กรุณาระบุวันที่สั่งและวันที่กำหนดส่ง');
      return;
    }
    if (dueDate < orderDate) {
      setErrorMsg('วันที่กำหนดส่งต้องไม่มาก่อนวันที่สั่งงาน');
      return;
    }

    onSaveEdit({
      ...task,
      title: title.trim(),
      description: description.trim(),
      orderDate,
      dueDate,
      status,
      color,
      updatedAt: new Date().toISOString(),
      completedAt:
        status === 'done'
          ? task.completedAt || new Date().toISOString()
          : '',
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="postit-detail-heading"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top bar inside sheet */}
        <div className={`${palette.bg} border-b ${palette.border} px-5 pt-3 pb-4`}>
          <div className="w-10 h-1.5 bg-slate-900/20 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <span>รายละเอียดโพสต์อิท</span>
                <span aria-hidden="true">·</span>
                <span className={urgency.textClass}>{urgency.label}</span>
              </div>
              <h2 id="postit-detail-heading" className="text-lg font-bold text-slate-900">
                {title.trim() || task.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดรายละเอียดโพสต์อิท"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/60 hover:bg-white text-slate-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Duration & Timeline summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2 text-xs sm:text-sm">
            <div className="flex items-center justify-between text-slate-700">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock className="w-4 h-4 text-slate-500" />
                ระยะเวลาดำเนินงาน
              </span>
              <span className="font-bold text-slate-900 tabular-nums">{durationDays} วัน</span>
            </div>
            <div className="flex items-center justify-between text-slate-600 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                กำหนดส่ง: {formatThaiFullDate(dueDate)}
              </span>
            </div>
          </div>

          {errorMsg && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {errorMsg}
            </p>
          )}

          {/* Title */}
          <div className="space-y-1.5">
            <label htmlFor="edit-task-title" className="block text-sm font-medium text-slate-800">
              ชื่องาน
            </label>
            <input
              id="edit-task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              placeholder="ระบุชื่องาน..."
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label htmlFor="edit-task-desc" className="block text-sm font-medium text-slate-800">
              รายละเอียดงาน
            </label>
            <textarea
              id="edit-task-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              placeholder="รายละเอียดเพิ่มเติม หมายเหตุ หรือผู้สั่งงาน..."
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="edit-order-date" className="block text-sm font-medium text-slate-800">
                วันที่สั่งงาน
              </label>
              <input
                id="edit-order-date"
                type="date"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="edit-due-date" className="block text-sm font-medium text-slate-800">
                วันที่กำหนดส่ง
              </label>
              <input
                id="edit-due-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900 tabular-nums"
              />
            </div>
          </div>

          {/* Status Selector */}
          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-800">สถานะงาน</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
              {(['todo', 'doing', 'done'] as TaskStatus[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`min-h-[42px] px-2 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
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

          {/* Post-it Color Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-800">สีกระดาษโพสต์อิท</span>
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

          {/* Actions */}
          <div className="pt-2 space-y-2.5 border-t border-slate-100">
            {task.status !== 'done' && (
              <button
                type="button"
                onClick={() => onMarkComplete(task)}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5" />
                <span>งานเสร็จแล้ว (เอาโพสต์อิทออกจากไวท์บอร์ด)</span>
              </button>
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onDeleteTask(task)}
                aria-label="ลบงานนี้"
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>ลบ</span>
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                บันทึกการแก้ไข
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
