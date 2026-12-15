// Vercel Cron Endpoint (every 5 minutes) — Syncs ThoSanSale tasks & broadcasts new tasks to Group Telegram!
import { syncThoSanSaleNow } from '../../lib/sync.js';

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const result = await syncThoSanSaleNow(req, false, false);
    res.statusCode = 200;
    return res.end(JSON.stringify({ ok: result.status === 'ok', ...result }));
  } catch (err) {
    res.statusCode = 500;
    return res.end(JSON.stringify({ ok: false, error: err.message }));
  }
}
