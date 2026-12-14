// OrderX Integrated ThoSanSale Realtime Sync Engine + % / VND Price Markup Engine
import { decryptSecret, encryptSecret } from './crypto.js';
import { mutateState, nextId, nowIso, readState } from './store.js';
import { dispatchTelegramEvent } from './telegram.js';

const ALLOWED_IMAGE_HOSTS = new Set([
  'cloud.thosansale.com',
  'api.thosansale.com',
  'www.thosansale.com',
  'thosansale.com',
]);

let syncInFlight = false;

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

export function sanitizeSyncSettings(s = {}) {
  const u = decryptSecret(s.username_enc);
  const p = decryptSecret(s.password_enc);
  const r = decryptSecret(s.refresh_token_enc);
  const a = decryptSecret(s.access_token_enc);
  const tgTok = decryptSecret(s.telegram_bot_token_enc);

  return {
    enabled: Boolean(s.enabled ?? true),
    api_base: s.api_base || 'https://api.thosansale.com/api',
    auth_mode: s.auth_mode || 'credentials',
    has_credentials: Boolean(u && p),
    has_tokens: Boolean(r || a),
    is_ready: Boolean((u && p) || r || a),
    username_masked: u ? (u.length <= 4 ? '****' : `${u.slice(0, 2)}***${u.slice(-2)}`) : '',
    sync_interval_sec: Math.max(5, Number(s.sync_interval_sec || 8)),
    price_markup_mode: s.price_markup_mode || 'both',
    price_percent: Number(s.price_percent || 0),
    price_offset: Number(s.price_offset || 0),
    price_round_unit: Number(s.price_round_unit ?? 1000),
    hide_demo_when_live: Boolean(s.hide_demo_when_live ?? true),
    telegram_enabled: Boolean(s.telegram_enabled ?? true),
    has_telegram_token: Boolean(tgTok || process.env.TELEGRAM_BOT_TOKEN),
    telegram_group_chat_id: s.telegram_group_chat_id || '',
    telegram_admin_chat_id: s.telegram_admin_chat_id || '',
    telegram_bot_url: s.telegram_bot_url || 'https://t.me',
    zalo_group_url: s.zalo_group_url || 'https://zalo.me',
    telegram_webhook_active: Boolean(s.telegram_webhook_active),
    telegram_webhook_url: s.telegram_webhook_url || '',
    tg_notify_tasks: Boolean(s.tg_notify_tasks ?? true),
    tg_notify_submissions: Boolean(s.tg_notify_submissions ?? true),
    tg_notify_withdrawals: Boolean(s.tg_notify_withdrawals ?? true),
    tg_notify_banks: Boolean(s.tg_notify_banks ?? true),
    tg_notify_support: Boolean(s.tg_notify_support ?? true),
    connected_account: s.connected_account || '',
    connected_rank: s.connected_rank || '',
    last_sync_at: s.last_sync_at || null,
    last_sync_status: s.last_sync_status || 'idle',
    last_sync_message: s.last_sync_message || '',
    last_fetched_count: Number(s.last_fetched_count || 0),
  };
}

function isJwtExpired(jwt) {
  if (!jwt) return true;
  const parts = jwt.split('.');
  if (parts.length !== 3) return true;
  try {
    const payload = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (!payload.exp) return true;
    return Date.now() / 1000 >= payload.exp - 60;
  } catch {
    return true;
  }
}

async function ensureAccessToken(s, forceRefresh = false) {
  const base = (s.api_base || 'https://api.thosansale.com/api').replace(/\/+$/, '');
  const access = decryptSecret(s.access_token_enc);
  const refresh = decryptSecret(s.refresh_token_enc);
  const username = decryptSecret(s.username_enc);
  const password = decryptSecret(s.password_enc);

  if (!forceRefresh && access && !isJwtExpired(access)) {
    return { access, refresh, changed: false };
  }

  if (refresh) {
    const r = await fetch(`${base}/users/login/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (r.ok) {
      const d = await r.json();
      if (d.access) return { access: d.access, refresh: d.refresh || refresh, changed: true };
    }
  }

  if (username && password) {
    const r = await fetch(`${base}/users/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ username: username.trim(), password }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.access) {
      return { access: d.access, refresh: d.refresh || '', changed: true };
    }
    throw new Error(d.detail || d.error || `Đăng nhập ThoSanSale thất bại (HTTP ${r.status})`);
  }

  if (access) return { access, refresh, changed: false };
  throw new Error('Chưa nhập tài khoản hoặc Refresh Token ThoSanSale trong Admin');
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
}

