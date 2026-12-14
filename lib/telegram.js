// OrderX DB-Driven Telegram Bot — Configured 100% inside /admin (Zero Redeploy Needed!)
import { decryptSecret } from './crypto.js';
import { readState } from './store.js';

export function escapeHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function formatVnd(val) {
  return Math.round(Number(val || 0)).toLocaleString('vi-VN') + ' ₫';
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
    tg_notify_banks: Boolean(s.tg_notify_banks ?? true),
    tg_notify_support: Boolean(s.tg_notify_support ?? true),
  };
}

export async function fetchBotInfo(token) {
  if (!token) throw new Error('Chưa nhập Bot Token Telegram');
  const res = await fetch(`https://api.telegram.org/bot${token}/getMe`);
  const data = await res.json().catch(() => ({ ok: false }));
  if (!data.ok || !data.result) {
    throw new Error(data.description || 'Bot Token không hợp lệ');
  }
  return data.result;
}

export async function registerBotWebhook(token, webhookUrl) {
  if (!token) throw new Error('Vui lòng nhập và lưu Telegram Bot Token trước khi kích hoạt Webhook');
  if (!webhookUrl.startsWith('https://')) {
    throw new Error('Telegram yêu cầu HTTPS công khai (khi deploy lên Vercel sẽ tự động có https:// để kích hoạt Webhook 1 chạm!)');
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: webhookUrl, allowed_updates: ['message', 'callback_query'] }),
  });
  const data = await res.json().catch(() => ({ ok: false }));
  if (!data.ok) throw new Error(data.description || 'Không thể đăng ký Webhook Telegram');
  return data;
}

export async function sendRawTelegram(token, chatId, text, replyMarkup = null) {
  if (!token || !chatId) return { ok: false, skipped: true, reason: 'Chưa cấu hình Bot Token hoặc Group Chat ID trong Admin' };
  const payload = { chat_id: String(chatId), text, parse_mode: 'HTML', disable_web_page_preview: true };
  if (replyMarkup) payload.reply_markup = replyMarkup;
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return await res.json().catch(() => ({ ok: false }));
}

