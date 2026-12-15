// Authenticated User Views — 100% Isolated from Upstream API & Admin Internals + Smart Searchable 68+ Bank Picker
import { ICONS, OX } from './core.js';

const TYPE_MAP = {
  TASK_COMPLETION_REWARD: ['Cộng tiền nhiệm vụ', 'badge-emerald'],
  REFERRAL_COMMISSION: ['Hoa hồng 5%', 'badge-primary'],
  REFERRAL_ACTIVATION_BONUS: ['Thưởng kích hoạt', 'badge-amber'],
  ADMIN_ADJUSTMENT_ADD: ['Thưởng hệ thống', 'badge-emerald'],
  ADMIN_ADJUSTMENT_SUBTRACT: ['Điều chỉnh số dư', 'badge-rose'],
};

const STAGE_MAP = {
  waiting_first_order: ['Chờ đơn đầu', 'badge-slate'],
  first_order_in_progress: ['Đơn đầu đang chạy', 'badge-amber'],
  pending_approval: ['Đang kiểm duyệt', 'badge-amber'],
  admin_approved: ['Đã duyệt đơn', 'badge-primary'],
  waiting_reconcile: ['Chờ đối soát kho', 'badge-primary'],
  completed: ['Hoàn thành', 'badge-emerald'],
};

// ==================== 1. TASKS MARKETPLACE (ZERO UPSTREAM/ADMIN LEAKS) ====================
export async function renderTasks(root) {
  const u = OX.user || {};
  const html = `
    <div class="promo-banner">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap">
        <div style="max-width:650px">
          <div style="display:flex;align-items:center;gap:7px;margin-bottom:7px;flex-wrap:wrap">
            <span class="badge badge-emerald"><span class="pulse-dot" style="width:6px;height:6px"></span> Kèo đang mở trực tuyến</span>
            <span class="badge badge-sky mono" id="t-cnt">0 nhiệm vụ</span>
            <span class="badge badge-primary mono" id="t-acc">0 đã nhận</span>
          </div>
          <h1 class="page-title" style="font-size:1.5rem;margin-bottom:4px">Trung Tâm Nhiệm Vụ Săn Sale</h1>
          <p class="page-subtitle" style="margin:0">Xin chào <strong>${OX.esc(u.username || 'bạn')}</strong> — chọn kèo công cao phù hợp, đặt COD về kho và nhận thưởng tự động về ví OrderX.</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a href="/guide" data-link class="btn btn-secondary btn-sm">Hướng dẫn săn sale</a>
          <button id="btn-ref-tasks" class="btn btn-soft btn-sm">Làm mới kèo</button>
        </div>
      </div>
    </div>

    <div class="filter-toolbar">
      <div style="flex:1;min-width:210px"><input id="t-search" class="form-input" placeholder="Tìm sản phẩm, kho nhận hàng, kí hiệu..." style="padding:9px 13px"></div>
      <div class="filter-pills" id="t-plat-pills">
        <button class="filter-pill active" data-p="all">Tất cả sàn</button>
        <button class="filter-pill" data-p="tiktok">${ICONS.tiktok(15)}<span>TikTok</span></button>
        <button class="filter-pill" data-p="shopee">${ICONS.shopee(15)}<span>Shopee</span></button>
        <button class="filter-pill" data-p="lazada">${ICONS.lazada(15)}<span>Lazada</span></button>
        <button class="filter-pill" data-p="tiki">${ICONS.tiki(15)}<span>Tiki</span></button>
      </div>
      <div class="filter-select-row">
        <select id="t-state" class="form-select" style="width:auto;min-width:142px;padding:9px 11px">
          <option value="all">Mọi trạng thái</option>
          <option value="unaccepted">Chưa nhận</option>
          <option value="accepted">Đã nhận</option>
          <option value="low_slots">Sắp hết slot</option>
        </select>
        <select id="t-sort" class="form-select" style="width:auto;min-width:155px;padding:9px 11px">
          <option value="priority">Ưu tiên & Mới nhất</option>
          <option value="earning_desc">Công cao nhất</option>
          <option value="slots_asc">Ít slot nhất</option>
          <option value="price_asc">Giá chốt thấp → cao</option>
        </select>
      </div>
    </div>

    <div id="tasks-grid" class="tasks-grid">${OX.skeletonCards(3)}</div>
  `;

  root.innerHTML = OX.renderAppShell('tasks', html);
  OX.bindShellEvents();

  let allTasks = [];
  let activePlat = 'all';

  function paint(changed = new Set()) {
    const q = (document.getElementById('t-search')?.value || '').trim().toLowerCase();
    const st = document.getElementById('t-state')?.value || 'all';
    const sort = document.getElementById('t-sort')?.value || 'priority';

    const list = allTasks.filter((t) => {
      if (activePlat !== 'all' && t.platform !== activePlat) return false;
      if (st === 'accepted' && !t.is_accepted) return false;
      if (st === 'unaccepted' && t.is_accepted) return false;
      if (st === 'low_slots' && !(t.remaining_submissions != null && t.remaining_submissions <= 5)) return false;
      if (q && !`${t.title} ${t.group_name} ${t.address_name} ${t.address_detail}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => {
      if (sort === 'earning_desc') return (b.earning_max || 0) - (a.earning_max || 0);
      if (sort === 'slots_asc') return (a.remaining_submissions ?? 99999) - (b.remaining_submissions ?? 99999);
      if (sort === 'price_asc') return (a.effective_target_price || 0) - (b.effective_target_price || 0);
      return (b.is_priority ? 1 : 0) - (a.is_priority ? 1 : 0) || b.id - a.id;
    });

    document.getElementById('t-cnt').textContent = `${list.length} nhiệm vụ`;
    document.getElementById('t-acc').textContent = `${allTasks.filter((x) => x.is_accepted).length} đã nhận`;

    const grid = document.getElementById('tasks-grid');
    if (list.length === 0) {
      grid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;padding:42px;color:#64748b">Không có nhiệm vụ phù hợp với bộ lọc hiện tại.</div>';
      return;
    }

    grid.innerHTML = list.map((t) => {
      const rem = t.remaining_submissions;
      const max = t.max_submissions;
      const pct = max && rem != null ? Math.min(100, Math.max(4, Math.round((rem / max) * 100))) : 100;
      const isLow = rem != null && rem <= 5;
      const tags = (t.tags || []).map((tg) => `<span class="badge badge-sky">${OX.esc(tg.name)}</span>`).join('');
      const priorityBadge = t.is_priority ? '<span class="badge badge-amber" style="font-size:.69rem">★ Nổi bật</span>' : '';
      const addr = [t.group_name, t.address_name].filter(Boolean).join(' • ') || t.address_detail || 'Kho OrderX';
      const cta = t.is_accepted
        ? `<div style="display:flex;gap:8px;align-items:center">${t.has_submission ? '<span class="badge badge-emerald">Đã nộp đơn</span>' : '<span class="badge badge-amber">Chưa nộp bài</span>'}<a href="/tasks/${t.id}" data-link class="btn btn-emerald" style="flex:1">Xem & Nộp bài →</a></div>`
        : `<button type="button" class="btn btn-primary" style="width:100%" data-acc="${t.id}">Nhận nhiệm vụ ngay</button>`;

      return `
        <article class="task-card ${t.is_priority ? 'priority' : ''} ${changed.has(t.id) ? 'flash-update' : ''}">
          <div class="task-card-top">
            <div class="task-tags">${OX.platformBadge(t.platform)}${priorityBadge}${tags}</div>
            <span class="badge ${isLow ? 'badge-rose' : 'badge-emerald'} mono">${rem == null ? 'Không giới hạn' : `Còn ${rem}${max ? '/' + max : ''}`}</span>
          </div>
          <h3 class="task-title">${OX.esc(t.title)}</h3>
          <div class="task-warehouse">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2" style="flex-shrink:0"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${OX.esc(addr)}</span>
          </div>
          <div class="task-metrics">
            <div class="metric-box profit"><div class="metric-box-label">Công dự kiến</div><div class="metric-box-val mono">${OX.vnd(t.earning_min)} – ${OX.vnd(t.earning_max)}</div></div>
            <div class="metric-box"><div class="metric-box-label">Giá chốt đơn</div><div class="metric-box-val mono">${OX.vnd(t.effective_target_price)}</div></div>
          </div>
          <div class="slot-bar-wrap">
            <div style="display:flex;justify-content:space-between;font-size:.73rem;color:#64748b"><span>Tiến độ nhận kèo</span><span class="mono">${rem == null ? 'Mở tự do' : `Còn ${rem} lượt`}</span></div>
            <div class="slot-bar-track"><div class="slot-bar-fill ${isLow ? 'low' : ''}" style="width:${pct}%"></div></div>
          </div>
          <div style="margin-top:auto">${cta}</div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', async () => {
      const id = Number(b.dataset.acc);
      b.disabled = true;
      b.textContent = 'Đang nhận...';
      try {
        await OX.api(`/api/tasks/${id}/accept`, { method: 'POST' });
        OX.toast('Đã nhận nhiệm vụ! Chuyển sang trang chi tiết & nộp bài...', 'success');
        OX.go(`/tasks/${id}`);
      } catch (err) { OX.toast(err.message, 'error'); b.disabled = false; b.textContent = 'Nhận nhiệm vụ ngay'; }
    }));
  }

  async function load() {
    try {
      const res = await OX.api('/api/tasks');
      allTasks = res.tasks || [];
      if (res.latest_event_id > OX.latestEventId) OX.latestEventId = res.latest_event_id;
      paint();
    } catch (err) { OX.toast(err.message, 'error'); }
  }

  const onRt = (e) => {
    const d = e.detail || {};
    if (Array.isArray(d.tasks)) {
      const ch = new Set((d.events || []).map((x) => Number(x.task_id)).filter(Boolean));
      allTasks = d.tasks;
      paint(ch);
    }
  };
  window.addEventListener('orderx:realtime', onRt);
  OX.onCleanup(() => window.removeEventListener('orderx:realtime', onRt));

  document.querySelectorAll('#t-plat-pills .filter-pill').forEach((b) => b.addEventListener('click', () => {
    activePlat = b.dataset.p;
    document.querySelectorAll('#t-plat-pills .filter-pill').forEach((x) => x.classList.toggle('active', x === b));
    paint();
  }));
  document.getElementById('t-search').addEventListener('input', () => paint());
  document.getElementById('t-state').addEventListener('change', () => paint());
  document.getElementById('t-sort').addEventListener('change', () => paint());
  document.getElementById('btn-ref-tasks').addEventListener('click', load);
  load();
}

