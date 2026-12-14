// Unified OrderX Vercel Serverless API Router (1 single function covering all REST routes)
import { BUSINESS, RANKS, VN_BANKS } from '../lib/banks.js';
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
  getStorageMode,
  loadMediaFile,
  mutateState,
  nextId,
  nowIso,
  readState,
  saveMediaDataUrl,
} from '../lib/store.js';
import {
  detectPlatform,
  fetchLiveSlotStatus,
  maybeAutoSync,
  proxyAllowedImage,
  recalculateAllSyncedTaskPrices,
  sanitizeSyncSettings,
  syncThoSanSaleNow,
  testThoSanSaleConnection,
} from '../lib/sync.js';
import {
  dispatchTelegramEvent,
  fetchBotInfo,
  getPublicOrigin,
  registerBotWebhook,
} from '../lib/telegram.js';

function json(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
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

function calcDaysActive(createdAt) {
  const ts = Date.parse(String(createdAt || '').replace(' ', 'T') + '+07:00');
  if (Number.isNaN(ts)) return 1;
  return Math.max(1, Math.floor((Date.now() - ts) / 86400000) + 1);
}

function sanitizeUser(u) {
  if (!u) return null;
  const copy = { ...u };
  delete copy.password_hash;
  copy.balance = Number(copy.balance || 0);
  copy.total_task_earnings = Number(copy.total_task_earnings || 0);
  copy.total_referral_bonuses = Number(copy.total_referral_bonuses || 0);
  copy.completed_tasks_count = Number(copy.completed_tasks_count || 0);
  copy.days_active = calcDaysActive(copy.created_at);
  copy.has_bank_info = Boolean(String(copy.bank_name || '').trim() && String(copy.bank_account_number || '').trim() && String(copy.bank_account_holder_name || '').trim());
  return copy;
}

function getCurrentUser(state, req) {
  const cookies = parseCookies(req);
  const decoded = verifySessionToken(cookies.orderx_session);
  if (!decoded) return null;
  const u = (state.users || []).find((x) => Number(x.id) === Number(decoded.uid) && x.is_active !== false);
  return u || null;
}

function formatTaskForClient(t, accSet = new Set(), subSet = new Set()) {
  const effective = t.local_price_override != null ? Number(t.local_price_override) : Number(t.effective_target_price || 0);
  const imgs = (t.template_images || []).map((img) => ({
    ...img,
    proxy_url: img?.url && String(img.url).includes('thosansale.com') ? `/api/media-proxy?url=${encodeURIComponent(img.url)}` : (img?.url || ''),
  }));
  return {
    id: Number(t.id),
    external_source: t.external_source || 'orderx',
    external_task_id: t.external_task_id != null ? Number(t.external_task_id) : null,
    title: t.title,
    description: t.description || '',
    platform: t.platform || 'tiktok',
    group_name: t.group_name || '',
    address_name: t.address_name || '',
    address_detail: t.address_detail || '',
    base_target_price: Number(t.base_target_price || effective),
    effective_target_price: effective,
    local_price_override: t.local_price_override != null ? Number(t.local_price_override) : null,
    bonus: Number(t.bonus || 0),
    earning_min: Number(t.earning_min || 0),
    earning_max: Number(t.earning_max || 0),
    max_submissions: t.max_submissions != null ? Number(t.max_submissions) : null,
    remaining_submissions: t.remaining_submissions != null ? Number(t.remaining_submissions) : null,
    status: t.status || 'active',
    is_priority: Boolean(t.is_priority),
    tags: t.tags || [],
    order_items: t.order_items || [],
    template_images: imgs,
    instruction_video: t.instruction_video || null,
    is_accepted: accSet.has(Number(t.id)),
    has_submission: subSet.has(Number(t.id)),
    last_synced_at: t.last_synced_at || null,
    created_at: t.created_at || '',
  };
}

function getVisibleTasks(state, userId) {
  const cfg = state.sync_settings || {};
  const hasLive = (state.tasks || []).some((t) => t.external_source === 'thosansale' && t.status === 'active');
  const rows = (state.tasks || []).filter((t) => {
    if (t.status !== 'active') return false;
    if (hasLive && cfg.hide_demo_when_live !== false && t.external_source === 'demo') return false;
    return true;
  });
  rows.sort((a, b) => (b.is_priority ? 1 : 0) - (a.is_priority ? 1 : 0) || b.id - a.id);

  const accSet = new Set((state.task_acceptances || []).filter((a) => Number(a.user_id) === Number(userId)).map((a) => Number(a.task_id)));
  const subSet = new Set((state.submissions || []).filter((s) => Number(s.user_id) === Number(userId) && !s.is_deleted).map((s) => Number(s.task_id)));
  const latestEventId = (state.sync_events || []).reduce((m, e) => Math.max(m, Number(e.id || 0)), 0);
  const safeSync = sanitizeSyncSettings(cfg);

  return {
    tasks: rows.map((r) => formatTaskForClient(r, accSet, subSet)),
    latest_event_id: latestEventId,
    sync: {
      enabled: safeSync.enabled,
      connected: safeSync.is_ready,
      status: safeSync.last_sync_status,
      message: safeSync.last_sync_message,
      last_sync_at: safeSync.last_sync_at,
      live_synced_count: (state.tasks || []).filter((t) => t.external_source === 'thosansale' && t.status === 'active').length,
      telegram_bot_url: safeSync.telegram_bot_url,
      zalo_group_url: safeSync.zalo_group_url,
    },
  };
}

function addNotification(state, userId, title, body, type = 'info', link = '') {
  state.notifications.unshift({
    id: nextId(state, 'notifications'),
    user_id: Number(userId),
    title,
    body,
    type,
    link,
    is_read: false,
    created_at: nowIso(),
  });
  if (state.notifications.length > 600) state.notifications = state.notifications.slice(0, 600);
}

function evaluateRankUpgrade(state, user) {
  if (!user || user.rank === 'team_leader' || user.role === 'team_leader') return null;
  const orders = Number(user.completed_tasks_count || 0);
  const days = calcDaysActive(user.created_at);
  let target = 'none';
  if (orders >= 30 && days >= 30) target = 'diamond';
  else if (orders >= 15 && days >= 15) target = 'gold';
  else if (orders >= 5 && days >= 5) target = 'silver';
  const order = { none: 0, silver: 1, gold: 2, diamond: 3 };
  if ((order[target] || 0) > (order[user.rank] || 0)) {
    user.rank = target;
    addNotification(state, user.id, `Chúc mừng thăng hạng ${target.toUpperCase()}!`, 'Tài khoản OrderX của bạn đã tự động nâng cấp hạng mới.', 'success', '/profile');
    return target;
  }
  return null;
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

    // ==================== PUBLIC OVERVIEW & CONFIG ====================
    if (routePath === '/public/overview' && method === 'GET') {
      const state = await readState();
      const visible = getVisibleTasks(state, 0);
      const safeSync = sanitizeSyncSettings(state.sync_settings);
      return json(res, 200, {
        active_count: visible.tasks.length,
        user_count: 10420 + (state.users || []).length,
        preview_tasks: visible.tasks.slice(0, 4),
        banks: VN_BANKS,
        ranks: RANKS,
        telegram_bot_url: safeSync.telegram_bot_url,
        zalo_group_url: safeSync.zalo_group_url,
        me: sanitizeUser(getCurrentUser(state, req)),
      });
    }

    // ==================== AUTHENTICATION ====================
    if (routePath === '/auth/register' && method === 'POST') {
      const d = await readJson(req);
      const username = String(d.username || '').trim();
      const email = String(d.email || '').trim().toLowerCase();
      const password = String(d.password || '');
      const confirm = String(d.confirm_password || '');
      const zaloPhone = String(d.zalo_phone || '').trim();
      const role = d.role === 'team_leader' ? 'team_leader' : 'user';
      const refCode = String(d.referrer_code || '').trim().toUpperCase();

      if (!/^[a-zA-Z0-9_]{3,32}$/.test(username)) return json(res, 422, { error: 'Tên đăng nhập 3–32 ký tự, viết liền không dấu và không khoảng trắng' });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 422, { error: 'Email không hợp lệ' });
      if (password.length < 6) return json(res, 422, { error: 'Mật khẩu tối thiểu 6 ký tự' });
      if (password !== confirm) return json(res, 422, { error: 'Mật khẩu xác nhận không khớp' });

      let tgState = null;
      const created = await mutateState((state) => {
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
          is_active: true, created_at: nowIso(),
        };
        state.users.push(user);
        addNotification(state, id, 'Chào mừng gia nhập OrderX!', 'Liên kết tài khoản ngân hàng trong Hồ sơ và bắt đầu nhận kèo săn sale ngay!', 'success', '/profile/bank-info');
        tgState = state;
        return user;
      });

      if (tgState) await dispatchTelegramEvent(tgState, 'new_user', { username, role, zalo_phone: zaloPhone }, req, false).catch(() => {});
      setSessionCookie(res, signSessionToken({ uid: created.id, role: created.role }), req);
      return json(res, 201, { message: 'Đăng ký thành công!', user: sanitizeUser(created), redirect: '/tasks' });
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
      return json(res, 200, { message: 'Đăng nhập thành công', user: sanitizeUser(user), redirect: user.role === 'admin' ? '/admin' : '/tasks' });
    }

    if (routePath === '/auth/send-otp' && method === 'POST') {
      const d = await readJson(req);
      const email = String(d.email || '').trim().toLowerCase();
      const purpose = d.purpose === 'reset' ? 'reset' : 'login';
      const code = String(Math.floor(100000 + Math.random() * 900000));
      await mutateState((state) => {
        const u = state.users.find((x) => x.email.toLowerCase() === email && x.is_active !== false);
        if (!u) throw new Error('Không tìm thấy tài khoản gắn với Email này');
        state.otp_codes.push({ id: nextId(state, 'otps'), email, purpose, code, expires_at: Date.now() + 600000, used: false });
      });
      return json(res, 200, { message: 'Mã OTP 6 số đã được tạo (hiệu lực 10 phút)', demo_otp: code });
    }

    if (routePath === '/auth/login-otp' && method === 'POST') {
      const d = await readJson(req);
      const email = String(d.email || '').trim().toLowerCase();
      const code = String(d.otp || '').trim();
      const user = await mutateState((state) => {
        const otp = [...state.otp_codes].reverse().find((o) => o.email === email && o.purpose === 'login' && o.code === code && !o.used && o.expires_at >= Date.now());
        if (!otp) throw new Error('Mã OTP không đúng hoặc đã hết hạn');
        const u = state.users.find((x) => x.email.toLowerCase() === email && x.is_active !== false);
        if (!u) throw new Error('Tài khoản không tồn tại');
        otp.used = true;
        return u;
      });
      setSessionCookie(res, signSessionToken({ uid: user.id, role: user.role }), req);
      return json(res, 200, { message: 'Đăng nhập OTP thành công', user: sanitizeUser(user), redirect: user.role === 'admin' ? '/admin' : '/tasks' });
    }

    if (routePath === '/auth/reset-password' && method === 'POST') {
      const d = await readJson(req);
      const email = String(d.email || '').trim().toLowerCase();
      const code = String(d.otp || '').trim();
      const newPw = String(d.new_password || '');
      if (newPw.length < 6) return json(res, 422, { error: 'Mật khẩu mới tối thiểu 6 ký tự' });
      await mutateState((state) => {
        const otp = [...state.otp_codes].reverse().find((o) => o.email === email && o.purpose === 'reset' && o.code === code && !o.used && o.expires_at >= Date.now());
        if (!otp) throw new Error('Mã OTP không đúng hoặc đã hết hạn');
        const u = state.users.find((x) => x.email.toLowerCase() === email);
        if (!u) throw new Error('Tài khoản không tồn tại');
        u.password_hash = hashPassword(newPw);
        otp.used = true;
      });
      return json(res, 200, { message: 'Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay.' });
    }

    if (routePath === '/auth/logout' && method === 'POST') {
      clearSessionCookie(res);
      return json(res, 200, { message: 'Đã đăng xuất', redirect: '/login' });
    }

    // ==================== AUTH GUARD FOR ALL REMAINING ROUTES ====================
    const state = await readState();
    const user = getCurrentUser(state, req);
    if (!user) return json(res, 401, { error: 'Vui lòng đăng nhập để tiếp tục' });

    if (routePath === '/auth/me' && method === 'GET') {
      return json(res, 200, {
        user: sanitizeUser(user),
        banks: VN_BANKS,
        ranks: RANKS,
        sync: sanitizeSyncSettings(state.sync_settings),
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
      return json(res, 200, { message: 'Đã cập nhật hồ sơ!', user: sanitizeUser(updated) });
    }

    if (routePath === '/profile/change-password' && method === 'POST') {
      const d = await readJson(req);
      if (!verifyPassword(String(d.current_password || ''), user.password_hash)) return json(res, 422, { error: 'Mật khẩu hiện tại không đúng' });
      if (String(d.new_password || '').length < 6) return json(res, 422, { error: 'Mật khẩu mới tối thiểu 6 ký tự' });
      await mutateState((st) => {
        const u = st.users.find((x) => x.id === user.id);
        u.password_hash = hashPassword(String(d.new_password));
      });
      return json(res, 200, { message: 'Đổi mật khẩu thành công!' });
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
      if (holder.length < 3) return json(res, 422, { error: 'Chủ tài khoản không hợp lệ (viết IN HOA không dấu)' });
      if (!/^[0-9]{6,20}$/.test(acc)) return json(res, 422, { error: 'Số tài khoản chỉ gồm 6–20 chữ số' });
      if (!VN_BANKS.includes(bank)) return json(res, 422, { error: 'Vui lòng chọn ngân hàng hợp lệ' });
      if (branch.length < 2) return json(res, 422, { error: 'Vui lòng nhập tên chi nhánh' });

      let tgState = null;
      const reqItem = await mutateState((st) => {
        if (st.payment_info_requests.some((r) => r.user_id === user.id && r.status === 'pending')) {
          throw new Error('Bạn đang có một yêu cầu đổi ngân hàng chờ Admin duyệt');
        }
        const item = {
          id: nextId(st, 'bankReqs'), user_id: user.id,
          requested_account_holder_name: holder, requested_account_number: acc,
          requested_bank_name: bank, requested_bank_branch: branch,
          status: 'pending', admin_notes: '', processed_at: null, created_at: nowIso(),
        };
        st.payment_info_requests.push(item);
        tgState = st;
        return item;
      });
      if (tgState) await dispatchTelegramEvent(tgState, 'new_bank_request', { username: user.username, bank_name: bank, account_number: acc, holder_name: holder, branch }, req, false).catch(() => {});
      return json(res, 201, { message: 'Đã gửi yêu cầu cập nhật ngân hàng!', request: reqItem });
    }

    // ==================== TASKS & REALTIME POLL ====================
    if (routePath === '/tasks' && method === 'GET') {
      await maybeAutoSync(req);
      const fresh = await readState();
      return json(res, 200, getVisibleTasks(fresh, user.id));
    }

    const mTaskDetail = routePath.match(/^\/tasks\/(\d+)$/);
    if (mTaskDetail && method === 'GET') {
      const id = Number(mTaskDetail[1]);
      const t = (state.tasks || []).find((x) => Number(x.id) === id && x.status !== 'hidden');
      if (!t) return json(res, 404, { error: 'Nhiệm vụ không tồn tại' });
      const accSet = new Set((state.task_acceptances || []).filter((a) => a.user_id === user.id).map((a) => Number(a.task_id)));
      const subSet = new Set((state.submissions || []).filter((s) => s.user_id === user.id && !s.is_deleted).map((s) => Number(s.task_id)));
      return json(res, 200, { task: formatTaskForClient(t, accSet, subSet) });
    }

    const mTaskAccept = routePath.match(/^\/tasks\/(\d+)\/accept$/);
    if (mTaskAccept && method === 'POST') {
      const id = Number(mTaskAccept[1]);
      await mutateState((st) => {
        const t = st.tasks.find((x) => Number(x.id) === id && x.status === 'active');
        if (!t) throw new Error('Nhiệm vụ đã hết slot hoặc không còn khả dụng');
        if (!st.task_acceptances.some((a) => a.user_id === user.id && a.task_id === id)) {
          st.task_acceptances.push({ user_id: user.id, task_id: id, accepted_at: nowIso() });
        }
      });
      return json(res, 200, { message: 'Đã nhận nhiệm vụ thành công!', task_id: id, is_accepted: true });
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
      await maybeAutoSync(req);
      const fresh = await readState();
      const freshUser = fresh.users.find((u) => u.id === user.id) || user;
      const since = Math.max(0, Number(parsedUrl.searchParams.get('since') || 0));
      const events = (fresh.sync_events || []).filter((e) => Number(e.id) > since).slice(-50);
      const latestId = (fresh.sync_events || []).reduce((m, e) => Math.max(m, Number(e.id || 0)), 0);
      const unreadNotif = (fresh.notifications || []).filter((n) => n.user_id === user.id && !n.is_read).length;
      const userRoom = (fresh.support_rooms || []).find((r) => r.user_id === user.id);
      const unreadChat = userRoom
        ? (fresh.support_messages || []).filter((m) => m.room_id === userRoom.id && m.sender_role === 'admin' && !m.is_read_by_user).length
        : 0;
      const vis = getVisibleTasks(fresh, user.id);
      const out = {
        latest_event_id: latestId,
        events,
        unread_notifications: unreadNotif,
        unread_support: unreadChat,
        user_balance: Number(freshUser.balance || 0),
        sync: vis.sync,
      };
      if (parsedUrl.searchParams.get('include_tasks') === '1' && events.length > 0) {
        out.tasks = vis.tasks;
      }
      return json(res, 200, out);
    }

    // ==================== SUBMISSIONS (100% ORDERX + GROUP TELEGRAM REALTIME!) ====================
    if (routePath === '/submissions' && method === 'POST') {
      const d = await readJson(req);
      const taskId = Number(d.task_id || 0);
      const purchasePrice = Number(d.purchase_price || 0);
      const orderCode = String(d.order_code || '').trim();
      const userNote = String(d.user_note || '').trim();
      const imgDataUrls = Array.isArray(d.images) ? d.images : [];

      if (!orderCode) return json(res, 422, { error: 'Mã đơn hàng là bắt buộc' });
      if (purchasePrice <= 0) return json(res, 422, { error: 'Giá mua phải lớn hơn 0 VNĐ' });
      if (imgDataUrls.length === 0) return json(res, 422, { error: 'Vui lòng tải lên ít nhất 1 ảnh bằng chứng đơn hàng' });
      if (imgDataUrls.length > 10) return json(res, 422, { error: 'Tối đa 10 ảnh mỗi đơn hàng' });

      const savedUrls = [];
      for (const du of imgDataUrls) {
        savedUrls.push(await saveMediaDataUrl(du));
      }

      let tgState = null;
      let tgPayload = null;
      const sub = await mutateState((st) => {
        const task = st.tasks.find((t) => Number(t.id) === taskId && t.status === 'active');
        if (!task) throw new Error('Nhiệm vụ không tồn tại hoặc đã kết thúc');
        if (st.submissions.some((s) => !s.is_deleted && s.status !== 'rejected' && s.order_code.toLowerCase() === orderCode.toLowerCase())) {
          throw new Error('Mã đơn hàng này đã được nộp trên hệ thống OrderX');
        }
        const targetPrice = task.local_price_override != null ? Number(task.local_price_override) : Number(task.effective_target_price || 0);
        const bonus = Number(task.bonus || 0);
        const est = (targetPrice - purchasePrice) + bonus;

        if (!st.task_acceptances.some((a) => a.user_id === user.id && a.task_id === taskId)) {
          st.task_acceptances.push({ user_id: user.id, task_id: taskId, accepted_at: nowIso() });
        }

        const item = {
          id: nextId(st, 'submissions'), user_id: user.id, task_id: taskId,
          task_title_snapshot: task.title, platform_snapshot: task.platform || 'tiktok',
          target_price_snapshot: targetPrice, bonus_snapshot: bonus, purchase_price: purchasePrice,
          estimated_earning: est, final_earning: 0, order_code: orderCode, tracking_code: '',
          user_note: userNote, proof_images: savedUrls, delivery_images: [], delivery_date: '', shipper_name: '',
          status: 'pending', is_admin_approved: false, admin_note: '', admin_reviewed_at: null,
          can_resubmit: false, parent_submission_id: null, resubmitted_submission_id: null, is_deleted: false, created_at: nowIso(),
        };
        st.submissions.push(item);

        if (task.external_source !== 'thosansale' && task.remaining_submissions != null && task.remaining_submissions > 0) {
          task.remaining_submissions = Math.max(0, task.remaining_submissions - 1);
          if (task.remaining_submissions === 0) task.status = 'sold_out';
        }
        tgState = st;
        tgPayload = { username: user.username, task_title: task.title, order_code: orderCode, purchase_price: purchasePrice, target_price: targetPrice, estimated_earning: est };
        return item;
      });

      // Immediately notify Group Telegram realtime!
      if (tgState && tgPayload) {
        await dispatchTelegramEvent(tgState, 'new_submission', tgPayload, req, false).catch(() => {});
      }
      return json(res, 201, { message: 'Nộp bằng chứng thành công! Đã lưu lên OrderX & báo Group Telegram.', submission: sub });
    }

    if (routePath === '/submissions/my-history' && method === 'GET') {
      const items = (state.submissions || []).filter((s) => Number(s.user_id) === Number(user.id) && !s.is_deleted).sort((a, b) => b.id - a.id);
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
      const sub = await mutateState((st) => {
        const s = st.submissions.find((x) => x.id === id && x.user_id === user.id && !x.is_deleted);
        if (!s) throw new Error('Không tìm thấy bài nộp');
        if (s.status === 'completed' || s.status === 'rejected') throw new Error('Không thể sửa mã vận đơn lúc này');
        s.tracking_code = String(d.tracking_code || '').trim();
        return s;
      });
      return json(res, 200, { message: 'Đã cập nhật mã vận đơn', submission: sub });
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
        if (!s.is_admin_approved || s.status !== 'pending') throw new Error('Đơn phải ở trạng thái Admin đã duyệt mới có thể báo giao');
        s.delivery_images = savedUrls;
        s.delivery_date = deliveryDate;
        s.shipper_name = shipperName;
        s.status = 'exported_for_review';
        tgState = st;
        return s;
      });
      if (tgState) {
        await dispatchTelegramEvent(tgState, 'delivery_confirmed', { username: user.username, submission_id: id, order_code: sub.order_code, delivery_date: deliveryDate, shipper_name: shipperName }, req, false).catch(() => {});
      }
      return json(res, 200, { message: 'Đã báo giao thành công!', submission: sub });
    }

    const mResub = routePath.match(/^\/submissions\/(\d+)\/resubmit$/);
    if (mResub && method === 'POST') {
      const id = Number(mResub[1]);
      const d = await readJson(req);
      const imgs = Array.isArray(d.images) ? d.images : [];
      const savedUrls = [];
      for (const du of imgs.slice(0, 10)) savedUrls.push(await saveMediaDataUrl(du));

      const created = await mutateState((st) => {
        const old = st.submissions.find((x) => x.id === id && x.user_id === user.id && !x.is_deleted);
        if (!old || old.status !== 'rejected' || !old.can_resubmit || old.resubmitted_submission_id) {
          throw new Error('Bài nộp không đủ điều kiện nộp lại');
        }
        const price = Number(d.purchase_price || old.purchase_price);
        const est = (Number(old.target_price_snapshot) - price) + Number(old.bonus_snapshot || 0);
        const newSub = {
          ...old,
          id: nextId(st, 'submissions'),
          purchase_price: price,
          estimated_earning: est,
          order_code: String(d.order_code || old.order_code).trim(),
          user_note: String(d.user_note || '').trim(),
          proof_images: savedUrls.length > 0 ? savedUrls : old.proof_images,
          status: 'pending', is_admin_approved: false, admin_note: '', admin_reviewed_at: null,
          can_resubmit: false, parent_submission_id: old.id, resubmitted_submission_id: null, created_at: nowIso(),
        };
        old.resubmitted_submission_id = newSub.id;
        old.can_resubmit = false;
        st.submissions.push(newSub);
        return newSub;
      });
      return json(res, 201, { message: 'Đã nộp lại đơn hàng thành công!', submission: created });
    }

    const mDel = routePath.match(/^\/submissions\/(\d+)\/delete$/);
    if (mDel && method === 'POST') {
      const id = Number(mDel[1]);
      await mutateState((st) => {
        const s = st.submissions.find((x) => x.id === id && x.user_id === user.id && !x.is_deleted);
        if (!s) throw new Error('Không tìm thấy bài nộp');
        if (s.status === 'completed') throw new Error('Không thể xóa đơn đã hoàn thành đối soát');
        s.is_deleted = true;
      });
      return json(res, 200, { message: 'Đã xóa bài nộp' });
    }

    // ==================== FINANCES & REFERRALS ====================
    if (routePath === '/finances/overview' && method === 'GET') {
      const incomes = (state.income_transactions || []).filter((t) => t.user_id === user.id).sort((a, b) => b.id - a.id);
      const wds = (state.withdrawal_requests || []).filter((w) => w.user_id === user.id).sort((a, b) => b.id - a.id);
      const pendingWithdraw = wds.filter((w) => w.status === 'pending').reduce((s, x) => s + Number(x.amount || 0), 0);
      const totalWithdrawn = wds.filter((w) => w.status === 'approved').reduce((s, x) => s + Number(x.amount || 0), 0);
      return json(res, 200, {
        balance: Number(user.balance || 0),
        pending_withdraw: pendingWithdraw,
        total_withdrawn: totalWithdrawn,
        min_withdrawal: BUSINESS.MIN_WITHDRAWAL,
        user: sanitizeUser(user),
        income_history: incomes,
        withdrawal_history: wds,
      });
    }

    if (routePath === '/finances/withdrawals' && method === 'POST') {
      const d = await readJson(req);
      const amount = Number(d.amount || 0);
      if (amount < BUSINESS.MIN_WITHDRAWAL) return json(res, 422, { error: 'Số tiền rút tối thiểu là 20.001 VNĐ' });
      const uSafe = sanitizeUser(user);
      if (!uSafe.has_bank_info) return json(res, 422, { error: 'Bạn cần cập nhật và được duyệt thông tin ngân hàng trước khi rút tiền' });

      let tgState = null;
      const created = await mutateState((st) => {
        const u = st.users.find((x) => x.id === user.id);
        if (Number(u.balance) < amount) throw new Error('Số dư khả dụng không đủ');
        u.balance = Number(u.balance) - amount;
        const item = {
          id: nextId(st, 'withdrawals'), user_id: u.id, amount,
          bank_name: u.bank_name, bank_account_number: u.bank_account_number,
          bank_account_holder_name: u.bank_account_holder_name, bank_branch: u.bank_branch || 'Mặc định',
          status: 'pending', admin_notes: 'Chúng tôi sẽ xử lý thanh toán vào mỗi cuối ngày', processed_at: null, created_at: nowIso(),
        };
        st.withdrawal_requests.push(item);
        tgState = st;
        return item;
      });
      if (tgState) {
        await dispatchTelegramEvent(tgState, 'new_withdrawal', { request_id: created.id, username: user.username, amount, bank_name: created.bank_name, bank_account_number: created.bank_account_number, bank_account_holder_name: created.bank_account_holder_name }, req, false).catch(() => {});
      }
      return json(res, 201, { message: 'Tạo yêu cầu rút tiền thành công!', request: created });
    }

    if (routePath === '/finances/referrals' && method === 'GET') {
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
        if (!m.referral_activated) {
          pending.push({
            type: 'REFERRAL_ACTIVATION_BONUS', expected_amount: BUSINESS.REFERRAL_ACTIVATION_BONUS,
            from_username: m.username, task_title: subs[0]?.task_title_snapshot || 'Chưa đặt đơn đầu tiên',
            stage: subs.length > 0 ? 'first_order_in_progress' : 'waiting_first_order', created_at: m.created_at,
          });
          pendingTotal += BUSINESS.REFERRAL_ACTIVATION_BONUS;
        }
        for (const s of subs) {
          const comm = Math.round(Math.max(0, Number(s.estimated_earning || 0)) * BUSINESS.REFERRAL_COMMISSION_RATE);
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
        summary: { total_received: receivedTotal, total_pending: pendingTotal, transaction_count: completed.length, members_count: members.length },
        members, pending, completed,
      });
    }

    // ==================== SUPPORT CHAT & NOTIFICATIONS ====================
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
        tgState = st;
        return { ...item, sender_username: user.username };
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
      if (user.role !== 'admin') return json(res, 403, { error: 'Bạn không có quyền quản trị viên' });

      if (routePath === '/admin/overview' && method === 'GET') {
        const kpis = {
          total_users: (state.users || []).length,
          active_tasks: (state.tasks || []).filter((t) => t.status === 'active').length,
          synced_tasks: (state.tasks || []).filter((t) => t.external_source === 'thosansale' && t.status === 'active').length,
          pending_submissions: (state.submissions || []).filter((s) => !s.is_deleted && (s.status === 'pending' || s.status === 'exported_for_review')).length,
          pending_withdrawals: (state.withdrawal_requests || []).filter((w) => w.status === 'pending').length,
          pending_withdrawals_amount: (state.withdrawal_requests || []).filter((w) => w.status === 'pending').reduce((a, x) => a + Number(x.amount || 0), 0),
          pending_bank_requests: (state.payment_info_requests || []).filter((r) => r.status === 'pending').length,
          total_paid_rewards: (state.income_transactions || []).filter((t) => Number(t.amount) > 0).reduce((a, x) => a + Number(x.amount || 0), 0),
          unread_support_messages: (state.support_messages || []).filter((m) => m.sender_role === 'user' && !m.is_read_by_admin).length,
        };
        return json(res, 200, {
          kpis,
          storage_mode: getStorageMode(),
          public_origin: getPublicOrigin(req),
          sync: sanitizeSyncSettings(state.sync_settings),
        });
      }

      if (routePath === '/admin/sync' && method === 'GET') {
        return json(res, 200, {
          settings: sanitizeSyncSettings(state.sync_settings),
          logs: (state.sync_logs || []).slice(0, 25),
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
          if ('sync_interval_sec' in d) s.sync_interval_sec = Math.max(5, Math.min(300, Number(d.sync_interval_sec || 8)));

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
          if ('tg_notify_submissions' in d) s.tg_notify_submissions = Boolean(d.tg_notify_submissions);
          if ('tg_notify_withdrawals' in d) s.tg_notify_withdrawals = Boolean(d.tg_notify_withdrawals);
          if ('tg_notify_banks' in d) s.tg_notify_banks = Boolean(d.tg_notify_banks);
          if ('tg_notify_support' in d) s.tg_notify_support = Boolean(d.tg_notify_support);

          recalculateAllSyncedTaskPrices(st);
          return sanitizeSyncSettings(s);
        });
        return json(res, 200, { message: 'Đã lưu cấu hình & áp dụng giá chốt mới cho toàn bộ kèo!', settings: updated });
      }

      if (routePath === '/admin/sync/test' && method === 'POST') {
        const result = await testThoSanSaleConnection();
        return json(res, 200, result);
      }

      if (routePath === '/admin/sync/now' && method === 'POST') {
        const result = await syncThoSanSaleNow(req, true);
        const fresh = await readState();
        return json(res, 200, { result, settings: sanitizeSyncSettings(fresh.sync_settings), logs: (fresh.sync_logs || []).slice(0, 25) });
      }

      if (routePath === '/admin/telegram/verify' && method === 'POST') {
        const d = await readJson(req);
        const token = String(d.bot_token || '').trim() || decryptSecret(state.sync_settings?.telegram_bot_token_enc);
        const info = await fetchBotInfo(token);
        const botLink = info.username ? `https://t.me/${info.username}` : '';
        await mutateState((st) => {
          if (d.bot_token) st.sync_settings.telegram_bot_token_enc = encryptSecret(token);
          if (botLink && (!st.sync_settings.telegram_bot_url || st.sync_settings.telegram_bot_url === 'https://t.me')) {
            st.sync_settings.telegram_bot_url = botLink;
          }
        });
        return json(res, 200, { ok: true, bot: info, message: `Bot hợp lệ: @${info.username} (${info.first_name})` });
      }

      if (routePath === '/admin/telegram/setup-webhook' && method === 'POST') {
        const token = decryptSecret(state.sync_settings?.telegram_bot_token_enc) || (process.env.TELEGRAM_BOT_TOKEN || '').trim();
        const origin = getPublicOrigin(req);
        const webhookUrl = `${origin}/api/telegram/webhook`;
        const tgRes = await registerBotWebhook(token, webhookUrl);
        await mutateState((st) => {
          st.sync_settings.telegram_webhook_active = true;
          st.sync_settings.telegram_webhook_url = webhookUrl;
        });
        return json(res, 200, { ok: true, webhook_url: webhookUrl, message: `Đã kích hoạt Webhook Bot Telegram thành công (${webhookUrl})!`, telegram: tgRes });
      }

      if (routePath === '/admin/telegram/test' && method === 'POST') {
        const d = await readJson(req);
        if (d.sample_order) {
          await dispatchTelegramEvent(state, 'new_submission', {
            username: 'hunter1', task_title: 'X5 Lactor Hồng (Đơn Test Realtime)',
            order_code: 'OX' + Date.now().toString().slice(-8),
            purchase_price: 3690000, target_price: 3850000, estimated_earning: 160000,
          }, req, true);
          return json(res, 200, { message: 'Đã gửi thông báo ĐƠN HÀNG MỚI mẫu vào Group Telegram thành công!' });
        }
        await dispatchTelegramEvent(state, 'test', { message: 'Kết nối Bot Telegram từ OrderX Admin hoạt động hoàn hảo!' }, req, true);
        return json(res, 200, { message: 'Đã gửi tin nhắn test thành công tới Telegram!' });
      }

      if (routePath === '/admin/tasks' && method === 'GET') {
        const list = [...(state.tasks || [])].sort((a, b) => b.id - a.id).map((t) => formatTaskForClient(t));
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

        const id = await mutateState((st) => {
          const nid = nextId(st, 'tasks');
          st.tasks.push({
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
          });
          return nid;
        });
        return json(res, 201, { message: 'Đã tạo nhiệm vụ OrderX mới!', task_id: id });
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
        });
        return json(res, 200, { message: `Đã cập nhật nhiệm vụ #${id}` });
      }

      if (routePath === '/admin/submissions' && method === 'GET') {
        const filter = parsedUrl.searchParams.get('filter') || 'all';
        const list = (state.submissions || []).filter((s) => {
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

      const mAdmSub = routePath.match(/^\/admin\/submissions\/(\d+)\/review$/);
      if (mAdmSub && method === 'POST') {
        const id = Number(mAdmSub[1]);
        const d = await readJson(req);
        let tgState = null;
        let tgCompletePayload = null;
        const sub = await mutateState((st) => {
          const s = st.submissions.find((x) => x.id === id && !x.is_deleted);
          if (!s) throw new Error('Không tìm thấy bài nộp');
          const u = st.users.find((x) => x.id === s.user_id);

          if (d.action === 'approve') {
            s.is_admin_approved = true;
            s.status = 'pending';
            s.admin_note = String(d.admin_note || 'Admin đã duyệt thông tin đơn');
            s.admin_reviewed_at = nowIso();
            addNotification(st, s.user_id, 'Bài nộp đã được duyệt', `Đơn #${s.order_code} đã được duyệt. Nhớ cập nhật mã vận đơn & bấm "Báo đã giao"!`, 'info', '/history');
          } else if (d.action === 'complete') {
            if (s.status === 'completed') throw new Error('Bài nộp đã hoàn thành trước đó');
            const earn = d.final_earning != null && d.final_earning !== '' ? Number(d.final_earning) : Number(s.estimated_earning || 0);
            s.status = 'completed';
            s.is_admin_approved = true;
            s.final_earning = earn;
            s.admin_note = String(d.admin_note || 'Đã đối soát thành công và cộng tiền');
            s.admin_reviewed_at = nowIso();

            if (u) {
              u.balance = Number(u.balance || 0) + earn;
              u.total_task_earnings = Number(u.total_task_earnings || 0) + earn;
              u.completed_tasks_count = Number(u.completed_tasks_count || 0) + 1;
              st.income_transactions.push({
                id: nextId(st, 'income'), user_id: u.id, type: 'TASK_COMPLETION_REWARD', amount: earn,
                description: `Hoàn thành nhiệm vụ: ${s.task_title_snapshot} (Đơn #${s.order_code})`,
                related_submission_id: s.id, from_user_id: null, status: 'completed', created_at: nowIso(),
              });
              addNotification(st, u.id, 'Đối soát thành công!', `Bạn được cộng +${earn.toLocaleString('vi-VN')} ₫ từ "${s.task_title_snapshot}".`, 'success', '/withdrawals');

              // Referral activation bonus & 5% lifetime commission
              if (u.referred_by_id) {
                const ref = st.users.find((x) => x.id === u.referred_by_id);
                if (ref) {
                  if (!u.referral_activated) {
                    u.referral_activated = 1;
                    ref.balance = Number(ref.balance || 0) + BUSINESS.REFERRAL_ACTIVATION_BONUS;
                    ref.total_referral_bonuses = Number(ref.total_referral_bonuses || 0) + BUSINESS.REFERRAL_ACTIVATION_BONUS;
                    st.income_transactions.push({
                      id: nextId(st, 'income'), user_id: ref.id, type: 'REFERRAL_ACTIVATION_BONUS', amount: BUSINESS.REFERRAL_ACTIVATION_BONUS,
                      description: `Thưởng kích hoạt thành viên ${u.username} hoàn thành đơn đầu`, related_submission_id: s.id, from_user_id: u.id, status: 'completed', created_at: nowIso(),
                    });
                  }
                  const comm = Math.round(Math.max(0, earn) * BUSINESS.REFERRAL_COMMISSION_RATE);
                  if (comm > 0) {
                    ref.balance = Number(ref.balance || 0) + comm;
                    ref.total_referral_bonuses = Number(ref.total_referral_bonuses || 0) + comm;
                    st.income_transactions.push({
                      id: nextId(st, 'income'), user_id: ref.id, type: 'REFERRAL_COMMISSION', amount: comm,
                      description: `Hoa hồng 5% từ ${u.username} — ${s.task_title_snapshot}`, related_submission_id: s.id, from_user_id: u.id, status: 'completed', created_at: nowIso(),
                    });
                  }
                }
              }
              evaluateRankUpgrade(st, u);
              tgState = st;
              tgCompletePayload = { username: u.username, task_title: s.task_title_snapshot, final_earning: earn };
            }
          } else if (d.action === 'reject') {
            if (s.status === 'completed') throw new Error('Không thể từ chối bài đã hoàn thành');
            s.status = 'rejected';
            s.is_admin_approved = false;
            s.can_resubmit = d.can_resubmit !== false;
            s.admin_note = String(d.admin_note || 'Ảnh bằng chứng chưa hợp lệ');
            s.admin_reviewed_at = nowIso();
            addNotification(st, s.user_id, 'Bài nộp bị từ chối', `Đơn #${s.order_code}: ${s.admin_note}`, 'warning', '/history');
          } else {
            throw new Error('Hành động không hợp lệ');
          }
          return s;
        });
        if (tgState && tgCompletePayload) {
          await dispatchTelegramEvent(tgState, 'submission_completed', tgCompletePayload, req, false).catch(() => {});
        }
        return json(res, 200, { message: `Đã cập nhật bài nộp #${id}`, submission: sub });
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
        await mutateState((st) => {
          const w = st.withdrawal_requests.find((x) => x.id === id);
          if (!w || w.status !== 'pending') throw new Error('Yêu cầu không tồn tại hoặc đã xử lý');
          if (d.decision === 'approved') {
            w.status = 'approved';
            w.admin_notes = String(d.admin_notes || 'Đã chuyển khoản thành công');
            w.processed_at = nowIso();
            addNotification(st, w.user_id, 'Đã thanh toán yêu cầu rút tiền', `Đã chuyển ${Number(w.amount).toLocaleString('vi-VN')} ₫ về ${w.bank_name}.`, 'success', '/withdrawals');
          } else if (d.decision === 'rejected') {
            w.status = 'rejected';
            w.admin_notes = String(d.admin_notes || 'Từ chối & đã hoàn số dư');
            w.processed_at = nowIso();
            const u = st.users.find((x) => x.id === w.user_id);
            if (u) u.balance = Number(u.balance || 0) + Number(w.amount || 0);
            addNotification(st, w.user_id, 'Yêu cầu rút tiền bị từ chối (Đã hoàn ví)', w.admin_notes, 'warning', '/withdrawals');
          } else throw new Error('Quyết định không hợp lệ');
        });
        return json(res, 200, { message: `Đã xử lý yêu cầu rút tiền #${id}` });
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
        await mutateState((st) => {
          const r = st.payment_info_requests.find((x) => x.id === id);
          if (!r || r.status !== 'pending') throw new Error('Yêu cầu không tồn tại hoặc đã xử lý');
          if (d.decision === 'approved') {
            r.status = 'approved';
            r.admin_notes = 'Đã xác minh và cập nhật ngân hàng';
            r.processed_at = nowIso();
            const u = st.users.find((x) => x.id === r.user_id);
            if (u) {
              u.bank_name = r.requested_bank_name;
              u.bank_account_number = r.requested_account_number;
              u.bank_account_holder_name = r.requested_account_holder_name;
              u.bank_branch = r.requested_bank_branch;
            }
            addNotification(st, r.user_id, 'Thông tin ngân hàng đã được duyệt', 'Bạn đã có thể tạo yêu cầu rút tiền ngay.', 'success', '/withdrawals');
          } else {
            r.status = 'rejected';
            r.admin_notes = String(d.admin_notes || 'Thông tin ngân hàng chưa khớp');
            r.processed_at = nowIso();
            addNotification(st, r.user_id, 'Yêu cầu đổi ngân hàng bị từ chối', r.admin_notes, 'warning', '/profile/bank-info');
          }
        });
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
            const reason = String(d.reason || (delta > 0 ? 'Thưởng từ Admin OrderX' : 'Điều chỉnh trừ số dư'));
            st.income_transactions.push({
              id: nextId(st, 'income'), user_id: u.id,
              type: delta > 0 ? 'ADMIN_ADJUSTMENT_ADD' : 'ADMIN_ADJUSTMENT_SUBTRACT',
              amount: delta, description: reason, related_submission_id: null, from_user_id: null, status: 'completed', created_at: nowIso(),
            });
            addNotification(st, u.id, delta > 0 ? 'Nhận thưởng từ Admin' : 'Điều chỉnh số dư', `${delta > 0 ? '+' : ''}${delta.toLocaleString('vi-VN')} ₫ — ${reason}`, delta > 0 ? 'success' : 'warning', '/withdrawals');
          }
        });
        return json(res, 200, { message: `Đã cập nhật thành viên #${id}` });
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
        if (!text) return json(res, 422, { error: 'Nhập nội dung tin nhắn' });
        const saved = await mutateState((st) => {
          const room = st.support_rooms.find((r) => r.id === rid);
          if (!room) throw new Error('Phòng chat không tồn tại');
          room.last_message_at = nowIso();
          const item = {
            id: nextId(st, 'messages'), room_id: rid, sender_id: user.id, sender_role: 'admin',
            message: text, attachment_url: null, is_read_by_user: false, is_read_by_admin: true, created_at: nowIso(),
          };
          st.support_messages.push(item);
          return item;
        });
        return json(res, 201, { message_item: saved });
      }

      if (routePath === '/admin/notifications/broadcast' && method === 'POST') {
        const d = await readJson(req);
        const title = String(d.title || '').trim();
        const body = String(d.body || '').trim();
        if (!title || !body) return json(res, 422, { error: 'Nhập tiêu đề và nội dung thông báo' });
        await mutateState((st) => {
          for (const u of st.users.filter((x) => x.is_active !== false)) {
            addNotification(st, u.id, title, body, 'info', String(d.link || '/tasks'));
          }
        });
        return json(res, 200, { message: 'Đã phát thông báo tới toàn bộ thành viên!' });
      }
    }

    return json(res, 404, { error: `API route không tồn tại: ${routePath}` });
  } catch (err) {
    return json(res, 422, { error: err.message || 'Lỗi xử lý máy chủ' });
  }
}
