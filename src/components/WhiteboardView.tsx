import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, Plus, StickyNote } from 'lucide-react';
import { POST_IT_COLORS, STATUS_LABELS, TaskItem } from '../types';
import { formatThaiCompactDate, getTotalDurationDays, getUrgencyInfo } from '../utils/dateUtils';
import { StatusProgressBar } from './StatusProgressBar';

interface WhiteboardViewProps {
  tasks: TaskItem[];
  peelingTaskId?: string | null;
  onSelectTask: (task: TaskItem) => void;
  onQuickComplete: (task: TaskItem) => void;
  onAddTask: () => void;
  onOpenCompletedList: () => void;
}

const ROTATION_CLASSES = [
  '-rotate-1',
  'rotate-1',
  '-rotate-[0.6deg]',
  'rotate-[0.8deg]',
  'rotate-0',
];

function getDeterministicRotation(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 997;
  }
  return ROTATION_CLASSES[hash % ROTATION_CLASSES.length];
}

export const WhiteboardView: React.FC<WhiteboardViewProps> = ({
  tasks,
  peelingTaskId = null,
  onSelectTask,
  onQuickComplete,
  onAddTask,
  onOpenCompletedList,
}) => {
  const activeTasks = tasks.filter((t) => t.status !== 'done');
  const completedTasks = tasks.filter((t) => t.status === 'done');
  const overdueTasks = activeTasks.filter((t) => getUrgencyInfo(t).isOverdue);

  return (
    <div className="space-y-4">
      <StatusProgressBar tasks={tasks} />

      {overdueTasks.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p className="text-sm font-semibold text-red-900">
                มีงานเลยกำหนดส่ง {overdueTasks.length} งานที่ยังค้างอยู่
              </p>
              <ul className="space-y-1 text-xs text-red-800">
                {overdueTasks.slice(0, 3).map((t) => (
                  <li key={t.id} className="leading-relaxed">
                    <span className="font-semibold">{t.title}</span>{' '}
                    <span>(สถานะ: {STATUS_LABELS[t.status]})</span>
                    {t.description?.trim() ? (
                      <span className="text-red-700"> — {t.description.trim()}</span>
                    ) : null}
                  </li>
                ))}
                {overdueTasks.length > 3 && (
                  <li className="text-red-700 font-medium">
                    และอีก {overdueTasks.length - 3} งาน
                  </li>
                )}
              </ul>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectTask(overdueTasks[0])}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 text-white text-xs sm:text-sm font-medium hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
          >
            ดูงานค้างเร่งด่วน
          </button>
        </div>
      )}

      {/* Whiteboard Frame */}
      <div className="rounded-3xl bg-gradient-to-b from-slate-300 via-slate-200 to-slate-300 p-2 sm:p-3.5 shadow-sm border border-slate-300">
        <div className="whiteboard-surface rounded-2xl border border-slate-200 min-h-[420px] sm:min-h-[480px] p-4 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-200/80">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">ไวท์บอร์ดงานค้าง</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  กดที่กระดาษโพสต์อิทเพื่อดูรายละเอียด เปลี่ยนสี แก้ไข หรือกดเสร็จสิ้น
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {completedTasks.length > 0 && (
                  <button
                    type="button"
                    onClick={onOpenCompletedList}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                  >
                    งานเสร็จแล้ว ({completedTasks.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={onAddTask}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>แปะโพสต์อิทใหม่</span>
                </button>
              </div>
            </div>

            {activeTasks.length === 0 ? (
              <div className="py-16 text-center max-w-sm mx-auto space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                  <StickyNote className="w-7 h-7" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">
                  ไวท์บอร์ดโล่งสะอาด ไม่มีงานค้าง
                </h3>
                <p className="text-sm text-slate-500">
                  กดปุ่ม &ldquo;แปะโพสต์อิทใหม่&rdquo; เพื่อบันทึกงาน วันที่สั่ง และกำหนดส่งลงบนไวท์บอร์ด
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={onAddTask}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>เพิ่มงานแรกของคุณ</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {activeTasks.map((task) => {
                  const palette = POST_IT_COLORS[task.color] || POST_IT_COLORS.yellow;
                  const urgency = getUrgencyInfo(task);
                  const rotation = getDeterministicRotation(task.id);
                  const durationDays = getTotalDurationDays(task.orderDate, task.dueDate);
                  const isPeeling = peelingTaskId === task.id;

                  return (
                    <article
                      key={task.id}
                      className={`postit-fold ${palette.bg} border ${palette.border} ${
                        isPeeling
                          ? 'animate-postit-slide-down z-20 shadow-xl'
                          : `${rotation} hover:rotate-0 focus-within:rotate-0 transition-transform duration-200 shadow-[0_4px_12px_rgba(15,23,42,0.08)]`
                      } rounded-md flex flex-col justify-between min-h-[188px] relative`}
                    >
                      {/* Top tape / magnet detail */}
                      <div
                        className={`w-14 h-3 ${palette.tape} mx-auto -mt-1.5 rounded-xs`}
                        aria-hidden="true"
                      />

                      <button
                        type="button"
                        onClick={() => onSelectTask(task)}
                        className="text-left p-4 pb-2 flex-1 flex flex-col justify-between w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded-t-md cursor-pointer"
                      >
                        <div className="space-y-2.5 w-full">
                          {/* Explicit urgency / overdue line (text + icon, never hue-only) */}
                          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                            <span
                              className={`inline-flex items-center gap-1 ${
                                urgency.isOverdue || urgency.severity === 'today' || urgency.severity === 'critical'
                                  ? 'text-red-700'
                                  : urgency.severity === 'warning'
                                  ? 'text-amber-900'
                                  : 'text-slate-700'
                              }`}
                            >
                              {urgency.isOverdue ? (
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <Clock className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{urgency.label}</span>
                            </span>
                            <span className="text-slate-600 font-medium">
                              {STATUS_LABELS[task.status]}
                            </span>
                          </div>

                          <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-3 break-words">
                            {task.title}
                          </h3>

                          {task.description && (
                            <p className="text-xs text-slate-700/90 line-clamp-2 leading-relaxed break-words">
                              {task.description}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 mt-3 border-t border-slate-900/10 text-[11px] text-slate-700 flex items-center justify-between gap-2 tabular-nums">
                          <span>สั่ง {formatThaiCompactDate(task.orderDate)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold">ส่ง {formatThaiCompactDate(task.dueDate)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{durationDays} วัน</span>
                        </div>
                      </button>

                      {/* Quick Complete button right on the bottom of Post-it */}
                      <div className="px-3 pb-3 pt-1">
                        <button
                          type="button"
                          onClick={() => onQuickComplete(task)}
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-white/75 hover:bg-white text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 border border-slate-900/10 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                          <span>เสร็จแล้ว (เอาโพสต์อิทออก)</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Whiteboard bottom tray illustration */}
          <div className="mt-8 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-400">
            <span>กระดานไวท์บอร์ด · แสดงเฉพาะงานที่ยังไม่เสร็จสิ้น</span>
            <div className="flex items-center gap-2" aria-hidden="true">
              <span className="inline-block w-8 h-2 rounded-full bg-slate-800" />
              <span className="inline-block w-8 h-2 rounded-full bg-indigo-600" />
              <span className="inline-block w-10 h-3 rounded-xs bg-slate-300 border border-slate-400/50" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
