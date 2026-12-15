// OrderX Standalone Node.js Telegram Bot Runner (24/7 Long-Polling + Realtime Deal Sync!)
// Run with: npm run bot
// Reads Bot Token, Group Chat ID, Admin Chat ID & Sync settings automatically from Neon Postgres / Local JSON DB.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!(k in process.env)) process.env[k] = v;
  }
}

import { readState } from './lib/store.js';
import {
  fetchBotInfo,
  getTelegramConfig,
  handleTelegramWebhook,
  registerBotCommands,
} from './lib/telegram.js';
import { maybeAutoSync } from './lib/sync.js';

let offset = 0;
let activeToken = '';
let running = true;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function deleteWebhookForPolling(token) {
  try {
    await fetch(`https://api.telegram.org/bot${token}/deleteWebhook`, { method: 'POST' });
  } catch {}
}

async function pollLoop() {
  console.log('[OrderX Node.js Bot] Starting interactive Telegram Bot + Realtime Sync daemon...');
  while (running) {
    try {
      const state = await readState();
      const tg = getTelegramConfig(state.sync_settings);
      if (!tg.token) {
        await sleep(5000);
        continue;
      }

      if (tg.token !== activeToken) {
        activeToken = tg.token;
        const info = await fetchBotInfo(activeToken);
        await deleteWebhookForPolling(activeToken);
        await registerBotCommands(activeToken, tg.adminChatId);
        console.log(`[OrderX Node.js Bot] Connected as @${info.username} (${info.first_name}) — Long-polling ready!`);
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 35000);
      const res = await fetch(
        `https://api.telegram.org/bot${activeToken}/getUpdates?timeout=25&offset=${offset}&allowed_updates=${encodeURIComponent(JSON.stringify(['message', 'callback_query']))}`,
        { signal: controller.signal }
      );
      clearTimeout(timer);

      const data = await res.json().catch(() => ({ ok: false }));
      if (data.ok && Array.isArray(data.result)) {
        for (const upd of data.result) {
          offset = Math.max(offset, Number(upd.update_id || 0) + 1);
          await handleTelegramWebhook(upd, null).catch((e) => {
            console.error('[OrderX Bot] Update error:', e.message);
          });
        }
      } else if (!data.ok) {
        console.warn('[OrderX Bot] getUpdates warning:', data.description);
        await sleep(3000);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        console.error('[OrderX Bot] Loop error:', err.message);
      }
      await sleep(2500);
    }
  }
}

// Background realtime deal sync watcher (pushes new deals to Group automatically!)
setInterval(() => {
  maybeAutoSync(null, { maxWaitMs: 0 }).catch(() => {});
}, 15000);

process.on('SIGINT', () => { running = false; process.exit(0); });
process.on('SIGTERM', () => { running = false; process.exit(0); });

pollLoop();
