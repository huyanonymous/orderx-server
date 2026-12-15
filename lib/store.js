// Dual-Engine Persistent Store: PostgreSQL (Vercel/Neon/Supabase via DATABASE_URL) + Local JSON Fallback
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { hashPassword, randomId } from './crypto.js';

const { Pool } = pg;

function cleanPgUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const m = s.match(/postgres(?:ql)?:\/\/\S+/i);
  return m ? m[0] : s;
}

const PG_URL = () => cleanPgUrl(
  process.env.ORDERX_DB_URL
  || process.env.SUPABASE_DB_URL
  || process.env.CUSTOM_DATABASE_URL
  || process.env.DATABASE_URL
  || process.env.POSTGRES_URL
  || ''
);
const IS_VERCEL = () => Boolean(process.env.VERCEL);

let pool = null;
let pgInitialized = false;
let localSeeded = false;
let pgStateCache = null;
let pgStateCacheAt = 0;
const PG_READ_CACHE_MS = 2500;

function getLocalDbPath() {
  if (IS_VERCEL()) return '/tmp/orderx-vercel-db.json';
  return path.join(process.cwd(), 'data', 'orderx-local.json');
}

function getLocalMediaDir() {
  if (IS_VERCEL()) return '/tmp/orderx-media';
  return path.join(process.cwd(), 'data', 'media');
}

function nowIso() {
  return new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).replace('T', ' ');
}

