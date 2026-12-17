import React from 'react';
import { Bell, CalendarDays, FileSpreadsheet, StickyNote } from 'lucide-react';

interface SignedOutConnectScreenProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export const SignedOutConnectScreen: React.FC<SignedOutConnectScreenProps> = ({
  onSignIn,
  isSigningIn,
  notice,
}) => {
  return (
    <div className="min-h-screen bg-[#F5F7FA] flex flex-col justify-between px-4 py-8 sm:py-12">
      <main className="w-full max-w-4xl mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <p className="text-sm font-medium text-indigo-700">
            บอร์ดงานโพสต์อิท · เชื่อมต่อ Google Sheets
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight text-balance">
            จัดการงานบนไวท์บอร์ดโพสต์อิท บันทึกลง Google Sheets อัตโนมัติ
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-xl">
            ไม่ต้องสมัครสมาชิกหรือสร้างบัญชีใหม่ เพียงเชื่อมต่อกับ Google เพื่อใช้ไฟล์ Google Sheets
            ของคุณเป็นฐานข้อมูลสำหรับเก็บชื่องาน วันที่สั่ง กำหนดส่ง ปฏิทิน และสรุปงานทั้งหมด
          </p>

          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              className="inline-flex items-center justify-center gap-3 min-h-[48px] px-6 py-3 bg-white border border-slate-300 rounded-xl shadow-xs hover:bg-slate-50 active:scale-[0.99] transition-all text-slate-800 font-medium text-sm sm:text-base cursor-pointer disabled:opacity-60"
            >
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="w-5 h-5 shrink-0"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>{isSigningIn ? 'กำลังเชื่อมต่อ Google...' : 'Sign in with Google · เชื่อมต่อ Google Sheets'}</span>
            </button>

            {notice && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                {notice}
              </p>
            )}

            <p className="text-xs text-slate-500">
              แอปจะขอสิทธิ์เฉพาะการสร้างและแก้ไขไฟล์ Google Sheets สำหรับบอร์ดงานของคุณเท่านั้น
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 space-y-5 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">สิ่งที่จะใช้งานได้หลังเชื่อมต่อ</h2>

          <div className="space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <StickyNote className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">ไวท์บอร์ดกระดาษโพสต์อิท</h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  แปะงานเป็นโพสต์อิท เปลี่ยนสีได้ ดูรายละเอียดและระยะเวลา กดเสร็จสิ้นเพื่อเอาออกจากบอร์ด
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center shrink-0">
                <CalendarDays className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">ปฏิทินกำหนดส่ง &amp; เรียงลำดับงาน</h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  กดเลือกวันที่บนปฏิทินเพื่อดูงานที่ต้องส่ง และเรียงลำดับตามวันกำหนดส่งหรือวันที่สั่งได้ทันที
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">แจ้งเตือนผ่านไลน์ &amp; สรุปรายวัน/สัปดาห์</h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  แจ้งเตือนล่วงหน้า 7, 3, 2 และ 1 วันสุดท้ายก่อนกำหนดส่ง พร้อมระบบสรุปงานส่งเข้า LINE
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">ซิงค์ข้อมูลลง Google Sheets</h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  บันทึกข้อมูลงานทั้งหมดลงใน Google Sheets ของคุณโดยตรง เปิดดูและใช้งานข้ามมือถือได้
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
