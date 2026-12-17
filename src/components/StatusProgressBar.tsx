import React from 'react';
import { AlertCircle, CheckCircle2, Circle, Clock } from 'lucide-react';
import { TaskItem } from '../types';
import { getDaysRemaining } from '../utils/dateUtils';

interface StatusProgressBarProps {
  tasks: TaskItem[];
}

export const StatusProgressBar: React.FC<StatusProgressBarProps> = ({ tasks }) => {
  const total = tasks.length;
  const todoCount = tasks.filter((t) => t.status === 'todo').length;
  const doingCount = tasks.filter((t) => t.status === 'doing').length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const overdueCount = tasks.filter((t) => t.status !== 'done' && getDaysRemaining(t.dueDate) < 0).length;

  const todoPct = total > 0 ? Math.round((todoCount / total) * 100) : 0;
  const doingPct = total > 0 ? Math.round((doingCount / total) * 100) : 0;
  const donePct = total > 0 ? Math.max(0, 100 - todoPct - doingPct) : 0;

  return (
    <section
      aria-label="สรุปสถานะงานทั้งหมด"
      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-slate-700">
          <span className="font-semibold text-slate-900">สถานะงานทั้งหมด</span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="tabular-nums font-medium">{total} งาน</span>
        </div>

        {overdueCount > 0 && (
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">เลยกำหนดส่ง {overdueCount} งาน</span>
          </div>
        )}
      </div>

      <div
        className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex"
        role="progressbar"
        aria-label="แถบสัดส่วนสถานะงาน"
      >
        {total === 0 ? (
          <div className="w-full h-full bg-slate-100" />
        ) : (
          <>
            {todoCount > 0 && (
              <div
                style={{ width: `${todoPct}%` }}
                className="h-full bg-slate-400 transition-all duration-300"
                title={`ยังไม่ทำ ${todoCount} งาน`}
              />
            )}
            {doingCount > 0 && (
              <div
                style={{ width: `${doingPct}%` }}
                className="h-full bg-amber-400 transition-all duration-300"
                title={`กำลังทำ ${doingCount} งาน`}
              />
            )}
            {doneCount > 0 && (
              <div
                style={{ width: `${donePct}%` }}
                className="h-full bg-emerald-500 transition-all duration-300"
                title={`เสร็จสิ้น ${doneCount} งาน`}
              />
            )}
          </>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 pt-0.5 text-xs sm:text-sm">
        <div className="flex items-center gap-1.5 text-slate-700">
          <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="truncate">ยังไม่ทำ</span>
          <span className="font-semibold text-slate-900 tabular-nums">{todoCount}</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-700">
          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="truncate">กำลังทำ</span>
          <span className="font-semibold text-slate-900 tabular-nums">{doingCount}</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-700">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="truncate">เสร็จสิ้น</span>
          <span className="font-semibold text-slate-900 tabular-nums">{doneCount}</span>
        </div>
      </div>
    </section>
  );
};