function createInitialState() {
  const now = nowIso();
  return {
    meta: { nextIds: { users: 4, tasks: 5, submissions: 4, income: 4, withdrawals: 2, bankReqs: 1, rooms: 2, messages: 2, notifications: 3, logs: 1, events: 1, otps: 1 } },
    users: [
      {
        id: 1, username: 'admin', email: 'admin@orderx.vn', password_hash: hashPassword('Admin@123'),
        role: 'admin', rank: 'diamond', balance: 2500000, total_task_earnings: 1850000, total_referral_bonuses: 650000,
        completed_tasks_count: 42, referral_code: 'ORDERXADMIN', referred_by_id: null, referral_activated: 1,
        zalo_name: 'Admin OrderX', zalo_phone: '0901000999', bank_name: 'Vietcombank',
        bank_account_number: '012345678901', bank_account_holder_name: 'NGUYEN ADMIN ORDERX', bank_branch: 'Hội sở Hà Nội',
        is_active: true, created_at: now,
      },
      {
        id: 2, username: 'leader1', email: 'leader1@orderx.vn', password_hash: hashPassword('OrderX@123'),
        role: 'team_leader', rank: 'team_leader', balance: 1820000, total_task_earnings: 3450000, total_referral_bonuses: 920000,
        completed_tasks_count: 36, referral_code: 'LEADER88', referred_by_id: null, referral_activated: 1,
        zalo_name: 'Minh Khôi Leader', zalo_phone: '0988123456', bank_name: 'Techcombank',
        bank_account_number: '19036888999001', bank_account_holder_name: 'TRAN MINH KHOI', bank_branch: 'CN Cầu Giấy',
        is_active: true, created_at: now,
      },
      {
        id: 3, username: 'hunter1', email: 'hunter1@orderx.vn', password_hash: hashPassword('OrderX@123'),
        role: 'user', rank: 'silver', balance: 485000, total_task_earnings: 1120000, total_referral_bonuses: 55000,
        completed_tasks_count: 8, referral_code: 'HUNTER01', referred_by_id: 2, referral_activated: 1,
        zalo_name: 'Lan Anh Săn Sale', zalo_phone: '0912345678', bank_name: 'MBBank',
        bank_account_number: '091234567899', bank_account_holder_name: 'NGUYEN LAN ANH', bank_branch: 'CN Đống Đa',
        is_active: true, created_at: now,
      },
    ],
    tasks: [
      {
        id: 1, external_source: 'demo', external_task_id: 1001,
        title: 'X10 ColosCare Số 0 — Sữa Dinh Dưỡng 800g',
        description: 'Bắt buộc mua đúng link sản phẩm chính hãng bên dưới mới được tính công và nhận hàng tại kho.\nÁp mã Freeship + Voucher Live 15% để tối ưu công thực nhận.\nMua đúng số lượng 10 lon như hướng dẫn.',
        platform: 'tiktok', group_name: 'Kho Thanh Huyền HN', address_name: 'Kí hiệu OX-Ca',
        address_detail: 'Thôn Thanh Ấm, Thị trấn Vân Đình, Huyện Ứng Hòa, Hà Nội',
        base_target_price: 3310000, effective_target_price: 3310000, local_price_override: null,
        bonus: 15000, earning_min: 55000, earning_max: 115000, max_submissions: 18, remaining_submissions: 13,
        status: 'active', is_priority: true,
        tags: [{ id: 1, name: 'Công cao' }, { id: 2, name: 'TikTok Flash' }],
        order_items: [{ id: 1, product_link: 'https://vt.tiktok.com/ZS9aLoeTq6G4c-Zztr1/', quantity: 10, link_text: 'Link sản phẩm chính hãng' }],
        template_images: [], instruction_video: null, raw_payload: null, created_at: now, last_synced_at: now,
      },
      {
        id: 2, external_source: 'demo', external_task_id: 1002,
        title: 'Combo 5 Kem Chống Nắng La Roche-Posay Anthelios 50ml',
        description: 'Đặt trên Shopee Mall chính hãng.\nÁp mã Voucher Xtra + mã Shop 12% khung giờ vàng.\nChọn thanh toán khi nhận hàng (COD), kho OrderX tự thanh toán.',
        platform: 'shopee', group_name: 'Kho Mỹ Phẩm HCM', address_name: 'Kí hiệu OX-SG',
        address_detail: 'Đường Tân Kỳ Tân Quý, Phường Sơn Kỳ, Quận Tân Phú, TP. Hồ Chí Minh',
        base_target_price: 1950000, effective_target_price: 1950000, local_price_override: null,
        bonus: 10000, earning_min: 45000, earning_max: 95000, max_submissions: 25, remaining_submissions: 9,
        status: 'active', is_priority: true,
        tags: [{ id: 3, name: 'Duyệt nhanh' }, { id: 4, name: 'Shopee Mall' }],
        order_items: [{ id: 2, product_link: 'https://shopee.vn/larocheposay-official-store', quantity: 5, link_text: 'Link Shopee Mall' }],
        template_images: [], instruction_video: null, raw_payload: null, created_at: now, last_synced_at: now,
      },
      {
        id: 3, external_source: 'demo', external_task_id: 1003,
        title: 'Tai Nghe Samsung Galaxy Buds FE Chính Hãng SSVN',
        description: 'Đặt qua LazMall Official Store.\nSăn Voucher tích lũy + Voucher toàn sàn giảm 200K.\nChụp rõ ảnh đơn hàng gồm tên, địa chỉ, sản phẩm, mã đơn và tổng tiền cuối.',
        platform: 'lazada', group_name: 'Kho Điện Tử HN', address_name: 'Kí hiệu OX-DT',
        address_detail: 'Phố Trung Kính, Phường Yên Hòa, Quận Cầu Giấy, Hà Nội',
        base_target_price: 1290000, effective_target_price: 1290000, local_price_override: null,
        bonus: 20000, earning_min: 60000, earning_max: 140000, max_submissions: 12, remaining_submissions: 4,
        status: 'active', is_priority: false,
        tags: [{ id: 5, name: 'Sắp hết slot' }, { id: 1, name: 'Công cao' }],
        order_items: [{ id: 3, product_link: 'https://www.lazada.vn/shop/samsung-flagship-store', quantity: 1, link_text: 'Link LazMall Chính Hãng' }],
        template_images: [], instruction_video: null, raw_payload: null, created_at: now, last_synced_at: now,
      },
      {
        id: 4, external_source: 'demo', external_task_id: 1004,
        title: 'X6 Thùng Sữa Ensure Gold Vani 850g — Tiki Trading',
        description: 'Đặt trực tiếp gian hàng Tiki Trading.\nÁp dụng mã giảm giá hội viên + Freeship.\nĐiền đúng kí hiệu nhận diện kho trên dòng địa chỉ.',
        platform: 'tiki', group_name: 'Kho Dinh Dưỡng ĐN', address_name: 'Kí hiệu OX-DN',
        address_detail: 'Đường Nguyễn Hữu Thọ, Phường Khuê Trung, Quận Cẩm Lệ, Đà Nẵng',
        base_target_price: 4680000, effective_target_price: 4680000, local_price_override: null,
        bonus: 25000, earning_min: 90000, earning_max: 210000, max_submissions: 15, remaining_submissions: 11,
        status: 'active', is_priority: false,
        tags: [{ id: 6, name: 'Đơn VIP' }],
        order_items: [{ id: 4, product_link: 'https://tiki.vn/ensure-gold-official', quantity: 6, link_text: 'Link Tiki Trading' }],
        template_images: [], instruction_video: null, raw_payload: null, created_at: now, last_synced_at: now,
      },
    ],
    task_acceptances: [
      { user_id: 3, task_id: 1, accepted_at: now },
      { user_id: 3, task_id: 2, accepted_at: now },
    ],
    submissions: [
      {
        id: 1, user_id: 3, task_id: 1, task_title_snapshot: 'X10 ColosCare Số 0 — Sữa Dinh Dưỡng 800g', platform_snapshot: 'tiktok',
        target_price_snapshot: 3310000, bonus_snapshot: 15000, purchase_price: 3215000, estimated_earning: 110000, final_earning: 0,
        order_code: 'TT26121599881', tracking_code: 'JT88991234VN', user_note: 'Đã áp voucher live 15%',
        proof_images: [], delivery_images: [], delivery_date: '', shipper_name: '',
        status: 'pending', is_admin_approved: false, admin_note: '', admin_reviewed_at: null,
        can_resubmit: false, parent_submission_id: null, resubmitted_submission_id: null, is_deleted: false, created_at: now,
      },
      {
        id: 2, user_id: 3, task_id: 2, task_title_snapshot: 'Combo 5 Kem Chống Nắng La Roche-Posay Anthelios 50ml', platform_snapshot: 'shopee',
        target_price_snapshot: 1950000, bonus_snapshot: 10000, purchase_price: 1875000, estimated_earning: 85000, final_earning: 0,
        order_code: 'SP26121577210', tracking_code: 'SPXVN04882911', user_note: 'Đơn đã bàn giao vận chuyển',
        proof_images: [], delivery_images: [], delivery_date: '', shipper_name: '',
        status: 'pending', is_admin_approved: true, admin_note: 'Thông tin đơn chuẩn, chờ giao kho', admin_reviewed_at: now,
        can_resubmit: false, parent_submission_id: null, resubmitted_submission_id: null, is_deleted: false, created_at: now,
      },
      {
        id: 3, user_id: 3, task_id: 3, task_title_snapshot: 'Tai Nghe Samsung Galaxy Buds FE Chính Hãng SSVN', platform_snapshot: 'lazada',
        target_price_snapshot: 1290000, bonus_snapshot: 20000, purchase_price: 1185000, estimated_earning: 125000, final_earning: 125000,
        order_code: 'LZ26121055192', tracking_code: 'LEXVN902184', user_note: '',
        proof_images: [], delivery_images: [], delivery_date: '14/12', shipper_name: 'Anh Tuấn LEX',
        status: 'completed', is_admin_approved: true, admin_note: 'Kho đã nhận & đối soát đủ hàng', admin_reviewed_at: now,
        can_resubmit: false, parent_submission_id: null, resubmitted_submission_id: null, is_deleted: false, created_at: now,
      },
    ],
    income_transactions: [
      { id: 1, user_id: 3, type: 'TASK_COMPLETION_REWARD', amount: 125000, description: 'Hoàn thành nhiệm vụ: Tai Nghe Samsung Galaxy Buds FE (Đơn #LZ26121055192)', related_submission_id: 3, from_user_id: null, status: 'completed', created_at: now },
      { id: 2, user_id: 2, type: 'REFERRAL_ACTIVATION_BONUS', amount: 10000, description: 'Thưởng kích hoạt thành viên hunter1 hoàn thành đơn đầu tiên', related_submission_id: 3, from_user_id: 3, status: 'completed', created_at: now },
      { id: 3, user_id: 2, type: 'REFERRAL_COMMISSION', amount: 6250, description: 'Hoa hồng 5% từ hunter1 — Tai Nghe Samsung Galaxy Buds FE', related_submission_id: 3, from_user_id: 3, status: 'completed', created_at: now },
    ],
    withdrawal_requests: [
      { id: 1, user_id: 3, amount: 350000, bank_name: 'MBBank', bank_account_number: '091234567899', bank_account_holder_name: 'NGUYEN LAN ANH', bank_branch: 'CN Đống Đa', status: 'approved', admin_notes: 'Đã chuyển khoản thành công', processed_at: now, created_at: now },
    ],
    payment_info_requests: [],
    support_rooms: [{ id: 1, user_id: 3, last_message_at: now, created_at: now }],
    support_messages: [
      { id: 1, room_id: 1, sender_id: 1, sender_role: 'admin', message: 'Chào mừng bạn đến với OrderX! Cần hỗ trợ về địa chỉ kho, mã đơn hay rút tiền hãy nhắn trực tiếp tại đây nhé.', attachment_url: null, is_read_by_user: false, is_read_by_admin: true, created_at: now },
    ],
    notifications: [
      { id: 1, user_id: 3, title: 'Chào mừng đến với OrderX!', body: 'Hệ thống săn sale đồng bộ realtime đã sẵn sàng. Vào nhận kèo ngay!', type: 'success', link: '/tasks', is_read: false, created_at: now },
      { id: 2, user_id: 1, title: 'Cấu hình Bot Telegram & ThoSanSale Sync', body: 'Vào mục Admin → Cấu hình Sync & Bot Telegram để nhập thông tin và kích hoạt Webhook 1 chạm.', type: 'info', link: '/admin', is_read: false, created_at: now },
    ],
    otp_codes: [],
    sync_settings: {
      enabled: true,
      api_base: 'https://api.thosansale.com/api',
      auth_mode: 'credentials',
      username_enc: '',
      password_enc: '',
      access_token_enc: '',
      refresh_token_enc: '',
      sync_interval_sec: 15,
      price_markup_mode: 'both',
      price_percent: 0,
      price_offset: 0,
      price_round_unit: 1000,
      hide_demo_when_live: true,
      telegram_enabled: true,
      telegram_bot_token_enc: '',
      telegram_bot_username: '',
      telegram_group_chat_id: '',
      telegram_admin_chat_id: '',
      telegram_bot_url: 'https://t.me',
      zalo_group_url: 'https://zalo.me',
      telegram_webhook_active: false,
      telegram_webhook_url: '',
      tg_notify_tasks: true,
      tg_notify_submissions: true,
      tg_notify_withdrawals: true,
      tg_notify_withdrawal_group: true,
      tg_notify_banks: true,
      tg_notify_support: true,
      connected_account: '',
      connected_rank: '',
      last_sync_at: null,
      last_sync_status: 'idle',
      last_sync_message: 'Vào Admin cấu hình tài khoản đồng bộ & Bot Telegram để bật tự động',
      last_fetched_count: 0,
      last_latency_ms: 0,
      consecutive_failures: 0,
      total_sync_ok: 0,
      sync_lock_until: 0,
      next_retry_at: 0,
    },
    sync_logs: [],
    sync_events: [],
  };
}

