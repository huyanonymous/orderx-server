// Public Views: Landing Page, Full Guide Page, Login/OTP/Forgot, Register
import { ICONS, OX } from './core.js';

export async function renderLanding(root) {
  let overview = { active_count: 4, user_count: 10423, preview_tasks: [] };
  try { overview = await OX.api('/api/public/overview'); } catch {}

  const previewHtml = (overview.preview_tasks || []).map((t) => `
    <div class="task-card">
      <div class="task-card-top">
        ${OX.platformBadge(t.platform)}
        <span class="badge badge-emerald mono">Còn ${t.remaining_submissions == null ? '∞' : t.remaining_submissions} slot</span>
      </div>
      <h3 class="task-title">${OX.esc(t.title)}</h3>
      <div class="task-metrics">
        <div class="metric-box profit"><div class="metric-box-label">Công dự kiến</div><div class="metric-box-val mono">${OX.vnd(t.earning_min)} – ${OX.vnd(t.earning_max)}</div></div>
        <div class="metric-box"><div class="metric-box-label">Giá chốt</div><div class="metric-box-val mono">${OX.vnd(t.effective_target_price)}</div></div>
      </div>
      <a href="${OX.user ? '/tasks/' + t.id : '/register'}" data-link class="btn btn-soft btn-sm" style="width:100%">${OX.user ? 'Xem & Nhận kèo →' : 'Đăng nhập nhận kèo →'}</a>
    </div>
  `).join('');

  const steps = [
    ['01', 'Tạo tài khoản miễn phí', 'Đăng ký trong 30 giây (Người dùng hoặc Trưởng nhóm) và liên kết tài khoản ngân hàng chính chủ.'],
    ['02', 'Nhận nhiệm vụ Realtime', 'Chọn kèo đang mở với giá chốt minh bạch, link sản phẩm chính hãng, ảnh mẫu & địa chỉ kho rõ ràng.'],
    ['03', 'Đặt đơn COD về kho', 'Dùng công cụ tạo địa chỉ kho 1 chạm chống trùng sàn, áp mã voucher tốt nhất và chọn thanh toán COD.'],
    ['04', 'Nộp ảnh & Mã đơn hàng', 'Nhập giá mua thực tế (hệ thống tự động tính công), mã đơn hàng và ảnh chụp màn hình lên OrderX.'],
    ['05', 'Thêm vận đơn & Báo giao', 'Cập nhật mã vận đơn khi shop gửi hàng và bấm "Báo đã giao" ngay khi giao thành công để đối soát nhanh.'],
    ['06', 'Đối soát & Rút tiền 24h', 'Tiền công tự động cộng vào ví OrderX. Rút tiền linh hoạt từ 20.001đ về 43 ngân hàng Việt Nam.'],
  ];

  const faqs = [
    ['Tham gia OrderX có cần đặt cọc hay mất phí không?', 'Hoàn toàn MIỄN PHÍ 0đ. Bạn không phải nạp tiền hay ứng tiền hàng; toàn bộ đơn hàng được đặt hình thức COD và kho nhận của OrderX trực tiếp thanh toán khi nhận hàng.'],
    ['Thu nhập trung bình và mức rút tối thiểu là bao nhiêu?', 'Mỗi đơn săn sale thành công mang về 10.000đ – 500.000đ (trung bình 3–10 triệu/tháng). Mức rút tối thiểu chỉ 20.001 VNĐ, xử lý chuyển khoản cuối mỗi ngày về 43 ngân hàng Việt Nam.'],
    ['Thời gian đối soát đơn hàng mất bao lâu?', 'Sau khi đơn giao tới kho và bạn bấm "Báo đã giao" kèm ảnh xác nhận, hệ thống đối soát trong 12 giờ đến 7 ngày tùy kho và tự động cộng thẳng vào ví OrderX.'],
    ['Làm sao để nhận thông báo đơn hàng & kèo mới lên Group Telegram?', 'Admin cấu hình Bot Token & Group Chat ID trực tiếp trong trang Admin → kích hoạt Webhook 1 chạm là Bot tự báo realtime 24/7.'],
  ];

  const html = `
    <section class="hero-wrapper">
      <div class="container">
        <div class="hero-card">
          <div class="hero-mobile-visual"><img src="/assets/images/hero-banner.jpg" alt="OrderX Săn Sale"></div>
          <div style="max-width:650px;position:relative;z-index:2">
            <div class="hero-eyebrow"><span class="pulse-dot"></span><span>ĐỒNG BỘ REALTIME • BOT TELEGRAM • THANH TOÁN 24H</span></div>
            <h1 class="hero-title">Săn Sale Chuyên Nghiệp.<br><span class="grad">Thu Nhập Tự Động Cùng OrderX.</span></h1>
            <p class="hero-desc">Nền tảng kết nối cao thủ săn sale với hệ thống kho tổng lớn nhất trên <strong>Shopee, TikTok Shop, Lazada & Tiki</strong>. Đặt đơn về kho — kho tự trả COD — nhận hoa hồng <strong>10.000đ – 500.000đ/đơn</strong>.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
              <a href="${OX.user ? '/tasks' : '/register'}" data-link class="btn btn-primary btn-lg">${OX.user ? 'Vào săn kèo ngay →' : 'Đăng ký miễn phí ngay →'}</a>
              <a href="/guide" data-link class="btn btn-secondary btn-lg">Xem hướng dẫn</a>
              <a href="/guide#telegram-bot" data-link class="social-pill" style="padding:11px 15px;font-size:.86rem">${ICONS.telegram(18)}<span>Bot Telegram</span></a>
            </div>
            <div class="hero-stats">
              <div><div class="hero-stat-val mono">${Number(overview.user_count || 10423).toLocaleString('vi-VN')}+</div><div class="hero-stat-lbl">Thành viên hoạt động</div></div>
              <div><div class="hero-stat-val mono text-emerald">95.8%</div><div class="hero-stat-lbl">Tỷ lệ duyệt bài</div></div>
              <div><div class="hero-stat-val mono text-blue">24h</div><div class="hero-stat-lbl">Rút tiền siêu tốc</div></div>
              <div><div class="hero-stat-val mono text-amber">${overview.active_count || 0}+</div><div class="hero-stat-lbl">Kèo đang mở Live</div></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="nen-tang" style="padding:16px 0 38px">
      <div class="container">
        <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:18px;flex-wrap:wrap">
          <div><span class="badge badge-sky" style="margin-bottom:8px">ĐA SÀN TMĐT</span><h2 style="margin:0;font-size:1.55rem;font-weight:800">Tích Hợp 4 Sàn Lớn Nhất Việt Nam</h2></div>
          <a href="/guide#meo-san-sale" data-link class="btn btn-soft btn-sm">Mẹo săn voucher →</a>
        </div>
        <div class="platform-logo-strip">
          <a href="/register" data-link class="platform-card"><div>${ICONS.shopee(42)}</div><div><div style="font-weight:800">Shopee Mall</div><div class="text-secondary" style="font-size:.82rem">Voucher Xtra, Mã Live & Freeship đơn đều mỗi ngày</div></div></a>
          <a href="/register" data-link class="platform-card"><div>${ICONS.tiktok(42)}</div><div><div style="font-weight:800">TikTok Shop</div><div class="text-secondary" style="font-size:.82rem">Deal sữa, mỹ phẩm Flash Sale công cao vượt trội</div></div></a>
          <a href="/register" data-link class="platform-card"><div>${ICONS.lazada(42)}</div><div><div style="font-weight:800">LazMall</div><div class="text-secondary" style="font-size:.82rem">Voucher tích lũy & điện tử công lên tới 500K/đơn</div></div></a>
          <a href="/register" data-link class="platform-card"><div>${ICONS.tiki(42)}</div><div><div style="font-weight:800">Tiki Trading</div><div class="text-secondary" style="font-size:.82rem">Giao nhanh 2H, đối soát hoàn thành chỉ 12–24h</div></div></a>
        </div>
      </div>
    </section>

    ${previewHtml ? `
      <section style="padding:12px 0 42px">
        <div class="container">
          <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin-bottom:18px;flex-wrap:wrap">
            <div><span class="badge badge-emerald" style="margin-bottom:8px"><span class="pulse-dot" style="width:6px;height:6px"></span> ĐỒNG BỘ REALTIME</span><h2 style="margin:0;font-size:1.55rem;font-weight:800">Kèo Săn Sale Đang Mở Ngay Lúc Này</h2></div>
            <a href="/tasks" data-link class="btn btn-primary btn-sm">Xem tất cả →</a>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:16px">${previewHtml}</div>
        </div>
      </section>
    ` : ''}

    <section id="quy-trinh" style="padding:20px 0 42px">
      <div class="container">
        <div style="text-align:center;max-width:660px;margin:0 auto 28px">
          <span class="badge badge-primary" style="margin-bottom:8px">QUY TRÌNH CHUẨN 6 BƯỚC</span>
          <h2 style="font-size:1.85rem;font-weight:800;margin:0 0 8px">Kiếm Tiền Săn Sale Chưa Bao Giờ Dễ Đến Thế</h2>
          <p class="text-secondary" style="margin:0">Không bỏ vốn nhập hàng — Kho hàng của OrderX tự trả toàn bộ tiền COD.</p>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(285px,1fr));gap:15px">
          ${steps.map(([n, t, d]) => `
            <div class="card" style="padding:20px">
              <div class="mono" style="display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:12px;background:var(--gradient-soft-blue);border:1px solid #bfdbfe;color:#2563eb;font-weight:800;margin-bottom:10px">${n}</div>
              <h3 style="margin:0 0 6px;font-size:1.02rem;color:#0f172a">${t}</h3>
              <p class="text-secondary" style="margin:0;font-size:.87rem">${d}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <section style="padding:10px 0 42px">
      <div class="container">
        <div class="promo-banner" style="padding:28px 32px;margin-bottom:20px">
          <div style="max-width:640px">
            <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">
              <span class="badge badge-sky">${ICONS.telegram(14)} Bot Telegram Group Realtime</span>
              <span class="badge badge-primary">${ICONS.vercel(11)} Chạy 100% Trên Vercel</span>
            </div>
            <h2 style="margin:0 0 8px;font-size:1.48rem;font-weight:800">Nhận Thông Báo Kèo Mới & Đơn Hàng Lên Group Telegram</h2>
            <p class="text-secondary" style="margin:0 0 16px;font-size:.91rem">Không bao giờ bỏ lỡ kèo công cao! Bot Telegram tích hợp trực tiếp trong Admin OrderX tự bắn thông báo ngay khi có đơn hàng mới hoặc kèo mới đồng bộ.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <a href="/guide#telegram-bot" data-link class="btn btn-primary">Hướng dẫn Bot Telegram →</a>
              <a href="/register" data-link class="btn btn-secondary">Tạo tài khoản ngay</a>
            </div>
          </div>
        </div>

        <div class="grid-split-wide">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Lợi thế hợp tác Đôi Bên Cùng Có Lợi</h3><span class="badge badge-emerald">0đ Phí Tham Gia</span></div>
            <div class="grid-2">
              <div style="padding:14px;border-radius:13px;background:#f8fbff;border:1px solid var(--border)"><strong>Kho tự trả tiền COD</strong><div class="text-secondary" style="font-size:.83rem;margin-top:4px">Không ứng vốn — kho trực tiếp nhận hàng và thanh toán cho shipper.</div></div>
              <div style="padding:14px;border-radius:13px;background:#f8fbff;border:1px solid var(--border)"><strong>Máy tính công & Địa chỉ 1 chạm</strong><div class="text-secondary" style="font-size:.83rem;margin-top:4px">Tự tính lợi nhuận & tạo ngẫu nhiên số nhà/ngõ chống quét trùng sàn.</div></div>
              <div style="padding:14px;border-radius:13px;background:#f8fbff;border:1px solid var(--border)"><strong>Tự động thăng hạng VIP</strong><div class="text-secondary" style="font-size:.83rem;margin-top:4px">Silver → Gold → Diamond tự nâng khi đủ đơn & ngày hoạt động.</div></div>
              <div style="padding:14px;border-radius:13px;background:#f8fbff;border:1px solid var(--border)"><strong>Hoa hồng 10K + 5% trọn đời</strong><div class="text-secondary" style="font-size:.83rem;margin-top:4px">Mời bạn bè nhận thưởng kích hoạt & hoa hồng thụ động mãi mãi.</div></div>
            </div>
          </div>
          <div class="card" style="border-color:#bae6fd;background:linear-gradient(180deg,#ffffff 0%,#f0f9ff 100%)">
            <div class="card-header"><h3 class="card-title">Checklist Khởi Động</h3><span class="badge badge-primary mono" id="chk-progress">0/4</span></div>
            <div id="onboarding-checklist" style="display:flex;flex-direction:column;gap:8px">
              ${['Tạo tài khoản & cập nhật số Zalo', 'Liên kết ngân hàng (43 ngân hàng VN)', 'Nhận kèo đầu tiên & nộp bằng chứng', 'Đối soát & rút khoản tiền đầu tiên'].map((l) => `
                <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:11px;background:#fff;border:1px solid var(--border);cursor:pointer;font-size:.85rem">
                  <input type="checkbox" class="ob-chk" style="width:16px;height:16px;accent-color:#2563eb"><span>${l}</span>
                </label>
              `).join('')}
            </div>
            <a href="/register" data-link class="btn btn-primary" style="width:100%;margin-top:14px">Bắt đầu miễn phí →</a>
          </div>
        </div>
      </div>
    </section>

    <section id="faq" style="padding:16px 0 60px">
      <div class="container" style="max-width:860px">
        <div style="text-align:center;margin-bottom:22px"><span class="badge badge-sky" style="margin-bottom:6px">GIẢI ĐÁP NHANH</span><h2 style="margin:0;font-size:1.68rem;font-weight:800">Câu Hỏi Thường Gặp</h2></div>
        <div style="display:flex;flex-direction:column;gap:11px">
          ${faqs.map(([q, a]) => `
            <details class="card" style="padding:16px 18px;cursor:pointer">
              <summary style="font-weight:700;font-size:.94rem;list-style:none;display:flex;justify-content:space-between;align-items:center;color:#0f172a"><span>${q}</span><span class="faq-plus">+</span></summary>
              <p class="text-secondary" style="margin:10px 0 0;font-size:.88rem">${a}</p>
            </details>
          `).join('')}
        </div>
      </div>
    </section>

    <footer style="background:#fff;border-top:1px solid var(--border);padding:30px 0;color:#64748b;font-size:.85rem">
      <div class="container" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px">
        <div style="display:flex;align-items:center;gap:10px">${ICONS.orderx(28)}<div><strong style="color:#0f172a">OrderX Platform</strong><div style="font-size:.77rem">Hệ thống săn sale, đồng bộ realtime & Bot Telegram</div></div></div>
        <div style="display:flex;gap:16px;font-weight:600;flex-wrap:wrap">
          <a href="/guide" data-link>Hướng dẫn</a><a href="/register" data-link>Đăng ký</a><a href="/login" data-link>Đăng nhập</a>
        </div>
      </div>
    </footer>
  `;

  root.innerHTML = OX.renderGuestShell(html);
  document.getElementById('onboarding-checklist')?.addEventListener('change', () => {
    const c = document.querySelectorAll('.ob-chk:checked').length;
    const b = document.getElementById('chk-progress');
    if (b) b.textContent = `${c}/4`;
  });
}

export async function renderGuide(root) {
  const inner = `
    <div class="${OX.user ? '' : 'container'}" style="${OX.user ? '' : 'padding-top:24px;padding-bottom:60px'}">
      <div class="promo-banner" style="padding:28px 32px">
        <div style="max-width:650px">
          <span class="badge badge-primary" style="margin-bottom:8px">CẨM NANG TOÀN TẬP ORDERX</span>
          <h1 class="page-title" style="font-size:1.68rem;margin-bottom:6px">Hướng Dẫn Săn Sale, Chụp Bằng Chứng & Bot Telegram</h1>
          <p class="page-subtitle" style="margin:0 0 16px">Quy trình chuẩn giúp đơn hàng được duyệt 100%, tăng lợi nhuận tối đa và nhận cảnh báo realtime trên Group Telegram.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a href="${OX.user ? '/tasks' : '/register'}" data-link class="btn btn-primary btn-sm">Bắt đầu săn kèo →</a>
            <a href="#meo-san-sale" class="btn btn-secondary btn-sm">Mẹo 4 sàn TMĐT</a>
            <a href="#telegram-bot" class="btn btn-soft btn-sm">${ICONS.telegram(15)} Bot Telegram</a>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px">
        <div class="card-header"><h2 class="card-title">1. Quy trình 6 bước chuẩn trên OrderX</h2><span class="badge badge-emerald">Duyệt nhanh 100%</span></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(265px,1fr));gap:12px">
          ${[
            ['Bước 1', 'Cập nhật Hồ sơ & Ngân hàng', 'Vào Hồ sơ → Thông tin ngân hàng, điền Chủ TK IN HOA, STK và chọn đúng trong 43 ngân hàng VN.'],
            ['Bước 2', 'Chọn kèo & bấm Nhận nhiệm vụ', 'Lọc theo sàn Shopee / TikTok / Lazada / Tiki, xem giá chốt và bấm Nhận nhiệm vụ.'],
            ['Bước 3', 'Tạo địa chỉ kho 1 chạm & Đặt COD', 'Bấm "Đổi ngẫu nhiên" để sinh số nhà/ngõ riêng kèm đúng Kí hiệu kho. Chọn thanh toán COD.'],
            ['Bước 4', 'Nộp bằng chứng lên OrderX', 'Nhập Giá mua thực tế (tự tính công), Mã đơn và ảnh chụp rõ đủ thông tin đơn hàng.'],
            ['Bước 5', 'Thêm vận đơn & Báo đã giao', 'Bổ sung mã vận đơn và bấm "Báo đã giao" ngay khi đơn giao tới kho để ưu tiên đối soát.'],
            ['Bước 6', 'Đối soát & Rút tiền 24/7', 'Tiền tự cộng vào ví sau đối soát. Tạo lệnh rút từ 20.001đ bất cứ lúc nào.'],
          ].map(([st, t, d]) => `<div style="padding:14px;border-radius:14px;background:#f8fbff;border:1px solid var(--border)"><span class="badge badge-primary" style="margin-bottom:6px">${st}</span><div style="font-weight:700;margin-bottom:4px">${t}</div><div class="text-secondary" style="font-size:.84rem">${d}</div></div>`).join('')}
        </div>
      </div>

      <div id="meo-san-sale" class="card" style="margin-bottom:18px">
        <div class="card-header"><h2 class="card-title">2. Bí kíp tối ưu công theo từng sàn</h2><span class="badge badge-emerald mono">Công = Giá chốt − Giá mua</span></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px">
          <div style="padding:16px;border-radius:15px;background:#f8fafc;border:1px solid #e2e8f0"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">${ICONS.tiktok(32)}<div><strong>TikTok Shop</strong><div class="text-muted" style="font-size:.75rem">Công cao vượt trội</div></div></div><ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.84rem;line-height:1.7"><li>Mở đúng link sản phẩm từ OrderX.</li><li>Áp Voucher Live 15%–20% + Freeship Xtra.</li><li>Kiểm tra đúng số lượng & quà tặng kèm.</li></ul></div>
          <div style="padding:16px;border-radius:15px;background:#fff7ed;border:1px solid #fed7aa"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">${ICONS.shopee(32)}<div><strong>Shopee Mall</strong><div class="text-muted" style="font-size:.75rem">Đơn đều mỗi ngày</div></div></div><ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.84rem;line-height:1.7"><li>Áp chồng Voucher Xtra + mã Shop + Freeship.</li><li>Săn khung giờ vàng 0H / 12H / 20H.</li><li>Luôn chọn thanh toán COD.</li></ul></div>
          <div style="padding:16px;border-radius:15px;background:#eff6ff;border:1px solid #bfdbfe"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">${ICONS.lazada(32)}<div><strong>LazMall</strong><div class="text-muted" style="font-size:.75rem">Đơn giá trị cao</div></div></div><ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.84rem;line-height:1.7"><li>Thu thập Voucher tích lũy + LazCoin.</li><li>Đặt đúng LazMall chính hãng.</li><li>Cập nhật sớm mã vận đơn LEXVN.</li></ul></div>
          <div style="padding:16px;border-radius:15px;background:#f0f9ff;border:1px solid #bae6fd"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px">${ICONS.tiki(32)}<div><strong>Tiki Trading</strong><div class="text-muted" style="font-size:.75rem">Giao 2H duyệt nhanh</div></div></div><ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.84rem;line-height:1.7"><li>Áp mã TikiNOW + mã nhà bán hàng.</li><li>Bấm "Báo đã giao" ngay khi kho nhận.</li><li>Chụp rõ tổng tiền thanh toán cuối.</li></ul></div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:18px">
        <div class="card" style="border-color:var(--emerald-border)"><h3 class="card-title text-emerald" style="margin-bottom:10px">✓ Ảnh bằng chứng ĐẠT CHUẨN</h3><ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.86rem;line-height:1.75"><li>Rõ Tên người nhận & Địa chỉ kho kèm đúng Kí hiệu.</li><li>Rõ Tên sản phẩm, phân loại, số lượng & quà tặng.</li><li>Rõ Mã đơn hàng & Tổng tiền thanh toán cuối khớp Giá mua.</li></ul></div>
        <div class="card" style="border-color:var(--rose-border)"><h3 class="card-title text-rose" style="margin-bottom:10px">✕ Lỗi cần tránh để không bị từ chối</h3><ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.86rem;line-height:1.75"><li>Mua sai link sản phẩm hoặc sai số lượng yêu cầu.</li><li>Chép nguyên số nhà mẫu khiến sàn quét trùng địa chỉ.</li><li>Thiếu Kí hiệu kho hoặc nộp trùng mã đơn đã gửi.</li></ul></div>
      </div>

      <div id="telegram-bot" class="card" style="margin-bottom:18px;border-color:#bae6fd;background:linear-gradient(135deg,#fff 0%,#f0f9ff 100%)">
        <div class="card-header"><div style="display:flex;align-items:center;gap:10px">${ICONS.telegram(30)}<div><h2 class="card-title">3. Hướng dẫn Bot Telegram Realtime</h2><div class="text-secondary" style="font-size:.82rem">Admin tự cấu hình Bot Token & Group ID ngay trên trang Admin — không cần đụng code!</div></div></div></div>
        <div class="grid-2">
          <div style="padding:14px;border-radius:14px;background:#fff;border:1px solid var(--border)"><strong>Lệnh tương tác trên Bot:</strong><ul style="margin:8px 0 0;padding-left:18px;font-size:.85rem;color:#334155;line-height:1.75"><li><code>/start</code> — Mở menu điều khiển nhanh.</li><li><code>/keo</code> — Xem danh sách toàn bộ kèo live kèm giá chốt OrderX.</li><li><code>/status</code> — Kiểm tra trạng thái đồng bộ & công thức tăng giá chốt.</li><li><code>/chatid</code> — Lấy mã Chat ID của Group để dán vào Admin.</li></ul></div>
          <div style="padding:14px;border-radius:14px;background:#fff;border:1px solid var(--border)"><strong>Thông báo đẩy tự động vào Group 24/7:</strong><ul style="margin:8px 0 0;padding-left:18px;font-size:.85rem;color:#334155;line-height:1.75"><li>📦 Đơn hàng mới nộp realtime từ thành viên.</li><li>🔥 Kèo săn sale mới vừa đồng bộ từ ThoSanSale.</li><li>🚚 Báo giao hàng & ✅ Đối soát cộng công thành công.</li><li>💸 Yêu cầu rút tiền, duyệt ngân hàng & chat hỗ trợ.</li></ul></div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title" style="margin-bottom:12px">4. Cài OrderX ra màn hình chính điện thoại (PWA)</h2>
        <div class="grid-2">
          <div style="padding:13px;border-radius:13px;background:#f8fbff;border:1px solid var(--border)"><strong>📱 iPhone (Safari):</strong><p class="text-secondary" style="margin:5px 0 0;font-size:.84rem">Bấm nút <strong>Chia sẻ (mũi tên lên)</strong> → <strong>"Thêm vào MH chính"</strong> → Thêm.</p></div>
          <div style="padding:13px;border-radius:13px;background:#f8fbff;border:1px solid var(--border)"><strong>🤖 Android (Chrome):</strong><p class="text-secondary" style="margin:5px 0 0;font-size:.84rem">Bấm dấu <strong>⋮ góc phải</strong> → <strong>"Thêm vào màn hình chính"</strong> → Cài đặt.</p></div>
        </div>
      </div>
    </div>
  `;

  if (OX.user) {
    root.innerHTML = OX.renderAppShell('guide', inner);
    OX.bindShellEvents();
  } else {
    root.innerHTML = OX.renderGuestShell(inner);
  }
}

export function renderLogin(root) {
  const html = `
    <div class="auth-split">
      <div class="auth-showcase">
        <div style="max-width:460px">
          <span class="badge badge-primary" style="margin-bottom:14px">ORDERX ECOSYSTEM</span>
          <h1 style="font-size:2.15rem;font-weight:800;line-height:1.15;margin:0 0 14px">Bắt đầu hành trình săn sale chuyên nghiệp</h1>
          <p class="text-secondary" style="margin:0 0 24px">Nhiệm vụ đồng bộ realtime, máy tính công tức thì, báo đơn Group Telegram và rút tiền minh bạch mỗi ngày.</p>
          <div style="display:flex;flex-direction:column;gap:12px">
            <div class="card" style="padding:14px 16px;display:flex;gap:12px;align-items:center"><div class="avatar-circle" style="width:34px;height:34px">1</div><div><strong>Nhận nhiệm vụ Realtime</strong><div class="text-secondary" style="font-size:.81rem">Kèo hot TikTok, Shopee, Lazada, Tiki cập nhật liên tục</div></div></div>
            <div class="card" style="padding:14px 16px;display:flex;gap:12px;align-items:center"><div class="avatar-circle" style="width:34px;height:34px;background:var(--gradient-emerald)">2</div><div><strong>Nộp bằng chứng & Theo dõi đơn</strong><div class="text-secondary" style="font-size:.81rem">Lưu ảnh vĩnh viễn, mã vận đơn & báo giao 1 chạm</div></div></div>
            <div class="card" style="padding:14px 16px;display:flex;gap:12px;align-items:center"><div class="avatar-circle" style="width:34px;height:34px;background:linear-gradient(135deg,#0284c7,#38bdf8)">3</div><div><strong>Nhận công & Hoa hồng 5%</strong><div class="text-secondary" style="font-size:.81rem">Đối soát tự động, rút về 43 ngân hàng VN từ 20.001đ</div></div></div>
          </div>
        </div>
      </div>

      <div class="auth-form-panel">
        <div class="auth-box">
          <div style="margin-bottom:18px">
            <h2 style="margin:0 0 5px;font-size:1.45rem;font-weight:800">Đăng nhập OrderX</h2>
            <p class="text-secondary" style="margin:0;font-size:.87rem">Chưa có tài khoản? <a href="/register" data-link style="color:#2563eb;font-weight:700">Đăng ký ngay</a></p>
          </div>
          <div class="tabs-bar" style="margin-bottom:16px">
            <button class="tab-btn active" data-ltab="pw">Mật khẩu</button>
            <button class="tab-btn" data-ltab="otp">Mã OTP Email</button>
            <button class="tab-btn" data-ltab="forgot">Quên mật khẩu</button>
          </div>

          <form id="f-login-pw">
            <div class="form-group"><label class="form-label">Tên đăng nhập / Email / SĐT Zalo</label><input class="form-input" name="username" required placeholder="Nhập username, email hoặc SĐT"></div>
            <div class="form-group"><label class="form-label">Mật khẩu</label><input class="form-input" type="password" name="password" required placeholder="Nhập mật khẩu"></div>
            <button type="submit" class="btn btn-primary" style="width:100%;padding:12px">Đăng nhập</button>
            <div style="margin-top:16px;padding:12px;border-radius:12px;background:#f8fbff;border:1px solid var(--border);font-size:.78rem">
              <div style="font-weight:700;margin-bottom:6px">Tài khoản trải nghiệm nhanh:</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn btn-secondary btn-sm" data-demo="hunter1|OrderX@123">Hunter (hunter1)</button>
                <button type="button" class="btn btn-secondary btn-sm" data-demo="leader1|OrderX@123">Leader (leader1)</button>
                <button type="button" class="btn btn-secondary btn-sm" data-demo="admin|Admin@123">Admin (admin)</button>
              </div>
            </div>
          </form>

          <form id="f-login-otp" style="display:none">
            <div class="form-group"><label class="form-label">Email tài khoản</label><div style="display:flex;gap:8px"><input class="form-input" type="email" id="otp-em" name="email" required placeholder="you@example.com"><button type="button" id="btn-s-otp" class="btn btn-secondary">Gửi OTP</button></div></div>
            <div class="form-group"><label class="form-label">Mã OTP (6 số)</label><input class="form-input mono" name="otp" maxlength="6" required></div>
            <button type="submit" class="btn btn-primary" style="width:100%;padding:12px">Đăng nhập OTP</button>
          </form>

          <form id="f-forgot" style="display:none">
            <div class="form-group"><label class="form-label">Email đã đăng ký</label><div style="display:flex;gap:8px"><input class="form-input" type="email" id="fg-em" name="email" required><button type="button" id="btn-s-fg" class="btn btn-secondary">Gửi mã</button></div></div>
            <div class="form-group"><label class="form-label">Mã OTP</label><input class="form-input mono" name="otp" maxlength="6" required></div>
            <div class="form-group"><label class="form-label">Mật khẩu mới</label><input class="form-input" type="password" name="new_password" minlength="6" required></div>
            <button type="submit" class="btn btn-emerald" style="width:100%;padding:12px">Đặt lại mật khẩu</button>
          </form>
        </div>
      </div>
    </div>
  `;
  root.innerHTML = OX.renderGuestShell(html);

  document.querySelectorAll('[data-ltab]').forEach((b) => b.addEventListener('click', () => {
    const t = b.dataset.ltab;
    document.querySelectorAll('[data-ltab]').forEach((x) => x.classList.toggle('active', x === b));
    document.getElementById('f-login-pw').style.display = t === 'pw' ? 'block' : 'none';
    document.getElementById('f-login-otp').style.display = t === 'otp' ? 'block' : 'none';
    document.getElementById('f-forgot').style.display = t === 'forgot' ? 'block' : 'none';
  }));
  document.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => {
    const [u, p] = b.dataset.demo.split('|');
    const f = document.getElementById('f-login-pw');
    f.username.value = u;
    f.password.value = p;
  }));

  document.getElementById('f-login-pw').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const res = await OX.api('/api/auth/login', { method: 'POST', body: Object.fromEntries(fd) });
      OX.user = res.user;
      OX.toast('Đăng nhập thành công!', 'success');
      OX.startPoller();
      OX.go(res.redirect || '/tasks');
    } catch (err) { OX.toast(err.message, 'error'); }
  });
  document.getElementById('btn-s-otp').addEventListener('click', async () => {
    try {
      const r = await OX.api('/api/auth/send-otp', { method: 'POST', body: { email: document.getElementById('otp-em').value.trim(), purpose: 'login' } });
      OX.toast(r.demo_otp ? `${r.message} — OTP: ${r.demo_otp}` : r.message, 'success');
    } catch (err) { OX.toast(err.message, 'error'); }
  });
  document.getElementById('f-login-otp').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await OX.api('/api/auth/login-otp', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      OX.user = res.user;
      OX.startPoller();
      OX.go(res.redirect || '/tasks');
    } catch (err) { OX.toast(err.message, 'error'); }
  });
  document.getElementById('btn-s-fg').addEventListener('click', async () => {
    try {
      const r = await OX.api('/api/auth/send-otp', { method: 'POST', body: { email: document.getElementById('fg-em').value.trim(), purpose: 'reset' } });
      OX.toast(r.demo_otp ? `${r.message} — OTP: ${r.demo_otp}` : r.message, 'success');
    } catch (err) { OX.toast(err.message, 'error'); }
  });
  document.getElementById('f-forgot').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await OX.api('/api/auth/reset-password', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      OX.toast(r.message, 'success');
      document.querySelector('[data-ltab="pw"]').click();
    } catch (err) { OX.toast(err.message, 'error'); }
  });
}

export function renderRegister(root) {
  const ref = new URLSearchParams(window.location.search).get('ref') || '';
  const html = `
    <div class="auth-split">
      <div class="auth-showcase">
        <div style="max-width:460px">
          <span class="badge badge-primary" style="margin-bottom:14px">MIỄN PHÍ 100%</span>
          <h1 style="font-size:2.15rem;font-weight:800;line-height:1.15;margin:0 0 14px">Gia nhập mạng lưới OrderX ngay hôm nay</h1>
          <p class="text-secondary" style="margin:0 0 22px">Chọn vai trò <strong>Người dùng</strong> để săn đơn ngay hoặc <strong>Trưởng nhóm</strong> để xây dựng đội ngũ nhận hoa hồng 5% trọn đời.</p>
          <div class="card" style="padding:18px;border-color:var(--emerald-border)">
            <div style="font-weight:700;margin-bottom:8px;color:#059669">Đặc quyền thành viên OrderX</div>
            <ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.87rem;line-height:1.8">
              <li>Kèo đồng bộ realtime & cảnh báo tức thì qua Bot Telegram</li>
              <li>Tự tính lợi nhuận & tạo địa chỉ kho chuẩn chống trùng 1 chạm</li>
              <li>Rút tiền linh hoạt từ 20.001đ về 43 ngân hàng Việt Nam</li>
            </ul>
          </div>
        </div>
      </div>

      <div class="auth-form-panel">
        <div class="auth-box">
          <div style="margin-bottom:16px">
            <h2 style="margin:0 0 5px;font-size:1.45rem;font-weight:800">Tạo tài khoản OrderX</h2>
            <p class="text-secondary" style="margin:0;font-size:.87rem">Đã có tài khoản? <a href="/login" data-link style="color:#2563eb;font-weight:700">Đăng nhập</a></p>
          </div>
          <form id="f-reg">
            <div class="grid-2">
              <div class="form-group"><label class="form-label">Tên đăng nhập *</label><input class="form-input" name="username" required pattern="[a-zA-Z0-9_]{3,32}" placeholder="vd: minhkhoi99"></div>
              <div class="form-group"><label class="form-label">SĐT Zalo *</label><input class="form-input" name="zalo_phone" type="tel" required placeholder="09xxxxxxxx"></div>
            </div>
            <div class="form-group"><label class="form-label">Email *</label><input class="form-input" type="email" name="email" required placeholder="you@gmail.com"></div>
            <div class="grid-2">
              <div class="form-group"><label class="form-label">Mật khẩu *</label><input class="form-input" type="password" name="password" minlength="6" required></div>
              <div class="form-group"><label class="form-label">Xác nhận mật khẩu *</label><input class="form-input" type="password" name="confirm_password" minlength="6" required></div>
            </div>
            <div class="grid-2">
              <div class="form-group"><label class="form-label">Vai trò</label><select class="form-select" name="role"><option value="user">Người dùng (Săn sale)</option><option value="team_leader">Trưởng nhóm</option></select></div>
              <div class="form-group"><label class="form-label">Mã giới thiệu</label><input class="form-input mono" name="referrer_code" value="${OX.esc(ref)}" placeholder="VD: LEADER88"></div>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;padding:12px;margin-top:4px">Tạo tài khoản & Bắt đầu ngay →</button>
          </form>
        </div>
      </div>
    </div>
  `;
  root.innerHTML = OX.renderGuestShell(html);
  document.getElementById('f-reg').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await OX.api('/api/auth/register', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      OX.user = res.user;
      OX.toast('Đăng ký thành công!', 'success');
      OX.startPoller();
      OX.go('/tasks');
    } catch (err) { OX.toast(err.message, 'error'); }
  });
}