export function buildAlertTemplate(event, data = {}, webOrigin = 'https://orderx.vercel.app') {
  const vnTime = new Date().toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const isHttps = webOrigin.startsWith('https://');
  const btn = (text, path) => (isHttps ? { inline_keyboard: [[{ text, url: `${webOrigin}${path}` }]] } : null);

  switch (event) {
    case 'new_tasks': {
      const tasks = Array.isArray(data.tasks) ? data.tasks : [];
      const lines = tasks.slice(0, 6).map((t, i) =>
        `${i + 1}. <b>${escapeHtml(t.title)}</b>\n` +
        `   🏷 Sàn: <code>${escapeHtml(String(t.platform || 'TMĐT').toUpperCase())}</code> | 🎯 Chốt: <b>${formatVnd(t.effective_target_price)}</b>\n` +
        `   💰 Công: <b>${formatVnd(t.earning_min)} – ${formatVnd(t.earning_max)}</b> | 📦 Còn: <b>${t.remaining_submissions ?? '∞'} slot</b>`
      );
      return {
        targets: 'group',
        text: `🔥 <b>[ORDERX REALTIME] CÓ ${tasks.length} KÈO SĂN SALE MỚI!</b>\n\n${lines.join('\n\n')}\n\n⚡ Nhanh tay vào nhận kèo trước khi hết slot!`,
        markup: btn('🚀 Nhận kèo ngay trên OrderX', '/tasks'),
      };
    }

    case 'new_submission':
      return {
        targets: 'both',
        text:
          `📦 <b>[ORDERX REALTIME] CÓ ĐƠN HÀNG MỚI NỘP!</b>\n\n` +
          `👤 Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `🎯 Nhiệm vụ: <b>${escapeHtml(data.task_title)}</b>\n` +
          `🧾 Mã đơn: <code>${escapeHtml(data.order_code)}</code>\n` +
          `💵 Giá mua: <b>${formatVnd(data.purchase_price)}</b> | Giá chốt: <b>${formatVnd(data.target_price)}</b>\n` +
          `💰 Công dự kiến: <b>+${formatVnd(data.estimated_earning)}</b>\n` +
          `🕒 Lúc: <code>${vnTime}</code>`,
        markup: btn('✅ Duyệt đơn ngay trên OrderX', '/admin'),
      };

    case 'delivery_confirmed':
      return {
        targets: 'both',
        text:
          `🚚 <b>[ORDERX] THÀNH VIÊN VỪA BÁO ĐÃ GIAO HÀNG</b>\n\n` +
          `👤 Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `📦 Đơn #${escapeHtml(data.submission_id)} — <code>${escapeHtml(data.order_code)}</code>\n` +
          `📅 Ngày giao: <b>${escapeHtml(data.delivery_date)}</b> ${data.shipper_name ? `(${escapeHtml(data.shipper_name)})` : ''}`,
        markup: btn('📋 Mở đối soát trên OrderX', '/admin'),
      };

    case 'submission_completed':
      return {
        targets: 'group',
        text:
          `✅ <b>[ORDERX] ĐỐI SOÁT HOÀN THÀNH & ĐÃ CỘNG CÔNG</b>\n\n` +
          `👤 Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `🎯 Nhiệm vụ: <b>${escapeHtml(data.task_title)}</b>\n` +
          `💰 Đã cộng ví: <b>+${formatVnd(data.final_earning)}</b>`,
        markup: null,
      };

    case 'new_withdrawal':
      return {
        targets: 'admin_or_group',
        text:
          `💸 <b>YÊU CẦU RÚT TIỀN MỚI (#${escapeHtml(data.request_id)})</b>\n\n` +
          `👤 Thành viên: <b>@${escapeHtml(data.username)}</b>\n` +
          `💰 Số tiền: <b>${formatVnd(data.amount)}</b>\n` +
          `🏦 Ngân hàng: <b>${escapeHtml(data.bank_name)}</b> — <code>${escapeHtml(data.bank_account_number)}</code>\n` +
          `👨‍💼 Chủ TK: <b>${escapeHtml(data.bank_account_holder_name)}</b>`,
        markup: btn('💳 Xử lý rút tiền', '/admin'),
      };

    case 'new_bank_request':
      return {
        targets: 'admin_or_group',
        text:
          `🏦 <b>YÊU CẦU DUYỆT NGÂN HÀNG</b>\n\n` +
          `👤 @<b>${escapeHtml(data.username)}</b>\n` +
          `🏛 ${escapeHtml(data.bank_name)} — <code>${escapeHtml(data.account_number)}</code> (${escapeHtml(data.holder_name)})`,
        markup: btn('🔍 Duyệt trong Admin', '/admin'),
      };

    case 'support_message':
      return {
        targets: 'admin_or_group',
        text:
          `💬 <b>TIN NHẮN HỖ TRỢ MỚI</b>\n\n` +
          `👤 @<b>${escapeHtml(data.username)}</b>: ${escapeHtml(data.message || '[Ảnh đính kèm]')}`,
        markup: btn('💬 Trả lời khách hàng', '/admin'),
      };

    case 'new_user':
      return {
        targets: 'admin_or_group',
        text: `🎉 <b>THÀNH VIÊN MỚI ĐĂNG KÝ ORDERX</b>\n👤 @<b>${escapeHtml(data.username)}</b> (${escapeHtml(data.role)}) • Zalo: <code>${escapeHtml(data.zalo_phone || '—')}</code>`,
        markup: null,
      };

    default:
      return {
        targets: 'both',
        text: `🔔 <b>ORDERX BOT TELEGRAM KẾT NỐI THÀNH CÔNG!</b>\n\n${escapeHtml(data.message || 'Bot đã sẵn sàng gửi thông báo đơn hàng mới & kèo săn sale realtime lên Group!')}`,
        markup: btn('🌐 Mở Website OrderX', '/tasks'),
      };
  }
}

export async function dispatchTelegramEvent(state, event, data, req = null, throwOnError = false) {
  const tg = getTelegramConfig(state.sync_settings);
  if (event !== 'test' && !tg.enabled) return { ok: false, skipped: true };

  const gateMap = {
    new_tasks: 'tg_notify_tasks',
    new_submission: 'tg_notify_submissions',
    delivery_confirmed: 'tg_notify_submissions',
    submission_completed: 'tg_notify_submissions',
    new_withdrawal: 'tg_notify_withdrawals',
    new_bank_request: 'tg_notify_banks',
    support_message: 'tg_notify_support',
  };
  if (gateMap[event] && !tg[gateMap[event]]) return { ok: false, skipped: true };

  if (!tg.token) {
    if (throwOnError) throw new Error('Chưa nhập Telegram Bot Token trong Admin → Cấu hình Bot Telegram');
    return { ok: false, skipped: true };
  }

  const origin = getPublicOrigin(req);
  const built = buildAlertTemplate(event, data, origin);
  const recipients = new Set();

  if (built.targets === 'group') {
    if (tg.groupChatId) recipients.add(tg.groupChatId);
    else if (tg.adminChatId) recipients.add(tg.adminChatId);
  } else if (built.targets === 'admin_or_group') {
    if (tg.adminChatId) recipients.add(tg.adminChatId);
    else if (tg.groupChatId) recipients.add(tg.groupChatId);
  } else {
    if (tg.groupChatId) recipients.add(tg.groupChatId);
    if (tg.adminChatId) recipients.add(tg.adminChatId);
  }

  if (recipients.size === 0) {
    if (throwOnError) throw new Error('Chưa nhập Group Chat ID (hoặc Admin Chat ID) trong Admin → Cấu hình Bot Telegram');
    return { ok: false, skipped: true };
  }

  let lastRes = { ok: false };
  for (const chatId of recipients) {
    try {
      lastRes = await sendRawTelegram(tg.token, chatId, built.text, built.markup);
    } catch (err) {
      if (throwOnError) throw err;
    }
  }
  if (throwOnError && !lastRes.ok) {
    throw new Error(lastRes.description || 'Telegram từ chối gửi tin nhắn — hãy kiểm tra Bot Token và đảm bảo Bot đã được thêm vào Group!');
  }
  return lastRes;
}

export async function handleTelegramWebhook(update, req) {
  const state = await readState();
  const tg = getTelegramConfig(state.sync_settings);
  if (!tg.token) return { ok: true, ignored: true };

  const msg = update?.message || update?.callback_query?.message;
  const chatId = msg?.chat?.id;
  if (!chatId) return { ok: true };

  const rawText = (update?.message?.text || update?.callback_query?.data || '').trim();
  const cmd = rawText.split(/\s+/)[0].toLowerCase().replace(/@.+$/, '');
  const origin = getPublicOrigin(req);
  const isHttps = origin.startsWith('https://');

  if (cmd === '/start' || cmd === '/help') {
    const kb = [
      [{ text: '🔥 Xem kèo Live ngay', callback_data: '/keo' }, { text: '📊 Trạng thái', callback_data: '/status' }],
    ];
    if (isHttps) kb.push([{ text: '🌐 Mở Website OrderX', url: `${origin}/tasks` }]);
    return await sendRawTelegram(
      tg.token,
      chatId,
      `👋 <b>Chào mừng đến với Bot OrderX!</b>\n\n` +
      `Bot tự động báo <b>kèo săn sale mới</b> và <b>đơn hàng mới nộp realtime</b> lên Group của bạn.\n\n` +
      `📌 <b>Danh sách lệnh:</b>\n` +
      `• /keo — Xem tất cả kèo đang mở live (kèm giá chốt OrderX)\n` +
      `• /status — Trạng thái đồng bộ ThoSanSale & thống kê\n` +
      `• /chatid — Lấy mã Group/Chat ID để dán vào Admin OrderX`,
      { inline_keyboard: kb }
    );
  }

  if (cmd === '/chatid') {
    return await sendRawTelegram(
      tg.token,
      chatId,
      `🆔 <b>Chat ID của cuộc trò chuyện / Group này:</b>\n<code>${chatId}</code>\n\nHãy copy mã trên và dán vào ô <b>Group Chat ID</b> trong trang Admin OrderX → bấm <b>Lưu</b>!`
    );
  }

  if (cmd === '/status') {
    const active = (state.tasks || []).filter((t) => t.status === 'active');
    const live = active.filter((t) => t.external_source === 'thosansale');
    const s = state.sync_settings || {};
    return await sendRawTelegram(
      tg.token,
      chatId,
      `✅ <b>ORDERX SYSTEM STATUS</b>\n\n` +
      `👤 Tài khoản Sync: <b>${escapeHtml(s.connected_account || 'Chưa cấu hình')}</b>\n` +
      `🔥 Nhiệm vụ đang mở: <b>${active.length} kèo</b> (${live.length} kèo Live Sync)\n` +
      `💰 Tăng giá chốt: <b>+${s.price_percent || 0}% / +${formatVnd(s.price_offset || 0)}</b>\n` +
      `🕒 Sync gần nhất: <code>${escapeHtml(s.last_sync_at || 'Chưa chạy')}</code>`
    );
  }

  if (cmd === '/keo' || cmd === '/tasks') {
    const active = (state.tasks || []).filter((t) => t.status === 'active' && (t.external_source !== 'demo' || !(state.tasks || []).some((x) => x.external_source === 'thosansale' && x.status === 'active')));
    if (active.length === 0) {
      return await sendRawTelegram(tg.token, chatId, '😴 Hiện đang hết kèo mới. Bot sẽ báo ngay khi có kèo!');
    }
    const list = active.slice(0, 10).map((t, i) =>
      `${i + 1}. <b>${escapeHtml(t.title)}</b>\n` +
      `   🏷 <code>${escapeHtml(String(t.platform || '').toUpperCase())}</code> | 🎯 Chốt: <b>${formatVnd(t.local_price_override ?? t.effective_target_price)}</b> | 💰 Công: <b>${formatVnd(t.earning_min)}–${formatVnd(t.earning_max)}</b> | 📦 Còn: <b>${t.remaining_submissions ?? '∞'}</b>`
    ).join('\n\n');
    const markup = isHttps ? { inline_keyboard: [[{ text: '🚀 Vào nhận kèo trên OrderX', url: `${origin}/tasks` }]] } : null;
    return await sendRawTelegram(tg.token, chatId, `🔥 <b>DANH SÁCH ${active.length} KÈO ĐANG MỞ LIVE</b>\n\n${list}`, markup);
  }

  return { ok: true };
}