// ==================== 2. TASK DETAIL & PROOF SUBMISSION ====================
export async function renderTaskDetail(root, taskId) {
  root.innerHTML = OX.renderAppShell('tasks', `<div class="tasks-grid">${OX.skeletonCards(2)}</div>`);
  OX.bindShellEvents();

  let task;
  try {
    const res = await OX.api(`/api/tasks/${taskId}`);
    task = res.task;
  } catch (err) {
    OX.toast(err.message, 'error');
    return OX.go('/tasks');
  }

  const target = Number(task.effective_target_price || 0);
  const bonus = Number(task.bonus || 0);
  const rem = task.remaining_submissions;
  const addrRaw = [task.address_name, task.address_detail].filter(Boolean).join(' - ') || 'Liên hệ hỗ trợ lấy địa chỉ kho';

  const itemsHtml = (task.order_items || []).map((it) => `
    <div style="padding:13px;border-radius:13px;background:#f8fbff;border:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <div style="min-width:0;flex:1">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
          <span class="badge badge-primary mono">SL: x${it.quantity || 1}</span>
          <a href="${OX.esc(it.product_link)}" target="_blank" rel="noopener noreferrer" style="font-weight:700;color:#2563eb;text-decoration:underline">${OX.esc(it.link_text || 'Link sản phẩm chính hãng')} ↗</a>
        </div>
        <div class="mono text-muted" style="font-size:.76rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${OX.esc(it.product_link)}</div>
      </div>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn btn-secondary btn-sm" data-copy-link="${OX.esc(it.product_link)}">Sao chép</button>
        <a href="${OX.esc(it.product_link)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Mở sàn</a>
      </div>
    </div>
  `).join('') || '<div class="text-muted" style="font-size:.86rem">Xem chi tiết link sản phẩm trong phần mô tả hướng dẫn.</div>';

  const imgsHtml = (task.template_images || []).map((im) => {
    const src = im.proxy_url || im.url || '';
    return src ? `<div class="template-img-card" data-lb="${OX.esc(src)}"><img src="${OX.esc(src)}" alt="Ảnh mẫu" loading="lazy"></div>` : '';
  }).join('');

  const html = `
    <div style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <a href="/tasks" data-link class="btn btn-secondary btn-sm">← Quay lại</a>
      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
        ${OX.platformBadge(task.platform)}
        <span id="td-slot-badge" class="badge ${rem != null && rem <= 5 ? 'badge-rose' : 'badge-emerald'} mono">Còn ${rem == null ? 'Không giới hạn' : rem} slot</span>
      </div>
    </div>

    <div class="task-detail-grid">
      <div style="display:flex;flex-direction:column;gap:16px">
        <div class="card">
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${(task.tags || []).map((tg) => `<span class="badge badge-sky">${OX.esc(tg.name)}</span>`).join('')}</div>
          <h1 style="margin:0 0 12px;font-size:1.38rem;font-weight:800;color:#0f172a">${OX.esc(task.title)}</h1>
          <div class="grid-2" style="margin-bottom:14px">
            <div class="metric-box"><div class="metric-box-label">Giá chốt OrderX</div><div class="metric-box-val mono" style="font-size:1.1rem">${OX.vnd(target)}</div></div>
            <div class="metric-box profit"><div class="metric-box-label">Công dự kiến</div><div class="metric-box-val mono" style="font-size:1.1rem">${OX.vnd(task.earning_min)} – ${OX.vnd(task.earning_max)}</div></div>
          </div>
          <div style="padding:11px 14px;border-radius:12px;background:#eff6ff;border:1px solid #bfdbfe;font-size:.84rem;margin-bottom:14px">
            <strong>Công thức:</strong> <span class="mono">Giá chốt (${OX.vnd(target)}) − Giá mua${bonus > 0 ? ' + Thưởng (' + OX.vnd(bonus) + ')' : ''} = Công thực nhận</span>
          </div>
          <h3 style="margin:0 0 7px;font-size:.94rem">Cách mua & Lưu ý</h3>
          <div style="white-space:pre-line;font-size:.89rem;color:#475569;background:#f8fbff;padding:13px 15px;border-radius:12px;border:1px solid var(--border)">${OX.esc(task.description || 'Mua đúng link và số lượng yêu cầu.')}</div>
        </div>

        <div class="card">
          <div class="card-header" style="margin-bottom:12px"><h3 class="card-title">Yêu cầu sản phẩm cần đặt</h3><span class="badge badge-slate">${(task.order_items || []).length} mục</span></div>
          <div style="display:flex;flex-direction:column;gap:10px">${itemsHtml}</div>
        </div>

        <div class="card" style="border-color:var(--emerald-border)">
          <div class="card-header" style="margin-bottom:10px">
            <div><h3 class="card-title">Đặt hàng về địa chỉ kho</h3>${task.group_name ? `<div class="text-muted" style="font-size:.79rem">Nhóm kho: <strong>${OX.esc(task.group_name)}</strong></div>` : ''}</div>
          </div>
          <div style="padding:12px 14px;border-radius:12px;background:#f8fbff;border:1px solid var(--border-strong);margin-bottom:10px">
            <div class="text-muted" style="font-size:.73rem;margin-bottom:3px">Địa chỉ gốc:</div>
            <div style="font-weight:700;font-size:.91rem">${OX.esc(addrRaw)}</div>
          </div>
          <div style="padding:12px 14px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">
              <span style="font-size:.77rem;font-weight:700;color:#059669">Địa chỉ gợi ý chống trùng sàn:</span>
              <div style="display:flex;gap:6px">
                <button type="button" class="btn btn-secondary btn-sm" id="btn-rand-addr">Đổi ngẫu nhiên</button>
                <button type="button" class="btn btn-emerald btn-sm" id="btn-copy-addr">Sao chép</button>
              </div>
            </div>
            <div id="gen-addr-txt" class="mono" style="font-size:.85rem;font-weight:700;color:#0f172a"></div>
          </div>
        </div>

        ${imgsHtml ? `<div class="card"><div class="card-header"><h3 class="card-title">Ảnh mẫu đặt hàng (Bấm để phóng to)</h3></div><div class="template-gallery">${imgsHtml}</div></div>` : ''}
      </div>

      <div id="submit-proof-section" class="card sticky-submit-card" style="border-color:#bfdbfe">
        <div class="card-header" style="margin-bottom:12px">
          <div><h2 class="card-title" style="font-size:1.1rem">Nộp bằng chứng đơn hàng</h2><div class="text-muted" style="font-size:.77rem">Lưu bảo mật & ưu tiên kiểm duyệt nhanh 24/7</div></div>
          <span class="badge badge-emerald">Duyệt nhanh</span>
        </div>

        <div id="pc-box" class="profit-calc-box">
          <div><div style="font-size:.74rem;font-weight:700;color:#065f46">CÔNG DỰ KIẾN THỰC NHẬN</div><div id="pc-hint" style="font-size:.76rem;color:#475569">Nhập giá mua thực tế để tự tính</div></div>
          <div id="pc-val" class="mono" style="font-size:1.25rem;font-weight:800">—</div>
        </div>

        <form id="f-submit-proof">
          <div class="form-group">
            <label class="form-label"><span>Giá mua thực tế (VNĐ) *</span><span class="mono text-muted" style="font-size:.75rem">Chốt: ${OX.vnd(target)}</span></label>
            <div class="input-group"><input class="form-input mono has-suffix" type="number" id="sp-price" required min="1000" placeholder="VD: 3208846"><span class="input-suffix">VNĐ</span></div>
          </div>
          <div class="form-group">
            <label class="form-label">Mã đơn hàng *</label>
            <input class="form-input mono" id="sp-code" required placeholder="Nhập chính xác mã đơn từ sàn TMĐT">
          </div>
          <div class="form-group">
            <label class="form-label">Ghi chú đơn hàng</label>
            <input class="form-input" id="sp-note" placeholder="VD: Đã áp voucher live 15%...">
          </div>
          <div class="form-group">
            <label class="form-label"><span>Ảnh bằng chứng * (tối đa 10 ảnh)</span><span id="sp-cnt" class="text-muted">0/10 ảnh</span></label>
            <div id="sp-drop" class="dropzone">
              <input type="file" id="sp-files" accept="image/*" multiple style="display:none">
              <div style="font-weight:700;font-size:.9rem;color:#1d4ed8;margin-bottom:3px">Bấm chọn ảnh hoặc kéo thả vào đây</div>
              <div class="text-muted" style="font-size:.77rem">Rõ tên, địa chỉ, sản phẩm, mã đơn & tổng tiền thanh toán cuối</div>
            </div>
            <div id="sp-thumbs" class="thumb-grid"></div>
          </div>
          <button type="submit" id="btn-sp-send" class="btn btn-primary btn-lg" style="width:100%">Xác nhận Nộp bài ngay</button>
        </form>
      </div>
    </div>

    <button type="button" class="btn btn-primary fab-scroll-submit" id="fab-go-sub">Nộp bằng chứng ↓</button>
  `;

  root.innerHTML = OX.renderAppShell('tasks', html);
  OX.bindShellEvents();

  const genAddr = () => {
    const h = Math.floor(Math.random() * 240) + 12;
    const a = Math.floor(Math.random() * 48) + 2;
    const pref = task.address_name ? `${task.address_name} - ` : '';
    const txt = `${pref}Số ${h} Ngõ ${a}, ${task.address_detail || 'Kho OrderX'}`;
    document.getElementById('gen-addr-txt').textContent = txt;
  };
  genAddr();
  document.getElementById('btn-rand-addr').addEventListener('click', genAddr);
  document.getElementById('btn-copy-addr').addEventListener('click', () => OX.copy(document.getElementById('gen-addr-txt').textContent, 'Đã sao chép địa chỉ kho chuẩn!'));
  document.querySelectorAll('[data-copy-link]').forEach((b) => b.addEventListener('click', () => OX.copy(b.dataset.copyLink, 'Đã sao chép link sản phẩm!')));
  document.querySelectorAll('[data-lb]').forEach((el) => el.addEventListener('click', () => OX.openLightbox(el.dataset.lb)));
  document.getElementById('fab-go-sub')?.addEventListener('click', () => document.getElementById('submit-proof-section').scrollIntoView({ behavior: 'smooth' }));

  const fab = document.getElementById('fab-go-sub');
  const sec = document.getElementById('submit-proof-section');
  if (fab && sec && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver((en) => { fab.style.opacity = en[0].isIntersecting ? '0' : '1'; fab.style.pointerEvents = en[0].isIntersecting ? 'none' : 'auto'; }, { threshold: 0.15 });
    obs.observe(sec);
    OX.onCleanup(() => obs.disconnect());
  }

  const priceEl = document.getElementById('sp-price');
  priceEl.addEventListener('input', () => {
    const buy = Number(priceEl.value || 0);
    const box = document.getElementById('pc-box');
    const val = document.getElementById('pc-val');
    const hint = document.getElementById('pc-hint');
    if (!buy) { box.classList.remove('negative'); val.textContent = '—'; hint.textContent = 'Nhập giá mua thực tế để tự tính'; return; }
    const net = (target - buy) + bonus;
    val.textContent = (net >= 0 ? '+' : '') + OX.vnd(net);
    box.classList.toggle('negative', net < 0);
    hint.textContent = net < 0 ? 'Cảnh báo: Giá mua cao hơn giá chốt!' : `Lợi nhuận ~${target > 0 ? ((net / target) * 100).toFixed(1) : 0}%`;
  });

  let files = [];
  const paintThumbs = () => {
    document.getElementById('sp-cnt').textContent = `${files.length}/10 ảnh`;
    const g = document.getElementById('sp-thumbs');
    g.innerHTML = files.map((f, i) => `<div class="thumb-item"><img src="${f.url}" data-tidx="${i}"><button type="button" class="thumb-remove" data-rm="${i}">✕</button></div>`).join('');
    g.querySelectorAll('[data-tidx]').forEach((img) => img.addEventListener('click', () => OX.openLightbox(files[Number(img.dataset.tidx)].url)));
    g.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { URL.revokeObjectURL(files[Number(b.dataset.rm)].url); files.splice(Number(b.dataset.rm), 1); paintThumbs(); }));
  };
  const addFiles = (fl) => {
    for (const f of Array.from(fl)) {
      if (!f.type.startsWith('image/')) continue;
      if (files.length >= 10) break;
      files.push({ file: f, url: URL.createObjectURL(f) });
    }
    paintThumbs();
  };
  const dz = document.getElementById('sp-drop');
  const fi = document.getElementById('sp-files');
  dz.addEventListener('click', () => fi.click());
  fi.addEventListener('change', (e) => { addFiles(e.target.files); fi.value = ''; });
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('dragover'); addFiles(e.dataTransfer.files); });

  document.getElementById('f-submit-proof').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (files.length === 0) return OX.toast('Vui lòng chọn ít nhất 1 ảnh bằng chứng đơn hàng', 'error');
    const btn = document.getElementById('btn-sp-send');
    btn.disabled = true;
    btn.textContent = 'Đang nén ảnh & gửi đơn...';
    try {
      const dataUrls = [];
      for (const f of files) dataUrls.push(await OX.fileToCompressedDataUrl(f.file));
      const res = await OX.api('/api/submissions', {
        method: 'POST',
        body: {
          task_id: task.id,
          purchase_price: Number(priceEl.value),
          order_code: document.getElementById('sp-code').value.trim(),
          user_note: document.getElementById('sp-note').value.trim(),
          images: dataUrls,
        },
      });
      OX.toast(res.message, 'success');
      OX.go('/history');
    } catch (err) {
      OX.toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Xác nhận Nộp bài ngay';
    }
  });
}

