// Unified OrderX v4 Serverless API Router
// Features: Instant Zero-Sync-Blocking /tasks, Live SSE Stream (/api/realtime/stream),
// Dynamic Business Settings (/api/admin/settings), 68+ Banks, Strict User/Admin Isolation, 2-Channel Node.js Bot
import { isValidBankName, VN_BANKS } from '../lib/banks.js';
import {
  clearSessionCookie,
  decryptSecret,
  encryptSecret,
  hashPassword,
  parseCookies,
  randomId,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from '../lib/crypto.js';
import {
  calcOrderFeeBreakdown,
  createDbSnapshot,
  exportFullDatabase,
  getDbDiagnostics,
  getDbProviderLabel,
  getDynamicRanks,
  getStorageMode,
  getSystemSettings,
  loadMediaFile,
  migrateFromExternalPostgres,
  mutateState,
  nextId,
  nowIso,
  readPgEventsSince,
  readState,
  restoreFromSnapshotId,
  restoreFullDatabase,
  saveMediaDataUrl,
  touchDbKeepalive,
} from '../lib/store.js';
import {
  addNotification,
  calcDaysActive,
  processBankRequestAction,
  processWithdrawalAction,
  reviewSubmissionAction,
} from '../lib/actions.js';
import {
  emitRealtime,
  getEventsSince,
  subscribeMemory,
} from '../lib/realtime.js';
import {
  detectPlatform,
  fetchLiveSlotStatus,
  getPublicCommunityLinks,
  maybeAutoSync,
  normalizeRequiredGroups,
  proxyAllowedImage,
  recalculateAllSyncedTaskPrices,
  sanitizeSyncSettings,
  syncThoSanSaleNow,
  testThoSanSaleConnection,
} from '../lib/sync.js';
import {
  checkPendingWebVerification,
  deleteTrackedTelegramMessages,
  dispatchTelegramEvent,
  fetchBotInfo,
  getPublicOrigin,
  getRequiredGroups,
  getTelegramConfig,
  handleTelegramWebhook,
  purgeGroupMessages,
  registerBotCommands,
  registerBotWebhook,
  sendAdminTelegramMessage,
  sendSupportReplyToUserTelegram,
  trackEntityTelegramMessages,
} from '../lib/telegram.js';

function json(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

function sanitizeSafeUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s.slice(0, 500);
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s.slice(0, 500);
  return '';
}

function sanitizeMediaUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('/api/media/') || s.startsWith('/assets/')) return s.slice(0, 500);
  if (/^https?:\/\/[^\s"'<>]+$/i.test(s)) return s.slice(0, 500);
  return '';
}

function sanitizeRichHtml(raw) {
  let html = String(raw || '').slice(0, 24000);
  html = html.replace(/<\s*(script|iframe|object|embed|style|form|input|button|textarea|select|meta|link|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  html = html.replace(/<\s*(script|iframe|object|embed|style|form|input|button|textarea|select|meta|link|base)[^>]*\/?>/gi, '');
  html = html.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  html = html.replace(/(href|src)\s*=\s*("|\')\s*(?:javascript|vbscript|data:(?!image\/))[^"']*\2/gi, '$1="#"');
  html = html.replace(/(href|src)\s*=\s*(?:javascript|vbscript):[^\s>]+/gi, '$1="#"');
  html = html.replace(/style\s*=\s*("([^"]*)"|'([^']*)')/gi, (_, _q, d1, d2) => {
    const rawStyle = d1 ?? d2 ?? '';
    const allowed = [];
    for (const part of rawStyle.split(';')) {
      const idx = part.indexOf(':');
      if (idx === -1) continue;
      const prop = part.slice(0, idx).trim().toLowerCase();
      const val = part.slice(idx + 1).trim();
      if (!val || /url\s*\(|expression|import|javascript/i.test(val)) continue;
      if (['color', 'background-color', 'font-size', 'font-weight', 'font-style', 'text-decoration', 'text-align'].includes(prop)) {
        allowed.push(`${prop}:${val.replace(/["'<>]/g, '')}`);
      }
    }
    return allowed.length ? `style="${allowed.join(';')}"` : '';
  });
  return html.trim();
}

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

function sanitizeUser(u) {
  if (!u) return null;
  const copy = { ...u };
  delete copy.password_hash;
  delete copy.telegram_verify_token;
  delete copy.telegram_chat_id;
  delete copy.telegram_pending_chat_id;
  delete copy.telegram_pending_username;
  delete copy.telegram_pending_full_name;
  copy.balance = Number(copy.balance || 0);
  copy.total_task_earnings = Number(copy.total_task_earnings || 0);
  copy.total_referral_bonuses = Number(copy.total_referral_bonuses || 0);
  copy.completed_tasks_count = Number(copy.completed_tasks_count || 0);
  copy.days_active = calcDaysActive(copy.created_at);
  copy.has_bank_info = Boolean(String(copy.bank_name || '').trim() && String(copy.bank_account_number || '').trim() && String(copy.bank_account_holder_name || '').trim());
  copy.telegram_verified = Boolean(u.telegram_verified);
  copy.telegram_username = String(u.telegram_username || '');
  copy.telegram_full_name = String(u.telegram_full_name || '');
  copy.telegram_verified_at = u.telegram_verified_at || null;
  copy.has_telegram_chat = Boolean(u.telegram_chat_id);
  return copy;
}

function isTelegramVerifyRequiredForUser(state, user) {
  if (!user || user.role === 'admin') return false;
  if (user.telegram_verified) return false;
  if (state.sync_settings?.require_telegram_verify === false) return false;
  const pub = getPublicCommunityLinks(state.sync_settings);
  return Boolean(pub.bot_ready);
}

function getCurrentUser(state, req) {
  const cookies = parseCookies(req);
  const decoded = verifySessionToken(cookies.orderx_session);
  if (!decoded) return null;
  const u = (state.users || []).find((x) => Number(x.id) === Number(decoded.uid) && x.is_active !== false);
  return u || null;
}

function formatTaskForClient(t, accSet = new Set(), subSet = new Set(), isAdmin = false, sys = null) {
  const effective = t.local_price_override != null ? Number(t.local_price_override) : Number(t.effective_target_price || 0);
  const rawMin = Number(t.earning_min || 0);
  const rawMax = Number(t.earning_max || 0);
  const netMin = sys ? calcOrderFeeBreakdown(rawMin, sys).net_earning : rawMin;
  const netMax = sys ? calcOrderFeeBreakdown(rawMax, sys).net_earning : rawMax;
  const imgs = (t.template_images || []).map((img) => ({
    ...img,
    proxy_url: img?.url && String(img.url).includes('thosansale.com') ? `/api/media-proxy?url=${encodeURIComponent(img.url)}` : (img?.url || ''),
  }));
  const cleanImgs = isAdmin ? imgs : imgs.map((im) => ({
    id: im.id,
    caption: im.caption || '',
    proxy_url: im.proxy_url,
  }));

  const base = {
    id: Number(t.id),
    title: t.title,
    description: t.description || '',
    platform: t.platform || 'tiktok',
    group_name: t.group_name || '',
    address_name: t.address_name || '',
    address_detail: t.address_detail || '',
    effective_target_price: effective,
    bonus: Number(t.bonus || 0),
    earning_min: netMin,
    earning_max: netMax,
    gross_earning_min: rawMin,
    gross_earning_max: rawMax,
    max_submissions: t.max_submissions != null ? Number(t.max_submissions) : null,
    remaining_submissions: t.remaining_submissions != null ? Number(t.remaining_submissions) : null,
    status: t.status || 'active',
    is_priority: Boolean(t.is_priority),
    tags: t.tags || [],
    order_items: t.order_items || [],
    template_images: cleanImgs,
    instruction_video: t.instruction_video || null,
    is_accepted: accSet.has(Number(t.id)),
    has_submission: subSet.has(Number(t.id)),
    created_at: t.created_at || '',
  };

  if (isAdmin) {
    base.external_source = t.external_source || 'orderx';
    base.external_task_id = t.external_task_id != null ? Number(t.external_task_id) : null;
    base.base_target_price = Number(t.base_target_price || effective);
    base.local_price_override = t.local_price_override != null ? Number(t.local_price_override) : null;
    base.last_synced_at = t.last_synced_at || null;
  }

  return base;
}

function getVisibleTasks(state, userId, isAdmin = false) {
  const cfg = state.sync_settings || {};
  const sys = getSystemSettings(state);
  const rows = (state.tasks || []).filter((t) => {
    if (!t || t.external_source === 'demo') return false;
    if (t.status !== 'active') return false;
    if (t.remaining_submissions != null && Number(t.remaining_submissions) <= 0) return false;
    return true;
  });
  rows.sort((a, b) => (b.is_priority ? 1 : 0) - (a.is_priority ? 1 : 0) || b.id - a.id);

  const accSet = new Set((state.task_acceptances || []).filter((a) => Number(a.user_id) === Number(userId)).map((a) => Number(a.task_id)));
  const subSet = new Set((state.submissions || []).filter((s) => Number(s.user_id) === Number(userId) && !s.is_deleted).map((s) => Number(s.task_id)));
  const latestEventId = (state.realtime_events || []).reduce((m, e) => Math.max(m, Number(e.id || 0)), 0);

  const payload = {
    tasks: rows.map((r) => formatTaskForClient(r, accSet, subSet, isAdmin, sys)),
    latest_event_id: latestEventId,
    community: getPublicCommunityLinks(cfg),
  };

  if (isAdmin) {
    const safeSync = sanitizeSyncSettings(cfg);
    payload.sync = {
      enabled: safeSync.enabled,
      connected: safeSync.is_ready,
      status: safeSync.last_sync_status,
      message: safeSync.last_sync_message,
      last_sync_at: safeSync.last_sync_at,
      last_latency_ms: safeSync.last_latency_ms,
      live_synced_count: (state.tasks || []).filter((t) => t.external_source === 'thosansale' && t.status === 'active').length,
    };
  }

  return payload;
}

export default async function handler(req, res) {
  const parsedUrl = new URL(req.url, 'http://localhost');
  let routePath = parsedUrl.searchParams.get('path') || parsedUrl.pathname.replace(/^\/api\/?/, '');
  routePath = '/' + routePath.replace(/^\/+|\/+$/g, '');
  const method = String(req.method || 'GET').toUpperCase();

  try {
    // ==================== MEDIA SERVING (DB + CDN PROXY) ====================
    if (routePath.startsWith('/media/') && method === 'GET') {
      const id = routePath.slice('/media/'.length);
      const file = await loadMediaFile(id);
      if (!file) { res.statusCode = 404; return res.end('Not found'); }
      res.statusCode = 200;
      res.setHeader('Content-Type', file.mime);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.end(file.buffer);
    }

    if (routePath === '/media-proxy' && method === 'GET') {
      const imgUrl = parsedUrl.searchParams.get('url') || '';
      try {
        const img = await proxyAllowedImage(imgUrl);
        res.statusCode = 200;
        res.setHeader('Content-Type', img.mime);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.end(img.buffer);
      } catch {
        res.statusCode = 404;
        return res.end('Image error');
      }
    }

    // ==================== HEALTH & KEEP-ALIVE ====================
    if (routePath === '/health' && method === 'GET') {
      const ka = await touchDbKeepalive();
      return json(res, 200, {
        ok: true,
        storage_mode: getStorageMode(),
        provider: getDbProviderLabel(),
        updated_at: ka.updated_at || null,
      });
    }

    // ==================== PUBLIC WEBHOOK & CRON (BEFORE AUTH GUARD!) ====================
    if (routePath === '/telegram/webhook') {
      if (method !== 'POST') {
        return json(res, 200, { ok: true, message: 'OrderX Telegram Bot Webhook Ready' });
      }
      try {
        const update = await readJson(req);
        const result = await handleTelegramWebhook(update, req);
        return json(res, 200, { ok: true, handled: Boolean(result) });
      } catch (err) {
        console.error('[Telegram Webhook Error]', err);
        return json(res, 200, { ok: false, error: err.message });
      }
    }

    if (routePath === '/cron/sync') {
      try {
        const keepalive = await touchDbKeepalive();
        const result = await syncThoSanSaleNow(req, false, false);
        return json(res, 200, { ok: true, keepalive, sync_ok: result.status === 'ok', ...result });
      } catch (err) {
        return json(res, 500, { ok: false, error: err.message });
      }
    }

    // ==================== PUBLIC OVERVIEW & CONFIG ====================
    if (routePath === '/public/overview' && method === 'GET') {
      const state = await readState();
      const visible = getVisibleTasks(state, 0, false);
      const links = getPublicCommunityLinks(state.sync_settings);
      const sys = getSystemSettings(state);
      return json(res, 200, {
        active_count: visible.tasks.length,
        bank_count: VN_BANKS.length,
        preview_tasks: visible.tasks.slice(0, 5),
        banks: VN_BANKS,
        ranks: getDynamicRanks(state),
        settings: sys,
        telegram_bot_url: links.telegram_bot_url,
        zalo_group_url: links.zalo_group_url,
        me: sanitizeUser(getCurrentUser(state, req)),
      });
    }

    // ==================== AUTHENTICATION (CLASSIC PASSWORD ONLY) ====================
    if (routePath === '/auth/register' && method === 'POST') {
      const d = await readJson(req);
      const username = String(d.username || '').trim();
      const email = String(d.email || '').trim().toLowerCase();
      const password = String(d.password || '');
      const confirm = String(d.confirm_password || '');
      const zaloPhone = String(d.zalo_phone || '').trim();
      const role = 'user';
      const refCode = String(d.referrer_code || '').trim().toUpperCase();

      if (!/^[a-zA-Z0-9_]{3,32}$/.test(username)) return json(res, 422, { error: 'Tên đăng nhập gồm 3–32 ký tự viết liền, không dấu' });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 422, { error: 'Địa chỉ email không hợp lệ' });
      if (password.length < 6) return json(res, 422, { error: 'Mật khẩu tối thiểu 6 ký tự' });
      if (password !== confirm) return json(res, 422, { error: 'Mật khẩu xác nhận chưa khớp' });

      let tgState = null;
      const created = await mutateState((state) => {
        const sys = getSystemSettings(state);
        if (!sys.registration_enabled) throw new Error('Hệ thống hiện tạm khóa đăng ký tài khoản mới');
        if (state.users.some((u) => u.username.toLowerCase() === username.toLowerCase() || u.email.toLowerCase() === email)) {
          throw new Error('Tên đăng nhập hoặc Email đã tồn tại');
        }
        let referredById = null;
        if (refCode) {
          const refUser = state.users.find((u) => String(u.referral_code || '').toUpperCase() === refCode);
          if (!refUser) throw new Error('Mã giới thiệu không tồn tại');
          referredById = refUser.id;
        }
        const id = nextId(state, 'users');
        const myRef = (username.replace(/[^a-zA-Z0-9]/g, '').slice(0, 5).toUpperCase() || 'OX') + randomId(2).toUpperCase();
        const user = {
          id, username, email, password_hash: hashPassword(password),
          role, rank: role === 'team_leader' ? 'team_leader' : 'none',
          balance: 0, total_task_earnings: 0, total_referral_bonuses: 0, completed_tasks_count: 0,
          referral_code: myRef, referred_by_id: referredById, referral_activated: 0,
          zalo_name: username, zalo_phone: zaloPhone,
          bank_name: '', bank_account_number: '', bank_account_holder_name: '', bank_branch: '',
          telegram_verified: false, telegram_chat_id: '', telegram_username: '', telegram_full_name: '',
          telegram_verified_at: null, telegram_verify_token: randomId(8),
          is_active: true, created_at: nowIso(),
        };
        state.users.push(user);
        addNotification(state, id, 'Chào mừng gia nhập OrderX', 'Hoàn tất xác thực Bot Telegram và liên kết ngân hàng để bắt đầu nhận kèo.', 'success', '/profile/bank-info');
        emitRealtime(state, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'users', id } });
        tgState = state;
        return user;
      });

      if (tgState) await dispatchTelegramEvent(tgState, 'new_user', { username, role, zalo_phone: zaloPhone }, req, false).catch(() => {});
      setSessionCookie(res, signSessionToken({ uid: created.id, role: created.role }), req);
      const needTgVerify = tgState ? isTelegramVerifyRequiredForUser(tgState, created) : false;
      return json(res, 201, {
        message: needTgVerify ? 'Tạo tài khoản thành công — vui lòng xác thực Bot Telegram để mở khóa' : 'Tạo tài khoản thành công',
        user: sanitizeUser(created),
        require_telegram_verify: needTgVerify,
        redirect: needTgVerify ? '/verify-telegram' : '/tasks',
      });
    }

    if (routePath === '/auth/login' && method === 'POST') {
      const d = await readJson(req);
      const iden = String(d.username || d.identifier || '').trim().toLowerCase();
      const pw = String(d.password || '');
      const state = await readState();
      const user = (state.users || []).find((u) =>
        u.is_active !== false && (u.username.toLowerCase() === iden || u.email.toLowerCase() === iden || String(u.zalo_phone || '').trim() === iden)
      );
      if (!user || !verifyPassword(pw, user.password_hash)) {
        return json(res, 401, { error: 'Tài khoản hoặc mật khẩu không chính xác' });
      }
      setSessionCookie(res, signSessionToken({ uid: user.id, role: user.role }), req);
      const needTgVerify = isTelegramVerifyRequiredForUser(state, user);
      return json(res, 200, {
        message: 'Đăng nhập thành công',
        user: sanitizeUser(user),
        require_telegram_verify: needTgVerify,
        redirect: user.role === 'admin' ? '/admin' : (needTgVerify ? '/verify-telegram' : '/tasks'),
      });
    }

    if (routePath === '/auth/logout' && method === 'POST') {
      clearSessionCookie(res);
      return json(res, 200, { message: 'Đã đăng xuất', redirect: '/login' });
    }

    if (routePath === '/auth/me' && method === 'GET') {
      const state = await readState();
      const meUser = getCurrentUser(state, req);
      if (!meUser) {
        return json(res, 200, {
          authenticated: false,
          user: null,
          settings: getSystemSettings(state),
          community: getPublicCommunityLinks(state.sync_settings),
        });
      }
      const mePayload = {
        authenticated: true,
        user: sanitizeUser(meUser),
        require_telegram_verify: isTelegramVerifyRequiredForUser(state, meUser),
        banks: VN_BANKS,
        ranks: getDynamicRanks(state),
        settings: getSystemSettings(state),
        community: getPublicCommunityLinks(state.sync_settings),
        latest_event_id: (state.realtime_events || []).reduce((m, e) => Math.max(m, Number(e.id || 0)), 0),
      };
      if (meUser.role === 'admin') mePayload.sync = sanitizeSyncSettings(state.sync_settings);
      return json(res, 200, mePayload);
    }

    // ==================== ULTRA-LOW-BANDWIDTH SSE REALTIME STREAM (0 FULL-STATE SELECTS!) ====================
    if (routePath === '/realtime/stream' && method === 'GET') {
      const cookies = parseCookies(req);
      const decoded = verifySessionToken(cookies.orderx_session);
      if (!decoded || !decoded.uid) return json(res, 401, { error: 'Vui lòng đăng nhập để tiếp tục' });
      const sseUid = Number(decoded.uid);
      const sseRole = String(decoded.role || 'user');

      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');

      let cursor = Math.max(0, Number(parsedUrl.searchParams.get('since') || req.headers['last-event-id'] || 0));
      let closed = false;
      const sendSse = (eventName, data, id = null) => {
        if (closed || res.writableEnded) return;
        let frame = '';
        if (id != null) frame += `id: ${id}\n`;
        frame += `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
        try { res.write(frame); } catch { closed = true; }
      };

      res.write('retry: 4000\n\n');

      // Non-blocking background sync (internally throttled >= 45s & zero DB write when unchanged!)
      maybeAutoSync(req, { maxWaitMs: 0 }).catch(() => {});

      const isPg = getStorageMode() === 'postgres';
      try {
        const initBatch = isPg
          ? await readPgEventsSince(cursor, sseUid, sseRole)
          : getEventsSince(await readState(), cursor, sseUid, sseRole);
        cursor = initBatch.latestId;
        sendSse('hello', { transport: 'sse', latest_id: cursor });
        for (const evt of initBatch.events) {
          sendSse('orderx', evt, evt.id);
        }
      } catch {
        sendSse('hello', { transport: 'sse', latest_id: cursor });
      }

      const unsub = subscribeMemory(sseUid, sseRole, (evt) => {
        if (Number(evt.id) > cursor) {
          cursor = Number(evt.id);
          sendSse('orderx', evt, evt.id);
        }
      });

      // Lightweight delta-only events check every 4.5s (0 rows = ~60 bytes vs ~500KB full JSONB!)
      let ticks = 0;
      const timer = setInterval(async () => {
        if (closed || res.writableEnded) return;
        ticks++;
        try {
          if (isPg) {
            const batch = await readPgEventsSince(cursor, sseUid, sseRole);
            if (batch.events.length > 0) {
              cursor = batch.latestId;
              for (const evt of batch.events) sendSse('orderx', evt, evt.id);
            } else {
              res.write(': ping\n\n');
            }
          } else {
            res.write(': ping\n\n');
          }
        } catch {}
        if (ticks >= 4) {
          clearInterval(timer);
          unsub();
          if (!res.writableEnded) res.end();
        }
      }, 4500);

      req.on('close', () => {
        closed = true;
        clearInterval(timer);
        unsub();
      });
      return;
    }

    // ==================== AUTH GUARD FOR ALL REMAINING ROUTES ====================
    const state = await readState();
    const user = getCurrentUser(state, req);
    if (!user) return json(res, 401, { error: 'Vui lòng đăng nhập để tiếp tục' });
    const isAdmin = user.role === 'admin';

    // ==================== USER TELEGRAM VERIFICATION ENDPOINTS (BEFORE VERIFY GUARD!) ====================
    if (routePath === '/telegram/verify-info' && method === 'GET') {
      const tgCfg = getTelegramConfig(state.sync_settings);
      let pub = getPublicCommunityLinks(state.sync_settings);
      let botUsername = pub.telegram_bot_username || '';
      let verifyToken = String(user.telegram_verify_token || '').trim();

      if (!botUsername && tgCfg.token) {
        try {
          const info = await fetchBotInfo(tgCfg.token);
          if (info?.username) botUsername = String(info.username).trim();
        } catch {}
      }

      if ((!user.telegram_verified && !verifyToken) || (botUsername && !state.sync_settings?.telegram_bot_username)) {
        const nextTok = verifyToken || randomId(8);
        await mutateState((st) => {
          const u = st.users.find((x) => Number(x.id) === Number(user.id));
          if (u && !u.telegram_verified && !u.telegram_verify_token) {
            u.telegram_verify_token = nextTok;
          }
          if (botUsername && st.sync_settings && !st.sync_settings.telegram_bot_username) {
            st.sync_settings.telegram_bot_username = botUsername;
          }
        });
        verifyToken = nextTok;
      }

      const fresh = await readState();
      const freshUser = fresh.users.find((x) => Number(x.id) === Number(user.id)) || user;
      pub = getPublicCommunityLinks(fresh.sync_settings);
      const resolvedBot = botUsername || pub.telegram_bot_username || '';
      const verifyCode = verifyToken ? `verify_${verifyToken}` : '';
      const deepLink = (resolvedBot && verifyCode) ? `https://t.me/${resolvedBot}?start=${encodeURIComponent(verifyCode)}` : '';

      return json(res, 200, {
        required: isTelegramVerifyRequiredForUser(fresh, freshUser),
        telegram_verified: Boolean(freshUser.telegram_verified),
        telegram_username: freshUser.telegram_username || '',
        telegram_full_name: freshUser.telegram_full_name || '',
        bot_ready: Boolean(tgCfg.token && resolvedBot),
        bot_username: resolvedBot,
        verify_code: verifyCode,
        deep_link: deepLink,
        required_groups: pub.required_telegram_groups || [],
        user: sanitizeUser(freshUser),
      });
    }

    if (routePath === '/telegram/verify-recheck' && method === 'POST') {
      const result = await checkPendingWebVerification(user.id, req);
      return json(res, 200, {
        verified: Boolean(result.verified),
        reason: result.reason || '',
        missing_groups: result.missing_groups || [],
        user: result.user ? sanitizeUser(result.user) : sanitizeUser(user),
      });
    }

    // Allow lightweight realtime poll even on the verification screen
    if (routePath !== '/realtime/poll' && isTelegramVerifyRequiredForUser(state, user)) {
      return json(res, 403, {
        error: 'Vui lòng xác thực tài khoản qua Bot Telegram trước khi sử dụng OrderX',
        code: 'TELEGRAM_VERIFY_REQUIRED',
      });
    }

    // ==================== PROFILE & BANK INFO ====================
    if (routePath === '/profile/update' && method === 'POST') {
      const d = await readJson(req);
      const field = String(d.field || '');
      const val = String(d.value || '').trim();
      const updated = await mutateState((st) => {
        const u = st.users.find((x) => x.id === user.id);
        if (field === 'referral_code') {
          const code = val.toUpperCase();
          if (!/^[A-Z0-9]{4,20}$/.test(code)) throw new Error('Mã giới thiệu gồm 4–20 ký tự chữ in hoa và số');
          if (st.users.some((x) => x.id !== u.id && String(x.referral_code).toUpperCase() === code)) throw new Error('Mã giới thiệu đã có người dùng');
          u.referral_code = code;
        } else if (field === 'zalo_name') {
          if (val.length < 2) throw new Error('Tên Zalo tối thiểu 2 ký tự');
          u.zalo_name = val;
        } else if (field === 'zalo_phone') {
          if (!/^[0-9+\s]{9,15}$/.test(val)) throw new Error('Số điện thoại Zalo không hợp lệ');
          u.zalo_phone = val;
        } else {
          throw new Error('Trường cập nhật không hợp lệ');
        }
        return u;
      });
      return json(res, 200, { message: 'Đã cập nhật hồ sơ', user: sanitizeUser(updated) });
    }

    if (routePath === '/profile/change-password' && method === 'POST') {
      const d = await readJson(req);
      if (!verifyPassword(String(d.current_password || ''), user.password_hash)) return json(res, 422, { error: 'Mật khẩu hiện tại không đúng' });
      if (String(d.new_password || '').length < 6) return json(res, 422, { error: 'Mật khẩu mới tối thiểu 6 ký tự' });
      await mutateState((st) => {
        const u = st.users.find((x) => x.id === user.id);
        u.password_hash = hashPassword(String(d.new_password));
      });
      return json(res, 200, { message: 'Đổi mật khẩu thành công' });
    }

    if (routePath === '/profile/bank-requests' && method === 'GET') {
      const reqs = (state.payment_info_requests || []).filter((r) => Number(r.user_id) === Number(user.id)).sort((a, b) => b.id - a.id);
      return json(res, 200, { current_bank: sanitizeUser(user), requests: reqs, banks: VN_BANKS });
    }

    if (routePath === '/profile/bank-requests' && method === 'POST') {
      const d = await readJson(req);
      const holder = String(d.requested_account_holder_name || '').trim().toUpperCase();
      const acc = String(d.requested_account_number || '').replace(/\s+/g, '');
      const bank = String(d.requested_bank_name || '').trim();
      const branch = String(d.requested_bank_branch || '').trim();
      if (holder.length < 3) return json(res, 422, { error: 'Chủ tài khoản phải viết IN HOA không dấu (tối thiểu 3 ký tự)' });
      if (!/^[0-9]{6,20}$/.test(acc)) return json(res, 422, { error: 'Số tài khoản chỉ gồm 6–20 chữ số' });
      if (!isValidBankName(bank)) return json(res, 422, { error: 'Vui lòng chọn ngân hàng hợp lệ trong danh sách' });
      if (branch.length < 2) return json(res, 422, { error: 'Vui lòng nhập tên chi nhánh' });

      let tgState = null;
      const reqItem = await mutateState((st) => {
        if (st.payment_info_requests.some((r) => r.user_id === user.id && r.status === 'pending')) {
          throw new Error('Bạn đang có một yêu cầu đổi ngân hàng đang chờ duyệt');
        }
        const item = {
          id: nextId(st, 'bankReqs'), user_id: user.id,
          requested_account_holder_name: holder, requested_account_number: acc,
          requested_bank_name: bank, requested_bank_branch: branch,
          status: 'pending', admin_notes: '', processed_at: null, created_at: nowIso(),
        };
        st.payment_info_requests.push(item);
        emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'banks', id: item.id } });
        tgState = st;
        return item;
      });
      if (tgState) {
        const tgRes = await dispatchTelegramEvent(
          tgState, 'new_bank_request',
          { request_id: reqItem.id, username: user.username, bank_name: bank, account_number: acc, holder_name: holder, branch },
          req, false
        ).catch(() => null);
        if (tgRes?.sent_messages?.length) {
          await trackEntityTelegramMessages('payment_info_requests', reqItem.id, tgRes.sent_messages);
        }
      }
      return json(res, 201, { message: 'Đã gửi yêu cầu xác minh ngân hàng', request: reqItem });
    }

    // ==================== TASKS (INSTANT ZERO-BLOCKING READ!) ====================
    if (routePath === '/tasks' && method === 'GET') {
      // NEVER block tab switches on upstream sync — background worker / WS / SSE handles sync!
      return json(res, 200, getVisibleTasks(state, user.id, isAdmin));
    }

    const mTaskDetail = routePath.match(/^\/tasks\/(\d+)$/);
    if (mTaskDetail && method === 'GET') {
      const id = Number(mTaskDetail[1]);
      const t = (state.tasks || []).find((x) => Number(x.id) === id && x.external_source !== 'demo' && x.status !== 'hidden');
      if (!t) return json(res, 404, { error: 'Nhiệm vụ không tồn tại hoặc đã kết thúc' });
      const accSet = new Set((state.task_acceptances || []).filter((a) => a.user_id === user.id).map((a) => Number(a.task_id)));
      const subSet = new Set((state.submissions || []).filter((s) => s.user_id === user.id && !s.is_deleted).map((s) => Number(s.task_id)));
      return json(res, 200, { task: formatTaskForClient(t, accSet, subSet, isAdmin, getSystemSettings(state)) });
    }

    const mTaskAccept = routePath.match(/^\/tasks\/(\d+)\/accept$/);
    if (mTaskAccept && method === 'POST') {
      const id = Number(mTaskAccept[1]);
      await mutateState((st) => {
        const t = st.tasks.find((x) => Number(x.id) === id && x.external_source !== 'demo' && x.status === 'active' && (x.remaining_submissions == null || Number(x.remaining_submissions) > 0));
        if (!t) throw new Error('Nhiệm vụ đã hết slot hoặc không còn khả dụng');
        if (!st.task_acceptances.some((a) => a.user_id === user.id && a.task_id === id)) {
          st.task_acceptances.push({ user_id: user.id, task_id: id, accepted_at: nowIso() });
        }
      });
      return json(res, 200, { message: 'Đã nhận nhiệm vụ', task_id: id, is_accepted: true });
    }

    const mTaskSlots = routePath.match(/^\/tasks\/(\d+)\/slot-status$/);
    if (mTaskSlots && method === 'GET') {
      const id = Number(mTaskSlots[1]);
      const t = (state.tasks || []).find((x) => Number(x.id) === id);
      if (!t) return json(res, 404, { status: 'inactive', remaining_submissions: 0, is_available: false });
      const live = await fetchLiveSlotStatus(t);
      if (live) return json(res, 200, live);
      const avail = t.status === 'active' && (t.remaining_submissions == null || t.remaining_submissions > 0);
      return json(res, 200, { status: t.status, remaining_submissions: t.remaining_submissions, is_available: avail });
    }

    if (routePath === '/realtime/poll' && method === 'GET') {
      const freshUser = state.users.find((u) => u.id === user.id) || user;
      const since = Math.max(0, Number(parsedUrl.searchParams.get('since') || 0));
      const { latestId, events } = getEventsSince(state, since, user.id, user.role);
      const unreadNotif = (state.notifications || []).filter((n) => n.user_id === user.id && !n.is_read).length;
      const userRoom = (state.support_rooms || []).find((r) => r.user_id === user.id);
      const unreadChat = userRoom
        ? (state.support_messages || []).filter((m) => m.room_id === userRoom.id && m.sender_role === 'admin' && !m.is_read_by_user).length
        : 0;
      return json(res, 200, {
        latest_event_id: latestId,
        events,
        unread_notifications: unreadNotif,
        unread_support: unreadChat,
        user_balance: Number(freshUser.balance || 0),
        community: getPublicCommunityLinks(state.sync_settings),
        ...(isAdmin ? { sync: sanitizeSyncSettings(state.sync_settings) } : {}),
      });
    }

    // ==================== SUBMISSIONS ====================
    if (routePath === '/submissions' && method === 'POST') {
      const d = await readJson(req);
      const taskId = Number(d.task_id || 0);
      const purchasePrice = Number(d.purchase_price || 0);
      const orderCode = String(d.order_code || '').trim();
      const userNote = String(d.user_note || '').trim();
      const imgDataUrls = Array.isArray(d.images) ? d.images : [];

      if (!orderCode) return json(res, 422, { error: 'Vui lòng nhập mã đơn hàng' });
      if (purchasePrice <= 0) return json(res, 422, { error: 'Giá mua phải lớn hơn 0 ₫' });
      if (imgDataUrls.length === 0) return json(res, 422, { error: 'Vui lòng tải lên ít nhất 1 ảnh bằng chứng đơn hàng' });
      if (imgDataUrls.length > 10) return json(res, 422, { error: 'Tối đa 10 ảnh mỗi đơn hàng' });

      const savedUrls = [];
      for (const du of imgDataUrls) savedUrls.push(await saveMediaDataUrl(du));

      let tgState = null;
      let tgPayload = null;
      const sub = await mutateState((st) => {
        const task = st.tasks.find((t) => Number(t.id) === taskId && t.external_source !== 'demo' && t.status === 'active');
        if (!task) throw new Error('Nhiệm vụ không tồn tại hoặc đã kết thúc');
        if (st.submissions.some((s) => !s.is_deleted && s.status !== 'rejected' && s.order_code.toLowerCase() === orderCode.toLowerCase())) {
          throw new Error('Mã đơn hàng này đã được nộp trên hệ thống');
        }
        const sys = getSystemSettings(st);
        const targetPrice = task.local_price_override != null ? Number(task.local_price_override) : Number(task.effective_target_price || 0);
        const baseTargetPrice = Number(task.base_target_price ?? targetPrice);
        const bonus = Number(task.bonus || 0);
        const gross = (targetPrice - purchasePrice) + bonus;
        const feeCalc = calcOrderFeeBreakdown(gross, sys);
        const est = feeCalc.net_earning;
        const adminProfit = Math.max(0, feeCalc.platform_fee + (baseTargetPrice - targetPrice));

        if (!st.task_acceptances.some((a) => a.user_id === user.id && a.task_id === taskId)) {
          st.task_acceptances.push({ user_id: user.id, task_id: taskId, accepted_at: nowIso() });
        }

        const item = {
          id: nextId(st, 'submissions'), user_id: user.id, task_id: taskId,
          task_title_snapshot: task.title, platform_snapshot: task.platform || 'tiktok',
          base_target_price_snapshot: baseTargetPrice,
          target_price_snapshot: targetPrice, bonus_snapshot: bonus, purchase_price: purchasePrice,
          gross_earning: feeCalc.gross_earning,
          platform_fee: feeCalc.platform_fee,
          platform_fee_percent_snapshot: feeCalc.fee_percent,
          platform_fee_fixed_snapshot: feeCalc.fee_fixed,
          admin_profit_snapshot: adminProfit,
          estimated_earning: est, final_earning: 0, order_code: orderCode, tracking_code: '',
          user_note: userNote, proof_images: savedUrls, delivery_images: [], delivery_date: '', shipper_name: '',
          status: 'pending', is_admin_approved: false, admin_note: '', admin_reviewed_at: null,
          can_resubmit: false, parent_submission_id: null, resubmitted_submission_id: null, is_deleted: false, created_at: nowIso(),
        };
        st.submissions.push(item);

        if (task.external_source !== 'thosansale' && task.remaining_submissions != null && task.remaining_submissions > 0) {
          task.remaining_submissions = Math.max(0, task.remaining_submissions - 1);
          if (task.remaining_submissions === 0) task.status = 'sold_out';
          emitRealtime(st, { type: 'slots_changed', scope: 'all', payload: { task_id: task.id, remaining_submissions: task.remaining_submissions, status: task.status } });
        }
        const safeForUser = { ...item };
        delete safeForUser.base_target_price_snapshot;
        delete safeForUser.admin_profit_snapshot;
        emitRealtime(st, { type: 'submission_updated', scope: `user:${user.id}`, payload: { submission: safeForUser } });
        emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'submissions', id: item.id } });
        tgState = st;
        tgPayload = {
          submission_id: item.id, username: user.username, task_title: task.title,
          order_code: orderCode, purchase_price: purchasePrice, target_price: targetPrice,
          gross_earning: feeCalc.gross_earning, platform_fee: feeCalc.platform_fee,
          admin_profit: adminProfit, estimated_earning: est,
        };
        return safeForUser;
      });

      if (tgState && tgPayload) {
        const tgRes = await dispatchTelegramEvent(tgState, 'new_submission', tgPayload, req, false).catch(() => null);
        if (tgRes?.sent_messages?.length) {
          await trackEntityTelegramMessages('submissions', sub.id, tgRes.sent_messages);
        }
      }
      return json(res, 201, { message: 'Đã nộp bằng chứng đơn hàng', submission: sub });
    }

    if (routePath === '/submissions/my-history' && method === 'GET') {
      const items = (state.submissions || [])
        .filter((s) => Number(s.user_id) === Number(user.id) && !s.is_deleted)
        .sort((a, b) => b.id - a.id)
        .map((s) => {
          const copy = { ...s };
          delete copy.base_target_price_snapshot;
          delete copy.admin_profit_snapshot;
          delete copy.final_admin_profit;
          delete copy.tg_admin_messages;
          return copy;
        });
      const counts = { pending: 0, approved: 0, completed: 0, rejected: 0 };
      let estSum = 0;
      let compSum = 0;
      for (const s of items) {
        if (s.status === 'pending' && !s.is_admin_approved) { counts.pending++; estSum += Number(s.estimated_earning || 0); }
        else if (s.is_admin_approved && (s.status === 'pending' || s.status === 'exported_for_review')) { counts.approved++; estSum += Number(s.estimated_earning || 0); }
        else if (s.status === 'completed') { counts.completed++; compSum += Number(s.final_earning || 0); }
        else if (s.status === 'rejected') { counts.rejected++; }
      }
      return json(res, 200, { submissions: items, counts, totals: { estimated_in_progress: estSum, completed_received: compSum } });
    }

    const mTrk = routePath.match(/^\/submissions\/(\d+)\/tracking$/);
    if (mTrk && method === 'POST') {
      const id = Number(mTrk[1]);
      const d = await readJson(req);
      const trackingCode = String(d.tracking_code || '').trim();
      let tgState = null;
      const sub = await mutateState((st) => {
        const s = st.submissions.find((x) => x.id === id && x.user_id === user.id && !x.is_deleted);
        if (!s) throw new Error('Không tìm thấy bài nộp');
        if (s.status === 'completed' || s.status === 'rejected') throw new Error('Không thể sửa mã vận đơn lúc này');
        s.tracking_code = trackingCode;
        emitRealtime(st, { type: 'submission_updated', scope: `user:${user.id}`, payload: { submission: s } });
        emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'submissions', id: s.id } });
        tgState = st;
        return s;
      });
      if (tgState && trackingCode) {
        const tgRes = await dispatchTelegramEvent(
          tgState, 'tracking_updated',
          {
            submission_id: sub.id,
            username: user.username,
            task_title: sub.task_title_snapshot,
            order_code: sub.order_code,
            tracking_code: trackingCode,
            purchase_price: sub.purchase_price,
            estimated_earning: sub.estimated_earning,
            is_admin_approved: Boolean(sub.is_admin_approved),
          },
          req, false
        ).catch(() => null);
        if (tgRes?.sent_messages?.length) {
          await trackEntityTelegramMessages('submissions', sub.id, tgRes.sent_messages);
        }
      }
      return json(res, 200, { message: 'Đã lưu mã vận đơn và gửi thông báo tới quản trị', submission: sub });
    }

    const mDlv = routePath.match(/^\/submissions\/(\d+)\/confirm-delivery$/);
    if (mDlv && method === 'POST') {
      const id = Number(mDlv[1]);
      const d = await readJson(req);
      const deliveryDate = String(d.delivery_date || '').trim();
      const shipperName = String(d.shipper_name || '').trim();
      const imgs = Array.isArray(d.delivery_images) ? d.delivery_images : [];
      if (!deliveryDate) return json(res, 422, { error: 'Vui lòng nhập ngày giao hàng (dd/mm)' });
      if (imgs.length === 0) return json(res, 422, { error: 'Vui lòng tải ảnh bằng chứng đã giao hàng' });
      const savedUrls = [];
      for (const du of imgs.slice(0, 6)) savedUrls.push(await saveMediaDataUrl(du));

      let tgState = null;
      const sub = await mutateState((st) => {
        const s = st.submissions.find((x) => x.id === id && x.user_id === user.id && !x.is_deleted);
        if (!s) throw new Error('Không tìm thấy bài nộp');
        if (!s.is_admin_approved || s.status !== 'pending') throw new Error('Đơn phải ở trạng thái đã duyệt mới có thể báo giao');
        s.delivery_images = savedUrls;
        s.delivery_date = deliveryDate;
        s.shipper_name = shipperName;
        s.status = 'exported_for_review';
        emitRealtime(st, { type: 'submission_updated', scope: `user:${user.id}`, payload: { submission: s } });
        emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'submissions', id: s.id } });
        tgState = st;
        return s;
      });
      if (tgState) {
        const tgRes = await dispatchTelegramEvent(
          tgState, 'delivery_confirmed',
          { username: user.username, submission_id: id, order_code: sub.order_code, delivery_date: deliveryDate, shipper_name: shipperName, estimated_earning: sub.estimated_earning },
          req, false
        ).catch(() => null);
        if (tgRes?.sent_messages?.length) {
          await trackEntityTelegramMessages('submissions', sub.id, tgRes.sent_messages);
        }
      }
      return json(res, 200, { message: 'Đã gửi xác nhận giao hàng', submission: sub });
    }

    const mResub = routePath.match(/^\/submissions\/(\d+)\/resubmit$/);
    if (mResub && method === 'POST') {
      const id = Number(mResub[1]);
      const d = await readJson(req);
      const imgs = Array.isArray(d.images) ? d.images : [];
      const savedUrls = [];
      for (const du of imgs.slice(0, 10)) savedUrls.push(await saveMediaDataUrl(du));

      let tgState = null;
      const created = await mutateState((st) => {
        const old = st.submissions.find((x) => x.id === id && x.user_id === user.id && !x.is_deleted);
        if (!old || old.status !== 'rejected' || !old.can_resubmit || old.resubmitted_submission_id) {
          throw new Error('Bài nộp không đủ điều kiện nộp lại');
        }
        const sys = getSystemSettings(st);
        const price = Number(d.purchase_price || old.purchase_price);
        const gross = (Number(old.target_price_snapshot) - price) + Number(old.bonus_snapshot || 0);
        const feeCalc = calcOrderFeeBreakdown(gross, sys);
        const est = feeCalc.net_earning;
        const baseTarget = Number(old.base_target_price_snapshot ?? old.target_price_snapshot);
        const adminProfit = Math.max(0, feeCalc.platform_fee + (baseTarget - Number(old.target_price_snapshot || 0)));
        const newSub = {
          ...old,
          id: nextId(st, 'submissions'),
          purchase_price: price,
          gross_earning: feeCalc.gross_earning,
          platform_fee: feeCalc.platform_fee,
          platform_fee_percent_snapshot: feeCalc.fee_percent,
          platform_fee_fixed_snapshot: feeCalc.fee_fixed,
          admin_profit_snapshot: adminProfit,
          estimated_earning: est,
          order_code: String(d.order_code || old.order_code).trim(),
          user_note: String(d.user_note || '').trim(),
          proof_images: savedUrls.length > 0 ? savedUrls : old.proof_images,
          tg_admin_messages: [],
          status: 'pending', is_admin_approved: false, admin_note: '', admin_reviewed_at: null,
          can_resubmit: false, parent_submission_id: old.id, resubmitted_submission_id: null, created_at: nowIso(),
        };
        old.resubmitted_submission_id = newSub.id;
        old.can_resubmit = false;
        st.submissions.push(newSub);
        emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'submissions', id: newSub.id } });
        tgState = st;
        return newSub;
      });
      if (tgState && created) {
        const tgRes = await dispatchTelegramEvent(
          tgState, 'new_submission',
          {
            submission_id: created.id, username: user.username, task_title: created.task_title_snapshot,
            order_code: created.order_code, purchase_price: created.purchase_price,
            target_price: created.target_price_snapshot, estimated_earning: created.estimated_earning,
          },
          req, false
        ).catch(() => null);
        if (tgRes?.sent_messages?.length) {
          await trackEntityTelegramMessages('submissions', created.id, tgRes.sent_messages);
        }
      }
      return json(res, 201, { message: 'Đã nộp lại đơn hàng', submission: created });
    }

    const mDel = routePath.match(/^\/submissions\/(\d+)\/delete$/);
    if (mDel && method === 'POST') {
      const id = Number(mDel[1]);
      let tgSyncSnapshot = null;
      let msgsToDelete = [];
      await mutateState((st) => {
        const s = st.submissions.find((x) => x.id === id && x.user_id === user.id && !x.is_deleted);
        if (!s) throw new Error('Không tìm thấy bài nộp');
        if (s.status === 'completed') throw new Error('Không thể xóa đơn đã hoàn thành đối soát');
        s.is_deleted = true;
        s.deleted_at = nowIso();
        if (Array.isArray(s.tg_admin_messages) && s.tg_admin_messages.length > 0) {
          msgsToDelete = [...s.tg_admin_messages];
          s.tg_admin_messages = [];
          tgSyncSnapshot = { sync_settings: st.sync_settings };
        }
        emitRealtime(st, { type: 'submission_updated', scope: `user:${user.id}`, payload: { submission_id: s.id, deleted: true } });
        emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'submissions', id: s.id } });
      });
      if (tgSyncSnapshot && msgsToDelete.length > 0) {
        await deleteTrackedTelegramMessages(tgSyncSnapshot, msgsToDelete).catch(() => {});
      }
      return json(res, 200, { message: 'Đã xóa bài nộp' });
    }

    // ==================== FINANCES & REFERRALS (DYNAMIC ADMIN RULES) ====================
    if (routePath === '/finances/overview' && method === 'GET') {
      const sys = getSystemSettings(state);
      const incomes = (state.income_transactions || []).filter((t) => t.user_id === user.id).sort((a, b) => b.id - a.id);
      const wds = (state.withdrawal_requests || []).filter((w) => w.user_id === user.id).sort((a, b) => b.id - a.id);
      const pendingWithdraw = wds.filter((w) => w.status === 'pending').reduce((s, x) => s + Number(x.amount || 0), 0);
      const totalWithdrawn = wds.filter((w) => w.status === 'approved').reduce((s, x) => s + Number(x.amount || 0), 0);
      return json(res, 200, {
        balance: Number(user.balance || 0),
        pending_withdraw: pendingWithdraw,
        total_withdrawn: totalWithdrawn,
        settings: sys,
        min_withdrawal: sys.min_withdrawal,
        bank_count: VN_BANKS.length,
        user: sanitizeUser(user),
        income_history: incomes,
        withdrawal_history: wds,
      });
    }

    if (routePath === '/finances/withdrawals' && method === 'POST') {
      const d = await readJson(req);
      const amount = Number(d.amount || 0);
      const sys = getSystemSettings(state);
      if (!sys.withdrawals_enabled) return json(res, 422, { error: 'Cổng rút tiền đang tạm bảo trì. Vui lòng thử lại sau.' });
      if (amount < sys.min_withdrawal) {
        return json(res, 422, { error: `Số tiền rút tối thiểu là ${sys.min_withdrawal.toLocaleString('vi-VN')} ₫` });
      }
      if (amount > sys.max_withdrawal) {
        return json(res, 422, { error: `Số tiền rút tối đa mỗi lệnh là ${sys.max_withdrawal.toLocaleString('vi-VN')} ₫` });
      }
      const uSafe = sanitizeUser(user);
      if (!uSafe.has_bank_info) return json(res, 422, { error: 'Vui lòng cập nhật và xác minh ngân hàng trước khi rút tiền' });

      const fee = Math.round((amount * sys.withdrawal_fee_percent) / 100) + sys.withdrawal_fee_fixed;
      const netAmount = Math.max(0, amount - fee);
      if (netAmount <= 0) return json(res, 422, { error: 'Số tiền thực nhận sau phí phải lớn hơn 0 ₫' });

      let tgState = null;
      const created = await mutateState((st) => {
        const u = st.users.find((x) => x.id === user.id);
        if (Number(u.balance) < amount) throw new Error('Số dư khả dụng không đủ');
        u.balance = Number(u.balance) - amount;
        const item = {
          id: nextId(st, 'withdrawals'), user_id: u.id, amount, fee, net_amount: netAmount,
          bank_name: u.bank_name, bank_account_number: u.bank_account_number,
          bank_account_holder_name: u.bank_account_holder_name, bank_branch: u.bank_branch || 'Mặc định',
          status: 'pending', admin_notes: sys.withdrawal_schedule_note, processed_at: null, created_at: nowIso(),
        };
        st.withdrawal_requests.push(item);
        emitRealtime(st, { type: 'balance_updated', scope: `user:${u.id}`, payload: { balance: u.balance, delta: -amount, reason: `Tạo lệnh rút #${item.id}` } });
        emitRealtime(st, { type: 'withdrawal_updated', scope: `user:${u.id}`, payload: { withdrawal: item } });
        emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'withdrawals', id: item.id } });
        tgState = st;
        return item;
      });
      if (tgState) {
        const tgRes = await dispatchTelegramEvent(
          tgState, 'new_withdrawal',
          {
            request_id: created.id, username: user.username, amount: created.net_amount,
            gross_amount: created.amount, fee: created.fee,
            bank_name: created.bank_name, bank_account_number: created.bank_account_number,
            bank_account_holder_name: created.bank_account_holder_name, bank_branch: created.bank_branch,
          },
          req, false
        ).catch(() => null);
        if (tgRes?.sent_messages?.length) {
          await trackEntityTelegramMessages('withdrawal_requests', created.id, tgRes.sent_messages);
        }
      }
      return json(res, 201, { message: 'Đã tạo lệnh rút tiền', request: created });
    }

    if (routePath === '/finances/referrals' && method === 'GET') {
      const sys = getSystemSettings(state);
      const completed = (state.income_transactions || [])
        .filter((t) => t.user_id === user.id && (t.type === 'REFERRAL_COMMISSION' || t.type === 'REFERRAL_ACTIVATION_BONUS'))
        .sort((a, b) => b.id - a.id)
        .map((t) => ({
          ...t,
          from_username: (state.users.find((u) => u.id === t.from_user_id) || {}).username || '—',
          task_title: (state.submissions.find((s) => s.id === t.related_submission_id) || {}).task_title_snapshot || t.description,
        }));

      const members = (state.users || []).filter((u) => Number(u.referred_by_id) === Number(user.id)).map(sanitizeUser);
      const pending = [];
      let pendingTotal = 0;
      for (const m of members) {
        const subs = (state.submissions || []).filter((s) => s.user_id === m.id && !s.is_deleted && (s.status === 'pending' || s.status === 'exported_for_review'));
        if (!m.referral_activated && sys.referral_activation_bonus > 0) {
          pending.push({
            type: 'REFERRAL_ACTIVATION_BONUS', expected_amount: sys.referral_activation_bonus,
            from_username: m.username, task_title: subs[0]?.task_title_snapshot || 'Chưa đặt đơn đầu tiên',
            stage: subs.length > 0 ? 'first_order_in_progress' : 'waiting_first_order', created_at: m.created_at,
          });
          pendingTotal += sys.referral_activation_bonus;
        }
        for (const s of subs) {
          const comm = Math.round(Math.max(0, Number(s.estimated_earning || 0)) * (sys.referral_commission_percent / 100));
          if (comm > 0) {
            pending.push({
              type: 'REFERRAL_COMMISSION', expected_amount: comm, from_username: m.username,
              task_title: s.task_title_snapshot,
              stage: s.status === 'exported_for_review' ? 'waiting_reconcile' : (s.is_admin_approved ? 'admin_approved' : 'pending_approval'),
              created_at: s.created_at,
            });
            pendingTotal += comm;
          }
        }
      }
      const receivedTotal = completed.reduce((sum, x) => sum + Number(x.amount || 0), 0);
      const origin = getPublicOrigin(req);
      return json(res, 200, {
        referral_code: user.referral_code,
        referral_link: `${origin}/register?ref=${user.referral_code}`,
        settings: sys,
        summary: { total_received: receivedTotal, total_pending: pendingTotal, transaction_count: completed.length, members_count: members.length },
        members, pending, completed,
      });
    }

    // ==================== SUPPORT CHAT (TRUE REALTIME PUSH BOTH WAYS!) ====================
    if (routePath === '/support/chat' && method === 'GET') {
      const afterId = Number(parsedUrl.searchParams.get('after_id') || 0);
      const result = await mutateState((st) => {
        let room = st.support_rooms.find((r) => r.user_id === user.id);
        if (!room) {
          room = { id: nextId(st, 'rooms'), user_id: user.id, last_message_at: nowIso(), created_at: nowIso() };
          st.support_rooms.push(room);
        }
        const msgs = st.support_messages
          .filter((m) => m.room_id === room.id && Number(m.id) > afterId)
          .map((m) => ({ ...m, sender_username: (st.users.find((u) => u.id === m.sender_id) || {}).username || '' }));
        for (const m of st.support_messages) {
          if (m.room_id === room.id && m.sender_role === 'admin') m.is_read_by_user = true;
        }
        return { room, messages: msgs };
      });
      return json(res, 200, result);
    }

    if (routePath === '/support/chat' && method === 'POST') {
      const d = await readJson(req);
      const msgText = String(d.message || '').trim();
      let attUrl = null;
      if (d.attachment) attUrl = await saveMediaDataUrl(d.attachment);
      if (!msgText && !attUrl) return json(res, 422, { error: 'Vui lòng nhập nội dung hoặc đính kèm ảnh' });

      let tgState = null;
      const saved = await mutateState((st) => {
        let room = st.support_rooms.find((r) => r.user_id === user.id);
        if (!room) {
          room = { id: nextId(st, 'rooms'), user_id: user.id, last_message_at: nowIso(), created_at: nowIso() };
          st.support_rooms.push(room);
        }
        room.last_message_at = nowIso();
        const item = {
          id: nextId(st, 'messages'), room_id: room.id, sender_id: user.id, sender_role: 'user',
          message: msgText, attachment_url: attUrl, is_read_by_user: true, is_read_by_admin: false, created_at: nowIso(),
        };
        st.support_messages.push(item);
        const enriched = { ...item, sender_username: user.username };
        emitRealtime(st, { type: 'chat_message', scope: 'admin', payload: { room_id: room.id, message_item: enriched } });
        tgState = st;
        return enriched;
      });
      if (tgState) await dispatchTelegramEvent(tgState, 'support_message', { username: user.username, message: msgText }, req, false).catch(() => {});
      return json(res, 201, { message_item: saved });
    }

    if (routePath === '/notifications' && method === 'GET') {
      const items = (state.notifications || []).filter((n) => n.user_id === user.id).slice(0, 40);
      return json(res, 200, { items, unread_count: items.filter((n) => !n.is_read).length });
    }
    const mNotifRead = routePath.match(/^\/notifications\/(\d+)\/read$/);
    if (mNotifRead && method === 'POST') {
      const id = Number(mNotifRead[1]);
      await mutateState((st) => {
        const n = st.notifications.find((x) => x.id === id && x.user_id === user.id);
        if (n) n.is_read = true;
      });
      return json(res, 200, { ok: true });
    }
    if (routePath === '/notifications/read-all' && method === 'POST') {
      await mutateState((st) => { st.notifications.forEach((n) => { if (n.user_id === user.id) n.is_read = true; }); });
      return json(res, 200, { ok: true });
    }
    if (routePath === '/notifications/clear-read' && method === 'POST') {
      await mutateState((st) => { st.notifications = st.notifications.filter((n) => !(n.user_id === user.id && n.is_read)); });
      return json(res, 200, { ok: true });
    }

    // ==================== ADMIN GUARD ====================
    if (routePath.startsWith('/admin')) {
      if (!isAdmin) return json(res, 403, { error: 'Bạn không có quyền quản trị viên' });

      if (routePath === '/admin/overview' && method === 'GET') {
        const activeSubs = (state.submissions || []).filter((s) => !s.is_deleted);
        const totalAdminProfit = activeSubs
          .filter((s) => s.status === 'completed')
          .reduce((a, s) => a + Number(s.final_admin_profit ?? s.admin_profit_snapshot ?? s.platform_fee ?? 0), 0);
        const pendingAdminProfit = activeSubs
          .filter((s) => s.status === 'pending' || s.status === 'exported_for_review')
          .reduce((a, s) => a + Number(s.admin_profit_snapshot ?? s.platform_fee ?? 0), 0);
        const kpis = {
          total_users: (state.users || []).length,
          active_tasks: (state.tasks || []).filter((t) => t.external_source !== 'demo' && t.status === 'active' && (t.remaining_submissions == null || Number(t.remaining_submissions) > 0)).length,
          synced_tasks: (state.tasks || []).filter((t) => t.external_source === 'thosansale' && t.status === 'active' && (t.remaining_submissions == null || Number(t.remaining_submissions) > 0)).length,
          pending_submissions: activeSubs.filter((s) => s.status === 'pending' || s.status === 'exported_for_review').length,
          pending_withdrawals: (state.withdrawal_requests || []).filter((w) => w.status === 'pending').length,
          pending_withdrawals_amount: (state.withdrawal_requests || []).filter((w) => w.status === 'pending').reduce((a, x) => a + Number(x.amount || 0), 0),
          pending_bank_requests: (state.payment_info_requests || []).filter((r) => r.status === 'pending').length,
          total_paid_rewards: (state.income_transactions || []).filter((t) => Number(t.amount) > 0).reduce((a, x) => a + Number(x.amount || 0), 0),
          total_withdrawn_amount: (state.withdrawal_requests || []).filter((w) => w.status === 'approved').reduce((a, x) => a + Number(x.amount || 0), 0),
          total_admin_profit: totalAdminProfit,
          pending_admin_profit: pendingAdminProfit,
          unread_support_messages: (state.support_messages || []).filter((m) => m.sender_role === 'user' && !m.is_read_by_admin).length,
        };
        const recentSubs = (state.submissions || []).filter((s) => !s.is_deleted).sort((a, b) => b.id - a.id).slice(0, 5)
          .map((s) => ({ ...s, username: (state.users.find((u) => u.id === s.user_id) || {}).username || 'user' }));
        const recentWds = [...(state.withdrawal_requests || [])].sort((a, b) => b.id - a.id).slice(0, 5)
          .map((w) => ({ ...w, username: (state.users.find((u) => u.id === w.user_id) || {}).username || 'user' }));

        return json(res, 200, {
          kpis,
          recent_submissions: recentSubs,
          recent_withdrawals: recentWds,
          storage_mode: getStorageMode(),
          db_provider: getDbProviderLabel(),
          public_origin: getPublicOrigin(req),
          sync: sanitizeSyncSettings(state.sync_settings),
          settings: getSystemSettings(state),
        });
      }

      // Dynamic Business Settings (/admin/settings)
      if (routePath === '/admin/settings' && method === 'GET') {
        return json(res, 200, { settings: getSystemSettings(state) });
      }

      if (routePath === '/admin/settings' && method === 'POST') {
        const d = await readJson(req);
        const saved = await mutateState((st) => {
          if (!st.system_settings) st.system_settings = {};
          const s = st.system_settings;
          if ('site_name' in d) s.site_name = String(d.site_name || 'OrderX').trim().slice(0, 40);
          if ('site_tagline' in d) s.site_tagline = String(d.site_tagline || '').trim().slice(0, 140);
          if ('min_withdrawal' in d) s.min_withdrawal = Math.max(1000, Number(d.min_withdrawal || 20001));
          if ('max_withdrawal' in d) s.max_withdrawal = Math.max(100000, Number(d.max_withdrawal || 50000000));
          if ('withdrawal_fee_percent' in d) s.withdrawal_fee_percent = Math.max(0, Math.min(20, Number(d.withdrawal_fee_percent || 0)));
          if ('withdrawal_fee_fixed' in d) s.withdrawal_fee_fixed = Math.max(0, Number(d.withdrawal_fee_fixed || 0));
          if ('order_fee_percent' in d) s.order_fee_percent = Math.max(0, Math.min(80, Number(d.order_fee_percent || 0)));
          if ('order_fee_fixed' in d) s.order_fee_fixed = Math.max(0, Math.round(Number(d.order_fee_fixed || 0)));
          if ('order_fee_label' in d) s.order_fee_label = String(d.order_fee_label || 'Phí dịch vụ & đối soát').trim().slice(0, 60);
          if ('withdrawals_enabled' in d) s.withdrawals_enabled = Boolean(d.withdrawals_enabled);
          if ('withdrawal_schedule_note' in d) s.withdrawal_schedule_note = String(d.withdrawal_schedule_note || '').trim().slice(0, 200);
          if ('referral_activation_bonus' in d) s.referral_activation_bonus = Math.max(0, Number(d.referral_activation_bonus || 0));
          if ('referral_commission_percent' in d) s.referral_commission_percent = Math.max(0, Math.min(50, Number(d.referral_commission_percent || 0)));
          if ('registration_enabled' in d) s.registration_enabled = Boolean(d.registration_enabled);
          if ('announcement_enabled' in d) s.announcement_enabled = Boolean(d.announcement_enabled);
          if ('announcement_text' in d) s.announcement_text = String(d.announcement_text || '').trim().slice(0, 320);
          if ('announcement_link' in d) s.announcement_link = sanitizeSafeUrl(d.announcement_link);

          let popupTouched = false;
          if ('popup_enabled' in d) { s.popup_enabled = Boolean(d.popup_enabled); popupTouched = true; }
          if ('popup_title' in d) { s.popup_title = String(d.popup_title || '').trim().slice(0, 180); popupTouched = true; }
          if ('popup_content_html' in d) { s.popup_content_html = sanitizeRichHtml(d.popup_content_html); popupTouched = true; }
          if ('popup_image_url' in d) { s.popup_image_url = sanitizeMediaUrl(d.popup_image_url); popupTouched = true; }
          if ('popup_image_link' in d) { s.popup_image_link = sanitizeSafeUrl(d.popup_image_link); popupTouched = true; }
          if ('popup_cta_text' in d) { s.popup_cta_text = String(d.popup_cta_text || '').trim().slice(0, 60); popupTouched = true; }
          if ('popup_cta_link' in d) { s.popup_cta_link = sanitizeSafeUrl(d.popup_cta_link); popupTouched = true; }
          if ('popup_frequency' in d && ['once_per_session', 'once_per_day', 'every_visit', 'once_per_version'].includes(d.popup_frequency)) {
            s.popup_frequency = d.popup_frequency;
            popupTouched = true;
          }
          if ('popup_audience' in d && ['all', 'logged_in', 'guest'].includes(d.popup_audience)) {
            s.popup_audience = d.popup_audience;
            popupTouched = true;
          }
          if (popupTouched && d.bump_popup_version !== false) {
            s.popup_version = Date.now();
          }

          if ('rank_silver_orders' in d) s.rank_silver_orders = Math.max(1, Number(d.rank_silver_orders || 5));
          if ('rank_silver_days' in d) s.rank_silver_days = Math.max(1, Number(d.rank_silver_days || 5));
          if ('rank_gold_orders' in d) s.rank_gold_orders = Math.max(2, Number(d.rank_gold_orders || 15));
          if ('rank_gold_days' in d) s.rank_gold_days = Math.max(2, Number(d.rank_gold_days || 15));
          if ('rank_diamond_orders' in d) s.rank_diamond_orders = Math.max(3, Number(d.rank_diamond_orders || 30));
          if ('rank_diamond_days' in d) s.rank_diamond_days = Math.max(3, Number(d.rank_diamond_days || 30));
          const normalized = getSystemSettings(st);
          emitRealtime(st, { type: 'settings_updated', scope: 'all', payload: { settings: normalized } });
          return normalized;
        });
        return json(res, 200, { message: 'Đã lưu cài đặt hệ thống và đồng bộ tức thì tới người dùng', settings: saved });
      }

      if (routePath === '/admin/sync' && method === 'GET') {
        return json(res, 200, {
          settings: sanitizeSyncSettings(state.sync_settings),
          logs: (state.sync_logs || []).slice(0, 30),
          storage_mode: getStorageMode(),
          public_origin: getPublicOrigin(req),
        });
      }

      if (routePath === '/admin/sync' && method === 'POST') {
        const d = await readJson(req);
        const updated = await mutateState((st) => {
          const s = st.sync_settings;
          if ('enabled' in d) s.enabled = Boolean(d.enabled);
          if (d.api_base && /^https?:\/\//i.test(String(d.api_base))) s.api_base = String(d.api_base).trim().replace(/\/+$/, '');
          if (d.auth_mode === 'credentials' || d.auth_mode === 'token') s.auth_mode = d.auth_mode;
          if (d.username && String(d.username).trim()) s.username_enc = encryptSecret(String(d.username).trim());
          if (d.password && String(d.password)) s.password_enc = encryptSecret(String(d.password));
          if (d.refresh_token && String(d.refresh_token).trim()) s.refresh_token_enc = encryptSecret(String(d.refresh_token).trim());
          if (d.access_token && String(d.access_token).trim()) s.access_token_enc = encryptSecret(String(d.access_token).trim());
          if ('sync_interval_sec' in d) s.sync_interval_sec = Math.max(10, Math.min(300, Number(d.sync_interval_sec || 15)));

          if (['fixed', 'percent', 'both'].includes(d.price_markup_mode)) s.price_markup_mode = d.price_markup_mode;
          if ('price_percent' in d) s.price_percent = Math.max(-50, Math.min(200, Number(d.price_percent || 0)));
          if ('price_offset' in d) s.price_offset = Number(d.price_offset || 0);
          if ([0, 500, 1000, 5000, 10000].includes(Number(d.price_round_unit))) s.price_round_unit = Number(d.price_round_unit);
          if ('hide_demo_when_live' in d) s.hide_demo_when_live = Boolean(d.hide_demo_when_live);

          if ('telegram_enabled' in d) s.telegram_enabled = Boolean(d.telegram_enabled);
          if (d.telegram_bot_token && String(d.telegram_bot_token).trim()) s.telegram_bot_token_enc = encryptSecret(String(d.telegram_bot_token).trim());
          if ('telegram_group_chat_id' in d) s.telegram_group_chat_id = String(d.telegram_group_chat_id || '').trim();
          if ('telegram_admin_chat_id' in d) s.telegram_admin_chat_id = String(d.telegram_admin_chat_id || '').trim();
          if ('telegram_bot_url' in d) s.telegram_bot_url = String(d.telegram_bot_url || '').trim();
          if ('zalo_group_url' in d) s.zalo_group_url = String(d.zalo_group_url || '').trim();
          if ('tg_notify_tasks' in d) s.tg_notify_tasks = Boolean(d.tg_notify_tasks);
          if ('tg_notify_users_new_tasks' in d) s.tg_notify_users_new_tasks = Boolean(d.tg_notify_users_new_tasks);
          if ('require_telegram_verify' in d) s.require_telegram_verify = Boolean(d.require_telegram_verify);
          if ('tg_notify_submissions' in d) s.tg_notify_submissions = Boolean(d.tg_notify_submissions);
          if ('tg_notify_withdrawals' in d) s.tg_notify_withdrawals = Boolean(d.tg_notify_withdrawals);
          if ('tg_notify_withdrawal_group' in d) s.tg_notify_withdrawal_group = Boolean(d.tg_notify_withdrawal_group);
          if ('tg_notify_banks' in d) s.tg_notify_banks = Boolean(d.tg_notify_banks);
          if ('tg_notify_support' in d) s.tg_notify_support = Boolean(d.tg_notify_support);

          s.consecutive_failures = 0;
          s.next_retry_at = 0;

          recalculateAllSyncedTaskPrices(st);
          emitRealtime(st, { type: 'settings_updated', scope: 'all', payload: { settings: getSystemSettings(st) } });
          return sanitizeSyncSettings(s);
        });
        return json(res, 200, { message: 'Đã lưu cấu hình thành công', settings: updated });
      }

      if (routePath === '/admin/sync/test' && method === 'POST') {
        const result = await testThoSanSaleConnection();
        return json(res, 200, result);
      }

      if (routePath === '/admin/sync/now' && method === 'POST') {
        const result = await syncThoSanSaleNow(req, true, true);
        const fresh = await readState();
        return json(res, 200, { result, settings: sanitizeSyncSettings(fresh.sync_settings), logs: (fresh.sync_logs || []).slice(0, 30) });
      }

      if (routePath === '/admin/telegram/verify' && method === 'POST') {
        const d = await readJson(req);
        const token = String(d.bot_token || '').trim() || decryptSecret(state.sync_settings?.telegram_bot_token_enc);
        const info = await fetchBotInfo(token);
        const botLink = info.username ? `https://t.me/${info.username}` : '';
        await mutateState((st) => {
          if (d.bot_token) st.sync_settings.telegram_bot_token_enc = encryptSecret(token);
          st.sync_settings.telegram_bot_username = info.username || '';
          if (botLink && (!st.sync_settings.telegram_bot_url || st.sync_settings.telegram_bot_url === 'https://t.me')) {
            st.sync_settings.telegram_bot_url = botLink;
          }
        });
        await registerBotCommands(token, state.sync_settings?.telegram_admin_chat_id || '').catch(() => {});
        return json(res, 200, { ok: true, bot: info, message: `Xác thực thành công @${info.username} và đã cập nhật menu lệnh /` });
      }

      if (routePath === '/admin/telegram/setup-webhook' && method === 'POST') {
        const token = decryptSecret(state.sync_settings?.telegram_bot_token_enc) || (process.env.TELEGRAM_BOT_TOKEN || '').trim();
        const origin = getPublicOrigin(req);
        const webhookUrl = `${origin}/api/telegram/webhook`;
        const info = await fetchBotInfo(token).catch(() => null);
        const tgRes = await registerBotWebhook(token, webhookUrl, state.sync_settings?.telegram_admin_chat_id || '');
        await mutateState((st) => {
          st.sync_settings.telegram_webhook_active = true;
          st.sync_settings.telegram_webhook_url = webhookUrl;
          if (info?.username) {
            st.sync_settings.telegram_bot_username = info.username;
            if (!st.sync_settings.telegram_bot_url || st.sync_settings.telegram_bot_url === 'https://t.me') {
              st.sync_settings.telegram_bot_url = `https://t.me/${info.username}`;
            }
          }
        });
        return json(res, 200, { ok: true, webhook_url: webhookUrl, message: `Đã kích hoạt Webhook và Menu lệnh (${webhookUrl})`, telegram: tgRes });
      }

      if (routePath === '/admin/telegram/send-user' && method === 'POST') {
        const d = await readJson(req);
        const result = await sendAdminTelegramMessage(state, d, req);
        const summary = result.target === 'all'
          ? `Đã gửi tin nhắn riêng qua Bot Telegram tới ${result.sent}/${result.total} thành viên đã xác thực${result.failed ? ` (${result.failed} thất bại)` : ''}.`
          : (result.sent > 0
            ? `Đã gửi tin nhắn riêng qua Bot Telegram tới @${result.recipient_usernames[0] || 'thành viên'}.`
            : 'Không thể gửi tin nhắn (người dùng có thể đã chặn Bot).');
        return json(res, 200, { ok: result.sent > 0, result, message: summary });
      }

      if (routePath === '/admin/telegram/groups' && method === 'POST') {
        const d = await readJson(req);
        const cid = String(d.chat_id || '').trim();
        const title = String(d.title || 'Group Telegram OrderX').trim().slice(0, 120);
        const inviteUrl = String(d.invite_url || '').trim().slice(0, 300);
        if (!/^-?\d+$/.test(cid)) return json(res, 422, { error: 'Chat ID nhóm không hợp lệ (VD: -1001234567890)' });
        if (inviteUrl && !/^https?:\/\/t\.me\/.+/i.test(inviteUrl)) return json(res, 422, { error: 'Link mời phải bắt đầu bằng https://t.me/...' });
        const groups = await mutateState((st) => {
          const list = getRequiredGroups(st.sync_settings);
          const idx = list.findIndex((g) => String(g.chat_id) === cid);
          const entry = { chat_id: cid, title, invite_url: inviteUrl, added_at: nowIso() };
          if (idx >= 0) list[idx] = entry;
          else list.push(entry);
          st.sync_settings.required_telegram_groups = normalizeRequiredGroups(list);
          emitRealtime(st, { type: 'settings_updated', scope: 'all', payload: { settings: getSystemSettings(st) } });
          return st.sync_settings.required_telegram_groups;
        });
        return json(res, 200, { groups, message: `Đã lưu group bắt buộc "${title}"` });
      }

      if (routePath === '/admin/telegram/groups/delete' && method === 'POST') {
        const d = await readJson(req);
        const cid = String(d.chat_id || '').trim();
        if (!cid) return json(res, 422, { error: 'Thiếu Chat ID nhóm cần gỡ' });
        const groups = await mutateState((st) => {
          const list = getRequiredGroups(st.sync_settings).filter((g) => String(g.chat_id) !== cid);
          st.sync_settings.required_telegram_groups = list;
          emitRealtime(st, { type: 'settings_updated', scope: 'all', payload: { settings: getSystemSettings(st) } });
          return list;
        });
        return json(res, 200, { groups, message: 'Đã gỡ group khỏi danh sách yêu cầu tham gia' });
      }

      if (routePath === '/admin/telegram/purge-group' && method === 'POST') {
        const d = await readJson(req);
        const tgCfg = getTelegramConfig(state.sync_settings);
        const targetId = String(d.chat_id || tgCfg.groupChatId || '').trim();
        const maxScan = Math.max(100, Math.min(5000, Number(d.max_scan || 2500)));
        const startMessageId = Math.max(0, Number(d.start_message_id || 0));
        const resPurge = await purgeGroupMessages(tgCfg.token, targetId, { startMessageId, maxScan });
        return json(res, 200, {
          ok: true,
          result: resPurge,
          message: `Đã quét xóa ${resPurge.scanned_ids.toLocaleString('vi-VN')} ID (#${resPurge.start_id} → #${resPurge.oldest_id}) trong nhóm "${resPurge.title}" (${resPurge.elapsed_ms}ms).`,
        });
      }

      const mResetTg = routePath.match(/^\/admin\/users\/(\d+)\/reset-telegram$/);
      if (mResetTg && method === 'POST') {
        const uid = Number(mResetTg[1]);
        await mutateState((st) => {
          const u = st.users.find((x) => Number(x.id) === uid);
          if (!u) throw new Error('Không tìm thấy thành viên');
          u.telegram_verified = false;
          u.telegram_chat_id = '';
          u.telegram_username = '';
          u.telegram_full_name = '';
          u.telegram_verified_at = null;
          u.telegram_verify_token = randomId(8);
          delete u.telegram_pending_chat_id;
          emitRealtime(st, { type: 'telegram_unverified', scope: `user:${u.id}`, payload: { telegram_verified: false } });
          emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'users', id: u.id } });
        });
        return json(res, 200, { message: `Đã gỡ xác thực Telegram của thành viên #${uid} (user sẽ phải xác thực lại)` });
      }

      if (routePath === '/admin/telegram/test' && method === 'POST') {
        const d = await readJson(req);
        const kind = String(d.kind || 'group_task');
        if (kind === 'group_task') {
          await dispatchTelegramEvent(state, 'new_tasks', {
            _is_test: true,
            tasks: [{
              id: 1, title: 'X5 Ensure Gold 850g (Bản kiểm thử)', platform: 'tiktok',
              effective_target_price: 3850000, earning_min: 95000, earning_max: 165000, remaining_submissions: 12,
            }],
          }, req, true);
          return json(res, 200, { message: 'Đã gửi mẫu kèo mới lên Group Telegram' });
        }
        if (kind === 'group_payout') {
          await dispatchTelegramEvent(state, 'withdrawal_approved_group', {
            _is_test: true,
            username: 'hunter01', amount: 850000,
            bank_name: 'Vietcombank (VCB)', bank_account_number: '012345678999',
            bank_account_holder_name: 'NGUYEN VAN TEST',
          }, req, true);
          return json(res, 200, { message: 'Đã gửi mẫu thông báo giải ngân (ẩn STK) lên Group Telegram' });
        }
        if (kind === 'admin_review') {
          await dispatchTelegramEvent(state, 'new_submission', {
            _is_test: true,
            submission_id: 0, username: 'hunter1',
            task_title: 'X5 Lactor Hồng (Kiểm thử Admin DM)',
            order_code: 'OX' + Date.now().toString().slice(-8),
            purchase_price: 3690000, target_price: 3850000, estimated_earning: 160000,
          }, req, true);
          return json(res, 200, { message: 'Đã gửi mẫu phiếu duyệt đơn riêng tới Admin Chat ID' });
        }
        await dispatchTelegramEvent(state, 'test', { target: 'group', message: 'Bot OrderX đã kết nối ổn định.' }, req, true);
        return json(res, 200, { message: 'Đã gửi tin nhắn kiểm tra thành công' });
      }

      if (routePath === '/admin/tasks' && method === 'GET') {
        const list = [...(state.tasks || [])]
          .filter((t) => t && t.external_source !== 'demo')
          .sort((a, b) => b.id - a.id)
          .map((t) => formatTaskForClient(t, new Set(), new Set(), true));
        return json(res, 200, { tasks: list });
      }

      if (routePath === '/admin/tasks' && method === 'POST') {
        const d = await readJson(req);
        const title = String(d.title || '').trim();
        if (!title) return json(res, 422, { error: 'Tiêu đề nhiệm vụ không được để trống' });
        const link = String(d.product_link || '').trim();
        const items = link ? [{ id: 1, product_link: link, quantity: Math.max(1, Number(d.quantity || 1)), link_text: 'Link sản phẩm' }] : [];
        const price = Number(d.effective_target_price || 0);
        const maxSub = d.max_submissions !== '' && d.max_submissions != null ? Number(d.max_submissions) : null;

        let createdTask = null;
        let tgState = null;
        await mutateState((st) => {
          const nid = nextId(st, 'tasks');
          createdTask = {
            id: nid, external_source: 'orderx', external_task_id: null, title,
            description: String(d.description || '').trim(),
            platform: d.platform || detectPlatform(items, title, ''),
            group_name: String(d.group_name || 'Kho OrderX').trim(),
            address_name: String(d.address_name || 'Kí hiệu OX').trim(),
            address_detail: String(d.address_detail || '').trim(),
            base_target_price: price, effective_target_price: price, local_price_override: null,
            bonus: Number(d.bonus || 0), earning_min: Number(d.earning_min || 40000), earning_max: Number(d.earning_max || 90000),
            max_submissions: maxSub, remaining_submissions: maxSub, status: 'active', is_priority: Boolean(d.is_priority),
            tags: d.tag_name ? [{ id: 1, name: String(d.tag_name).trim() }] : [],
            order_items: items, template_images: [], instruction_video: null, raw_payload: null, created_at: nowIso(), last_synced_at: nowIso(),
          };
          st.tasks.push(createdTask);
          emitRealtime(st, { type: 'task_added', scope: 'all', payload: { task_id: nid, title } });
          tgState = st;
        });

        if (d.notify_group !== false && tgState && createdTask) {
          await dispatchTelegramEvent(tgState, 'new_tasks', { tasks: [createdTask] }, req, false).catch(() => {});
        }
        return json(res, 201, { message: 'Đã tạo nhiệm vụ mới', task_id: createdTask.id });
      }

      const mAdmTask = routePath.match(/^\/admin\/tasks\/(\d+)$/);
      if (mAdmTask && method === 'POST') {
        const id = Number(mAdmTask[1]);
        const d = await readJson(req);
        await mutateState((st) => {
          const t = st.tasks.find((x) => x.id === id);
          if (!t) throw new Error('Không tìm thấy nhiệm vụ');
          if (['active', 'inactive', 'sold_out', 'hidden'].includes(d.status)) t.status = d.status;
          if ('local_price_override' in d) t.local_price_override = d.local_price_override === null || d.local_price_override === '' ? null : Number(d.local_price_override);
          emitRealtime(st, { type: 'task_updated', scope: 'all', payload: { task_id: id } });
        });
        return json(res, 200, { message: `Đã cập nhật nhiệm vụ #${id}` });
      }

      if (routePath === '/admin/submissions' && method === 'GET') {
        const filter = parsedUrl.searchParams.get('filter') || 'all';
        const list = (state.submissions || []).filter((s) => {
          if (filter === 'deleted') return Boolean(s.is_deleted);
          if (s.is_deleted) return false;
          if (filter === 'pending') return s.status === 'pending' && !s.is_admin_approved;
          if (filter === 'approved') return s.is_admin_approved && (s.status === 'pending' || s.status === 'exported_for_review');
          if (filter === 'completed') return s.status === 'completed';
          if (filter === 'rejected') return s.status === 'rejected';
          return true;
        }).sort((a, b) => b.id - a.id).map((s) => ({
          ...s,
          username: (state.users.find((u) => u.id === s.user_id) || {}).username || 'user',
        }));
        return json(res, 200, { submissions: list });
      }

      const mAdmSubRestore = routePath.match(/^\/admin\/submissions\/(\d+)\/restore$/);
      if (mAdmSubRestore && method === 'POST') {
        const id = Number(mAdmSubRestore[1]);
        const restored = await mutateState((st) => {
          const s = st.submissions.find((x) => Number(x.id) === id && x.is_deleted);
          if (!s) throw new Error('Không tìm thấy bài nộp đã xóa');
          s.is_deleted = false;
          s.deleted_at = null;
          emitRealtime(st, { type: 'submission_updated', scope: `user:${s.user_id}`, payload: { submission: s } });
          emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'submissions', id: s.id } });
          return s;
        });
        return json(res, 200, { message: `Đã khôi phục bài nộp #${id}`, submission: restored });
      }

      const mAdmSub = routePath.match(/^\/admin\/submissions\/(\d+)\/review$/);
      if (mAdmSub && method === 'POST') {
        const id = Number(mAdmSub[1]);
        const d = await readJson(req);
        const { submission } = await reviewSubmissionAction(id, d, req);
        return json(res, 200, { message: `Đã cập nhật bài nộp #${id}`, submission });
      }

      if (routePath === '/admin/withdrawals' && method === 'GET') {
        const list = [...(state.withdrawal_requests || [])]
          .sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || b.id - a.id)
          .map((w) => {
            const u = state.users.find((x) => x.id === w.user_id) || {};
            return { ...w, username: u.username || 'user', zalo_phone: u.zalo_phone || '' };
          });
        return json(res, 200, { withdrawals: list });
      }

      const mAdmWd = routePath.match(/^\/admin\/withdrawals\/(\d+)\/process$/);
      if (mAdmWd && method === 'POST') {
        const id = Number(mAdmWd[1]);
        const d = await readJson(req);
        await processWithdrawalAction(id, d, req);
        return json(res, 200, {
          message: d.decision === 'approved'
            ? `Đã xác nhận chuyển khoản #${id} và gửi thông báo ẩn STK lên Group`
            : `Đã từ chối lệnh rút #${id} và hoàn số dư về ví`,
        });
      }

      if (routePath === '/admin/bank-requests' && method === 'GET') {
        const list = [...(state.payment_info_requests || [])]
          .sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || b.id - a.id)
          .map((r) => ({ ...r, username: (state.users.find((x) => x.id === r.user_id) || {}).username || 'user' }));
        return json(res, 200, { requests: list });
      }

      const mAdmBank = routePath.match(/^\/admin\/bank-requests\/(\d+)\/process$/);
      if (mAdmBank && method === 'POST') {
        const id = Number(mAdmBank[1]);
        const d = await readJson(req);
        await processBankRequestAction(id, d);
        return json(res, 200, { message: `Đã xử lý yêu cầu ngân hàng #${id}` });
      }

      if (routePath === '/admin/users' && method === 'GET') {
        return json(res, 200, { users: [...(state.users || [])].sort((a, b) => b.id - a.id).map(sanitizeUser) });
      }

      const mAdmUser = routePath.match(/^\/admin\/users\/(\d+)\/adjust$/);
      if (mAdmUser && method === 'POST') {
        const id = Number(mAdmUser[1]);
        const d = await readJson(req);
        await mutateState((st) => {
          const u = st.users.find((x) => x.id === id);
          if (!u) throw new Error('Không tìm thấy thành viên');
          const delta = Number(d.balance_delta || 0);
          if (delta !== 0) {
            u.balance = Number(u.balance || 0) + delta;
            const reason = String(d.reason || (delta > 0 ? 'Thưởng từ hệ thống OrderX' : 'Điều chỉnh trừ số dư'));
            st.income_transactions.push({
              id: nextId(st, 'income'), user_id: u.id,
              type: delta > 0 ? 'ADMIN_ADJUSTMENT_ADD' : 'ADMIN_ADJUSTMENT_SUBTRACT',
              amount: delta, description: reason, related_submission_id: null, from_user_id: null, status: 'completed', created_at: nowIso(),
            });
            addNotification(st, u.id, delta > 0 ? 'Cộng thưởng ví OrderX' : 'Điều chỉnh số dư ví', `${delta > 0 ? '+' : ''}${delta.toLocaleString('vi-VN')} ₫ — ${reason}`, delta > 0 ? 'success' : 'warning', '/withdrawals');
            emitRealtime(st, { type: 'balance_updated', scope: `user:${u.id}`, payload: { balance: u.balance, delta, reason } });
            emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'users', id: u.id } });
          }
        });
        return json(res, 200, { message: `Đã cập nhật số dư thành viên #${id}` });
      }

      if (routePath === '/admin/support/rooms' && method === 'GET') {
        const rooms = [...(state.support_rooms || [])]
          .sort((a, b) => String(b.last_message_at).localeCompare(String(a.last_message_at)))
          .map((r) => {
            const u = state.users.find((x) => x.id === r.user_id) || {};
            const msgs = (state.support_messages || []).filter((m) => m.room_id === r.id);
            return {
              ...r,
              username: u.username || 'user',
              telegram_verified: Boolean(u.telegram_verified && u.telegram_chat_id),
              telegram_username: u.telegram_username || '',
              unread_count: msgs.filter((m) => m.sender_role === 'user' && !m.is_read_by_admin).length,
              last_message: msgs.length > 0 ? (msgs[msgs.length - 1].message || '[Ảnh]') : '',
            };
          });
        return json(res, 200, { rooms });
      }

      const mAdmRoom = routePath.match(/^\/admin\/support\/rooms\/(\d+)$/);
      if (mAdmRoom && method === 'GET') {
        const rid = Number(mAdmRoom[1]);
        const msgs = await mutateState((st) => {
          const list = st.support_messages.filter((m) => m.room_id === rid);
          for (const m of list) { if (m.sender_role === 'user') m.is_read_by_admin = true; }
          return list.map((m) => ({ ...m, sender_username: (st.users.find((u) => u.id === m.sender_id) || {}).username || '' }));
        });
        return json(res, 200, { messages: msgs });
      }

      const mAdmReply = routePath.match(/^\/admin\/support\/rooms\/(\d+)\/reply$/);
      if (mAdmReply && method === 'POST') {
        const rid = Number(mAdmReply[1]);
        const d = await readJson(req);
        const text = String(d.message || '').trim();
        if (!text) return json(res, 422, { error: 'Nhập nội dung phản hồi' });
        let targetUserId = 0;
        let stateAfter = null;
        const saved = await mutateState((st) => {
          const room = st.support_rooms.find((r) => r.id === rid);
          if (!room) throw new Error('Phòng chat không tồn tại');
          targetUserId = Number(room.user_id || 0);
          room.last_message_at = nowIso();
          const item = {
            id: nextId(st, 'messages'), room_id: rid, sender_id: user.id, sender_role: 'admin',
            message: text, attachment_url: null, is_read_by_user: false, is_read_by_admin: true, created_at: nowIso(),
          };
          st.support_messages.push(item);
          const enriched = { ...item, sender_username: user.username };
          emitRealtime(st, { type: 'chat_message', scope: `user:${room.user_id}`, payload: { room_id: rid, message_item: enriched } });
          stateAfter = st;
          return enriched;
        });
        let telegramSent = false;
        if (stateAfter && targetUserId) {
          const tgRes = await sendSupportReplyToUserTelegram(stateAfter, targetUserId, text, req).catch(() => null);
          telegramSent = Boolean(tgRes?.ok);
        }
        return json(res, 201, { message_item: saved, telegram_sent: telegramSent });
      }

      if (routePath === '/admin/media/upload' && method === 'POST') {
        const d = await readJson(req);
        if (!d.data_url) return json(res, 422, { error: 'Thiếu dữ liệu ảnh hoặc GIF' });
        const url = await saveMediaDataUrl(d.data_url);
        return json(res, 201, { url, message: 'Đã tải ảnh/GIF lên thành công' });
      }

      if (routePath === '/admin/db/status' && method === 'GET') {
        const diag = await getDbDiagnostics();
        return json(res, 200, diag);
      }

      if (routePath === '/admin/db/snapshot' && method === 'POST') {
        const d = await readJson(req);
        const label = String(d.label || 'manual').trim().slice(0, 60) || 'manual';
        const snap = await createDbSnapshot(label);
        return json(res, 201, { snapshot: snap, message: `Đã tạo bản sao lưu #${snap?.id || ''} thành công` });
      }

      if (routePath === '/admin/db/export' && method === 'GET') {
        const bundle = await exportFullDatabase();
        const stamp = nowIso().slice(0, 10);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="orderx-backup-${stamp}.json"`);
        res.setHeader('Cache-Control', 'no-store');
        return res.end(JSON.stringify(bundle));
      }

      if (routePath === '/admin/db/import' && method === 'POST') {
        const d = await readJson(req);
        const bundle = d?.bundle || d;
        const summary = await restoreFullDatabase(bundle, 'pre-import');
        return json(res, 200, {
          summary,
          message: `Đã khôi phục dữ liệu thành công (${summary.users} thành viên, ${summary.submissions} đơn nộp, ${summary.media} ảnh/GIF). Đã tự lưu bản dự phòng trước đó.`,
        });
      }

      const mRestoreSnap = routePath.match(/^\/admin\/db\/restore-snapshot\/(\d+)$/);
      if (mRestoreSnap && method === 'POST') {
        const sid = Number(mRestoreSnap[1]);
        const summary = await restoreFromSnapshotId(sid);
        return json(res, 200, {
          summary,
          message: `Đã khôi phục về bản sao lưu #${sid} (${summary.users} thành viên, ${summary.submissions} đơn nộp).`,
        });
      }

      if (routePath === '/admin/db/migrate' && method === 'POST') {
        const d = await readJson(req);
        const sourceUrl = String(d.source_url || '').trim();
        if (!sourceUrl) return json(res, 422, { error: 'Nhập chuỗi kết nối PostgreSQL cũ (postgresql://...)' });
        const summary = await migrateFromExternalPostgres(sourceUrl);
        return json(res, 200, {
          summary,
          message: `Đã di chuyển toàn bộ dữ liệu sang DB hiện tại (${summary.users} thành viên, ${summary.submissions} đơn nộp, ${summary.tasks} nhiệm vụ, ${summary.media} ảnh/GIF)!`,
        });
      }

      if (routePath === '/admin/notifications/broadcast' && method === 'POST') {
        const d = await readJson(req);
        const title = String(d.title || '').trim();
        const body = String(d.body || '').trim();
        const rawLink = String(d.link || '').trim();
        const safeLink = sanitizeSafeUrl(rawLink);
        if (!title || !body) return json(res, 422, { error: 'Nhập tiêu đề và nội dung thông báo' });
        if (rawLink && !safeLink) return json(res, 422, { error: 'Đường dẫn phải bắt đầu bằng https://, http:// hoặc /' });
        let tgState = null;
        await mutateState((st) => {
          for (const u of st.users.filter((x) => x.is_active !== false)) {
            addNotification(st, u.id, title, body, 'info', safeLink);
          }
          tgState = st;
        });
        if (d.also_telegram_group && tgState) {
          await dispatchTelegramEvent(
            tgState,
            'test',
            { target: 'group', message: `${title}\n\n${body}`, link: safeLink },
            req,
            false
          ).catch(() => {});
        }
        return json(res, 200, { message: 'Đã phát thông báo tới toàn bộ thành viên' });
      }
    }

    return json(res, 404, { error: `API route không tồn tại: ${routePath}` });
  } catch (err) {
    return json(res, 422, { error: err.message || 'Lỗi xử lý máy chủ' });
  }
}
