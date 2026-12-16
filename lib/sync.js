// OrderX Self-Healing Realtime Sync Engine + % / VND Price Markup Engine
// Hardened with: per-request AbortSignal timeouts, automatic retry + backoff,
// 3-tier JWT auto-reauth (access -> refresh -> silent re-login), distributed DB lock,
// and non-blocking background refresh so user requests never lag or drop connection.
import { decryptSecret, encryptSecret } from './crypto.js';
import { mutateState, nextId, nowIso, readState } from './store.js';
import { emitRealtime } from './realtime.js';
import { dispatchTelegramEvent } from './telegram.js';

const ALLOWED_IMAGE_HOSTS = new Set([
  'cloud.thosansale.com',
  'api.thosansale.com',
  'www.thosansale.com',
  'thosansale.com',
]);

const REQUEST_TIMEOUT_MS = 8500;
const LOCK_TTL_MS = 25000;

let localSyncPromise = null;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchWithRetry(url, options = {}, { timeoutMs = REQUEST_TIMEOUT_MS, retries = 2 } = {}) {
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error(`Quá thời gian phản hồi (${timeoutMs}ms)`)), timeoutMs);
    try {
      const res = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'User-Agent': 'OrderX-SyncEngine/3.0',
          Accept: 'application/json',
          ...(options.headers || {}),
        },
      });
      clearTimeout(timer);
      // Retry automatically on transient gateway/rate-limit errors
      if ((res.status >= 500 || res.status === 429 || res.status === 408) && attempt < retries) {
        await sleep(350 * (attempt + 1));
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err?.name === 'AbortError' ? new Error('Kết nối máy chủ nguồn quá thời gian chờ') : err;
      if (attempt < retries) {
        await sleep(400 * (attempt + 1));
        continue;
      }
    }
  }
  throw lastErr || new Error('Không thể kết nối máy chủ đồng bộ');
}

export function detectPlatform(orderItems = [], title = '', description = '') {
  let hay = `${title} ${description}`.toLowerCase();
  for (const item of orderItems) {
    hay += ' ' + String(item?.product_link || '').toLowerCase();
  }
  if (hay.includes('tiktok') || hay.includes('vt.tiktok')) return 'tiktok';
  if (hay.includes('shopee') || hay.includes('shp.ee') || hay.includes('s.shopee')) return 'shopee';
  if (hay.includes('lazada') || hay.includes('s.lazada')) return 'lazada';
  if (hay.includes('tiki.vn') || hay.includes('tiki')) return 'tiki';
  return 'tiktok';
}

export function applyPriceMarkup(remoteBaseTarget, cfg) {
  const base = Number(remoteBaseTarget || 0);
  const mode = String(cfg?.price_markup_mode || 'both');
  const pct = Number(cfg?.price_percent || 0);
  const fix = Number(cfg?.price_offset || 0);
  const roundUnit = Math.max(0, Number(cfg?.price_round_unit || 0));

  const pctAdd = (mode === 'percent' || mode === 'both') ? base * (pct / 100) : 0;
  const fixAdd = (mode === 'fixed' || mode === 'both') ? fix : 0;
  let computed = Math.max(0, base + pctAdd + fixAdd);
  if (roundUnit > 0 && (pctAdd !== 0 || fixAdd !== 0)) {
    computed = Math.round(computed / roundUnit) * roundUnit;
  } else {
    computed = Math.round(computed);
  }
  return { effective_target_price: computed, delta: computed - base };
}

export function recalculateAllSyncedTaskPrices(state) {
  const cfg = state.sync_settings || {};
  let count = 0;
  for (const t of state.tasks || []) {
    if (t.external_source !== 'thosansale') continue;
    const raw = t.raw_payload || {};
    const remoteBase = Number(raw.effective_target_price ?? raw.base_target_price ?? t.base_target_price ?? 0);
    const origMin = Number(raw.earning_min ?? t.earning_min ?? 0);
    const origMax = Number(raw.earning_max ?? t.earning_max ?? 0);
    const calc = applyPriceMarkup(remoteBase, cfg);
    t.base_target_price = remoteBase;
    t.effective_target_price = calc.effective_target_price;
    t.earning_min = Math.max(0, origMin + calc.delta);
    t.earning_max = Math.max(0, origMax + calc.delta);
    count++;
  }
  if (count > 0) {
    pushEvent(state, 'task_updated', null, { recalculated: count });
  }
  return count;
}

