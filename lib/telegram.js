// OrderX v4 Pro Telegram Bot Engine (Node.js Webhook + Standalone Polling)
// Clean structured typography, aligned tabular numbers, 2-Channel Security Routing,
// 1-Tap Admin Approvals & Live System Config Commands (/admin, /duyet, /rut, /bank, /sync, /gia, /minrut)
import { decryptSecret } from './crypto.js';
import { calcOrderFeeBreakdown, getDynamicRanks, getSystemSettings, mutateState, nextId, nowIso, readState } from './store.js';
import { emitRealtime } from './realtime.js';
import {
  addNotification,
  calcDaysActive,
  processBankRequestAction,
  processWithdrawalAction,
  reviewSubmissionAction,
} from './actions.js';

export function escapeHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function formatVnd(val) {
  return Math.round(Number(val || 0)).toLocaleString('vi-VN') + ' ₫';
}

export function maskUsername(username) {
  const s = String(username || 'member').trim();
  if (s.length <= 2) return s[0] + '***';
  if (s.length <= 5) return s.slice(0, 1) + '***' + s.slice(-1);
  return s.slice(0, 2) + '***' + s.slice(-2);
}

export function maskBankAccount(acc) {
  const clean = String(acc || '').replace(/\s+/g, '');
  if (clean.length <= 4) return '••••••••';
  return '••••••' + clean.slice(-3);
}

export function maskBankName(bankName) {
  const b = String(bankName || 'Ngân hàng VN').trim();
  return b.replace(/\s*\([^)]*\)\s*/g, '').trim() || b;
}

