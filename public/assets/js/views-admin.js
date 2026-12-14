// Admin Control Center — 100% Admin-Configured Telegram Bot (1-Click Webhook), ThoSanSale Sync, %/VND Price Markup & Approvals
import { ICONS, OX } from './core.js';

export async function renderAdmin(root) {
  if (OX.user?.role !== 'admin') return OX.go('/tasks');

  const html = `
    <div class="promo-banner" style="padding:22px 26px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap">
        <div>
          <div style="display:flex;gap:7px;align-items:center;margin-bottom:6px;flex-wrap:wrap">
            <span class="badge badge-primary">${ICONS.vercel(11)} VERCEL FULL-STACK</span>
            <span class="badge badge-sky">${ICONS.telegram(13)} ADMIN BOT CONFIG</span>
            <span id="adm-storage-badge" class="badge badge-slate">DB...</span>
          </div>
          <h1 class="page-title" style="font-size:1.5rem">OrderX Admin — Sync, Giá Chốt & Bot Telegram</h1>
          <p class="page-subtitle" style="margin:3px 0 0">Cấu hình trực tiếp tài khoản ThoSanSale, tăng giá chốt % / VNĐ và bật Bot Telegram báo đơn Group realtime ngay tại đây.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button id="a-sync-q" class="btn btn-emerald btn-sm">⚡ Đồng bộ ngay</button>
          <button id="a-new-t" class="btn btn-primary btn-sm">+ Tạo nhiệm vụ</button>
          <button id="a-bcast" class="btn btn-secondary btn-sm">Phát thông báo</button>
        </div>
      </div>
    </div>

    <div id="a-db-tip" style="display:none;padding:12px 15px;border-radius:14px;background:#eff6ff;border:1px solid #bfdbfe;margin-bottom:16px;font-size:.83rem;color:#1e40af">
      <strong>Mẹo lưu dữ liệu vĩnh viễn trên Vercel:</strong> Hiện đang dùng bộ nhớ tạm <code>/tmp</code>. Trên Vercel Dashboard → tab <strong>Storage</strong> → chọn <strong>Create Neon Postgres</strong> (miễn phí, 1 click) → Vercel tự gắn biến <code>DATABASE_URL</code>, OrderX tự động chuyển sang PostgreSQL vĩnh viễn!
    </div>

    <div class="kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
      <div class="kpi-card emerald"><span class="kpi-label">Kèo Live / Tổng</span><span id="ak-tasks" class="kpi-value mono">0 / 0</span></div>
      <div class="kpi-card"><span class="kpi-label">Bài nộp chờ duyệt</span><span id="ak-subs" class="kpi-value mono text-amber">0</span></div>
      <div class="kpi-card"><span class="kpi-label">Rút tiền chờ xử lý</span><span id="ak-wd" class="kpi-value mono text-rose">0</span></div>
      <div class="kpi-card"><span class="kpi-label">Tổng thưởng đã trả</span><span id="ak-paid" class="kpi-value mono text-emerald">0 ₫</span></div>
      <div class="kpi-card"><span class="kpi-label">Tổng thành viên</span><span id="ak-users" class="kpi-value mono">0</span></div>
    </div>

    <div class="card">
      <div class="tabs-bar" id="adm-tabs">
        <button class="tab-btn active" data-at="sync">⚡ Sync, Giá Chốt & Bot Telegram</button>
        <button class="tab-btn" data-at="submissions">Duyệt bài <span class="tab-count" id="ac-sub">0</span></button>
        <button class="tab-btn" data-at="tasks">Quản lý Nhiệm vụ</button>
        <button class="tab-btn" data-at="withdrawals">Rút tiền <span class="tab-count" id="ac-wd">0</span></button>
        <button class="tab-btn" data-at="banks">Ngân hàng <span class="tab-count" id="ac-bk">0</span></button>
        <button class="tab-btn" data-at="users">Thành viên</button>
        <button class="tab-btn" data-at="support">Hỗ trợ Chat <span class="tab-count" id="ac-ch">0</span></button>
      </div>

      <!-- TAB 1: SYNC + PRICE MARKUP + ADMIN-CONFIGURED TELEGRAM BOT -->
      <div id="ap-sync">
        <div class="grid-split">
          <div>
            <div style="padding:14px 16px;border-radius:15px;background:#f0f9ff;border:1px solid #bae6fd;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:10px">
                <span id="as-dot" class="pulse-dot warn"></span>
                <div><div id="as-head" style="font-weight:800;font-size:.94rem">Đang tải...</div><div id="as-sub" class="text-secondary" style="font-size:.79rem"></div></div>
              </div>
              <span id="as-acc" class="badge badge-slate">Chưa nối</span>
            </div>

            <form id="f-sync">
              <!-- 1. ThoSanSale Account Config -->
              <div style="padding:15px;border-radius:15px;background:#f8fbff;border:1px solid #bfdbfe;margin-bottom:15px">
                <div style="font-weight:800;font-size:.89rem;color:#1d4ed8;margin-bottom:11px">1. Đồng bộ nhiệm vụ Realtime từ ThoSanSale</div>
                <div class="grid-2">
                  <div class="form-group"><label class="form-label">API Base URL</label><input class="form-input mono" id="s-base" value="https://api.thosansale.com/api"></div>
                  <div class="form-group"><label class="form-label">Phương thức đăng nhập</label><select class="form-select" id="s-mode"><option value="credentials">Tài khoản & Mật khẩu</option><option value="token">Refresh / Access Token</option></select></div>
                </div>
                <div id="s-cred-box" class="grid-2">
                  <div class="form-group" style="margin-bottom:0"><label class="form-label">Username / Email / SĐT</label><input class="form-input" id="s-user" placeholder="VD: nhan3108"></div>
                  <div class="form-group" style="margin-bottom:0"><label class="form-label">Mật khẩu ThoSanSale</label><input class="form-input" type="password" id="s-pass" placeholder="Mã hóa AES-256-GCM"></div>
                </div>
                <div id="s-tok-box" style="display:none">
                  <div class="form-group"><label class="form-label">Refresh Token</label><textarea class="form-textarea mono" id="s-ref" style="min-height:56px;font-size:.77rem"></textarea></div>
                  <div class="form-group" style="margin-bottom:0"><label class="form-label">Access Token (tùy chọn)</label><input class="form-input mono" id="s-acc-t"></div>
                </div>
              </div>

              <!-- 2. % / VND Target Price Markup Engine -->
              <div style="padding:15px;border-radius:15px;background:#ecfdf5;border:1px solid #a7f3d0;margin-bottom:15px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
                  <strong style="font-size:.89rem;color:#065f46">2. Tăng Giá Chốt Đơn Cao Hơn ThoSanSale (% & VNĐ)</strong>
                  <span class="badge badge-emerald">Áp dụng tức thì</span>
                </div>
                <div class="grid-2">
                  <div class="form-group"><label class="form-label">Chế độ tính giá chốt</label><select class="form-select" id="s-mmode"><option value="both">Kết hợp cả % và VNĐ</option><option value="percent">Chỉ tăng theo %</option><option value="fixed">Chỉ cộng tiền cố định VNĐ</option></select></div>
                  <div class="form-group"><label class="form-label">Làm tròn giá chốt</label><select class="form-select" id="s-round"><option value="1000">Làm tròn 1.000 ₫</option><option value="5000">Làm tròn 5.000 ₫</option><option value="10000">Làm tròn 10.000 ₫</option><option value="500">Làm tròn 500 ₫</option><option value="0">Không làm tròn</option></select></div>
                </div>
                <div class="grid-2">
                  <div class="form-group" id="w-pct"><label class="form-label">Tăng thêm (%)</label><div class="input-group"><input class="form-input mono has-suffix" type="number" id="s-pct" value="0" step="0.1"><span class="input-suffix">%</span></div></div>
                  <div class="form-group" id="w-fix"><label class="form-label">Cộng thêm cố định (VNĐ)</label><div class="input-group"><input class="form-input mono has-suffix" type="number" id="s-fix" value="0" step="1000"><span class="input-suffix">VNĐ</span></div></div>
                </div>
                <div style="padding:10px 13px;border-radius:11px;background:#fff;border:1px solid #a7f3d0;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:.82rem">
                  <span class="text-secondary">Mô phỏng kèo gốc <strong class="mono">3.000.000 ₫</strong>:</span>
                  <span id="s-sim" class="mono text-emerald" style="font-weight:800">→ 3.000.000 ₫ (+0 ₫)</span>
                </div>
              </div>

              <!-- 3. 100% Admin-Configured Bot Telegram -->
              <div style="padding:15px;border-radius:15px;background:#f0f9ff;border:1px solid #bae6fd;margin-bottom:15px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
                  <div style="display:flex;align-items:center;gap:7px;font-weight:800;font-size:.89rem;color:#0369a1">${ICONS.telegram(18)}<span>3. Cấu hình Bot Telegram trực tiếp tại Admin</span></div>
                  <label style="display:flex;align-items:center;gap:5px;font-size:.81rem;font-weight:700;cursor:pointer;color:#0369a1"><input type="checkbox" id="tg-en" checked style="accent-color:#0284c7"> Bật Bot</label>
                </div>

                <div class="form-group">
                  <label class="form-label"><span>Telegram Bot Token (từ @BotFather)</span><button type="button" id="btn-tg-ver" class="btn btn-soft btn-sm" style="padding:3px 9px;font-size:.74rem">Kiểm tra Token</button></label>
                  <input class="form-input mono" type="password" id="tg-tok" placeholder="VD: 7123456789:AAHxxxxxxxxxxxxxxxx (để trống nếu giữ token cũ)">
                  <div class="form-hint" id="tg-tok-hint">Lưu mã hóa AES-256-GCM trong DB — không cần redeploy Vercel!</div>
                </div>

                <div class="grid-2">
                  <div class="form-group"><label class="form-label">Group Chat ID (Báo đơn & kèo mới)</label><input class="form-input mono" id="tg-gid" placeholder="VD: -1001234567890"><div class="form-hint">Thêm Bot vào Group → gõ <code>/chatid</code></div></div>
                  <div class="form-group"><label class="form-label">Admin Chat ID (Tùy chọn)</label><input class="form-input mono" id="tg-aid" placeholder="ID cá nhân Admin (tùy chọn)"></div>
                </div>

                <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px;font-size:.81rem;color:#334155">
                  <label style="display:flex;align-items:center;gap:5px;cursor:pointer;font-weight:700;color:#0369a1"><input type="checkbox" id="tg-sub" checked style="accent-color:#2563eb"> Báo đơn hàng mới lên Group</label>
                  <label style="display:flex;align-items:center;gap:5px;cursor:pointer"><input type="checkbox" id="tg-tsk" checked style="accent-color:#2563eb"> Báo kèo mới</label>
                  <label style="display:flex;align-items:center;gap:5px;cursor:pointer"><input type="checkbox" id="tg-wd" checked style="accent-color:#2563eb"> Báo rút tiền</label>
                  <label style="display:flex;align-items:center;gap:5px;cursor:pointer"><input type="checkbox" id="tg-bk" checked style="accent-color:#2563eb"> Báo bank</label>
                  <label style="display:flex;align-items:center;gap:5px;cursor:pointer"><input type="checkbox" id="tg-sp" checked style="accent-color:#2563eb"> Báo chat</label>
                </div>

                <div class="grid-2" style="margin-bottom:12px">
                  <div class="form-group" style="margin-bottom:0"><label class="form-label">Link Bot/Group Telegram hiển thị web</label><input class="form-input" id="tg-url" placeholder="https://t.me/YourOrderXBot"></div>
                  <div class="form-group" style="margin-bottom:0"><label class="form-label">Link Group Zalo hiển thị web</label><input class="form-input" id="zl-url" placeholder="https://zalo.me/g/..."></div>
                </div>

                <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:10px;border-top:1px solid #bae6fd">
                  <button type="button" id="btn-tg-wh" class="btn btn-primary btn-sm">🔗 Kích hoạt Webhook Bot tự động (1 chạm)</button>
                  <button type="button" id="btn-tg-test" class="btn btn-soft btn-sm">${ICONS.telegram(14)} Test báo đơn lên Group</button>
                  <span id="tg-wh-badge" class="badge badge-slate" style="margin-left:auto">Webhook chưa bật</span>
                </div>
              </div>

              <div class="grid-2" style="margin-bottom:14px">
                <div class="form-group" style="margin-bottom:0"><label class="form-label">Chu kỳ auto-sync (giây)</label><input class="form-input mono" type="number" id="s-int" min="5" max="300" value="8"></div>
                <div style="display:flex;flex-direction:column;justify-content:center;gap:6px;font-size:.83rem">
                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="s-en" checked style="accent-color:#2563eb"> Bật đồng bộ tự động</label>
                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="s-hd" checked style="accent-color:#2563eb"> Ẩn kèo mẫu khi có kèo Live</label>
                </div>
              </div>

              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="submit" class="btn btn-primary">Lưu toàn bộ & Áp dụng giá mới</button>
                <button type="button" id="btn-test-ts" class="btn btn-secondary">Test ThoSanSale</button>
                <button type="button" id="btn-run-ts" class="btn btn-emerald">⚡ Đồng bộ ngay</button>
              </div>
            </form>
          </div>

          <div>
            <div style="font-weight:700;font-size:.9rem;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">
              <span>Nhật ký đồng bộ Realtime</span>
              <button type="button" id="btn-rel-logs" class="btn btn-ghost btn-sm">Làm mới</button>
            </div>
            <div id="a-logs" class="sync-terminal">Đang tải log...</div>

            <div style="margin-top:14px;padding:15px;border-radius:15px;background:#eff6ff;border:1px solid #bfdbfe;font-size:.82rem">
              <strong style="display:block;color:#1d4ed8;margin-bottom:6px">Quy trình bật Bot Telegram trong 20 giây:</strong>
              <ol style="margin:0;padding-left:18px;color:#334155;line-height:1.7">
                <li>Nhắn <code>@BotFather</code> trên Telegram → tạo bot → lấy <strong>Bot Token</strong> dán vào ô trên.</li>
                <li>Bấm <strong>Lưu toàn bộ</strong> → bấm <strong>🔗 Kích hoạt Webhook Bot tự động</strong> (hoạt động ngay khi deploy lên Vercel HTTPS!).</li>
                <li>Thêm Bot vào <strong>Group Telegram</strong> của bạn → gõ <code>/chatid</code> → copy mã nhóm (VD <code>-100...</code>) dán vào ô <strong>Group Chat ID</strong> → bấm <strong>Lưu</strong> & <strong>Test báo đơn lên Group</strong>!</li>
              </ol>
            </div>
          </div>
        </div>
      </div>

      <div id="ap-submissions" style="display:none">
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px">
          ${[['all', 'Tất cả'], ['pending', 'Chờ duyệt'], ['approved', 'Đã duyệt'], ['completed', 'Hoàn thành'], ['rejected', 'Từ chối']].map(([k, l], i) => `<button class="filter-pill ${i === 0 ? 'active' : ''}" data-sf="${k}">${l}</button>`).join('')}
        </div>
        <div id="a-sub-list" style="display:flex;flex-direction:column;gap:12px"></div>
      </div>

      <div id="ap-tasks" style="display:none"><div class="table-wrap"><table class="ox-table"><thead><tr><th>ID</th><th>Nhiệm vụ</th><th>Sàn</th><th>Giá gốc → Giá OrderX</th><th>Slot</th><th>TT</th><th>Thao tác</th></tr></thead><tbody id="a-tb-tasks"></tbody></table></div></div>
      <div id="ap-withdrawals" style="display:none"><div class="table-wrap"><table class="ox-table"><thead><tr><th>Mã</th><th>Thành viên</th><th>Số tiền</th><th>Ngân hàng</th><th>TT</th><th>Thao tác</th></tr></thead><tbody id="a-tb-wd"></tbody></table></div></div>
      <div id="ap-banks" style="display:none"><div class="table-wrap"><table class="ox-table"><thead><tr><th>Thành viên</th><th>Ngân hàng</th><th>STK</th><th>Chủ TK</th><th>TT</th><th>Thao tác</th></tr></thead><tbody id="a-tb-bk"></tbody></table></div></div>
      <div id="ap-users" style="display:none"><div class="table-wrap"><table class="ox-table"><thead><tr><th>Thành viên</th><th>Vai trò / Hạng</th><th>Số dư</th><th>Đơn HT</th><th>Thao tác</th></tr></thead><tbody id="a-tb-us"></tbody></table></div></div>
      <div id="ap-support" style="display:none">
        <div class="grid-admin-chat">
          <div id="a-rooms" style="border:1px solid var(--border);border-radius:14px;overflow-y:auto;max-height:480px;background:#f8fbff"></div>
          <div class="chat-shell" style="height:480px;min-height:400px">
            <div id="a-cmsgs" class="chat-messages"><div style="text-align:center;color:#64748b;padding:36px">Chọn hội thoại để trả lời</div></div>
            <form id="a-cform" class="chat-composer"><input id="a-cinp" class="form-input" placeholder="Nhập phản hồi..." style="flex:1"><button type="submit" class="btn btn-primary">Gửi</button></form>
          </div>
        </div>
      </div>
    </div>
  `;

  root.innerHTML = OX.renderAppShell('admin', html);
  OX.bindShellEvents();

  let subFilter = 'all';
  let activeRoom = null;

  const updateSim = () => {
    const mode = document.getElementById('s-mmode').value;
    const pct = Number(document.getElementById('s-pct').value || 0);
    const fix = Number(document.getElementById('s-fix').value || 0);
    const ru = Number(document.getElementById('s-round').value || 0);
    document.getElementById('w-pct').style.opacity = mode === 'fixed' ? '0.45' : '1';
    document.getElementById('w-fix').style.opacity = mode === 'percent' ? '0.45' : '1';
    const base = 3000000;
    const pA = (mode === 'percent' || mode === 'both') ? base * pct / 100 : 0;
    const fA = (mode === 'fixed' || mode === 'both') ? fix : 0;
    let out = Math.max(0, base + pA + fA);
    out = (ru > 0 && (pA !== 0 || fA !== 0)) ? Math.round(out / ru) * ru : Math.round(out);
    const d = out - base;
    const el = document.getElementById('s-sim');
    el.textContent = `→ ${OX.vnd(out)} (${d >= 0 ? '+' : ''}${OX.vnd(d)})`;
    el.className = `mono ${d >= 0 ? 'text-emerald' : 'text-rose'}`;
  };

  ['s-mmode', 's-pct', 's-fix', 's-round'].forEach((id) => {
    document.getElementById(id).addEventListener('input', updateSim);
    document.getElementById(id).addEventListener('change', updateSim);
  });
  document.getElementById('s-mode').addEventListener('change', () => {
    const m = document.getElementById('s-mode').value;
    document.getElementById('s-cred-box').style.display = m === 'credentials' ? 'grid' : 'none';
    document.getElementById('s-tok-box').style.display = m === 'token' ? 'block' : 'none';
  });

  async function loadOverview() {
    const r = await OX.api('/api/admin/overview');
    const k = r.kpis || {};
    document.getElementById('ak-tasks').textContent = `${k.synced_tasks || 0} / ${k.active_tasks || 0}`;
    document.getElementById('ak-subs').textContent = String(k.pending_submissions || 0);
    document.getElementById('ak-wd').textContent = `${k.pending_withdrawals || 0} (${OX.vnd(k.pending_withdrawals_amount || 0)})`;
    document.getElementById('ak-paid').textContent = OX.vnd(k.total_paid_rewards || 0);
    document.getElementById('ak-users').textContent = String(k.total_users || 0);
    document.getElementById('ac-sub').textContent = k.pending_submissions || 0;
    document.getElementById('ac-wd').textContent = k.pending_withdrawals || 0;
    document.getElementById('ac-bk').textContent = k.pending_bank_requests || 0;
    document.getElementById('ac-ch').textContent = k.unread_support_messages || 0;

    const sb = document.getElementById('adm-storage-badge');
    if (r.storage_mode === 'postgres') { sb.className = 'badge badge-emerald'; sb.textContent = 'PostgreSQL Cloud'; }
    else if (r.storage_mode === 'local-json') { sb.className = 'badge badge-sky'; sb.textContent = 'Local JSON DB'; }
    else { sb.className = 'badge badge-amber'; sb.textContent = 'Vercel /tmp (Gắn Postgres)'; document.getElementById('a-db-tip').style.display = 'block'; }
  }

  function paintSync(s, logs) {
    if (!s) return;
    document.getElementById('s-base').value = s.api_base || 'https://api.thosansale.com/api';
    document.getElementById('s-mode').value = s.auth_mode || 'credentials';
    document.getElementById('s-mode').dispatchEvent(new Event('change'));
    document.getElementById('s-mmode').value = s.price_markup_mode || 'both';
    document.getElementById('s-pct').value = s.price_percent || 0;
    document.getElementById('s-fix').value = s.price_offset || 0;
    document.getElementById('s-round').value = String(s.price_round_unit ?? 1000);
    updateSim();

    document.getElementById('s-int').value = s.sync_interval_sec || 8;
    document.getElementById('s-en').checked = !!s.enabled;
    document.getElementById('s-hd').checked = !!s.hide_demo_when_live;

    document.getElementById('tg-en').checked = !!s.telegram_enabled;
    document.getElementById('tg-gid').value = s.telegram_group_chat_id || '';
    document.getElementById('tg-aid').value = s.telegram_admin_chat_id || '';
    document.getElementById('tg-url').value = s.telegram_bot_url || '';
    document.getElementById('zl-url').value = s.zalo_group_url || '';
    document.getElementById('tg-sub').checked = !!s.tg_notify_submissions;
    document.getElementById('tg-tsk').checked = !!s.tg_notify_tasks;
    document.getElementById('tg-wd').checked = !!s.tg_notify_withdrawals;
    document.getElementById('tg-bk').checked = !!s.tg_notify_banks;
    document.getElementById('tg-sp').checked = !!s.tg_notify_support;
    document.getElementById('tg-tok-hint').textContent = s.has_telegram_token ? 'Đã lưu Bot Token mã hóa trong DB (để trống nếu giữ nguyên)' : 'Nhập Bot Token từ @BotFather để bật Bot Telegram ngay tại đây';

    const whb = document.getElementById('tg-wh-badge');
    if (s.telegram_webhook_active) { whb.className = 'badge badge-emerald'; whb.textContent = 'Webhook đang hoạt động'; }
    else { whb.className = 'badge badge-slate'; whb.textContent = 'Webhook chưa kích hoạt'; }

    const dot = document.getElementById('as-dot');
    dot.classList.remove('warn', 'err');
    if (s.last_sync_status === 'ok') { document.getElementById('as-head').textContent = `Đồng bộ ổn định (${s.last_fetched_count} kèo)`; }
    else if (s.last_sync_status === 'error') { dot.classList.add('err'); document.getElementById('as-head').textContent = 'Đồng bộ gặp lỗi'; }
    else { dot.classList.add('warn'); document.getElementById('as-head').textContent = 'Sẵn sàng cấu hình ThoSanSale & Bot Telegram'; }
    document.getElementById('as-sub').textContent = `${s.last_sync_message || ''}${s.last_sync_at ? ' • ' + s.last_sync_at : ''}`;

    const acc = document.getElementById('as-acc');
    if (s.connected_account) { acc.className = 'badge badge-emerald'; acc.textContent = `${s.connected_account} (${s.connected_rank || 'none'})`; }
    else if (s.has_credentials || s.has_tokens) { acc.className = 'badge badge-primary'; acc.textContent = s.username_masked || 'Đã lưu Token'; }
    else { acc.className = 'badge badge-slate'; acc.textContent = 'Chưa kết nối'; }

    document.getElementById('a-logs').innerHTML = (logs || []).length
      ? logs.map((l) => `<div><span style="color:#94a3b8">[${OX.esc(l.created_at)}]</span> <span style="color:${l.status === 'ok' ? '#34d399' : '#fb7185'};font-weight:700">[${OX.esc(l.status.toUpperCase())}]</span> ${OX.esc(l.message)}</div>`).join('')
      : '<span style="color:#94a3b8">[idle] Chưa có log đồng bộ. Nhập tài khoản ThoSanSale và bấm "Đồng bộ ngay".</span>';
  }

  async function loadSync() {
    const r = await OX.api('/api/admin/sync');
    paintSync(r.settings, r.logs);
  }

  document.getElementById('f-sync').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await OX.api('/api/admin/sync', {
        method: 'POST',
        body: {
          enabled: document.getElementById('s-en').checked,
          api_base: document.getElementById('s-base').value.trim(),
          auth_mode: document.getElementById('s-mode').value,
          username: document.getElementById('s-user').value.trim(),
          password: document.getElementById('s-pass').value,
          refresh_token: document.getElementById('s-ref').value.trim(),
          access_token: document.getElementById('s-acc-t').value.trim(),
          sync_interval_sec: Number(document.getElementById('s-int').value || 8),
          price_markup_mode: document.getElementById('s-mmode').value,
          price_percent: Number(document.getElementById('s-pct').value || 0),
          price_offset: Number(document.getElementById('s-fix').value || 0),
          price_round_unit: Number(document.getElementById('s-round').value || 0),
          hide_demo_when_live: document.getElementById('s-hd').checked,
          telegram_enabled: document.getElementById('tg-en').checked,
          telegram_bot_token: document.getElementById('tg-tok').value.trim(),
          telegram_group_chat_id: document.getElementById('tg-gid').value.trim(),
          telegram_admin_chat_id: document.getElementById('tg-aid').value.trim(),
          telegram_bot_url: document.getElementById('tg-url').value.trim(),
          zalo_group_url: document.getElementById('zl-url').value.trim(),
          tg_notify_submissions: document.getElementById('tg-sub').checked,
          tg_notify_tasks: document.getElementById('tg-tsk').checked,
          tg_notify_withdrawals: document.getElementById('tg-wd').checked,
          tg_notify_banks: document.getElementById('tg-bk').checked,
          tg_notify_support: document.getElementById('tg-sp').checked,
        },
      });
      OX.toast(r.message, 'success');
      document.getElementById('s-pass').value = '';
      document.getElementById('tg-tok').value = '';
      loadSync();
    } catch (err) { OX.toast(err.message, 'error'); }
  });

  document.getElementById('btn-test-ts').addEventListener('click', async () => {
    try { const r = await OX.api('/api/admin/sync/test', { method: 'POST' }); OX.toast(r.message, 'success'); loadSync(); }
    catch (err) { OX.toast(err.message, 'error'); }
  });
  const doSync = async () => {
    try { const r = await OX.api('/api/admin/sync/now', { method: 'POST' }); OX.toast(r.result?.message || 'Đồng bộ thành công!', 'success'); paintSync(r.settings, r.logs); loadOverview(); }
    catch (err) { OX.toast(err.message, 'error'); loadSync(); }
  };
  document.getElementById('btn-run-ts').addEventListener('click', doSync);
  document.getElementById('a-sync-q').addEventListener('click', doSync);
  document.getElementById('btn-rel-logs').addEventListener('click', loadSync);

  document.getElementById('btn-tg-ver').addEventListener('click', async () => {
    try { const r = await OX.api('/api/admin/telegram/verify', { method: 'POST', body: { bot_token: document.getElementById('tg-tok').value.trim() } }); OX.toast(r.message, 'success'); loadSync(); }
    catch (err) { OX.toast(err.message, 'error'); }
  });
  document.getElementById('btn-tg-wh').addEventListener('click', async () => {
    try { const r = await OX.api('/api/admin/telegram/setup-webhook', { method: 'POST' }); OX.toast(r.message, 'success'); loadSync(); }
    catch (err) { OX.toast(err.message, 'warning'); }
  });
  document.getElementById('btn-tg-test').addEventListener('click', async () => {
    try { const r = await OX.api('/api/admin/telegram/test', { method: 'POST', body: { sample_order: true } }); OX.toast(r.message, 'success'); }
    catch (err) { OX.toast(err.message, 'warning'); }
  });

  // Other Admin Tabs
  async function loadSubs() {
    const r = await OX.api(`/api/admin/submissions?filter=${subFilter}`);
    const box = document.getElementById('a-sub-list');
    const list = r.submissions || [];
    if (!list.length) { box.innerHTML = '<div style="text-align:center;padding:30px;color:#64748b">Không có bài nộp nào</div>'; return; }
    box.innerHTML = list.map((s) => {
      const imgs = (s.proof_images || []).concat(s.delivery_images || []).map((u) => `<img src="${OX.esc(u)}" onclick="OX.openLightbox('${OX.esc(u)}')" style="width:48px;height:48px;border-radius:8px;object-fit:cover;cursor:zoom-in;border:1px solid var(--border-strong)">`).join('');
      return `
        <div style="padding:14px;border-radius:14px;background:#f8fbff;border:1px solid var(--border);display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <div><strong style="color:#2563eb">@${OX.esc(s.username)}</strong> ${OX.platformBadge(s.platform_snapshot)} <span class="badge badge-slate">${OX.esc(s.status)}</span><div style="font-weight:700;margin-top:4px">${OX.esc(s.task_title_snapshot)}</div><div class="text-secondary" style="font-size:.81rem">Đơn: <span class="mono">${OX.esc(s.order_code)}</span> • Vận đơn: <span class="mono">${OX.esc(s.tracking_code || '—')}</span> • Mua: <span class="mono">${OX.vnd(s.purchase_price)}</span> / Chốt: <span class="mono">${OX.vnd(s.target_price_snapshot)}</span></div></div>
            <div class="mono text-emerald" style="font-weight:800;font-size:1.1rem">+${OX.vnd(s.status === 'completed' ? s.final_earning : s.estimated_earning)}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div style="display:flex;gap:6px">${imgs || '<span class="text-muted" style="font-size:.77rem">Không có ảnh</span>'}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${s.status !== 'completed' && !s.is_admin_approved ? `<button class="btn btn-secondary btn-sm" data-rv="${s.id}|approve|0">Duyệt sơ bộ</button>` : ''}
              ${s.status !== 'completed' ? `<button class="btn btn-emerald btn-sm" data-rv="${s.id}|complete|${s.estimated_earning}">Hoàn thành & Cộng công</button>` : ''}
              ${s.status !== 'completed' && s.status !== 'rejected' ? `<button class="btn btn-danger btn-sm" data-rv="${s.id}|reject|0">Từ chối</button>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');
    box.querySelectorAll('[data-rv]').forEach((b) => b.addEventListener('click', async () => {
      const [id, action, def] = b.dataset.rv.split('|');
      let note = '';
      let earn = null;
      if (action === 'complete') { const v = prompt('Nhập công thực tế cộng cho thành viên (VNĐ):', String(Math.round(Number(def)))); if (v === null) return; earn = Number(v); }
      else if (action === 'reject') { note = prompt('Lý do từ chối:', 'Ảnh bằng chứng chưa đủ thông tin'); if (note === null) return; }
      try { const res = await OX.api(`/api/admin/submissions/${id}/review`, { method: 'POST', body: { action, admin_note: note, final_earning: earn } }); OX.toast(res.message, 'success'); loadSubs(); loadOverview(); }
      catch (err) { OX.toast(err.message, 'error'); }
    }));
  }

  async function loadTasks() {
    const r = await OX.api('/api/admin/tasks');
    document.getElementById('a-tb-tasks').innerHTML = (r.tasks || []).map((t) => {
      const d = Number(t.effective_target_price) - Number(t.base_target_price);
      const p = d !== 0 ? `<div class="mono text-muted" style="font-size:.73rem;text-decoration:line-through">${OX.vnd(t.base_target_price)}</div><div class="mono text-emerald" style="font-weight:800">${OX.vnd(t.effective_target_price)} (${d > 0 ? '+' : ''}${OX.vnd(d)})</div>` : `<div class="mono" style="font-weight:700">${OX.vnd(t.effective_target_price)}</div>`;
      return `<tr><td class="mono">#${t.id}<div class="text-muted" style="font-size:.72rem">${OX.esc(t.external_source)}</div></td><td><strong>${OX.esc(t.title)}</strong></td><td>${OX.platformBadge(t.platform)}</td><td>${p}</td><td class="mono">${t.remaining_submissions ?? '∞'}</td><td><span class="badge ${t.status === 'active' ? 'badge-emerald' : 'badge-slate'}">${OX.esc(t.status)}</span></td><td><button class="btn btn-secondary btn-sm" data-ts="${t.id}|${t.status === 'active' ? 'hidden' : 'active'}">${t.status === 'active' ? 'Ẩn' : 'Hiện'}</button> <button class="btn btn-secondary btn-sm" data-tp="${t.id}|${t.effective_target_price}">Đổi giá</button></td></tr>`;
    }).join('');
    document.querySelectorAll('[data-ts]').forEach((b) => b.addEventListener('click', async () => { const [id, st] = b.dataset.ts.split('|'); await OX.api(`/api/admin/tasks/${id}`, { method: 'POST', body: { status: st } }); OX.toast('Đã cập nhật', 'success'); loadTasks(); loadOverview(); }));
    document.querySelectorAll('[data-tp]').forEach((b) => b.addEventListener('click', async () => { const [id, cur] = b.dataset.tp.split('|'); const v = prompt('Giá chốt ghi đè (trống = theo công thức % / VNĐ):', cur); if (v === null) return; await OX.api(`/api/admin/tasks/${id}`, { method: 'POST', body: { local_price_override: v.trim() === '' ? null : Number(v) } }); OX.toast('Đã đổi giá', 'success'); loadTasks(); }));
  }

  async function loadWd() {
    const r = await OX.api('/api/admin/withdrawals');
    document.getElementById('a-tb-wd').innerHTML = (r.withdrawals || []).map((w) => `<tr><td class="mono">#${w.id}</td><td><strong>@${OX.esc(w.username)}</strong></td><td class="mono text-emerald" style="font-weight:800">${OX.vnd(w.amount)}</td><td>${OX.esc(w.bank_name)} • <span class="mono">${OX.esc(w.bank_account_number)}</span></td><td><span class="badge ${w.status === 'approved' ? 'badge-emerald' : (w.status === 'rejected' ? 'badge-rose' : 'badge-amber')}">${OX.esc(w.status)}</span></td><td>${w.status === 'pending' ? `<button class="btn btn-emerald btn-sm" data-wdp="${w.id}|approved">Đã CK</button> <button class="btn btn-danger btn-sm" data-wdp="${w.id}|rejected">Từ chối</button>` : '—'}</td></tr>`).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b">Không có yêu cầu</td></tr>';
    document.querySelectorAll('[data-wdp]').forEach((b) => b.addEventListener('click', async () => { const [id, dec] = b.dataset.wdp.split('|'); await OX.api(`/api/admin/withdrawals/${id}/process`, { method: 'POST', body: { decision: dec } }); OX.toast('Đã xử lý', 'success'); loadWd(); loadOverview(); }));
  }

  async function loadBanks() {
    const r = await OX.api('/api/admin/bank-requests');
    document.getElementById('a-tb-bk').innerHTML = (r.requests || []).map((x) => `<tr><td><strong>@${OX.esc(x.username)}</strong></td><td>${OX.esc(x.requested_bank_name)}</td><td class="mono">${OX.esc(x.requested_account_number)}</td><td>${OX.esc(x.requested_account_holder_name)}</td><td><span class="badge ${x.status === 'approved' ? 'badge-emerald' : (x.status === 'rejected' ? 'badge-rose' : 'badge-amber')}">${OX.esc(x.status)}</span></td><td>${x.status === 'pending' ? `<button class="btn btn-emerald btn-sm" data-bkp="${x.id}|approved">Duyệt</button> <button class="btn btn-danger btn-sm" data-bkp="${x.id}|rejected">Từ chối</button>` : '—'}</td></tr>`).join('') || '<tr><td colspan="6" style="text-align:center;padding:20px;color:#64748b">Không có yêu cầu</td></tr>';
    document.querySelectorAll('[data-bkp]').forEach((b) => b.addEventListener('click', async () => { const [id, dec] = b.dataset.bkp.split('|'); await OX.api(`/api/admin/bank-requests/${id}/process`, { method: 'POST', body: { decision: dec } }); OX.toast('Đã xử lý', 'success'); loadBanks(); loadOverview(); }));
  }

  async function loadUsers() {
    const r = await OX.api('/api/admin/users');
    document.getElementById('a-tb-us').innerHTML = (r.users || []).map((u) => `<tr><td><strong>@${OX.esc(u.username)}</strong><div class="text-muted" style="font-size:.75rem">${OX.esc(u.email)}</div></td><td><span class="badge badge-primary">${OX.esc(u.role)}</span> <span class="badge badge-slate">${OX.esc(u.rank)}</span></td><td class="mono text-emerald" style="font-weight:700">${OX.vnd(u.balance)}</td><td class="mono">${u.completed_tasks_count}</td><td><button class="btn btn-secondary btn-sm" data-adj="${u.id}|${OX.esc(u.username)}">+/- Ví</button></td></tr>`).join('');
    document.querySelectorAll('[data-adj]').forEach((b) => b.addEventListener('click', async () => { const [id, un] = b.dataset.adj.split('|'); const v = prompt(`Cộng (+) hoặc trừ (-) ví @${un}:`, '50000'); if (!v || !Number(v)) return; await OX.api(`/api/admin/users/${id}/adjust`, { method: 'POST', body: { balance_delta: Number(v) } }); OX.toast('Đã cập nhật số dư', 'success'); loadUsers(); }));
  }

  async function loadRooms() {
    const r = await OX.api('/api/admin/support/rooms');
    const el = document.getElementById('a-rooms');
    el.innerHTML = (r.rooms || []).map((rm) => `<div data-rm="${rm.id}" style="padding:12px;border-bottom:1px solid var(--border);cursor:pointer;background:${activeRoom === rm.id ? '#eff6ff' : 'transparent'}"><div style="display:flex;justify-content:space-between"><strong>@${OX.esc(rm.username)}</strong>${rm.unread_count ? `<span class="nav-badge">${rm.unread_count}</span>` : ''}</div><div class="text-muted" style="font-size:.77rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${OX.esc(rm.last_message)}</div></div>`).join('') || '<div style="padding:18px;color:#64748b">Chưa có hội thoại</div>';
    el.querySelectorAll('[data-rm]').forEach((x) => x.addEventListener('click', () => openRoom(Number(x.dataset.rm))));
  }
  async function openRoom(rid) {
    activeRoom = rid;
    const r = await OX.api(`/api/admin/support/rooms/${rid}`);
    const b = document.getElementById('a-cmsgs');
    b.innerHTML = (r.messages || []).map((m) => `<div class="chat-bubble ${m.sender_role === 'admin' ? 'me' : 'other'}">${m.message ? `<div>${OX.esc(m.message)}</div>` : ''}${m.attachment_url ? `<img src="${OX.esc(m.attachment_url)}" onclick="OX.openLightbox('${OX.esc(m.attachment_url)}')" style="max-width:200px;border-radius:9px;margin-top:5px">` : ''}<div class="chat-meta">${m.sender_role === 'admin' ? 'Admin' : '@' + OX.esc(m.sender_username)} • ${OX.esc(m.created_at)}</div></div>`).join('');
    b.scrollTop = b.scrollHeight;
    loadRooms();
    loadOverview();
  }
  document.getElementById('a-cform').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeRoom) return OX.toast('Chọn hội thoại trước', 'warning');
    const inp = document.getElementById('a-cinp');
    if (!inp.value.trim()) return;
    await OX.api(`/api/admin/support/rooms/${activeRoom}/reply`, { method: 'POST', body: { message: inp.value.trim() } });
    inp.value = '';
    openRoom(activeRoom);
  });

  // Create Task & Broadcast Modals
  document.getElementById('a-new-t').addEventListener('click', () => {
    OX.showModal('Tạo nhiệm vụ OrderX mới', `
      <form id="mf-nt">
        <div class="grid-2"><div class="form-group"><label class="form-label">Tiêu đề *</label><input class="form-input" name="title" required></div><div class="form-group"><label class="form-label">Sàn</label><select class="form-select" name="platform"><option value="tiktok">TikTok</option><option value="shopee">Shopee</option><option value="lazada">Lazada</option><option value="tiki">Tiki</option></select></div></div>
        <div class="grid-3"><div class="form-group"><label class="form-label">Giá chốt *</label><input class="form-input mono" type="number" name="effective_target_price" required></div><div class="form-group"><label class="form-label">Công min</label><input class="form-input mono" type="number" name="earning_min" value="40000"></div><div class="form-group"><label class="form-label">Công max</label><input class="form-input mono" type="number" name="earning_max" value="90000"></div></div>
        <div class="grid-2"><div class="form-group"><label class="form-label">Link sản phẩm</label><input class="form-input" name="product_link"></div><div class="form-group"><label class="form-label">Số lượng</label><input class="form-input mono" type="number" name="quantity" value="1"></div></div>
        <div class="grid-2"><div class="form-group"><label class="form-label">Kí hiệu kho</label><input class="form-input" name="address_name" placeholder="Kí hiệu OX"></div><div class="form-group"><label class="form-label">Slot tối đa</label><input class="form-input mono" type="number" name="max_submissions" value="20"></div></div>
        <div class="form-group"><label class="form-label">Địa chỉ kho</label><input class="form-input" name="address_detail"></div>
        <div class="form-group"><label class="form-label">Hướng dẫn</label><textarea class="form-textarea" name="description"></textarea></div>
        <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Đăng nhiệm vụ</button></div>
      </form>
    `, true);
    document.getElementById('mf-nt').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { const r = await OX.api('/api/admin/tasks', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); OX.closeModal(); OX.toast(r.message, 'success'); loadTasks(); loadOverview(); }
      catch (err) { OX.toast(err.message, 'error'); }
    });
  });

  document.getElementById('a-bcast').addEventListener('click', () => {
    OX.showModal('Phát thông báo toàn sàn', `
      <form id="mf-bc">
        <div class="form-group"><label class="form-label">Tiêu đề *</label><input class="form-input" name="title" required></div>
        <div class="form-group"><label class="form-label">Nội dung *</label><textarea class="form-textarea" name="body" required></textarea></div>
        <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Gửi tất cả</button></div>
      </form>
    `);
    document.getElementById('mf-bc').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { const r = await OX.api('/api/admin/notifications/broadcast', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); OX.closeModal(); OX.toast(r.message, 'success'); }
      catch (err) { OX.toast(err.message, 'error'); }
    });
  });

  document.querySelectorAll('[data-sf]').forEach((b) => b.addEventListener('click', () => { subFilter = b.dataset.sf; document.querySelectorAll('[data-sf]').forEach((x) => x.classList.toggle('active', x === b)); loadSubs(); }));
  document.querySelectorAll('[data-at]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.at;
    document.querySelectorAll('[data-at]').forEach((x) => x.classList.toggle('active', x === b));
    ['sync', 'submissions', 'tasks', 'withdrawals', 'banks', 'users', 'support'].forEach((k) => { document.getElementById(`ap-${k}`).style.display = t === k ? 'block' : 'none'; });
    if (t === 'sync') loadSync();
    if (t === 'submissions') loadSubs();
    if (t === 'tasks') loadTasks();
    if (t === 'withdrawals') loadWd();
    if (t === 'banks') loadBanks();
    if (t === 'users') loadUsers();
    if (t === 'support') loadRooms();
  }));

  loadOverview();
  loadSync();
}
