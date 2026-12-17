import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const LINE_ID_PATTERN = /^[UCR][0-9a-fA-F]{32}$/;

async function verifyGoogleToken(authHeader: string | undefined): Promise<{ email?: string; sub?: string } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return null;
  }
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as { email?: string; sub?: string };
    return data?.sub ? data : null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/line/status', (_req: Request, res: Response) => {
    const hasToken = Boolean(process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim());
    const hasDefaultTarget = Boolean(process.env.LINE_USER_ID?.trim());
    res.json({
      messagingApiConfigured: hasToken,
      defaultTargetConfigured: hasDefaultTarget,
    });
  });

  app.post('/api/line/send', async (req: Request, res: Response) => {
    const userInfo = await verifyGoogleToken(req.headers.authorization);
    if (!userInfo) {
      res.status(401).json({ error: 'กรุณาเชื่อมต่อบัญชี Google ก่อนส่งข้อความแจ้งเตือน' });
      return;
    }

    const channelToken = process.env.LINE_CHANNEL_ACCESS_TOKEN?.trim();
    if (!channelToken) {
      res.status(503).json({
        code: 'LINE_NOT_CONFIGURED',
        error: 'ยังไม่ได้ตั้งค่า LINE_CHANNEL_ACCESS_TOKEN ใน Secrets ของเซิร์ฟเวอร์',
      });
      return;
    }

    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage || rawMessage.length > 4000) {
      res.status(400).json({ error: 'ข้อความแจ้งเตือนต้องมีความยาวระหว่าง 1 ถึง 4,000 ตัวอักษร' });
      return;
    }

    const requestedTarget = typeof req.body?.targetId === 'string' ? req.body.targetId.trim() : '';
    const targetId = requestedTarget || process.env.LINE_USER_ID?.trim() || '';

    if (!targetId || !LINE_ID_PATTERN.test(targetId)) {
      res.status(400).json({
        code: 'MISSING_LINE_TARGET',
        error: 'กรุณาระบุ LINE User ID หรือ Group ID ให้ถูกต้อง (ขึ้นต้นด้วย U, C หรือ R ตามด้วย 32 ตัวอักษร)',
      });
      return;
    }

    try {
      const lineRes = await fetch('https://api.line.me/v2/bot/message/push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${channelToken}`,
        },
        body: JSON.stringify({
          to: targetId,
          messages: [
            {
              type: 'text',
              text: rawMessage,
            },
          ],
        }),
      });

      if (!lineRes.ok) {
        const errBody = await lineRes.text();
        console.error('LINE Messaging API error:', lineRes.status, errBody);
        res.status(502).json({
          error: 'ไม่สามารถส่งข้อความผ่าน LINE Messaging API ได้ กรุณาตรวจสอบ Token หรือ LINE ID',
        });
        return;
      }

      res.json({ success: true });
    } catch (error) {
      console.error('LINE send failure:', error);
      res.status(500).json({ error: 'เกิดข้อผิดพลาดในการเชื่อมต่อกับ LINE API' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
