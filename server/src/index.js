const http = require('http');
const express = require('express');
const cors = require('cors');
const QRCode = require('qrcode');
const authRoutes = require('./routes/authRoutes');
const lemonPaymentRoutes = require('./routes/lemonPaymentRoutes');
const { Server } = require('socket.io');
const { registerSocketHandlers } = require('./socket');
const { getPrivateHintQrItem } = require('./services/gameEngine');
require('dotenv').config();

const voiceRoutes = require('./routes/voiceRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { safeLoadContentCache, getContentCacheStats } = require('./data/contentCache');

const PORT = Number(process.env.PORT || 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || '*';

const app = express();

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf ? buf.toString('utf8') : '';
  }
}));
app.use('/api', authRoutes);
app.use('/api/payments/lemon', lemonPaymentRoutes);
app.use('/voice', voiceRoutes);
app.use('/admin', adminRoutes);

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function getPublicServerUrl(req) {
  return String(process.env.PUBLIC_SERVER_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
}

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    name: 'AL-MOKHBER server',
    time: new Date().toISOString(),
    content: getContentCacheStats()
  });
});

app.get('/hint-secret/:lobbyCode/:qrId', (req, res) => {
  const item = getPrivateHintQrItem(req.params.lobbyCode, req.params.qrId);

  if (!item) {
    return res.status(404).send(`
      <!doctype html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>الرابط غير متاح</title>
      </head>
      <body style="font-family:Arial;background:#081735;color:white;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:20px">
        <div>
          <h1>الرابط غير متاح</h1>
          <p>ربما انتهى السؤال أو تغيّر الروم.</p>
        </div>
      </body>
      </html>
    `);
  }

  return res.send(`
    <!doctype html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width,initial-scale=1" />
      <title>طرف الخيط - QR خاص</title>
    </head>
    <body style="margin:0;min-height:100vh;background:#081735;color:white;font-family:Arial,Tahoma,sans-serif;display:grid;place-items:center;text-align:center;padding:20px">
      <main style="width:min(520px,100%);background:#102A63;border:1px solid rgba(255,255,255,.18);border-radius:28px;padding:24px;box-shadow:0 18px 40px rgba(0,0,0,.28)">
        <div style="display:inline-block;background:#FF8A1F;color:#081735;border-radius:999px;padding:8px 16px;font-weight:900;margin-bottom:16px">
          ${escapeHtml(item.label)}
        </div>
        <p style="margin:0 0 12px;color:rgba(255,255,255,.72);font-weight:800">المعلومة الخاصة</p>
        <h1 style="font-size:34px;line-height:1.4;margin:0 0 16px">${escapeHtml(item.value)}</h1>
        <p style="margin:0;color:rgba(255,255,255,.72);font-weight:700">لا تعرضها لفريقك. ارجع ومثّل/لمّح حسب نوع التحدي.</p>
      </main>
    </body>
    </html>
  `);
});

app.get('/hint-qr/:lobbyCode/:qrId.png', async (req, res) => {
  const item = getPrivateHintQrItem(req.params.lobbyCode, req.params.qrId);

  if (!item) {
    return res.status(404).json({ ok: false, message: 'QR غير موجود.' });
  }

  const baseUrl = getPublicServerUrl(req);
  const secretUrl = `${baseUrl}/hint-secret/${encodeURIComponent(item.lobbyCode)}/${encodeURIComponent(item.qrId)}`;

  try {
    const dataUrl = await QRCode.toDataURL(secretUrl, {
      width: 420,
      margin: 1,
      errorCorrectionLevel: 'M'
    });

    const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    const buffer = Buffer.from(base64, 'base64');

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'no-store');
    return res.send(buffer);
  } catch (error) {
    console.error('[hint-qr] failed:', error);
    return res.status(500).json({ ok: false, message: 'تعذر توليد QR.' });
  }
});

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    message: 'AL-MOKHBER Socket.io server is running',
    health: '/health',
    admin: '/admin',
    content: getContentCacheStats()
  });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: CLIENT_ORIGIN, methods: ['GET', 'POST'] }
});

async function bootstrap() {
  const stats = await safeLoadContentCache();

  console.log('[content-cache] loaded', stats);

  registerSocketHandlers(io);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`AL-MOKHBER server running on http://localhost:${PORT}`);
  });
}

bootstrap().catch((error) => {
  console.error('[server] Failed to start:', error);
  process.exit(1);
});
