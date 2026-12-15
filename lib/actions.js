// Shared Atomic Business Actions — Reads Dynamic System Settings & Emits Realtime WS/SSE Events!
import { getSystemSettings, mutateState, nextId, nowIso } from './store.js';
import { emitRealtime } from './realtime.js';

export function calcDaysActive(createdAt) {
  const ts = Date.parse(String(createdAt || '').replace(' ', 'T') + '+07:00');
  if (Number.isNaN(ts)) return 1;
  return Math.max(1, Math.floor((Date.now() - ts) / 86400000) + 1);
}

export function addNotification(state, userId, title, body, type = 'info', link = '') {
  const item = {
    id: nextId(state, 'notifications'),
    user_id: Number(userId),
    title,
    body,
    type,
    link,
    is_read: false,
    created_at: nowIso(),
  };
  state.notifications.unshift(item);
  if (state.notifications.length > 600) state.notifications = state.notifications.slice(0, 600);
  emitRealtime(state, {
    type: 'notification_new',
    scope: `user:${userId}`,
    payload: { notification: item },
  });
  return item;
}

export function evaluateRankUpgrade(state, user) {
  if (!user || user.rank === 'team_leader' || user.role === 'team_leader') return null;
  const cfg = getSystemSettings(state);
  const orders = Number(user.completed_tasks_count || 0);
  const days = calcDaysActive(user.created_at);
  let target = 'none';
  if (orders >= cfg.rank_diamond_orders && days >= cfg.rank_diamond_days) target = 'diamond';
  else if (orders >= cfg.rank_gold_orders && days >= cfg.rank_gold_days) target = 'gold';
  else if (orders >= cfg.rank_silver_orders && days >= cfg.rank_silver_days) target = 'silver';
  const order = { none: 0, silver: 1, gold: 2, diamond: 3 };
  if ((order[target] || 0) > (order[user.rank] || 0)) {
    user.rank = target;
    addNotification(state, user.id, `Thăng hạng ${target.toUpperCase()}`, 'Tài khoản OrderX của bạn vừa đạt mốc nâng hạng mới.', 'success', '/profile');
    emitRealtime(state, { type: 'profile_updated', scope: `user:${user.id}`, payload: { rank: target } });
    return target;
  }
  return null;
}

