import { PostItColor, SpreadsheetInfo, TaskItem, TaskStatus } from '../types';

const DEFAULT_SPREADSHEET_NAME = 'บอร์ดบันทึกงาน - Task Whiteboard';
const DEFAULT_SHEET_TAB = 'Tasks';
const SPREADSHEET_STORAGE_KEY = 'thai_task_board_spreadsheet_id';

const SHEET_HEADERS = [
  'ID',
  'ชื่องาน',
  'รายละเอียด',
  'วันที่สั่ง',
  'วันที่กำหนดส่ง',
  'สถานะ',
  'สีโพสต์อิท',
  'วันที่สร้าง',
  'วันที่อัปเดต',
  'วันที่เสร็จสิ้น',
  'แจ้งเตือนแล้ว',
];

export class AuthExpiredError extends Error {
  constructor(message = 'สิทธิ์การเชื่อมต่อ Google หมดอายุ กรุณาเชื่อมต่อใหม่อีกครั้ง') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

async function googleFetch(url: string, accessToken: string, options: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new AuthExpiredError();
  }

  return res;
}

export function extractSpreadsheetIdFromInput(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) {
    return match[1];
  }
  return trimmed;
}

export function getSavedSpreadsheetId(): string | null {
  try {
    return localStorage.getItem(SPREADSHEET_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveSpreadsheetId(id: string) {
  try {
    localStorage.setItem(SPREADSHEET_STORAGE_KEY, id);
  } catch {
    // ignore storage failures
  }
}

export function clearSavedSpreadsheetId() {
  try {
    localStorage.removeItem(SPREADSHEET_STORAGE_KEY);
  } catch {
    // ignore
  }
}

async function fetchSpreadsheetMetadata(accessToken: string, spreadsheetId: string): Promise<SpreadsheetInfo | null> {
  const res = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=spreadsheetId,properties.title,sheets.properties`,
    accessToken
  );

  if (res.status === 404 || res.status === 403) {
    return null;
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`ไม่สามารถเปิด Google Sheets ได้ (${res.status}): ${text}`);
  }

  const data = (await res.json()) as {
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string; sheetId?: number } }>;
  };

  const sheets = data.sheets || [];
  const tasksTab = sheets.find((s) => s.properties?.title === DEFAULT_SHEET_TAB) || sheets[0];
  const sheetTitle = tasksTab?.properties?.title || DEFAULT_SHEET_TAB;

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || DEFAULT_SPREADSHEET_NAME,
    sheetTitle,
    url: `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
  };
}

async function findExistingDriveSpreadsheet(accessToken: string): Promise<string | null> {
  const query = encodeURIComponent(
    `name = '${DEFAULT_SPREADSHEET_NAME}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`
  );
  const res = await googleFetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc&pageSize=5`,
    accessToken
  );
  if (!res.ok) {
    return null;
  }
  const data = (await res.json()) as { files?: Array<{ id: string; name: string }> };
  return data.files?.[0]?.id || null;
}

async function createTaskSpreadsheet(accessToken: string): Promise<SpreadsheetInfo> {
  const res = await googleFetch('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: {
        title: DEFAULT_SPREADSHEET_NAME,
        locale: 'th_TH',
      },
      sheets: [
        {
          properties: {
            title: DEFAULT_SHEET_TAB,
            gridProperties: {
              frozenRowCount: 1,
            },
          },
        },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`ไม่สามารถสร้างไฟล์ Google Sheets ใหม่ได้: ${text}`);
  }

  const data = (await res.json()) as {
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const sheetTitle = data.sheets?.[0]?.properties?.title || DEFAULT_SHEET_TAB;
  const info: SpreadsheetInfo = {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || DEFAULT_SPREADSHEET_NAME,
    sheetTitle,
    url: `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
  };

  await ensureHeaderRow(accessToken, info.spreadsheetId, info.sheetTitle);
  return info;
}

async function ensureHeaderRow(accessToken: string, spreadsheetId: string, sheetTitle: string): Promise<void> {
  const encodedRange = encodeURIComponent(`'${sheetTitle}'!A1:K1`);
  const checkRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodedRange}`,
    accessToken
  );

  if (checkRes.ok) {
    const data = (await checkRes.json()) as { values?: string[][] };
    const firstRow = data.values?.[0] || [];
    if (firstRow.length >= 6 && firstRow[0] === 'ID' && firstRow[1] === 'ชื่องาน') {
      return;
    }
  }

  const updateRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodedRange}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: `'${sheetTitle}'!A1:K1`,
        majorDimension: 'ROWS',
        values: [SHEET_HEADERS],
      }),
    }
  );

  if (!updateRes.ok) {
    const text = await updateRes.text();
    throw new Error(`ไม่สามารถตั้งค่าหัวตารางใน Google Sheets ได้: ${text}`);
  }
}

export async function connectOrInitSpreadsheet(
  accessToken: string,
  explicitSpreadsheetId?: string
): Promise<SpreadsheetInfo> {
  if (explicitSpreadsheetId) {
    const info = await fetchSpreadsheetMetadata(accessToken, explicitSpreadsheetId);
    if (!info) {
      throw new Error('ไม่พบ Google Sheets ที่ระบุ หรือบัญชีนี้ไม่มีสิทธิ์เข้าถึงไฟล์ดังกล่าว');
    }
    await ensureHeaderRow(accessToken, info.spreadsheetId, info.sheetTitle);
    saveSpreadsheetId(info.spreadsheetId);
    return info;
  }

  const savedId = getSavedSpreadsheetId();
  if (savedId) {
    const savedInfo = await fetchSpreadsheetMetadata(accessToken, savedId);
    if (savedInfo) {
      await ensureHeaderRow(accessToken, savedInfo.spreadsheetId, savedInfo.sheetTitle);
      return savedInfo;
    }
  }

  const driveId = await findExistingDriveSpreadsheet(accessToken);
  if (driveId) {
    const existingInfo = await fetchSpreadsheetMetadata(accessToken, driveId);
    if (existingInfo) {
      await ensureHeaderRow(accessToken, existingInfo.spreadsheetId, existingInfo.sheetTitle);
      saveSpreadsheetId(existingInfo.spreadsheetId);
      return existingInfo;
    }
  }

  const created = await createTaskSpreadsheet(accessToken);
  saveSpreadsheetId(created.spreadsheetId);
  return created;
}

function parseStatus(raw: string | undefined): TaskStatus {
  if (raw === 'doing' || raw === 'กำลังทำ') return 'doing';
  if (raw === 'done' || raw === 'เสร็จสิ้น') return 'done';
  return 'todo';
}

function parseColor(raw: string | undefined): PostItColor {
  const valid: PostItColor[] = ['yellow', 'mint', 'sky', 'coral', 'lavender', 'peach'];
  if (raw && valid.includes(raw as PostItColor)) {
    return raw as PostItColor;
  }
  return 'yellow';
}

function parseMilestones(raw: string | undefined): number[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((x) => parseInt(x.trim(), 10))
    .filter((n) => !Number.isNaN(n));
}

export async function fetchTasksFromSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string
): Promise<TaskItem[]> {
  const encodedRange = encodeURIComponent(`'${sheetTitle}'!A2:K1000`);
  const res = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodedRange}`,
    accessToken
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`ไม่สามารถดึงข้อมูลจาก Google Sheets ได้: ${text}`);
  }

  const data = (await res.json()) as { values?: string[][] };
  const rows = data.values || [];

  return rows
    .filter((row) => row.some((cell) => cell && cell.trim() !== ''))
    .map((row, idx) => ({
      id: row[0]?.trim() || `task-${Date.now()}-${idx}`,
      title: row[1]?.trim() || 'งานไม่มีชื่อ',
      description: row[2] || '',
      orderDate: row[3]?.trim() || '',
      dueDate: row[4]?.trim() || '',
      status: parseStatus(row[5]?.trim()),
      color: parseColor(row[6]?.trim()),
      createdAt: row[7]?.trim() || new Date().toISOString(),
      updatedAt: row[8]?.trim() || new Date().toISOString(),
      completedAt: row[9]?.trim() || '',
      notifiedMilestones: parseMilestones(row[10]),
    }));
}

export async function syncTasksToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  tasks: TaskItem[]
): Promise<void> {
  const clearRange = encodeURIComponent(`'${sheetTitle}'!A2:K1000`);
  const clearRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${clearRange}:clear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({}),
    }
  );

  if (!clearRes.ok) {
    const text = await clearRes.text();
    throw new Error(`ไม่สามารถอัปเดตข้อมูลใน Google Sheets ได้: ${text}`);
  }

  if (tasks.length === 0) {
    return;
  }

  const rows = tasks.map((t) => [
    t.id,
    t.title,
    t.description,
    t.orderDate,
    t.dueDate,
    t.status,
    t.color,
    t.createdAt,
    t.updatedAt,
    t.completedAt || '',
    t.notifiedMilestones.join(','),
  ]);

  const writeRange = encodeURIComponent(`'${sheetTitle}'!A2:K${tasks.length + 1}`);
  const writeRes = await googleFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${writeRange}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: `'${sheetTitle}'!A2:K${tasks.length + 1}`,
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );

  if (!writeRes.ok) {
    const text = await writeRes.text();
    throw new Error(`ไม่สามารถบันทึกข้อมูลลง Google Sheets ได้: ${text}`);
  }
}
