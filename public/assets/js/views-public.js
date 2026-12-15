// Public Views: Landing Page, Member Guide, Clean Password Login (No Demo / No OTP), Register
import { ICONS, OX } from './core.js';

export async function renderLanding(root) {
  let overview = { active_count: 4, user_count: 10423, bank_count: 68, preview_tasks: [] };
  try { overview = await OX.api('/api/public/overview'); } catch {}
  const bankCnt = overview.bank_count || 68;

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
      <a href="${OX.user ? '/tasks/' + t.id : '/register'}" data-link class="btn btn-soft btn-sm" style="width:100%">${OX.user ? 'Xem & Nhận kèo →' : 'Tham gia nhận kèo →'}</a>
    </div>
  `).join('');

  const steps = [
    ['01', 'Tạo tài khoản miễn phí', `Đăng ký nhanh trong 30 giây và liên kết tài khoản nhận tiền (${bankCnt}+ ngân hàng & ví điện tử VN).`],
    ['02', 'Chọn kèo công cao', 'Lựa chọn nhiệm vụ đang mở với giá chốt minh bạch, link chính hãng, ảnh mẫu & địa chỉ kho đầy đủ.'],
    ['03', 'Đặt đơn COD về kho', 'Dùng công cụ tạo địa chỉ kho 1 chạm chống trùng sàn, áp voucher tốt nhất và chọn thanh toán COD.'],
    ['04', 'Nộp ảnh & Mã đơn hàng', 'Nhập giá mua thực tế (tự động tính công tức thì), mã đơn và ảnh chụp màn hình lên hệ thống OrderX.'],
    ['05', 'Thêm vận đơn & Báo giao', 'Cập nhật mã vận đơn khi shop gửi hàng và bấm "Báo đã giao" khi hoàn tất để được đối soát sớm.'],
    ['06', 'Đối soát & Rút tiền 24h', `Tiền công tự động cộng vào ví OrderX. Rút linh hoạt từ 20.001đ miễn phí về ${bankCnt}+ ngân hàng VN.`],
  ];

  const faqs = [
    ['Tham gia OrderX có cần đặt cọc hay mất phí không?', 'Hoàn toàn MIỄN PHÍ 0đ. Bạn không phải nạp tiền hay ứng vốn tiền hàng; toàn bộ đơn hàng được đặt COD và kho nhận của OrderX trực tiếp thanh toán khi nhận hàng.'],
    ['Thu nhập trung bình và mức rút tối thiểu là bao nhiêu?', `Mỗi đơn săn sale thành công mang về 10.000đ – 500.000đ (trung bình 3–10 triệu/tháng). Mức rút tối thiểu chỉ 20.001 VNĐ, hỗ trợ ${bankCnt}+ ngân hàng & ví điện tử Việt Nam, phí 0đ.`],
    ['Thời gian đối soát đơn hàng mất bao lâu?', 'Sau khi đơn giao tới kho và bạn bấm "Báo đã giao" kèm ảnh xác nhận, hệ thống đối soát nhanh trong 12 giờ đến 7 ngày tùy kho và tự động cộng thẳng vào ví OrderX.'],
    ['Làm sao nhận thông báo kèo mới nhanh nhất?', 'Tham gia cộng đồng Telegram OrderX để nhận cảnh báo kèo săn sale công cao tức thì và dùng lệnh /keo xem danh sách kèo đang mở 24/7.'],
  ];

  const html = `
    <section class="hero-wrapper">
      <div class="container">
        <div class="hero-card">
          <div class="hero-mobile-visual"><img src="/assets/images/hero-banner.jpg" alt="OrderX Săn Sale"></div>
          <div style="max-width:650px;position:relative;z-index:2">
            <div class="hero-eyebrow"><span class="pulse-dot"></span><span>NỀN TẢNG SĂN SALE THÔNG MINH • THANH TOÁN MINH BẠCH 24H</span></div>
            <h1 class="hero-title">Săn Sale Chuyên Nghiệp.<br><span class="grad">Thu Nhập Bền Vững Cùng OrderX.</span></h1>
            <p class="hero-desc">Kết nối cộng đồng săn sale với hệ thống kho tổng uy tín trên <strong>Shopee, TikTok Shop, Lazada & Tiki</strong>. Đặt đơn COD về kho — không bỏ vốn — nhận công <strong>10.000đ – 500.000đ/đơn</strong>.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
              <a href="${OX.user ? '/tasks' : '/register'}" data-link class="btn btn-primary btn-lg">${OX.user ? 'Vào săn kèo ngay →' : 'Đăng ký miễn phí ngay →'}</a>
              <a href="/guide" data-link class="btn btn-secondary btn-lg">Xem hướng dẫn</a>
            </div>
            <div class="hero-stats">
              <div><div class="hero-stat-val mono">${Number(overview.user_count || 10423).toLocaleString('vi-VN')}+</div><div class="hero-stat-lbl">Thành viên hoạt động</div></div>
              <div><div class="hero-stat-val mono text-emerald">96.2%</div><div class="hero-stat-lbl">Tỷ lệ duyệt bài</div></div>
              <div><div class="hero-stat-val mono text-blue">${bankCnt}+</div><div class="hero-stat-lbl">Ngân hàng & Ví VN</div></div>
              <div><div class="hero-stat-val mono text-amber">${overview.active_count || 0}+</div><div class="hero-stat-lbl">Kèo đang mở</div></div>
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
            <div><span class="badge badge-emerald" style="margin-bottom:8px"><span class="pulse-dot" style="width:6px;height:6px"></span> CẬP NHẬT LIÊN TỤC</span><h2 style="margin:0;font-size:1.55rem;font-weight:800">Kèo Săn Sale Nổi Bật Hôm Nay</h2></div>
            <a href="${OX.user ? '/tasks' : '/register'}" data-link class="btn btn-primary btn-sm">Xem tất cả →</a>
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
              <span class="badge badge-sky">${ICONS.telegram(14)} Cộng Đồng Báo Kèo 24/7</span>
              <span class="badge badge-emerald">Bảo Mật Thông Tin Tuyệt Đối</span>
            </div>
            <h2 style="margin:0 0 8px;font-size:1.48rem;font-weight:800">Cập Nhật Kèo Hot Tức Thì Qua Telegram OrderX</h2>
            <p class="text-secondary" style="margin:0 0 16px;font-size:.91rem">Không bỏ lỡ bất kỳ kèo Flash Sale công cao nào. Tra cứu kèo nhanh trực tiếp trên nhóm Telegram và rút thưởng minh bạch mỗi ngày.</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              <a href="/guide#telegram-bot" data-link class="btn btn-primary">Xem hướng dẫn Telegram →</a>
              <a href="/register" data-link class="btn btn-secondary">Tạo tài khoản ngay</a>
            </div>
          </div>
        </div>

        <div class="grid-split-wide">
          <div class="card">
            <div class="card-header"><h3 class="card-title">Lợi thế vượt trội khi đồng hành cùng OrderX</h3><span class="badge badge-emerald">0đ Phí Tham Gia</span></div>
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
              ${['Tạo tài khoản & cập nhật số Zalo', `Liên kết ngân hàng (${bankCnt}+ ngân hàng & ví VN)`, 'Nhận kèo đầu tiên & nộp bằng chứng', 'Đối soát & rút khoản tiền đầu tiên'].map((l) => `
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
        <div style="display:flex;align-items:center;gap:10px">${ICONS.orderx(28)}<div><strong style="color:#0f172a">OrderX Platform</strong><div style="font-size:.77rem">Hệ thống săn sale thông minh & thanh toán minh bạch 24/7</div></div></div>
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
  const bankCnt = OX.banks?.length || 68;
  const inner = `
    <div class="${OX.user ? '' : 'container'}" style="${OX.user ? '' : 'padding-top:24px;padding-bottom:60px'}">
      <div class="promo-banner" style="padding:28px 32px">
        <div style="max-width:650px">
          <span class="badge badge-primary" style="margin-bottom:8px">CẨM NANG THÀNH VIÊN ORDERX</span>
          <h1 class="page-title" style="font-size:1.68rem;margin-bottom:6px">Hướng Dẫn Săn Sale, Chụp Bằng Chứng & Nhận Kèo</h1>
          <p class="page-subtitle" style="margin:0 0 16px">Quy trình chuẩn giúp đơn hàng được duyệt nhanh 100%, tối ưu tiền công và rút tiền mượt mà mỗi ngày.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a href="${OX.user ? '/tasks' : '/register'}" data-link class="btn btn-primary btn-sm">Bắt đầu săn kèo →</a>
            <a href="#meo-san-sale" class="btn btn-secondary btn-sm">Mẹo 4 sàn TMĐT</a>
            <a href="#telegram-bot" class="btn btn-soft btn-sm">${ICONS.telegram(15)} Nhóm Telegram</a>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px">
        <div class="card-header"><h2 class="card-title">1. Quy trình 6 bước chuẩn trên OrderX</h2><span class="badge badge-emerald">Duyệt nhanh 100%</span></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(265px,1fr));gap:12px">
          ${[
            ['Bước 1', 'Cập nhật Hồ sơ & Ngân hàng', `Vào Hồ sơ → Thông tin ngân hàng, điền Chủ TK IN HOA, STK và chọn nhanh trong ${bankCnt}+ ngân hàng & ví điện tử VN.`],
            ['Bước 2', 'Chọn kèo & bấm Nhận nhiệm vụ', 'Lọc theo sàn Shopee / TikTok / Lazada / Tiki, xem giá chốt rõ ràng và bấm Nhận nhiệm vụ.'],
            ['Bước 3', 'Tạo địa chỉ kho 1 chạm & Đặt COD', 'Bấm "Đổi ngẫu nhiên" để sinh số nhà/ngõ riêng kèm đúng Kí hiệu kho. Luôn chọn thanh toán COD.'],
            ['Bước 4', 'Nộp bằng chứng lên OrderX', 'Nhập Giá mua thực tế (tự tính công), Mã đơn hàng và ảnh chụp rõ đủ thông tin đơn hàng.'],
            ['Bước 5', 'Thêm vận đơn & Báo đã giao', 'Bổ sung mã vận đơn và bấm "Báo đã giao" ngay khi đơn giao tới kho để ưu tiên đối soát.'],
            ['Bước 6', 'Đối soát & Rút tiền 24/7', 'Tiền công tự động cộng vào ví sau đối soát. Tạo lệnh rút từ 20.001đ miễn phí bất cứ lúc nào.'],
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
        <div class="card-header"><div style="display:flex;align-items:center;gap:10px">${ICONS.telegram(30)}<div><h2 class="card-title">3. Tra cứu Kèo nhanh qua Telegram OrderX</h2><div class="text-secondary" style="font-size:.82rem">Theo dõi kèo công cao vừa lên sàn và thông báo giải ngân minh bạch (ẩn bảo mật thông tin ngân hàng)</div></div></div></div>
        <div class="grid-2">
          <div style="padding:14px;border-radius:14px;background:#fff;border:1px solid var(--border)"><strong>Lệnh nhanh dành cho Thành viên:</strong><ul style="margin:8px 0 0;padding-left:18px;font-size:.85rem;color:#334155;line-height:1.75"><li><code>/keo</code> — Xem danh sách kèo đang mở & lọc nhanh theo sàn.</li><li><code>/tim [từ khóa]</code> — Tìm nhanh kèo theo tên sản phẩm hoặc sàn.</li><li><code>/help</code> — Mở hướng dẫn tương tác trực tiếp trên Telegram.</li></ul></div>
          <div style="padding:14px;border-radius:14px;background:#fff;border:1px solid var(--border)"><strong>Cập nhật tự động 24/7 trên Nhóm:</strong><ul style="margin:8px 0 0;padding-left:18px;font-size:.85rem;color:#334155;line-height:1.75"><li>🔥 Báo kèo săn sale mới vừa mở kèm giá chốt & số slot.</li><li>🎉 Chúc mừng giải ngân rút tiền thành công (tự động che kín STK & thông tin cá nhân).</li></ul></div>
        </div>
      </div>

      <div class="card">
        <h2 class="card-title" style="margin-bottom:12px">4. Cài OrderX ra màn hình chính điện thoại</h2>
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
          <span class="badge badge-primary" style="margin-bottom:14px">ORDERX PLATFORM</span>
          <h1 style="font-size:2.15rem;font-weight:800;line-height:1.15;margin:0 0 14px">Bắt đầu hành trình săn sale chuyên nghiệp</h1>
          <p class="text-secondary" style="margin:0 0 24px">Nhiệm vụ cập nhật liên tục, máy tính lợi nhuận thông minh, đối soát minh bạch và rút tiền siêu tốc mỗi ngày.</p>
          <div style="display:flex;flex-direction:column;gap:12px">
            <div class="card" style="padding:14px 16px;display:flex;gap:12px;align-items:center"><div class="avatar-circle" style="width:34px;height:34px">1</div><div><strong>Nhận nhiệm vụ tức thì</strong><div class="text-secondary" style="font-size:.81rem">Kèo hot TikTok Shop, Shopee, Lazada, Tiki cập nhật liên tục</div></div></div>
            <div class="card" style="padding:14px 16px;display:flex;gap:12px;align-items:center"><div class="avatar-circle" style="width:34px;height:34px;background:var(--gradient-emerald)">2</div><div><strong>Nộp bằng chứng & Theo dõi đơn</strong><div class="text-secondary" style="font-size:.81rem">Công cụ tạo địa chỉ kho 1 chạm, lưu ảnh an toàn & báo giao dễ dàng</div></div></div>
            <div class="card" style="padding:14px 16px;display:flex;gap:12px;align-items:center"><div class="avatar-circle" style="width:34px;height:34px;background:linear-gradient(135deg,#0284c7,#38bdf8)">3</div><div><strong>Rút thưởng & Hoa hồng 5%</strong><div class="text-secondary" style="font-size:.81rem">Rút tiền miễn phí từ 20.001đ về 68+ ngân hàng & ví điện tử VN</div></div></div>
          </div>
        </div>
      </div>

      <div class="auth-form-panel">
        <div class="auth-box">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:18px">
            ${ICONS.orderx(38)}
            <div>
              <h2 style="margin:0 0 2px;font-size:1.42rem;font-weight:800;color:#0f172a">Đăng nhập OrderX</h2>
              <p class="text-secondary" style="margin:0;font-size:.85rem">Chào mừng bạn quay lại hệ thống săn sale</p>
            </div>
          </div>

          <form id="f-login-pw" autocomplete="on">
            <div class="form-group">
              <label class="form-label">Tên đăng nhập / Email / SĐT Zalo</label>
              <input class="form-input" name="username" required autocomplete="username" placeholder="Nhập tên đăng nhập, email hoặc SĐT">
            </div>
            <div class="form-group">
              <label class="form-label">Mật khẩu</label>
              <div class="pw-wrap">
                <input class="form-input" type="password" id="login-pw-inp" name="password" required autocomplete="current-password" placeholder="Nhập mật khẩu tài khoản">
                <button type="button" class="pw-toggle" id="login-pw-eye" aria-label="Hiện/ẩn mật khẩu">${ICONS.eye(18)}</button>
              </div>
            </div>
            <button type="submit" id="btn-login-submit" class="btn btn-primary btn-lg" style="width:100%;margin-top:4px">Đăng nhập ngay →</button>
          </form>

          <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:.84rem">
            <span class="text-secondary">Chưa có tài khoản? <a href="/register" data-link style="color:#2563eb;font-weight:700">Đăng ký miễn phí</a></span>
            <a href="/guide" data-link style="color:#64748b;font-weight:600">Hướng dẫn</a>
          </div>
        </div>
      </div>
    </div>
  `;
  root.innerHTML = OX.renderGuestShell(html);

  document.getElementById('login-pw-eye')?.addEventListener('click', () => {
    const inp = document.getElementById('login-pw-inp');
    if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
  });

  document.getElementById('f-login-pw').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-login-submit');
    btn.disabled = true;
    btn.textContent = 'Đang xác thực...';
    const fd = new FormData(e.target);
    try {
      const res = await OX.api('/api/auth/login', { method: 'POST', body: Object.fromEntries(fd) });
      OX.user = res.user;
      // Fetch full session metadata (community links, banks, and admin sync if admin)
      const me = await OX.api('/api/auth/me').catch(() => null);
      if (me) {
        OX.user = me.user || OX.user;
        OX.sync = me.sync || null;
        OX.community = me.community || {};
        OX.banks = me.banks || [];
        OX.ranks = me.ranks || {};
      }
      OX.toast('Đăng nhập thành công!', 'success');
      OX.startPoller();
      OX.go(res.redirect || '/tasks');
    } catch (err) {
      OX.toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Đăng nhập ngay →';
    }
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
          <p class="text-secondary" style="margin:0 0 22px">Chọn vai trò <strong>Thành viên</strong> để săn đơn ngay hoặc <strong>Trưởng nhóm</strong> để xây dựng đội ngũ nhận hoa hồng 5% trọn đời.</p>
          <div class="card" style="padding:18px;border-color:var(--emerald-border)">
            <div style="font-weight:700;margin-bottom:8px;color:#059669">Đặc quyền thành viên OrderX</div>
            <ul class="text-secondary" style="margin:0;padding-left:18px;font-size:.87rem;line-height:1.8">
              <li>Kèo săn sale công cao cập nhật liên tục 4 sàn TMĐT lớn</li>
              <li>Tự tính lợi nhuận & tạo địa chỉ kho chuẩn chống trùng 1 chạm</li>
              <li>Rút tiền linh hoạt từ 20.001đ về 68+ ngân hàng & ví điện tử VN</li>
            </ul>
          </div>
        </div>
      </div>

      <div class="auth-form-panel">
        <div class="auth-box">
          <div style="margin-bottom:16px">
            <h2 style="margin:0 0 5px;font-size:1.45rem;font-weight:800">Tạo tài khoản OrderX</h2>
            <p class="text-secondary" style="margin:0;font-size:.87rem">Đã có tài khoản? <a href="/login" data-link style="color:#2563eb;font-weight:700">Đăng nhập ngay</a></p>
          </div>
          <form id="f-reg">
            <div class="grid-2">
              <div class="form-group"><label class="form-label">Tên đăng nhập *</label><input class="form-input" name="username" required pattern="[a-zA-Z0-9_]{3,32}" placeholder="vd: minhkhoi99"></div>
              <div class="form-group"><label class="form-label">SĐT Zalo *</label><input class="form-input" name="zalo_phone" type="tel" required placeholder="09xxxxxxxx"></div>
            </div>
            <div class="form-group"><label class="form-label">Email *</label><input class="form-input" type="email" name="email" required placeholder="you@gmail.com"></div>
            <div class="grid-2">
              <div class="form-group"><label class="form-label">Mật khẩu *</label><input class="form-input" type="password" name="password" minlength="6" required placeholder="Tối thiểu 6 ký tự"></div>
              <div class="form-group"><label class="form-label">Xác nhận mật khẩu *</label><input class="form-input" type="password" name="confirm_password" minlength="6" required placeholder="Nhập lại mật khẩu"></div>
            </div>
            <div class="grid-2">
              <div class="form-group"><label class="form-label">Vai trò</label><select class="form-select" name="role"><option value="user">Người dùng (Săn sale)</option><option value="team_leader">Trưởng nhóm</option></select></div>
              <div class="form-group"><label class="form-label">Mã giới thiệu (nếu có)</label><input class="form-input mono" name="referrer_code" value="${OX.esc(ref)}" placeholder="Không bắt buộc"></div>
            </div>
            <button type="submit" id="btn-reg-submit" class="btn btn-primary btn-lg" style="width:100%;margin-top:4px">Tạo tài khoản & Bắt đầu ngay →</button>
          </form>
        </div>
      </div>
    </div>
  `;
  root.innerHTML = OX.renderGuestShell(html);
  document.getElementById('f-reg').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('btn-reg-submit');
    btn.disabled = true;
    btn.textContent = 'Đang tạo tài khoản...';
    try {
      const res = await OX.api('/api/auth/register', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      OX.user = res.user;
      OX.toast('Đăng ký thành công!', 'success');
      OX.startPoller();
      OX.go('/tasks');
    } catch (err) {
      OX.toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Tạo tài khoản & Bắt đầu ngay →';
    }
  });
}