export async function reviewSubmissionAction(submissionId, { action, final_earning = null, admin_note = '', can_resubmit = true } = {}, req = null) {
  const id = Number(submissionId);
  let resultMeta = null;
  let tgSyncSnapshot = null;
  let msgsToDelete = [];

  const sub = await mutateState((st) => {
    const cfg = getSystemSettings(st);
    const s = st.submissions.find((x) => Number(x.id) === id && !x.is_deleted);
    if (!s) throw new Error(`Không tìm thấy bài nộp #${id}`);
    const u = st.users.find((x) => Number(x.id) === Number(s.user_id));

    if (action === 'approve') {
      if (s.status === 'completed') throw new Error('Bài nộp đã hoàn thành trước đó');
      s.is_admin_approved = true;
      s.status = 'pending';
      s.admin_note = String(admin_note || 'Đã duyệt thông tin đơn hàng');
      s.admin_reviewed_at = nowIso();
      addNotification(st, s.user_id, 'Đơn hàng đã được duyệt', `Đơn #${s.order_code} đã duyệt. Vui lòng cập nhật mã vận đơn và báo giao khi kho nhận.`, 'info', '/history');
      resultMeta = { username: u?.username || 'user', action, final_earning: 0 };
    } else if (action === 'complete') {
      if (s.status === 'completed') throw new Error('Bài nộp đã hoàn thành trước đó');
      const earn = final_earning != null && final_earning !== '' ? Number(final_earning) : Number(s.estimated_earning || 0);
      const grossSnap = s.gross_earning != null ? Number(s.gross_earning) : (Number(s.target_price_snapshot || 0) - Number(s.purchase_price || 0) + Number(s.bonus_snapshot || 0));
      const markupDiff = s.base_target_price_snapshot != null
        ? (Number(s.base_target_price_snapshot) - Number(s.target_price_snapshot || 0))
        : 0;
      const computedProfit = Math.max(0, (grossSnap - earn) + markupDiff);
      s.status = 'completed';
      s.is_admin_approved = true;
      s.final_earning = earn;
      s.final_admin_profit = computedProfit;
      s.admin_note = String(admin_note || 'Đã đối soát hoàn thành và cộng công');
      s.admin_reviewed_at = nowIso();

      if (u) {
        u.balance = Number(u.balance || 0) + earn;
        u.total_task_earnings = Number(u.total_task_earnings || 0) + earn;
        u.completed_tasks_count = Number(u.completed_tasks_count || 0) + 1;
        st.income_transactions.push({
          id: nextId(st, 'income'),
          user_id: u.id,
          type: 'TASK_COMPLETION_REWARD',
          amount: earn,
          description: `Hoàn thành nhiệm vụ: ${s.task_title_snapshot} (Đơn #${s.order_code})`,
          related_submission_id: s.id,
          from_user_id: null,
          status: 'completed',
          created_at: nowIso(),
        });
        addNotification(st, u.id, 'Đối soát hoàn thành', `Đã cộng +${Math.round(earn).toLocaleString('vi-VN')} ₫ từ "${s.task_title_snapshot}".`, 'success', '/withdrawals');
        emitRealtime(st, {
          type: 'balance_updated',
          scope: `user:${u.id}`,
          payload: { balance: u.balance, delta: earn, reason: `Hoàn thành đơn #${s.order_code}` },
        });

        // Referral bonuses using dynamic admin settings
        if (u.referred_by_id) {
          const ref = st.users.find((x) => Number(x.id) === Number(u.referred_by_id));
          if (ref) {
            let refDelta = 0;
            if (!u.referral_activated && cfg.referral_activation_bonus > 0) {
              u.referral_activated = 1;
              ref.balance = Number(ref.balance || 0) + cfg.referral_activation_bonus;
              ref.total_referral_bonuses = Number(ref.total_referral_bonuses || 0) + cfg.referral_activation_bonus;
              refDelta += cfg.referral_activation_bonus;
              st.income_transactions.push({
                id: nextId(st, 'income'),
                user_id: ref.id,
                type: 'REFERRAL_ACTIVATION_BONUS',
                amount: cfg.referral_activation_bonus,
                description: `Thưởng kích hoạt thành viên ${u.username} hoàn thành đơn đầu`,
                related_submission_id: s.id,
                from_user_id: u.id,
                status: 'completed',
                created_at: nowIso(),
              });
            }
            const comm = Math.round(Math.max(0, earn) * (cfg.referral_commission_percent / 100));
            if (comm > 0) {
              ref.balance = Number(ref.balance || 0) + comm;
              ref.total_referral_bonuses = Number(ref.total_referral_bonuses || 0) + comm;
              refDelta += comm;
              st.income_transactions.push({
                id: nextId(st, 'income'),
                user_id: ref.id,
                type: 'REFERRAL_COMMISSION',
                amount: comm,
                description: `Hoa hồng ${cfg.referral_commission_percent}% từ ${u.username} — ${s.task_title_snapshot}`,
                related_submission_id: s.id,
                from_user_id: u.id,
                status: 'completed',
                created_at: nowIso(),
              });
            }
            if (refDelta > 0) {
              emitRealtime(st, {
                type: 'balance_updated',
                scope: `user:${ref.id}`,
                payload: { balance: ref.balance, delta: refDelta, reason: `Hoa hồng giới thiệu từ ${u.username}` },
              });
            }
          }
        }
        evaluateRankUpgrade(st, u);
      }
      resultMeta = { username: u?.username || 'user', action, final_earning: earn };
    } else if (action === 'reject') {
      if (s.status === 'completed') throw new Error('Không thể từ chối bài đã hoàn thành');
      s.status = 'rejected';
      s.is_admin_approved = false;
      s.can_resubmit = can_resubmit !== false;
      s.admin_note = String(admin_note || 'Ảnh bằng chứng chưa hợp lệ');
      s.admin_reviewed_at = nowIso();
      addNotification(st, s.user_id, 'Bài nộp chưa đạt', `Đơn #${s.order_code}: ${s.admin_note}`, 'warning', '/history');
      resultMeta = { username: u?.username || 'user', action, final_earning: 0 };
    } else {
      throw new Error('Hành động duyệt không hợp lệ');
    }

    if (Array.isArray(s.tg_admin_messages) && s.tg_admin_messages.length > 0) {
      msgsToDelete = [...s.tg_admin_messages];
      s.tg_admin_messages = [];
      tgSyncSnapshot = { sync_settings: st.sync_settings };
    }

    emitRealtime(st, { type: 'submission_updated', scope: `user:${s.user_id}`, payload: { submission: s } });
    emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'submissions', id: s.id } });
    return s;
  });

  if (tgSyncSnapshot && msgsToDelete.length > 0) {
    const { deleteTrackedTelegramMessages } = await import('./telegram.js');
    await deleteTrackedTelegramMessages(tgSyncSnapshot, msgsToDelete).catch(() => {});
  }

  return { submission: sub, meta: resultMeta };
}