// ==================== 3. HISTORY ====================
export async function renderHistory(root) {
  const html = `
    <div class="page-header">
      <div><h1 class="page-title">Nhiệm vụ đã thực hiện</h1><p class="page-subtitle">Cập nhật mã vận đơn, báo đã giao & theo dõi tiến độ đối soát đơn hàng.</p></div>
      <a href="/tasks" data-link class="btn btn-primary btn-sm">+ Nhận nhiệm vụ mới</a>
    </div>
    <div class="kpi-grid">
      <div class="kpi-card emerald"><span class="kpi-label">Công dự kiến (Đang xử lý)</span><span id="h-est" class="kpi-value mono text-emerald">0 ₫</span></div>
      <div class="kpi-card"><span class="kpi-label">Tổng công đã nhận</span><span id="h-done" class="kpi-value mono">0 ₫</span></div>
      <div class="kpi-card"><span class="kpi-label">Chờ báo giao / đối soát</span><span id="h-app" class="kpi-value mono text-amber">0 đơn</span></div>
    </div>
    <div class="card">
      <div class="tabs-bar" id="h-tabs">
        <button class="tab-btn active" data-ht="pending">Đang kiểm duyệt <span class="tab-count" id="hc-pending">0</span></button>
        <button class="tab-btn" data-ht="approved">Đã duyệt đơn <span class="tab-count" id="hc-approved">0</span></button>
        <button class="tab-btn" data-ht="completed">Đã hoàn thành <span class="tab-count" id="hc-completed">0</span></button>
        <button class="tab-btn" data-ht="rejected">Bị từ chối <span class="tab-count" id="hc-rejected">0</span></button>
      </div>
      <div id="h-app-note" style="display:none;padding:11px 14px;border-radius:12px;background:var(--amber-soft);border:1px solid var(--amber-border);margin-bottom:14px;font-size:.84rem;color:#b45309">
        <strong>Lưu ý:</strong> Bấm <strong>"Báo đã giao"</strong> kèm ảnh xác nhận ngay sau khi đơn giao tới kho để được thanh toán nhanh nhất!
      </div>
      <div style="display:flex;gap:8px;margin-bottom:14px"><input id="h-q" class="form-input" style="max-width:360px;padding:9px 12px" placeholder="Tìm mã đơn, mã vận đơn, tên kèo..."><button id="h-rel" class="btn btn-secondary btn-sm">Làm mới</button></div>
      <div id="h-list" style="display:flex;flex-direction:column;gap:12px"></div>
    </div>
  `;
  root.innerHTML = OX.renderAppShell('history', html);
  OX.bindShellEvents();

  let subs = [];
  let tab = 'pending';

  const match = (s, t) => {
    if (t === 'pending') return s.status === 'pending' && !s.is_admin_approved;
    if (t === 'approved') return s.is_admin_approved && (s.status === 'pending' || s.status === 'exported_for_review');
    if (t === 'completed') return s.status === 'completed';
    if (t === 'rejected') return s.status === 'rejected';
    return true;
  };

  function paint() {
    document.getElementById('h-app-note').style.display = tab === 'approved' ? 'block' : 'none';
    const q = (document.getElementById('h-q')?.value || '').trim().toLowerCase();
    const list = subs.filter((s) => match(s, tab) && (!q || `${s.task_title_snapshot} ${s.order_code} ${s.tracking_code}`.toLowerCase().includes(q)));
    const box = document.getElementById('h-list');
    if (!list.length) { box.innerHTML = '<div style="text-align:center;padding:34px;color:#64748b">Chưa có đơn hàng nào trong mục này.</div>'; return; }

    box.innerHTML = list.map((s) => {
      const earn = s.status === 'completed' ? s.final_earning : s.estimated_earning;
      let stB = '<span class="badge badge-amber">Đang kiểm duyệt</span>';
      if (s.status === 'completed') stB = '<span class="badge badge-emerald">Hoàn thành</span>';
      else if (s.status === 'rejected') stB = '<span class="badge badge-rose">Từ chối</span>';
      else if (s.status === 'exported_for_review') stB = '<span class="badge badge-primary">Chờ đối soát kho</span>';
      else if (s.is_admin_approved) stB = '<span class="badge badge-emerald">Đã duyệt đơn</span>';

      const imgs = (s.proof_images || []).concat(s.delivery_images || []).map((u) => `<img src="${OX.esc(u)}" class="h-thumb" data-src="${OX.esc(u)}" style="width:44px;height:44px;border-radius:8px;object-fit:cover;cursor:zoom-in;border:1px solid var(--border-strong)">`).join('');
      let acts = '';
      if (tab === 'pending') acts = `<button class="btn btn-secondary btn-sm" data-trk="${s.id}">${s.tracking_code ? 'Sửa vận đơn' : 'Thêm vận đơn'}</button><button class="btn btn-danger btn-sm" data-del="${s.id}">Xóa</button>`;
      else if (tab === 'approved') acts = `<button class="btn btn-secondary btn-sm" data-trk="${s.id}">Vận đơn</button>${s.status === 'exported_for_review' ? '<button class="btn btn-secondary btn-sm" disabled>Đã báo giao ✓</button>' : `<button class="btn btn-emerald btn-sm" data-dlv="${s.id}">Báo đã giao</button>`}<button class="btn btn-danger btn-sm" data-del="${s.id}">Xóa</button>`;
      else if (tab === 'rejected' && s.can_resubmit) acts = `<button class="btn btn-primary btn-sm" data-resub="${s.id}">Nộp lại</button>`;

      return `
        <div style="padding:15px;border-radius:15px;background:#f8fbff;border:1px solid var(--border);display:flex;flex-direction:column;gap:10px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
            <div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px">${OX.platformBadge(s.platform_snapshot)}${stB}<span class="mono text-muted" style="font-size:.76rem">#${s.id} • ${OX.esc(s.created_at)}</span></div>
              <a href="/tasks/${s.task_id}" data-link style="font-weight:700;color:#0f172a">${OX.esc(s.task_title_snapshot)}</a>
            </div>
            <div style="text-align:right"><div class="text-muted" style="font-size:.73rem">${s.status === 'completed' ? 'Công đã nhận' : 'Công dự kiến'}</div><div class="mono ${earn >= 0 ? 'text-emerald' : 'text-rose'}" style="font-size:1.12rem;font-weight:800">${earn >= 0 ? '+' : ''}${OX.vnd(earn)}</div></div>
          </div>
          <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:.82rem;color:#475569">
            <span>Mã đơn: <strong class="mono">${OX.esc(s.order_code)}</strong></span>
            <span>Vận đơn: <strong class="mono">${OX.esc(s.tracking_code || 'Chưa có')}</strong></span>
            <span>Mua: <strong class="mono">${OX.vnd(s.purchase_price)}</strong> / Chốt: <strong class="mono">${OX.vnd(s.target_price_snapshot)}</strong></span>
          </div>
          ${s.admin_note ? `<div style="font-size:.81rem;padding:8px 11px;border-radius:10px;background:#eff6ff;border-left:3px solid #2563eb"><strong>Phản hồi duyệt đơn:</strong> ${OX.esc(s.admin_note)}</div>` : ''}
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div style="display:flex;gap:6px;flex-wrap:wrap">${imgs || '<span class="text-muted" style="font-size:.77rem">Chưa có ảnh</span>'}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">${acts}</div>
          </div>
        </div>
      `;
    }).join('');

    box.querySelectorAll('.h-thumb').forEach((im) => im.addEventListener('click', () => OX.openLightbox(im.dataset.src)));
    box.querySelectorAll('[data-trk]').forEach((b) => b.addEventListener('click', () => {
      const s = subs.find((x) => x.id === Number(b.dataset.trk));
      OX.showModal('Cập nhật mã vận đơn', `
        <form id="mf-trk">
          <div class="form-group"><label class="form-label">Mã vận đơn</label><input class="form-input mono" id="m-trk-v" value="${OX.esc(s?.tracking_code || '')}" required placeholder="J&T, SPX, LEX..."></div>
          <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Lưu vận đơn</button></div>
        </form>
      `);
      document.getElementById('mf-trk').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await OX.api(`/api/submissions/${s.id}/tracking`, { method: 'POST', body: { tracking_code: document.getElementById('m-trk-v').value.trim() } });
          OX.closeModal(); OX.toast('Đã lưu mã vận đơn!', 'success'); load();
        } catch (err) { OX.toast(err.message, 'error'); }
      });
    }));

    box.querySelectorAll('[data-dlv]').forEach((b) => b.addEventListener('click', () => {
      const id = Number(b.dataset.dlv);
      const d = new Date();
      const ddmm = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      OX.showModal('Báo đã giao hàng thành công', `
        <form id="mf-dlv">
          <div class="grid-2">
            <div class="form-group"><label class="form-label">Ngày giao (dd/mm) *</label><input class="form-input mono" id="m-dlv-d" value="${ddmm}" required></div>
            <div class="form-group"><label class="form-label">Tên shipper</label><input class="form-input" id="m-dlv-s" placeholder="Không bắt buộc"></div>
          </div>
          <div class="form-group"><label class="form-label">Ảnh bằng chứng Đã giao *</label><input class="form-input" type="file" id="m-dlv-f" accept="image/*" multiple required></div>
          <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-emerald">Xác nhận Đã giao</button></div>
        </form>
      `);
      document.getElementById('mf-dlv').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fl = Array.from(document.getElementById('m-dlv-f').files || []);
        if (!fl.length) return OX.toast('Chọn ảnh đã giao hàng', 'error');
        try {
          const imgs = [];
          for (const f of fl.slice(0, 6)) imgs.push(await OX.fileToCompressedDataUrl(f));
          await OX.api(`/api/submissions/${id}/confirm-delivery`, { method: 'POST', body: { delivery_date: document.getElementById('m-dlv-d').value.trim(), shipper_name: document.getElementById('m-dlv-s').value.trim(), delivery_images: imgs } });
          OX.closeModal(); OX.toast('Đã báo giao thành công!', 'success'); load();
        } catch (err) { OX.toast(err.message, 'error'); }
      });
    }));

    box.querySelectorAll('[data-resub]').forEach((b) => b.addEventListener('click', () => {
      const s = subs.find((x) => x.id === Number(b.dataset.resub));
      OX.showModal('Nộp lại bài đã từ chối', `
        <form id="mf-resub">
          <div class="form-group"><label class="form-label">Giá mua (VNĐ) *</label><input class="form-input mono" type="number" id="m-rs-p" value="${s.purchase_price}" required></div>
          <div class="form-group"><label class="form-label">Mã đơn *</label><input class="form-input mono" id="m-rs-c" value="${OX.esc(s.order_code)}" required></div>
          <div class="form-group"><label class="form-label">Ảnh mới (tùy chọn)</label><input class="form-input" type="file" id="m-rs-f" accept="image/*" multiple></div>
          <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Nộp lại</button></div>
        </form>
      `);
      document.getElementById('mf-resub').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const imgs = [];
          for (const f of Array.from(document.getElementById('m-rs-f').files || []).slice(0, 10)) imgs.push(await OX.fileToCompressedDataUrl(f));
          await OX.api(`/api/submissions/${s.id}/resubmit`, { method: 'POST', body: { purchase_price: Number(document.getElementById('m-rs-p').value), order_code: document.getElementById('m-rs-c').value.trim(), images: imgs } });
          OX.closeModal(); OX.toast('Đã nộp lại bài!', 'success'); tab = 'pending'; load();
        } catch (err) { OX.toast(err.message, 'error'); }
      });
    }));

    box.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Xóa bài nộp này?')) return;
      try { await OX.api(`/api/submissions/${b.dataset.del}/delete`, { method: 'POST' }); OX.toast('Đã xóa bài nộp', 'success'); load(); }
      catch (err) { OX.toast(err.message, 'error'); }
    }));
  }

  async function load() {
    try {
      const res = await OX.api('/api/submissions/my-history');
      subs = res.submissions || [];
      const c = res.counts || {};
      ['pending', 'approved', 'completed', 'rejected'].forEach((k) => { document.getElementById(`hc-${k}`).textContent = c[k] || 0; });
      document.getElementById('h-app').textContent = `${c.approved || 0} đơn`;
      document.getElementById('h-est').textContent = OX.vnd(res.totals?.estimated_in_progress || 0);
      document.getElementById('h-done').textContent = OX.vnd(res.totals?.completed_received || 0);
      paint();
    } catch (err) { OX.toast(err.message, 'error'); }
  }

  document.querySelectorAll('#h-tabs .tab-btn').forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.ht;
    document.querySelectorAll('#h-tabs .tab-btn').forEach((x) => x.classList.toggle('active', x === b));
    paint();
  }));
  document.getElementById('h-q').addEventListener('input', paint);
  document.getElementById('h-rel').addEventListener('click', load);
  load();
}

