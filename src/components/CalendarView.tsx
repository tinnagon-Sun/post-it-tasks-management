import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { STATUS_LABELS, TaskItem } from '../types';
import {
  formatLocalYMD,
  formatThaiFullDate,
  formatThaiMonthYear,
  getDaysRemaining,
  getTodayStr,
  getUrgencyInfo,
  THAI_DAYS_SHORT,
} from '../utils/dateUtils';

interface CalendarViewProps {
  tasks: TaskItem[];
  onSelectTask: (task: TaskItem) => void;
  onAddTaskForDate: (dueDateStr: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  tasks,
  onSelectTask,
  onAddTaskForDate,
}) => {
  const todayStr = getTodayStr();
  const initialDate = new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startDayOfWeek = firstOfMonth.getDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ dateStr: string; dayNum: number; inMonth: boolean }> = [];

    // Previous month trailing days
    const prevMonthLastDate = new Date(viewYear, viewMonth, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i -= 1) {
      const d = new Date(viewYear, viewMonth - 1, prevMonthLastDate - i);
      cells.push({
        dateStr: formatLocalYMD(d),
        dayNum: d.getDate(),
        inMonth: false,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({
        dateStr: formatLocalYMD(d),
        dayNum: day,
        inMonth: true,
      });
    }

    // Fill to complete 6 rows (42 cells) or 5 rows (35 cells)
    const targetCells = cells.length <= 35 ? 35 : 42;
    let nextDay = 1;
    while (cells.length < targetCells) {
      const d = new Date(viewYear, viewMonth + 1, nextDay);
      cells.push({
        dateStr: formatLocalYMD(d),
        dayNum: nextDay,
        inMonth: false,
      });
      nextDay += 1;
    }

    return cells;
  }, [viewYear, viewMonth]);

  const tasksByDueDate = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    for (const t of tasks) {
      if (!t.dueDate) continue;
      const list = map.get(t.dueDate) || [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return map;
  }, [tasks]);

  const tasksByOrderDate = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    for (const t of tasks) {
      if (!t.orderDate) continue;
      const list = map.get(t.orderDate) || [];
      list.push(t);
      map.set(t.orderDate, list);
    }
    return map;
  }, [tasks]);

  const selectedDueTasks = tasksByDueDate.get(selectedDate) || [];
  const selectedOrderTasks = tasksByOrderDate.get(selectedDate) || [];

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(todayStr);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Calendar Card */}
      <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            {formatThaiMonthYear(viewYear, viewMonth)}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goToday}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
            >
              วันนี้
            </button>
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="เดือนก่อนหน้า"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="เดือนถัดไป"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Day of week headers */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 pb-1">
          {THAI_DAYS_SHORT.map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {calendarDays.map((cell) => {
            const dueList = tasksByDueDate.get(cell.dateStr) || [];
            const orderList = tasksByOrderDate.get(cell.dateStr) || [];
            const hasOverdue = dueList.some(
              (t) => t.status !== 'done' && getDaysRemaining(t.dueDate) < 0
            );
            const hasActiveDue = dueList.some((t) => t.status !== 'done');
            const isSelected = selectedDate === cell.dateStr;
            const isToday = cell.dateStr === todayStr;

            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() => setSelectedDate(cell.dateStr)}
                className={`min-h-[54px] sm:min-h-[68px] p-1.5 rounded-xl border flex flex-col items-center justify-between transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900'
                    : isToday
                    ? 'bg-indigo-50 text-indigo-950 border-indigo-300'
                    : cell.inMonth
                    ? 'bg-white text-slate-900 border-slate-100 hover:border-slate-300 hover:bg-slate-50'
                    : 'bg-slate-50/50 text-slate-400 border-transparent hover:bg-slate-50'
                }`}
              >
                <span className="text-xs sm:text-sm font-semibold tabular-nums">
                  {cell.dayNum}
                </span>

                <div className="flex flex-col items-center gap-0.5 w-full">
                  {dueList.length > 0 && (
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-xs leading-none tabular-nums truncate max-w-full ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : hasOverdue
                          ? 'bg-red-100 text-red-800'
                          : hasActiveDue
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      ส่ง {dueList.length}
                    </span>
                  )}
                  {orderList.length > 0 && dueList.length === 0 && (
                    <span
                      className={`text-[10px] leading-none tabular-nums ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      สั่ง {orderList.length}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span>ตัวเลขในช่องแสดงจำนวนงานที่กำหนดส่ง (ส่ง) หรือสั่งงาน (สั่ง) ในวันนั้น</span>
        </div>
      </section>

      {/* Selected Date Detail Panel */}
      <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-indigo-700">รายละเอียดวันที่เลือก</p>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
              {formatThaiFullDate(selectedDate)}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onAddTaskForDate(selectedDate)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>เพิ่มงานส่งวันนี้</span>
          </button>
        </div>

        {/* Due on selected date */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-semibold text-slate-800">
            งานที่ครบกำหนดส่ง ({selectedDueTasks.length})
          </h4>
          {selectedDueTasks.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3.5">
              ไม่มีงานที่ครบกำหนดส่งในวันนี้
            </p>
          ) : (
            <div className="space-y-2">
              {selectedDueTasks.map((task) => {
                const urgency = getUrgencyInfo(task);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onSelectTask(task)}
                    className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-slate-400 bg-white transition-colors space-y-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {task.title}
                      </span>
                      <span className="text-xs font-medium text-slate-600 shrink-0">
                        {STATUS_LABELS[task.status]}
                      </span>
                    </div>
                    <div className={`text-xs font-medium inline-flex items-center gap-1 ${urgency.textClass}`}>
                      {task.status === 'done' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : urgency.isOverdue ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span>{urgency.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Ordered on selected date */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <h4 className="text-sm font-semibold text-slate-800">
            งานที่สั่งในวันนี้ ({selectedOrderTasks.length})
          </h4>
          {selectedOrderTasks.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3.5">
              ไม่มีการสั่งงานใหม่ในวันนี้
            </p>
          ) : (
            <div className="space-y-2">
              {selectedOrderTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => onSelectTask(task)}
                  className="w-full text-left p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-sm font-medium text-slate-800 truncate">{task.title}</span>
                  <span className="text-xs text-slate-500 shrink-0 tabular-nums">
                    ส่ง {task.dueDate}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