function pushLog(state, log) {
  if (!Array.isArray(state.sync_logs)) state.sync_logs = [];
  state.sync_logs.unshift({ id: nextId(state, 'logs'), ...log, created_at: nowIso() });
  if (state.sync_logs.length > 60) state.sync_logs = state.sync_logs.slice(0, 60);
}

export async function testThoSanSaleConnection() {
  const state = await readState();
  const s = state.sync_settings || {};
  const base = (s.api_base || 'https://api.thosansale.com/api').replace(/\/+$/, '');
  const tok = await ensureAccessToken(s, true);

  const meRes = await fetch(`${base}/users/me/`, {
    headers: { Authorization: `Bearer ${tok.access}`, Accept: 'application/json' },
  });
  const me = await meRes.json().catch(() => ({}));
  if (!meRes.ok) throw new Error(me.detail || me.error || `Lỗi xác thực ThoSanSale (HTTP ${meRes.status})`);

  const account = me.username || me.email || 'Connected';
  const rank = me.rank || 'none';

  await mutateState((st) => {
    st.sync_settings.access_token_enc = encryptSecret(tok.access);
    if (tok.refresh) st.sync_settings.refresh_token_enc = encryptSecret(tok.refresh);
    st.sync_settings.connected_account = account;
    st.sync_settings.connected_rank = rank;
    st.sync_settings.last_sync_status = 'ok';
    st.sync_settings.last_sync_message = `Kết nối thành công tài khoản ${account} (Hạng ${rank})`;
  });

  return { connected_account: account, connected_rank: rank, message: `Kết nối thành công tới ThoSanSale (${account} • Hạng ${rank})` };
}

