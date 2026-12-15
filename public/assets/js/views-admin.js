// Executive Admin Control Center — Self-Healing ThoSanSale Sync, Price Markup Studio, Node.js Bot Command Center & Smooth Operations
import { ICONS, OX } from './core.js';

export async function renderAdmin(root) {
  if (OX.user?.role !== 'admin') return OX.go('/tasks');

  const html = `
    <div class="admin-hero">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;position:relative;z-index:1">
        <div>
          <div style="display:flex;gap:7px;align-items:center;margin-bottom:8px;flex-wrap:wrap">
            <span class="badge badge-primary">ORDERX EXECUTIVE ADMIN</span>
            <span id="adm-storage-badge" class="badge badge-slate">Đang kiểm tra DB...</span>
            <span id="adm-bot-badge" class="badge badge-sky">${ICONS.telegram(13)} Bot Node.js</span>
          </div>
          <h1 class="page-title" style="font-size:1.58rem;margin-bottom:3px">Trung Tâm Điều Hành Hệ Thống</h1>
          <p class="page-subtitle" style="margin:0">Quản trị đồng bộ kèo tự phục hồi, tối ưu giá chốt % / VNĐ, điều khiển Bot Telegram 2 kênh bảo mật & duyệt tài chính.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button id="a-sync-q" class="btn btn-emerald btn-sm">⚡ Đồng bộ ngay</button>
          <button id="a-new-t" class="btn btn-primary btn-sm">+ Tạo nhiệm vụ</button>
          <button id="a-bcast" class="btn btn-secondary btn-sm">📢 Phát thông báo</button>
        </div>
      </div>
    </div>

    <div id="a-db-tip" style="display:none;padding:12px 15px;border-radius:14px;background:#eff6ff;border:1px solid #bfdbfe;margin-bottom:16px;font-size:.83rem;color:#1e40af">
      <strong>Mẹo lưu dữ liệu vĩnh viễn:</strong> Đang chạy bộ nhớ tạm <code>/tmp</code>. Gắn Neon Postgres (<code>DATABASE_URL</code>) trong Vercel Storage rồi Redeploy để lưu dữ liệu vĩnh viễn!
    </div>

    <div class="admin-kpi-grid">
      <div class="admin-kpi">
        <div><div class="kpi-label">Kèo Live / Đang mở</div><div id="ak-tasks" class="kpi-value mono" style="margin-top:4px">0 / 0</div><div id="ak-latency" class="text-muted mono" style="font-size:.73rem;margin-top:3px">—</div></div>
        <div class="admin-kpi-icon" style="background:#ecfdf5;color:#059669">⚡</div>
      </div>
      <div class="admin-kpi">
        <div><div class="kpi-label">Bài nộp chờ duyệt</div><div id="ak-subs" class="kpi-value mono text-amber" style="margin-top:4px">0</div><div class="text-muted" style="font-size:.73rem;margin-top:3px">Duyệt web hoặc Bot DM</div></div>
        <div class="admin-kpi-icon" style="background:#fffbeb;color:#d97706">📋</div>
      </div>
      <div class="admin-kpi">
        <div><div class="kpi-label">Rút tiền chờ xử lý</div><div id="ak-wd" class="kpi-value mono text-rose" style="margin-top:4px">0</div><div id="ak-wd-amt" class="text-muted mono" style="font-size:.73rem;margin-top:3px">0 ₫</div></div>
        <div class="admin-kpi-icon" style="background:#fff1f2;color:#e11d48">💸</div>
      </div>
      <div class="admin-kpi">
        <div><div class="kpi-label">Tổng thưởng đã trả</div><div id="ak-paid" class="kpi-value mono text-emerald" style="margin-top:4px">0 ₫</div><div class="text-muted" style="font-size:.73rem;margin-top:3px">Đã đối soát hoàn tất</div></div>
        <div class="admin-kpi-icon" style="background:#eff6ff;color:#2563eb">💰</div>
      </div>
      <div class="admin-kpi">
        <div><div class="kpi-label">Tổng thành viên</div><div id="ak-users" class="kpi-value mono" style="margin-top:4px">0</div><div class="text-muted" style="font-size:.73rem;margin-top:3px">Đang hoạt động</div></div>
        <div class="admin-kpi-icon" style="background:#f0f9ff;color:#0284c7">👥</div>
      </div>
    </div>

    <div class="card" style="padding:18px">
      <div class="tabs-bar" id="adm-tabs">
        <button class="tab-btn active" data-at="sync">⚙️ Cấu hình Sync, Giá & Bot</button>
        <button class="tab-btn" data-at="submissions">📋 Duyệt bài <span class="tab-count" id="ac-sub">0</span></button>
        <button class="tab-btn" data-at="withdrawals">💸 Rút tiền <span class="tab-count" id="ac-wd">0</span></button>
        <button class="tab-btn" data-at="banks">🏦 Ngân hàng <span class="tab-count" id="ac-bk">0</span></button>
        <button class="tab-btn" data-at="tasks">🔥 Nhiệm vụ</button>
        <button class="tab-btn" data-at="users">👥 Thành viên</button>
        <button class="tab-btn" data-at="support">💬 Hỗ trợ <span class="tab-count" id="ac-ch">0</span></button>
      </div>

      <!-- TAB 1: CONTROL CENTER (SYNC + PRICE MARKUP STUDIO + NODE.JS BOT COMMAND CENTER) -->
      <div id="ap-sync">
        <div class="grid-split">
          <div>
            <form id="f-sync">
              <!-- MODULE 1: SELF-HEALING SYNC ENGINE -->
              <div class="admin-module">
                <div class="admin-module-head">
                  <div class="admin-module-title">
                    <span id="as-dot" class="pulse-dot warn"></span>
                    <span>1. Động Cơ Đồng Bộ ThoSanSale (Tự Phục Hồi)</span>
                  </div>
                  <span id="as-acc" class="badge badge-slate">Chưa kết nối</span>
                </div>

                <div style="padding:11px 14px;border-radius:12px;background:#f8fbff;border:1px solid #dbeafe;margin-bottom:13px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                  <div>
                    <div id="as-head" style="font-weight:800;font-size:.89rem;color:#0f172a">Đang tải trạng thái...</div>
                    <div id="as-sub" class="text-secondary" style="font-size:.77rem;margin-top:2px"></div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <span id="as-ok-cnt" class="badge badge-emerald mono">0 OK</span>
                    <span id="as-lat-badge" class="badge badge-sky mono">0ms</span>
                  </div>
                </div>

                <div class="grid-2">
                  <div class="form-group"><label class="form-label">API Base URL</label><input class="form-input mono" id="s-base" value="https://api.thosansale.com/api"></div>
                  <div class="form-group"><label class="form-label">Chế độ xác thực</label><select class="form-select" id="s-mode"><option value="credentials">Tài khoản & Mật khẩu (Khuyên dùng — Tự gia hạn mãi mãi)</option><option value="token">Refresh / Access Token</option></select></div>
                </div>
                <div id="s-cred-box" class="grid-2">
                  <div class="form-group"><label class="form-label">Username / Email / SĐT</label><input class="form-input" id="s-user" placeholder="Để trống nếu giữ tài khoản cũ"></div>
                  <div class="form-group"><label class="form-label">Mật khẩu nguồn</label><input class="form-input" type="password" id="s-pass" placeholder="Mã hóa AES-256-GCM"></div>
                </div>
                <div id="s-tok-box" style="display:none">
                  <div class="form-group"><label class="form-label">Refresh Token</label><textarea class="form-textarea mono" id="s-ref" style="min-height:54px;font-size:.77rem"></textarea></div>
                  <div class="form-group"><label class="form-label">Access Token (tùy chọn)</label><input class="form-input mono" id="s-acc-t"></div>
                </div>
                <div class="grid-2" style="margin-bottom:4px">
                  <div class="form-group" style="margin-bottom:0"><label class="form-label">Chu kỳ tự động đồng bộ (giây)</label><input class="form-input mono" type="number" id="s-int" min="10" max="300" value="15"></div>
                  <div style="display:flex;flex-direction:column;justify-content:center;gap:6px;font-size:.82rem">
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="s-en" checked style="accent-color:#2563eb"> Bật đồng bộ tự động (Anti-lag + Auto-reconnect)</label>
                    <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="s-hd" checked style="accent-color:#2563eb"> Ẩn kèo mẫu khi đã có kèo thật</label>
                  </div>
                </div>
              </div>

              <!-- MODULE 2: PRICE MARKUP STUDIO -->
              <div class="admin-module" style="border-color:#a7f3d0;background:linear-gradient(180deg,#ffffff 0%,#f0fdf4 100%)">
                <div class="admin-module-head" style="border-bottom-color:#d1fae5">
                  <div class="admin-module-title" style="color:#065f46">
                    <span>💰 2. Price Markup Studio (Tăng Giá Chốt % & VNĐ)</span>
                  </div>
                  <span class="badge badge-emerald">Tính lại tức thì</span>
                </div>

                <div class="preset-row">
                  <span style="font-size:.74rem;font-weight:700;color:#047857;align-self:center;margin-right:2px">Chọn nhanh:</span>
                  <button type="button" class="preset-chip" data-mp="both|0|0">Giá gốc (0)</button>
                  <button type="button" class="preset-chip" data-mp="percent|1|0">+1%</button>
                  <button type="button" class="preset-chip" data-mp="percent|2|0">+2%</button>
                  <button type="button" class="preset-chip" data-mp="fixed|0|20000">+20.000đ</button>
                  <button type="button" class="preset-chip" data-mp="fixed|0|50000">+50.000đ</button>
                  <button type="button" class="preset-chip" data-mp="both|2|20000">+2% & +20K</button>
                </div>

                <div class="grid-2">
                  <div class="form-group"><label class="form-label">Chế độ tính giá chốt</label><select class="form-select" id="s-mmode"><option value="both">Kết hợp cả % và VNĐ</option><option value="percent">Chỉ tăng theo %</option><option value="fixed">Chỉ cộng tiền cố định VNĐ</option></select></div>
                  <div class="form-group"><label class="form-label">Làm tròn giá chốt</label><select class="form-select" id="s-round"><option value="1000">Làm tròn 1.000 ₫</option><option value="5000">Làm tròn 5.000 ₫</option><option value="10000">Làm tròn 10.000 ₫</option><option value="500">Làm tròn 500 ₫</option><option value="0">Không làm tròn</option></select></div>
                </div>
                <div class="grid-2">
                  <div class="form-group" id="w-pct"><label class="form-label">Tăng thêm (%)</label><div class="input-group"><input class="form-input mono has-suffix" type="number" id="s-pct" value="0" step="0.1"><span class="input-suffix">%</span></div></div>
                  <div class="form-group" id="w-fix"><label class="form-label">Cộng thêm cố định (VNĐ)</label><div class="input-group"><input class="form-input mono has-suffix" type="number" id="s-fix" value="0" step="1000"><span class="input-suffix">VNĐ</span></div></div>
                </div>
                <div style="padding:11px 14px;border-radius:12px;background:#ffffff;border:1px solid #a7f3d0;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:.83rem">
                  <span class="text-secondary">Mô phỏng kèo gốc <strong class="mono">3.000.000 ₫</strong>:</span>
                  <span id="s-sim" class="mono text-emerald" style="font-weight:800">→ 3.000.000 ₫ (+0 ₫)</span>
                </div>
              </div>

              <!-- MODULE 3: NODE.JS TELEGRAM BOT 2-CHANNEL COMMAND CENTER -->
              <div class="admin-module" style="border-color:#bae6fd;background:linear-gradient(180deg,#ffffff 0%,#f0f9ff 100%)">
                <div class="admin-module-head" style="border-bottom-color:#dbeafe">
                  <div class="admin-module-title" style="color:#0369a1">
                    ${ICONS.telegram(20)}<span>3. Bot Telegram Node.js — Phân Luồng Bảo Mật 2 Kênh</span>
                  </div>
                  <label style="display:flex;align-items:center;gap:6px;font-size:.82rem;font-weight:700;cursor:pointer;color:#0369a1"><input type="checkbox" id="tg-en" checked style="accent-color:#0284c7"> Kích hoạt Bot</label>
                </div>

                <div class="routing-grid">
                  <div class="routing-card group">
                    <div style="font-weight:800;margin-bottom:3px">📢 Kênh 1: GROUP CHAT (Công khai)</div>
                    <div>• Báo <strong>kèo mới realtime</strong> ngay khi có kèo</div>
                    <div>• Báo <strong>rút tiền thành công</strong> (tự động ẩn STK & tên bảo mật 🔒)</div>
                  </div>
                  <div class="routing-card admin-dm">
                    <div style="font-weight:800;margin-bottom:3px">🛡️ Kênh 2: ADMIN DM (Riêng tư tuyệt đối)</div>
                    <div>• Đơn mới, báo giao, rút tiền (đủ STK), đổi NH, chat</div>
                    <div>• Có nút <strong>✅ Duyệt / ❌ Từ chối 1 chạm</strong> ngay trong Telegram!</div>
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">
                    <span>Telegram Bot Token (từ @BotFather)</span>
                    <button type="button" id="btn-tg-ver" class="btn btn-soft btn-sm" style="padding:3px 10px;font-size:.74rem">Kiểm tra Token & Menu /</button>
                  </label>
                  <input class="form-input mono" type="password" id="tg-tok" placeholder="VD: 7123456789:AAHxxxxxxxx (để trống nếu giữ token cũ)">
                  <div class="form-hint" id="tg-tok-hint">Lưu mã hóa AES-256-GCM trong DB — không cần sửa code hay redeploy!</div>
                </div>

                <div class="grid-2">
                  <div class="form-group">
                    <label class="form-label">Group Chat ID (Kèo mới & Rút tiền ẩn STK)</label>
                    <input class="form-input mono" id="tg-gid" placeholder="VD: -1001234567890">
                    <div class="form-hint">Thêm Bot vào Group → gõ <code>/chatid</code></div>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Admin Chat ID (Nhận duyệt riêng tư *)</label>
                    <input class="form-input mono" id="tg-aid" placeholder="VD: 6812345678">
                    <div class="form-hint">Nhắn riêng cho Bot lệnh <code>/chatid</code> để lấy ID cá nhân</div>
                  </div>
                </div>

                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:8px;margin-bottom:13px;font-size:.8rem;color:#334155;background:#fff;padding:11px 13px;border-radius:12px;border:1px solid #dbeafe">
                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;color:#0369a1"><input type="checkbox" id="tg-tsk" checked style="accent-color:#2563eb"> Group: Báo kèo mới realtime</label>
                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;color:#059669"><input type="checkbox" id="tg-wdg" checked style="accent-color:#059669"> Group: Báo rút tiền (Ẩn STK)</label>
                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="tg-sub" checked style="accent-color:#2563eb"> Admin DM: Duyệt bài & Báo giao</label>
                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="tg-wd" checked style="accent-color:#2563eb"> Admin DM: Yêu cầu rút tiền</label>
                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="tg-bk" checked style="accent-color:#2563eb"> Admin DM: Duyệt ngân hàng</label>
                  <label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="tg-sp" checked style="accent-color:#2563eb"> Admin DM: Tin nhắn hỗ trợ</label>
                </div>

                <div class="grid-2" style="margin-bottom:12px">
                  <div class="form-group" style="margin-bottom:0"><label class="form-label">Link Cộng đồng / Bot Telegram</label><input class="form-input" id="tg-url" placeholder="https://t.me/YourOrderXBot"></div>
                  <div class="form-group" style="margin-bottom:0"><label class="form-label">Link Nhóm Zalo hỗ trợ</label><input class="form-input" id="zl-url" placeholder="https://zalo.me/g/..."></div>
                </div>

                <div style="display:flex;gap:7px;flex-wrap:wrap;padding-top:11px;border-top:1px solid #bae6fd;align-items:center">
                  <button type="button" id="btn-tg-wh" class="btn btn-primary btn-sm">🔗 Bật Webhook & Menu Lệnh (1 chạm)</button>
                  <button type="button" id="btn-tg-t-task" class="btn btn-soft btn-sm">🔥 Test Kèo Group</button>
                  <button type="button" id="btn-tg-t-pay" class="btn btn-soft btn-sm">🎉 Test Rút Tiền Group</button>
                  <button type="button" id="btn-tg-t-adm" class="btn btn-secondary btn-sm">🛡️ Test Admin DM</button>
                  <span id="tg-wh-badge" class="badge badge-slate" style="margin-left:auto">Webhook chưa bật</span>
                </div>
              </div>

              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="submit" id="btn-save-all" class="btn btn-primary btn-lg">💾 Lưu toàn bộ cấu hình & Áp dụng</button>
                <button type="button" id="btn-test-ts" class="btn btn-secondary">Test kết nối nguồn</button>
                <button type="button" id="btn-run-ts" class="btn btn-emerald">⚡ Đồng bộ ngay</button>
              </div>
            </form>
          </div>

          <!-- RIGHT COLUMN: LIVE SYNC TERMINAL & NODE.JS BOT COMMAND CHEAT SHEET -->
          <div style="display:flex;flex-direction:column;gap:14px">
            <div class="admin-module" style="margin-bottom:0">
              <div class="admin-module-head" style="margin-bottom:10px;padding-bottom:9px">
                <div class="admin-module-title">🖥️ Nhật Ký Đồng Bộ Realtime</div>
                <button type="button" id="btn-rel-logs" class="btn btn-ghost btn-sm">Làm mới</button>
              </div>
              <div id="a-logs" class="sync-terminal" style="max-height:310px">Đang tải log...</div>
            </div>

            <div class="admin-module" style="margin-bottom:0;background:linear-gradient(180deg,#ffffff 0%,#eff6ff 100%)">
              <div class="admin-module-head" style="margin-bottom:10px;padding-bottom:9px">
                <div class="admin-module-title" style="color:#1d4ed8">🤖 Bảng Lệnh Bot Telegram Node.js</div>
                <span class="badge badge-primary">Inline Buttons</span>
              </div>
              <div style="font-size:.79rem;color:#334155;margin-bottom:6px">
                <strong>Lệnh Admin (chỉ dùng trong chat riêng Admin DM):</strong>
              </div>
              <div class="cmd-grid">
                <div class="cmd-item"><code>/admin</code><div>Bảng điều khiển & nút duyệt nhanh</div></div>
                <div class="cmd-item"><code>/duyet</code><div>Xem & duyệt bài nộp bằng 1 chạm</div></div>
                <div class="cmd-item"><code>/hoantat ID [tiền]</code><div>Hoàn tất đối soát & cộng ví</div></div>
                <div class="cmd-item"><code>/rut</code><div>Duyệt rút tiền & tự báo Group ẩn STK</div></div>
                <div class="cmd-item"><code>/bank</code><div>Duyệt yêu cầu liên kết ngân hàng</div></div>
                <div class="cmd-item"><code>/sync</code><div>Kéo kèo mới & bắn lên Group ngay</div></div>
                <div class="cmd-item"><code>/gia % VNĐ</code><div>Đổi giá chốt (VD: <code>/gia 2 20000</code>)</div></div>
                <div class="cmd-item"><code>/thongbao ...</code><div>Phát thông báo nhanh lên Group</div></div>
              </div>
              <div style="font-size:.79rem;color:#334155;margin:12px 0 6px">
                <strong>Lệnh Thành viên (Group / Chung):</strong>
              </div>
              <div class="cmd-grid">
                <div class="cmd-item"><code>/keo</code><div>Xem kèo đang mở + nút lọc theo sàn</div></div>
                <div class="cmd-item"><code>/tim từ_khóa</code><div>Tìm kiếm kèo nhanh theo tên</div></div>
              </div>
              <div style="margin-top:11px;padding:9px 11px;border-radius:10px;background:#fff;border:1px dashed #93c5fd;font-size:.76rem;color:#475569">
                💡 Trên Vercel bấm <strong>"Bật Webhook & Menu Lệnh"</strong> là chạy 24/7 tự động. Nếu chạy trên máy/VPS riêng chỉ cần gõ <code>npm run bot</code>!
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 2: SUBMISSIONS -->
      <div id="ap-submissions" style="display:none">
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px;align-items:center">
          ${[['all', 'Tất cả'], ['pending', 'Chờ duyệt'], ['approved', 'Đã duyệt'], ['completed', 'Hoàn thành'], ['rejected', 'Từ chối']].map(([k, l], i) => `<button class="filter-pill ${i === 0 ? 'active' : ''}" data-sf="${k}">${l}</button>`).join('')}
        </div>
        <div id="a-sub-list" style="display:flex;flex-direction:column;gap:12px"></div>
      </div>

      <!-- TAB 3: WITHDRAWALS -->
      <div id="ap-withdrawals" style="display:none">
        <div style="padding:10px 14px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;margin-bottom:12px;font-size:.82rem;color:#065f46">
          🔒 Khi bấm <strong>"Đã CK & Báo Group"</strong>, hệ thống tự động thông báo chúc mừng lên Group Telegram và <strong>tự che kín số tài khoản + tên chủ thẻ</strong>.
        </div>
        <div class="table-wrap"><table class="ox-table"><thead><tr><th>Mã</th><th>Thành viên</th><th>Số tiền</th><th>Thông tin chuyển khoản</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody id="a-tb-wd"></tbody></table></div>
      </div>

      <!-- TAB 4: BANK REQUESTS -->
      <div id="ap-banks" style="display:none"><div class="table-wrap"><table class="ox-table"><thead><tr><th>Thành viên</th><th>Ngân hàng</th><th>STK</th><th>Chủ TK & Chi nhánh</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody id="a-tb-bk"></tbody></table></div></div>

      <!-- TAB 5: TASKS -->
      <div id="ap-tasks" style="display:none">
        <div style="margin-bottom:12px"><input id="a-task-q" class="form-input" style="max-width:340px;padding:8px 12px" placeholder="Tìm nhanh nhiệm vụ theo tên hoặc sàn..."></div>
        <div class="table-wrap"><table class="ox-table"><thead><tr><th>ID</th><th>Nhiệm vụ</th><th>Sàn</th><th>Giá gốc → Giá OrderX</th><th>Slot</th><th>TT</th><th>Thao tác</th></tr></thead><tbody id="a-tb-tasks"></tbody></table></div>
      </div>

      <!-- TAB 6: USERS -->
      <div id="ap-users" style="display:none">
        <div style="margin-bottom:12px"><input id="a-user-q" class="form-input" style="max-width:340px;padding:8px 12px" placeholder="Tìm thành viên theo username, email, Zalo..."></div>
        <div class="table-wrap"><table class="ox-table"><thead><tr><th>Thành viên</th><th>Vai trò / Hạng</th><th>Số dư ví</th><th>Đơn HT</th><th>Ngân hàng</th><th>Thao tác</th></tr></thead><tbody id="a-tb-us"></tbody></table></div>
      </div>

      <!-- TAB 7: LIVE SUPPORT CHAT -->
      <div id="ap-support" style="display:none">
        <div class="grid-admin-chat">
          <div id="a-rooms" style="border:1px solid var(--border);border-radius:14px;overflow-y:auto;max-height:480px;background:#f8fbff"></div>
          <div class="chat-shell" style="height:480px;min-height:400px">
            <div id="a-cmsgs" class="chat-messages"><div style="text-align:center;color:#64748b;padding:36px">Chọn hội thoại bên trái để trả lời</div></div>
            <form id="a-cform" class="chat-composer"><input id="a-cinp" class="form-input" placeholder="Nhập phản hồi cho thành viên..." style="flex:1"><button type="submit" class="btn btn-primary">Gửi</button></form>
          </div>
        </div>
      </div>
    </div>
  `;

  root.innerHTML = OX.renderAppShell('admin', html);
  OX.bindShellEvents();

  let subFilter = 'all';
  let activeRoom = null;
  let cachedTasks = [];
  let cachedUsers = [];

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

  document.querySelectorAll('[data-mp]').forEach((btn) => btn.addEventListener('click', () => {
    const [m, p, f] = btn.dataset.mp.split('|');
    document.getElementById('s-mmode').value = m;
    document.getElementById('s-pct').value = p;
    document.getElementById('s-fix').value = f;
    updateSim();
  }));

  document.getElementById('s-mode').addEventListener('change', () => {
    const m = document.getElementById('s-mode').value;
    document.getElementById('s-cred-box').style.display = m === 'credentials' ? 'grid' : 'none';
    document.getElementById('s-tok-box').style.display = m === 'token' ? 'block' : 'none';
  });

  async function loadOverview() {
    const r = await OX.api('/api/admin/overview');
    const k = r.kpis || {};
    document.getElementById('ak-tasks').textContent = `${k.synced_tasks || 0} / ${k.active_tasks || 0}`;
    document.getElementById('ak-latency').textContent = r.sync?.last_latency_ms ? `Độ trễ: ${r.sync.last_latency_ms}ms • ${r.sync.total_sync_ok || 0} lần OK` : 'Sẵn sàng đồng bộ';
    document.getElementById('ak-subs').textContent = String(k.pending_submissions || 0);
    document.getElementById('ak-wd').textContent = `${k.pending_withdrawals || 0} lệnh`;
    document.getElementById('ak-wd-amt').textContent = OX.vnd(k.pending_withdrawals_amount || 0);
    document.getElementById('ak-paid').textContent = OX.vnd(k.total_paid_rewards || 0);
    document.getElementById('ak-users').textContent = String(k.total_users || 0);
    document.getElementById('ac-sub').textContent = k.pending_submissions || 0;
    document.getElementById('ac-wd').textContent = k.pending_withdrawals || 0;
    document.getElementById('ac-bk').textContent = k.pending_bank_requests || 0;
    document.getElementById('ac-ch').textContent = k.unread_support_messages || 0;

    const sb = document.getElementById('adm-storage-badge');
    if (r.storage_mode === 'postgres') { sb.className = 'badge badge-emerald'; sb.textContent = 'PostgreSQL Persistent'; }
    else if (r.storage_mode === 'local-json') { sb.className = 'badge badge-sky'; sb.textContent = 'Local JSON DB'; }
    else { sb.className = 'badge badge-amber'; sb.textContent = 'Vercel /tmp (Cần Postgres)'; document.getElementById('a-db-tip').style.display = 'block'; }

    const bb = document.getElementById('adm-bot-badge');
    if (r.sync?.telegram_bot_username) {
      bb.className = 'badge badge-emerald';
      bb.innerHTML = `${ICONS.telegram(13)} @${OX.esc(r.sync.telegram_bot_username)}`;
    }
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

    document.getElementById('s-int').value = s.sync_interval_sec || 15;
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
    document.getElementById('tg-wdg').checked = s.tg_notify_withdrawal_group !== false;
    document.getElementById('tg-bk').checked = !!s.tg_notify_banks;
    document.getElementById('tg-sp').checked = !!s.tg_notify_support;
    document.getElementById('tg-tok-hint').textContent = s.has_telegram_token
      ? `Đã lưu Bot Token mã hóa trong DB${s.telegram_bot_username ? ' (@' + s.telegram_bot_username + ')' : ''} — để trống nếu giữ nguyên`
      : 'Nhập Bot Token từ @BotFather để kích hoạt Bot Node.js ngay tại đây';

    const whb = document.getElementById('tg-wh-badge');
    if (s.telegram_webhook_active) { whb.className = 'badge badge-emerald'; whb.textContent = 'Webhook Active'; }
    else { whb.className = 'badge badge-slate'; whb.textContent = 'Webhook chưa bật'; }

    const dot = document.getElementById('as-dot');
    dot.classList.remove('warn', 'err');
    if (s.last_sync_status === 'ok') { document.getElementById('as-head').textContent = `Đồng bộ ổn định (${s.last_fetched_count} kèo đang chạy)`; }
    else if (s.last_sync_status === 'reconnecting') { dot.classList.add('warn'); document.getElementById('as-head').textContent = 'Đang tự động kết nối lại...'; }
    else if (s.last_sync_status === 'error') { dot.classList.add('err'); document.getElementById('as-head').textContent = `Cảnh báo kết nối (${s.consecutive_failures || 0} lần thử)`; }
    else { dot.classList.add('warn'); document.getElementById('as-head').textContent = 'Sẵn sàng cấu hình đồng bộ & Bot Telegram'; }
    document.getElementById('as-sub').textContent = `${s.last_sync_message || ''}${s.last_sync_at ? ' • ' + s.last_sync_at : ''}`;
    document.getElementById('as-ok-cnt').textContent = `${s.total_sync_ok || 0} OK`;
    document.getElementById('as-lat-badge').textContent = `${s.last_latency_ms || 0}ms`;

    const acc = document.getElementById('as-acc');
    if (s.connected_account) { acc.className = 'badge badge-emerald'; acc.textContent = `${s.connected_account} (${s.connected_rank || 'none'})`; }
    else if (s.has_credentials || s.has_tokens) { acc.className = 'badge badge-primary'; acc.textContent = s.username_masked || 'Đã lưu Token'; }
    else { acc.className = 'badge badge-slate'; acc.textContent = 'Chưa kết nối'; }

    document.getElementById('a-logs').innerHTML = (logs || []).length
      ? logs.map((l) => {
          const clr = l.status === 'ok' ? '#34d399' : (l.status === 'warn' ? '#fbbf24' : '#fb7185');
          return `<div><span style="color:#94a3b8">[${OX.esc(l.created_at)}]</span> <span style="color:${clr};font-weight:700">[${OX.esc(l.status.toUpperCase())}]</span> ${OX.esc(l.message)}</div>`;
        }).join('')
      : '<span style="color:#94a3b8">[idle] Chưa có log đồng bộ. Nhập tài khoản nguồn và bấm "Đồng bộ ngay".</span>';
  }

  async function loadSync() {
    const r = await OX.api('/api/admin/sync');
    paintSync(r.settings, r.logs);
  }

  document.getElementById('f-sync').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-save-all');
    btn.disabled = true;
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
          sync_interval_sec: Number(document.getElementById('s-int').value || 15),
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
          tg_notify_withdrawal_group: document.getElementById('tg-wdg').checked,
          tg_notify_banks: document.getElementById('tg-bk').checked,
          tg_notify_support: document.getElementById('tg-sp').checked,
        },
      });
      OX.toast(r.message, 'success');
      document.getElementById('s-pass').value = '';
      document.getElementById('tg-tok').value = '';
      loadSync();
      loadOverview();
    } catch (err) { OX.toast(err.message, 'error'); }
    finally { btn.disabled = false; }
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
    try { const r = await OX.api('/api/admin/telegram/verify', { method: 'POST', body: { bot_token: document.getElementById('tg-tok').value.trim() } }); OX.toast(r.message, 'success'); loadSync(); loadOverview(); }
    catch (err) { OX.toast(err.message, 'error'); }
  });
  document.getElementById('btn-tg-wh').addEventListener('click', async () => {
    try { const r = await OX.api('/api/admin/telegram/setup-webhook', { method: 'POST' }); OX.toast(r.message, 'success'); loadSync(); }
    catch (err) { OX.toast(err.message, 'warning'); }
  });
  const sendTest = async (kind) => {
    try { const r = await OX.api('/api/admin/telegram/test', { method: 'POST', body: { kind } }); OX.toast(r.message, 'success'); }
    catch (err) { OX.toast(err.message, 'warning'); }
  };
  document.getElementById('btn-tg-t-task').addEventListener('click', () => sendTest('group_task'));
  document.getElementById('btn-tg-t-pay').addEventListener('click', () => sendTest('group_payout'));
  document.getElementById('btn-tg-t-adm').addEventListener('click', () => sendTest('admin_review'));

  // ==================== TAB 2: SUBMISSIONS (CRISP MODALS, ZERO PROMPT()) ====================
  async function loadSubs() {
    const r = await OX.api(`/api/admin/submissions?filter=${subFilter}`);
    const box = document.getElementById('a-sub-list');
    const list = r.submissions || [];
    if (!list.length) { box.innerHTML = '<div style="text-align:center;padding:34px;color:#64748b">Không có bài nộp nào trong mục này.</div>'; return; }
    box.innerHTML = list.map((s) => {
      const imgs = (s.proof_images || []).concat(s.delivery_images || []).map((u) => `<img src="${OX.esc(u)}" onclick="OX.openLightbox('${OX.esc(u)}')" style="width:48px;height:48px;border-radius:8px;object-fit:cover;cursor:zoom-in;border:1px solid var(--border-strong)">`).join('');
      const stCls = s.status === 'completed' ? 'badge-emerald' : (s.status === 'rejected' ? 'badge-rose' : (s.status === 'exported_for_review' ? 'badge-primary' : 'badge-amber'));
      return `
        <div style="padding:15px;border-radius:15px;background:#f8fbff;border:1px solid var(--border);display:flex;flex-direction:column;gap:9px">
          <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
                <strong style="color:#2563eb">@${OX.esc(s.username)}</strong>
                ${OX.platformBadge(s.platform_snapshot)}
                <span class="badge ${stCls}">${OX.esc(s.status)}</span>
                <span class="mono text-muted" style="font-size:.74rem">#${s.id} • ${OX.esc(s.created_at)}</span>
              </div>
              <div style="font-weight:700">${OX.esc(s.task_title_snapshot)}</div>
              <div class="text-secondary" style="font-size:.81rem;margin-top:2px">Đơn: <span class="mono">${OX.esc(s.order_code)}</span> • Vận đơn: <span class="mono">${OX.esc(s.tracking_code || '—')}</span> • Mua: <span class="mono">${OX.vnd(s.purchase_price)}</span> / Chốt: <span class="mono">${OX.vnd(s.target_price_snapshot)}</span></div>
            </div>
            <div class="mono text-emerald" style="font-weight:800;font-size:1.15rem">+${OX.vnd(s.status === 'completed' ? s.final_earning : s.estimated_earning)}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div style="display:flex;gap:6px;flex-wrap:wrap">${imgs || '<span class="text-muted" style="font-size:.77rem">Không có ảnh</span>'}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${s.status !== 'completed' && !s.is_admin_approved ? `<button class="btn btn-secondary btn-sm" data-rv="${s.id}|approve|0">✅ Duyệt sơ bộ</button>` : ''}
              ${s.status !== 'completed' ? `<button class="btn btn-emerald btn-sm" data-rv="${s.id}|complete|${Math.round(Number(s.estimated_earning || 0))}">💰 Hoàn thành & Cộng ví</button>` : ''}
              ${s.status !== 'completed' && s.status !== 'rejected' ? `<button class="btn btn-danger btn-sm" data-rv="${s.id}|reject|0">❌ Từ chối</button>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    box.querySelectorAll('[data-rv]').forEach((b) => b.addEventListener('click', async () => {
      const [id, action, def] = b.dataset.rv.split('|');
      if (action === 'approve') {
        try { const res = await OX.api(`/api/admin/submissions/${id}/review`, { method: 'POST', body: { action: 'approve' } }); OX.toast(res.message, 'success'); loadSubs(); loadOverview(); }
        catch (err) { OX.toast(err.message, 'error'); }
        return;
      }
      if (action === 'complete') {
        OX.showModal(`Hoàn tất đối soát đơn #${id}`, `
          <form id="mf-comp">
            <div class="form-group"><label class="form-label">Số tiền công thực nhận cộng vào ví (VNĐ) *</label><input class="form-input mono" type="number" id="mc-earn" value="${def}" required></div>
            <div class="form-group"><label class="form-label">Ghi chú đối soát</label><input class="form-input" id="mc-note" value="Đã đối soát thành công và cộng tiền"></div>
            <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-emerald">Xác nhận Cộng tiền</button></div>
          </form>
        `);
        document.getElementById('mf-comp').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            const res = await OX.api(`/api/admin/submissions/${id}/review`, { method: 'POST', body: { action: 'complete', final_earning: Number(document.getElementById('mc-earn').value), admin_note: document.getElementById('mc-note').value.trim() } });
            OX.closeModal(); OX.toast(res.message, 'success'); loadSubs(); loadOverview();
          } catch (err) { OX.toast(err.message, 'error'); }
        });
        return;
      }
      if (action === 'reject') {
        OX.showModal(`Từ chối bài nộp #${id}`, `
          <form id="mf-rej">
            <div class="form-group"><label class="form-label">Lý do từ chối *</label><textarea class="form-textarea" id="mr-note" required>Ảnh bằng chứng chưa đủ thông tin hoặc sai sản phẩm</textarea></div>
            <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-danger">Xác nhận Từ chối</button></div>
          </form>
        `);
        document.getElementById('mf-rej').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            const res = await OX.api(`/api/admin/submissions/${id}/review`, { method: 'POST', body: { action: 'reject', admin_note: document.getElementById('mr-note').value.trim() } });
            OX.closeModal(); OX.toast(res.message, 'success'); loadSubs(); loadOverview();
          } catch (err) { OX.toast(err.message, 'error'); }
        });
      }
    }));
  }

  // ==================== TAB 3: WITHDRAWALS (1-CLICK COPY STK + PRIVACY GROUP ALERT) ====================
  async function loadWd() {
    const r = await OX.api('/api/admin/withdrawals');
    document.getElementById('a-tb-wd').innerHTML = (r.withdrawals || []).map((w) => `
      <tr>
        <td class="mono">#${w.id}<div class="text-muted" style="font-size:.71rem">${OX.esc(w.created_at)}</div></td>
        <td><strong>@${OX.esc(w.username)}</strong><div class="text-muted" style="font-size:.74rem">${OX.esc(w.zalo_phone || '')}</div></td>
        <td>
          <div class="mono text-emerald" style="font-weight:800;font-size:.96rem">${OX.vnd(w.amount)}</div>
          <button type="button" class="btn btn-ghost btn-sm" style="padding:2px 6px;font-size:.72rem" data-cp="${Math.round(Number(w.amount))}">Copy tiền</button>
        </td>
        <td>
          <div style="font-weight:700">${OX.esc(w.bank_name)}</div>
          <div style="display:flex;align-items:center;gap:6px;margin-top:2px">
            <span class="mono" style="font-weight:700;color:#1d4ed8">${OX.esc(w.bank_account_number)}</span>
            <button type="button" class="btn btn-soft btn-sm" style="padding:2px 7px;font-size:.71rem" data-cp="${OX.esc(w.bank_account_number)}">Copy STK</button>
          </div>
          <div class="text-muted" style="font-size:.75rem">${OX.esc(w.bank_account_holder_name)}</div>
        </td>
        <td><span class="badge ${w.status === 'approved' ? 'badge-emerald' : (w.status === 'rejected' ? 'badge-rose' : 'badge-amber')}">${w.status === 'approved' ? 'Đã CK' : (w.status === 'rejected' ? 'Từ chối' : 'Chờ xử lý')}</span></td>
        <td>${w.status === 'pending' ? `<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-emerald btn-sm" data-wdp="${w.id}|approved">✅ Đã CK & Báo Group</button><button class="btn btn-danger btn-sm" data-wdp="${w.id}|rejected">Từ chối</button></div>` : '<span class="text-muted">—</span>'}</td>
      </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center;padding:26px;color:#64748b">Chưa có yêu cầu rút tiền nào</td></tr>';

    document.querySelectorAll('[data-cp]').forEach((b) => b.addEventListener('click', () => OX.copy(b.dataset.cp, `Đã copy: ${b.dataset.cp}`)));
    document.querySelectorAll('[data-wdp]').forEach((b) => b.addEventListener('click', async () => {
      const [id, dec] = b.dataset.wdp.split('|');
      b.disabled = true;
      try {
        const res = await OX.api(`/api/admin/withdrawals/${id}/process`, { method: 'POST', body: { decision: dec } });
        OX.toast(res.message, 'success');
        loadWd();
        loadOverview();
      } catch (err) { OX.toast(err.message, 'error'); b.disabled = false; }
    }));
  }

  // ==================== TAB 4: BANK REQUESTS ====================
  async function loadBanks() {
    const r = await OX.api('/api/admin/bank-requests');
    document.getElementById('a-tb-bk').innerHTML = (r.requests || []).map((x) => `
      <tr>
        <td><strong>@${OX.esc(x.username)}</strong></td>
        <td><strong>${OX.esc(x.requested_bank_name)}</strong></td>
        <td class="mono" style="font-weight:700">${OX.esc(x.requested_account_number)}</td>
        <td><div>${OX.esc(x.requested_account_holder_name)}</div><div class="text-muted" style="font-size:.75rem">${OX.esc(x.requested_bank_branch)}</div></td>
        <td><span class="badge ${x.status === 'approved' ? 'badge-emerald' : (x.status === 'rejected' ? 'badge-rose' : 'badge-amber')}">${OX.esc(x.status)}</span></td>
        <td>${x.status === 'pending' ? `<button class="btn btn-emerald btn-sm" data-bkp="${x.id}|approved">✅ Duyệt</button> <button class="btn btn-danger btn-sm" data-bkp="${x.id}|rejected">Từ chối</button>` : '—'}</td>
      </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b">Chưa có yêu cầu đổi ngân hàng nào</td></tr>';
    document.querySelectorAll('[data-bkp]').forEach((b) => b.addEventListener('click', async () => { const [id, dec] = b.dataset.bkp.split('|'); await OX.api(`/api/admin/bank-requests/${id}/process`, { method: 'POST', body: { decision: dec } }); OX.toast('Đã xử lý yêu cầu ngân hàng', 'success'); loadBanks(); loadOverview(); }));
  }

  // ==================== TAB 5: TASKS ====================
  function paintTasksTable() {
    const q = (document.getElementById('a-task-q')?.value || '').trim().toLowerCase();
    const list = cachedTasks.filter((t) => !q || `${t.title} ${t.platform} ${t.external_source}`.toLowerCase().includes(q));
    document.getElementById('a-tb-tasks').innerHTML = list.map((t) => {
      const d = Number(t.effective_target_price) - Number(t.base_target_price);
      const p = d !== 0
        ? `<div class="mono text-muted" style="font-size:.73rem;text-decoration:line-through">${OX.vnd(t.base_target_price)}</div><div class="mono text-emerald" style="font-weight:800">${OX.vnd(t.effective_target_price)} (${d > 0 ? '+' : ''}${OX.vnd(d)})</div>`
        : `<div class="mono" style="font-weight:700">${OX.vnd(t.effective_target_price)}</div>`;
      return `<tr><td class="mono">#${t.id}<div class="text-muted" style="font-size:.71rem">${OX.esc(t.external_source)}</div></td><td><strong>${OX.esc(t.title)}</strong></td><td>${OX.platformBadge(t.platform)}</td><td>${p}</td><td class="mono">${t.remaining_submissions ?? '∞'}</td><td><span class="badge ${t.status === 'active' ? 'badge-emerald' : 'badge-slate'}">${OX.esc(t.status)}</span></td><td><div style="display:flex;gap:5px"><button class="btn btn-secondary btn-sm" data-ts="${t.id}|${t.status === 'active' ? 'hidden' : 'active'}">${t.status === 'active' ? 'Ẩn' : 'Hiện'}</button><button class="btn btn-soft btn-sm" data-tp="${t.id}|${t.effective_target_price}">Đổi giá</button></div></td></tr>`;
    }).join('');
    document.querySelectorAll('[data-ts]').forEach((b) => b.addEventListener('click', async () => { const [id, st] = b.dataset.ts.split('|'); await OX.api(`/api/admin/tasks/${id}`, { method: 'POST', body: { status: st } }); OX.toast('Đã cập nhật trạng thái nhiệm vụ', 'success'); loadTasks(); loadOverview(); }));
    document.querySelectorAll('[data-tp]').forEach((b) => b.addEventListener('click', () => {
      const [id, cur] = b.dataset.tp.split('|');
      OX.showModal(`Ghi đè giá chốt nhiệm vụ #${id}`, `
        <form id="mf-po">
          <div class="form-group"><label class="form-label">Giá chốt mới (VNĐ) — để trống để dùng lại công thức % / VNĐ chung</label><input class="form-input mono" type="number" id="mpo-v" value="${cur}"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Lưu giá chốt</button></div>
        </form>
      `);
      document.getElementById('mf-po').addEventListener('submit', async (e) => {
        e.preventDefault();
        const v = document.getElementById('mpo-v').value.trim();
        await OX.api(`/api/admin/tasks/${id}`, { method: 'POST', body: { local_price_override: v === '' ? null : Number(v) } });
        OX.closeModal(); OX.toast('Đã cập nhật giá chốt!', 'success'); loadTasks();
      });
    }));
  }
  async function loadTasks() {
    const r = await OX.api('/api/admin/tasks');
    cachedTasks = r.tasks || [];
    paintTasksTable();
  }
  document.getElementById('a-task-q').addEventListener('input', paintTasksTable);

  // ==================== TAB 6: USERS ====================
  function paintUsersTable() {
    const q = (document.getElementById('a-user-q')?.value || '').trim().toLowerCase();
    const list = cachedUsers.filter((u) => !q || `${u.username} ${u.email} ${u.zalo_phone}`.toLowerCase().includes(q));
    document.getElementById('a-tb-us').innerHTML = list.map((u) => `
      <tr>
        <td><strong>@${OX.esc(u.username)}</strong><div class="text-muted" style="font-size:.75rem">${OX.esc(u.email)} • ${OX.esc(u.zalo_phone || '—')}</div></td>
        <td><span class="badge badge-primary">${OX.esc(u.role)}</span> <span class="badge badge-slate">${OX.esc(u.rank)}</span></td>
        <td class="mono text-emerald" style="font-weight:800">${OX.vnd(u.balance)}</td>
        <td class="mono">${u.completed_tasks_count}</td>
        <td style="font-size:.78rem">${u.has_bank_info ? `${OX.esc(u.bank_name)}<div class="mono text-muted">${OX.esc(u.bank_account_number)}</div>` : '<span class="text-muted">Chưa liên kết</span>'}</td>
        <td><button class="btn btn-soft btn-sm" data-adj="${u.id}|${OX.esc(u.username)}">+/- Ví</button></td>
      </tr>
    `).join('');
    document.querySelectorAll('[data-adj]').forEach((b) => b.addEventListener('click', () => {
      const [id, un] = b.dataset.adj.split('|');
      OX.showModal(`Điều chỉnh số dư ví @${un}`, `
        <form id="mf-adj">
          <div class="form-group"><label class="form-label">Số tiền cộng (+) hoặc trừ (-) (VNĐ) *</label><input class="form-input mono" type="number" id="ma-d" value="50000" required></div>
          <div class="form-group"><label class="form-label">Lý do hiển thị cho thành viên</label><input class="form-input" id="ma-r" value="Thưởng thành tích từ OrderX"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Xác nhận</button></div>
        </form>
      `);
      document.getElementById('mf-adj').addEventListener('submit', async (e) => {
        e.preventDefault();
        const delta = Number(document.getElementById('ma-d').value || 0);
        if (!delta) return;
        await OX.api(`/api/admin/users/${id}/adjust`, { method: 'POST', body: { balance_delta: delta, reason: document.getElementById('ma-r').value.trim() } });
        OX.closeModal(); OX.toast('Đã cập nhật số dư thành viên!', 'success'); loadUsers();
      });
    }));
  }
  async function loadUsers() {
    const r = await OX.api('/api/admin/users');
    cachedUsers = r.users || [];
    paintUsersTable();
  }
  document.getElementById('a-user-q').addEventListener('input', paintUsersTable);

  // ==================== TAB 7: LIVE SUPPORT CHAT ====================
  async function loadRooms() {
    const r = await OX.api('/api/admin/support/rooms');
    const el = document.getElementById('a-rooms');
    el.innerHTML = (r.rooms || []).map((rm) => `<div data-rm="${rm.id}" style="padding:12px;border-bottom:1px solid var(--border);cursor:pointer;background:${activeRoom === rm.id ? '#eff6ff' : 'transparent'}"><div style="display:flex;justify-content:space-between"><strong>@${OX.esc(rm.username)}</strong>${rm.unread_count ? `<span class="nav-badge">${rm.unread_count}</span>` : ''}</div><div class="text-muted" style="font-size:.77rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${OX.esc(rm.last_message)}</div></div>`).join('') || '<div style="padding:18px;color:#64748b">Chưa có hội thoại nào</div>';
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
        <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Đăng nhiệm vụ & Báo Group</button></div>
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
        <label style="display:flex;align-items:center;gap:7px;font-size:.83rem;margin-bottom:14px;cursor:pointer"><input type="checkbox" id="bc-tg" checked style="accent-color:#2563eb"> Đồng thời gửi lên Group Telegram</label>
        <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Phát thông báo</button></div>
      </form>
    `);
    document.getElementById('mf-bc').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.target));
      body.also_telegram_group = document.getElementById('bc-tg').checked;
      try { const r = await OX.api('/api/admin/notifications/broadcast', { method: 'POST', body }); OX.closeModal(); OX.toast(r.message, 'success'); }
      catch (err) { OX.toast(err.message, 'error'); }
    });
  });

  document.querySelectorAll('[data-sf]').forEach((b) => b.addEventListener('click', () => {
    subFilter = b.dataset.sf;
    document.querySelectorAll('[data-sf]').forEach((x) => x.classList.toggle('active', x === b));
    loadSubs();
  }));

  const tabLoaders = { sync: loadSync, submissions: loadSubs, tasks: loadTasks, withdrawals: loadWd, banks: loadBanks, users: loadUsers, support: loadRooms };
  document.querySelectorAll('#adm-tabs .tab-btn').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.at;
    document.querySelectorAll('#adm-tabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b));
    Object.keys(tabLoaders).forEach((k) => { const p = document.getElementById(`ap-${k}`); if (p) p.style.display = k === t ? 'block' : 'none'; });
    tabLoaders[t]?.();
  }));

  loadOverview();
  loadSync();
}
