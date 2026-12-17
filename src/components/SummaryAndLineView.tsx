import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  Copy,
  ExternalLink,
  Send,
} from 'lucide-react';
import { STATUS_LABELS, TaskItem } from '../types';
import {
  buildLineAlertMessage,
  buildSummaryMessage,
  formatThaiCompactDate,
  formatThaiShortDate,
  getDaysRemaining,
  getTodayStr,
  getWeekRange,
  isWithinDateRange,
} from '../utils/dateUtils';
import { getAccessToken } from '../services/googleAuth';

interface SummaryAndLineViewProps {
  tasks: TaskItem[];
  onSelectTask: (task: TaskItem) => void;
  onMarkMilestonesNotified: (updates: Array<{ taskId: string; milestone: number }>) => void;
}

const LINE_TARGET_STORAGE_KEY = 'thai_task_board_line_target';

export const SummaryAndLineView: React.FC<SummaryAndLineViewProps> = ({
  tasks,
  onSelectTask,
  onMarkMilestonesNotified,
}) => {
  const [summaryMode, setSummaryMode] = useState<'daily' | 'weekly'>('daily');
  const [messageMode, setMessageMode] = useState<'alerts' | 'summary'>('alerts');
  const [customMessage, setCustomMessage] = useState('');
  const [lineTargetId, setLineTargetId] = useState(() => {
    try {
      return localStorage.getItem(LINE_TARGET_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [apiStatus, setApiStatus] = useState<{
    messagingApiConfigured: boolean;
    defaultTargetConfigured: boolean;
  } | null>(null);
  const [sendingApi, setSendingApi] = useState(false);
  const [sendFeedback, setSendFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const todayStr = getTodayStr();
  const weekRange = getWeekRange(todayStr);

  useEffect(() => {
    fetch('/api/line/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setApiStatus(data);
      })
      .catch(() => {
        // ignore status check error
      });
  }, []);

  const summaryStats = useMemo(() => {
    const inPeriod = (d: string) =>
      summaryMode === 'daily'
        ? d === todayStr
        : isWithinDateRange(d, weekRange.start, weekRange.end);

    const ordered = tasks.filter((t) => inPeriod(t.orderDate));
    const due = tasks.filter((t) => inPeriod(t.dueDate));
    const completed = tasks.filter(
      (t) => t.status === 'done' && t.completedAt && inPeriod(t.completedAt.slice(0, 10))
    );
    const overdue = tasks.filter((t) => t.status !== 'done' && getDaysRemaining(t.dueDate) < 0);
    const completionRate =
      due.length > 0 ? Math.round((due.filter((t) => t.status === 'done').length / due.length) * 100) : 0;

    return { ordered, due, completed, overdue, completionRate };
  }, [tasks, summaryMode, todayStr, weekRange]);

  const alertGroups = useMemo(() => {
    const active = tasks.filter((t) => t.status !== 'done');
    const overdue = active.filter((t) => getDaysRemaining(t.dueDate) < 0);
    const dueToday = active.filter((t) => getDaysRemaining(t.dueDate) === 0);
    const due1 = active.filter((t) => getDaysRemaining(t.dueDate) === 1);
    const due2 = active.filter((t) => getDaysRemaining(t.dueDate) === 2);
    const due3 = active.filter((t) => getDaysRemaining(t.dueDate) === 3);
    const due7 = active.filter((t) => getDaysRemaining(t.dueDate) === 7);

    const milestoneCandidates: Array<{ taskId: string; milestone: number }> = [
      ...overdue.map((t) => ({ taskId: t.id, milestone: -1 })),
      ...dueToday.map((t) => ({ taskId: t.id, milestone: 0 })),
      ...due1.map((t) => ({ taskId: t.id, milestone: 1 })),
      ...due2.map((t) => ({ taskId: t.id, milestone: 2 })),
      ...due3.map((t) => ({ taskId: t.id, milestone: 3 })),
      ...due7.map((t) => ({ taskId: t.id, milestone: 7 })),
    ];

    return { overdue, dueToday, due1, due2, due3, due7, milestoneCandidates };
  }, [tasks]);

  const generatedMessage = useMemo(() => {
    if (messageMode === 'alerts') {
      return buildLineAlertMessage(tasks);
    }
    return buildSummaryMessage(tasks, summaryMode);
  }, [tasks, messageMode, summaryMode]);

  useEffect(() => {
    setCustomMessage(generatedMessage);
  }, [generatedMessage]);

  const handleSaveTargetId = (val: string) => {
    setLineTargetId(val);
    try {
      localStorage.setItem(LINE_TARGET_STORAGE_KEY, val);
    } catch {
      // ignore
    }
  };

  const handleSendViaLineApi = async () => {
    setSendFeedback(null);
    setSendingApi(true);
    try {
      const accessToken = await getAccessToken();
      if (!accessToken) {
        setSendFeedback({
          type: 'error',
          text: 'กรุณาเชื่อมต่อ Google ใหม่อีกครั้งก่อนส่งข้อความ',
        });
        return;
      }

      const res = await fetch('/api/line/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          message: customMessage,
          targetId: lineTargetId.trim() || undefined,
        }),
      });

      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok) {
        setSendFeedback({
          type: 'error',
          text: data.error || 'ส่งข้อความผ่าน LINE Messaging API ไม่สำเร็จ',
        });
        return;
      }

      setSendFeedback({
        type: 'success',
        text: 'ส่งข้อความแจ้งเตือนเข้า LINE เรียบร้อยแล้ว',
      });
    } catch {
      setSendFeedback({
        type: 'error',
        text: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ส่ง LINE ได้',
      });
    } finally {
      setSendingApi(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(customMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback ignored
    }
  };

  const lineShareUrl = `https://line.me/R/msg/text/?${encodeURIComponent(customMessage)}`;

  const unnotifiedAlerts = alertGroups.milestoneCandidates.filter(({ taskId, milestone }) => {
    const task = tasks.find((t) => t.id === taskId);
    return task ? !task.notifiedMilestones.includes(milestone) : false;
  });

  const renderBucket = (title: string, items: TaskItem[], accentClass: string, badgeLabel: string) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className={accentClass}>{title}</span>
          <span className="text-slate-500 tabular-nums">{items.length} งาน</span>
        </div>
        <div className="space-y-2">
          {items.map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => onSelectTask(task)}
              className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-slate-400 bg-white space-y-1.5 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-slate-900 leading-snug">{task.title}</p>
                <span className={`text-xs font-semibold shrink-0 ${accentClass}`}>{badgeLabel}</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {task.description?.trim() ? task.description : 'ไม่มีรายละเอียดเพิ่มเติม'}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 tabular-nums pt-0.5">
                <span className="font-semibold text-slate-700">
                  สถานะ: {STATUS_LABELS[task.status]}
                </span>
                <span aria-hidden="true">·</span>
                <span>สั่ง {formatThaiShortDate(task.orderDate)}</span>
                <span aria-hidden="true">·</span>
                <span>กำหนดส่ง {formatThaiShortDate(task.dueDate)}</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Daily / Weekly Summary */}
      <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">สรุปงาน</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {summaryMode === 'daily'
                ? `ประจำวัน (${formatThaiShortDate(todayStr)})`
                : `ประจำสัปดาห์ (${formatThaiCompactDate(weekRange.start)} - ${formatThaiShortDate(weekRange.end)})`}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setSummaryMode('daily')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                summaryMode === 'daily'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              รายวัน
            </button>
            <button
              type="button"
              onClick={() => setSummaryMode('weekly')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                summaryMode === 'weekly'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              รายสัปดาห์
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
            <p className="text-xs text-slate-500">สั่งเข้ามา</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {summaryStats.ordered.length}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
            <p className="text-xs text-slate-500">ครบกำหนดส่ง</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {summaryStats.due.length}
            </p>
          </div>
          <div className="bg-emerald-50 border border-emerald-200/80 rounded-xl p-3.5">
            <p className="text-xs text-emerald-800">ทำเสร็จแล้ว</p>
            <p className="text-2xl font-bold text-emerald-900 mt-1 tabular-nums">
              {summaryStats.completed.length}
            </p>
          </div>
          <div className="bg-red-50 border border-red-200/80 rounded-xl p-3.5">
            <p className="text-xs text-red-800">เลยกำหนดค้าง</p>
            <p className="text-2xl font-bold text-red-900 mt-1 tabular-nums">
              {summaryStats.overdue.length}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-800">
            งานที่ครบกำหนดในช่วงนี้ ({summaryStats.due.length})
          </h3>
          {summaryStats.due.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3.5">
              ไม่มีงานที่ครบกำหนดส่งในช่วงเวลานี้
            </p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {summaryStats.due.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTask(t)}
                  className="w-full text-left px-3.5 py-3 bg-white hover:bg-slate-50 space-y-1 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-slate-900 truncate">{t.title}</span>
                    <span className="text-xs font-medium text-slate-600 shrink-0 tabular-nums">
                      {STATUS_LABELS[t.status]} · {formatThaiCompactDate(t.dueDate)}
                    </span>
                  </div>
                  {t.description?.trim() && (
                    <p className="text-xs text-slate-500 line-clamp-2">{t.description.trim()}</p>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Right: 7/3/2/1-Day Deadline Alerts & LINE Sender */}
      <section className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-emerald-600" />
              <span>แจ้งเตือนใกล้ครบกำหนดผ่าน LINE</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ตรวจจับงานที่เหลือ 7 วัน, 3 วัน, 2 วัน, 1 วันสุดท้าย และงานเลยกำหนดส่ง
            </p>
          </div>
          {unnotifiedAlerts.length > 0 && (
            <button
              type="button"
              onClick={() => onMarkMilestonesNotified(unnotifiedAlerts)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              บันทึกว่าแจ้งเตือนแล้ว ({unnotifiedAlerts.length})
            </button>
          )}
        </div>

        {/* Alert Buckets */}
        <div className="space-y-3.5">
          {alertGroups.milestoneCandidates.length === 0 ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm text-emerald-900">
              วันนี้ไม่มีงานที่ตรงรอบแจ้งเตือน 7, 3, 2, 1 วัน หรือเลยกำหนดส่ง
            </div>
          ) : (
            <>
              {renderBucket('เลยกำหนดส่ง', alertGroups.overdue, 'text-red-700', 'เลยกำหนด')}
              {renderBucket('ครบกำหนดวันนี้', alertGroups.dueToday, 'text-red-700', 'ส่งวันนี้')}
              {renderBucket('เหลือ 1 วันสุดท้าย', alertGroups.due1, 'text-rose-700', 'อีก 1 วัน')}
              {renderBucket('เหลือ 2 วัน', alertGroups.due2, 'text-amber-800', 'อีก 2 วัน')}
              {renderBucket('เหลือ 3 วัน', alertGroups.due3, 'text-amber-800', 'อีก 3 วัน')}
              {renderBucket('แจ้งเตือนล่วงหน้า 7 วัน', alertGroups.due7, 'text-sky-800', 'อีก 7 วัน')}
            </>
          )}
        </div>

        {/* LINE Message Composer & Sender */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">ข้อความสำหรับส่งเข้า LINE</span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setMessageMode('alerts')}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  messageMode === 'alerts' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                แจ้งเตือน 7/3/2/1 วัน
              </button>
              <button
                type="button"
                onClick={() => setMessageMode('summary')}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  messageMode === 'summary' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                สรุป{summaryMode === 'daily' ? 'รายวัน' : 'รายสัปดาห์'}
              </button>
            </div>
          </div>

          <textarea
            rows={7}
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            aria-label="ข้อความแจ้งเตือน LINE"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-900"
          />

          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={lineShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#06C755] hover:bg-[#05b34c] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              <span>ส่งเข้าแอป LINE ทันที</span>
            </a>

            <button
              type="button"
              onClick={handleCopyText}
              className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอกข้อความ'}</span>
            </button>
          </div>

          {/* Server-side LINE Messaging API push */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                ส่งอัตโนมัติผ่าน LINE Messaging API
              </span>
              <span className="text-[11px] text-slate-500">
                {apiStatus?.messagingApiConfigured ? 'พร้อมใช้งาน' : 'ยังไม่ได้ใส่ Token ใน Secrets'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={lineTargetId}
                onChange={(e) => handleSaveTargetId(e.target.value)}
                placeholder="LINE User ID หรือ Group ID (เช่น U1234...)"
                className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <button
                type="button"
                onClick={handleSendViaLineApi}
                disabled={sendingApi}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sendingApi ? 'กำลังส่ง...' : 'ยิงเข้า LINE Bot'}</span>
              </button>
            </div>

            {sendFeedback && (
              <p
                className={`text-xs px-3 py-2 rounded-lg flex items-start gap-1.5 ${
                  sendFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {sendFeedback.type === 'error' && <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
                <span>{sendFeedback.text}</span>
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