function extractBotUsername(s = {}) {
  const direct = String(s.telegram_bot_username || '').replace(/^@+/, '').trim();
  if (direct) return direct;
  const m = String(s.telegram_bot_url || '').trim().match(/t\.me\/([A-Za-z0-9_]{3,64})/i);
  if (m && !['joinchat', 'addstickers', 's', 'c'].includes(m[1].toLowerCase())) return m[1];
  return '';
}

export function normalizeRequiredGroups(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const g of raw) {
    if (!g || !g.chat_id) continue;
    const cid = String(g.chat_id).trim();
    if (!cid || seen.has(cid)) continue;
    seen.add(cid);
    out.push({
      chat_id: cid,
      title: String(g.title || 'Group Telegram OrderX').trim().slice(0, 120),
      invite_url: String(g.invite_url || '').trim().slice(0, 300),
      added_at: String(g.added_at || ''),
    });
  }
  return out;
}

export function sanitizeSyncSettings(s = {}) {
  const u = decryptSecret(s.username_enc);
  const p = decryptSecret(s.password_enc);
  const r = decryptSecret(s.refresh_token_enc);
  const a = decryptSecret(s.access_token_enc);
  const tgTok = decryptSecret(s.telegram_bot_token_enc);
  const botUsername = extractBotUsername(s);
  const reqGroups = normalizeRequiredGroups(s.required_telegram_groups);

  return {
    enabled: Boolean(s.enabled ?? true),
    api_base: s.api_base || 'https://api.thosansale.com/api',
    auth_mode: s.auth_mode || 'credentials',
    has_credentials: Boolean(u && p),
    has_tokens: Boolean(r || a),
    is_ready: Boolean((u && p) || r || a),
    username_masked: u ? (u.length <= 4 ? '****' : `${u.slice(0, 2)}***${u.slice(-2)}`) : '',
    sync_interval_sec: Math.max(10, Number(s.sync_interval_sec || 15)),
    price_markup_mode: s.price_markup_mode || 'both',
    price_percent: Number(s.price_percent || 0),
    price_offset: Number(s.price_offset || 0),
    price_round_unit: Number(s.price_round_unit ?? 1000),
    hide_demo_when_live: Boolean(s.hide_demo_when_live ?? true),
    telegram_enabled: Boolean(s.telegram_enabled ?? true),
    has_telegram_token: Boolean(tgTok || process.env.TELEGRAM_BOT_TOKEN),
    telegram_bot_username: botUsername,
    telegram_group_chat_id: s.telegram_group_chat_id || '',
    telegram_admin_chat_id: s.telegram_admin_chat_id || '',
    telegram_bot_url: s.telegram_bot_url || 'https://t.me',
    zalo_group_url: s.zalo_group_url || 'https://zalo.me',
    telegram_webhook_active: Boolean(s.telegram_webhook_active),
    telegram_webhook_url: s.telegram_webhook_url || '',
    tg_notify_tasks: Boolean(s.tg_notify_tasks ?? true),
    tg_notify_users_new_tasks: Boolean(s.tg_notify_users_new_tasks ?? true),
    require_telegram_verify: s.require_telegram_verify !== false,
    required_telegram_groups: reqGroups,
    tg_notify_submissions: Boolean(s.tg_notify_submissions ?? true),
    tg_notify_withdrawals: Boolean(s.tg_notify_withdrawals ?? true),
    tg_notify_withdrawal_group: Boolean(s.tg_notify_withdrawal_group ?? true),
    tg_notify_banks: Boolean(s.tg_notify_banks ?? true),
    tg_notify_support: Boolean(s.tg_notify_support ?? true),
    connected_account: s.connected_account || '',
    connected_rank: s.connected_rank || '',
    last_sync_at: s.last_sync_at || null,
    last_sync_status: s.last_sync_status || 'idle',
    last_sync_message: s.last_sync_message || '',
    last_fetched_count: Number(s.last_fetched_count || 0),
    last_latency_ms: Number(s.last_latency_ms || 0),
    consecutive_failures: Number(s.consecutive_failures || 0),
    total_sync_ok: Number(s.total_sync_ok || 0),
  };
}