// ==================== 4. WITHDRAWALS ====================
export async function renderWithdrawals(root) {
  const bankCnt = OX.banks?.length || 68;
  const html = `
    <div class="page-header">
      <div><h1 class="page-title">Ví & Rút tiền</h1><p class="page-subtitle">Theo dõi dòng tiền thưởng & rút miễn phí về ${bankCnt}+ ngân hàng và ví điện tử Việt Nam.</p></div>
      <a href="/profile/bank-info" data-link class="btn btn-secondary btn-sm">Cập nhật ngân hàng →</a>
    </div>
    <div class="grid-split" style="margin-bottom:20px">
      <div class="wallet-hero-card">
        <div style="position:relative;z-index:1">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><span style="font-size:.8rem;font-weight:700;opacity:.88;text-transform:uppercase">Số dư khả dụng OrderX</span><span class="badge" style="background:rgba(255,255,255,.18);color:#fff">VND Wallet</span></div>
          <div id="w-bal" class="mono" style="font-size:2.2rem;font-weight:800;margin-bottom:18px">0 ₫</div>
          <div class="grid-2" style="padding-top:14px;border-top:1px solid rgba(255,255,255,.2)">
            <div><div style="font-size:.74rem;opacity:.8">Đang chờ chuyển khoản</div><div id="w-pend" class="mono" style="font-weight:700">0 ₫</div></div>
            <div><div style="font-size:.74rem;opacity:.8">Tổng tiền đã rút</div><div id="w-done" class="mono" style="font-weight:700">0 ₫</div></div>
          </div>
          <div id="w-bank" style="margin-top:14px;font-size:.8rem;background:rgba(0,0,0,.2);padding:10px 12px;border-radius:11px">Đang tải...</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="margin-bottom:12px"><h2 class="card-title">Tạo yêu cầu rút tiền</h2><span class="badge badge-emerald">Phí 0đ</span></div>
        <div id="w-warn" style="display:none;padding:11px;border-radius:11px;background:var(--rose-soft);border:1px solid var(--rose-border);margin-bottom:12px;font-size:.83rem">Chưa có thông tin ngân hàng. <a href="/profile/bank-info" data-link style="font-weight:700;color:#e11d48;text-decoration:underline">Cập nhật ngay →</a></div>
        <form id="f-wd">
          <div class="form-group">
            <label class="form-label">Số tiền cần rút (VNĐ) *</label>
            <div class="input-group"><input class="form-input mono has-suffix" type="number" id="w-amt" min="20001" step="1000" required placeholder="Tối thiểu 20,001"><span class="input-suffix">VNĐ</span></div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">
            ${[50000, 100000, 200000, 500000].map((v) => `<button type="button" class="btn btn-secondary btn-sm" data-qa="${v}">${v / 1000}K</button>`).join('')}
            <button type="button" class="btn btn-emerald btn-sm" id="w-all">Rút hết</button>
          </div>
          <button type="submit" class="btn btn-primary btn-lg" style="width:100%">Gửi yêu cầu rút tiền</button>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="tabs-bar"><button class="tab-btn active" data-ft="inc">Lịch sử cộng tiền</button><button class="tab-btn" data-ft="wd">Lịch sử rút tiền</button></div>
      <div id="fp-inc" class="table-wrap"><table class="ox-table"><thead><tr><th>Loại</th><th>Số tiền</th><th>Chi tiết</th><th>Thời gian</th></tr></thead><tbody id="tb-inc"></tbody></table></div>
      <div id="fp-wd" class="table-wrap" style="display:none"><table class="ox-table"><thead><tr><th>Mã</th><th>Số tiền</th><th>Ngân hàng</th><th>Trạng thái</th><th>Ghi chú</th><th>Thời gian</th></tr></thead><tbody id="tb-wd"></tbody></table></div>
    </div>
  `;
  root.innerHTML = OX.renderAppShell('withdrawals', html);
  OX.bindShellEvents();

  let avail = 0;
  async function load() {
    const res = await OX.api('/api/finances/overview');
    avail = Number(res.balance || 0);
    document.getElementById('w-bal').textContent = OX.vnd(avail);
    document.getElementById('w-pend').textContent = OX.vnd(res.pending_withdraw || 0);
    document.getElementById('w-done').textContent = OX.vnd(res.total_withdrawn || 0);
    const u = res.user || {};
    document.getElementById('w-warn').style.display = u.has_bank_info ? 'none' : 'block';
    document.getElementById('w-bank').innerHTML = u.has_bank_info ? `Ngân hàng: <strong>${OX.esc(u.bank_name)}</strong> • <span class="mono">${OX.esc(u.bank_account_number)}</span> (${OX.esc(u.bank_account_holder_name)})` : 'Chưa liên kết ngân hàng';
    document.getElementById('tb-inc').innerHTML = (res.income_history || []).map((tx) => {
      const [lbl, cls] = TYPE_MAP[tx.type] || [tx.type, 'badge-slate'];
      const a = Number(tx.amount || 0);
      return `<tr><td><span class="badge ${cls}">${lbl}</span></td><td class="mono ${a >= 0 ? 'text-emerald' : 'text-rose'}" style="font-weight:800">${a >= 0 ? '+' : ''}${OX.vnd(a)}</td><td>${OX.esc(tx.description)}</td><td class="mono text-muted">${OX.esc(tx.created_at)}</td></tr>`;
    }).join('') || '<tr><td colspan="4" style="text-align:center;padding:24px;color:#64748b">Chưa có giao dịch</td></tr>';
    document.getElementById('tb-wd').innerHTML = (res.withdrawal_history || []).map((w) => {
      const st = w.status === 'approved' ? '<span class="badge badge-emerald">Đã chuyển khoản</span>' : (w.status === 'rejected' ? '<span class="badge badge-rose">Từ chối</span>' : '<span class="badge badge-amber">Đang xử lý</span>');
      return `<tr><td class="mono">#${w.id}</td><td class="mono" style="font-weight:800">${OX.vnd(w.amount)}</td><td>${OX.esc(w.bank_name)} • <span class="mono">${OX.esc(w.bank_account_number)}</span></td><td>${st}</td><td>${OX.esc(w.admin_notes)}</td><td class="mono text-muted">${OX.esc(w.created_at)}</td></tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b">Chưa có yêu cầu rút tiền</td></tr>';
  }
  document.querySelectorAll('[data-qa]').forEach((b) => b.addEventListener('click', () => { document.getElementById('w-amt').value = b.dataset.qa; }));
  document.getElementById('w-all').addEventListener('click', () => { document.getElementById('w-amt').value = Math.floor(avail); });
  document.getElementById('f-wd').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await OX.api('/api/finances/withdrawals', { method: 'POST', body: { amount: Number(document.getElementById('w-amt').value) } });
      OX.toast(r.message, 'success');
      document.getElementById('w-amt').value = '';
      load();
    } catch (err) { OX.toast(err.message, 'error'); }
  });
  document.querySelectorAll('[data-ft]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-ft]').forEach((x) => x.classList.toggle('active', x === b));
    document.getElementById('fp-inc').style.display = b.dataset.ft === 'inc' ? 'block' : 'none';
    document.getElementById('fp-wd').style.display = b.dataset.ft === 'wd' ? 'block' : 'none';
  }));
  load();
}

// ==================== 5. REFERRALS ====================
export async function renderReferrals(root) {
  const html = `
    <div class="page-header"><div><h1 class="page-title">Hoa hồng & Đội nhóm</h1><p class="page-subtitle">Nhận ngay <strong>10.000đ thưởng kích hoạt</strong> + <strong>5% hoa hồng trọn đời</strong> từ thành viên bạn giới thiệu.</p></div></div>
    <div class="card" style="margin-bottom:18px;border-color:#bfdbfe">
      <div class="grid-ref-share">
        <div><label class="form-label">Mã giới thiệu</label><div style="display:flex;gap:8px"><input id="rf-code" class="form-input mono" readonly style="font-weight:800"><button id="rf-cc" class="btn btn-secondary">Copy</button></div></div>
        <div><label class="form-label">Link giới thiệu cá nhân</label><div style="display:flex;gap:8px"><input id="rf-link" class="form-input mono" readonly><button id="rf-cl" class="btn btn-primary">Copy link</button></div></div>
      </div>
    </div>
    <div class="kpi-grid">
      <div class="kpi-card emerald"><span class="kpi-label">Tổng hoa hồng đã nhận</span><span id="rf-rec" class="kpi-value mono text-emerald">0 ₫</span></div>
      <div class="kpi-card"><span class="kpi-label">Hoa hồng đang chờ</span><span id="rf-pen" class="kpi-value mono text-amber">0 ₫</span></div>
      <div class="kpi-card"><span class="kpi-label">Giao dịch hoa hồng</span><span id="rf-tx" class="kpi-value mono">0</span></div>
      <div class="kpi-card"><span class="kpi-label">Thành viên giới thiệu</span><span id="rf-mem" class="kpi-value mono">0</span></div>
    </div>
    <div class="card">
      <div class="tabs-bar">
        <button class="tab-btn active" data-rt="p">Đang chờ <span class="tab-count" id="rc-p">0</span></button>
        <button class="tab-btn" data-rt="c">Hoàn thành <span class="tab-count" id="rc-c">0</span></button>
        <button class="tab-btn" data-rt="m">Thành viên <span class="tab-count" id="rc-m">0</span></button>
      </div>
      <div id="rp-p" class="table-wrap"><table class="ox-table"><thead><tr><th>Loại</th><th>Dự kiến</th><th>Thành viên</th><th>Nhiệm vụ</th><th>Trạng thái</th><th>Ngày</th></tr></thead><tbody id="rtb-p"></tbody></table></div>
      <div id="rp-c" class="table-wrap" style="display:none"><table class="ox-table"><thead><tr><th>Loại</th><th>Đã nhận</th><th>Thành viên</th><th>Nhiệm vụ</th><th>Ngày</th></tr></thead><tbody id="rtb-c"></tbody></table></div>
      <div id="rp-m" class="table-wrap" style="display:none"><table class="ox-table"><thead><tr><th>Thành viên</th><th>Hạng</th><th>Đơn HT</th><th>Kích hoạt</th><th>Tham gia</th></tr></thead><tbody id="rtb-m"></tbody></table></div>
    </div>
  `;
  root.innerHTML = OX.renderAppShell('referrals', html);
  OX.bindShellEvents();

  const res = await OX.api('/api/finances/referrals');
  document.getElementById('rf-code').value = res.referral_code || '';
  document.getElementById('rf-link').value = res.referral_link || '';
  document.getElementById('rf-rec').textContent = OX.vnd(res.summary?.total_received || 0);
  document.getElementById('rf-pen').textContent = OX.vnd(res.summary?.total_pending || 0);
  document.getElementById('rf-tx').textContent = String(res.summary?.transaction_count || 0);
  document.getElementById('rf-mem').textContent = String(res.summary?.members_count || 0);
  document.getElementById('rc-p').textContent = (res.pending || []).length;
  document.getElementById('rc-c').textContent = (res.completed || []).length;
  document.getElementById('rc-m').textContent = (res.members || []).length;

  document.getElementById('rtb-p').innerHTML = (res.pending || []).map((p) => {
    const [tl, tc] = TYPE_MAP[p.type] || [p.type, 'badge-slate'];
    const [sl, sc] = STAGE_MAP[p.stage] || [p.stage, 'badge-slate'];
    return `<tr><td><span class="badge ${tc}">${tl}</span></td><td class="mono text-amber" style="font-weight:800">+${OX.vnd(p.expected_amount)}</td><td><strong>${OX.esc(p.from_username)}</strong></td><td>${OX.esc(p.task_title)}</td><td><span class="badge ${sc}">${sl}</span></td><td class="mono text-muted">${OX.esc(p.created_at)}</td></tr>`;
  }).join('') || '<tr><td colspan="6" style="text-align:center;padding:24px;color:#64748b">Chưa có hoa hồng chờ</td></tr>';

  document.getElementById('rtb-c').innerHTML = (res.completed || []).map((c) => {
    const [tl, tc] = TYPE_MAP[c.type] || [c.type, 'badge-slate'];
    return `<tr><td><span class="badge ${tc}">${tl}</span></td><td class="mono text-emerald" style="font-weight:800">+${OX.vnd(c.amount)}</td><td><strong>${OX.esc(c.from_username)}</strong></td><td>${OX.esc(c.task_title)}</td><td class="mono text-muted">${OX.esc(c.created_at)}</td></tr>`;
  }).join('') || '<tr><td colspan="5" style="text-align:center;padding:24px;color:#64748b">Chưa có hoa hồng hoàn thành</td></tr>';

  document.getElementById('rtb-m').innerHTML = (res.members || []).map((m) => `<tr><td><strong>${OX.esc(m.username)}</strong></td><td><span class="badge badge-primary">${OX.esc((m.rank || 'none').toUpperCase())}</span></td><td class="mono">${m.completed_tasks_count}</td><td>${m.referral_activated ? '<span class="badge badge-emerald">Đã kích hoạt</span>' : '<span class="badge badge-amber">Chưa đơn đầu</span>'}</td><td class="mono text-muted">${OX.esc(m.created_at)}</td></tr>`).join('') || '<tr><td colspan="5" style="text-align:center;padding:24px;color:#64748b">Chưa có thành viên</td></tr>';

  document.getElementById('rf-cc').addEventListener('click', () => OX.copy(document.getElementById('rf-code').value, 'Đã sao chép mã giới thiệu!'));
  document.getElementById('rf-cl').addEventListener('click', () => OX.copy(document.getElementById('rf-link').value, 'Đã sao chép link giới thiệu!'));
  document.querySelectorAll('[data-rt]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-rt]').forEach((x) => x.classList.toggle('active', x === b));
    ['p', 'c', 'm'].forEach((k) => { document.getElementById(`rp-${k}`).style.display = b.dataset.rt === k ? 'block' : 'none'; });
  }));
}

// ==================== 6. SUPPORT CHAT (ZERO ADMIN/TELEGRAM LEAKS) ====================
export async function renderSupport(root) {
  const html = `
    <div class="page-header"><div><h1 class="page-title">Hỗ trợ trực tuyến 24/7</h1><p class="page-subtitle">Đội ngũ CSKH OrderX luôn sẵn sàng giải đáp đơn hàng, đối soát và rút tiền.</p></div><span class="badge badge-emerald"><span class="pulse-dot" style="width:6px;height:6px"></span> CSKH trực tuyến</span></div>
    <div class="chat-shell">
      <div id="sc-msgs" class="chat-messages"><div style="text-align:center;color:#64748b;padding:28px">Đang kết nối phòng chat hỗ trợ...</div></div>
      <form id="sc-form" class="chat-composer">
        <input type="file" id="sc-file" accept="image/*" style="display:none">
        <button type="button" id="sc-att" class="btn btn-secondary btn-icon" title="Gửi ảnh"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></button>
        <input id="sc-inp" class="form-input" placeholder="Nhập tin nhắn cần hỗ trợ..." style="flex:1">
        <button type="submit" class="btn btn-primary">Gửi</button>
      </form>
    </div>
  `;
  root.innerHTML = OX.renderAppShell('support', html);
  OX.bindShellEvents();

  let lastId = 0;
  const box = document.getElementById('sc-msgs');
  const append = (msgs) => {
    if (!msgs?.length) return;
    if (lastId === 0) box.innerHTML = '';
    for (const m of msgs) {
      if (Number(m.id) <= lastId) continue;
      lastId = Number(m.id);
      const isMe = m.sender_role === 'user';
      const div = document.createElement('div');
      div.className = `chat-bubble ${isMe ? 'me' : 'other'}`;
      div.innerHTML = `${m.message ? `<div>${OX.esc(m.message)}</div>` : ''}${m.attachment_url ? `<img src="${OX.esc(m.attachment_url)}" style="max-width:220px;border-radius:10px;margin-top:6px;cursor:zoom-in" onclick="OX.openLightbox('${OX.esc(m.attachment_url)}')">` : ''}<div class="chat-meta">${isMe ? 'Bạn' : 'CSKH OrderX'} • ${OX.esc(m.created_at)}</div>`;
      box.appendChild(div);
    }
    box.scrollTop = box.scrollHeight;
  };
  const poll = async () => {
    try {
      const r = await OX.api(`/api/support/chat?after_id=${lastId}`);
      if (lastId === 0 && !r.messages?.length) box.innerHTML = '<div style="text-align:center;color:#64748b;padding:30px">Gửi tin nhắn ngay để được CSKH OrderX hỗ trợ nhanh nhất!</div>';
      else append(r.messages);
    } catch {}
  };
  poll();
  const tm = setInterval(poll, 4000);
  OX.onCleanup(() => clearInterval(tm));

  document.getElementById('sc-att').addEventListener('click', () => document.getElementById('sc-file').click());
  document.getElementById('sc-file').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const du = await OX.fileToCompressedDataUrl(f);
      const r = await OX.api('/api/support/chat', { method: 'POST', body: { message: document.getElementById('sc-inp').value.trim(), attachment: du } });
      document.getElementById('sc-inp').value = '';
      append([r.message_item]);
    } catch (err) { OX.toast(err.message, 'error'); }
    e.target.value = '';
  });
  document.getElementById('sc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = document.getElementById('sc-inp').value.trim();
    if (!t) return;
    document.getElementById('sc-inp').value = '';
    try { const r = await OX.api('/api/support/chat', { method: 'POST', body: { message: t } }); append([r.message_item]); }
    catch (err) { OX.toast(err.message, 'error'); }
  });
}

// ==================== 7. PROFILE & SMART 68+ BANK INFO ====================
export async function renderProfile(root) {
  const meRes = await OX.api('/api/auth/me');
  OX.user = meRes.user;
  OX.ranks = meRes.ranks || {};
  OX.banks = meRes.banks || [];
  const u = OX.user;
  const ri = OX.ranks[u.rank] || { label: u.rank, next: null };
  const oPct = ri.orders ? Math.min(100, Math.round((u.completed_tasks_count / ri.orders) * 100)) : 100;
  const dPct = ri.days ? Math.min(100, Math.round((u.days_active / ri.days) * 100)) : 100;

  const html = `
    <div class="page-header"><div><h1 class="page-title">Hồ sơ cá nhân</h1><p class="page-subtitle">Quản lý thông tin tài khoản, hạng thành viên & ngân hàng nhận tiền.</p></div><a href="/profile/bank-info" data-link class="btn btn-primary btn-sm">Thông tin ngân hàng →</a></div>
    <div class="card" style="margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:14px">
        <div class="avatar-circle" style="width:56px;height:56px;font-size:1.35rem;border-radius:16px">${OX.esc(String(u.username || 'U').slice(0, 1).toUpperCase())}</div>
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><h2 style="margin:0;font-size:1.3rem">${OX.esc(u.username)}</h2><button type="button" id="btn-rank-modal" class="badge badge-primary" style="cursor:pointer">★ ${OX.esc(ri.label)}</button></div>
          <div class="text-secondary" style="font-size:.84rem;margin-top:3px">${OX.esc(u.email)} • ${u.days_active} ngày • ${u.completed_tasks_count} đơn</div>
        </div>
      </div>
      ${ri.next ? `<div style="min-width:240px;flex:0 1 300px;padding:12px;border-radius:13px;background:#f8fbff;border:1px solid var(--border)"><div style="font-size:.77rem;font-weight:700;margin-bottom:6px">Tiến độ lên hạng <span style="color:#2563eb">${OX.esc(ri.next.toUpperCase())}</span></div><div style="font-size:.72rem;display:flex;justify-content:space-between"><span>Đơn HT</span><span class="mono">${u.completed_tasks_count}/${ri.orders}</span></div><div class="slot-bar-track" style="margin:3px 0 7px"><div class="slot-bar-fill" style="width:${oPct}%"></div></div><div style="font-size:.72rem;display:flex;justify-content:space-between"><span>Ngày HĐ</span><span class="mono">${u.days_active}/${ri.days}</span></div><div class="slot-bar-track" style="margin-top:3px"><div class="slot-bar-fill" style="width:${dPct}%"></div></div></div>` : ''}
    </div>

    <div class="kpi-grid">
      <div class="kpi-card emerald"><span class="kpi-label">Số dư hiện tại</span><span class="kpi-value mono text-emerald">${OX.vnd(u.balance)}</span></div>
      <div class="kpi-card"><span class="kpi-label">Tổng công nhiệm vụ</span><span class="kpi-value mono">${OX.vnd(u.total_task_earnings)}</span></div>
      <div class="kpi-card"><span class="kpi-label">Hoa hồng giới thiệu</span><span class="kpi-value mono text-blue">${OX.vnd(u.total_referral_bonuses)}</span></div>
    </div>

    <div class="grid-split">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Thông tin tài khoản</h3></div>
        <div class="form-group"><label class="form-label">Email đăng nhập</label><input class="form-input" value="${OX.esc(u.email)}" readonly></div>
        <div class="form-group"><label class="form-label">Mã giới thiệu</label><div style="display:flex;gap:8px"><input id="pf-ref" class="form-input mono" value="${OX.esc(u.referral_code)}"><button class="btn btn-secondary" data-pfs="referral_code|pf-ref">Lưu</button></div></div>
        <div class="form-group"><label class="form-label">Tên Zalo</label><div style="display:flex;gap:8px"><input id="pf-zn" class="form-input" value="${OX.esc(u.zalo_name || '')}"><button class="btn btn-secondary" data-pfs="zalo_name|pf-zn">Lưu</button></div></div>
        <div class="form-group" style="margin-bottom:0"><label class="form-label">SĐT Zalo</label><div style="display:flex;gap:8px"><input id="pf-zp" class="form-input mono" value="${OX.esc(u.zalo_phone || '')}"><button class="btn btn-secondary" data-pfs="zalo_phone|pf-zp">Lưu</button></div></div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Đổi mật khẩu & Ngân hàng</h3></div>
        <form id="f-chpw">
          <div class="form-group"><label class="form-label">Mật khẩu hiện tại</label><input class="form-input" type="password" name="current_password" required></div>
          <div class="form-group"><label class="form-label">Mật khẩu mới</label><input class="form-input" type="password" name="new_password" minlength="6" required></div>
          <button type="submit" class="btn btn-primary" style="width:100%">Cập nhật mật khẩu</button>
        </form>
        <div style="margin-top:16px;padding:13px;border-radius:13px;background:#f8fbff;border:1px solid var(--border)">
          <div style="font-weight:700;font-size:.86rem;margin-bottom:4px">Ngân hàng đang liên kết</div>
          ${u.has_bank_info ? `<div class="mono text-emerald" style="font-weight:700;font-size:.86rem">${OX.esc(u.bank_name)} — ${OX.esc(u.bank_account_number)}</div><div class="text-secondary" style="font-size:.81rem">${OX.esc(u.bank_account_holder_name)}</div>` : '<div class="text-rose" style="font-size:.83rem">Chưa liên kết ngân hàng</div>'}
          <a href="/profile/bank-info" data-link class="btn btn-secondary btn-sm" style="margin-top:9px">Xem / Cập nhật (${OX.banks.length}+ ngân hàng)</a>
        </div>
      </div>
    </div>
  `;
  root.innerHTML = OX.renderAppShell('profile', html);
  OX.bindShellEvents();

  document.getElementById('btn-rank-modal').addEventListener('click', () => {
    OX.showModal('Thông tin các Hạng (Rank) trên OrderX', `
      <div class="table-wrap"><table class="ox-table"><thead><tr><th>Hạng hiện tại</th><th>Hạng kế tiếp</th><th>Số đơn HT</th><th>Số ngày</th></tr></thead>
      <tbody>
        <tr><td><span class="badge badge-slate">Thành viên</span></td><td><strong>Silver</strong></td><td class="mono">5</td><td class="mono">5</td></tr>
        <tr><td><span class="badge badge-slate">Silver</span></td><td><strong>Gold</strong></td><td class="mono">15</td><td class="mono">15</td></tr>
        <tr><td><span class="badge badge-amber">Gold</span></td><td><strong>Diamond</strong></td><td class="mono">30</td><td class="mono">30</td></tr>
        <tr><td><span class="badge badge-primary">Diamond</span></td><td><strong>Cao nhất</strong></td><td class="mono">N/A</td><td class="mono">N/A</td></tr>
      </tbody></table></div>
    `, true);
  });
  document.querySelectorAll('[data-pfs]').forEach((b) => b.addEventListener('click', async () => {
    const [field, inpId] = b.dataset.pfs.split('|');
    try { const r = await OX.api('/api/profile/update', { method: 'POST', body: { field, value: document.getElementById(inpId).value.trim() } }); OX.user = r.user; OX.toast(r.message, 'success'); }
    catch (err) { OX.toast(err.message, 'error'); }
  }));
  document.getElementById('f-chpw').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { const r = await OX.api('/api/profile/change-password', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); OX.toast(r.message, 'success'); e.target.reset(); }
    catch (err) { OX.toast(err.message, 'error'); }
  });
}

export async function renderBankInfo(root) {
  const res = await OX.api('/api/profile/bank-requests');
  const u = res.current_bank || {};
  const banks = res.banks || [];
  const reqs = res.requests || [];
  const quickBanks = [
    'Vietcombank (VCB)', 'MBBank (MB)', 'Techcombank (TCB)', 'BIDV',
    'ACB', 'VPBank', 'TPBank', 'VietinBank (CTG)', 'Agribank', 'Ví MoMo',
  ].filter((b) => banks.includes(b));

  const html = `
    <div class="page-header"><div><h1 class="page-title">Thông tin ngân hàng</h1><p class="page-subtitle">Hỗ trợ đầy đủ <strong>${banks.length} ngân hàng, ngân hàng số & ví điện tử</strong> tại Việt Nam.</p></div><a href="/profile" data-link class="btn btn-secondary btn-sm">← Quay lại Hồ sơ</a></div>
    <div class="grid-2">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Cập nhật tài khoản nhận tiền</h3><span class="badge badge-sky">${banks.length} Ngân hàng</span></div>
        <form id="f-bank">
          <div class="form-group">
            <label class="form-label">Chọn nhanh ngân hàng phổ biến</label>
            <div class="bank-chip-row">${quickBanks.map((b) => `<button type="button" class="bank-chip ${u.bank_name === b ? 'active' : ''}" data-qbank="${OX.esc(b)}">${OX.esc(b.replace(/\s*\([^)]*\)/, ''))}</button>`).join('')}</div>
          </div>
          <div class="form-group">
            <label class="form-label">Tìm & Chọn Ngân hàng / Ví điện tử *</label>
            <input type="text" id="bk-filter" class="form-input" placeholder="Gõ để lọc nhanh (VD: Cake, Timo, Shinhan, MoMo, VCB...)" style="margin-bottom:7px;padding:8px 12px;font-size:.84rem">
            <select class="form-select" id="bk-select" name="requested_bank_name" required>
              <option value="">— Chọn trong ${banks.length} ngân hàng & ví —</option>
              ${banks.map((b) => `<option value="${OX.esc(b)}" ${u.bank_name === b ? 'selected' : ''}>${OX.esc(b)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Chủ tài khoản * (IN HOA không dấu)</label><input class="form-input mono" name="requested_account_holder_name" value="${OX.esc(u.bank_account_holder_name || '')}" required style="text-transform:uppercase" placeholder="NGUYEN VAN A"></div>
          <div class="form-group"><label class="form-label">Số tài khoản / SĐT Ví * (6–20 số)</label><input class="form-input mono" name="requested_account_number" value="${OX.esc(u.bank_account_number || '')}" required pattern="[0-9]{6,20}" placeholder="Nhập chính xác số tài khoản"></div>
          <div class="form-group"><label class="form-label">Chi nhánh / Tỉnh thành *</label><input class="form-input" name="requested_bank_branch" value="${OX.esc(u.bank_branch || '')}" required placeholder="CN Hà Nội / TP.HCM / Online"></div>
          <button type="submit" class="btn btn-primary btn-lg" style="width:100%">Gửi yêu cầu xác minh ngân hàng</button>
        </form>
      </div>
      <div class="card">
        <div class="card-header"><h3 class="card-title">Tài khoản đang áp dụng</h3><span class="badge ${u.has_bank_info ? 'badge-emerald' : 'badge-rose'}">${u.has_bank_info ? 'Đã xác minh' : 'Chưa liên kết'}</span></div>
        <div style="padding:16px;border-radius:14px;background:#f8fbff;border:1px solid var(--border);margin-bottom:16px">
          ${u.has_bank_info ? `<div style="font-weight:800;font-size:1.05rem">${OX.esc(u.bank_name)}</div><div class="mono text-emerald" style="font-size:1.2rem;font-weight:800;margin:6px 0">${OX.esc(u.bank_account_number)}</div><div style="font-weight:600;font-size:.88rem">${OX.esc(u.bank_account_holder_name)} • ${OX.esc(u.bank_branch)}</div>` : '<div class="text-secondary">Chưa liên kết ngân hàng. Hãy điền thông tin bên cạnh để bắt đầu rút thưởng.</div>'}
        </div>
        <div style="padding:11px 13px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;font-size:.8rem;color:#065f46;margin-bottom:16px">
          🔒 <strong>Cam kết bảo mật:</strong> Thông tin số tài khoản & tên chủ thẻ của bạn được mã hóa bảo vệ, tuyệt đối không công khai trên nhóm cộng đồng khi rút tiền.
        </div>
        <div style="font-weight:700;font-size:.88rem;margin-bottom:8px">Lịch sử yêu cầu</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${reqs.map((r) => `<div style="padding:11px;border-radius:11px;background:#f8fbff;border:1px solid var(--border)"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>${OX.esc(r.requested_bank_name)} — <span class="mono">${OX.esc(r.requested_account_number)}</span></strong><span class="badge ${r.status === 'approved' ? 'badge-emerald' : (r.status === 'rejected' ? 'badge-rose' : 'badge-amber')}">${r.status === 'approved' ? 'Đã duyệt' : (r.status === 'rejected' ? 'Từ chối' : 'Đang duyệt')}</span></div><div class="text-muted" style="font-size:.78rem;margin-top:3px">${OX.esc(r.requested_account_holder_name)} • ${OX.esc(r.requested_bank_branch)}</div></div>`).join('') || '<div class="text-muted" style="font-size:.83rem">Chưa có yêu cầu thay đổi nào.</div>'}
        </div>
      </div>
    </div>
  `;
  root.innerHTML = OX.renderAppShell('profile', html);
  OX.bindShellEvents();

  const sel = document.getElementById('bk-select');
  const filterInp = document.getElementById('bk-filter');
  const rebuildOptions = (q = '', selectedVal = sel.value) => {
    const query = q.trim().toLowerCase();
    const matched = query ? banks.filter((b) => b.toLowerCase().includes(query)) : banks;
    sel.innerHTML = `<option value="">— ${matched.length} ngân hàng phù hợp —</option>` +
      matched.map((b) => `<option value="${OX.esc(b)}" ${b === selectedVal ? 'selected' : ''}>${OX.esc(b)}</option>`).join('');
    if (query && matched.length === 1) sel.value = matched[0];
  };
  filterInp.addEventListener('input', () => rebuildOptions(filterInp.value, sel.value));

  document.querySelectorAll('[data-qbank]').forEach((btn) => btn.addEventListener('click', () => {
    const target = btn.dataset.qbank;
    filterInp.value = '';
    rebuildOptions('', target);
    sel.value = target;
    document.querySelectorAll('[data-qbank]').forEach((x) => x.classList.toggle('active', x === btn));
  }));

  document.getElementById('f-bank').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { const r = await OX.api('/api/profile/bank-requests', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); OX.toast(r.message, 'success'); renderBankInfo(root); }
    catch (err) { OX.toast(err.message, 'error'); }
  });
}
