import React, { useState } from 'react';
import { ExternalLink, FileSpreadsheet, LogOut, RefreshCw, X } from 'lucide-react';
import { SpreadsheetInfo } from '../types';
import { extractSpreadsheetIdFromInput } from '../services/googleSheets';

interface SheetSettingsModalProps {
  isOpen: boolean;
  sheetInfo: SpreadsheetInfo | null;
  userEmail: string | null;
  isSyncing: boolean;
  onClose: () => void;
  onSwitchSpreadsheet: (spreadsheetId: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  onDisconnect: () => Promise<void>;
}

export const SheetSettingsModal: React.FC<SheetSettingsModalProps> = ({
  isOpen,
  sheetInfo,
  userEmail,
  isSyncing,
  onClose,
  onSwitchSpreadsheet,
  onRefresh,
  onDisconnect,
}) => {
  const [sheetInput, setSheetInput] = useState('');
  const [err, setErr] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleConnectCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const id = extractSpreadsheetIdFromInput(sheetInput);
    if (!id) {
      setErr('กรุณาวางลิงก์หรือ Spreadsheet ID ของ Google Sheets');
      return;
    }
    try {
      await onSwitchSpreadsheet(id);
      setSheetInput('');
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : 'ไม่สามารถเชื่อมต่อไฟล์ที่ระบุได้');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-settings-title"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 id="sheet-settings-title" className="text-base font-bold text-slate-900">
                การเชื่อมต่อ Google Sheets
              </h2>
              {userEmail && <p className="text-xs text-slate-500 truncate max-w-[210px]">{userEmail}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดการตั้งค่า"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {sheetInfo && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="space-y-0.5">
              <p className="text-xs text-slate-500">ไฟล์ Google Sheets ที่กำลังใช้งาน</p>
              <p className="text-sm font-semibold text-slate-900">{sheetInfo.title}</p>
              <p className="text-xs text-slate-500">แท็บข้อมูล: {sheetInfo.sheetTitle}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={sheetInfo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>เปิดดูใน Google Sheets</span>
              </a>
              <button
                type="button"
                onClick={onRefresh}
                disabled={isSyncing}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>ซิงค์ข้อมูลล่าสุด</span>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleConnectCustom} className="space-y-2.5">
          <label htmlFor="custom-sheet-url" className="block text-xs font-semibold text-slate-700">
            เปลี่ยนไปใช้ไฟล์ Google Sheets อื่น (วางลิงก์หรือ ID)
          </label>
          <div className="flex gap-2">
            <input
              id="custom-sheet-url"
              type="text"
              value={sheetInput}
              onChange={(e) => setSheetInput(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <button
              type="submit"
              disabled={isSyncing}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap disabled:opacity-60 cursor-pointer"
            >
              เชื่อมต่อ
            </button>
          </div>
          {err && <p className="text-xs text-red-600">{err}</p>}
        </form>

        <div className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onDisconnect}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>ยกเลิกการเชื่อมต่อบัญชี Google</span>
          </button>
        </div>
      </div>
    </div>
  );
};
