// Public Views — pro-web-ui Crafted Landing, Guide, Clean Password Login & Register
// Zero fabricated metrics, zero AI clichés, zero demo accounts, zero OTP, zero upstream/admin leaks.
import { ICONS, OX } from './core.js';

export async function renderLanding(root) {
  let overview = { active_count: 0, bank_count: 68, preview_tasks: [], settings: OX.settings };
  try {
    overview = await OX.api('/api/public/overview');
    if (overview.settings) OX.settings = { ...OX.settings, ...overview.settings };
  } catch {}
  const sys = overview.settings || OX.settings;
  const bankCnt = overview.bank_count || 68;
  const tasks = overview.preview_tasks || [];

  const deskRows = tasks.length
    ? tasks.map((t) => `
        <a href="${OX.user ? '/tasks/' + t.id : '/register'}" data-link class="desk-row">
          <div style="min-width:0">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap">
              ${OX.platformBadge(t.platform)}
              <span class="text-muted mono" style="font-size:.75rem">Còn ${t.remaining_submissions == null ? 'mở tự do' : `${t.remaining_submissions} lượt`}</span>
            </div>
            <div style="font-weight:700;font-size:.9375rem;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${OX.esc(t.title)}</div>
          </div>
          <div style="text-align:right;flex-shrink:0">
            <div class="mono text-ok" style="font-weight:700;font-size:.9375rem">+${OX.vnd(t.earning_min)} – ${OX.vnd(t.earning_max)}</div>
            <div class="mono text-muted" style="font-size:.75rem">Chốt ${OX.vnd(t.effective_target_price)}</div>
          </div>
        </a>
      `).join('')
    : `
      <div class="empty-tasks-box compact">
        <div class="empty-tasks-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
            <path d="m3.3 7 8.7 5 8.7-5"/>
            <path d="M12 22V12"/>
          </svg>
        </div>
        <div class="empty-tasks-title" style="font-size:1rem">Hiện tại đã hết nhiệm vụ</div>
        <p class="empty-tasks-desc" style="font-size:.8125rem">Tất cả kèo hiện đã đủ lượt hoặc tạm đóng. Tạo tài khoản để nhận thông báo sớm nhất ngay khi đợt nhiệm vụ mới mở.</p>
      </div>
    `;

  const steps = [
    ['Bước 1', 'Tạo tài khoản & liên kết ngân hàng', `Đăng ký tài khoản miễn phí và xác minh số tài khoản trong danh sách ${bankCnt} ngân hàng & ví điện tử tại Việt Nam.`],
    ['Bước 2', 'Chọn kèo từ bảng điều phối', 'Xem rõ giá chốt, công ước tính, đường dẫn sản phẩm chính hãng và số lượt còn lại trước khi bấm nhận nhiệm vụ.'],
    ['Bước 3', 'Đặt đơn COD về đúng địa chỉ kho', 'Sử dụng bộ tạo số nhà/ngõ ngẫu nhiên kèm kí hiệu kho để tránh trùng đơn, chọn thanh toán khi nhận hàng (COD).'],
    ['Bước 4', 'Nộp mã đơn & ảnh chụp màn hình', 'Nhập giá mua thực tế để kiểm tra tiền công ngay trên form, đính kèm ảnh chụp đơn hàng rõ tổng thanh toán.'],
    ['Bước 5', 'Cập nhật mã vận đơn & báo đã giao', 'Điền mã vận đơn khi nhà bán giao hàng và gửi ảnh xác nhận giao thành công để bộ phận kho đối soát.'],
    ['Bước 6', 'Nhận tiền công & rút về tài khoản', `Tiền công tự động cộng vào ví sau đối soát. Tạo lệnh rút từ ${OX.vnd(sys.min_withdrawal)} về ngân hàng đã xác minh.`],
  ];

  const faqs = [
    ['Tham gia đặt đơn có cần nạp tiền hay ứng vốn trước không?', 'Không. Phí tham gia là 0 ₫. Toàn bộ đơn hàng đặt theo hình thức thanh toán khi nhận hàng (COD) và kho nhận của OrderX trực tiếp thanh toán cho đơn vị vận chuyển.'],
    ['Tiền công mỗi đơn được tính như thế nào?', 'Công thực nhận = Giá chốt của nhiệm vụ − Giá bạn thanh toán thực tế trên sàn (+ tiền thưởng kèo nếu có). Bạn săn được giá mua càng thấp nhờ voucher thì tiền công càng cao.'],
    ['Hạn mức rút tiền và thời gian nhận khoản chuyển là bao lâu?', `Mức rút tối thiểu hiện tại là ${OX.vnd(sys.min_withdrawal)} (hỗ trợ ${bankCnt} ngân hàng và ví điện tử Việt Nam). ${sys.withdrawal_schedule_note}.`],
    ['Chương trình giới thiệu thành viên tính hoa hồng ra sao?', `Khi thành viên bạn mời hoàn thành đơn đầu tiên, bạn nhận thưởng kích hoạt ${OX.vnd(sys.referral_activation_bonus)} và hưởng ${sys.referral_commission_percent}% hoa hồng trên mỗi đơn hoàn thành sau đó.`],
  ];

  const html = `
    <section class="landing-hero">
      <div class="container">
        <div class="landing-hero-grid">
          <div>
            <h1 class="landing-h1">Điều phối đơn săn sale về kho tổng, đối soát minh bạch mỗi ngày</h1>
            <p class="landing-lead">Chọn kèo đang mở trên Shopee, TikTok Shop, Lazada hoặc Tiki. Đặt đơn COD về địa chỉ kho OrderX, không cần ứng vốn, nhận phần chênh lệch trực tiếp về ví.</p>
            <div style="display:flex;gap:12px;flex-wrap:wrap">
              <a href="${OX.user ? '/tasks' : '/register'}" data-link class="btn btn-primary btn-lg">${OX.user ? 'Mở danh sách nhiệm vụ' : 'Tạo tài khoản nhận kèo'}</a>
              <a href="/guide" data-link class="btn btn-secondary btn-lg">Xem quy trình đặt đơn</a>
            </div>

            <div class="landing-facts">
              <div><div class="fact-label">Phí tham gia</div><div class="fact-val mono">0 ₫ (Kho tự trả COD)</div></div>
              <div><div class="fact-label">Mức rút tối thiểu</div><div class="fact-val mono">${OX.vnd(sys.min_withdrawal)}</div></div>
              <div><div class="fact-label">Thanh toán hỗ trợ</div><div class="fact-val">${bankCnt} ngân hàng & ví</div></div>
            </div>
          </div>

          <div class="desk-preview" aria-label="Bảng kèo đang mở">
            <div class="desk-preview-bar">
              <span style="display:inline-flex;align-items:center;gap:8px"><span class="live-dot"></span><span>${(overview.active_count || 0) > 0 ? `Bảng kèo đang mở (${overview.active_count})` : 'Bảng kèo đang mở • Hết nhiệm vụ'}</span></span>
              <span class="mono">Công = Giá chốt − Giá mua</span>
            </div>
            <div>${deskRows}</div>
          </div>
        </div>
      </div>
    </section>

    <section id="nen-tang" class="section-band">
      <div class="container">
        <div class="section-head">
          <h2>Bốn sàn thương mại điện tử đang hoạt động</h2>
          <p>Mỗi kèo đều cung cấp đường dẫn sản phẩm trực tiếp, số lượng cần đặt và yêu cầu cụ thể cho từng sàn.</p>
        </div>
        <div class="platform-strip">
          <div class="platform-tile">
            <div style="display:flex;align-items:center;gap:10px">${ICONS.tiktok(28)}<strong>TikTok Shop</strong></div>
            <p class="text-secondary" style="margin:0;font-size:.875rem">Tập trung nhóm hàng sữa, mẹ bé và mỹ phẩm chính hãng áp voucher Live 15%–20%.</p>
          </div>
          <div class="platform-tile">
            <div style="display:flex;align-items:center;gap:10px">${ICONS.shopee(28)}<strong>Shopee Mall</strong></div>
            <p class="text-secondary" style="margin:0;font-size:.875rem">Kết hợp Voucher Xtra, mã cửa hàng và Freeship khung giờ 0h, 12h, 20h hằng ngày.</p>
          </div>
          <div class="platform-tile">
            <div style="display:flex;align-items:center;gap:10px">${ICONS.lazada(28)}<strong>LazMall</strong></div>
            <p class="text-secondary" style="margin:0;font-size:.875rem">Các đơn hàng giá trị lớn áp mã tích lũy và hoàn xu, biên độ công cao.</p>
          </div>
          <div class="platform-tile">
            <div style="display:flex;align-items:center;gap:10px">${ICONS.tiki(28)}<strong>Tiki Trading</strong></div>
            <p class="text-secondary" style="margin:0;font-size:.875rem">Giao hàng nhanh tại nội thành, thời gian đối soát và cộng công ngắn.</p>
          </div>
        </div>
      </div>
    </section>

    <section id="quy-trinh" class="section-band alt">
      <div class="container">
        <div class="section-head">
          <h2>Quy trình nhận đơn và đối soát gồm 6 bước</h2>
          <p>Mọi thao tác từ nhận nhiệm vụ, nộp bằng chứng đến theo dõi lệnh rút tiền đều thực hiện trên một tài khoản duy nhất.</p>
        </div>
        <div class="step-list">
          ${steps.map(([n, t, d]) => `
            <div class="step-item">
              <span class="step-num mono">${n}</span>
              <h3 style="font-size:1rem;margin-bottom:6px">${t}</h3>
              <p class="text-secondary" style="margin:0;font-size:.875rem">${d}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <section id="faq" class="section-band">
      <div class="container" style="max-width:820px">
        <div class="section-head">
          <h2>Câu hỏi thường gặp</h2>
          <p>Những quy định quan trọng cần nắm trước khi bắt đầu nhận đơn đầu tiên.</p>
        </div>
        <div class="faq-list">
          ${faqs.map(([q, a]) => `
            <details class="faq-item">
              <summary><span>${q}</span><span class="text-accent" aria-hidden="true">+</span></summary>
              <p>${a}</p>
            </details>
          `).join('')}
        </div>
      </div>
    </section>

    <footer style="background:var(--surface);border-top:1px solid var(--line);padding:28px 0;font-size:.875rem;color:var(--muted)">
      <div class="container" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px">
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">${ICONS.orderx(34)}<div style="font-size:.8125rem">${OX.esc(sys.site_tagline || 'Hệ thống điều phối đơn săn sale & đối soát kho')}</div></div>
        <div style="display:flex;gap:20px;font-weight:500">
          <a href="/guide" data-link>Hướng dẫn</a>
          <a href="/login" data-link>Đăng nhập</a>
          <a href="/register" data-link>Tạo tài khoản</a>
        </div>
      </div>
    </footer>
  `;

  root.innerHTML = OX.renderGuestShell(html);
}

export async function renderGuide(root) {
  const sys = OX.settings;
  const bankCnt = OX.banks?.length || 68;
  const inner = `
    <div class="${OX.user ? '' : 'container'}" style="${OX.user ? '' : 'padding-top:32px;padding-bottom:64px'}">
      <div class="page-head">
        <div>
          <h1>Hướng dẫn đặt đơn và chụp bằng chứng</h1>
          <p>Quy chuẩn đối soát giúp bài nộp được duyệt nhanh và hạn chế tối đa sai sót khi đặt hàng về kho.</p>
        </div>
        <a href="${OX.user ? '/tasks' : '/register'}" data-link class="btn btn-primary btn-sm">${OX.user ? 'Mở danh sách nhiệm vụ' : 'Tạo tài khoản ngay'}</a>
      </div>

      <div class="grid-2" style="margin-bottom:24px">
        <div class="panel">
          <h2 class="panel-title text-ok" style="margin-bottom:12px">Yêu cầu ảnh bằng chứng hợp lệ</h2>
          <ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.875rem;line-height:1.8">
            <li>Hiển thị rõ tên người nhận, số điện thoại và địa chỉ kho có đúng Kí hiệu nhiệm vụ.</li>
            <li>Hiển thị đầy đủ tên sản phẩm, phân loại, số lượng đặt và quà tặng kèm (nếu yêu cầu).</li>
            <li>Thể hiện rõ mã đơn hàng và tổng số tiền thanh toán cuối khớp với Giá mua đã nhập.</li>
          </ul>
        </div>
        <div class="panel">
          <h2 class="panel-title text-danger" style="margin-bottom:12px">Lỗi thường gặp khiến bài bị từ chối</h2>
          <ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.875rem;line-height:1.8">
            <li>Mua sai đường dẫn sản phẩm hoặc chọn sai số lượng, phân loại so với mô tả kèo.</li>
            <li>Không dùng nút "Đổi ngẫu nhiên" số nhà/ngõ dẫn đến sàn hủy do trùng địa chỉ.</li>
            <li>Thiếu kí hiệu kho trên đơn hàng hoặc nộp trùng mã đơn đã gửi trước đó.</li>
          </ul>
        </div>
      </div>

      <div class="panel" style="margin-bottom:24px">
        <h2 class="panel-title" style="margin-bottom:14px">Lệnh tra cứu nhanh trên nhóm Telegram OrderX</h2>
        <div class="table-wrap">
          <table class="ox-table">
            <thead><tr><th>Lệnh</th><th>Chức năng</th></tr></thead>
            <tbody>
              <tr><td class="mono">/keo</td><td>Xem danh sách các kèo đang mở và lọc nhanh theo sàn TikTok, Shopee, Lazada, Tiki.</td></tr>
              <tr><td class="mono">/tim [từ khóa]</td><td>Tìm nhanh nhiệm vụ đang mở theo tên sản phẩm hoặc sàn (ví dụ: <code>/tim ensure</code>).</td></tr>
              <tr><td class="mono">/help</td><td>Hiển thị hướng dẫn tương tác trực tiếp với Bot.</td></tr>
            </tbody>
          </table>
        </div>
        <p class="text-secondary" style="margin:12px 0 0;font-size:.8125rem">
          Lưu ý bảo mật: Thông báo giải ngân rút tiền trên nhóm cộng đồng tự động ẩn tên chủ thẻ và chỉ hiển thị 3 số cuối tài khoản để bảo vệ thông tin thành viên.
        </p>
      </div>

      <div class="panel">
        <h2 class="panel-title" style="margin-bottom:12px">Chính sách tài chính & Cài đặt ra màn hình điện thoại</h2>
        <div class="grid-2" style="font-size:.875rem;color:var(--text-secondary)">
          <div>
            <strong style="color:var(--text)">Rút tiền & Ngân hàng</strong>
            <p style="margin:6px 0 0">Hỗ trợ ${bankCnt} ngân hàng và ví điện tử Việt Nam. Mức rút tối thiểu hiện tại là <strong class="mono" style="color:var(--text)">${OX.vnd(sys.min_withdrawal)}</strong>. ${OX.esc(sys.withdrawal_schedule_note)}.</p>
          </div>
          <div>
            <strong style="color:var(--text)">Lưu ứng dụng web ra màn hình chính</strong>
            <p style="margin:6px 0 0">Trên iPhone (Safari): chọn Chia sẻ → Thêm vào màn hình chính. Trên Android (Chrome): chọn biểu tượng ⋮ → Cài đặt ứng dụng.</p>
          </div>
        </div>
      </div>
    </div>
  `;

  if (OX.user) {
    OX.mountAppShell(root, 'guide', inner);
  } else {
    root.innerHTML = OX.renderGuestShell(inner);
  }
}

export function renderLogin(root) {
  const sys = OX.settings;
  const html = `
    <div class="auth-page">
      <div class="auth-aside">
        <div style="max-width:420px">
          <h2 style="font-size:1.75rem;margin-bottom:12px">Bàn làm việc tập trung cho người săn sale chuyên nghiệp</h2>
          <p class="text-secondary" style="margin:0 0 24px">Theo dõi kèo đang mở theo thời gian thực, tính tiền công tự động trên từng đơn và đối soát lịch sử rút tiền rõ ràng.</p>
          <div style="display:flex;flex-direction:column;gap:12px;font-size:.875rem;color:var(--text-secondary)">
            <div style="padding:12px 14px;background:var(--surface);border:1px solid var(--line);border-radius:8px"><strong style="color:var(--text)">Cập nhật tức thì</strong> — Số dư ví, trạng thái duyệt đơn và tin nhắn hỗ trợ cập nhật trực tiếp mà không cần tải lại trang.</div>
            <div style="padding:12px 14px;background:var(--surface);border:1px solid var(--line);border-radius:8px"><strong style="color:var(--text)">Bảo mật ngân hàng</strong> — Hỗ trợ 68 ngân hàng và ví điện tử Việt Nam, thông tin số tài khoản luôn được bảo vệ riêng tư.</div>
          </div>
        </div>
      </div>

      <div class="auth-main">
        <div class="auth-card">
          <div style="margin-bottom:20px">
            <img src="/assets/img/logo-orderx.png" alt="OrderX" class="brand-logo-lg" style="margin-bottom:14px">
            <h1 style="font-size:1.375rem;margin-bottom:4px">Đăng nhập tài khoản</h1>
            <p class="text-secondary" style="margin:0;font-size:.875rem">Nhập tài khoản và mật khẩu của bạn để tiếp tục</p>
          </div>

          <form id="f-login" autocomplete="on">
            <div class="field">
              <label class="field-label" for="lg-u">Tên đăng nhập, Email hoặc SĐT Zalo</label>
              <input id="lg-u" class="input" name="username" required autocomplete="username" placeholder="Nhập thông tin đăng nhập">
            </div>
            <div class="field">
              <label class="field-label" for="lg-p">Mật khẩu</label>
              <div class="pw-wrap">
                <input id="lg-p" class="input" type="password" name="password" required autocomplete="current-password" placeholder="Nhập mật khẩu">
                <button type="button" class="pw-eye" id="lg-eye" aria-label="Hiện hoặc ẩn mật khẩu">${ICONS.eye(18)}</button>
              </div>
            </div>
            <button type="submit" id="lg-btn" class="btn btn-primary btn-lg" style="width:100%">Đăng nhập</button>
          </form>

          <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:.875rem">
            <span class="text-secondary">Chưa có tài khoản? <a href="/register" data-link style="color:var(--accent);font-weight:700">Tạo tài khoản</a></span>
            <a href="/guide" data-link style="color:var(--muted)">Hướng dẫn</a>
          </div>
        </div>
      </div>
    </div>
  `;
  root.innerHTML = OX.renderGuestShell(html);

  document.getElementById('lg-eye')?.addEventListener('click', () => {
    const inp = document.getElementById('lg-p');
    if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
  });

  document.getElementById('f-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('lg-btn');
    btn.disabled = true;
    btn.textContent = 'Đang xác thực...';
    try {
      const res = await OX.api('/api/auth/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      if (res.user?.role === 'admin') {
        window.location.href = '/admin';
        return;
      }
      OX.user = res.user;
      const me = await OX.api('/api/auth/me').catch(() => null);
      if (me) {
        OX.user = me.user || OX.user;
        OX.community = me.community || {};
        OX.settings = { ...OX.settings, ...(me.settings || {}) };
        OX.banks = me.banks || [];
        OX.ranks = me.ranks || {};
        OX.latestEventId = Number(me.latest_event_id || 0);
      }
      OX.toast('Đăng nhập thành công', 'success');
      OX.startRealtime();
      if (OX.needsTelegramVerify()) {
        OX.go('/verify-telegram');
      } else {
        OX.go('/tasks');
        OX.maybeShowEntryPopup(false);
      }
    } catch (err) {
      OX.toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Đăng nhập';
    }
  });
}

export function renderRegister(root) {
  const ref = new URLSearchParams(window.location.search).get('ref') || '';
  const sys = OX.settings;
  const html = `
    <div class="auth-page">
      <div class="auth-aside">
        <div style="max-width:420px">
          <h2 style="font-size:1.75rem;margin-bottom:12px">Tạo tài khoản OrderX</h2>
          <p class="text-secondary" style="margin:0 0 20px">Nhận đơn săn sale cập nhật theo thời gian thực, đối soát minh bạch và chia sẻ mã giới thiệu nhận hoa hồng ${sys.referral_commission_percent}% trọn đời.</p>
          <ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.875rem;line-height:1.9">
            <li>Phí tham gia 0 ₫, kho nhận hàng tự thanh toán COD.</li>
            <li>Công cụ tạo địa chỉ kho và tính tiền công ngay khi nhập giá mua.</li>
            <li>Rút tiền linh hoạt từ ${OX.vnd(sys.min_withdrawal)} về 68 ngân hàng & ví VN.</li>
          </ul>
        </div>
      </div>

      <div class="auth-main">
        <div class="auth-card" style="max-width:500px">
          <div style="margin-bottom:18px">
            <img src="/assets/img/logo-orderx.png" alt="OrderX" class="brand-logo" style="margin-bottom:12px">
            <h1 style="font-size:1.375rem;margin-bottom:4px">Tạo tài khoản mới</h1>
            <p class="text-secondary" style="margin:0;font-size:.875rem">Đã có tài khoản? <a href="/login" data-link style="color:var(--accent);font-weight:700">Đăng nhập</a></p>
          </div>
          <form id="f-reg">
            <div class="grid-2">
              <div class="field"><label class="field-label" for="rg-u">Tên đăng nhập *</label><input id="rg-u" class="input" name="username" required pattern="[a-zA-Z0-9_]{3,32}" placeholder="vd: minhkhoi99"></div>
              <div class="field"><label class="field-label" for="rg-z">SĐT Zalo *</label><input id="rg-z" class="input" name="zalo_phone" type="tel" required placeholder="09xxxxxxxx"></div>
            </div>
            <div class="field"><label class="field-label" for="rg-e">Email *</label><input id="rg-e" class="input" type="email" name="email" required placeholder="you@gmail.com"></div>
            <div class="grid-2">
              <div class="field"><label class="field-label" for="rg-p">Mật khẩu *</label><input id="rg-p" class="input" type="password" name="password" minlength="6" required placeholder="Tối thiểu 6 ký tự"></div>
              <div class="field"><label class="field-label" for="rg-cp">Xác nhận mật khẩu *</label><input id="rg-cp" class="input" type="password" name="confirm_password" minlength="6" required placeholder="Nhập lại mật khẩu"></div>
            </div>
            <div class="field"><label class="field-label" for="rg-ref">Mã giới thiệu (nếu có)</label><input id="rg-ref" class="input mono" name="referrer_code" value="${OX.esc(ref)}" placeholder="Không bắt buộc"></div>
            <button type="submit" id="rg-btn" class="btn btn-primary btn-lg" style="width:100%">Tạo tài khoản</button>
          </form>
        </div>
      </div>
    </div>
  `;
  root.innerHTML = OX.renderGuestShell(html);
  document.getElementById('f-reg').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('rg-btn');
    btn.disabled = true;
    btn.textContent = 'Đang tạo tài khoản...';
    try {
      const res = await OX.api('/api/auth/register', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      OX.user = res.user;
      const me = await OX.api('/api/auth/me').catch(() => null);
      if (me) {
        OX.user = me.user || OX.user;
        OX.community = me.community || {};
        OX.settings = { ...OX.settings, ...(me.settings || {}) };
        OX.banks = me.banks || [];
        OX.ranks = me.ranks || {};
        OX.latestEventId = Number(me.latest_event_id || 0);
      }
      OX.toast(OX.needsTelegramVerify() ? 'Tạo tài khoản thành công — vui lòng xác thực Bot Telegram' : 'Tạo tài khoản thành công', 'success');
      OX.startRealtime();
      if (OX.needsTelegramVerify()) {
        OX.go('/verify-telegram');
      } else {
        OX.go('/tasks');
        OX.maybeShowEntryPopup(false);
      }
    } catch (err) {
      OX.toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Tạo tài khoản';
    }
  });
}
