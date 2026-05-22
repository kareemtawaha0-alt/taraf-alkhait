const express = require('express');

const router = express.Router();

const DAILY_API_BASE = 'https://api.daily.co/v1';

function createError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeLobbyCode(value) {
  const code = String(value || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);

  if (!/^[A-Z0-9]{6}$/.test(code)) {
    throw createError('كود الغرفة غير صالح.');
  }

  return code;
}

function sanitizeName(value) {
  const name = String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 30);

  if (name.length < 2) {
    throw createError('اسم اللاعب غير صالح.');
  }

  return name;
}

function getDailyConfig() {
  const domain = process.env.DAILY_DOMAIN;
  const apiKey = process.env.DAILY_API_KEY;

  if (!domain || !apiKey) {
    throw createError('إعدادات Daily غير موجودة في السيرفر.', 500);
  }

  return { domain, apiKey };
}

async function dailyRequest(path, options = {}) {
  const { apiKey } = getDailyConfig();

  const response = await fetch(`${DAILY_API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  const text = await response.text();
  let data = {};

  if (text) {
    try {
      data = JSON.parse(text);
    } catch (_) {
      data = { raw: text };
    }
  }

  if (!response.ok) {
    const message =
      data.info ||
      data.error ||
      data.message ||
      'حدث خطأ أثناء الاتصال بخدمة الصوت.';

    const error = createError(message, response.status);
    error.dailyResponse = data;
    throw error;
  }

  return data;
}

async function getOrCreateDailyRoom(roomName) {
  const { domain } = getDailyConfig();

  try {
    return await dailyRequest(`/rooms/${roomName}`);
  } catch (error) {
    if (error.statusCode !== 404) {
      throw error;
    }
  }

  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 8;

  return dailyRequest('/rooms', {
    method: 'POST',
    body: JSON.stringify({
      name: roomName,
      privacy: 'private',
      properties: {
        exp: expiresAt,
        enable_prejoin_ui: false,
        start_video_off: true,
        start_audio_off: true,
        enable_screenshare: false
      }
    })
  });
}

async function createMeetingToken(roomName, playerName) {
  const expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 8;

  const tokenResponse = await dailyRequest('/meeting-tokens', {
    method: 'POST',
    body: JSON.stringify({
      properties: {
        room_name: roomName,
        user_name: playerName,
        exp: expiresAt,
        start_video_off: true,
        start_audio_off: true,
        is_owner: false
      }
    })
  });

  return tokenResponse.token;
}

router.get('/token', async (req, res) => {
  try {
    const lobbyCode = normalizeLobbyCode(req.query.room || req.query.lobbyCode);
    const playerName = sanitizeName(req.query.name || req.query.nickname);

    const roomName = `taraf-${lobbyCode.toLowerCase()}`;
    const room = await getOrCreateDailyRoom(roomName);
    const token = await createMeetingToken(roomName, playerName);

    res.json({
      ok: true,
      provider: 'daily',
      roomName,
      roomUrl: room.url,
      token
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      ok: false,
      message: error.publicMessage || error.message || 'تعذر تجهيز غرفة الصوت.'
    });
  }
});

module.exports = router;