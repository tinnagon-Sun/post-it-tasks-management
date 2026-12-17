/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Bell,
  CalendarDays,
  FileSpreadsheet,
  LayoutGrid,
  ListChecks,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  AppTab,
  ConfirmDialogState,
  SpreadsheetInfo,
  TaskFilter,
  TaskItem,
} from './types';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './services/googleAuth';
import {
  AuthExpiredError,
  clearSavedSpreadsheetId,
  connectOrInitSpreadsheet,
  fetchTasksFromSheet,
  syncTasksToSheet,
} from './services/googleSheets';
import { SignedOutConnectScreen } from './components/SignedOutConnectScreen';
import { WhiteboardView } from './components/WhiteboardView';
import { TaskListView } from './components/TaskListView';
import { CalendarView } from './components/CalendarView';
import { SummaryAndLineView } from './components/SummaryAndLineView';
import { PostItDetailSheet } from './components/PostItDetailSheet';
import { TaskFormSheet } from './components/TaskFormSheet';
import { ConfirmDialog } from './components/ConfirmDialog';
import { SheetSettingsModal } from './components/SheetSettingsModal';
import { getDaysRemaining } from './utils/dateUtils';
import { playPaperPeelSound, playTaskRewardSound } from './utils/soundEffects';

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [sheetInfo, setSheetInfo] = useState<SpreadsheetInfo | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AppTab>('whiteboard');
  const [listInitialFilter, setListInitialFilter] = useState<TaskFilter>('all');

  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [peelingTaskId, setPeelingTaskId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [prefillDueDate, setPrefillDueDate] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const loadWorkspaceData = useCallback(
    async (accessToken: string, explicitSpreadsheetId?: string) => {
      setIsLoadingData(true);
      setDataError(null);
      try {
        const info = await connectOrInitSpreadsheet(accessToken, explicitSpreadsheetId);
        setSheetInfo(info);
        const loadedTasks = await fetchTasksFromSheet(
          accessToken,
          info.spreadsheetId,
          info.sheetTitle
        );
        setTasks(loadedTasks);
      } catch (err: unknown) {
        if (err instanceof AuthExpiredError) {
          clearAccessToken();
          setToken(null);
          setNeedsAuth(true);
          setAuthNotice('เซสชันการเชื่อมต่อ Google หมดอายุ กรุณาเชื่อมต่อใหม่อีกครั้ง');
        } else {
          setDataError(
            err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลจาก Google Sheets ได้'
          );
        }
      } finally {
        setIsLoadingData(false);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        loadWorkspaceData(accessToken);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [loadWorkspaceData]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setToken(result.accessToken);
        setUser(result.user);
        setNeedsAuth(false);
        await loadWorkspaceData(result.accessToken);
      }
    } catch (err) {
      console.error('Login failed:', err);
      setAuthNotice('การเชื่อมต่อถูกยกเลิกหรือถูกบล็อกป๊อปอัป กรุณาอนุญาตป๊อปอัปแล้วลองใหม่อีกครั้ง');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const commitTasksToSheet = async (
    nextTasks: TaskItem[],
    options?: { peelRemovedId?: string; playReward?: boolean }
  ) => {
    if (!token || !sheetInfo) return;
    setIsSyncing(true);
    setDataError(null);
    try {
      await syncTasksToSheet(token, sheetInfo.spreadsheetId, sheetInfo.sheetTitle, nextTasks);
      const peelId = options?.peelRemovedId;
      const shouldPlayReward = Boolean(options?.playReward);

      if (peelId && activeTab === 'whiteboard') {
        playPaperPeelSound();
        if (shouldPlayReward) {
          playTaskRewardSound(180);
        }
        setPeelingTaskId(peelId);
        window.setTimeout(() => {
          setTasks(nextTasks);
          setPeelingTaskId(null);
        }, 420);
      } else {
        if (shouldPlayReward) {
          playTaskRewardSound(0);
        }
        setTasks(nextTasks);
      }
    } catch (err: unknown) {
      if (err instanceof AuthExpiredError) {
        clearAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice('สิทธิ์การเชื่อมต่อ Google หมดอายุ กรุณาเชื่อมต่อใหม่เพื่อบันทึกข้อมูล');
      } else {
        setDataError(
          err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลลง Google Sheets ได้'
        );
      }
      throw err;
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRequestCreateTask = (newTask: TaskItem) => {
    setConfirmDialog({
      title: 'ยืนยันการบันทึกงานลง Google Sheets',
      description: `ต้องการบันทึกงาน "${newTask.title}" (กำหนดส่ง ${newTask.dueDate}) ลงในไฟล์ "${
        sheetInfo?.title || 'Google Sheets'
      }" ใช่หรือไม่?`,
      confirmLabel: 'บันทึกงานลง Sheets',
      onConfirm: async () => {
        const nextTasks = [newTask, ...tasks];
        await commitTasksToSheet(nextTasks);
        setConfirmDialog(null);
        setIsCreateOpen(false);
        setPrefillDueDate(null);
      },
    });
  };

  const handleRequestSaveEdit = (updatedTask: TaskItem) => {
    const prevTask = tasks.find((t) => t.id === updatedTask.id);
    const becameDone = Boolean(prevTask && prevTask.status !== 'done' && updatedTask.status === 'done');
    setConfirmDialog({
      title: 'ยืนยันการแก้ไขข้อมูลใน Google Sheets',
      description: `ต้องการบันทึกการแก้ไขงาน "${updatedTask.title}" ลงใน Google Sheets ใช่หรือไม่?`,
      confirmLabel: 'บันทึกการแก้ไข',
      onConfirm: async () => {
        const nextTasks = tasks.map((t) => (t.id === updatedTask.id ? updatedTask : t));
        await commitTasksToSheet(nextTasks, {
          peelRemovedId: becameDone ? updatedTask.id : undefined,
          playReward: becameDone,
        });
        setConfirmDialog(null);
        setSelectedTask(null);
      },
    });
  };

  const handleRequestCompleteTask = (task: TaskItem) => {
    setConfirmDialog({
      title: 'ยืนยันการทำงานเสร็จสิ้น',
      description: `งาน "${task.title}" จะถูกเปลี่ยนสถานะเป็น "เสร็จสิ้น" นำกระดาษโพสต์อิทออกจากไวท์บอร์ด และอัปเดตลง Google Sheets`,
      confirmLabel: 'เสร็จสิ้นงานนี้',
      onConfirm: async () => {
        const nowIso = new Date().toISOString();
        const nextTasks = tasks.map((t) =>
          t.id === task.id
            ? {
                ...t,
                status: 'done' as const,
                updatedAt: nowIso,
                completedAt: nowIso,
              }
            : t
        );
        await commitTasksToSheet(nextTasks, {
          peelRemovedId: task.id,
          playReward: true,
        });
        setConfirmDialog(null);
        setSelectedTask(null);
      },
    });
  };

  const handleRequestDeleteTask = (task: TaskItem) => {
    const wasActive = task.status !== 'done';
    setConfirmDialog({
      title: 'ยืนยันการลบงานออกจาก Google Sheets',
      description: `ต้องการลบงาน "${task.title}" ออกจากไวท์บอร์ดและไฟล์ Google Sheets อย่างถาวรหรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
      confirmLabel: 'ลบงานนี้',
      tone: 'danger',
      onConfirm: async () => {
        const nextTasks = tasks.filter((t) => t.id !== task.id);
        await commitTasksToSheet(nextTasks, {
          peelRemovedId: wasActive ? task.id : undefined,
          playReward: false,
        });
        setConfirmDialog(null);
        setSelectedTask(null);
      },
    });
  };

  const handleMarkMilestonesNotified = (
    updates: Array<{ taskId: string; milestone: number }>
  ) => {
    setConfirmDialog({
      title: 'บันทึกประวัติการแจ้งเตือนลง Google Sheets',
      description: `ต้องการบันทึกว่าได้แจ้งเตือนงานจำนวน ${updates.length} รายการลงใน Google Sheets แล้วใช่หรือไม่?`,
      confirmLabel: 'ยืนยันบันทึก',
      onConfirm: async () => {
        const nextTasks = tasks.map((t) => {
          const matched = updates.filter((u) => u.taskId === t.id).map((u) => u.milestone);
          if (matched.length === 0) return t;
          const merged = Array.from(new Set([...t.notifiedMilestones, ...matched]));
          return { ...t, notifiedMilestones: merged, updatedAt: new Date().toISOString() };
        });
        await commitTasksToSheet(nextTasks);
        setConfirmDialog(null);
      },
    });
  };

  const handleDisconnect = async () => {
    await logout();
    clearSavedSpreadsheetId();
    setSheetInfo(null);
    setTasks([]);
    setIsSettingsOpen(false);
  };

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <RefreshCw className="w-7 h-7 text-slate-600 animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">กำลังตรวจสอบการเชื่อมต่อ...</p>
        </div>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <SignedOutConnectScreen
        onSignIn={handleLogin}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  const urgentAlertCount = tasks.filter((t) => {
    if (t.status === 'done') return false;
    const d = getDaysRemaining(t.dueDate);
    return d < 0 || d === 0 || d === 1 || d === 2 || d === 3 || d === 7;
  }).length;

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col pb-20 md:pb-10">
      {/* Compact 3-Zone Top Bar (52px on mobile to honor <=15% sticky cap) */}
      <header className="sticky top-0 z-30 h-[52px] sm:h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 sm:px-6">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => setActiveTab('whiteboard')}
            className="text-base sm:text-lg font-bold text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            บอร์ดงานโพสต์อิท
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('whiteboard')}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'whiteboard'
                  ? 'text-slate-900 border-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              ไวท์บอร์ด
            </button>
            <button
              type="button"
              onClick={() => {
                setListInitialFilter('all');
                setActiveTab('tasks');
              }}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'tasks'
                  ? 'text-slate-900 border-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              รายการงาน
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'calendar'
                  ? 'text-slate-900 border-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              ปฏิทิน
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('summary')}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                activeTab === 'summary'
                  ? 'text-slate-900 border-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              สรุป &amp; แจ้งเตือนไลน์
              {urgentAlertCount > 0 ? ` (${urgentAlertCount})` : ''}
            </button>
          </nav>

          {/* Zone 3: Primary Action & Sheet Settings */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="ตั้งค่า Google Sheets"
              className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span className="hidden sm:inline">Google Sheets</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPrefillDueDate(null);
                setIsCreateOpen(true);
              }}
              className="min-h-[40px] px-3 sm:px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มงาน</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6 space-y-4">
        {dataError && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-red-800">{dataError}</p>
            <button
              type="button"
              onClick={() => token && loadWorkspaceData(token, sheetInfo?.spreadsheetId)}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              ลองดึงข้อมูลใหม่
            </button>
          </div>
        )}

        {isLoadingData ? (
          <div className="space-y-4">
            <div className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />
            <div className="h-96 bg-white rounded-3xl border border-slate-200 animate-pulse" />
          </div>
        ) : (
          <>
            {activeTab === 'whiteboard' && (
              <WhiteboardView
                tasks={tasks}
                peelingTaskId={peelingTaskId}
                onSelectTask={(t) => setSelectedTask(t)}
                onQuickComplete={handleRequestCompleteTask}
                onAddTask={() => {
                  setPrefillDueDate(null);
                  setIsCreateOpen(true);
                }}
                onOpenCompletedList={() => {
                  setListInitialFilter('done');
                  setActiveTab('tasks');
                }}
              />
            )}

            {activeTab === 'tasks' && (
              <TaskListView
                key={listInitialFilter}
                tasks={tasks}
                initialFilter={listInitialFilter}
                onSelectTask={(t) => setSelectedTask(t)}
                onQuickComplete={handleRequestCompleteTask}
                onAddTask={() => {
                  setPrefillDueDate(null);
                  setIsCreateOpen(true);
                }}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarView
                tasks={tasks}
                onSelectTask={(t) => setSelectedTask(t)}
                onAddTaskForDate={(dateStr) => {
                  setPrefillDueDate(dateStr);
                  setIsCreateOpen(true);
                }}
              />
            )}

            {activeTab === 'summary' && (
              <SummaryAndLineView
                tasks={tasks}
                onSelectTask={(t) => setSelectedTask(t)}
                onMarkMilestonesNotified={handleMarkMilestonesNotified}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone, height 60px) */}
      <nav
        aria-label="เมนูหลักมือถือ"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-[60px] bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 items-center"
      >
        <button
          type="button"
          onClick={() => setActiveTab('whiteboard')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeTab === 'whiteboard' ? 'text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[11px] leading-tight">ไวท์บอร์ด</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setListInitialFilter('all');
            setActiveTab('tasks');
          }}
          className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeTab === 'tasks' ? 'text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <ListChecks className="w-5 h-5" />
          <span className="text-[11px] leading-tight">รายการงาน</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('calendar')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
            activeTab === 'calendar' ? 'text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <CalendarDays className="w-5 h-5" />
          <span className="text-[11px] leading-tight">ปฏิทิน</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('summary')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 relative cursor-pointer ${
            activeTab === 'summary' ? 'text-slate-900 font-semibold' : 'text-slate-500'
          }`}
        >
          <Bell className="w-5 h-5" />
          <span className="text-[11px] leading-tight">
            สรุป/LINE{urgentAlertCount > 0 ? ` (${urgentAlertCount})` : ''}
          </span>
        </button>
      </nav>

      {/* Modals & Bottom Sheets */}
      <PostItDetailSheet
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onSaveEdit={handleRequestSaveEdit}
        onMarkComplete={handleRequestCompleteTask}
        onDeleteTask={handleRequestDeleteTask}
      />

      <TaskFormSheet
        isOpen={isCreateOpen}
        initialDueDate={prefillDueDate}
        onClose={() => {
          setIsCreateOpen(false);
          setPrefillDueDate(null);
        }}
        onCreateTask={handleRequestCreateTask}
      />

      <SheetSettingsModal
        isOpen={isSettingsOpen}
        sheetInfo={sheetInfo}
        userEmail={user?.email || null}
        isSyncing={isLoadingData || isSyncing}
        onClose={() => setIsSettingsOpen(false)}
        onSwitchSpreadsheet={async (id) => {
          if (token) {
            await loadWorkspaceData(token, id);
            setIsSettingsOpen(false);
          }
        }}
        onRefresh={async () => {
          if (token) {
            await loadWorkspaceData(token, sheetInfo?.spreadsheetId);
          }
        }}
        onDisconnect={handleDisconnect}
      />

      <ConfirmDialog
        dialog={confirmDialog}
        isSubmitting={isSyncing}
        onClose={() => {
          if (!isSyncing) setConfirmDialog(null);
        }}
      />
    </div>
  );
}