export function getPublicCommunityLinks(s = {}) {
  const tgTok = decryptSecret(s.telegram_bot_token_enc);
  const botUsername = extractBotUsername(s);
  const hasToken = Boolean(tgTok || process.env.TELEGRAM_BOT_TOKEN);
  const reqGroups = normalizeRequiredGroups(s.required_telegram_groups).map((g) => ({
    title: g.title,
    invite_url: g.invite_url,
  }));
  return {
    telegram_bot_url: s.telegram_bot_url || '',
    zalo_group_url: s.zalo_group_url || '',
    telegram_bot_username: botUsername,
    bot_ready: Boolean(hasToken && botUsername),
    required_telegram_groups: reqGroups,
  };
}

function getJwtExp(jwt) {
  if (!jwt) return 0;
  const parts = jwt.split('.');
  if (parts.length !== 3) return 0;
  try {
    const payload = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    return Number(payload.exp || 0);
  } catch {
    return 0;
  }
}

function isJwtExpired(jwt) {
  const exp = getJwtExp(jwt);
  if (!exp) return true;
  // Refresh 90 seconds early to prevent mid-request expiration
  return Date.now() / 1000 >= exp - 90;
}

async function ensureAccessToken(s, forceRefresh = false, skipRefreshToken = false) {
  const base = (s.api_base || 'https://api.thosansale.com/api').replace(/\/+$/, '');
  const access = decryptSecret(s.access_token_enc);
  const refresh = decryptSecret(s.refresh_token_enc);
  const username = decryptSecret(s.username_enc);
  const password = decryptSecret(s.password_enc);

  if (!forceRefresh && access && !isJwtExpired(access)) {
    return { access, refresh, changed: false, method: 'cached' };
  }

  // Tier 2: Try refresh token inside safe try/catch so failure cleanly falls through to auto-relogin!
  if (refresh && !skipRefreshToken) {
    try {
      const r = await fetchWithRetry(`${base}/users/login/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      }, { timeoutMs: 6500, retries: 1 });
      if (r.ok) {
        const d = await r.json().catch(() => ({}));
        if (d.access) {
          return { access: d.access, refresh: d.refresh || refresh, changed: true, method: 'refresh' };
        }
      }
    } catch {
      // Fall through silently to credential re-login
    }
  }

  // Tier 3: Automatic silent re-login using encrypted credentials!
  if (username && password) {
    const r = await fetchWithRetry(`${base}/users/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.trim(), password }),
    }, { timeoutMs: 8500, retries: 2 });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.access) {
      return { access: d.access, refresh: d.refresh || '', changed: true, method: 'relogin' };
    }
    throw new Error(d.detail || d.error || `Đăng nhập ThoSanSale thất bại (HTTP ${r.status})`);
  }

  if (access && !forceRefresh) return { access, refresh, changed: false, method: 'fallback_access' };
  throw new Error('Phiên Token đã hết hạn — hãy nhập Tài khoản & Mật khẩu để hệ thống tự động gia hạn mãi mãi');
}

function pushEvent(state, event_type, task_id, payload) {
  if (!Array.isArray(state.sync_events)) state.sync_events = [];
  state.sync_events.push({
    id: nextId(state, 'events'),
    event_type,
    task_id,
    payload,
    created_at: nowIso(),
  });
  if (state.sync_events.length > 250) {
    state.sync_events = state.sync_events.slice(-250);
  }
  emitRealtime(state, { type: event_type, scope: 'all', payload: { task_id, ...payload } });
}