function getPool() {
  const url = PG_URL();
  if (!url) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: url,
      max: 5,
      ssl: url.includes('localhost') || url.includes('127.0.0.1') ? false : { rejectUnauthorized: false },
      idleTimeoutMillis: 8000,
      connectionTimeoutMillis: 8000,
    });
  }
  return pool;
}

async function ensurePgTables(p) {
  if (pgInitialized) return;
  await p.query(`
    CREATE TABLE IF NOT EXISTS orderx_store (
      id SMALLINT PRIMARY KEY DEFAULT 1,
      state JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS orderx_media (
      id TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      data_b64 TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS orderx_events (
      id BIGINT PRIMARY KEY,
      type TEXT NOT NULL,
      scope TEXT NOT NULL,
      payload JSONB NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orderx_backups (
      id BIGSERIAL PRIMARY KEY,
      label TEXT NOT NULL DEFAULT 'auto',
      users_count INT NOT NULL DEFAULT 0,
      submissions_count INT NOT NULL DEFAULT 0,
      tasks_count INT NOT NULL DEFAULT 0,
      state JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  const existing = await p.query('SELECT id FROM orderx_store WHERE id = 1');
  if (existing.rowCount === 0) {
    await p.query('INSERT INTO orderx_store (id, state) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING', [JSON.stringify(createInitialState())]);
  }
  pgInitialized = true;
}

function compactState(state) {
  if (!state || typeof state !== 'object') return;
  if (Array.isArray(state.tasks)) {
    for (const t of state.tasks) {
      if (t && 'raw_payload' in t) delete t.raw_payload;
    }
  }
  if (Array.isArray(state.realtime_events) && state.realtime_events.length > 80) {
    state.realtime_events = state.realtime_events.slice(-80);
  }
  if (Array.isArray(state.sync_events) && state.sync_events.length > 60) {
    state.sync_events = state.sync_events.slice(-60);
  }
  if (Array.isArray(state.sync_logs) && state.sync_logs.length > 25) {
    state.sync_logs = state.sync_logs.slice(0, 25);
  }
  if (Array.isArray(state.notifications) && state.notifications.length > 300) {
    state.notifications = state.notifications.slice(0, 300);
  }
}

function readLocalState() {
  const file = getLocalDbPath();
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const init = createInitialState();
    fs.writeFileSync(file, JSON.stringify(init, null, 2), 'utf8');
    localSeeded = true;
    return init;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!parsed || !Array.isArray(parsed.users)) throw new Error('corrupt');
    return parsed;
  } catch {
    const init = createInitialState();
    fs.writeFileSync(file, JSON.stringify(init, null, 2), 'utf8');
    return init;
  }
}

function writeLocalState(state) {
  const file = getLocalDbPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state), 'utf8');
  fs.renameSync(tmp, file);
}

export function getStorageMode() {
  if (PG_URL()) return 'postgres';
  return IS_VERCEL() ? 'vercel-ephemeral-tmp' : 'local-json';
}

export function getDbProviderLabel() {
  const url = PG_URL();
  if (!url) return IS_VERCEL() ? 'Lưu tạm (/tmp — sẽ mất khi redeploy!)' : 'Local JSON (dev)';
  const low = url.toLowerCase();
  if (low.includes('supabase.com') || low.includes('supabase.co')) return 'Supabase PostgreSQL Cloud';
  if (low.includes('neon.tech')) return 'Neon PostgreSQL Cloud';
  if (low.includes('aivencloud.com')) return 'Aiven PostgreSQL Cloud';
  return 'PostgreSQL Cloud';
}

export function getDbEnvSource() {
  if (cleanPgUrl(process.env.ORDERX_DB_URL)) return 'ORDERX_DB_URL';
  if (cleanPgUrl(process.env.SUPABASE_DB_URL)) return 'SUPABASE_DB_URL';
  if (cleanPgUrl(process.env.CUSTOM_DATABASE_URL)) return 'CUSTOM_DATABASE_URL';
  if (cleanPgUrl(process.env.DATABASE_URL)) return 'DATABASE_URL';
  if (cleanPgUrl(process.env.POSTGRES_URL)) return 'POSTGRES_URL';
  return 'none';
}

function validateStateShape(state) {
  if (!state || typeof state !== 'object') {
    throw new Error('Dữ liệu trạng thái không hợp lệ (rỗng)');
  }
  if (!Array.isArray(state.users) || state.users.length === 0) {
    throw new Error('Từ chối ghi đè dữ liệu: danh sách thành viên trống');
  }
  if (!state.users.some((u) => u && u.role === 'admin')) {
    throw new Error('Từ chối ghi đè dữ liệu: thiếu tài khoản quản trị (admin)');
  }
  if (!Array.isArray(state.tasks)) state.tasks = [];
  if (!Array.isArray(state.submissions)) state.submissions = [];
  if (!Array.isArray(state.withdrawal_requests)) state.withdrawal_requests = [];
  if (!Array.isArray(state.income_transactions)) state.income_transactions = [];
  if (!Array.isArray(state.notifications)) state.notifications = [];
  if (!state.meta || typeof state.meta !== 'object') state.meta = { nextIds: {} };
}

let lastAutoSnapshotAt = 0;
const AUTO_SNAPSHOT_INTERVAL_MS = 30 * 60 * 1000;

async function insertSnapshotRow(executor, state, label = 'auto') {
  const cleanLabel = String(label || 'auto').trim().slice(0, 60) || 'auto';
  const usersCount = Array.isArray(state.users) ? state.users.length : 0;
  const subsCount = Array.isArray(state.submissions) ? state.submissions.filter((s) => !s.is_deleted).length : 0;
  const tasksCount = Array.isArray(state.tasks) ? state.tasks.length : 0;
  const res = await executor.query(
    `INSERT INTO orderx_backups (label, users_count, submissions_count, tasks_count, state)
     VALUES ($1, $2, $3, $4, $5::jsonb)
     RETURNING id, label, users_count, submissions_count, tasks_count, created_at`,
    [cleanLabel, usersCount, subsCount, tasksCount, JSON.stringify(state)]
  );
  if (cleanLabel === 'auto') {
    await executor.query(`
      DELETE FROM orderx_backups
      WHERE label = 'auto'
        AND id NOT IN (SELECT id FROM orderx_backups WHERE label = 'auto' ORDER BY id DESC LIMIT 15)
    `);
  } else {
    await executor.query(`
      DELETE FROM orderx_backups
      WHERE label <> 'auto'
        AND id NOT IN (SELECT id FROM orderx_backups WHERE label <> 'auto' ORDER BY id DESC LIMIT 12)
    `);
  }
  return res.rows[0] || null;
}

async function maybeAutoSnapshot(p, state) {
  if (Date.now() - lastAutoSnapshotAt < AUTO_SNAPSHOT_INTERVAL_MS) return;
  try {
    const check = await p.query(
      "SELECT EXTRACT(EPOCH FROM (NOW() - MAX(created_at))) AS age_sec FROM orderx_backups WHERE label = 'auto'"
    );
    const ageSec = check.rows[0]?.age_sec == null ? 999999 : Number(check.rows[0].age_sec);
    if (ageSec >= 1800) {
      await insertSnapshotRow(p, state, 'auto');
    }
    lastAutoSnapshotAt = Date.now();
  } catch {}
}

export async function touchDbKeepalive() {
  const p = getPool();
  if (!p) return { ok: true, mode: getStorageMode() };
  await ensurePgTables(p);
  const res = await p.query('SELECT id, updated_at FROM orderx_store WHERE id = 1');
  return { ok: true, mode: 'postgres', provider: getDbProviderLabel(), updated_at: res.rows[0]?.updated_at || null };
}

export async function readState(forceFresh = false) {
  const p = getPool();
  if (p) {
    if (!forceFresh && pgStateCache && (Date.now() - pgStateCacheAt) < PG_READ_CACHE_MS) {
      return pgStateCache;
    }
    await ensurePgTables(p);
    let res = await p.query('SELECT state FROM orderx_store WHERE id = 1');
    if (res.rowCount > 0 && res.rows[0].state) {
      pgStateCache = res.rows[0].state;
      pgStateCacheAt = Date.now();
      return pgStateCache;
    }
    const init = createInitialState();
    await p.query('INSERT INTO orderx_store (id, state) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING', [JSON.stringify(init)]);
    res = await p.query('SELECT state FROM orderx_store WHERE id = 1');
    pgStateCache = res.rowCount > 0 && res.rows[0].state ? res.rows[0].state : init;
    pgStateCacheAt = Date.now();
    return pgStateCache;
  }
  return readLocalState();
}

export async function readPgEventsSince(sinceId, userId, role) {
  const since = Math.max(0, Number(sinceId || 0));
  const p = getPool();
  if (!p) return { latestId: since, events: [] };
  await ensurePgTables(p);
  const res = await p.query(
    'SELECT id, type, scope, payload, created_at FROM orderx_events WHERE id > $1 ORDER BY id ASC LIMIT 40',
    [since]
  );
  let latestId = since;
  const events = [];
  for (const row of res.rows) {
    const id = Number(row.id || 0);
    if (id > latestId) latestId = id;
    const sc = String(row.scope || 'all');
    const ok = sc === 'all' || (sc === 'admin' && role === 'admin') || sc === `user:${userId}`;
    if (ok) {
      events.push({ id, type: row.type, scope: sc, payload: row.payload || {}, created_at: row.created_at });
    }
  }
  if (since === 0 && res.rows.length === 0) {
    const maxR = await p.query('SELECT COALESCE(MAX(id), 0) AS m FROM orderx_events');
    latestId = Number(maxR.rows[0]?.m || 0);
  }
  return { latestId, events };
}

export async function mutateState(mutatorFn) {
  const p = getPool();
  if (p) {
    await ensurePgTables(p);
    const client = await p.connect();
    let finalState = null;
    try {
      await client.query('BEGIN');
      let res = await client.query('SELECT state FROM orderx_store WHERE id = 1 FOR UPDATE');
      if (res.rowCount === 0) {
        await client.query(
          'INSERT INTO orderx_store (id, state) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING',
          [JSON.stringify(createInitialState())]
        );
        res = await client.query('SELECT state FROM orderx_store WHERE id = 1 FOR UPDATE');
      }
      const state = res.rows[0].state;
      const prevMaxEvtId = (state.realtime_events || []).reduce((m, e) => Math.max(m, Number(e.id || 0)), 0);
      const result = await mutatorFn(state);
      validateStateShape(state);
      const newEvents = (state.realtime_events || []).filter((e) => Number(e.id || 0) > prevMaxEvtId);
      compactState(state);
      await client.query('UPDATE orderx_store SET state = $1::jsonb, updated_at = NOW() WHERE id = 1', [JSON.stringify(state)]);
      if (newEvents.length > 0) {
        let maxInserted = prevMaxEvtId;
        for (const ev of newEvents) {
          const eid = Number(ev.id || 0);
          if (!eid) continue;
          if (eid > maxInserted) maxInserted = eid;
          await client.query(
            'INSERT INTO orderx_events (id, type, scope, payload, created_at) VALUES ($1, $2, $3, $4::jsonb, $5) ON CONFLICT (id) DO NOTHING',
            [eid, String(ev.type || ''), String(ev.scope || 'all'), JSON.stringify(ev.payload || {}), String(ev.created_at || nowIso())]
          );
        }
        if (maxInserted > 200) {
          await client.query('DELETE FROM orderx_events WHERE id < $1', [maxInserted - 200]);
        }
      }
      await client.query('COMMIT');
      finalState = state;
      pgStateCache = state;
      pgStateCacheAt = Date.now();
      await maybeAutoSnapshot(p, finalState);
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  const state = readLocalState();
  const result = await mutatorFn(state);
  validateStateShape(state);
  compactState(state);
  writeLocalState(state);
  return result;
}

export async function getDbDiagnostics() {
  const mode = getStorageMode();
  const provider = getDbProviderLabel();
  const envSource = getDbEnvSource();
  const state = await readState(true);
  const counts = {
    users: (state.users || []).length,
    tasks: (state.tasks || []).length,
    submissions: (state.submissions || []).filter((s) => !s.is_deleted).length,
    withdrawals: (state.withdrawal_requests || []).length,
    media: 0,
  };
  let backups = [];
  let updatedAt = null;
  const p = getPool();
  if (p) {
    await ensurePgTables(p);
    const [mRes, uRes, bRes] = await Promise.all([
      p.query('SELECT COUNT(*)::int AS cnt FROM orderx_media'),
      p.query('SELECT updated_at, pg_column_size(state) AS state_bytes FROM orderx_store WHERE id = 1'),
      p.query('SELECT id, label, users_count, submissions_count, tasks_count, created_at FROM orderx_backups ORDER BY id DESC LIMIT 20'),
    ]);
    counts.media = Number(mRes.rows[0]?.cnt || 0);
    updatedAt = uRes.rows[0]?.updated_at || null;
    backups = bRes.rows.map((r) => ({
      id: Number(r.id),
      label: r.label,
      users_count: Number(r.users_count || 0),
      submissions_count: Number(r.submissions_count || 0),
      tasks_count: Number(r.tasks_count || 0),
      created_at: r.created_at,
    }));
    return {
      storage_mode: mode,
      persistent: true,
      provider,
      env_source: envSource,
      updated_at: updatedAt,
      state_kb: Math.round(Number(uRes.rows[0]?.state_bytes || 0) / 1024),
      counts,
      backups,
    };
  }
  const mediaDir = getLocalMediaDir();
  if (fs.existsSync(mediaDir)) {
    counts.media = fs.readdirSync(mediaDir).filter((f) => f.endsWith('.json')).length;
  }
  return {
    storage_mode: mode,
    persistent: mode === 'local-json',
    provider,
    env_source: envSource,
    updated_at: nowIso(),
    state_kb: Math.round(Buffer.byteLength(JSON.stringify(state), 'utf8') / 1024),
    counts,
    backups,
  };
}

export async function createDbSnapshot(label = 'manual') {
  const p = getPool();
  const state = await readState(true);
  if (!p) {
    return { id: Date.now(), label, users_count: state.users.length, submissions_count: state.submissions.length, tasks_count: state.tasks.length, created_at: nowIso(), local_only: true };
  }
  await ensurePgTables(p);
  return insertSnapshotRow(p, state, label || 'manual');
}

export async function exportFullDatabase() {
  const state = await readState(true);
  const media = [];
  const p = getPool();
  if (p) {
    await ensurePgTables(p);
    const mRes = await p.query('SELECT id, mime, data_b64 FROM orderx_media ORDER BY created_at ASC');
    for (const r of mRes.rows) {
      media.push({ id: r.id, mime: r.mime, data_b64: r.data_b64 });
    }
  } else {
    const dir = getLocalMediaDir();
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) {
        if (!f.endsWith('.json')) continue;
        try {
          const parsed = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
          media.push({ id: f.replace(/\.json$/, ''), mime: parsed.mime, data_b64: parsed.b64 });
        } catch {}
      }
    }
  }
  return {
    format: 'orderx-backup-v1',
    exported_at: nowIso(),
    provider: getDbProviderLabel(),
    counts: {
      users: (state.users || []).length,
      tasks: (state.tasks || []).length,
      submissions: (state.submissions || []).filter((s) => !s.is_deleted).length,
      withdrawals: (state.withdrawal_requests || []).length,
      media: media.length,
    },
    state,
    media,
  };
}

export async function restoreFullDatabase(bundle, safetyLabel = 'pre-restore') {
  const incomingState = bundle?.state && typeof bundle.state === 'object' ? bundle.state : bundle;
  validateStateShape(incomingState);
  compactState(incomingState);
  const mediaList = Array.isArray(bundle?.media) ? bundle.media : [];

  const p = getPool();
  if (p) {
    await ensurePgTables(p);
    const client = await p.connect();
    try {
      await client.query('BEGIN');
      const cur = await client.query('SELECT state FROM orderx_store WHERE id = 1 FOR UPDATE');
      if (cur.rowCount > 0 && cur.rows[0].state) {
        await insertSnapshotRow(client, cur.rows[0].state, safetyLabel);
      }
      await client.query(
        'INSERT INTO orderx_store (id, state, updated_at) VALUES (1, $1::jsonb, NOW()) ON CONFLICT (id) DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()',
        [JSON.stringify(incomingState)]
      );
      let mediaRestored = 0;
      for (const m of mediaList) {
        if (!m || !m.id || !m.mime || !m.data_b64) continue;
        const cleanId = String(m.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
        if (!cleanId) continue;
        await client.query(
          'INSERT INTO orderx_media (id, mime, data_b64) VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET mime = EXCLUDED.mime, data_b64 = EXCLUDED.data_b64',
          [cleanId, String(m.mime).slice(0, 60), String(m.data_b64)]
        );
        mediaRestored++;
      }
      await client.query('COMMIT');
      pgStateCache = incomingState;
      pgStateCacheAt = Date.now();
      return {
        users: incomingState.users.length,
        tasks: incomingState.tasks.length,
        submissions: incomingState.submissions.filter((s) => !s.is_deleted).length,
        withdrawals: incomingState.withdrawal_requests.length,
        media: mediaRestored,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  writeLocalState(incomingState);
  let mediaRestored = 0;
  if (mediaList.length > 0) {
    const dir = getLocalMediaDir();
    fs.mkdirSync(dir, { recursive: true });
    for (const m of mediaList) {
      if (!m || !m.id || !m.mime || !m.data_b64) continue;
      const cleanId = String(m.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
      if (!cleanId) continue;
      fs.writeFileSync(path.join(dir, `${cleanId}.json`), JSON.stringify({ mime: m.mime, b64: m.data_b64 }));
      mediaRestored++;
    }
  }
  return {
    users: incomingState.users.length,
    tasks: incomingState.tasks.length,
    submissions: incomingState.submissions.filter((s) => !s.is_deleted).length,
    withdrawals: incomingState.withdrawal_requests.length,
    media: mediaRestored,
  };
}

export async function restoreFromSnapshotId(snapshotId) {
  const sid = Number(snapshotId);
  if (!Number.isInteger(sid) || sid <= 0) throw new Error('Mã bản sao lưu không hợp lệ');
  const p = getPool();
  if (!p) throw new Error('Tính năng Snapshot chỉ khả dụng khi kết nối PostgreSQL Cloud');
  await ensurePgTables(p);
  const snap = await p.query('SELECT id, label, state FROM orderx_backups WHERE id = $1', [sid]);
  if (snap.rowCount === 0 || !snap.rows[0].state) throw new Error('Không tìm thấy bản sao lưu này');
  return restoreFullDatabase({ state: snap.rows[0].state, media: [] }, `pre-rollback-#${sid}`);
}

export async function migrateFromExternalPostgres(rawSourceUrl) {
  const sourceUrl = cleanPgUrl(rawSourceUrl);
  if (!/^postgres(?:ql)?:\/\//i.test(sourceUrl)) {
    throw new Error('Chuỗi PostgreSQL nguồn phải bắt đầu bằng postgresql:// hoặc postgres://');
  }
  const currentUrl = PG_URL();
  if (currentUrl && sourceUrl === currentUrl) {
    throw new Error('Chuỗi DB nguồn đang trùng với DB hiện tại');
  }
  const srcClient = new pg.Client({
    connectionString: sourceUrl,
    ssl: sourceUrl.includes('localhost') || sourceUrl.includes('127.0.0.1') ? false : { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  });
  let bundle = null;
  try {
    await srcClient.connect();
    const stRes = await srcClient.query('SELECT state FROM orderx_store WHERE id = 1');
    if (stRes.rowCount === 0 || !stRes.rows[0].state) {
      throw new Error('Database nguồn không có dữ liệu trong bảng orderx_store');
    }
    let media = [];
    try {
      const mRes = await srcClient.query('SELECT id, mime, data_b64 FROM orderx_media');
      media = mRes.rows.map((r) => ({ id: r.id, mime: r.mime, data_b64: r.data_b64 }));
    } catch {}
    bundle = { state: stRes.rows[0].state, media };
  } finally {
    try { await srcClient.end(); } catch {}
  }
  return restoreFullDatabase(bundle, 'pre-migrate');
}

export function nextId(state, key) {
  if (!state.meta) state.meta = { nextIds: {} };
  if (!state.meta.nextIds) state.meta.nextIds = {};
  const id = Number(state.meta.nextIds[key] || 1);
  state.meta.nextIds[key] = id + 1;
  return id;
}

export async function saveMediaDataUrl(dataUrl) {
  const match = String(dataUrl || '').match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error('Định dạng ảnh không hợp lệ (chỉ nhận JPG, PNG, WEBP, GIF)');
  const mime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const b64 = match[2];
  if (b64.length > 4_800_000) throw new Error('Ảnh hoặc GIF quá lớn (tối đa ~3.5MB)');

  const id = `${Date.now().toString(36)}_${randomId(5)}`;
  const p = getPool();
  if (p) {
    await ensurePgTables(p);
    await p.query('INSERT INTO orderx_media (id, mime, data_b64) VALUES ($1, $2, $3)', [id, mime, b64]);
  } else {
    const dir = getLocalMediaDir();
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify({ mime, b64 }));
  }
  return `/api/media/${id}`;
}

export async function loadMediaFile(id) {
  const cleanId = String(id || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return null;
  const p = getPool();
  if (p) {
    await ensurePgTables(p);
    const res = await p.query('SELECT mime, data_b64 FROM orderx_media WHERE id = $1', [cleanId]);
    if (res.rowCount === 0) return null;
    return { mime: res.rows[0].mime, buffer: Buffer.from(res.rows[0].data_b64, 'base64') };
  }
  const file = path.join(getLocalMediaDir(), `${cleanId}.json`);
  if (!fs.existsSync(file)) return null;
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  return { mime: parsed.mime, buffer: Buffer.from(parsed.b64, 'base64') };
}

export function getSystemSettings(state = {}) {
  const s = state.system_settings || {};
  return {
    site_name: String(s.site_name || 'OrderX').trim(),
    site_tagline: String(s.site_tagline || 'Hệ thống điều phối đơn săn sale & đối soát kho').trim(),
    min_withdrawal: Math.max(1000, Number(s.min_withdrawal ?? 20001)),
    max_withdrawal: Math.max(100000, Number(s.max_withdrawal ?? 50000000)),
    withdrawal_fee_percent: Math.max(0, Math.min(20, Number(s.withdrawal_fee_percent ?? 0))),
    withdrawal_fee_fixed: Math.max(0, Number(s.withdrawal_fee_fixed ?? 0)),
    order_fee_percent: Math.max(0, Math.min(80, Number(s.order_fee_percent ?? 10))),
    order_fee_fixed: Math.max(0, Math.round(Number(s.order_fee_fixed ?? 0))),
    order_fee_label: String(s.order_fee_label || 'Phí dịch vụ & đối soát').trim().slice(0, 60),
    withdrawals_enabled: s.withdrawals_enabled !== false,
    withdrawal_schedule_note: String(s.withdrawal_schedule_note || 'Đối soát và chuyển khoản vào cuối mỗi ngày (18:00 – 22:00)'),
    referral_activation_bonus: Math.max(0, Number(s.referral_activation_bonus ?? 10000)),
    referral_commission_percent: Math.max(0, Math.min(50, Number(s.referral_commission_percent ?? 5))),
    registration_enabled: s.registration_enabled !== false,
    announcement_enabled: Boolean(s.announcement_enabled ?? false),
    announcement_text: String(s.announcement_text || ''),
    announcement_link: String(s.announcement_link || ''),
    popup_enabled: Boolean(s.popup_enabled ?? false),
    popup_title: String(s.popup_title || ''),
    popup_content_html: String(s.popup_content_html || ''),
    popup_image_url: String(s.popup_image_url || ''),
    popup_image_link: String(s.popup_image_link || ''),
    popup_cta_text: String(s.popup_cta_text || ''),
    popup_cta_link: String(s.popup_cta_link || ''),
    popup_frequency: ['once_per_session', 'once_per_day', 'every_visit', 'once_per_version'].includes(s.popup_frequency)
      ? s.popup_frequency
      : 'once_per_session',
    popup_audience: ['all', 'logged_in', 'guest'].includes(s.popup_audience)
      ? s.popup_audience
      : 'all',
    popup_version: Number(s.popup_version || 1),
    rank_silver_orders: Math.max(1, Number(s.rank_silver_orders ?? 5)),
    rank_silver_days: Math.max(1, Number(s.rank_silver_days ?? 5)),
    rank_gold_orders: Math.max(2, Number(s.rank_gold_orders ?? 15)),
    rank_gold_days: Math.max(2, Number(s.rank_gold_days ?? 15)),
    rank_diamond_orders: Math.max(3, Number(s.rank_diamond_orders ?? 30)),
    rank_diamond_days: Math.max(3, Number(s.rank_diamond_days ?? 30)),
  };
}

export function calcOrderFeeBreakdown(grossEarning, sys = {}) {
  const gross = Math.round(Number(grossEarning || 0));
  const pct = Math.max(0, Math.min(80, Number(sys.order_fee_percent ?? 0)));
  const fixed = Math.max(0, Math.round(Number(sys.order_fee_fixed ?? 0)));
  if (gross <= 0 || (pct === 0 && fixed === 0)) {
    return { gross_earning: gross, fee_percent: pct, fee_fixed: fixed, platform_fee: 0, net_earning: gross };
  }
  const pctFee = Math.round(gross * (pct / 100));
  const platformFee = Math.min(gross, Math.max(0, pctFee + fixed));
  return {
    gross_earning: gross,
    fee_percent: pct,
    fee_fixed: fixed,
    platform_fee: platformFee,
    net_earning: gross - platformFee,
  };
}

export function getDynamicRanks(state = {}) {
  const cfg = getSystemSettings(state);
  return {
    none: { label: 'Thành viên', next: 'silver', orders: cfg.rank_silver_orders, days: cfg.rank_silver_days },
    silver: { label: 'Silver', next: 'gold', orders: cfg.rank_gold_orders, days: cfg.rank_gold_days },
    gold: { label: 'Gold', next: 'diamond', orders: cfg.rank_diamond_orders, days: cfg.rank_diamond_days },
    diamond: { label: 'Diamond', next: null, orders: null, days: null },
    team_leader: { label: 'Team Leader', next: null, orders: null, days: null },
  };
}

export { nowIso };
