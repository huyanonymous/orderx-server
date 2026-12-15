// OrderX v4 Pro Telegram Bot Engine (Node.js Webhook + Standalone Polling)
// Clean structured typography, aligned tabular numbers, 2-Channel Security Routing,
// 1-Tap Admin Approvals & Live System Config Commands (/admin, /duyet, /rut, /bank, /sync, /gia, /minrut)
import { decryptSecret } from './crypto.js';
import { calcOrderFeeBreakdown, getSystemSettings, mutateState, readState } from './store.js';
import { emitRealtime } from './realtime.js';
import {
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
    { command: 'keo', description: 'Danh sách kèo đang mở theo sàn' },
    { command: 'tim', description: 'Tìm kèo theo từ khóa (VD: /tim ensure)' },
    { command: 'chatid', description: 'Xem mã ID phòng chat' },
    { command: 'help', description: 'Hướng dẫn dùng Bot OrderX' },
  ];
  await tgCall(token, 'setMyCommands', { commands: publicCommands }).catch(() => {});

  if (adminChatId && /^-?\d+$/.test(String(adminChatId).trim())) {
    const adminCommands = [
      { command: 'admin', description: 'Bảng điều khiển quản trị OrderX' },
      { command: 'duyet', description: 'Hàng chờ duyệt bài nộp' },
      { command: 'rut', description: 'Hàng chờ chuyển khoản rút tiền' },
      { command: 'bank', description: 'Hàng chờ duyệt ngân hàng' },
      { command: 'sync', description: 'Đồng bộ kèo mới ngay lập tức' },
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
    allowed_updates: ['message', 'callback_query'],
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

  if (recipients.size === 0) return { ok: false, skipped: true };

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
  if (throwOnError && !lastRes.ok) {
    throw new Error(lastRes.description || 'Telegram từ chối gửi tin — kiểm tra Bot Token và đảm bảo đã thêm Bot vào Group hoặc nhắn /start');
  }
  return { ...lastRes, sent_messages: sentMessages };
}

// ==================== INTERACTIVE NODE.JS COMMAND & CALLBACK ENGINE ====================
function isAdminChat(chatId, fromId, tg) {
  if (!tg.adminChatId) return false;
  const target = String(tg.adminChatId).trim();
  return String(chatId) === target || String(fromId) === target;
}

function getActiveTasksForBot(state, platform = 'all') {
  const hasLive = (state.tasks || []).some((t) => t.external_source === 'thosansale' && t.status === 'active');
  return (state.tasks || [])
    .filter((t) => {
      if (t.status !== 'active') return false;
      if (hasLive && state.sync_settings?.hide_demo_when_live !== false && t.external_source === 'demo') return false;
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
      text: `<b>ORDERX  •  DANH SÁCH KÈO (${platNames[platform]})</b>\n\n<blockquote>Hiện chưa có kèo nào đang mở trong danh mục này. Hệ thống sẽ thông báo ngay khi có kèo mới.</blockquote>`,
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

  const text =
    `<b>ORDERX ADMIN CONSOLE</b>\n\n` +
    `<blockquote>Đồng bộ nguồn: <b>${escapeHtml(String(s.last_sync_status || 'idle').toUpperCase())}</b> (${s.last_latency_ms || 0}ms • ${live}/${active} kèo)\n` +
    `Phí công đơn hàng: <code>${sys.order_fee_percent}%</code> + <code>${formatVnd(sys.order_fee_fixed)}</code>\n` +
    `Chỉnh giá chốt: <code>${Number(s.price_percent || 0) >= 0 ? '+' : ''}${s.price_percent || 0}%</code> / <code>${Number(s.price_offset || 0) >= 0 ? '+' : ''}${formatVnd(s.price_offset || 0)}</code>\n` +
    `Rút tối thiểu: <code>${formatVnd(sys.min_withdrawal)}</code>\n` +
    `Chờ duyệt bài: <b>${pendSubs}</b>  |  Chờ rút tiền: <b>${pendWd.length}</b> (${formatVnd(pendWdSum)})\n` +
    `Chờ duyệt NH: <b>${pendBank}</b>  |  Thành viên: <b>${(state.users || []).length}</b></blockquote>\n\n` +
    `<b>Lệnh thao tác nhanh:</b>\n` +
    `• <code>/duyet</code>  •  <code>/hoantat ID [tiền]</code>  •  <code>/tuchoi ID [lý do]</code>\n` +
    `• <code>/rut</code>  •  <code>/bank</code>  •  <code>/sync</code>\n` +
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
  const msg = update?.message;
  const chatId = msg?.chat?.id;
  const fromId = msg?.from?.id;
  const chatType = msg?.chat?.type || 'private';
  if (!chatId || !msg?.text) return { ok: true };

  const rawText = msg.text.trim();
  if (!rawText.startsWith('/')) return { ok: true };

  const parts = rawText.split(/\s+/);
  const cmd = parts[0].toLowerCase().replace(/@.+$/, '');
  const args = parts.slice(1);
  const adminOk = isAdminChat(chatId, fromId, tg);

  if (cmd === '/chatid') {
    const label = chatType === 'private' ? 'Chat cá nhân (Admin Chat ID)' : 'Nhóm (Group Chat ID)';
    return sendRawTelegram(
      tg.token,
      chatId,
      `<b>MÃ ĐỊNH DANH PHÒNG CHAT</b>\n<blockquote>ID: <code>${chatId}</code>\nLoại: <b>${label}</b></blockquote>`
    );
  }

  if (cmd === '/start' || cmd === '/help') {
    if (adminOk && chatType === 'private') {
      const dash = renderAdminDashboard(state, origin, isHttps);
      return sendRawTelegram(tg.token, chatId, dash.text, dash.markup);
    }
    const kb = [[{ text: 'Xem danh sách kèo đang mở', callback_data: 'nav:keo:all' }]];
    if (isHttps) kb.push([{ text: 'Mở trang OrderX', url: `${origin}/tasks` }]);
    return sendRawTelegram(
      tg.token,
      chatId,
      `<b>ORDERX  •  TRỢ LÝ KÈO SĂN SALE</b>\n\n` +
      `<blockquote>• <code>/keo</code> — Xem danh sách kèo đang mở theo sàn\n` +
      `• <code>/tim [từ khóa]</code> — Tìm kèo nhanh (VD: <code>/tim ensure</code>)\n` +
      `• <code>/chatid</code> — Xem mã ID phòng chat</blockquote>`,
      { inline_keyboard: kb }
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

  const adminOnlyCmds = ['/admin', '/thongke', '/stats', '/status', '/sync', '/duyet', '/hoantat', '/tuchoi', '/rut', '/bank', '/gia', '/phidon', '/minrut', '/thongbao'];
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
