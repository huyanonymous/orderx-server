// Vercel Serverless Endpoint for Interactive Telegram Bot Webhook (reads Bot Token from DB configured in /admin!)
import { handleTelegramWebhook } from '../../lib/telegram.js';

async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') {
    res.statusCode = 200;
    return res.end(JSON.stringify({ ok: true, message: 'OrderX Telegram Webhook Ready' }));
  }
  try {
    const update = await readJson(req);
    await handleTelegramWebhook(update, req);
    res.statusCode = 200;
    return res.end(JSON.stringify({ ok: true }));
  } catch (err) {
    res.statusCode = 200;
    return res.end(JSON.stringify({ ok: false, error: err.message }));
  }
}