export async function processWithdrawalAction(withdrawalId, { decision, admin_notes = '' } = {}, req = null) {
  const id = Number(withdrawalId);
  let tgState = null;
  let approvedPayload = null;
  let msgsToDelete = [];

  const wd = await mutateState((st) => {
    const w = st.withdrawal_requests.find((x) => Number(x.id) === id);
    if (!w || w.status !== 'pending') throw new Error(`Yêu cầu rút #${id} không tồn tại hoặc đã được xử lý`);
    const u = st.users.find((x) => Number(x.id) === Number(w.user_id));

    if (decision === 'approved') {
      w.status = 'approved';
      w.admin_notes = String(admin_notes || 'Đã chuyển khoản thành công');
      w.processed_at = nowIso();
      addNotification(
        st,
        w.user_id,
        'Đã chuyển khoản rút tiền',
        `Đã chuyển ${Math.round(Number(w.net_amount ?? w.amount)).toLocaleString('vi-VN')} ₫ về ${w.bank_name}.`,
        'success',
        '/withdrawals'
      );
      tgState = { sync_settings: st.sync_settings };
      approvedPayload = {
        request_id: w.id,
        username: u?.username || 'member',
        amount: Number(w.net_amount ?? w.amount ?? 0),
        bank_name: w.bank_name || '',
        bank_account_number: w.bank_account_number || '',
        bank_account_holder_name: w.bank_account_holder_name || '',
        processed_at: w.processed_at,
      };
    } else if (decision === 'rejected') {
      w.status = 'rejected';
      w.admin_notes = String(admin_notes || 'Từ chối và đã hoàn số dư về ví');
      w.processed_at = nowIso();
      if (u) {
        u.balance = Number(u.balance || 0) + Number(w.amount || 0);
        emitRealtime(st, {
          type: 'balance_updated',
          scope: `user:${u.id}`,
          payload: { balance: u.balance, delta: Number(w.amount || 0), reason: `Hoàn tiền lệnh rút #${w.id}` },
        });
      }
      addNotification(st, w.user_id, 'Yêu cầu rút tiền đã hoàn về ví', w.admin_notes, 'warning', '/withdrawals');
    } else {
      throw new Error('Quyết định xử lý rút tiền không hợp lệ');
    }

    if (Array.isArray(w.tg_admin_messages) && w.tg_admin_messages.length > 0) {
      msgsToDelete = [...w.tg_admin_messages];
      w.tg_admin_messages = [];
      if (!tgState) tgState = { sync_settings: st.sync_settings };
    }

    emitRealtime(st, { type: 'withdrawal_updated', scope: `user:${w.user_id}`, payload: { withdrawal: w } });
    emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'withdrawals', id: w.id } });
    return { ...w, username: u?.username || 'member' };
  });

  if (tgState) {
    const { deleteTrackedTelegramMessages, dispatchTelegramEvent } = await import('./telegram.js');
    if (msgsToDelete.length > 0) {
      await deleteTrackedTelegramMessages(tgState, msgsToDelete).catch(() => {});
    }
    if (approvedPayload) {
      await dispatchTelegramEvent(tgState, 'withdrawal_approved_group', approvedPayload, req, false).catch(() => {});
    }
  }

  return wd;
}

export async function processBankRequestAction(requestId, { decision, admin_notes = '' } = {}) {
  const id = Number(requestId);
  let tgState = null;
  let msgsToDelete = [];

  const result = await mutateState((st) => {
    const r = st.payment_info_requests.find((x) => Number(x.id) === id);
    if (!r || r.status !== 'pending') throw new Error(`Yêu cầu đổi ngân hàng #${id} không tồn tại hoặc đã được xử lý`);
    const u = st.users.find((x) => Number(x.id) === Number(r.user_id));

    if (decision === 'approved') {
      r.status = 'approved';
      r.admin_notes = String(admin_notes || 'Đã xác minh và cập nhật ngân hàng');
      r.processed_at = nowIso();
      if (u) {
        u.bank_name = r.requested_bank_name;
        u.bank_account_number = r.requested_account_number;
        u.bank_account_holder_name = r.requested_account_holder_name;
        u.bank_branch = r.requested_bank_branch;
      }
      addNotification(st, r.user_id, 'Ngân hàng đã được xác minh', 'Bạn có thể tạo lệnh rút tiền ngay bây giờ.', 'success', '/withdrawals');
    } else {
      r.status = 'rejected';
      r.admin_notes = String(admin_notes || 'Thông tin ngân hàng chưa khớp');
      r.processed_at = nowIso();
      addNotification(st, r.user_id, 'Yêu cầu đổi ngân hàng chưa đạt', r.admin_notes, 'warning', '/profile/bank-info');
    }

    if (Array.isArray(r.tg_admin_messages) && r.tg_admin_messages.length > 0) {
      msgsToDelete = [...r.tg_admin_messages];
      r.tg_admin_messages = [];
      tgState = { sync_settings: st.sync_settings };
    }

    emitRealtime(st, { type: 'bank_updated', scope: `user:${r.user_id}`, payload: { request: r } });
    emitRealtime(st, { type: 'admin_refresh', scope: 'admin', payload: { entity: 'banks', id: r.id } });
    return { ...r, username: u?.username || 'member' };
  });

  if (tgState && msgsToDelete.length > 0) {
    const { deleteTrackedTelegramMessages } = await import('./telegram.js');
    await deleteTrackedTelegramMessages(tgState, msgsToDelete).catch(() => {});
  }

  return result;
}