export async function syncThoSanSaleNow(req = null, throwOnError = true) {
  if (syncInFlight) return { status: 'skipped', message: 'Phiên đồng bộ khác đang chạy' };
  syncInFlight = true;
  const t0 = Date.now();

  try {
    const readSt = await readState();
    const s = readSt.sync_settings || {};
    const safe = sanitizeSyncSettings(s);
    if (!safe.is_ready) {
      const msg = 'Chưa cấu hình tài khoản ThoSanSale trong Admin';
      if (throwOnError) throw new Error(msg);
      return { status: 'auth_required', message: msg };
    }

    const base = (s.api_base || 'https://api.thosansale.com/api').replace(/\/+$/, '');
    let tok = await ensureAccessToken(s, false);

    // Fetch all paginated tasks
    let url = `${base}/tasks/`;
    const remoteTasks = [];
    let guard = 0;
    while (url && guard < 20) {
      guard++;
      let res = await fetch(url, { headers: { Authorization: `Bearer ${tok.access}`, Accept: 'application/json' } });
      if (res.status === 401) {
        tok = await ensureAccessToken(s, true);
        res = await fetch(url, { headers: { Authorization: `Bearer ${tok.access}`, Accept: 'application/json' } });
      }
      if (!res.ok) throw new Error(`ThoSanSale API trả về lỗi HTTP ${res.status}`);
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

    const summaryStats = await mutateState((state) => {
      if (tok.changed) {
        state.sync_settings.access_token_enc = encryptSecret(tok.access);
        if (tok.refresh) state.sync_settings.refresh_token_enc = encryptSecret(tok.refresh);
      }
      const cfg = state.sync_settings;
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
            raw_payload: rt,
            created_at: rt.created_at || nowIso(),
            last_synced_at: nowIso(),
          };
          state.tasks.push(taskObj);
          added++;
          newlyAddedForTg.push(taskObj);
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
          existing.raw_payload = rt;
          existing.last_synced_at = nowIso();

          if (slotsChanged || contentChanged) {
            updated++;
            pushEvent(state, slotsChanged && !contentChanged ? 'slots_changed' : 'task_updated', existing.id, { task_id: existing.id, remaining_submissions: remSub, status: existing.status });
          }
        }
      }

      for (const t of state.tasks) {
        if (t.external_source === 'thosansale' && t.status === 'active' && !seenExtIds.has(Number(t.external_task_id))) {
          t.status = 'sold_out';
          t.remaining_submissions = 0;
          t.last_synced_at = nowIso();
          closed++;
          pushEvent(state, 'task_closed', t.id, { task_id: t.id, title: t.title });
        }
      }

      if (added > 0 && added <= 6) {
        for (const u of state.users.filter((x) => x.is_active)) {
          state.notifications.unshift({
            id: nextId(state, 'notifications'),
            user_id: u.id,
            title: `Có ${added} kèo săn sale mới realtime!`,
            body: 'Hệ thống OrderX vừa đồng bộ nhiệm vụ mới từ ThoSanSale. Vào nhận kèo ngay!',
            type: 'task',
            link: '/tasks',
            is_read: false,
            created_at: nowIso(),
          });
        }
      }

      const message = `Đồng bộ thành công ${seenExtIds.size} kèo (+${added} mới, ~${updated} cập nhật, -${closed} hết slot) trong ${duration}ms`;
      cfg.last_sync_at = nowIso();
      cfg.last_sync_status = 'ok';
      cfg.last_sync_message = message;
      cfg.last_fetched_count = seenExtIds.size;
      pushLog(state, { status: 'ok', fetched_count: seenExtIds.size, added_count: added, updated_count: updated, closed_count: closed, duration_ms: duration, message });
      finalStateForTg = state;
      return { status: 'ok', fetched: seenExtIds.size, added, updated, closed, duration_ms: duration, message };
    });

    if (newlyAddedForTg.length > 0 && finalStateForTg) {
      await dispatchTelegramEvent(finalStateForTg, 'new_tasks', { tasks: newlyAddedForTg }, req, false).catch(() => {});
    }

    return summaryStats;
  } catch (err) {
    const duration = Math.max(1, Date.now() - t0);
    await mutateState((st) => {
      st.sync_settings.last_sync_at = nowIso();
      st.sync_settings.last_sync_status = 'error';
      st.sync_settings.last_sync_message = err.message;
      pushLog(st, { status: 'error', fetched_count: 0, added_count: 0, updated_count: 0, closed_count: 0, duration_ms: duration, message: err.message });
    }).catch(() => {});
    if (throwOnError) throw err;
    return { status: 'error', duration_ms: duration, message: err.message };
  } finally {
    syncInFlight = false;
  }
}

export async function maybeAutoSync(req = null) {
  const st = await readState();
  const safe = sanitizeSyncSettings(st.sync_settings);
  if (!safe.enabled || !safe.is_ready) return false;
  if (safe.last_sync_at) {
    const lastTs = Date.parse(String(safe.last_sync_at).replace(' ', 'T') + '+07:00');
    if (!Number.isNaN(lastTs) && (Date.now() - lastTs) < safe.sync_interval_sec * 1000) {
      return false;
    }
  }
  await syncThoSanSaleNow(req, false);
  return true;
}

export async function fetchLiveSlotStatus(task) {
  if (task.external_source !== 'thosansale' || !task.external_task_id) return null;
  const st = await readState();
  const s = st.sync_settings || {};
  if (!sanitizeSyncSettings(s).is_ready) return null;
  try {
    const base = (s.api_base || 'https://api.thosansale.com/api').replace(/\/+$/, '');
    let tok = await ensureAccessToken(s, false);
    const url = `${base}/tasks/${task.external_task_id}/slot-status/`;
    let res = await fetch(url, { headers: { Authorization: `Bearer ${tok.access}`, Accept: 'application/json' } });
    if (res.status === 401) {
      tok = await ensureAccessToken(s, true);
      res = await fetch(url, { headers: { Authorization: `Bearer ${tok.access}`, Accept: 'application/json' } });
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
  const r = await fetch(imageUrl, { headers: { 'User-Agent': 'OrderX-MediaProxy/2.0' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const ct = (r.headers.get('content-type') || 'image/jpeg').split(';')[0];
  if (!ct.startsWith('image/')) throw new Error('Không phải tệp ảnh');
  return { mime: ct, buffer: Buffer.from(await r.arrayBuffer()) };
}
