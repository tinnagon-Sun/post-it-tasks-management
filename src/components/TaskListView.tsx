import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Circle,
  Clock,
  ListChecks,
  Plus,
} from 'lucide-react';
import {
  POST_IT_COLORS,
  SortOption,
  STATUS_LABELS,
  TaskFilter,
  TaskItem,
} from '../types';
import {
  formatThaiShortDate,
  getDaysRemaining,
  getTotalDurationDays,
  getUrgencyInfo,
} from '../utils/dateUtils';
import { StatusProgressBar } from './StatusProgressBar';

interface TaskListViewProps {
  tasks: TaskItem[];
  initialFilter?: TaskFilter;
  onSelectTask: (task: TaskItem) => void;
  onQuickComplete: (task: TaskItem) => void;
  onAddTask: () => void;
}

const FILTER_LABELS: Record<TaskFilter, string> = {
  all: 'ทั้งหมด',
  todo: 'ยังไม่ทำ',
  doing: 'กำลังทำ',
  overdue: 'เลยกำหนด',
  done: 'เสร็จสิ้น',
};

const SORT_LABELS: Record<SortOption, string> = {
  due_asc: 'กำหนดส่ง: ใกล้ → ไกล',
  due_desc: 'กำหนดส่ง: ไกล → ใกล้',
  order_desc: 'วันที่สั่ง: ใหม่ → เก่า',
  order_asc: 'วันที่สั่ง: เก่า → ใหม่',
};

export const TaskListView: React.FC<TaskListViewProps> = ({
  tasks,
  initialFilter = 'all',
  onSelectTask,
  onQuickComplete,
  onAddTask,
}) => {
  const [filter, setFilter] = useState<TaskFilter>(initialFilter);
  const [sortBy, setSortBy] = useState<SortOption>('due_asc');

  const counts = useMemo(() => {
    return {
      all: tasks.length,
      todo: tasks.filter((t) => t.status === 'todo').length,
      doing: tasks.filter((t) => t.status === 'doing').length,
      overdue: tasks.filter((t) => t.status !== 'done' && getDaysRemaining(t.dueDate) < 0).length,
      done: tasks.filter((t) => t.status === 'done').length,
    };
  }, [tasks]);

  const filteredAndSorted = useMemo(() => {
    const filtered = tasks.filter((task) => {
      if (filter === 'all') return true;
      if (filter === 'overdue') {
        return task.status !== 'done' && getDaysRemaining(task.dueDate) < 0;
      }
      return task.status === filter;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'due_asc') {
        return a.dueDate.localeCompare(b.dueDate) || a.orderDate.localeCompare(b.orderDate);
      }
      if (sortBy === 'due_desc') {
        return b.dueDate.localeCompare(a.dueDate) || b.orderDate.localeCompare(a.orderDate);
      }
      if (sortBy === 'order_desc') {
        return b.orderDate.localeCompare(a.orderDate) || a.dueDate.localeCompare(b.dueDate);
      }
      return a.orderDate.localeCompare(b.orderDate) || a.dueDate.localeCompare(b.dueDate);
    });
  }, [tasks, filter, sortBy]);

  return (
    <div className="space-y-4">
      <StatusProgressBar tasks={tasks} />

      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        {/* Header & Sort */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">รายการงานทั้งหมด</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 tabular-nums">
              แสดง {filteredAndSorted.length} จาก {tasks.length} งาน
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="task-sort-select" className="sr-only">
              เรียงลำดับงาน
            </label>
            <div className="relative flex-1 sm:flex-none">
              <ArrowUpDown className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="task-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full sm:w-auto min-h-[44px] pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {(Object.keys(SORT_LABELS) as SortOption[]).map((opt) => (
                  <option key={opt} value={opt}>
                    {SORT_LABELS[opt]}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onAddTask}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มงาน</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(Object.keys(FILTER_LABELS) as TaskFilter[]).map((key) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                {FILTER_LABELS[key]} ({counts[key]})
              </button>
            );
          })}
        </div>

        {/* List Rows */}
        {filteredAndSorted.length === 0 ? (
          <div className="py-12 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <ListChecks className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              ไม่มีงานในหมวด &ldquo;{FILTER_LABELS[filter]}&rdquo;
            </p>
            <p className="text-xs text-slate-500">
              ลองเปลี่ยนตัวกรองด้านบน หรือเพิ่มงานใหม่เข้าบอร์ด
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredAndSorted.map((task) => {
              const urgency = getUrgencyInfo(task);
              const palette = POST_IT_COLORS[task.color] || POST_IT_COLORS.yellow;
              const durationDays = getTotalDurationDays(task.orderDate, task.dueDate);

              return (
                <div
                  key={task.id}
                  className="py-3.5 flex items-center justify-between gap-3 group"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTask(task)}
                    className="flex items-start gap-3 flex-1 min-w-0 text-left py-1 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 cursor-pointer"
                  >
                    <div
                      className={`w-9 h-9 rounded-xl ${palette.swatch} flex items-center justify-center shrink-0 mt-0.5 border border-slate-900/10`}
                      aria-hidden="true"
                    >
                      {task.status === 'done' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-900" />
                      ) : task.status === 'doing' ? (
                        <Clock className="w-4 h-4 text-slate-900" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-800" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h3
                          className={`text-sm sm:text-base font-semibold truncate max-w-full ${
                            task.status === 'done' ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {task.title}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                        <span className="font-medium text-slate-700">
                          {STATUS_LABELS[task.status]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>สั่ง {formatThaiShortDate(task.orderDate)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-slate-700">
                          ส่ง {formatThaiShortDate(task.dueDate)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{durationDays} วัน</span>
                      </div>

                      {task.status !== 'done' && (
                        <div className={`text-xs font-semibold inline-flex items-center gap-1 ${urgency.textClass}`}>
                          {urgency.isOverdue ? (
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{urgency.label}</span>
                        </div>
                      )}
                    </div>
                  </button>

                  {task.status !== 'done' && (
                    <button
                      type="button"
                      onClick={() => onQuickComplete(task)}
                      aria-label={`ทำเครื่องหมายว่า ${task.title} เสร็จสิ้น`}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span className="hidden sm:inline">เสร็จสิ้น</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