export function getPublicOrigin(req) {
  if (req?.headers?.host) {
    const host = req.headers.host;
    const proto = req.headers['x-forwarded-proto'] || (host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : 'https');
    return `${proto}://${host}`;
  }
  return (process.env.APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')).replace(/\/+$/, '');
}

export function getRequiredGroups(syncSettings) {
  const raw = syncSettings?.required_telegram_groups;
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

export function getTelegramConfig(syncSettings) {
  const s = syncSettings || {};
  const token = decryptSecret(s.telegram_bot_token_enc) || (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const groupChatId = String(s.telegram_group_chat_id || process.env.TELEGRAM_GROUP_CHAT_ID || process.env.TELEGRAM_CHAT_ID || '').trim();
  const adminChatId = String(s.telegram_admin_chat_id || process.env.TELEGRAM_ADMIN_CHAT_ID || '').trim();
  return {
    enabled: Boolean(s.telegram_enabled ?? true),
    token,
    groupChatId,
    adminChatId,
    tg_notify_tasks: Boolean(s.tg_notify_tasks ?? true),
    tg_notify_users_new_tasks: Boolean(s.tg_notify_users_new_tasks ?? true),
    require_telegram_verify: s.require_telegram_verify !== false,
    required_groups: getRequiredGroups(s),
    tg_notify_submissions: Boolean(s.tg_notify_submissions ?? true),
    tg_notify_withdrawals: Boolean(s.tg_notify_withdrawals ?? true),
    tg_notify_withdrawal_group: Boolean(s.tg_notify_withdrawal_group ?? true),
    tg_notify_banks: Boolean(s.tg_notify_banks ?? true),
    tg_notify_support: Boolean(s.tg_notify_support ?? true),
  };
}

async function tgCall(token, method, payload = null) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const opts = { method: payload ? 'POST' : 'GET', signal: controller.signal };
    if (payload) {
      opts.headers = { 'Content-Type': 'application/json' };
      opts.body = JSON.stringify(payload);
    }
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, opts);
    return await res.json().catch(() => ({ ok: false, description: `HTTP ${res.status}` }));
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchBotInfo(token) {
  if (!token) throw new Error('Chưa nhập Bot Token Telegram');
  const data = await tgCall(token, 'getMe');
  if (!data.ok || !data.result) throw new Error(data.description || 'Bot Token không hợp lệ');
  return data.result;
}

export async function registerBotCommands(token, adminChatId = '') {
  if (!token) return { ok: false };
  const publicCommands = [
    { command: 'taikhoan', description: 'Xem thông tin tài khoản OrderX đồng bộ' },
    { command: 'vi', description: 'Xem số dư ví & biến động thu nhập' },
    { command: 'don', description: 'Xem trạng thái các đơn hàng đã nộp' },
    { command: 'lichsurut', description: 'Xem lịch sử các lệnh rút tiền' },
    { command: 'hotro', description: 'Nhắn hỗ trợ trực tiếp cho Admin (/hotro nội dung)' },
    { command: 'keo', description: 'Danh sách kèo đang mở theo sàn' },
    { command: 'tim', description: 'Tìm kèo theo từ khóa (VD: /tim ensure)' },
    { command: 'chatid', description: 'Xem mã ID phòng chat' },
    { command: 'help', description: 'Hướng dẫn dùng Bot OrderX' },
  ];
  await tgCall(token, 'setMyCommands', { commands: publicCommands }).catch(() => {});

  const groupAdminCommands = [
    { command: 'setjoin', description: 'Thêm group này vào danh sách bắt buộc join' },
    { command: 'deljoin', description: 'Gỡ group này khỏi danh sách bắt buộc join' },
    { command: 'listjoin', description: 'Xem các group đang yêu cầu join' },
    { command: 'delete', description: 'Xóa sạch tin nhắn cũ trong nhóm này' },
    ...publicCommands,
  ];
  await tgCall(token, 'setMyCommands', {
    commands: groupAdminCommands,
    scope: { type: 'all_chat_administrators' },
  }).catch(() => {});

  if (adminChatId && /^-?\d+$/.test(String(adminChatId).trim())) {
    const adminCommands = [
      { command: 'admin', description: 'Bảng điều khiển quản trị OrderX' },
      { command: 'duyet', description: 'Hàng chờ duyệt bài nộp' },
      { command: 'rut', description: 'Hàng chờ chuyển khoản rút tiền' },
      { command: 'bank', description: 'Hàng chờ duyệt ngân hàng' },
      { command: 'sync', description: 'Đồng bộ kèo mới ngay lập tức' },
      { command: 'dm', description: 'Nhắn riêng 1 user (/dm username nội dung)' },
      { command: 'guitatca', description: 'Nhắn riêng toàn bộ user đã xác thực' },
      { command: 'delete', description: 'Xóa tin nhắn cũ trong group (/delete ID_group)' },
      { command: 'listjoin', description: 'Xem các group bắt buộc join khi xác thực' },
      { command: 'gia', description: 'Chỉnh giá chốt (/gia 2 20000)' },
      { command: 'phidon', description: 'Chỉnh phí công đơn hàng (/phidon 10 5000)' },
      { command: 'minrut', description: 'Chỉnh hạn mức rút tối thiểu' },
      { command: 'thongke', description: 'Thống kê tài chính & hệ thống' },
      { command: 'thongbao', description: 'Gửi thông báo vào Group' },
      ...publicCommands,
    ];
    await tgCall(token, 'setMyCommands', {
      commands: adminCommands,
      scope: { type: 'chat', chat_id: Number(adminChatId) },
    }).catch(() => {});
  }
  return { ok: true };
}

export async function registerBotWebhook(token, webhookUrl, adminChatId = '') {
  if (!token) throw new Error('Vui lòng nhập và lưu Telegram Bot Token trước khi kích hoạt Webhook');
  if (!webhookUrl.startsWith('https://')) {
    throw new Error('Telegram Webhook yêu cầu HTTPS công khai (chạy trên máy cá nhân dùng lệnh: npm run bot)');
  }
  const data = await tgCall(token, 'setWebhook', {
    url: webhookUrl,
    allowed_updates: ['message', 'callback_query', 'channel_post'],
    drop_pending_updates: true,
  });
  if (!data.ok) throw new Error(data.description || 'Không thể đăng ký Webhook Telegram');
  await registerBotCommands(token, adminChatId);
  return data;
}

export async function sendRawTelegram(token, chatId, text, replyMarkup = null) {
  if (!token || !chatId) return { ok: false, skipped: true, reason: 'Chưa cấu hình Bot Token hoặc Chat ID trong Admin' };
  const payload = {
    chat_id: String(chatId),
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return tgCall(token, 'sendMessage', payload);
}

export async function deleteRawTelegram(token, chatId, messageId) {
  if (!token || !chatId || !messageId) return { ok: false };
  try {
    return await tgCall(token, 'deleteMessage', {
      chat_id: String(chatId),
      message_id: Number(messageId),
    });
  } catch {
    return { ok: false };
  }
}

export async function deleteTrackedTelegramMessages(state, refs = []) {
  if (!Array.isArray(refs) || refs.length === 0) return 0;
  const tg = getTelegramConfig(state?.sync_settings);
  if (!tg.token) return 0;
  const seen = new Set();
  let deleted = 0;
  for (const ref of refs) {
    const cid = String(ref?.chat_id || '').trim();
    const mid = Number(ref?.message_id || 0);
    if (!cid || !mid) continue;
    const key = `${cid}:${mid}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const r = await deleteRawTelegram(tg.token, cid, mid).catch(() => ({ ok: false }));
    if (r?.ok) deleted++;
  }
  return deleted;
}

export async function trackEntityTelegramMessages(collection, entityId, sentMessages = []) {
  if (!Array.isArray(sentMessages) || sentMessages.length === 0) return;
  const id = Number(entityId || 0);
  if (!id) return;
  await mutateState((st) => {
    const list = st[collection];
    if (!Array.isArray(list)) return;
    const item = list.find((x) => Number(x.id) === id);
    if (!item) return;
    if (!Array.isArray(item.tg_admin_messages)) item.tg_admin_messages = [];
    for (const m of sentMessages) {
      if (!m?.chat_id || !m?.message_id) continue;
      if (!item.tg_admin_messages.some((x) => String(x.chat_id) === String(m.chat_id) && Number(x.message_id) === Number(m.message_id))) {
        item.tg_admin_messages.push({ chat_id: String(m.chat_id), message_id: Number(m.message_id) });
      }
    }
    if (item.tg_admin_messages.length > 20) {
      item.tg_admin_messages = item.tg_admin_messages.slice(-20);
    }
  }).catch(() => {});
}

async function editRawTelegram(token, chatId, messageId, text, replyMarkup = null) {
  if (!token || !chatId || !messageId) return { ok: false };
  const payload = {
    chat_id: String(chatId),
    message_id: Number(messageId),
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  return tgCall(token, 'editMessageText', payload);
}

async function answerCb(token, cbId, text = '', showAlert = false) {
  if (!token || !cbId) return;
  await tgCall(token, 'answerCallbackQuery', {
    callback_query_id: cbId,
    text: String(text || '').slice(0, 190),
    show_alert: Boolean(showAlert),
  }).catch(() => {});
}

function platLabel(p) {
  return { tiktok: 'TikTok Shop', shopee: 'Shopee', lazada: 'Lazada', tiki: 'Tiki' }[String(p || '').toLowerCase()] || 'TMĐT';
}

export function buildAlertTemplate(event, data = {}, webOrigin = 'https://orderx.vercel.app') {
  const vnTime = new Date().toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
  const vnDate = new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const isHttps = webOrigin.startsWith('https://');
  const urlRow = (text, path) => (isHttps ? [{ text, url: `${webOrigin}${path}` }] : []);

  switch (event) {
    // ==================== KÊNH 1: GROUP CHAT CÔNG KHAI ====================
    case 'new_tasks': {
      const tasks = Array.isArray(data.tasks) ? data.tasks : [];
      const sys = data._sys || null;
      const blocks = tasks.slice(0, 6).map((t, i) => {
        const price = t.local_price_override != null ? t.local_price_override : t.effective_target_price;
        const slotTxt = t.remaining_submissions == null ? 'Mở tự do' : `${t.remaining_submissions} lượt`;
        const eMin = sys ? calcOrderFeeBreakdown(t.earning_min, sys).net_earning : Number(t.earning_min || 0);
        const eMax = sys ? calcOrderFeeBreakdown(t.earning_max, sys).net_earning : Number(t.earning_max || 0);
        return (
          `<b>${i + 1}. ${escapeHtml(t.title)}</b>\n` +
          `<blockquote>Sàn: <b>${escapeHtml(platLabel(t.platform))}</b>  |  Còn lại: <b>${slotTxt}</b>\n` +
          `Giá chốt: <code>${formatVnd(price)}</code>\n` +
          `Công dự kiến: <b>${formatVnd(eMin)} – ${formatVnd(eMax)}</b></blockquote>`
        );
      });
      const kb = [];
      if (isHttps) {
        if (tasks.length === 1 && tasks[0]?.id) {
          kb.push([{ text: 'Nhận kèo ngay trên OrderX', url: `${webOrigin}/tasks/${tasks[0].id}` }]);
        } else {
          kb.push([{ text: `Mở danh sách ${tasks.length} kèo mới`, url: `${webOrigin}/tasks` }]);
        }
      }
      return {
        targets: 'group',
        text:
          `<b>ORDERX  •  KÈO MỚI VỪA MỞ (${tasks.length})</b>\n` +
          `<i>Cập nhật lúc ${vnTime} ngày ${vnDate}</i>\n\n` +
          `${blocks.join('\n')}`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'withdrawal_approved_group': {
      const maskedUser = maskUsername(data.username);
      const safeBank = maskBankName(data.bank_name);
      const maskedAcc = maskBankAccount(data.bank_account_number);
      const kb = [];
      if (isHttps) kb.push([{ text: 'Xem kèo đang mở trên OrderX', url: `${webOrigin}/tasks` }]);
      return {
        targets: 'group',
        text:
          `<b>ORDERX  •  GIẢI NGÂN THÀNH CÔNG</b>\n\n` +
          `<blockquote>Thành viên: <b>${escapeHtml(maskedUser)}</b>\n` +
          `Số tiền: <b>${formatVnd(data.amount)}</b>\n` +
          `Ngân hàng: <b>${escapeHtml(safeBank)}</b> (<code>${escapeHtml(maskedAcc)}</code>)\n` +
          `Trạng thái: <b>Đã chuyển khoản</b>  •  ${vnTime}</blockquote>\n` +
          `<i>Thông tin tài khoản được tự động ẩn để bảo mật quyền riêng tư.</i>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    // ==================== KÊNH 2: ADMIN DM RIÊNG TƯ ====================
    case 'new_submission': {
      const sid = Number(data.submission_id || 0);
      const kb = [];
      if (sid > 0) {
        kb.push([
          { text: '✓ Duyệt sơ bộ', callback_data: `act:sub_ok:${sid}` },
          { text: '✓ Hoàn tất & Cộng ví', callback_data: `act:sub_done:${sid}` },
        ]);
        kb.push([{ text: '✕ Từ chối bài nộp', callback_data: `act:sub_rej:${sid}` }]);
      }
      const uRow = urlRow('Mở trang duyệt Admin', '/admin/submissions');
      if (uRow.length) kb.push(uRow);
      const profitAmt = Number(data.admin_profit ?? data.platform_fee ?? 0);
      const profitLine = profitAmt > 0 ? `\nPhí / Lời Admin: <b>+${formatVnd(profitAmt)}</b>` : '';
      return {
        targets: 'admin',
        text:
          `<b>PHIẾU DUYỆT ĐƠN #${sid || 'TEST'}</b>  •  ${vnTime}\n\n` +
          `<blockquote>Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `Nhiệm vụ: <b>${escapeHtml(data.task_title)}</b>\n` +
          `Mã đơn: <code>${escapeHtml(data.order_code)}</code>\n` +
          `Giá mua: <code>${formatVnd(data.purchase_price)}</code>  |  Chốt: <code>${formatVnd(data.target_price)}</code>\n` +
          `Trả User: <b>+${formatVnd(data.estimated_earning)}</b>${profitLine}</blockquote>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'tracking_updated': {
      const sid = Number(data.submission_id || 0);
      const kb = [];
      if (sid > 0) {
        if (!data.is_admin_approved) {
          kb.push([
            { text: '✓ Duyệt sơ bộ', callback_data: `act:sub_ok:${sid}` },
            { text: '✓ Hoàn tất & Cộng ví', callback_data: `act:sub_done:${sid}` },
          ]);
        } else {
          kb.push([{ text: '✓ Hoàn tất & Cộng ví', callback_data: `act:sub_done:${sid}` }]);
        }
        kb.push([{ text: '✕ Từ chối bài nộp', callback_data: `act:sub_rej:${sid}` }]);
      }
      const uRow = urlRow('Mở trang duyệt Admin', '/admin/submissions');
      if (uRow.length) kb.push(uRow);
      return {
        targets: 'admin',
        text:
          `<b>CẬP NHẬT MÃ VẬN ĐƠN #${sid || 'TEST'}</b>  •  ${vnTime}\n\n` +
          `<blockquote>Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `Nhiệm vụ: <b>${escapeHtml(data.task_title)}</b>\n` +
          `Mã đơn hàng: <code>${escapeHtml(data.order_code)}</code>\n` +
          `Mã vận đơn: <code>${escapeHtml(data.tracking_code)}</code>\n` +
          `Giá mua: <code>${formatVnd(data.purchase_price)}</code>  |  Công: <b>+${formatVnd(data.estimated_earning)}</b></blockquote>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'delivery_confirmed': {
      const sid = Number(data.submission_id || 0);
      const kb = [];
      if (sid > 0) {
        kb.push([{ text: '✓ Hoàn tất đối soát & Cộng ví', callback_data: `act:sub_done:${sid}` }]);
      }
      const uRow = urlRow('Mở đối soát Admin', '/admin/submissions');
      if (uRow.length) kb.push(uRow);
      return {
        targets: 'admin',
        text:
          `<b>XÁC NHẬN ĐÃ GIAO HÀNG #${sid}</b>  •  ${vnTime}\n\n` +
          `<blockquote>Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `Mã đơn: <code>${escapeHtml(data.order_code)}</code>\n` +
          `Ngày giao: <b>${escapeHtml(data.delivery_date)}</b>${data.shipper_name ? ` (${escapeHtml(data.shipper_name)})` : ''}\n` +
          `Công dự kiến: <b>+${formatVnd(data.estimated_earning || 0)}</b></blockquote>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'new_withdrawal': {
      const wid = Number(data.request_id || 0);
      const kb = [];
      if (wid > 0) {
        kb.push([
          { text: '✓ Đã chuyển khoản (Báo Group)', callback_data: `act:wd_ok:${wid}` },
          { text: '✕ Từ chối & Hoàn ví', callback_data: `act:wd_rej:${wid}` },
        ]);
      }
      const uRow = urlRow('Mở hàng chờ Rút tiền', '/admin/withdrawals');
      if (uRow.length) kb.push(uRow);
      const feeLine = Number(data.fee || 0) > 0 ? `\nPhí: <code>${formatVnd(data.fee)}</code> (Gốc: ${formatVnd(data.gross_amount)})` : '';
      return {
        targets: 'admin',
        text:
          `<b>LỆNH RÚT TIỀN #${wid || 'TEST'}</b>  •  ${vnTime}\n\n` +
          `<blockquote>Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `Thực chuyển: <b>${formatVnd(data.amount)}</b>${feeLine}\n` +
          `Ngân hàng: <b>${escapeHtml(data.bank_name)}</b>\n` +
          `Số tài khoản: <code>${escapeHtml(data.bank_account_number)}</code>\n` +
          `Chủ tài khoản: <b>${escapeHtml(data.bank_account_holder_name)}</b>${data.bank_branch ? `\nChi nhánh: ${escapeHtml(data.bank_branch)}` : ''}</blockquote>\n` +
          `<i>Bấm "Đã chuyển khoản" để duyệt và gửi thông báo ẩn STK lên Group.</i>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'new_bank_request': {
      const bid = Number(data.request_id || 0);
      const kb = [];
      if (bid > 0) {
        kb.push([
          { text: '✓ Duyệt ngân hàng', callback_data: `act:bk_ok:${bid}` },
          { text: '✕ Từ chối', callback_data: `act:bk_rej:${bid}` },
        ]);
      }
      const uRow = urlRow('Mở duyệt Ngân hàng', '/admin/banks');
      if (uRow.length) kb.push(uRow);
      return {
        targets: 'admin',
        text:
          `<b>XÁC MINH NGÂN HÀNG #${bid}</b>  •  ${vnTime}\n\n` +
          `<blockquote>Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `Ngân hàng: <b>${escapeHtml(data.bank_name)}</b>\n` +
          `Số tài khoản: <code>${escapeHtml(data.account_number)}</code>\n` +
          `Chủ tài khoản: <b>${escapeHtml(data.holder_name)}</b>\n` +
          `Chi nhánh: ${escapeHtml(data.branch || '—')}</blockquote>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'support_message': {
      const kb = [];
      const uRow = urlRow('Trả lời ngay trên Admin', '/admin/support');
      if (uRow.length) kb.push(uRow);
      return {
        targets: 'admin',
        text:
          `<b>HỖ TRỢ KHÁCH HÀNG</b>  •  @${escapeHtml(data.username)}\n` +
          `<blockquote>${escapeHtml(data.message || '[Ảnh đính kèm]')}</blockquote>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'new_user':
      return {
        targets: 'admin',
        text: `<b>THÀNH VIÊN MỚI</b>  •  <b>@${escapeHtml(data.username)}</b> (${escapeHtml(data.role)})  |  Zalo: <code>${escapeHtml(data.zalo_phone || '—')}</code>`,
        markup: null,
      };

    default: {
      const kb = [];
      const customLink = String(data.link || '').trim();
      if (/^https?:\/\//i.test(customLink)) {
        kb.push([{ text: 'Mở liên kết thông báo ↗', url: customLink }]);
      } else if (customLink.startsWith('/') && isHttps) {
        kb.push([{ text: 'Xem chi tiết trên OrderX', url: `${webOrigin}${customLink}` }]);
      } else {
        const uRow = urlRow('Mở OrderX', '/tasks');
        if (uRow.length) kb.push(uRow);
      }
      return {
        targets: data.target === 'admin' ? 'admin' : 'group',
        text: `<b>THÔNG BÁO ORDERX</b>\n<blockquote>${escapeHtml(data.message || 'Kết nối Bot Telegram thành công.')}</blockquote>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }
  }
}

export async function dispatchTelegramEvent(state, event, data, req = null, throwOnError = false) {
  const tg = getTelegramConfig(state.sync_settings);
  const isTest = event === 'test' || Boolean(data?._is_test);
  if (!isTest && !tg.enabled) return { ok: false, skipped: true };

  const gateMap = {
    new_tasks: 'tg_notify_tasks',
    new_submission: 'tg_notify_submissions',
    tracking_updated: 'tg_notify_submissions',
    delivery_confirmed: 'tg_notify_submissions',
    new_withdrawal: 'tg_notify_withdrawals',
    withdrawal_approved_group: 'tg_notify_withdrawal_group',
    new_bank_request: 'tg_notify_banks',
    support_message: 'tg_notify_support',
  };
  if (!isTest && gateMap[event] && !tg[gateMap[event]]) return { ok: false, skipped: true };

  if (!tg.token) {
    if (throwOnError) throw new Error('Chưa nhập Telegram Bot Token trong Admin → Bot Telegram');
    return { ok: false, skipped: true };
  }

  const origin = getPublicOrigin(req);
  const built = buildAlertTemplate(event, { ...data, _sys: getSystemSettings(state) }, origin);
  const recipients = new Set();

  if (built.targets === 'group') {
    if (tg.groupChatId) recipients.add(tg.groupChatId);
    else if (throwOnError) throw new Error('Chưa nhập Group Chat ID trong Admin');
  } else if (built.targets === 'admin') {
    if (tg.adminChatId) recipients.add(tg.adminChatId);
    else if (throwOnError) throw new Error('Chưa nhập Admin Chat ID riêng (nhắn /chatid riêng cho Bot rồi lưu vào Admin)');
  } else {
    if (tg.groupChatId) recipients.add(tg.groupChatId);
    if (tg.adminChatId) recipients.add(tg.adminChatId);
  }

  if (recipients.size === 0 && event !== 'new_tasks') return { ok: false, skipped: true };

  let lastRes = { ok: false };
  const sentMessages = [];
  for (const chatId of recipients) {
    try {
      lastRes = await sendRawTelegram(tg.token, chatId, built.text, built.markup);
      if (lastRes?.ok && lastRes?.result?.message_id) {
        sentMessages.push({ chat_id: String(chatId), message_id: Number(lastRes.result.message_id) });
      }
    } catch (err) {
      if (throwOnError) throw err;
    }
  }

  // Fan out new tasks directly (DM) to every verified user in parallel batches!
  let dmSentCount = 0;
  if (event === 'new_tasks' && !isTest && tg.tg_notify_users_new_tasks !== false) {
    const userChatIds = [];
    const seenIds = new Set(Array.from(recipients).map((x) => String(x)));
    for (const u of (state.users || [])) {
      if (!u || u.is_active === false || !u.telegram_verified) continue;
      const cid = String(u.telegram_chat_id || '').trim();
      if (!cid || seenIds.has(cid)) continue;
      seenIds.add(cid);
      userChatIds.push(cid);
    }
    const BATCH = 15;
    for (let i = 0; i < userChatIds.length; i += BATCH) {
      const slice = userChatIds.slice(i, i + BATCH);
      const batchRes = await Promise.allSettled(
        slice.map((cid) => sendRawTelegram(tg.token, cid, built.text, built.markup))
      );
      for (const r of batchRes) {
        if (r.status === 'fulfilled' && r.value?.ok) dmSentCount++;
      }
    }
    if (dmSentCount > 0 && !lastRes.ok) lastRes = { ok: true };
  }

  if (throwOnError && !lastRes.ok) {
    throw new Error(lastRes.description || 'Telegram từ chối gửi tin — kiểm tra Bot Token và đảm bảo đã thêm Bot vào Group hoặc nhắn /start');
  }
  return { ...lastRes, sent_messages: sentMessages, dm_sent_count: dmSentCount };
}

// ==================== USER VERIFICATION, GROUP MEMBERSHIP & ADMIN DM ENGINE ====================
function isJoinedMemberStatus(res) {
  if (!res || !res.ok || !res.result) return false;
  const st = String(res.result.status || '').toLowerCase();
  if (st === 'creator' || st === 'administrator' || st === 'member') return true;
  if (st === 'restricted' && res.result.is_member === true) return true;
  return false;
}

export async function checkUserJoinedGroups(token, tgUserId, requiredGroups = []) {
  const groups = Array.isArray(requiredGroups) ? requiredGroups : [];
  if (groups.length === 0) return { allJoined: true, missingGroups: [], botPermissionErrors: [] };

  const checks = await Promise.all(
    groups.map(async (g) => {
      try {
        const res = await tgCall(token, 'getChatMember', {
          chat_id: String(g.chat_id),
          user_id: Number(tgUserId),
        });
        if (isJoinedMemberStatus(res)) return { group: g, joined: true, permErr: false };
        const desc = String(res?.description || '');
        const permErr = !res?.ok && /chat not found|member list is inaccessible|not enough rights|bot was kicked|forbidden/i.test(desc);
        return { group: g, joined: false, permErr, reason: desc };
      } catch (err) {
        return { group: g, joined: false, permErr: true, reason: err?.message || '' };
      }
    })
  );

  const missingGroups = checks.filter((c) => !c.joined).map((c) => c.group);
  const botPermissionErrors = checks.filter((c) => c.permErr).map((c) => ({ title: c.group.title, reason: c.reason }));
  return { allJoined: missingGroups.length === 0, missingGroups, botPermissionErrors };
}

async function resolveGroupInviteUrl(token, chatId, explicitLink = '', chatObj = null) {
  const cleanExplicit = String(explicitLink || '').trim();
  if (/^https?:\/\/t\.me\/.+/i.test(cleanExplicit)) return cleanExplicit;
  if (chatObj?.username) return `https://t.me/${chatObj.username}`;
  try {
    const info = await tgCall(token, 'getChat', { chat_id: String(chatId) });
    if (info?.ok && info?.result) {
      if (info.result.username) return `https://t.me/${info.result.username}`;
      if (info.result.invite_link) return info.result.invite_link;
    }
  } catch {}
  try {
    const exp = await tgCall(token, 'exportChatInviteLink', { chat_id: String(chatId) });
    if (exp?.ok && typeof exp.result === 'string' && exp.result.startsWith('http')) return exp.result;
  } catch {}
  return '';
}

function buildMissingGroupsPrompt(user, missingGroups, verifyToken, botPermissionErrors = []) {
  const lines = missingGroups.map((g, i) => `• <b>${i + 1}. ${escapeHtml(g.title)}</b>${g.invite_url ? '' : ' (chưa có link mời — liên hệ Admin)'}`).join('\n');
  const kb = [];
  for (const g of missingGroups) {
    if (g.invite_url && /^https?:\/\//i.test(g.invite_url)) {
      kb.push([{ text: `Tham gia: ${g.title}`.slice(0, 56), url: g.invite_url }]);
    }
  }
  kb.push([{ text: '✅ Tôi đã tham gia — Kiểm tra lại', callback_data: `verify:check:${verifyToken}` }]);

  const permHint = botPermissionErrors.length
    ? `\n\n<i>Lưu ý kỹ thuật: Bot cần được cấp quyền Quản trị viên trong group để kiểm tra thành viên.</i>`
    : '';

  return {
    text:
      `<b>XÁC THỰC TÀI KHOẢN ORDERX</b>\n\n` +
      `Tài khoản liên kết: <b>@${escapeHtml(user.username)}</b>\n\n` +
      `<blockquote>Vui lòng tham gia đầy đủ <b>${missingGroups.length} nhóm Telegram</b> bên dưới để hoàn tất xác thực và nhận thông báo kèo mới:\n\n${lines}</blockquote>\n\n` +
      `Sau khi tham gia xong, bấm nút <b>"✅ Tôi đã tham gia — Kiểm tra lại"</b> bên dưới.${permHint}`,
    markup: { inline_keyboard: kb },
  };
}

async function completeUserTelegramVerification(token, state, tgFrom, rawVerifyToken, origin, isHttps) {
  const verifyToken = String(rawVerifyToken || '').trim().replace(/^verify_/i, '');
  const tgUid = String(tgFrom?.id || '').trim();
  const tgUsername = String(tgFrom?.username || '').trim();
  const tgFullName = [tgFrom?.first_name, tgFrom?.last_name].filter(Boolean).join(' ').trim();

  if (!verifyToken || !tgUid) {
    return {
      ok: false,
      verified: false,
      text: '<b>Mã xác thực không hợp lệ</b>\n<blockquote>Vui lòng quay lại website OrderX và bấm nút <b>Mở Bot Telegram xác thực</b> để lấy đường dẫn mới.</blockquote>',
      markup: isHttps ? { inline_keyboard: [[{ text: 'Mở trang xác thực OrderX', url: `${origin}/verify-telegram` }]] } : null,
    };
  }

  const users = state.users || [];
  let targetUser = users.find((u) => u && String(u.telegram_verify_token || '').trim() === verifyToken);
  if (!targetUser) {
    const alreadyMine = users.find((u) => u && u.telegram_verified && String(u.telegram_chat_id || '') === tgUid);
    if (alreadyMine) {
      return {
        ok: true,
        verified: true,
        already: true,
        text:
          `<b>✓ TÀI KHOẢN ĐÃ ĐƯỢC XÁC THỰC</b>\n\n` +
          `<blockquote>Tài khoản OrderX: <b>@${escapeHtml(alreadyMine.username)}</b>\nTrạng thái: <b>Đã xác thực Telegram</b></blockquote>\n\n` +
          `Bạn sẽ tự động nhận thông báo ngay tại đây mỗi khi có nhiệm vụ mới.`,
        markup: isHttps ? { inline_keyboard: [[{ text: 'Mở danh sách nhiệm vụ OrderX', url: `${origin}/tasks` }]] } : null,
      };
    }
    return {
      ok: false,
      verified: false,
      text: '<b>Mã xác thực đã hết hạn hoặc không tồn tại</b>\n<blockquote>Vui lòng tải lại trang xác thực trên website OrderX và bấm lại nút mở Bot.</blockquote>',
      markup: isHttps ? { inline_keyboard: [[{ text: 'Mở trang OrderX', url: `${origin}/verify-telegram` }]] } : null,
    };
  }

  // Strict 1-to-1 Rule (Direction 1): This OrderX account must NOT already be bound to another Telegram account
  if (targetUser.telegram_verified && targetUser.telegram_chat_id && String(targetUser.telegram_chat_id) !== tgUid) {
    return {
      ok: false,
      verified: false,
      text:
        `<b>Tài khoản OrderX đã liên kết Telegram khác</b>\n` +
        `<blockquote>Tài khoản <b>@${escapeHtml(targetUser.username)}</b> đã được xác thực với 1 tài khoản Telegram khác trước đó.\nMỗi tài khoản OrderX chỉ được liên kết duy nhất <b>1 tài khoản Telegram</b> (liên hệ Admin nếu cần gỡ liên kết cũ).</blockquote>`,
      markup: null,
    };
  }

  // Strict 1-to-1 Rule (Direction 2): This Telegram account must NOT already be bound to another OrderX account
  const duplicateOwner = users.find(
    (u) => u && Number(u.id) !== Number(targetUser.id) && (u.telegram_verified || u.telegram_chat_id) && String(u.telegram_chat_id || '') === tgUid
  );
  if (duplicateOwner) {
    return {
      ok: false,
      verified: false,
      text:
        `<b>Tài khoản Telegram đã được liên kết</b>\n` +
        `<blockquote>Telegram này đã gắn với tài khoản OrderX <b>@${escapeHtml(duplicateOwner.username)}</b>.\nMỗi tài khoản Telegram chỉ được liên kết duy nhất <b>1 tài khoản OrderX</b>.</blockquote>`,
      markup: null,
    };
  }

  // Save pending Telegram ID so user can also click "Check" directly on the web after joining groups
  if (String(targetUser.telegram_pending_chat_id || '') !== tgUid) {
    await mutateState((st) => {
      const u = st.users.find((x) => Number(x.id) === Number(targetUser.id));
      const taken = st.users.some((x) => Number(x.id) !== Number(targetUser.id) && String(x.telegram_chat_id || '') === tgUid);
      if (u && !u.telegram_verified && !taken) {
        u.telegram_pending_chat_id = tgUid;
        u.telegram_pending_username = tgUsername;
        u.telegram_pending_full_name = tgFullName;
      }
    }).catch(() => {});
  }

  const requiredGroups = getRequiredGroups(state.sync_settings);
  const check = await checkUserJoinedGroups(token, tgUid, requiredGroups);
  if (!check.allJoined) {
    const prompt = buildMissingGroupsPrompt(targetUser, check.missingGroups, verifyToken, check.botPermissionErrors);
    return {
      ok: true,
      verified: false,
      missing_count: check.missingGroups.length,
      text: prompt.text,
      markup: prompt.markup,
    };
  }

  const bindResult = await mutateState((st) => {
    const u = st.users.find((x) => Number(x.id) === Number(targetUser.id));
    if (!u) return { conflict: 'not_found' };
    if (u.telegram_verified && u.telegram_chat_id && String(u.telegram_chat_id) !== tgUid) {
      return { conflict: 'account_taken' };
    }
    const other = st.users.find((x) => Number(x.id) !== Number(u.id) && String(x.telegram_chat_id || '') === tgUid);
    if (other) {
      return { conflict: 'telegram_taken', otherUsername: other.username };
    }
    u.telegram_verified = true;
    u.telegram_chat_id = tgUid;
    u.telegram_username = tgUsername;
    u.telegram_full_name = tgFullName;
    u.telegram_verified_at = nowIso();
    u.telegram_verify_token = '';
    delete u.telegram_pending_chat_id;
    delete u.telegram_pending_username;
    delete u.telegram_pending_full_name;
    addNotification(
      st,
      u.id,
      'Xác thực Telegram thành công',
      'Tài khoản đã được mở khóa và đồng bộ 1-1 với Bot Telegram để nhận kèo mới & hỗ trợ trực tiếp.',
      'success',
      '/tasks'
    );
    emitRealtime(st, {
      type: 'telegram_verified',
      scope: `user:${u.id}`,
      payload: {
        telegram_verified: true,
        telegram_username: tgUsername,
        telegram_full_name: tgFullName,
      },
    });
    emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'users', id: u.id } });
    return { ok: true };
  });

  if (bindResult?.conflict === 'telegram_taken') {
    return {
      ok: false,
      verified: false,
      text: `<b>Tài khoản Telegram đã được liên kết</b>\n<blockquote>Telegram này đã gắn với <b>@${escapeHtml(bindResult.otherUsername)}</b>. Mỗi tài khoản chỉ được liên kết 1 tài khoản Telegram.</blockquote>`,
      markup: null,
    };
  }
  if (bindResult?.conflict === 'account_taken') {
    return {
      ok: false,
      verified: false,
      text: `<b>Tài khoản OrderX đã liên kết Telegram khác</b>\n<blockquote>Mỗi tài khoản chỉ được liên kết duy nhất 1 tài khoản Telegram.</blockquote>`,
      markup: null,
    };
  }

  return {
    ok: true,
    verified: true,
    text:
      `<b>🎉 XÁC THỰC TÀI KHOẢN THÀNH CÔNG!</b>\n\n` +
      `<blockquote>Tài khoản OrderX: <b>@${escapeHtml(targetUser.username)}</b>\n` +
      `Telegram liên kết: <b>${escapeHtml(tgUsername ? '@' + tgUsername : (tgFullName || tgUid))}</b>\n` +
      `Liên kết 1-1: <b>Đã kích hoạt & mở khóa toàn bộ tính năng</b></blockquote>\n\n` +
      `Bạn có thể dùng các lệnh đồng bộ ngay tại đây:\n` +
      `• <code>/taikhoan</code> — Xem thông tin & hạng tài khoản\n` +
      `• <code>/vi</code> — Xem số dư ví & biến động thu nhập\n` +
      `• <code>/don</code> — Xem trạng thái đơn hàng\n` +
      `• <code>/lichsurut</code> — Xem lịch sử rút tiền\n` +
      `• <code>/hotro [nội dung]</code> — Nhắn trực tiếp với Admin`,
    markup: {
      inline_keyboard: [
        [{ text: 'Xem thông tin tài khoản', callback_data: 'u:me' }, { text: 'Xem kèo đang mở', callback_data: 'nav:keo:all' }],
        ...(isHttps ? [[{ text: 'Mở danh sách nhiệm vụ ngay', url: `${origin}/tasks` }]] : []),
      ],
    },
  };
}

export async function checkPendingWebVerification(userId, req = null) {
  const state = await readState(true);
  const tg = getTelegramConfig(state.sync_settings);
  const user = (state.users || []).find((u) => Number(u.id) === Number(userId));
  if (!user) throw new Error('Tài khoản không tồn tại');
  if (user.telegram_verified) return { verified: true, user };
  if (!tg.token) throw new Error('Bot Telegram chưa được cấu hình');

  const pendingChatId = String(user.telegram_pending_chat_id || user.telegram_chat_id || '').trim();
  if (!pendingChatId) {
    return {
      verified: false,
      reason: 'Bạn chưa bấm mở Bot Telegram để liên kết. Hãy bấm nút "Mở Bot Telegram xác thực" và nhấn Start trong Telegram trước nhé.',
      missing_groups: tg.required_groups.map((g) => ({ title: g.title, invite_url: g.invite_url })),
    };
  }

  const origin = getPublicOrigin(req);
  const isHttps = origin.startsWith('https://');
  const res = await completeUserTelegramVerification(
    tg.token,
    state,
    {
      id: pendingChatId,
      username: user.telegram_pending_username || user.telegram_username || '',
      first_name: user.telegram_pending_full_name || user.telegram_full_name || '',
    },
    user.telegram_verify_token,
    origin,
    isHttps
  );

  if (res.verified) {
    await sendRawTelegram(tg.token, pendingChatId, res.text, res.markup).catch(() => {});
    const fresh = await readState(true);
    const updatedUser = (fresh.users || []).find((u) => Number(u.id) === Number(userId)) || user;
    return { verified: true, user: updatedUser };
  }

  const check = await checkUserJoinedGroups(tg.token, pendingChatId, tg.required_groups);
  return {
    verified: false,
    reason: check.missingGroups.length
      ? `Bạn chưa tham gia đủ ${check.missingGroups.length} nhóm Telegram bắt buộc bên trên.`
      : 'Vui lòng bấm lại nút kiểm tra trong Bot Telegram để hoàn tất.',
    missing_groups: check.missingGroups.map((g) => ({ title: g.title, invite_url: g.invite_url })),
  };
}

export async function sendAdminTelegramMessage(state, opts = {}, req = null) {
  const tg = getTelegramConfig(state.sync_settings);
  if (!tg.token) throw new Error('Chưa cấu hình Telegram Bot Token trong Admin → Bot Telegram');

  const target = opts.target === 'all' ? 'all' : 'user';
  const title = String(opts.title || '').trim().slice(0, 120);
  const message = String(opts.message || '').trim().slice(0, 3200);
  const rawLink = String(opts.link || '').trim();
  const alsoWebNotif = opts.also_web_notification !== false;
  if (!message) throw new Error('Vui lòng nhập nội dung tin nhắn');

  const origin = getPublicOrigin(req);
  const isHttps = origin.startsWith('https://');
  const kb = [];
  if (/^https?:\/\/[^\s"'<>]+$/i.test(rawLink)) {
    kb.push([{ text: 'Mở liên kết', url: rawLink }]);
  } else if (rawLink.startsWith('/') && !rawLink.startsWith('//') && isHttps) {
    kb.push([{ text: 'Xem chi tiết trên OrderX', url: `${origin}${rawLink}` }]);
  } else if (isHttps) {
    kb.push([{ text: 'Mở OrderX', url: `${origin}/tasks` }]);
  }
  const markup = kb.length ? { inline_keyboard: kb } : null;

  const heading = title ? `<b>${escapeHtml(title)}</b>` : '<b>THÔNG BÁO RIÊNG TỪ ADMIN ORDERX</b>';
  const htmlText = `${heading}\n\n<blockquote>${escapeHtml(message)}</blockquote>`;

  const allUsers = (state.users || []).filter((u) => u && u.is_active !== false);
  let recipients = [];

  if (target === 'user') {
    const uid = Number(opts.user_id || 0);
    const uname = String(opts.username || '').replace(/^@+/, '').trim().toLowerCase();
    const found = allUsers.find((u) => (uid && Number(u.id) === uid) || (uname && u.username.toLowerCase() === uname));
    if (!found) throw new Error('Không tìm thấy thành viên này');
    if (!found.telegram_chat_id) {
      throw new Error(`Thành viên @${found.username} chưa xác thực Bot Telegram nên chưa có Chat ID để gửi tin`);
    }
    recipients = [found];
  } else {
    recipients = allUsers.filter((u) => u.telegram_verified && u.telegram_chat_id);
    if (recipients.length === 0) {
      throw new Error('Chưa có thành viên nào xác thực Bot Telegram để gửi tin nhắn');
    }
  }

  let sent = 0;
  let failed = 0;
  const BATCH = 15;
  for (let i = 0; i < recipients.length; i += BATCH) {
    const slice = recipients.slice(i, i + BATCH);
    const results = await Promise.allSettled(
      slice.map((u) => sendRawTelegram(tg.token, u.telegram_chat_id, htmlText, markup))
    );
    for (const r of results) {
      if (r.status === 'fulfilled' && r.value?.ok) sent++;
      else failed++;
    }
  }

  if (alsoWebNotif && recipients.length > 0) {
    const safeLink = (/^https?:\/\/[^\s"'<>]+$/i.test(rawLink) || (rawLink.startsWith('/') && !rawLink.startsWith('//'))) ? rawLink : '';
    await mutateState((st) => {
      for (const rec of recipients) {
        addNotification(st, rec.id, title || 'Tin nhắn từ Admin OrderX', message, 'info', safeLink);
      }
    }).catch(() => {});
  }

  const totalUsersNonAdmin = allUsers.filter((u) => u.role !== 'admin').length;
  return {
    target,
    total: recipients.length,
    sent,
    failed,
    unverified_count: target === 'all' ? Math.max(0, totalUsersNonAdmin - recipients.length) : 0,
    recipient_usernames: recipients.slice(0, 5).map((u) => u.username),
  };
}

// ==================== SYNCED USER ACCOUNT VIEWS & 2-WAY SUPPORT BRIDGE ====================
function findVerifiedUserByTgId(state, tgUserId) {
  const tid = String(tgUserId || '').trim();
  if (!tid) return null;
  return (state.users || []).find(
    (u) => u && u.is_active !== false && u.telegram_verified && String(u.telegram_chat_id || '').trim() === tid
  ) || null;
}

function buildUserAccountKeyboard(activeTab, origin, isHttps) {
  const mark = (k, lbl) => (k === activeTab ? `● ${lbl}` : lbl);
  const kb = [
    [
      { text: mark('me', 'Tài khoản'), callback_data: 'u:me' },
      { text: mark('vi', 'Ví & Số dư'), callback_data: 'u:vi' },
    ],
    [
      { text: mark('don', 'Đơn hàng'), callback_data: 'u:don' },
      { text: mark('rut', 'Lịch sử rút'), callback_data: 'u:rut' },
    ],
    [
      { text: mark('bank', 'Ngân hàng & Ref'), callback_data: 'u:bank' },
      { text: 'Làm mới', callback_data: `u:${activeTab}` },
    ],
  ];
  if (isHttps) {
    const pathMap = { me: '/profile', vi: '/withdrawals', don: '/history', rut: '/withdrawals', bank: '/profile/bank-info' };
    kb.push([{ text: 'Mở trang này trên OrderX', url: `${origin}${pathMap[activeTab] || '/tasks'}` }]);
  }
  return { inline_keyboard: kb };
}

function renderUserAccountView(state, user, tab = 'me', origin = '', isHttps = false) {
  const ranks = getDynamicRanks(state);
  const sys = getSystemSettings(state);
  const ri = ranks[user.rank] || { label: user.rank || 'Thành viên', next: null };
  const daysActive = calcDaysActive(user.created_at);
  const mySubs = (state.submissions || []).filter((s) => Number(s.user_id) === Number(user.id) && !s.is_deleted).sort((a, b) => b.id - a.id);
  const myWds = (state.withdrawal_requests || []).filter((w) => Number(w.user_id) === Number(user.id)).sort((a, b) => b.id - a.id);
  const myIncomes = (state.income_transactions || []).filter((t) => Number(t.user_id) === Number(user.id)).sort((a, b) => b.id - a.id);
  const myRefs = (state.users || []).filter((x) => Number(x.referred_by_id) === Number(user.id));

  const pendingSubCnt = mySubs.filter((s) => s.status === 'pending' || s.status === 'exported_for_review').length;
  const pendingWdSum = myWds.filter((w) => w.status === 'pending').reduce((a, x) => a + Number(x.amount || 0), 0);
  const approvedWdSum = myWds.filter((w) => w.status === 'approved').reduce((a, x) => a + Number(x.amount || 0), 0);
  const hasBank = Boolean(user.bank_name && user.bank_account_number && user.bank_account_holder_name);
  const markup = buildUserAccountKeyboard(tab, origin, isHttps);

  if (tab === 'vi') {
    const recentTx = myIncomes.slice(0, 6).map((tx) => {
      const sign = Number(tx.amount) >= 0 ? '+' : '';
      return `• <code>${sign}${formatVnd(tx.amount)}</code> — ${escapeHtml(tx.description || tx.type)}\n  <i>${escapeHtml(tx.created_at || '')}</i>`;
    }).join('\n');
    const text =
      `<b>VÍ & BIẾN ĐỘNG SỐ DƯ  •  @${escapeHtml(user.username)}</b>\n\n` +
      `<blockquote>Số dư khả dụng: <b>${formatVnd(user.balance)}</b>\n` +
      `Đang chờ rút: <code>${formatVnd(pendingWdSum)}</code>\n` +
      `Tổng đã rút thành công: <code>${formatVnd(approvedWdSum)}</code>\n` +
      `Tổng công nhiệm vụ: <code>${formatVnd(user.total_task_earnings)}</code>\n` +
      `Hoa hồng giới thiệu: <code>${formatVnd(user.total_referral_bonuses)}</code>\n` +
      `Hạn mức rút tối thiểu: <code>${formatVnd(sys.min_withdrawal)}</code></blockquote>\n\n` +
      `<b>Biến động thu nhập gần nhất:</b>\n${recentTx || '<i>Chưa có giao dịch thu nhập nào.</i>'}`;
    return { text, markup };
  }

  if (tab === 'don') {
    const statusLabel = (s) => {
      if (s.status === 'completed') return '✓ Hoàn thành';
      if (s.status === 'rejected') return '✕ Từ chối';
      if (s.status === 'exported_for_review') return '🚚 Đã báo giao';
      if (s.is_admin_approved) return '✓ Đã duyệt — chờ giao';
      return '⏳ Chờ duyệt';
    };
    const rows = mySubs.slice(0, 6).map((s) => {
      const earn = s.status === 'completed' ? Number(s.final_earning || s.estimated_earning || 0) : Number(s.estimated_earning || 0);
      return `<b>#${s.id} • ${escapeHtml(s.task_title_snapshot || 'Nhiệm vụ')}</b>\n` +
        `Mã đơn: <code>${escapeHtml(s.order_code)}</code>  |  ${statusLabel(s)}\n` +
        `Mua: <code>${formatVnd(s.purchase_price)}</code>  •  Công: <b>+${formatVnd(earn)}</b>`;
    }).join('\n\n');
    const text =
      `<b>ĐƠN HÀNG CỦA BẠN  •  @${escapeHtml(user.username)}</b>\n` +
      `Tổng nộp: <b>${mySubs.length}</b>  |  Đang xử lý: <b>${pendingSubCnt}</b>  |  Hoàn thành: <b>${user.completed_tasks_count || 0}</b>\n\n` +
      (rows ? `<blockquote>${rows}</blockquote>` : '<blockquote>Bạn chưa nộp đơn hàng nào trên OrderX.</blockquote>');
    return { text, markup };
  }

  if (tab === 'rut') {
    const wdStatus = (st) => (st === 'approved' ? '✓ Đã chuyển khoản' : (st === 'rejected' ? '✕ Đã hoàn ví' : '⏳ Chờ chuyển khoản'));
    const rows = myWds.slice(0, 6).map((w) =>
      `<b>Lệnh #${w.id}</b>  •  ${wdStatus(w.status)}\n` +
      `Rút: <code>${formatVnd(w.amount)}</code>  •  Thực nhận: <b>${formatVnd(w.net_amount ?? w.amount)}</b>\n` +
      `${escapeHtml(w.bank_name || '')} (<code>${escapeHtml(maskBankAccount(w.bank_account_number))}</code>) • <i>${escapeHtml(w.created_at || '')}</i>`
    ).join('\n\n');
    const text =
      `<b>LỊCH SỬ RÚT TIỀN  •  @${escapeHtml(user.username)}</b>\n` +
      `Số dư hiện tại: <b>${formatVnd(user.balance)}</b>  |  Đang chờ: <code>${formatVnd(pendingWdSum)}</code>\n\n` +
      (rows ? `<blockquote>${rows}</blockquote>` : '<blockquote>Bạn chưa tạo lệnh rút tiền nào.</blockquote>');
    return { text, markup };
  }

  if (tab === 'bank') {
    const refLink = isHttps ? `${origin}/ref/${user.referral_code}` : user.referral_code;
    const bankBlock = hasBank
      ? `Ngân hàng: <b>${escapeHtml(user.bank_name)}</b>\nSố TK: <code>${escapeHtml(maskBankAccount(user.bank_account_number))}</code>\nChủ TK: <b>${escapeHtml(user.bank_account_holder_name)}</b>\nChi nhánh: ${escapeHtml(user.bank_branch || '—')}`
      : '<i>Chưa liên kết ngân hàng — vào Hồ sơ trên web để cập nhật.</i>';
    const text =
      `<b>NGÂN HÀNG & GIỚI THIỆU  •  @${escapeHtml(user.username)}</b>\n\n` +
      `<b>Tài khoản nhận thưởng:</b>\n<blockquote>${bankBlock}</blockquote>\n\n` +
      `<b>Chương trình giới thiệu (${sys.referral_commission_percent}% trọn đời):</b>\n` +
      `<blockquote>Mã giới thiệu: <code>${escapeHtml(user.referral_code || '')}</code>\n` +
      `Link mời: <code>${escapeHtml(refLink)}</code>\n` +
      `Đã mời: <b>${myRefs.length} thành viên</b>\n` +
      `Tổng hoa hồng: <b>${formatVnd(user.total_referral_bonuses)}</b></blockquote>`;
    return { text, markup };
  }

  // Default tab: 'me'
  const rankProgress = ri.next
    ? `\nTiến độ lên <b>${escapeHtml(ri.next.toUpperCase())}</b>: <code>${user.completed_tasks_count || 0}/${ri.orders}</code> đơn • <code>${daysActive}/${ri.days}</code> ngày`
    : '\n<i>Bạn đang ở hạng cao nhất hệ thống.</i>';
  const text =
    `<b>THÔNG TIN TÀI KHOẢN ORDERX</b>\n\n` +
    `<blockquote>Tài khoản: <b>@${escapeHtml(user.username)}</b> (${escapeHtml(user.zalo_name || user.username)})\n` +
    `Email: <code>${escapeHtml(user.email || '')}</code>\n` +
    `Hạng thành viên: <b>${escapeHtml(ri.label)}</b> (${daysActive} ngày hoạt động)${rankProgress}\n` +
    `Telegram 1-1: <b>${escapeHtml(user.telegram_username ? '@' + user.telegram_username : 'Đã xác thực')}</b> ✓\n` +
    `Số dư khả dụng: <b>${formatVnd(user.balance)}</b>\n` +
    `Đơn hoàn thành: <b>${user.completed_tasks_count || 0}</b>  |  Đang xử lý: <b>${pendingSubCnt}</b>\n` +
    `Ngân hàng: <b>${hasBank ? escapeHtml(user.bank_name) : 'Chưa liên kết'}</b>\n` +
    `Mã giới thiệu: <code>${escapeHtml(user.referral_code || '')}</code></blockquote>\n\n` +
    `<i>Dữ liệu đồng bộ trực tiếp theo thời gian thực từ website OrderX. Nhắn <code>/hotro [nội dung]</code> nếu cần Admin hỗ trợ.</i>`;
  return { text, markup };
}

export async function sendSupportReplyToUserTelegram(state, userId, messageText, req = null) {
  const tg = getTelegramConfig(state.sync_settings);
  if (!tg.token) return { ok: false, skipped: true };
  const targetUser = (state.users || []).find((u) => Number(u.id) === Number(userId));
  if (!targetUser || !targetUser.telegram_verified || !targetUser.telegram_chat_id) {
    return { ok: false, skipped: true };
  }
  const origin = getPublicOrigin(req);
  const isHttps = origin.startsWith('https://');
  const timeStr = new Date().toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
  const text =
    `<b>PHẢN HỒI HỖ TRỢ ORDERX</b>  •  <code>${timeStr}</code>\n\n` +
    `<blockquote>${escapeHtml(messageText)}</blockquote>\n\n` +
    `<i>Trả lời trực tiếp bằng lệnh <code>/hotro [nội dung]</code> hoặc mở khung chat trên website.</i>`;
  const markup = isHttps ? { inline_keyboard: [[{ text: 'Mở Hỗ trợ trên OrderX', url: `${origin}/support` }]] } : null;
  return sendRawTelegram(tg.token, targetUser.telegram_chat_id, text, markup).catch(() => ({ ok: false }));
}

// ==================== GROUP MESSAGE PURGE ENGINE (/delete [id_group]) ====================
export async function purgeGroupMessages(token, rawChatId, opts = {}) {
  if (!token) throw new Error('Chưa cấu hình Telegram Bot Token');
  const targetChatId = String(rawChatId || '').trim();
  if (!/^-\d+$/.test(targetChatId)) {
    throw new Error('ID Group không hợp lệ — ID nhóm Telegram phải là số âm (VD: -1005629829036). Gõ /chatid trong nhóm để lấy ID.');
  }

  const startedAt = Date.now();
  const maxScan = Math.max(100, Math.min(5000, Number(opts.maxScan || 2500)));
  const deadlineMs = Math.max(2500, Math.min(8200, Number(opts.deadlineMs || 7200)));

  // 1. Verify bot identity, group membership, and Delete Messages permission
  const [meRes, chatRes] = await Promise.all([
    tgCall(token, 'getMe'),
    tgCall(token, 'getChat', { chat_id: targetChatId }),
  ]);
  if (!meRes?.ok || !meRes?.result?.id) throw new Error('Bot Token không hợp lệ');
  if (!chatRes?.ok || !chatRes?.result) {
    throw new Error(`Bot chưa có mặt trong nhóm ${targetChatId} (hoặc ID nhóm sai). Hãy thêm Bot vào nhóm trước.`);
  }
  const groupTitle = String(chatRes.result.title || targetChatId).trim();
  const chatType = String(chatRes.result.type || 'supergroup');

  const memberRes = await tgCall(token, 'getChatMember', {
    chat_id: targetChatId,
    user_id: Number(meRes.result.id),
  });
  const botMember = memberRes?.result || {};
  const botStatus = String(botMember.status || '').toLowerCase();
  const canDelete = botStatus === 'creator'
    || (botStatus === 'administrator' && (botMember.can_delete_messages === true || chatType === 'channel'));
  if (!canDelete) {
    throw new Error(`Bot chưa được cấp quyền Quản trị viên "Xóa tin nhắn" trong nhóm "${groupTitle}". Hãy vào Cài đặt nhóm → Quản trị viên → bật quyền Xóa tin nhắn cho Bot rồi thử lại.`);
  }

  // 2. Discover latest message_id (use passed startMessageId or probe with a silent message)
  let startId = Math.max(0, Number(opts.startMessageId || 0));
  if (!startId) {
    const probe = await tgCall(token, 'sendMessage', {
      chat_id: targetChatId,
      text: '🧹',
      disable_notification: true,
    });
    if (!probe?.ok || !probe?.result?.message_id) {
      throw new Error(`Không thể dò ID tin nhắn mới nhất trong "${groupTitle}" (${probe?.description || 'kiểm tra quyền gửi tin của Bot'}).`);
    }
    startId = Number(probe.result.message_id);
  }

  // 3. Sweep backwards in parallel batches of 100 using Telegram deleteMessages API
  const BATCH_SIZE = 100;
  const CONCURRENCY = 3;
  let cur = startId;
  let scanned = 0;
  let okBatches = 0;
  let failedBatches = 0;
  let consecutiveFailures = 0;
  let rateLimited = false;
  let lastError = '';

  while (cur >= 1 && scanned < maxScan && (Date.now() - startedAt) < deadlineMs) {
    const roundBatches = [];
    for (let c = 0; c < CONCURRENCY && cur >= 1 && scanned < maxScan; c++) {
      const ids = [];
      for (let i = 0; i < BATCH_SIZE && cur >= 1 && scanned < maxScan; i++) {
        ids.push(cur);
        cur--;
        scanned++;
      }
      if (ids.length) roundBatches.push(ids);
    }
    if (!roundBatches.length) break;

    const results = await Promise.all(
      roundBatches.map((ids) =>
        tgCall(token, 'deleteMessages', { chat_id: targetChatId, message_ids: ids })
          .catch((e) => ({ ok: false, description: e?.message || 'network error' }))
      )
    );

    let roundOk = 0;
    for (const r of results) {
      if (r?.ok) {
        okBatches++;
        roundOk++;
      } else {
        failedBatches++;
        lastError = String(r?.description || '');
        if (Number(r?.error_code) === 429) rateLimited = true;
      }
    }
    if (roundOk === 0) {
      consecutiveFailures++;
      if (rateLimited || consecutiveFailures >= 2) break;
    } else {
      consecutiveFailures = 0;
    }
  }

  const oldestId = cur + 1;
  const hasMore = cur >= 1 && !rateLimited && consecutiveFailures < 2;
  return {
    chat_id: targetChatId,
    title: groupTitle,
    chat_type: chatType,
    start_id: startId,
    oldest_id: oldestId,
    scanned_ids: scanned,
    ok_batches: okBatches,
    failed_batches: failedBatches,
    has_more: hasMore,
    next_start_id: hasMore ? cur : 0,
    rate_limited: rateLimited,
    last_error: lastError,
    elapsed_ms: Date.now() - startedAt,
  };
}

function buildPurgeReport(res) {
  const kb = [];
  if (res.has_more && res.next_start_id >= 1) {
    const nextEnd = Math.max(1, res.next_start_id - 2499);
    kb.push([{
      text: `Quét xóa tiếp (#${res.next_start_id} → #${nextEnd})`,
      callback_data: `act:del_more:${res.chat_id}:${res.next_start_id}`,
    }]);
  }
  const rangeLine = `Phạm vi ID đã quét: <code>#${res.start_id} → #${res.oldest_id}</code> (${res.scanned_ids.toLocaleString('vi-VN')} ID)`;
  const statusLine = res.has_more
    ? 'Còn ID cũ hơn — bấm nút bên dưới nếu muốn quét xóa tiếp.'
    : (res.rate_limited
      ? 'Tạm dừng do giới hạn tốc độ Telegram — chờ vài giây rồi bấm chạy lại.'
      : 'Đã quét xong toàn bộ phạm vi tin nhắn gần đây.');
  const text =
    `<b>✓ ĐÃ DỌN TIN NHẮN TRONG GROUP</b>\n\n` +
    `<blockquote>Nhóm: <b>${escapeHtml(res.title)}</b>\n` +
    `Chat ID: <code>${escapeHtml(res.chat_id)}</code>\n` +
    `${rangeLine}\n` +
    `Lô xử lý thành công: <b>${res.ok_batches}</b> (${res.elapsed_ms}ms)\n` +
    `${statusLine}</blockquote>\n\n` +
    `<i>Lưu ý của Telegram Bot API: Bot chỉ được phép xóa các tin nhắn trong vòng 48 giờ gần nhất trong nhóm thường; các tin cũ hơn 48 giờ chỉ có Chủ nhóm xóa bằng tính năng Clear History của Telegram.</i>`;
  return { text, markup: kb.length ? { inline_keyboard: kb } : null };
}

// ==================== INTERACTIVE NODE.JS COMMAND & CALLBACK ENGINE ====================
function isAdminChat(chatId, fromId, tg) {
  if (!tg.adminChatId) return false;
  const target = String(tg.adminChatId).trim();
  return String(chatId) === target || String(fromId) === target;
}

function getActiveTasksForBot(state, platform = 'all') {
  return (state.tasks || [])
    .filter((t) => {
      if (!t || t.external_source === 'demo') return false;
      if (t.status !== 'active') return false;
      if (t.remaining_submissions != null && Number(t.remaining_submissions) <= 0) return false;
      if (platform !== 'all' && String(t.platform || '').toLowerCase() !== platform) return false;
      return true;
    })
    .sort((a, b) => (b.is_priority ? 1 : 0) - (a.is_priority ? 1 : 0) || b.id - a.id);
}

function renderTasksBoard(state, platform = 'all', origin = '', isHttps = false) {
  const active = getActiveTasksForBot(state, platform);
  const platNames = { all: 'Tất cả', tiktok: 'TikTok', shopee: 'Shopee', lazada: 'Lazada', tiki: 'Tiki' };
  const row1 = ['all', 'tiktok', 'shopee'].map((p) => ({
    text: (p === platform ? '● ' : '') + platNames[p],
    callback_data: `nav:keo:${p}`,
  }));
  const row2 = ['lazada', 'tiki'].map((p) => ({
    text: (p === platform ? '● ' : '') + platNames[p],
    callback_data: `nav:keo:${p}`,
  }));
  const kb = [row1, row2];
  if (isHttps) kb.push([{ text: 'Mở danh sách kèo trên OrderX', url: `${origin}/tasks` }]);

  if (active.length === 0) {
    return {
      text: `<b>ORDERX  •  DANH SÁCH KÈO (${platNames[platform]})</b>\n\n<blockquote>Hiện tại đã hết nhiệm vụ đang mở. Hệ thống sẽ tự động gửi thông báo ngay khi có kèo mới!</blockquote>`,
      markup: { inline_keyboard: kb },
    };
  }

  const sys = getSystemSettings(state);
  const list = active.slice(0, 7).map((t, i) => {
    const price = t.local_price_override != null ? t.local_price_override : t.effective_target_price;
    const eMin = calcOrderFeeBreakdown(t.earning_min, sys).net_earning;
    const eMax = calcOrderFeeBreakdown(t.earning_max, sys).net_earning;
    return (
      `<b>${i + 1}. ${escapeHtml(t.title)}</b>\n` +
      `<code>${escapeHtml(platLabel(t.platform))}</code>  |  Chốt: <code>${formatVnd(price)}</code>\n` +
      `Công: <b>${formatVnd(eMin)} – ${formatVnd(eMax)}</b>  |  Còn: <b>${t.remaining_submissions ?? 'Mở'}</b>`
    );
  }).join('\n\n');

  return {
    text: `<b>ORDERX  •  KÈO ĐANG MỞ (${platNames[platform]} • ${active.length})</b>\n\n${list}`,
    markup: { inline_keyboard: kb },
  };
}

function renderAdminDashboard(state, origin = '', isHttps = false) {
  const active = (state.tasks || []).filter((t) => t.status === 'active').length;
  const live = (state.tasks || []).filter((t) => t.external_source === 'thosansale' && t.status === 'active').length;
  const pendSubs = (state.submissions || []).filter((s) => !s.is_deleted && (s.status === 'pending' || s.status === 'exported_for_review')).length;
  const pendWd = (state.withdrawal_requests || []).filter((w) => w.status === 'pending');
  const pendWdSum = pendWd.reduce((a, x) => a + Number(x.amount || 0), 0);
  const pendBank = (state.payment_info_requests || []).filter((r) => r.status === 'pending').length;
  const s = state.sync_settings || {};
  const sys = getSystemSettings(state);

  const kb = [
    [
      { text: `Duyệt bài (${pendSubs})`, callback_data: 'nav:duyet' },
      { text: `Duyệt rút (${pendWd.length})`, callback_data: 'nav:rut' },
    ],
    [
      { text: `Ngân hàng (${pendBank})`, callback_data: 'nav:bank' },
      { text: 'Đồng bộ kèo ngay', callback_data: 'nav:sync' },
    ],
    [
      { text: 'Thống kê tài chính', callback_data: 'nav:thongke' },
      { text: 'Làm mới', callback_data: 'nav:admin' },
    ],
  ];
  if (isHttps) kb.push([{ text: 'Mở Web Admin Panel', url: `${origin}/admin` }]);

  const verifiedCount = (state.users || []).filter((u) => u && u.role !== 'admin' && u.telegram_verified).length;
  const reqGroupsCount = getRequiredGroups(s).length;

  const text =
    `<b>ORDERX ADMIN CONSOLE</b>\n\n` +
    `<blockquote>Đồng bộ nguồn: <b>${escapeHtml(String(s.last_sync_status || 'idle').toUpperCase())}</b> (${s.last_latency_ms || 0}ms • ${live}/${active} kèo)\n` +
    `Phí công đơn hàng: <code>${sys.order_fee_percent}%</code> + <code>${formatVnd(sys.order_fee_fixed)}</code>\n` +
    `Chỉnh giá chốt: <code>${Number(s.price_percent || 0) >= 0 ? '+' : ''}${s.price_percent || 0}%</code> / <code>${Number(s.price_offset || 0) >= 0 ? '+' : ''}${formatVnd(s.price_offset || 0)}</code>\n` +
    `Rút tối thiểu: <code>${formatVnd(sys.min_withdrawal)}</code>\n` +
    `Chờ duyệt bài: <b>${pendSubs}</b>  |  Chờ rút tiền: <b>${pendWd.length}</b> (${formatVnd(pendWdSum)})\n` +
    `Chờ duyệt NH: <b>${pendBank}</b>  |  Thành viên: <b>${(state.users || []).length}</b> (${verifiedCount} đã xác thực TG)\n` +
    `Group yêu cầu join: <b>${reqGroupsCount} nhóm</b></blockquote>\n\n` +
    `<b>Lệnh thao tác nhanh:</b>\n` +
    `• <code>/duyet</code>  •  <code>/hoantat ID [tiền]</code>  •  <code>/tuchoi ID [lý do]</code>\n` +
    `• <code>/rut</code>  •  <code>/bank</code>  •  <code>/sync</code>\n` +
    `• <code>/dm username nội_dung</code>  •  <code>/guitatca nội_dung</code>\n` +
    `• <code>/setjoin [link]</code> (gõ tại Group)  •  <code>/deljoin</code>  •  <code>/listjoin</code>\n` +
    `• <code>/delete [id_group]</code> (xóa tin nhắn cũ trong group)\n` +
    `• <code>/phidon [%] [VNĐ]</code>  •  <code>/gia [%] [VNĐ]</code>  •  <code>/minrut [VNĐ]</code>\n` +
    `• <code>/thongbao [nội dung]</code>`;

  return { text, markup: { inline_keyboard: kb } };
}

export async function handleTelegramWebhook(update, req = null) {
  const state = await readState();
  const tg = getTelegramConfig(state.sync_settings);
  if (!tg.token) return { ok: true, ignored: true };

  const origin = getPublicOrigin(req);
  const isHttps = origin.startsWith('https://');

  if (update?.callback_query) {
    const cb = update.callback_query;
    const cbId = cb.id;
    const chatId = cb.message?.chat?.id;
    const msgId = cb.message?.message_id;
    const fromId = cb.from?.id;
    const data = String(cb.data || '').trim();
    const adminOk = isAdminChat(chatId, fromId, tg);

    if (data.startsWith('nav:keo:')) {
      const plat = data.split(':')[2] || 'all';
      const board = renderTasksBoard(state, plat, origin, isHttps);
      await answerCb(tg.token, cbId, 'Đã lọc danh sách kèo');
      return editRawTelegram(tg.token, chatId, msgId, board.text, board.markup);
    }

    if (data.startsWith('verify:check:')) {
      const tokenPart = data.slice('verify:check:'.length).trim();
      const freshState = await readState(true);
      const res = await completeUserTelegramVerification(tg.token, freshState, cb.from, tokenPart, origin, isHttps);
      if (res.verified) {
        await answerCb(tg.token, cbId, '🎉 Xác thực thành công!', true);
        return editRawTelegram(tg.token, chatId, msgId, res.text, res.markup);
      }
      await answerCb(
        tg.token,
        cbId,
        res.missing_count ? `Bạn vẫn chưa tham gia đủ ${res.missing_count} nhóm yêu cầu!` : 'Không thể xác thực, vui lòng thử lại.',
        true
      );
      return editRawTelegram(tg.token, chatId, msgId, res.text, res.markup);
    }

    if (data.startsWith('u:')) {
      const tab = data.slice(2).trim() || 'me';
      if (cb.message?.chat?.type !== 'private') {
        await answerCb(tg.token, cbId, 'Vui lòng nhắn riêng với Bot để xem thông tin cá nhân.', true);
        return { ok: true };
      }
      const freshState = await readState(true);
      const linked = findVerifiedUserByTgId(freshState, fromId);
      if (!linked) {
        await answerCb(tg.token, cbId, 'Telegram này chưa liên kết tài khoản OrderX nào.', true);
        return { ok: true };
      }
      const view = renderUserAccountView(freshState, linked, tab, origin, isHttps);
      await answerCb(tg.token, cbId, 'Đã đồng bộ dữ liệu mới nhất');
      return editRawTelegram(tg.token, chatId, msgId, view.text, view.markup);
    }

    if (!adminOk) {
      await answerCb(tg.token, cbId, 'Chức năng này chỉ dành cho quản trị viên.', true);
      return { ok: true };
    }

    if (data === 'nav:admin') {
      const dash = renderAdminDashboard(state, origin, isHttps);
      await answerCb(tg.token, cbId, 'Đã làm mới');
      return editRawTelegram(tg.token, chatId, msgId, dash.text, dash.markup);
    }

    if (data === 'nav:thongke') {
      const paid = (state.income_transactions || []).filter((t) => Number(t.amount) > 0).reduce((a, x) => a + Number(x.amount || 0), 0);
      const wdDone = (state.withdrawal_requests || []).filter((w) => w.status === 'approved').reduce((a, x) => a + Number(x.amount || 0), 0);
      const s = state.sync_settings || {};
      const txt =
        `<b>THỐNG KÊ HỆ THỐNG ORDERX</b>\n\n` +
        `<blockquote>Thành viên: <b>${(state.users || []).length}</b>\n` +
        `Kèo đang mở: <b>${(state.tasks || []).filter((t) => t.status === 'active').length}</b>\n` +
        `Tổng bài nộp: <b>${(state.submissions || []).filter((x) => !x.is_deleted).length}</b>\n` +
        `Tổng công đã trả: <code>${formatVnd(paid)}</code>\n` +
        `Tổng tiền đã giải ngân: <code>${formatVnd(wdDone)}</code>\n` +
        `Đồng bộ thành công: <b>${s.total_sync_ok || 0} lần</b> (${s.last_latency_ms || 0}ms)</blockquote>`;
      await answerCb(tg.token, cbId);
      return editRawTelegram(tg.token, chatId, msgId, txt, { inline_keyboard: [[{ text: '← Quay lại Admin Console', callback_data: 'nav:admin' }]] });
    }

    if (data === 'nav:sync') {
      await answerCb(tg.token, cbId, 'Đang đồng bộ kèo mới...');
      try {
        const { syncThoSanSaleNow } = await import('./sync.js');
        const r = await syncThoSanSaleNow(req, true, true);
        await sendRawTelegram(tg.token, chatId, `<b>ĐỒNG BỘ HOÀN TẤT</b>\n<blockquote>${escapeHtml(r.message)}</blockquote>`);
      } catch (err) {
        await sendRawTelegram(tg.token, chatId, `<b>Đồng bộ gặp lỗi</b>\n<blockquote>${escapeHtml(err.message)}</blockquote>`);
      }
      return { ok: true };
    }

    if (data === 'nav:duyet') { await answerCb(tg.token, cbId); return sendPendingSubmissionsToAdmin(tg.token, chatId, state); }
    if (data === 'nav:rut') { await answerCb(tg.token, cbId); return sendPendingWithdrawalsToAdmin(tg.token, chatId, state); }
    if (data === 'nav:bank') { await answerCb(tg.token, cbId); return sendPendingBanksToAdmin(tg.token, chatId, state); }

    if (data.startsWith('act:')) {
      const [, actType, rawId] = data.split(':');
      const targetId = Number(rawId || 0);
      try {
        if (actType === 'sub_ok') {
          await reviewSubmissionAction(targetId, { action: 'approve' }, req);
          await deleteRawTelegram(tg.token, chatId, msgId);
          await answerCb(tg.token, cbId, `✓ Đã duyệt sơ bộ đơn #${targetId}`);
          return { ok: true };
        }
        if (actType === 'sub_done') {
          const { meta } = await reviewSubmissionAction(targetId, { action: 'complete' }, req);
          await deleteRawTelegram(tg.token, chatId, msgId);
          await answerCb(tg.token, cbId, `✓ Đã cộng +${formatVnd(meta.final_earning)} cho @${meta.username}`);
          return { ok: true };
        }
        if (actType === 'sub_rej') {
          await reviewSubmissionAction(targetId, { action: 'reject', admin_note: 'Từ chối qua Admin Telegram — vui lòng kiểm tra lại ảnh bằng chứng' }, req);
          await deleteRawTelegram(tg.token, chatId, msgId);
          await answerCb(tg.token, cbId, `✕ Đã từ chối đơn #${targetId}`);
          return { ok: true };
        }
        if (actType === 'wd_ok') {
          await processWithdrawalAction(targetId, { decision: 'approved', admin_notes: 'Đã chuyển khoản thành công' }, req);
          await deleteRawTelegram(tg.token, chatId, msgId);
          await answerCb(tg.token, cbId, `✓ Đã duyệt rút #${targetId} & báo Group ẩn STK`, true);
          return { ok: true };
        }
        if (actType === 'wd_rej') {
          await processWithdrawalAction(targetId, { decision: 'rejected', admin_notes: 'Từ chối và đã hoàn ví' }, req);
          await deleteRawTelegram(tg.token, chatId, msgId);
          await answerCb(tg.token, cbId, `✕ Đã từ chối #${targetId} và hoàn ví`);
          return { ok: true };
        }
        if (actType === 'bk_ok') {
          const bk = await processBankRequestAction(targetId, { decision: 'approved' });
          await deleteRawTelegram(tg.token, chatId, msgId);
          await answerCb(tg.token, cbId, `✓ Đã duyệt ngân hàng cho @${bk.username}`);
          return { ok: true };
        }
        if (actType === 'bk_rej') {
          await processBankRequestAction(targetId, { decision: 'rejected' });
          await deleteRawTelegram(tg.token, chatId, msgId);
          await answerCb(tg.token, cbId, `✕ Đã từ chối đổi ngân hàng #${targetId}`);
          return { ok: true };
        }
        if (actType === 'del_more') {
          const partsCb = data.split(':');
          const grpId = partsCb[2] || '';
          const nextStart = Number(partsCb[3] || 0);
          await answerCb(tg.token, cbId, 'Đang quét xóa tiếp...');
          const res = await purgeGroupMessages(tg.token, grpId, { startMessageId: nextStart, maxScan: 2500 });
          const rep = buildPurgeReport(res);
          return editRawTelegram(tg.token, chatId, msgId, rep.text, rep.markup);
        }
      } catch (err) {
        const msg = String(err?.message || 'Lỗi xử lý');
        if (/không tìm thấy|đã được xử lý|đã hoàn thành/i.test(msg)) {
          await deleteRawTelegram(tg.token, chatId, msgId);
        }
        await answerCb(tg.token, cbId, msg, true);
      }
      return { ok: true };
    }

    await answerCb(tg.token, cbId);
    return { ok: true };
  }

  // ==================== SLASH COMMANDS ====================
  const msg = update?.message || update?.channel_post;
  const chatId = msg?.chat?.id;
  const fromId = msg?.from?.id;
  const chatType = msg?.chat?.type || 'private';
  if (!chatId || !msg?.text) return { ok: true };

  const rawText = msg.text.trim();
  if (!rawText.startsWith('/')) return { ok: true };

  const parts = rawText.split(/\s+/);
  const cmd = parts[0].toLowerCase().replace(/@.+$/, '');
  const args = parts.slice(1);
  const adminOk = isAdminChat(chatId, fromId, tg) || (chatType === 'channel' && Boolean(update?.channel_post));

  if (cmd === '/chatid') {
    const label = chatType === 'private' ? 'Chat cá nhân (Admin Chat ID)' : 'Nhóm / Kênh (Group Chat ID)';
    return sendRawTelegram(
      tg.token,
      chatId,
      `<b>MÃ ĐỊNH DANH PHÒNG CHAT</b>\n<blockquote>ID: <code>${chatId}</code>\nLoại: <b>${label}</b></blockquote>`
    );
  }

  // ==================== SETUP REQUIRED JOIN GROUPS RIGHT INSIDE THE GROUP ====================
  if (cmd === '/setjoin' || cmd === '/addgroup') {
    if (chatType === 'private') {
      return sendRawTelegram(
        tg.token,
        chatId,
        `<b>CÁCH THIẾT LẬP GROUP BẮT BUỘC THAM GIA</b>\n<blockquote>1. Thêm Bot vào Group/Kênh cần bắt buộc user tham gia (cấp quyền Quản trị viên cho Bot).\n2. Gõ ngay lệnh <code>/setjoin</code> (hoặc <code>/setjoin https://t.me/link_moi</code>) trong chính Group đó.\n3. Để gỡ bỏ, gõ <code>/deljoin</code> trong Group đó.</blockquote>`
      );
    }
    let allowed = adminOk;
    if (!allowed && fromId && !tg.adminChatId) {
      const mRes = await tgCall(tg.token, 'getChatMember', { chat_id: String(chatId), user_id: Number(fromId) }).catch(() => null);
      const st = String(mRes?.result?.status || '').toLowerCase();
      if (st === 'creator' || st === 'administrator') allowed = true;
    }
    if (!allowed) {
      return sendRawTelegram(tg.token, chatId, 'Chỉ quản trị viên OrderX mới có quyền thiết lập group bắt buộc tham gia.');
    }

    const title = String(msg.chat?.title || 'Group Telegram OrderX').trim().slice(0, 120);
    const inviteUrl = await resolveGroupInviteUrl(tg.token, chatId, args[0] || '', msg.chat);
    const total = await mutateState((st) => {
      const list = getRequiredGroups(st.sync_settings);
      const idx = list.findIndex((g) => String(g.chat_id) === String(chatId));
      const entry = {
        chat_id: String(chatId),
        title,
        invite_url: inviteUrl || (idx >= 0 ? list[idx].invite_url : ''),
        added_at: nowIso(),
      };
      if (idx >= 0) list[idx] = entry;
      else list.push(entry);
      st.sync_settings.required_telegram_groups = list;
      st.sync_settings.require_telegram_verify = true;
      emitRealtime(st, { type: 'settings_updated', scope: 'all', payload: { settings: getSystemSettings(st) } });
      return { count: list.length, entry };
    });

    const linkLine = total.entry.invite_url
      ? `Link mời: ${escapeHtml(total.entry.invite_url)}`
      : `<i>Chưa tự lấy được link mời — hãy cấp quyền Admin "Invite users via link" cho Bot hoặc gõ lại <code>/setjoin https://t.me/link_cua_nhom</code></i>`;
    return sendRawTelegram(
      tg.token,
      chatId,
      `<b>✓ ĐÃ THIẾT LẬP GROUP BẮT BUỘC THAM GIA</b>\n\n` +
      `<blockquote>Tên nhóm: <b>${escapeHtml(total.entry.title)}</b>\n` +
      `Chat ID: <code>${escapeHtml(total.entry.chat_id)}</code>\n` +
      `${linkLine}\n` +
      `Tổng số nhóm yêu cầu join: <b>${total.count} nhóm</b></blockquote>\n\n` +
      `Thành viên mới & cũ khi xác thực tài khoản OrderX sẽ phải tham gia nhóm này. Gõ <code>/deljoin</code> để gỡ.`
    );
  }

  if (cmd === '/deljoin' || cmd === '/removegroup') {
    let allowed = adminOk;
    if (!allowed && fromId && chatType !== 'private' && !tg.adminChatId) {
      const mRes = await tgCall(tg.token, 'getChatMember', { chat_id: String(chatId), user_id: Number(fromId) }).catch(() => null);
      const st = String(mRes?.result?.status || '').toLowerCase();
      if (st === 'creator' || st === 'administrator') allowed = true;
    }
    if (!allowed) {
      if (chatType !== 'private') return { ok: true };
      return sendRawTelegram(tg.token, chatId, 'Lệnh này chỉ dành cho quản trị viên OrderX.');
    }
    const targetChatId = (chatType === 'private' && args[0]) ? String(args[0]).trim() : String(chatId);
    if (chatType === 'private' && !args[0]) {
      return sendRawTelegram(tg.token, chatId, 'Gõ <code>/deljoin</code> ngay trong Group cần gỡ, hoặc gõ <code>/deljoin [Chat_ID]</code> tại đây (xem ID bằng <code>/listjoin</code>).');
    }
    const res = await mutateState((st) => {
      const list = getRequiredGroups(st.sync_settings);
      const found = list.find((g) => String(g.chat_id) === targetChatId);
      const next = list.filter((g) => String(g.chat_id) !== targetChatId);
      st.sync_settings.required_telegram_groups = next;
      emitRealtime(st, { type: 'settings_updated', scope: 'all', payload: { settings: getSystemSettings(st) } });
      return { removed: Boolean(found), title: found?.title || targetChatId, remaining: next.length };
    });
    return sendRawTelegram(
      tg.token,
      chatId,
      res.removed
        ? `✓ Đã gỡ <b>${escapeHtml(res.title)}</b> khỏi danh sách bắt buộc tham gia (còn <b>${res.remaining}</b> nhóm).`
        : `Nhóm <code>${escapeHtml(targetChatId)}</code> không nằm trong danh sách bắt buộc tham gia.`
    );
  }

  if (cmd === '/listjoin' || cmd === '/groups') {
    const groups = getRequiredGroups(state.sync_settings);
    if (!groups.length) {
      return sendRawTelegram(
        tg.token,
        chatId,
        `<b>DANH SÁCH GROUP BẮT BUỘC THAM GIA</b>\n<blockquote>Chưa có group nào được thiết lập.\nHãy thêm Bot vào Group và gõ <code>/setjoin</code> ngay trong Group đó.</blockquote>`
      );
    }
    const rows = groups.map((g, i) => `<b>${i + 1}. ${escapeHtml(g.title)}</b>\nID: <code>${escapeHtml(g.chat_id)}</code>${g.invite_url ? `\nLink: ${escapeHtml(g.invite_url)}` : ''}`).join('\n\n');
    return sendRawTelegram(tg.token, chatId, `<b>GROUP BẮT BUỘC THAM GIA (${groups.length})</b>\n\n<blockquote>${rows}</blockquote>`);
  }

  // ==================== USER ACCOUNT VERIFICATION (/start verify_XXX or /verify XXX) ====================
  if ((cmd === '/start' && args[0] && /^verify_/i.test(args[0])) || cmd === '/verify') {
    if (chatType !== 'private') {
      return sendRawTelegram(tg.token, chatId, 'Vui lòng nhắn riêng với Bot để xác thực tài khoản OrderX của bạn.');
    }
    const code = cmd === '/verify' ? (args[0] || '') : args[0];
    const freshState = await readState(true);
    const res = await completeUserTelegramVerification(tg.token, freshState, msg.from, code, origin, isHttps);
    return sendRawTelegram(tg.token, chatId, res.text, res.markup);
  }

  if (cmd === '/start' || cmd === '/help') {
    if (adminOk && chatType === 'private') {
      const dash = renderAdminDashboard(state, origin, isHttps);
      return sendRawTelegram(tg.token, chatId, dash.text, dash.markup);
    }
    const linkedUser = chatType === 'private' ? findVerifiedUserByTgId(state, fromId) : null;
    const kb = linkedUser
      ? [
          [{ text: 'Thông tin tài khoản', callback_data: 'u:me' }, { text: 'Ví & Số dư', callback_data: 'u:vi' }],
          [{ text: 'Xem danh sách kèo đang mở', callback_data: 'nav:keo:all' }],
        ]
      : [[{ text: 'Xem danh sách kèo đang mở', callback_data: 'nav:keo:all' }]];
    if (isHttps) kb.push([{ text: 'Mở trang OrderX', url: `${origin}/tasks` }]);
    const accountHeader = linkedUser
      ? `Tài khoản đang liên kết: <b>@${escapeHtml(linkedUser.username)}</b> • Số dư: <b>${formatVnd(linkedUser.balance)}</b>\n\n`
      : '';
    return sendRawTelegram(
      tg.token,
      chatId,
      `<b>ORDERX  •  TRỢ LÝ KÈO SĂN SALE</b>\n\n${accountHeader}` +
      `<blockquote>• <code>/taikhoan</code> — Xem thông tin & hạng tài khoản đồng bộ\n` +
      `• <code>/vi</code> — Xem số dư ví & biến động thu nhập\n` +
      `• <code>/don</code> — Xem trạng thái đơn hàng đã nộp\n` +
      `• <code>/lichsurut</code> — Xem lịch sử lệnh rút tiền\n` +
      `• <code>/hotro [nội dung]</code> — Nhắn trực tiếp tới Admin hỗ trợ\n` +
      `• <code>/keo</code> — Xem danh sách kèo đang mở theo sàn\n` +
      `• <code>/tim [từ khóa]</code> — Tìm kèo nhanh (VD: <code>/tim ensure</code>)\n` +
      `• <code>/chatid</code> — Xem mã ID phòng chat</blockquote>`,
      { inline_keyboard: kb }
    );
  }

  // ==================== SYNCED MEMBER ACCOUNT COMMANDS (/taikhoan, /vi, /don, /lichsurut, /hotro) ====================
  const userTabMap = {
    '/taikhoan': 'me', '/me': 'me', '/profile': 'me', '/info': 'me',
    '/vi': 'vi', '/sodu': 'vi', '/balance': 'vi',
    '/don': 'don', '/lichsu': 'don', '/orders': 'don',
    '/lichsurut': 'rut', '/ruttien': 'rut',
  };
  if (userTabMap[cmd] || (cmd === '/rut' && !adminOk && chatType === 'private')) {
    if (chatType !== 'private') {
      return sendRawTelegram(tg.token, chatId, 'Để bảo mật thông tin tài khoản & số dư, vui lòng nhắn riêng lệnh này trực tiếp cho Bot.');
    }
    const freshState = await readState(true);
    const linked = findVerifiedUserByTgId(freshState, fromId);
    if (!linked) {
      const kb = isHttps ? { inline_keyboard: [[{ text: 'Mở trang xác thực OrderX', url: `${origin}/verify-telegram` }]] } : null;
      return sendRawTelegram(
        tg.token,
        chatId,
        `<b>Tài khoản Telegram chưa được liên kết</b>\n<blockquote>Hãy đăng nhập website OrderX và hoàn tất xác thực Bot để xem thông tin tài khoản, số dư và nhận kèo mới trực tiếp tại đây.</blockquote>`,
        kb
      );
    }
    const tab = userTabMap[cmd] || 'rut';
    const view = renderUserAccountView(freshState, linked, tab, origin, isHttps);
    return sendRawTelegram(tg.token, chatId, view.text, view.markup);
  }

  if (cmd === '/hotro' || cmd === '/support') {
    if (chatType !== 'private') {
      return sendRawTelegram(tg.token, chatId, 'Vui lòng nhắn riêng lệnh <code>/hotro [nội dung]</code> trực tiếp cho Bot để gửi tới Admin hỗ trợ.');
    }
    const content = args.join(' ').trim();
    if (!content) {
      return sendRawTelegram(tg.token, chatId, 'Cú pháp: <code>/hotro [nội dung cần hỗ trợ]</code>\nVí dụ: <code>/hotro Nhờ Admin kiểm tra giúp đơn #12 nhé!</code>');
    }
    const freshState = await readState(true);
    const linked = findVerifiedUserByTgId(freshState, fromId);
    if (!linked) {
      return sendRawTelegram(tg.token, chatId, 'Tài khoản Telegram này chưa liên kết với tài khoản OrderX nào. Hãy xác thực trên website trước nhé.');
    }
    let tgStateAfter = null;
    await mutateState((st) => {
      let room = (st.support_rooms || []).find((r) => Number(r.user_id) === Number(linked.id));
      if (!room) {
        room = { id: nextId(st, 'rooms'), user_id: linked.id, last_message_at: nowIso(), created_at: nowIso() };
        st.support_rooms.push(room);
      }
      room.last_message_at = nowIso();
      const item = {
        id: nextId(st, 'messages'),
        room_id: room.id,
        sender_id: linked.id,
        sender_role: 'user',
        message: content.slice(0, 2000),
        attachment_url: null,
        is_read_by_user: true,
        is_read_by_admin: false,
        created_at: nowIso(),
      };
      st.support_messages.push(item);
      const enriched = { ...item, sender_username: linked.username };
      emitRealtime(st, { type: 'chat_message', scope: 'admin', payload: { room_id: room.id, message_item: enriched } });
      emitRealtime(st, { type: 'chat_message', scope: `user:${linked.id}`, payload: { room_id: room.id, message_item: enriched } });
      tgStateAfter = st;
    });
    if (tgStateAfter) {
      await dispatchTelegramEvent(tgStateAfter, 'support_message', { username: linked.username, message: content }, req, false).catch(() => {});
    }
    return sendRawTelegram(
      tg.token,
      chatId,
      `✓ Đã gửi tin nhắn hỗ trợ tới <b>Admin OrderX</b> (đồng bộ cả khung Hỗ trợ trên website). Khi Admin trả lời, tin nhắn sẽ tự động gửi về đây!`
    );
  }

  if (cmd === '/keo' || cmd === '/tasks') {
    const platArg = String(args[0] || 'all').toLowerCase();
    const plat = ['tiktok', 'shopee', 'lazada', 'tiki'].includes(platArg) ? platArg : 'all';
    const board = renderTasksBoard(state, plat, origin, isHttps);
    return sendRawTelegram(tg.token, chatId, board.text, board.markup);
  }

  if (cmd === '/tim' || cmd === '/search') {
    const q = args.join(' ').trim().toLowerCase();
    if (!q) return sendRawTelegram(tg.token, chatId, 'Nhập từ khóa cần tìm. Ví dụ: <code>/tim ensure</code>');
    const found = getActiveTasksForBot(state, 'all').filter((t) =>
      `${t.title} ${t.platform} ${t.group_name} ${t.address_name}`.toLowerCase().includes(q)
    );
    if (!found.length) return sendRawTelegram(tg.token, chatId, `Không có kèo phù hợp với từ khóa "<b>${escapeHtml(q)}</b>".`);
    const lines = found.slice(0, 8).map((t, i) => {
      const price = t.local_price_override ?? t.effective_target_price;
      return `<b>${i + 1}. ${escapeHtml(t.title)}</b>\n<code>${escapeHtml(platLabel(t.platform))}</code> | Chốt: <code>${formatVnd(price)}</code> | Công: <b>${formatVnd(t.earning_min)}–${formatVnd(t.earning_max)}</b>`;
    }).join('\n\n');
    const kb = isHttps ? { inline_keyboard: [[{ text: 'Nhận kèo trên OrderX', url: `${origin}/tasks` }]] } : null;
    return sendRawTelegram(tg.token, chatId, `<b>KẾT QUẢ TÌM "${escapeHtml(q)}" (${found.length})</b>\n\n${lines}`, kb);
  }

  const adminOnlyCmds = ['/admin', '/thongke', '/stats', '/status', '/sync', '/duyet', '/hoantat', '/tuchoi', '/rut', '/bank', '/gia', '/phidon', '/minrut', '/thongbao', '/dm', '/gui', '/guitatca', '/broadcast', '/delete', '/xoatin', '/clear'];
  if (adminOnlyCmds.includes(cmd)) {
    if (!adminOk) {
      if (chatType === 'private' && !tg.adminChatId) {
        return sendRawTelegram(tg.token, chatId, `<b>Chưa gắn Admin Chat ID</b>\nDán mã <code>${chatId}</code> vào mục <b>Bot Telegram</b> trong Admin Panel để mở khóa lệnh quản trị.`);
      }
      if (chatType !== 'private') return { ok: true };
      return sendRawTelegram(tg.token, chatId, 'Lệnh này chỉ dành cho quản trị viên OrderX.');
    }

    if (cmd === '/admin' || cmd === '/thongke' || cmd === '/stats' || cmd === '/status') {
      const dash = renderAdminDashboard(state, origin, isHttps);
      return sendRawTelegram(tg.token, chatId, dash.text, dash.markup);
    }

    if (cmd === '/sync') {
      try {
        const { syncThoSanSaleNow } = await import('./sync.js');
        const r = await syncThoSanSaleNow(req, true, true);
        return sendRawTelegram(tg.token, chatId, `<b>✓ ĐỒNG BỘ HOÀN TẤT</b>\n<blockquote>${escapeHtml(r.message)}</blockquote>`);
      } catch (err) {
        return sendRawTelegram(tg.token, chatId, `<b>✕ Lỗi đồng bộ</b>\n<blockquote>${escapeHtml(err.message)}</blockquote>`);
      }
    }

    if (cmd === '/duyet') {
      if (args[0] && /^\d+$/.test(args[0])) {
        try {
          const { submission } = await reviewSubmissionAction(Number(args[0]), { action: 'approve' }, req);
          return sendRawTelegram(tg.token, chatId, `✓ Đã duyệt sơ bộ bài nộp <b>#${submission.id}</b> (<code>${escapeHtml(submission.order_code)}</code>)`);
        } catch (err) {
          return sendRawTelegram(tg.token, chatId, escapeHtml(err.message));
        }
      }
      return sendPendingSubmissionsToAdmin(tg.token, chatId, state);
    }

    if (cmd === '/hoantat') {
      const id = Number(args[0] || 0);
      if (!id) return sendRawTelegram(tg.token, chatId, 'Cú pháp: <code>/hoantat [ID_đơn] [số_tiền_tùy_chọn]</code>');
      const customEarn = args[1] != null && args[1] !== '' ? Number(args[1]) : null;
      try {
        const { submission, meta } = await reviewSubmissionAction(id, { action: 'complete', final_earning: customEarn }, req);
        return sendRawTelegram(tg.token, chatId, `<b>✓ HOÀN TẤT ĐƠN #${submission.id}</b>\nĐã cộng <b>+${formatVnd(meta.final_earning)}</b> vào ví <b>@${escapeHtml(meta.username)}</b>.`);
      } catch (err) {
        return sendRawTelegram(tg.token, chatId, escapeHtml(err.message));
      }
    }

    if (cmd === '/tuchoi') {
      const id = Number(args[0] || 0);
      if (!id) return sendRawTelegram(tg.token, chatId, 'Cú pháp: <code>/tuchoi [ID_đơn] [lý_do]</code>');
      const reason = args.slice(1).join(' ').trim() || 'Ảnh bằng chứng chưa đủ thông tin';
      try {
        await reviewSubmissionAction(id, { action: 'reject', admin_note: reason }, req);
        return sendRawTelegram(tg.token, chatId, `✕ Đã từ chối đơn <b>#${id}</b> — ${escapeHtml(reason)}`);
      } catch (err) {
        return sendRawTelegram(tg.token, chatId, escapeHtml(err.message));
      }
    }

    if (cmd === '/rut') {
      if (args[0] && /^\d+$/.test(args[0])) {
        try {
          const wd = await processWithdrawalAction(Number(args[0]), { decision: 'approved' }, req);
          return sendRawTelegram(tg.token, chatId, `✓ Đã xác nhận chuyển khoản lệnh <b>#${wd.id}</b> (${formatVnd(wd.net_amount ?? wd.amount)} • @${escapeHtml(wd.username)}) và gửi thông báo ẩn STK lên Group.`);
        } catch (err) {
          return sendRawTelegram(tg.token, chatId, escapeHtml(err.message));
        }
      }
      return sendPendingWithdrawalsToAdmin(tg.token, chatId, state);
    }

    if (cmd === '/bank') return sendPendingBanksToAdmin(tg.token, chatId, state);

    if (cmd === '/gia') {
      if (args.length === 0) {
        const s = state.sync_settings || {};
        return sendRawTelegram(tg.token, chatId, `<b>Cấu hình giá chốt hiện tại</b>\n<blockquote>Tăng %: <code>+${s.price_percent || 0}%</code>\nCộng tiền: <code>+${formatVnd(s.price_offset || 0)}</code></blockquote>\nĐổi nhanh: <code>/gia [%] [VNĐ]</code> (VD: <code>/gia 2 20000</code>)`);
      }
      const pct = Number(args[0] || 0);
      const fix = Number(args[1] || 0);
      if (Number.isNaN(pct) || Number.isNaN(fix)) return sendRawTelegram(tg.token, chatId, 'Tham số không hợp lệ. VD: <code>/gia 2 20000</code>');
      const { recalculateAllSyncedTaskPrices } = await import('./sync.js');
      const count = await mutateState((st) => {
        st.sync_settings.price_markup_mode = 'both';
        st.sync_settings.price_percent = Math.max(-50, Math.min(200, pct));
        st.sync_settings.price_offset = fix;
        return recalculateAllSyncedTaskPrices(st);
      });
      return sendRawTelegram(tg.token, chatId, `✓ Đã áp dụng tăng giá chốt <code>+${pct}%</code> và <code>+${formatVnd(fix)}</code> cho <b>${count} kèo</b>.`);
    }

    if (cmd === '/phidon') {
      const sys = getSystemSettings(state);
      if (args.length === 0) {
        return sendRawTelegram(
          tg.token,
          chatId,
          `<b>Phí công đơn hàng hiện tại</b>\n<blockquote>Tỷ lệ thu: <code>${sys.order_fee_percent}%</code>\nPhí cố định: <code>${formatVnd(sys.order_fee_fixed)}</code> / đơn</blockquote>\nĐổi nhanh: <code>/phidon [%] [VNĐ]</code> (VD: <code>/phidon 15 5000</code>)`
        );
      }
      const pct = Math.max(0, Math.min(80, Number(args[0] || 0)));
      const fix = Math.max(0, Math.round(Number(args[1] || 0)));
      if (Number.isNaN(pct) || Number.isNaN(fix)) {
        return sendRawTelegram(tg.token, chatId, 'Tham số không hợp lệ. VD: <code>/phidon 15 5000</code>');
      }
      await mutateState((st) => {
        if (!st.system_settings) st.system_settings = {};
        st.system_settings.order_fee_percent = pct;
        st.system_settings.order_fee_fixed = fix;
        emitRealtime(st, { type: 'settings_updated', scope: 'all', payload: { settings: getSystemSettings(st) } });
      });
      return sendRawTelegram(
        tg.token,
        chatId,
        `✓ Đã cập nhật phí đơn hàng: <code>${pct}%</code> + <code>${formatVnd(fix)}</code>/đơn và đồng bộ tức thì lên website.`
      );
    }

    if (cmd === '/minrut') {
      const sys = getSystemSettings(state);
      if (!args[0]) {
        return sendRawTelegram(tg.token, chatId, `<b>Hạn mức rút tối thiểu hiện tại:</b> <code>${formatVnd(sys.min_withdrawal)}</code>\nĐổi nhanh: <code>/minrut 50000</code>`);
      }
      const nextMin = Math.max(1000, Number(args[0] || 0));
      if (!nextMin || Number.isNaN(nextMin)) return sendRawTelegram(tg.token, chatId, 'Nhập số tiền hợp lệ. VD: <code>/minrut 50000</code>');
      await mutateState((st) => {
        if (!st.system_settings) st.system_settings = {};
        st.system_settings.min_withdrawal = nextMin;
        emitRealtime(st, { type: 'settings_updated', scope: 'all', payload: { settings: getSystemSettings(st) } });
      });
      return sendRawTelegram(tg.token, chatId, `✓ Đã cập nhật hạn mức rút tối thiểu thành <code>${formatVnd(nextMin)}</code> và đồng bộ trực tiếp lên website.`);
    }

    if (cmd === '/thongbao') {
      const content = args.join(' ').trim();
      if (!content) return sendRawTelegram(tg.token, chatId, 'Cú pháp: <code>/thongbao [nội dung cần gửi vào Group]</code>');
      if (!tg.groupChatId) return sendRawTelegram(tg.token, chatId, 'Chưa cấu hình Group Chat ID trong Admin Panel.');
      const res = await sendRawTelegram(tg.token, tg.groupChatId, `<b>THÔNG BÁO TỪ ORDERX</b>\n<blockquote>${escapeHtml(content)}</blockquote>`);
      return sendRawTelegram(tg.token, chatId, res.ok ? '✓ Đã gửi thông báo vào Group.' : `Lỗi gửi Group: ${escapeHtml(res.description || 'Unknown')}`);
    }

    if (cmd === '/dm' || cmd === '/gui') {
      const targetUser = String(args[0] || '').trim();
      const content = args.slice(1).join(' ').trim();
      if (!targetUser || !content) {
        return sendRawTelegram(tg.token, chatId, 'Cú pháp: <code>/dm [username] [nội dung]</code>\nVí dụ: <code>/dm minhquan63 Đơn hàng của bạn đã được duyệt nhé!</code>');
      }
      try {
        const res = await sendAdminTelegramMessage(state, { target: 'user', username: targetUser, message: content, also_web_notification: true }, req);
        return sendRawTelegram(
          tg.token,
          chatId,
          res.sent > 0
            ? `✓ Đã gửi tin nhắn riêng tới <b>@${escapeHtml(res.recipient_usernames[0] || targetUser.replace(/^@/, ''))}</b> (Telegram + Thông báo web).`
            : `✕ Không thể gửi tin nhắn tới <b>@${escapeHtml(targetUser.replace(/^@/, ''))}</b> (người dùng có thể đã chặn Bot).`
        );
      } catch (err) {
        return sendRawTelegram(tg.token, chatId, `✕ ${escapeHtml(err.message)}`);
      }
    }

    if (cmd === '/guitatca' || cmd === '/broadcast') {
      const content = args.join(' ').trim();
      if (!content) {
        return sendRawTelegram(tg.token, chatId, 'Cú pháp: <code>/guitatca [nội dung gửi riêng tới toàn bộ user đã xác thực]</code>');
      }
      try {
        const res = await sendAdminTelegramMessage(state, { target: 'all', message: content, also_web_notification: true }, req);
        return sendRawTelegram(
          tg.token,
          chatId,
          `<b>✓ ĐÃ GỬI TIN NHẮN RIÊNG TOÀN HỆ THỐNG</b>\n<blockquote>Thành công: <b>${res.sent}/${res.total}</b> thành viên đã xác thực Telegram${res.failed ? `\nThất bại (chặn Bot): <b>${res.failed}</b>` : ''}${res.unverified_count ? `\nChưa xác thực TG: <b>${res.unverified_count}</b>` : ''}</blockquote>`
        );
      } catch (err) {
        return sendRawTelegram(tg.token, chatId, `✕ ${escapeHtml(err.message)}`);
      }
    }

    if (cmd === '/delete' || cmd === '/xoatin' || cmd === '/clear') {
      const firstArg = String(args[0] || '').trim();
      let targetGroupId = '';
      let maxScan = 2500;
      let startMessageId = 0;

      if (/^-\d+$/.test(firstArg)) {
        targetGroupId = firstArg;
        if (args[1] && /^\d+$/.test(args[1])) maxScan = Math.max(100, Math.min(5000, Number(args[1])));
        if (String(chatId) === targetGroupId && msg?.message_id) startMessageId = Number(msg.message_id);
      } else if (chatType !== 'private') {
        targetGroupId = String(chatId);
        startMessageId = Number(msg?.message_id || 0);
        if (firstArg && /^\d+$/.test(firstArg)) maxScan = Math.max(100, Math.min(5000, Number(firstArg)));
      } else {
        return sendRawTelegram(
          tg.token,
          chatId,
          `<b>CÁCH XÓA TIN NHẮN CŨ TRONG GROUP</b>\n<blockquote>• Gõ <code>/delete [id_group]</code> (VD: <code>/delete ${escapeHtml(tg.groupChatId || '-1001234567890')}</code>)\n• Hoặc gõ trực tiếp <code>/delete</code> ngay trong Group cần dọn\n• Có thể thêm số lượng ID muốn quét: <code>/delete [id_group] 3000</code></blockquote>\n<i>Lưu ý: Bot phải là Quản trị viên có quyền "Xóa tin nhắn" trong nhóm đó.</i>`
        );
      }

      try {
        const res = await purgeGroupMessages(tg.token, targetGroupId, { startMessageId, maxScan });
        const rep = buildPurgeReport(res);
        // If run inside the cleared group, send report to Admin DM so the group stays 100% clean!
        const replyTarget = (String(chatId) === targetGroupId && tg.adminChatId) ? tg.adminChatId : chatId;
        return sendRawTelegram(tg.token, replyTarget, rep.text, rep.markup);
      } catch (err) {
        const replyTarget = (String(chatId) === targetGroupId && tg.adminChatId) ? tg.adminChatId : chatId;
        return sendRawTelegram(tg.token, replyTarget, `<b>✕ Không thể xóa tin nhắn trong nhóm</b>\n<blockquote>${escapeHtml(err.message)}</blockquote>`);
      }
    }
  }

  return { ok: true };
}

async function sendPendingSubmissionsToAdmin(token, chatId, state) {
  const list = (state.submissions || [])
    .filter((s) => !s.is_deleted && (s.status === 'pending' || s.status === 'exported_for_review'))
    .sort((a, b) => b.id - a.id)
    .slice(0, 5);
  if (!list.length) return sendRawTelegram(token, chatId, 'Không có bài nộp nào đang chờ duyệt.');
  for (const s of list) {
    const u = (state.users || []).find((x) => x.id === s.user_id) || {};
    const statusLabel = s.status === 'exported_for_review' ? 'Đã báo giao' : (s.is_admin_approved ? 'Đã duyệt sơ bộ' : 'Chờ duyệt mới');
    const kb = [];
    if (!s.is_admin_approved) {
      kb.push([
        { text: '✓ Duyệt sơ bộ', callback_data: `act:sub_ok:${s.id}` },
        { text: '✓ Hoàn tất & Cộng ví', callback_data: `act:sub_done:${s.id}` },
      ]);
    } else {
      kb.push([{ text: '✓ Hoàn tất & Cộng ví', callback_data: `act:sub_done:${s.id}` }]);
    }
    kb.push([{ text: '✕ Từ chối', callback_data: `act:sub_rej:${s.id}` }]);
    const sent = await sendRawTelegram(
      token, chatId,
      `<b>ĐƠN #${s.id}</b>  •  ${statusLabel}\n<blockquote>Thành viên: <b>@${escapeHtml(u.username || 'user')}</b>\nMã đơn: <code>${escapeHtml(s.order_code)}</code>${s.tracking_code ? `\nMã vận đơn: <code>${escapeHtml(s.tracking_code)}</code>` : ''}\n${escapeHtml(s.task_title_snapshot)}\nMua: <code>${formatVnd(s.purchase_price)}</code> / Chốt: <code>${formatVnd(s.target_price_snapshot)}</code>\nCông dự kiến: <b>+${formatVnd(s.estimated_earning)}</b></blockquote>`,
      { inline_keyboard: kb }
    );
    if (sent?.ok && sent?.result?.message_id) {
      await trackEntityTelegramMessages('submissions', s.id, [{ chat_id: String(chatId), message_id: Number(sent.result.message_id) }]);
    }
  }
  return { ok: true };
}

async function sendPendingWithdrawalsToAdmin(token, chatId, state) {
  const list = (state.withdrawal_requests || []).filter((w) => w.status === 'pending').sort((a, b) => b.id - a.id).slice(0, 5);
  if (!list.length) return sendRawTelegram(token, chatId, 'Không có lệnh rút tiền nào đang chờ xử lý.');
  for (const w of list) {
    const u = (state.users || []).find((x) => x.id === w.user_id) || {};
    const sent = await sendRawTelegram(
      token, chatId,
      `<b>LỆNH RÚT #${w.id}</b>\n<blockquote>Thành viên: <b>@${escapeHtml(u.username || 'user')}</b>\nThực chuyển: <b>${formatVnd(w.net_amount ?? w.amount)}</b>\nNgân hàng: <b>${escapeHtml(w.bank_name)}</b>\nSTK: <code>${escapeHtml(w.bank_account_number)}</code>\nChủ TK: <b>${escapeHtml(w.bank_account_holder_name)}</b></blockquote>`,
      {
        inline_keyboard: [[
          { text: '✓ Đã CK (Báo Group ẩn STK)', callback_data: `act:wd_ok:${w.id}` },
          { text: '✕ Từ chối & Hoàn ví', callback_data: `act:wd_rej:${w.id}` },
        ]],
      }
    );
    if (sent?.ok && sent?.result?.message_id) {
      await trackEntityTelegramMessages('withdrawal_requests', w.id, [{ chat_id: String(chatId), message_id: Number(sent.result.message_id) }]);
    }
  }
  return { ok: true };
}

async function sendPendingBanksToAdmin(token, chatId, state) {
  const list = (state.payment_info_requests || []).filter((r) => r.status === 'pending').sort((a, b) => b.id - a.id).slice(0, 5);
  if (!list.length) return sendRawTelegram(token, chatId, 'Không có yêu cầu xác minh ngân hàng nào chờ duyệt.');
  for (const r of list) {
    const u = (state.users || []).find((x) => x.id === r.user_id) || {};
    const sent = await sendRawTelegram(
      token, chatId,
      `<b>DUYỆT NGÂN HÀNG #${r.id}</b>\n<blockquote>Thành viên: <b>@${escapeHtml(u.username || 'user')}</b>\nNgân hàng: <b>${escapeHtml(r.requested_bank_name)}</b>\nSTK: <code>${escapeHtml(r.requested_account_number)}</code>\nChủ TK: <b>${escapeHtml(r.requested_account_holder_name)}</b> (${escapeHtml(r.requested_bank_branch)})</blockquote>`,
      {
        inline_keyboard: [[
          { text: '✓ Duyệt', callback_data: `act:bk_ok:${r.id}` },
          { text: '✕ Từ chối', callback_data: `act:bk_rej:${r.id}` },
        ]],
      }
    );
    if (sent?.ok && sent?.result?.message_id) {
      await trackEntityTelegramMessages('payment_info_requests', r.id, [{ chat_id: String(chatId), message_id: Number(sent.result.message_id) }]);
    }
  }
  return { ok: true };
}