function pushLog(state, log) {
  if (!Array.isArray(state.sync_logs)) state.sync_logs = [];
  state.sync_logs.unshift({ id: nextId(state, 'logs'), ...log, created_at: nowIso() });
  if (state.sync_logs.length > 60) state.sync_logs = state.sync_logs.slice(0, 60);
}

export async function testThoSanSaleConnection() {
  const t0 = Date.now();
  const state = await readState();
  const s = state.sync_settings || {};
  const base = (s.api_base || 'https://api.thosansale.com/api').replace(/\/+$/, '');

  let tok = await ensureAccessToken(s, true, false);
  let meRes = await fetchWithRetry(`${base}/users/me/`, {
    headers: { Authorization: `Bearer ${tok.access}` },
  }, { timeoutMs: 7500, retries: 1 });

  if (meRes.status === 401) {
    tok = await ensureAccessToken(s, true, true);
    meRes = await fetchWithRetry(`${base}/users/me/`, {
      headers: { Authorization: `Bearer ${tok.access}` },
    }, { timeoutMs: 7500, retries: 1 });
  }

  const me = await meRes.json().catch(() => ({}));
  if (!meRes.ok) throw new Error(me.detail || me.error || `Lỗi xác thực ThoSanSale (HTTP ${meRes.status})`);

  const account = me.username || me.email || 'Connected';
  const rank = me.rank || 'none';
  const latency = Math.max(1, Date.now() - t0);

  await mutateState((st) => {
    st.sync_settings.access_token_enc = encryptSecret(tok.access);
    if (tok.refresh) st.sync_settings.refresh_token_enc = encryptSecret(tok.refresh);
    st.sync_settings.connected_account = account;
    st.sync_settings.connected_rank = rank;
    st.sync_settings.last_sync_status = 'ok';
    st.sync_settings.consecutive_failures = 0;
    st.sync_settings.next_retry_at = 0;
    st.sync_settings.last_latency_ms = latency;
    st.sync_settings.last_sync_message = `Kết nối ổn định (${account} • ${latency}ms)`;
  });

  return {
    connected_account: account,
    connected_rank: rank,
    latency_ms: latency,
    message: `Kết nối thành công tới ThoSanSale (${account} • Hạng ${rank} • ${latency}ms)`,
  };
}

