// OrderX Full-Featured Node.js Telegram Bot Engine
// Supports BOTH Vercel Webhook (/api/telegram/webhook) & Standalone Node.js Runner (node bot.js)
// Strict 2-Channel Security Routing:
//   - GROUP CHAT: Realtime new deals + Privacy-masked successful withdrawal alerts
//   - ADMIN PRIVATE DM: Order approvals, delivery confirmations, withdrawal requests (full bank details),
//                       bank change approvals, support chats, and interactive 1-tap Approve/Reject buttons!
import { decryptSecret } from './crypto.js';
import { mutateState, readState } from './store.js';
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
  // Strip verbose parenthetical notes for crisp Group display while keeping bank recognizable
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
  if (!data.ok || !data.result) {
    throw new Error(data.description || 'Bot Token không hợp lệ');
  }
  return data.result;
}

export async function registerBotCommands(token, adminChatId = '') {
  if (!token) return { ok: false };
  const publicCommands = [
    { command: 'keo', description: 'Xem danh sách kèo săn sale đang mở' },
    { command: 'tim', description: 'Tìm kèo nhanh theo từ khóa (VD: /tim ensure)' },
    { command: 'chatid', description: 'Lấy mã Chat ID của nhóm / cá nhân' },
    { command: 'help', description: 'Hướng dẫn sử dụng Bot OrderX' },
  ];
  await tgCall(token, 'setMyCommands', { commands: publicCommands }).catch(() => {});

  // Register full Admin command menu specifically for Admin's private chat!
  if (adminChatId && /^-?\d+$/.test(String(adminChatId).trim())) {
    const adminCommands = [
      { command: 'admin', description: 'Mở bảng điều khiển Admin trên Telegram' },
      { command: 'duyet', description: 'Xem & duyệt bài nộp đang chờ' },
      { command: 'rut', description: 'Xem & duyệt yêu cầu rút tiền' },
      { command: 'bank', description: 'Xem & duyệt yêu cầu đổi ngân hàng' },
      { command: 'sync', description: 'Đồng bộ kèo mới realtime ngay' },
      { command: 'thongke', description: 'Xem thống kê hệ thống & trạng thái đồng bộ' },
      { command: 'gia', description: 'Chỉnh nhanh tăng giá chốt (VD: /gia 2 20000)' },
      { command: 'thongbao', description: 'Gửi thông báo nhanh vào Group' },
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
    throw new Error('Telegram Webhook yêu cầu HTTPS công khai (trên Vercel tự có https://; chạy máy cá nhân hãy dùng: npm run bot)');
  }
  const data = await tgCall(token, 'setWebhook', {
    url: webhookUrl,
    allowed_updates: ['message', 'callback_query'],
    drop_pending_updates: false,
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

export function buildAlertTemplate(event, data = {}, webOrigin = 'https://orderx.vercel.app') {
  const vnTime = new Date().toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
  const isHttps = webOrigin.startsWith('https://');
  const urlRow = (text, path) => (isHttps ? [{ text, url: `${webOrigin}${path}` }] : []);

  switch (event) {
    // ==================== PUBLIC GROUP ALERTS (SAFE & PRIVACY-PROTECTED) ====================
    case 'new_tasks': {
      const tasks = Array.isArray(data.tasks) ? data.tasks : [];
      const lines = tasks.slice(0, 6).map((t, i) => {
        const price = t.local_price_override != null ? t.local_price_override : t.effective_target_price;
        const slotTxt = t.remaining_submissions == null ? 'Không giới hạn' : `${t.remaining_submissions} slot`;
        return (
          `${i + 1}. <b>${escapeHtml(t.title)}</b>\n` +
          `   🏷 Sàn: <code>${escapeHtml(String(t.platform || 'TMĐT').toUpperCase())}</code>  •  📦 Còn: <b>${slotTxt}</b>\n` +
          `   🎯 Giá chốt: <b>${formatVnd(price)}</b>  •  💰 Công: <b>${formatVnd(t.earning_min)} – ${formatVnd(t.earning_max)}</b>`
        );
      });
      const kb = [];
      if (isHttps) {
        if (tasks.length === 1 && tasks[0]?.id) {
          kb.push([{ text: '⚡ Xem & Nhận Kèo Ngay', url: `${webOrigin}/tasks/${tasks[0].id}` }]);
        } else {
          kb.push([{ text: `🚀 Mở ${tasks.length} Kèo Mới Trên OrderX`, url: `${webOrigin}/tasks` }]);
        }
      }
      return {
        targets: 'group',
        text:
          `🔥 <b>KÈO SĂN SALE MỚI VỪA LÊN SÀN!</b> (${vnTime})\n` +
          `━━━━━━━━━━━━━━━━━━\n\n` +
          `${lines.join('\n\n')}\n\n` +
          `⚡ <i>Nhanh tay vào nhận nhiệm vụ trước khi hết slot!</i>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'withdrawal_approved_group': {
      // STRICT BANKING PRIVACY: mask username, mask account number, hide holder full name!
      const maskedUser = maskUsername(data.username);
      const safeBank = maskBankName(data.bank_name);
      const maskedAcc = maskBankAccount(data.bank_account_number);
      const kb = [];
      if (isHttps) kb.push([{ text: '🚀 Săn Kèo Kiếm Tiền Ngay', url: `${webOrigin}/tasks` }]);
      return {
        targets: 'group',
        text:
          `🎉 <b>GIẢI NGÂN RÚT TIỀN THÀNH CÔNG!</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `👤 Thành viên: <b>${escapeHtml(maskedUser)}</b>\n` +
          `💵 Số tiền rút: <b>+${formatVnd(data.amount)}</b>\n` +
          `🏦 Ngân hàng: <b>${escapeHtml(safeBank)}</b> (<code>${escapeHtml(maskedAcc)}</code>)\n` +
          `✅ Trạng thái: <b>Đã chuyển khoản thành công</b>\n` +
          `🕒 Thời gian: <code>${vnTime}</code>\n\n` +
          `🔒 <i>Thông tin tài khoản được ẩn tự động nhằm bảo mật quyền riêng tư thành viên.</i>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    // ==================== PRIVATE ADMIN DM ALERTS (NEVER LEAKED TO GROUP!) ====================
    case 'new_submission': {
      const sid = Number(data.submission_id || 0);
      const kb = [];
      if (sid > 0) {
        kb.push([
          { text: '✅ Duyệt sơ bộ', callback_data: `act:sub_ok:${sid}` },
          { text: '💰 Hoàn tất & Cộng tiền', callback_data: `act:sub_done:${sid}` },
        ]);
        kb.push([{ text: '❌ Từ chối bài nộp', callback_data: `act:sub_rej:${sid}` }]);
      }
      const uRow = urlRow('🔍 Mở Admin Panel', '/admin');
      if (uRow.length) kb.push(uRow);
      return {
        targets: 'admin',
        text:
          `📥 <b>[ADMIN] ĐƠN HÀNG MỚI CHỜ DUYỆT #${sid || 'TEST'}</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `👤 Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `🎯 Nhiệm vụ: <b>${escapeHtml(data.task_title)}</b>\n` +
          `🧾 Mã đơn: <code>${escapeHtml(data.order_code)}</code>\n` +
          `💵 Giá mua: <b>${formatVnd(data.purchase_price)}</b> | Giá chốt: <b>${formatVnd(data.target_price)}</b>\n` +
          `💰 Công dự kiến: <b>+${formatVnd(data.estimated_earning)}</b>\n` +
          `🕒 Lúc: <code>${vnTime}</code>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'delivery_confirmed': {
      const sid = Number(data.submission_id || 0);
      const kb = [];
      if (sid > 0) {
        kb.push([{ text: '💰 Đối soát Hoàn tất & Cộng ví', callback_data: `act:sub_done:${sid}` }]);
      }
      const uRow = urlRow('📋 Mở đối soát Web Admin', '/admin');
      if (uRow.length) kb.push(uRow);
      return {
        targets: 'admin',
        text:
          `🚚 <b>[ADMIN] KHÁCH BÁO ĐÃ GIAO HÀNG #${sid}</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `👤 Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `🧾 Mã đơn: <code>${escapeHtml(data.order_code)}</code>\n` +
          `📅 Ngày giao: <b>${escapeHtml(data.delivery_date)}</b>${data.shipper_name ? ` (${escapeHtml(data.shipper_name)})` : ''}\n` +
          `💰 Công dự kiến: <b>+${formatVnd(data.estimated_earning || 0)}</b>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'new_withdrawal': {
      const wid = Number(data.request_id || 0);
      const kb = [];
      if (wid > 0) {
        kb.push([
          { text: '✅ Đã CK (Duyệt & Báo Group)', callback_data: `act:wd_ok:${wid}` },
          { text: '❌ Từ chối & Hoàn ví', callback_data: `act:wd_rej:${wid}` },
        ]);
      }
      const uRow = urlRow('💳 Mở Quản lý Rút tiền', '/admin');
      if (uRow.length) kb.push(uRow);
      return {
        targets: 'admin',
        text:
          `💸 <b>[ADMIN] YÊU CẦU RÚT TIỀN MỚI #${wid || 'TEST'}</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `👤 Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `💵 Số tiền rút: <b>${formatVnd(data.amount)}</b>\n` +
          `🏦 Ngân hàng: <b>${escapeHtml(data.bank_name)}</b>\n` +
          `💳 STK: <code>${escapeHtml(data.bank_account_number)}</code>\n` +
          `👨‍💼 Chủ TK: <b>${escapeHtml(data.bank_account_holder_name)}</b>\n` +
          `${data.bank_branch ? `📍 Chi nhánh: ${escapeHtml(data.bank_branch)}\n` : ''}` +
          `🕒 Lúc: <code>${vnTime}</code>\n\n` +
          `ℹ️ <i>Bấm "Đã CK" bên dưới sẽ tự động duyệt & bắn thông báo ẩn STK lên Group!</i>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'new_bank_request': {
      const bid = Number(data.request_id || 0);
      const kb = [];
      if (bid > 0) {
        kb.push([
          { text: '✅ Duyệt Ngân hàng', callback_data: `act:bk_ok:${bid}` },
          { text: '❌ Từ chối', callback_data: `act:bk_rej:${bid}` },
        ]);
      }
      const uRow = urlRow('🔍 Xem trong Admin', '/admin');
      if (uRow.length) kb.push(uRow);
      return {
        targets: 'admin',
        text:
          `🏦 <b>[ADMIN] YÊU CẦU DUYỆT NGÂN HÀNG #${bid}</b>\n` +
          `━━━━━━━━━━━━━━━━━━\n` +
          `👤 Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `🏛 Ngân hàng: <b>${escapeHtml(data.bank_name)}</b>\n` +
          `💳 STK: <code>${escapeHtml(data.account_number)}</code>\n` +
          `👨‍💼 Chủ TK: <b>${escapeHtml(data.holder_name)}</b>\n` +
          `📍 Chi nhánh: ${escapeHtml(data.branch || '—')}`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'support_message': {
      const kb = [];
      const uRow = urlRow('💬 Trả lời khách trên Admin', '/admin');
      if (uRow.length) kb.push(uRow);
      return {
        targets: 'admin',
        text:
          `💬 <b>[ADMIN] TIN NHẮN HỖ TRỢ MỚI</b>\n` +
          `👤 <b>@${escapeHtml(data.username)}</b>:\n` +
          `<blockquote>${escapeHtml(data.message || '[Ảnh đính kèm]')}</blockquote>`,
        markup: kb.length ? { inline_keyboard: kb } : null,
      };
    }

    case 'new_user':
      return {
        targets: 'admin',
        text:
          `🆕 <b>[ADMIN] THÀNH VIÊN MỚI ĐĂNG KÝ</b>\n` +
          `👤 <b>@${escapeHtml(data.username)}</b> (${escapeHtml(data.role)}) • Zalo: <code>${escapeHtml(data.zalo_phone || '—')}</code>`,
        markup: null,
      };

    default: {
      const kb = [];
      const uRow = urlRow('🌐 Mở Website OrderX', '/tasks');
      if (uRow.length) kb.push(uRow);
      return {
        targets: data.target === 'admin' ? 'admin' : 'group',
        text: `🔔 <b>ORDERX BOT TELEGRAM KẾT NỐI THÀNH CÔNG!</b>\n\n${escapeHtml(data.message || 'Bot OrderX Node.js đã sẵn sàng hoạt động 24/7!')}`,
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
    delivery_confirmed: 'tg_notify_submissions',
    new_withdrawal: 'tg_notify_withdrawals',
    withdrawal_approved_group: 'tg_notify_withdrawal_group',
    new_bank_request: 'tg_notify_banks',
    support_message: 'tg_notify_support',
  };
  if (!isTest && gateMap[event] && !tg[gateMap[event]]) return { ok: false, skipped: true };

  if (!tg.token) {
    if (throwOnError) throw new Error('Chưa nhập Telegram Bot Token trong Admin → Cấu hình Bot Telegram');
    return { ok: false, skipped: true };
  }

  const origin = getPublicOrigin(req);
  const built = buildAlertTemplate(event, data, origin);
  const recipients = new Set();

  // STRICT CHANNEL SEPARATION: never leak private admin approval alerts into the public Group!
  if (built.targets === 'group') {
    if (tg.groupChatId) recipients.add(tg.groupChatId);
    else if (throwOnError) throw new Error('Chưa nhập Group Chat ID trong Admin để gửi thông báo Group!');
  } else if (built.targets === 'admin') {
    if (tg.adminChatId) recipients.add(tg.adminChatId);
    else if (throwOnError) throw new Error('Chưa nhập Admin Chat ID riêng trong Admin! (Nhắn /chatid riêng cho Bot rồi dán vào ô Admin Chat ID để nhận duyệt bài/rút tiền bảo mật)');
  } else {
    if (tg.groupChatId) recipients.add(tg.groupChatId);
    if (tg.adminChatId) recipients.add(tg.adminChatId);
  }

  if (recipients.size === 0) return { ok: false, skipped: true };

  let lastRes = { ok: false };
  for (const chatId of recipients) {
    try {
      lastRes = await sendRawTelegram(tg.token, chatId, built.text, built.markup);
    } catch (err) {
      if (throwOnError) throw err;
    }
  }
  if (throwOnError && !lastRes.ok) {
    throw new Error(lastRes.description || 'Telegram từ chối gửi tin nhắn — kiểm tra Bot Token và đảm bảo đã nhắn /start cho Bot hoặc thêm Bot vào Group!');
  }
  return lastRes;
}

// ==================== INTERACTIVE NODE.JS BOT COMMAND & CALLBACK ENGINE ====================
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
  const platLabels = { all: 'Tất cả sàn', tiktok: 'TikTok', shopee: 'Shopee', lazada: 'Lazada', tiki: 'Tiki' };
  const filterRow = ['all', 'tiktok', 'shopee', 'lazada', 'tiki'].map((p) => ({
    text: (p === platform ? '• ' : '') + (p === 'all' ? 'Tất cả' : platLabels[p]),
    callback_data: `nav:keo:${p}`,
  }));
  const kb = [filterRow.slice(0, 3), filterRow.slice(3)];
  if (isHttps) kb.push([{ text: '🚀 Vào nhận kèo trên OrderX', url: `${origin}/tasks` }]);

  if (active.length === 0) {
    return {
      text: `😴 <b>Hiện chưa có kèo đang mở (${platLabels[platform] || platform}).</b>\nBot sẽ tự động thông báo ngay khi có kèo mới!`,
      markup: { inline_keyboard: kb },
    };
  }

  const list = active.slice(0, 8).map((t, i) => {
    const price = t.local_price_override != null ? t.local_price_override : t.effective_target_price;
    return (
      `${i + 1}. <b>${escapeHtml(t.title)}</b>\n` +
      `   🏷 <code>${escapeHtml(String(t.platform || '').toUpperCase())}</code> | 🎯 Chốt: <b>${formatVnd(price)}</b>\n` +
      `   💰 Công: <b>${formatVnd(t.earning_min)} – ${formatVnd(t.earning_max)}</b> | 📦 Còn: <b>${t.remaining_submissions ?? '∞'}</b>`
    );
  }).join('\n\n');

  return {
    text: `🔥 <b>KÈO SĂN SALE ĐANG MỞ (${platLabels[platform]} • ${active.length} kèo)</b>\n━━━━━━━━━━━━━━━━━━\n\n${list}`,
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

  const kb = [
    [
      { text: `📋 Duyệt bài (${pendSubs})`, callback_data: 'nav:duyet' },
      { text: `💸 Duyệt rút (${pendWd.length})`, callback_data: 'nav:rut' },
    ],
    [
      { text: `🏦 Duyệt NH (${pendBank})`, callback_data: 'nav:bank' },
      { text: '⚡ Đồng bộ kèo ngay', callback_data: 'nav:sync' },
    ],
    [
      { text: '📊 Thống kê chi tiết', callback_data: 'nav:thongke' },
      { text: '🔄 Làm mới', callback_data: 'nav:admin' },
    ],
  ];
  if (isHttps) kb.push([{ text: '🌐 Mở Web Admin Panel', url: `${origin}/admin` }]);

  const syncIcon = s.last_sync_status === 'ok' ? '🟢' : (s.last_sync_status === 'reconnecting' ? '🟡' : '🔴');
  const text =
    `🛡️ <b>ORDERX ADMIN CONTROL BOT</b>\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `${syncIcon} Đồng bộ: <b>${escapeHtml(s.last_sync_status || 'idle').toUpperCase()}</b> (${s.last_latency_ms || 0}ms • ${live}/${active} kèo)\n` +
    `💰 Tăng giá chốt: <b>+${s.price_percent || 0}% / +${formatVnd(s.price_offset || 0)}</b>\n` +
    `📋 Bài nộp chờ duyệt: <b>${pendSubs}</b>\n` +
    `💸 Rút tiền chờ xử lý: <b>${pendWd.length}</b> (${formatVnd(pendWdSum)})\n` +
    `🏦 Đổi ngân hàng chờ duyệt: <b>${pendBank}</b>\n` +
    `👥 Tổng thành viên: <b>${(state.users || []).length}</b>\n\n` +
    `📌 <b>Lệnh nhanh Admin:</b>\n` +
    `• <code>/duyet</code> | <code>/hoantat ID [tiền]</code> | <code>/tuchoi ID [lý do]</code>\n` +
    `• <code>/rut</code> | <code>/bank</code> | <code>/sync</code>\n` +
    `• <code>/gia [%] [VND]</code> (VD: <code>/gia 2 20000</code>)\n` +
    `• <code>/thongbao [nội dung]</code> (Bắn thông báo vào Group)`;

  return { text, markup: { inline_keyboard: kb } };
}

export async function handleTelegramWebhook(update, req = null) {
  const state = await readState();
  const tg = getTelegramConfig(state.sync_settings);
  if (!tg.token) return { ok: true, ignored: true };

  const origin = getPublicOrigin(req);
  const isHttps = origin.startsWith('https://');

  // ==================== 1. HANDLE INLINE BUTTON CALLBACKS ====================
  if (update?.callback_query) {
    const cb = update.callback_query;
    const cbId = cb.id;
    const chatId = cb.message?.chat?.id;
    const msgId = cb.message?.message_id;
    const fromId = cb.from?.id;
    const data = String(cb.data || '').trim();
    const adminOk = isAdminChat(chatId, fromId, tg);

    // Public navigation callbacks
    if (data.startsWith('nav:keo:')) {
      const plat = data.split(':')[2] || 'all';
      const board = renderTasksBoard(state, plat, origin, isHttps);
      await answerCb(tg.token, cbId, 'Đã cập nhật danh sách kèo!');
      return editRawTelegram(tg.token, chatId, msgId, board.text, board.markup);
    }

    // All remaining callbacks require Admin verification
    if (!adminOk) {
      await answerCb(tg.token, cbId, '⛔ Chỉ Admin mới được thao tác chức năng quản trị này!', true);
      return { ok: true };
    }

    if (data === 'nav:admin') {
      const dash = renderAdminDashboard(state, origin, isHttps);
      await answerCb(tg.token, cbId, 'Đã làm mới Admin Dashboard');
      return editRawTelegram(tg.token, chatId, msgId, dash.text, dash.markup);
    }

    if (data === 'nav:thongke') {
      const paid = (state.income_transactions || []).filter((t) => Number(t.amount) > 0).reduce((a, x) => a + Number(x.amount || 0), 0);
      const wdDone = (state.withdrawal_requests || []).filter((w) => w.status === 'approved').reduce((a, x) => a + Number(x.amount || 0), 0);
      const s = state.sync_settings || {};
      const txt =
        `📊 <b>THỐNG KÊ HỆ THỐNG ORDERX</b>\n━━━━━━━━━━━━━━━━━━\n` +
        `👥 Thành viên: <b>${(state.users || []).length}</b>\n` +
        `🔥 Kèo đang mở: <b>${(state.tasks || []).filter((t) => t.status === 'active').length}</b>\n` +
        `📦 Tổng bài nộp: <b>${(state.submissions || []).filter((x) => !x.is_deleted).length}</b>\n` +
        `💰 Tổng thưởng đã trả: <b>${formatVnd(paid)}</b>\n` +
        `💸 Tổng tiền đã rút: <b>${formatVnd(wdDone)}</b>\n` +
        `⚡ Sync OK tích lũy: <b>${s.total_sync_ok || 0} lần</b> (${s.last_latency_ms || 0}ms)\n` +
        `🕒 Đồng bộ cuối: <code>${escapeHtml(s.last_sync_at || 'Chưa chạy')}</code>`;
      await answerCb(tg.token, cbId);
      return editRawTelegram(tg.token, chatId, msgId, txt, { inline_keyboard: [[{ text: '⬅️ Quay lại Admin', callback_data: 'nav:admin' }]] });
    }

    if (data === 'nav:sync') {
      await answerCb(tg.token, cbId, '⚡ Đang đồng bộ kèo mới...');
      try {
        const { syncThoSanSaleNow } = await import('./sync.js');
        const r = await syncThoSanSaleNow(req, true, true);
        await sendRawTelegram(tg.token, chatId, `✅ <b>ĐỒNG BỘ HOÀN TẤT</b>\n${escapeHtml(r.message)}`);
      } catch (err) {
        await sendRawTelegram(tg.token, chatId, `❌ <b>Lỗi đồng bộ:</b> ${escapeHtml(err.message)}`);
      }
      return { ok: true };
    }

    if (data === 'nav:duyet') {
      await answerCb(tg.token, cbId);
      return sendPendingSubmissionsToAdmin(tg.token, chatId, state);
    }

    if (data === 'nav:rut') {
      await answerCb(tg.token, cbId);
      return sendPendingWithdrawalsToAdmin(tg.token, chatId, state);
    }

    if (data === 'nav:bank') {
      await answerCb(tg.token, cbId);
      return sendPendingBanksToAdmin(tg.token, chatId, state);
    }

    // 1-TAP APPROVAL ACTIONS!
    if (data.startsWith('act:')) {
      const [, actType, rawId] = data.split(':');
      const targetId = Number(rawId || 0);
      try {
        if (actType === 'sub_ok') {
          const { submission } = await reviewSubmissionAction(targetId, { action: 'approve' }, req);
          await answerCb(tg.token, cbId, `✅ Đã duyệt sơ bộ đơn #${targetId}!`);
          return editRawTelegram(
            tg.token, chatId, msgId,
            `✅ <b>ĐÃ DUYỆT SƠ BỘ ĐƠN #${targetId}</b>\n🧾 Mã đơn: <code>${escapeHtml(submission.order_code)}</code>\n🎯 ${escapeHtml(submission.task_title_snapshot)}\n💵 Công dự kiến: <b>+${formatVnd(submission.estimated_earning)}</b>`,
            { inline_keyboard: [[{ text: '💰 Hoàn tất & Cộng ví ngay', callback_data: `act:sub_done:${targetId}` }]] }
          );
        }
        if (actType === 'sub_done') {
          const { submission, meta } = await reviewSubmissionAction(targetId, { action: 'complete' }, req);
          await answerCb(tg.token, cbId, `💰 Đã cộng +${formatVnd(meta.final_earning)} cho @${meta.username}!`);
          return editRawTelegram(
            tg.token, chatId, msgId,
            `💰 <b>ĐÃ HOÀN TẤT ĐỐI SOÁT ĐƠN #${targetId}</b>\n👤 Thành viên: <b>@${escapeHtml(meta.username)}</b>\n🧾 Mã đơn: <code>${escapeHtml(submission.order_code)}</code>\n💵 Đã cộng ví: <b>+${formatVnd(meta.final_earning)}</b>`
          );
        }
        if (actType === 'sub_rej') {
          const { submission } = await reviewSubmissionAction(targetId, { action: 'reject', admin_note: 'Từ chối nhanh qua Telegram Admin (vui lòng kiểm tra lại ảnh bằng chứng)' }, req);
          await answerCb(tg.token, cbId, `❌ Đã từ chối đơn #${targetId}`);
          return editRawTelegram(
            tg.token, chatId, msgId,
            `❌ <b>ĐÃ TỪ CHỐI ĐƠN #${targetId}</b>\n🧾 Mã đơn: <code>${escapeHtml(submission.order_code)}</code>`
          );
        }
        if (actType === 'wd_ok') {
          const wd = await processWithdrawalAction(targetId, { decision: 'approved', admin_notes: 'Đã chuyển khoản thành công (Duyệt qua Bot Admin)' }, req);
          await answerCb(tg.token, cbId, `✅ Đã duyệt rút #${targetId} & báo Group ẩn STK!`, true);
          return editRawTelegram(
            tg.token, chatId, msgId,
            `✅ <b>ĐÃ DUYỆT RÚT TIỀN #${targetId} & BÁO GROUP</b>\n👤 Thành viên: <b>@${escapeHtml(wd.username)}</b>\n💵 Số tiền: <b>${formatVnd(wd.amount)}</b>\n🏦 ${escapeHtml(wd.bank_name)} — <code>${escapeHtml(wd.bank_account_number)}</code>\n🔒 <i>Đã tự động phát thông báo chúc mừng (ẩn STK) lên Group!</i>`
          );
        }
        if (actType === 'wd_rej') {
          const wd = await processWithdrawalAction(targetId, { decision: 'rejected', admin_notes: 'Từ chối rút tiền & hoàn ví (qua Bot Admin)' }, req);
          await answerCb(tg.token, cbId, `❌ Đã từ chối #${targetId} & hoàn tiền vào ví!`);
          return editRawTelegram(
            tg.token, chatId, msgId,
            `❌ <b>ĐÃ TỪ CHỐI RÚT TIỀN #${targetId} (ĐÃ HOÀN VÍ)</b>\n👤 @${escapeHtml(wd.username)} • ${formatVnd(wd.amount)}`
          );
        }
        if (actType === 'bk_ok') {
          const bk = await processBankRequestAction(targetId, { decision: 'approved' });
          await answerCb(tg.token, cbId, `✅ Đã duyệt ngân hàng cho @${bk.username}!`);
          return editRawTelegram(
            tg.token, chatId, msgId,
            `✅ <b>ĐÃ DUYỆT NGÂN HÀNG #${targetId}</b>\n👤 @${escapeHtml(bk.username)} • ${escapeHtml(bk.requested_bank_name)} — <code>${escapeHtml(bk.requested_account_number)}</code>`
          );
        }
        if (actType === 'bk_rej') {
          const bk = await processBankRequestAction(targetId, { decision: 'rejected' });
          await answerCb(tg.token, cbId, `❌ Đã từ chối đổi ngân hàng #${targetId}`);
          return editRawTelegram(tg.token, chatId, msgId, `❌ <b>ĐÃ TỪ CHỐI ĐỔI NGÂN HÀNG #${targetId}</b> (@${escapeHtml(bk.username)})`);
        }
      } catch (err) {
        await answerCb(tg.token, cbId, `⚠️ ${err.message}`, true);
      }
      return { ok: true };
    }

    await answerCb(tg.token, cbId);
    return { ok: true };
  }

  // ==================== 2. HANDLE TEXT SLASH COMMANDS ====================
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

  // /chatid — works everywhere so Admin can grab Group ID or Personal Admin ID effortlessly
  if (cmd === '/chatid') {
    const kind = chatType === 'private' ? 'Chat Cá Nhân (Dùng làm Admin Chat ID riêng)' : 'Group / Nhóm (Dùng làm Group Chat ID)';
    return sendRawTelegram(
      tg.token,
      chatId,
      `🆔 <b>MÃ CHAT ID CỦA CUỘC TRÒ CHUYỆN NÀY:</b>\n\n<code>${chatId}</code>\n\n` +
      `📌 Loại: <b>${kind}</b>\n` +
      `${chatType === 'private'
        ? '👉 Copy mã này dán vào ô <b>Admin Chat ID (Nhận duyệt đơn & rút tiền riêng)</b> trong trang Admin OrderX!'
        : '👉 Copy mã này dán vào ô <b>Group Chat ID (Báo kèo mới & rút tiền ẩn STK)</b> trong trang Admin OrderX!'}`
    );
  }

  // /start & /help — tailored cleanly by role (NEVER leaks admin info in group!)
  if (cmd === '/start' || cmd === '/help') {
    if (adminOk && chatType === 'private') {
      const dash = renderAdminDashboard(state, origin, isHttps);
      return sendRawTelegram(tg.token, chatId, dash.text, dash.markup);
    }
    const kb = [[{ text: '🔥 Xem kèo đang mở ngay', callback_data: 'nav:keo:all' }]];
    if (isHttps) kb.push([{ text: '🌐 Mở Website OrderX', url: `${origin}/tasks` }]);
    return sendRawTelegram(
      tg.token,
      chatId,
      `👋 <b>Chào mừng bạn đến với Bot OrderX!</b>\n\n` +
      `Bot tự động cập nhật <b>kèo săn sale công cao</b> và thông báo <b>giải ngân rút tiền</b> liên tục 24/7.\n\n` +
      `📌 <b>Lệnh nhanh dành cho thành viên:</b>\n` +
      `• <code>/keo</code> — Xem danh sách kèo đang mở (lọc theo sàn TikTok/Shopee/Lazada/Tiki)\n` +
      `• <code>/tim [từ khóa]</code> — Tìm kèo nhanh (VD: <code>/tim ensure</code>)\n` +
      `• <code>/chatid</code> — Xem mã ID phòng chat hiện tại`,
      { inline_keyboard: kb }
    );
  }

  // /keo or /tasks — public live task board with inline platform filters!
  if (cmd === '/keo' || cmd === '/tasks') {
    const platArg = String(args[0] || 'all').toLowerCase();
    const plat = ['tiktok', 'shopee', 'lazada', 'tiki'].includes(platArg) ? platArg : 'all';
    const board = renderTasksBoard(state, plat, origin, isHttps);
    return sendRawTelegram(tg.token, chatId, board.text, board.markup);
  }

  // /tim <keyword> — search active tasks right in Telegram!
  if (cmd === '/tim' || cmd === '/search') {
    const q = args.join(' ').trim().toLowerCase();
    if (!q) return sendRawTelegram(tg.token, chatId, '🔍 Nhập từ khóa cần tìm. Ví dụ: <code>/tim ensure</code> hoặc <code>/tim shopee</code>');
    const found = getActiveTasksForBot(state, 'all').filter((t) =>
      `${t.title} ${t.platform} ${t.group_name} ${t.address_name}`.toLowerCase().includes(q)
    );
    if (!found.length) return sendRawTelegram(tg.token, chatId, `😕 Không tìm thấy kèo nào khớp với "<b>${escapeHtml(q)}</b>".`);
    const lines = found.slice(0, 8).map((t, i) => {
      const price = t.local_price_override ?? t.effective_target_price;
      return `${i + 1}. <b>${escapeHtml(t.title)}</b>\n   🏷 <code>${escapeHtml(t.platform.toUpperCase())}</code> | 🎯 Chốt: <b>${formatVnd(price)}</b> | 💰 Công: <b>${formatVnd(t.earning_min)}–${formatVnd(t.earning_max)}</b> | 📦 Còn: <b>${t.remaining_submissions ?? '∞'}</b>`;
    }).join('\n\n');
    const kb = isHttps ? { inline_keyboard: [[{ text: '🚀 Vào nhận kèo trên OrderX', url: `${origin}/tasks` }]] } : null;
    return sendRawTelegram(tg.token, chatId, `🔍 <b>KẾT QUẢ TÌM KIẾM "${escapeHtml(q)}" (${found.length} kèo)</b>\n\n${lines}`, kb);
  }

  // ==================== ADMIN-ONLY PRIVATE COMMANDS ====================
  const adminOnlyCmds = ['/admin', '/thongke', '/stats', '/status', '/sync', '/duyet', '/hoantat', '/tuchoi', '/rut', '/bank', '/gia', '/thongbao'];
  if (adminOnlyCmds.includes(cmd)) {
    if (!adminOk) {
      if (chatType === 'private' && !tg.adminChatId) {
        return sendRawTelegram(
          tg.token,
          chatId,
          `🔐 <b>Chưa liên kết Admin Chat ID!</b>\nCopy mã ID của bạn bên dưới và dán vào ô <b>Admin Chat ID</b> trong trang Admin OrderX để mở khóa toàn bộ lệnh quản trị:\n\n<code>${chatId}</code>`
        );
      }
      // Silently ignore admin commands in public groups so admin features stay completely hidden from users!
      if (chatType !== 'private') return { ok: true };
      return sendRawTelegram(tg.token, chatId, '⛔ Lệnh này chỉ dành cho tài khoản Admin OrderX.');
    }

    if (cmd === '/admin') {
      const dash = renderAdminDashboard(state, origin, isHttps);
      return sendRawTelegram(tg.token, chatId, dash.text, dash.markup);
    }

    if (cmd === '/thongke' || cmd === '/stats' || cmd === '/status') {
      const dash = renderAdminDashboard(state, origin, isHttps);
      return sendRawTelegram(tg.token, chatId, dash.text, dash.markup);
    }

    if (cmd === '/sync') {
      await sendRawTelegram(tg.token, chatId, '⚡ Đang kết nối đồng bộ kèo mới realtime...');
      try {
        const { syncThoSanSaleNow } = await import('./sync.js');
        const r = await syncThoSanSaleNow(req, true, true);
        return sendRawTelegram(tg.token, chatId, `✅ <b>ĐỒNG BỘ THÀNH CÔNG</b>\n${escapeHtml(r.message)}`);
      } catch (err) {
        return sendRawTelegram(tg.token, chatId, `❌ <b>Đồng bộ lỗi:</b> ${escapeHtml(err.message)}`);
      }
    }

    if (cmd === '/duyet') {
      if (args[0] && /^\d+$/.test(args[0])) {
        try {
          const { submission } = await reviewSubmissionAction(Number(args[0]), { action: 'approve' }, req);
          return sendRawTelegram(tg.token, chatId, `✅ Đã duyệt sơ bộ bài nộp <b>#${submission.id}</b> (Mã đơn: <code>${escapeHtml(submission.order_code)}</code>)`);
        } catch (err) {
          return sendRawTelegram(tg.token, chatId, `⚠️ ${escapeHtml(err.message)}`);
        }
      }
      return sendPendingSubmissionsToAdmin(tg.token, chatId, state);
    }

    if (cmd === '/hoantat') {
      const id = Number(args[0] || 0);
      if (!id) return sendRawTelegram(tg.token, chatId, 'Cú pháp: <code>/hoantat [ID_đơn] [số_tiền_tùy_chọn]</code>\nVD: <code>/hoantat 12</code> hoặc <code>/hoantat 12 95000</code>');
      const customEarn = args[1] != null && args[1] !== '' ? Number(args[1]) : null;
      try {
        const { submission, meta } = await reviewSubmissionAction(id, { action: 'complete', final_earning: customEarn }, req);
        return sendRawTelegram(tg.token, chatId, `💰 <b>ĐÃ HOÀN TẤT ĐƠN #${submission.id}</b>\n👤 @${escapeHtml(meta.username)} vừa được cộng <b>+${formatVnd(meta.final_earning)}</b> vào ví!`);
      } catch (err) {
        return sendRawTelegram(tg.token, chatId, `⚠️ ${escapeHtml(err.message)}`);
      }
    }

    if (cmd === '/tuchoi') {
      const id = Number(args[0] || 0);
      if (!id) return sendRawTelegram(tg.token, chatId, 'Cú pháp: <code>/tuchoi [ID_đơn] [lý_do]</code>');
      const reason = args.slice(1).join(' ').trim() || 'Ảnh bằng chứng chưa đủ thông tin';
      try {
        await reviewSubmissionAction(id, { action: 'reject', admin_note: reason }, req);
        return sendRawTelegram(tg.token, chatId, `❌ Đã từ chối đơn <b>#${id}</b>.\nLý do: ${escapeHtml(reason)}`);
      } catch (err) {
        return sendRawTelegram(tg.token, chatId, `⚠️ ${escapeHtml(err.message)}`);
      }
    }

    if (cmd === '/rut') {
      if (args[0] && /^\d+$/.test(args[0])) {
        try {
          const wd = await processWithdrawalAction(Number(args[0]), { decision: 'approved' }, req);
          return sendRawTelegram(tg.token, chatId, `✅ Đã duyệt rút <b>#${wd.id}</b> (${formatVnd(wd.amount)} • @${escapeHtml(wd.username)}) và tự động bắn thông báo ẩn STK lên Group!`);
        } catch (err) {
          return sendRawTelegram(tg.token, chatId, `⚠️ ${escapeHtml(err.message)}`);
        }
      }
      return sendPendingWithdrawalsToAdmin(tg.token, chatId, state);
    }

    if (cmd === '/bank') {
      return sendPendingBanksToAdmin(tg.token, chatId, state);
    }

    if (cmd === '/gia') {
      if (args.length === 0) {
        const s = state.sync_settings || {};
        return sendRawTelegram(
          tg.token,
          chatId,
          `💰 <b>Cấu hình tăng giá chốt hiện tại:</b>\n• Chế độ: <code>${escapeHtml(s.price_markup_mode || 'both')}</code>\n• Tăng %: <b>+${s.price_percent || 0}%</b>\n• Cộng tiền: <b>+${formatVnd(s.price_offset || 0)}</b>\n\n👉 Để đổi nhanh: <code>/gia [%] [VNĐ]</code>\nVD: <code>/gia 2 20000</code> (tăng 2% + 20.000đ) hoặc <code>/gia 0 0</code> (về giá gốc)`
        );
      }
      const pct = Number(args[0] || 0);
      const fix = Number(args[1] || 0);
      if (Number.isNaN(pct) || Number.isNaN(fix)) {
        return sendRawTelegram(tg.token, chatId, '⚠️ Tham số không hợp lệ. VD: <code>/gia 2 20000</code>');
      }
      const { recalculateAllSyncedTaskPrices } = await import('./sync.js');
      const count = await mutateState((st) => {
        st.sync_settings.price_markup_mode = 'both';
        st.sync_settings.price_percent = Math.max(-50, Math.min(200, pct));
        st.sync_settings.price_offset = fix;
        return recalculateAllSyncedTaskPrices(st);
      });
      return sendRawTelegram(tg.token, chatId, `✅ Đã cập nhật giá chốt: <b>+${pct}%</b> và <b>+${formatVnd(fix)}</b>!\nĐã tự động tính lại giá cho <b>${count} kèo</b>.`);
    }

    if (cmd === '/thongbao') {
      const content = args.join(' ').trim();
      if (!content) return sendRawTelegram(tg.token, chatId, 'Cú pháp: <code>/thongbao [nội dung cần gửi vào Group]</code>');
      if (!tg.groupChatId) return sendRawTelegram(tg.token, chatId, '⚠️ Chưa cấu hình Group Chat ID trong Admin.');
      const res = await sendRawTelegram(tg.token, tg.groupChatId, `📢 <b>THÔNG BÁO TỪ ORDERX</b>\n━━━━━━━━━━━━━━━━━━\n${escapeHtml(content)}`);
      return sendRawTelegram(tg.token, chatId, res.ok ? '✅ Đã gửi thông báo lên Group thành công!' : `❌ Lỗi gửi Group: ${escapeHtml(res.description || 'Unknown')}`);
    }
  }

  return { ok: true };
}

async function sendPendingSubmissionsToAdmin(token, chatId, state) {
  const list = (state.submissions || [])
    .filter((s) => !s.is_deleted && (s.status === 'pending' || s.status === 'exported_for_review'))
    .sort((a, b) => b.id - a.id)
    .slice(0, 5);
  if (!list.length) {
    return sendRawTelegram(token, chatId, '✨ Hiện không có bài nộp nào đang chờ duyệt!');
  }
  for (const s of list) {
    const u = (state.users || []).find((x) => x.id === s.user_id) || {};
    const statusLabel = s.status === 'exported_for_review' ? '🚚 Đã báo giao (Chờ đối soát)' : (s.is_admin_approved ? '✅ Đã duyệt sơ bộ' : '⏳ Chờ duyệt mới');
    const kb = [];
    if (!s.is_admin_approved) {
      kb.push([
        { text: '✅ Duyệt sơ bộ', callback_data: `act:sub_ok:${s.id}` },
        { text: '💰 Hoàn tất & Cộng ví', callback_data: `act:sub_done:${s.id}` },
      ]);
    } else {
      kb.push([{ text: '💰 Hoàn tất & Cộng ví', callback_data: `act:sub_done:${s.id}` }]);
    }
    kb.push([{ text: '❌ Từ chối', callback_data: `act:sub_rej:${s.id}` }]);
    await sendRawTelegram(
      token,
      chatId,
      `📋 <b>ĐƠN #${s.id}</b> — ${statusLabel}\n` +
      `👤 <b>@${escapeHtml(u.username || 'user')}</b> | 🧾 <code>${escapeHtml(s.order_code)}</code>\n` +
      `🎯 ${escapeHtml(s.task_title_snapshot)}\n` +
      `💵 Mua: ${formatVnd(s.purchase_price)} / Chốt: ${formatVnd(s.target_price_snapshot)}\n` +
      `💰 Công dự kiến: <b>+${formatVnd(s.estimated_earning)}</b>`,
      { inline_keyboard: kb }
    );
  }
  return { ok: true };
}

async function sendPendingWithdrawalsToAdmin(token, chatId, state) {
  const list = (state.withdrawal_requests || [])
    .filter((w) => w.status === 'pending')
    .sort((a, b) => b.id - a.id)
    .slice(0, 5);
  if (!list.length) {
    return sendRawTelegram(token, chatId, '✨ Hiện không có yêu cầu rút tiền nào đang chờ xử lý!');
  }
  for (const w of list) {
    const u = (state.users || []).find((x) => x.id === w.user_id) || {};
    await sendRawTelegram(
      token,
      chatId,
      `💸 <b>LỆNH RÚT #${w.id}</b>\n` +
      `👤 Thành viên: <b>@${escapeHtml(u.username || 'user')}</b>\n` +
      `💵 Số tiền: <b>${formatVnd(w.amount)}</b>\n` +
      `🏦 Ngân hàng: <b>${escapeHtml(w.bank_name)}</b>\n` +
      `💳 STK: <code>${escapeHtml(w.bank_account_number)}</code>\n` +
      `👨‍💼 Chủ TK: <b>${escapeHtml(w.bank_account_holder_name)}</b>`,
      {
        inline_keyboard: [[
          { text: '✅ Đã CK (Duyệt & Báo Group)', callback_data: `act:wd_ok:${w.id}` },
          { text: '❌ Từ chối & Hoàn ví', callback_data: `act:wd_rej:${w.id}` },
        ]],
      }
    );
  }
  return { ok: true };
}

async function sendPendingBanksToAdmin(token, chatId, state) {
  const list = (state.payment_info_requests || [])
    .filter((r) => r.status === 'pending')
    .sort((a, b) => b.id - a.id)
    .slice(0, 5);
  if (!list.length) {
    return sendRawTelegram(token, chatId, '✨ Hiện không có yêu cầu đổi ngân hàng nào chờ duyệt!');
  }
  for (const r of list) {
    const u = (state.users || []).find((x) => x.id === r.user_id) || {};
    await sendRawTelegram(
      token,
      chatId,
      `🏦 <b>DUYỆT NGÂN HÀNG #${r.id}</b>\n` +
      `👤 @<b>${escapeHtml(u.username || 'user')}</b>\n` +
      `🏛 ${escapeHtml(r.requested_bank_name)}\n` +
      `💳 <code>${escapeHtml(r.requested_account_number)}</code>\n` +
      `👨‍💼 ${escapeHtml(r.requested_account_holder_name)} (${escapeHtml(r.requested_bank_branch)})`,
      {
        inline_keyboard: [[
          { text: '✅ Duyệt NH', callback_data: `act:bk_ok:${r.id}` },
          { text: '❌ Từ chối', callback_data: `act:bk_rej:${r.id}` },
        ]],
      }
    );
  }
  return { ok: true };
}