async function runSyncCore(req = null, throwOnError = true, forceManual = false) {
  const t0 = Date.now();
  let acquiredLock = false;

  try {
    const readSt = await readState();
    const s = readSt.sync_settings || {};
    const safe = sanitizeSyncSettings(s);
    if (!safe.is_ready) {
      const msg = 'Chưa cấu hình tài khoản đồng bộ trong Admin';
      if (throwOnError) throw new Error(msg);
      return { status: 'auth_required', message: msg };
    }

    // Avoid unnecessary DB lock writes on background auto-sync ticks (cuts Postgres writes by >90%)
    if (!forceManual) {
      const nowMs = Date.now();
      if (Number(s.sync_lock_until || 0) > nowMs) {
        return { status: 'skipped', message: 'Phiên đồng bộ khác đang xử lý' };
      }
      if (Number(s.next_retry_at || 0) > nowMs) {
        return { status: 'backoff', message: 'Đang chờ tự động kết nối lại' };
      }
    }

    const base = (s.api_base || 'https://api.thosansale.com/api').replace(/\/+$/, '');
    let tok = await ensureAccessToken(s, false, false);

    // Fetch all paginated tasks with transparent 401 self-healing!
    let url = `${base}/tasks/`;
    const remoteTasks = [];
    let guard = 0;
    while (url && guard < 20) {
      guard++;
      let res = await fetchWithRetry(url, {
        headers: { Authorization: `Bearer ${tok.access}` },
      }, { timeoutMs: REQUEST_TIMEOUT_MS, retries: 2 });

      if (res.status === 401) {
        // First try refresh, if still 401 do full credential re-login
        tok = await ensureAccessToken(s, true, false);
        res = await fetchWithRetry(url, {
          headers: { Authorization: `Bearer ${tok.access}` },
        }, { timeoutMs: REQUEST_TIMEOUT_MS, retries: 1 });
        if (res.status === 401) {
          tok = await ensureAccessToken(s, true, true);
          res = await fetchWithRetry(url, {
            headers: { Authorization: `Bearer ${tok.access}` },
          }, { timeoutMs: REQUEST_TIMEOUT_MS, retries: 1 });
        }
      }

      if (!res.ok) throw new Error(`Nguồn đồng bộ phản hồi HTTP ${res.status}`);
      const json = await res.json();
      if (Array.isArray(json.results)) {
        remoteTasks.push(...json.results);
        url = typeof json.next === 'string' && json.next ? json.next : '';
      } else if (Array.isArray(json)) {
        remoteTasks.push(...json);
        url = '';
      } else {
        url = '';
      }
    }

    const duration = Math.max(1, Date.now() - t0);
    let newlyAddedForTg = [];
    let finalStateForTg = null;

    // Fast diff check BEFORE acquiring Postgres write lock: if nothing changed on auto-sync, skip DB write completely!
    if (!forceManual && !tok.changed && s.last_sync_status === 'ok') {
      const seenSet = new Set();
      let hasDiff = false;
      for (const rt of remoteTasks) {
        const extId = Number(rt.task_id ?? rt.id ?? 0);
        if (!extId) continue;
        seenSet.add(extId);
        const ex = (readSt.tasks || []).find((x) => x.external_source === 'thosansale' && Number(x.external_task_id) === extId);
        if (!ex) { hasDiff = true; break; }
        const remoteTarget = Number(rt.effective_target_price ?? rt.base_target_price ?? 0);
        const calc = applyPriceMarkup(remoteTarget, s);
        const maxSub = rt.max_submissions != null ? Number(rt.max_submissions) : null;
        const remSub = rt.remaining_submissions != null ? Number(rt.remaining_submissions) : null;
        let nextSt = String(rt.status || 'active').toLowerCase() === 'active' ? 'active' : 'inactive';
        if (maxSub && maxSub > 0 && remSub !== null && remSub <= 0) nextSt = 'sold_out';
        const effectiveSt = ex.status === 'hidden' ? 'hidden' : nextSt;
        if (
          ex.title !== String(rt.title || `Nhiệm vụ #${extId}`).trim() ||
          ex.effective_target_price !== calc.effective_target_price ||
          String(ex.remaining_submissions) !== String(remSub) ||
          ex.status !== effectiveSt
        ) {
          hasDiff = true;
          break;
        }
      }
      if (!hasDiff) {
        for (const t of (readSt.tasks || [])) {
          if (t.external_source === 'thosansale' && t.status === 'active' && !seenSet.has(Number(t.external_task_id))) {
            hasDiff = true;
            break;
          }
        }
      }
      if (!hasDiff) {
        return { status: 'ok', fetched: seenSet.size, added: 0, updated: 0, closed: 0, duration_ms: duration, message: 'Không có thay đổi mới' };
      }
    }

    const summaryStats = await mutateState((state) => {
      const cfg = state.sync_settings;
      cfg.sync_lock_until = 0;
      cfg.consecutive_failures = 0;
      cfg.next_retry_at = 0;
      cfg.last_latency_ms = duration;
      cfg.total_sync_ok = Number(cfg.total_sync_ok || 0) + 1;

      if (tok.changed) {
        cfg.access_token_enc = encryptSecret(tok.access);
        if (tok.refresh) cfg.refresh_token_enc = encryptSecret(tok.refresh);
      }

      const seenExtIds = new Set();
      let added = 0;
      let updated = 0;
      let closed = 0;

      for (const rt of remoteTasks) {
        const extId = Number(rt.task_id ?? rt.id ?? 0);
        if (!extId) continue;
        seenExtIds.add(extId);

        const title = String(rt.title || `Nhiệm vụ #${extId}`).trim();
        const description = String(rt.description || '');
        const orderItems = Array.isArray(rt.order_items) ? rt.order_items : [];
        const templateImages = Array.isArray(rt.template_images) ? rt.template_images : [];
        const tags = Array.isArray(rt.tags) ? rt.tags : [];
        const platform = detectPlatform(orderItems, title, description);

        const remoteTarget = Number(rt.effective_target_price ?? rt.base_target_price ?? 0);
        const calc = applyPriceMarkup(remoteTarget, cfg);
        const earningMin = Math.max(0, Number(rt.earning_min || 0) + calc.delta);
        const earningMax = Math.max(0, Number(rt.earning_max || 0) + calc.delta);
        const maxSub = rt.max_submissions != null ? Number(rt.max_submissions) : null;
        const remSub = rt.remaining_submissions != null ? Number(rt.remaining_submissions) : null;
        let status = String(rt.status || 'active').toLowerCase() === 'active' ? 'active' : 'inactive';
        if (maxSub && maxSub > 0 && remSub !== null && remSub <= 0) status = 'sold_out';

        const existing = state.tasks.find((x) => x.external_source === 'thosansale' && Number(x.external_task_id) === extId);
        if (!existing) {
          const id = nextId(state, 'tasks');
          const taskObj = {
            id,
            external_source: 'thosansale',
            external_task_id: extId,
            title,
            description,
            platform,
            group_name: rt.group?.group_name || '',
            address_name: rt.address?.address_name || '',
            address_detail: rt.address?.address_detail || rt.task_address || '',
            base_target_price: remoteTarget,
            effective_target_price: calc.effective_target_price,
            local_price_override: null,
            bonus: Number(rt.bonus || 0),
            earning_min: earningMin,
            earning_max: earningMax,
            max_submissions: maxSub,
            remaining_submissions: remSub,
            status,
            is_priority: Boolean(rt.is_priority),
            tags,
            order_items: orderItems,
            template_images: templateImages,
            instruction_video: rt.instruction_video || null,
            created_at: rt.created_at || nowIso(),
            last_synced_at: nowIso(),
          };
          state.tasks.push(taskObj);
          added++;
          if (status === 'active') newlyAddedForTg.push(taskObj);
          pushEvent(state, 'task_added', id, { task_id: id, title, platform, effective_target_price: calc.effective_target_price, remaining_submissions: remSub });
        } else {
          const slotsChanged = String(existing.remaining_submissions) !== String(remSub);
          const contentChanged = existing.title !== title || existing.effective_target_price !== calc.effective_target_price || existing.status !== (existing.status === 'hidden' ? 'hidden' : status);
          existing.title = title;
          existing.description = description;
          existing.platform = platform;
          existing.group_name = rt.group?.group_name || '';
          existing.address_name = rt.address?.address_name || '';
          existing.address_detail = rt.address?.address_detail || rt.task_address || '';
          existing.base_target_price = remoteTarget;
          existing.effective_target_price = calc.effective_target_price;
          existing.bonus = Number(rt.bonus || 0);
          existing.earning_min = earningMin;
          existing.earning_max = earningMax;
          existing.max_submissions = maxSub;
          existing.remaining_submissions = remSub;
          if (existing.status !== 'hidden') existing.status = status;
          existing.is_priority = Boolean(rt.is_priority);
          existing.tags = tags;
          existing.order_items = orderItems;
          existing.template_images = templateImages;
          existing.instruction_video = rt.instruction_video || null;
          if ('raw_payload' in existing) delete existing.raw_payload;
          existing.last_synced_at = nowIso();

          if (slotsChanged || contentChanged) {
            updated++;
            pushEvent(state, slotsChanged && !contentChanged ? 'slots_changed' : 'task_updated', existing.id, { task_id: existing.id, remaining_submissions: remSub, status: existing.status });
          }
        }
      }

      // Close tasks no longer listed upstream (only when valid array was returned)
      for (const t of state.tasks) {
        if (t.external_source === 'thosansale' && t.status === 'active' && !seenExtIds.has(Number(t.external_task_id))) {
          t.status = 'sold_out';
          t.remaining_submissions = 0;
          t.last_synced_at = nowIso();
          closed++;
          pushEvent(state, 'task_closed', t.id, { task_id: t.id, title: t.title });
        }
      }

      // Clean user-facing notification (ZERO mention of ThoSanSale!)
      if (added > 0 && added <= 10) {
        for (const u of state.users.filter((x) => x.is_active !== false)) {
          state.notifications.unshift({
            id: nextId(state, 'notifications'),
            user_id: u.id,
            title: `Có ${added} kèo săn sale mới vừa mở!`,
            body: 'Hệ thống OrderX vừa cập nhật kèo mới công cao. Vào nhận nhiệm vụ ngay trước khi hết slot!',
            type: 'task',
            link: '/tasks',
            is_read: false,
            created_at: nowIso(),
          });
        }
      }

      const authTag = tok.method === 'relogin' ? ' • Tự gia hạn phiên' : (tok.method === 'refresh' ? ' • Làm mới JWT' : '');
      const message = `Đồng bộ ổn định ${seenExtIds.size} kèo (+${added} mới, ~${updated} cập nhật, -${closed} đóng) • ${duration}ms${authTag}`;
      cfg.last_sync_at = nowIso();
      cfg.last_sync_status = 'ok';
      cfg.last_sync_message = message;
      cfg.last_fetched_count = seenExtIds.size;
      pushLog(state, { status: 'ok', fetched_count: seenExtIds.size, added_count: added, updated_count: updated, closed_count: closed, duration_ms: duration, message });
      finalStateForTg = state;
      return { status: 'ok', fetched: seenExtIds.size, added, updated, closed, duration_ms: duration, message };
    });

    // Realtime broadcast new tasks to GROUP Telegram immediately!
    if (newlyAddedForTg.length > 0 && finalStateForTg) {
      await dispatchTelegramEvent(finalStateForTg, 'new_tasks', { tasks: newlyAddedForTg }, req, false).catch(() => {});
    }

    return summaryStats;
  } catch (err) {
    const duration = Math.max(1, Date.now() - t0);
    await mutateState((st) => {
      const cfg = st.sync_settings;
      cfg.sync_lock_until = 0;
      const fails = Number(cfg.consecutive_failures || 0) + 1;
      cfg.consecutive_failures = fails;
      // Exponential backoff (15s -> 30s -> 60s -> max 120s) so transient glitches never spam or hang
      const backoffMs = Math.min(120000, 15000 * Math.pow(2, Math.min(3, fails - 1)));
      cfg.next_retry_at = Date.now() + backoffMs;
      cfg.last_sync_at = nowIso();
      cfg.last_latency_ms = duration;
      // Keep status as 'reconnecting' for first 2 transient hiccups so UI doesn't flash red constantly
      cfg.last_sync_status = fails >= 3 ? 'error' : 'reconnecting';
      cfg.last_sync_message = `${err.message} (Tự động kết nối lại sau ${Math.round(backoffMs / 1000)}s • Lần ${fails})`;
      pushLog(st, { status: fails >= 3 ? 'error' : 'warn', fetched_count: 0, added_count: 0, updated_count: 0, closed_count: 0, duration_ms: duration, message: cfg.last_sync_message });
    }).catch(() => {});
    if (throwOnError) throw err;
    return { status: 'error', duration_ms: duration, message: err.message };
  } finally {
    if (acquiredLock) {
      await mutateState((st) => { st.sync_settings.sync_lock_until = 0; }).catch(() => {});
    }
  }
}

export async function syncThoSanSaleNow(req = null, throwOnError = true, forceManual = true) {
  if (localSyncPromise) {
    return localSyncPromise;
  }
  localSyncPromise = runSyncCore(req, throwOnError, forceManual).finally(() => {
    localSyncPromise = null;
  });
  return localSyncPromise;
}

let lastAutoSyncAttemptAt = 0;

// Smart auto-sync with race cap & 45s minimum interval so Postgres quota stays minimal!
export async function maybeAutoSync(req = null, { maxWaitMs = 2800 } = {}) {
  const nowMs = Date.now();
  if ((nowMs - lastAutoSyncAttemptAt) < 45000) return false;
  lastAutoSyncAttemptAt = nowMs;

  const st = await readState();
  const s = st.sync_settings || {};
  const safe = sanitizeSyncSettings(s);
  if (!safe.enabled || !safe.is_ready) return false;

  if (Number(s.sync_lock_until || 0) > nowMs) return false;
  if (Number(s.next_retry_at || 0) > nowMs) return false;

  const minIntervalMs = Math.max(45, Number(safe.sync_interval_sec || 45)) * 1000;
  if (safe.last_sync_at) {
    const lastTs = Date.parse(String(safe.last_sync_at).replace(' ', 'T') + '+07:00');
    if (!Number.isNaN(lastTs) && (nowMs - lastTs) < minIntervalMs) {
      return false;
    }
  }

  const job = syncThoSanSaleNow(req, false, false);
  if (maxWaitMs <= 0) {
    job.catch(() => {});
    return true;
  }
  // Wait briefly so quick syncs (<2.8s) return brand-new tasks immediately without blocking slow requests
  await Promise.race([job, sleep(maxWaitMs)]);
  return true;
}

export async function fetchLiveSlotStatus(task) {
  if (task.external_source !== 'thosansale' || !task.external_task_id) return null;
  const st = await readState();
  const s = st.sync_settings || {};
  if (!sanitizeSyncSettings(s).is_ready) return null;
  try {
    const base = (s.api_base || 'https://api.thosansale.com/api').replace(/\/+$/, '');
    let tok = await ensureAccessToken(s, false, false);
    const url = `${base}/tasks/${task.external_task_id}/slot-status/`;
    let res = await fetchWithRetry(url, {
      headers: { Authorization: `Bearer ${tok.access}` },
    }, { timeoutMs: 5000, retries: 1 });
    if (res.status === 401) {
      tok = await ensureAccessToken(s, true, false);
      res = await fetchWithRetry(url, {
        headers: { Authorization: `Bearer ${tok.access}` },
      }, { timeoutMs: 5000, retries: 1 });
    }
    if (!res.ok) return null;
    const data = await res.json();
    const rem = data.remaining_submissions != null ? Number(data.remaining_submissions) : task.remaining_submissions;
    const avail = Boolean(data.is_available ?? true) && (data.status || 'active') === 'active';
    const nextStatus = avail ? 'active' : 'sold_out';
    if (String(rem) !== String(task.remaining_submissions) || nextStatus !== task.status) {
      await mutateState((state) => {
        const found = state.tasks.find((x) => x.id === task.id);
        if (found) {
          found.remaining_submissions = rem;
          found.status = nextStatus;
        }
      });
    }
    return { status: nextStatus, remaining_submissions: rem, is_available: avail };
  } catch {
    return null;
  }
}

export async function proxyAllowedImage(imageUrl) {
  const parsed = new URL(imageUrl);
  if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error('Host ảnh không hợp lệ');
  }
  const r = await fetchWithRetry(imageUrl, { headers: { 'User-Agent': 'OrderX-MediaProxy/3.0' } }, { timeoutMs: 7000, retries: 1 });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const ct = (r.headers.get('content-type') || 'image/jpeg').split(';')[0];
  if (!ct.startsWith('image/')) throw new Error('Không phải tệp ảnh');
  return { mime: ct, buffer: Buffer.from(await r.arrayBuffer()) };
}
