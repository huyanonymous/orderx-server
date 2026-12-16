// Authenticated User Views — Instant Cached Tab Switching + Live WS/SSE Push Updates + 68 Searchable Banks
// Zero upstream API leaks, zero Admin leaks, strict pro-web-ui typography & tabular numbers.
import { ICONS, OX } from './core.js';

const TYPE_MAP = {
  TASK_COMPLETION_REWARD: ['Công hoàn thành đơn', 'badge-ok'],
  REFERRAL_COMMISSION: ['Hoa hồng giới thiệu', 'badge-accent'],
  REFERRAL_ACTIVATION_BONUS: ['Thưởng kích hoạt', 'badge-warn'],
  ADMIN_ADJUSTMENT_ADD: ['Thưởng hệ thống', 'badge-ok'],
  ADMIN_ADJUSTMENT_SUBTRACT: ['Điều chỉnh số dư', 'badge-danger'],
};

const STAGE_MAP = {
  waiting_first_order: ['Chờ đơn đầu', 'badge-neutral'],
  first_order_in_progress: ['Đơn đầu đang chạy', 'badge-warn'],
  pending_approval: ['Đang kiểm duyệt', 'badge-warn'],
  admin_approved: ['Đã duyệt đơn', 'badge-accent'],
  waiting_reconcile: ['Chờ đối soát kho', 'badge-accent'],
  completed: ['Hoàn thành', 'badge-ok'],
};

function extractWarehouseSymbol(addressName) {
  const raw = String(addressName || '').trim();
  if (!raw) return '';
  return raw.replace(/^\s*(?:k[íýi]\s*hi[ệe]u|m[ãa]\s*nh[ậa]n\s*di[ệe]n)\s*[:\-–]?\s*/i, '').trim() || raw;
}

function capitalizeStreetPrefix(str) {
  const s = String(str || '').trim();
  if (!s) return '';
  const titled = s.replace(/^(đường|phố|thôn|ngõ|ấp|khu\s+phố|tổ)\s+/i, (m) => m[0].toUpperCase() + m.slice(1).toLowerCase());
  // If user/upstream wrote all-lowercase street name (e.g. "đường khuyến lương"), title-case words cleanly
  if (titled === titled.toLowerCase() || /^[Đđ]ường\s+[a-zà-ỹ\s]+$/.test(titled)) {
    return titled.replace(/(^|\s)([a-zà-ỹ])/g, (_, sp, ch) => sp + ch.toUpperCase());
  }
  return titled[0].toUpperCase() + titled.slice(1);
}

function parseWarehouseAddress(task) {
  const rawDetail = String(task?.address_detail || '').trim();
  const symbol = extractWarehouseSymbol(task?.address_name);
  if (!rawDetail) {
    return { symbol, rawDetail: 'Liên hệ hỗ trợ để lấy địa chỉ kho', streets: [], tail: '' };
  }

  let body = rawDetail.replace(/\.+$/, '').trim();
  body = body.replace(/^(?:full|xx|x{2,}|s[ốo]\s*xx)\s+/i, '').trim();

  let streetPart = body;
  let tail = '';
  const firstComma = body.indexOf(',');
  if (firstComma !== -1) {
    streetPart = body.slice(0, firstComma).trim();
    tail = body.slice(firstComma + 1).trim();
  }

  // Handle uncomma'd ward/district inside streetPart (e.g. "... / Cổ Nhuế Phường Đông Ngạc, Hà Nội")
  const adminMatch = streetPart.match(/\s+((?:Phường|Xã|Thị\s+trấn|Quận|Huyện)\b.*)$/i);
  if (adminMatch && adminMatch.index > 0) {
    const extractedWard = adminMatch[1].trim();
    streetPart = streetPart.slice(0, adminMatch.index).trim();
    tail = tail ? `${extractedWard}, ${tail}` : extractedWard;
  }

  const leadTypeMatch = streetPart.match(/^(đường|phố|thôn|ngõ|ấp|khu\s+phố|tổ)\s+/i);
  const leadType = leadTypeMatch ? (leadTypeMatch[1][0].toUpperCase() + leadTypeMatch[1].slice(1).toLowerCase()) : '';

  const rawOptions = streetPart.split('/').map((x) => x.trim()).filter(Boolean);
  const streets = [];
  for (let opt of rawOptions) {
    // Check large numeric house range like "Đường Quốc lộ 700-800"
    let range = null;
    const rangeM = opt.match(/\s+(\d{2,4})\s*[-–]\s*(\d{2,4})$/);
    if (rangeM) {
      const a = Number(rangeM[1]);
      const b = Number(rangeM[2]);
      if (b > a && a >= 50) {
        range = [a, b];
        opt = opt.slice(0, rangeM.index).trim();
      }
    }

    // Expand small dual street suffix like "Việt Hà 1–2" (keep "Liên Khu 5-6" intact)
    const dualM = !/liên\s*khu/i.test(opt) ? opt.match(/^(.*\S)\s+(\d)\s*[–-]\s*(\d)$/) : null;
    const expanded = dualM
      ? [`${dualM[1]} ${dualM[2]}`, `${dualM[1]} ${dualM[3]}`]
      : [opt];

    for (const item of expanded) {
      let clean = item.trim();
      if (leadType && !/^(đường|phố|thôn|ngõ|ấp|khu\s+phố|tổ)\b/i.test(clean)) {
        clean = `${leadType} ${clean}`;
      }
      streets.push({ name: capitalizeStreetPrefix(clean), range });
    }
  }

  return {
    symbol,
    rawDetail,
    streets: streets.length ? streets : [{ name: capitalizeStreetPrefix(streetPart), range: null }],
    tail,
  };
}

function generateSuggestedAddress(parsed, prevAddr = '') {
  if (!parsed || !parsed.streets || !parsed.streets.length) return parsed?.rawDetail || '';
  let attempt = 0;
  let result = '';
  while (attempt < 6) {
    attempt++;
    const pick = parsed.streets[Math.floor(Math.random() * parsed.streets.length)];
    let house;
    if (pick.range) {
      house = Math.floor(Math.random() * (pick.range[1] - pick.range[0] + 1)) + pick.range[0];
    } else {
      house = Math.floor(Math.random() * 260) + 15;
      if (house === 123) house = 138;
    }
    let alley = Math.floor(Math.random() * 45) + 4;
    if (alley === 12) alley = 16;
    let sub = Math.floor(Math.random() * 24) + 2;
    if (sub === 19) sub = 11;

    const fullStreet = parsed.tail ? `${pick.name}, ${parsed.tail}` : pick.name;
    result = `Số ${house}, ngõ ${alley}/${sub} ${fullStreet}`;
    if (result !== prevAddr) break;
  }
  return result;
}

function getTaskQuantity(task) {
  const items = Array.isArray(task?.order_items) ? task.order_items : [];
  if (items.length > 0) {
    const sum = items.reduce((acc, it) => acc + Math.max(1, Number(it.quantity || 1)), 0);
    if (sum > 0) return sum;
  }
  const title = String(task?.title || '');
  const m = title.match(/(?:^|\b)(?:x|sl|combo)\s*(\d{1,3})\b/i)
    || title.match(/^\s*(\d{1,3})\s*(?:lon|h[ộo]p|th[ùu]ng|chai|t[úu]i|g[óo]i|b[ộo]|c[áa]i|sp)\b/i);
  return m ? Math.max(1, Number(m[1])) : 1;
}

// ==================== 1. TASKS (INSTANT CACHE — ZERO RE-SYNC ON TAB SWITCH!) ====================
export async function renderTasks(root) {
  const html = `
    <div class="page-head">
      <div>
        <h1>Danh sách nhiệm vụ</h1>
        <p>Chọn kèo phù hợp, đặt COD về đúng địa chỉ kho và theo dõi tiền công trực tiếp.</p>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <span class="badge badge-neutral mono" id="t-cnt">0 nhiệm vụ</span>
        <span class="badge badge-ok mono" id="t-acc">0 đã nhận</span>
        <button type="button" id="btn-ref-tasks" class="btn btn-secondary btn-sm">Cập nhật danh sách</button>
      </div>
    </div>

    <div class="toolbar">
      <div style="flex:1;min-width:210px"><input id="t-search" class="input" placeholder="Tìm sản phẩm, địa chỉ kho, kí hiệu..." style="min-height:38px"></div>
      <div class="pill-group" id="t-plat-pills">
        <button type="button" class="pill-btn active" data-p="all">Tất cả sàn</button>
        <button type="button" class="pill-btn" data-p="tiktok">${ICONS.tiktok(14)}<span>TikTok</span></button>
        <button type="button" class="pill-btn" data-p="shopee">${ICONS.shopee(14)}<span>Shopee</span></button>
        <button type="button" class="pill-btn" data-p="lazada">${ICONS.lazada(14)}<span>Lazada</span></button>
        <button type="button" class="pill-btn" data-p="tiki">${ICONS.tiki(14)}<span>Tiki</span></button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <select id="t-state" class="select" style="width:auto;min-height:38px;padding:6px 10px;font-size:.875rem">
          <option value="all">Mọi trạng thái</option>
          <option value="unaccepted">Chưa nhận</option>
          <option value="accepted">Đã nhận</option>
          <option value="low_slots">Sắp hết lượt</option>
        </select>
        <select id="t-sort" class="select" style="width:auto;min-height:38px;padding:6px 10px;font-size:.875rem">
          <option value="priority">Mới nhất & Ưu tiên</option>
          <option value="earning_desc">Công cao nhất</option>
          <option value="slots_asc">Ít lượt còn lại nhất</option>
          <option value="price_asc">Giá chốt thấp → cao</option>
        </select>
      </div>
    </div>

    <div id="tasks-grid" class="tasks-grid"></div>
  `;

  OX.mountAppShell(root, 'tasks', html);

  let allTasks = Array.isArray(OX.cache.tasks) ? OX.cache.tasks : [];
  let activePlat = 'all';

  function paint(highlightId = null) {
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

    const cntEl = document.getElementById('t-cnt');
    if (cntEl) {
      if (allTasks.length === 0) {
        cntEl.textContent = 'Hết nhiệm vụ';
        cntEl.className = 'badge badge-warn';
      } else {
        cntEl.textContent = `${list.length} nhiệm vụ`;
        cntEl.className = 'badge badge-neutral mono';
      }
    }
    document.getElementById('t-acc').textContent = `${allTasks.filter((x) => x.is_accepted).length} đã nhận`;

    const grid = document.getElementById('tasks-grid');
    if (!grid) return;
    if (allTasks.length === 0) {
      const tgUrl = String(OX.cache.community?.telegram_bot_url || '').trim();
      const hasTg = /^https?:\/\/t\.me\/.+/i.test(tgUrl);
      grid.innerHTML = `
        <div class="empty-tasks-box" role="status" aria-live="polite">
          <div class="empty-tasks-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
              <path d="m3.3 7 8.7 5 8.7-5"/>
              <path d="M12 22V12"/>
            </svg>
          </div>
          <h2 class="empty-tasks-title">Hiện tại đã hết nhiệm vụ</h2>
          <p class="empty-tasks-desc">Tất cả nhiệm vụ hiện đã hết lượt nhận hoặc tạm đóng. Hệ thống tự động cập nhật realtime ngay khi có đợt nhiệm vụ mới — bạn có thể bấm kiểm tra lại hoặc xem các đơn đã nộp.</p>
          <div class="empty-tasks-actions">
            <button type="button" id="btn-empty-ref" class="btn btn-primary btn-sm">Kiểm tra nhiệm vụ mới</button>
            ${hasTg ? `<a href="${OX.esc(tgUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">Nhận báo kèo qua Telegram</a>` : ''}
            <a href="/history" data-link class="btn btn-secondary btn-sm">Xem lịch sử đơn</a>
          </div>
        </div>
      `;
      document.getElementById('btn-empty-ref')?.addEventListener('click', (e) => {
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = 'Đang kiểm tra...';
        fetchFresh(null, true).finally(() => {
          if (document.body.contains(btn)) {
            btn.disabled = false;
            btn.textContent = 'Kiểm tra nhiệm vụ mới';
          }
        });
      });
      return;
    }

    if (list.length === 0) {
      grid.innerHTML = `
        <div class="empty-tasks-box">
          <div class="empty-tasks-icon" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
            </svg>
          </div>
          <h2 class="empty-tasks-title">Không tìm thấy nhiệm vụ khớp bộ lọc</h2>
          <p class="empty-tasks-desc">Hiện vẫn còn ${allTasks.length} nhiệm vụ đang mở ở các sàn hoặc trạng thái khác.</p>
          <div class="empty-tasks-actions">
            <button type="button" id="btn-reset-filter" class="btn btn-secondary btn-sm">Xóa bộ lọc</button>
          </div>
        </div>
      `;
      document.getElementById('btn-reset-filter')?.addEventListener('click', () => {
        activePlat = 'all';
        const sInp = document.getElementById('t-search');
        const stSel = document.getElementById('t-state');
        if (sInp) sInp.value = '';
        if (stSel) stSel.value = 'all';
        document.querySelectorAll('#t-plat-pills [data-p]').forEach((x) => x.classList.toggle('active', x.dataset.p === 'all'));
        paint();
      });
      return;
    }

    grid.innerHTML = list.map((t) => {
      const rem = t.remaining_submissions;
      const max = t.max_submissions;
      const pct = max && rem != null ? Math.min(100, Math.max(4, Math.round((rem / max) * 100))) : 100;
      const isLow = rem != null && rem <= 5;
      const qty = getTaskQuantity(t);
      const sym = extractWarehouseSymbol(t.address_name);
      const addr = String(t.address_detail || t.address_name || 'Kho OrderX').trim();
      const cta = t.is_accepted
        ? `<div style="display:flex;gap:8px;align-items:center">${t.has_submission ? '<span class="badge badge-ok">Đã nộp đơn</span>' : '<span class="badge badge-warn">Chờ nộp bài</span>'}<a href="/tasks/${t.id}" data-link class="btn btn-ok" style="flex:1">Mở & Nộp bằng chứng</a></div>`
        : `<button type="button" class="btn btn-primary" style="width:100%" data-acc="${t.id}">Nhận nhiệm vụ</button>`;

      return `
        <article class="task-card ${Number(highlightId) === Number(t.id) ? 'flash' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
              ${OX.platformBadge(t.platform)}
              <span class="badge badge-accent mono">SL: x${qty}</span>
              ${sym ? `<span class="badge badge-neutral">KH: ${OX.esc(sym)}</span>` : ''}
              ${t.is_priority ? '<span class="badge badge-warn">Ưu tiên</span>' : ''}
            </div>
            <span class="badge ${isLow ? 'badge-danger' : 'badge-ok'} mono">${rem == null ? 'Mở tự do' : `Còn ${rem}${max ? '/' + max : ''}`}</span>
          </div>
          <h2 style="font-size:1.0625rem;line-height:1.35">${OX.esc(t.title)}</h2>
          <div class="text-secondary" style="font-size:.8125rem;padding:8px 10px;border-radius:8px;background:var(--surface-subtle);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${OX.esc(addr)}</div>
          <div class="task-metrics">
            <div class="metric-cell profit"><div class="metric-cell-label">Công dự kiến</div><div class="metric-cell-val mono">${OX.vnd(t.earning_min)} – ${OX.vnd(t.earning_max)}</div></div>
            <div class="metric-cell"><div class="metric-cell-label">Giá chốt đơn</div><div class="metric-cell-val mono">${OX.vnd(t.effective_target_price)}</div></div>
          </div>
          <div>
            <div style="display:flex;justify-content:space-between;font-size:.75rem;color:var(--muted);margin-bottom:5px"><span>Lượt nhận còn lại</span><span class="mono">${rem == null ? 'Không giới hạn' : `${rem} lượt`}</span></div>
            <div class="progress-track"><div class="progress-fill ${isLow ? 'low' : ''}" style="width:${pct}%"></div></div>
          </div>
          <div style="margin-top:auto;padding-top:4px">${cta}</div>
        </article>
      `;
    }).join('');

    grid.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', async () => {
      const id = Number(b.dataset.acc);
      b.disabled = true;
      b.textContent = 'Đang nhận...';
      try {
        await OX.api(`/api/tasks/${id}/accept`, { method: 'POST' });
        const found = allTasks.find((x) => x.id === id);
        if (found) found.is_accepted = true;
        OX.cache.tasks = allTasks;
        OX.toast('Đã nhận nhiệm vụ', 'success');
        OX.go(`/tasks/${id}`);
      } catch (err) { OX.toast(err.message, 'error'); b.disabled = false; b.textContent = 'Nhận nhiệm vụ'; }
    }));
  }

  async function fetchFresh(highlightId = null, manual = false) {
    try {
      const res = await OX.api('/api/tasks');
      allTasks = res.tasks || [];
      OX.cache.tasks = allTasks;
      if (res.community) OX.cache.community = res.community;
      paint(highlightId);
      if (manual) {
        if (allTasks.length === 0) OX.toast('Hiện tại vẫn chưa có nhiệm vụ mới', 'info');
        else OX.toast(`Đã cập nhật ${allTasks.length} nhiệm vụ đang mở`, 'success');
      }
    } catch (err) { OX.toast(err.message, 'error'); }
  }

  // Instant paint from cache if present — NO reload flash when switching tabs!
  if (OX.cache.tasks) {
    paint();
  } else {
    document.getElementById('tasks-grid').innerHTML = '<div class="panel" style="grid-column:1/-1;text-align:center;color:var(--muted)">Đang tải danh sách nhiệm vụ...</div>';
    await fetchFresh();
  }

  // Live WS/SSE update when tasks change in background!
  const onWs = (e) => {
    const evt = e.detail || {};
    if (['task_added', 'task_updated', 'task_closed', 'slots_changed', 'settings_updated'].includes(evt.type)) {
      fetchFresh(evt.payload?.task_id || null);
    }
  };
  window.addEventListener('orderx:ws', onWs);
  OX.onCleanup(() => window.removeEventListener('orderx:ws', onWs));

  document.querySelectorAll('#t-plat-pills [data-p]').forEach((b) => b.addEventListener('click', () => {
    activePlat = b.dataset.p;
    document.querySelectorAll('#t-plat-pills [data-p]').forEach((x) => x.classList.toggle('active', x === b));
    paint();
  }));
  document.getElementById('t-search').addEventListener('input', () => paint());
  document.getElementById('t-state').addEventListener('change', () => paint());
  document.getElementById('t-sort').addEventListener('change', () => paint());
  document.getElementById('btn-ref-tasks').addEventListener('click', () => fetchFresh(null, true));
}

// ==================== 2. TASK DETAIL & PROOF SUBMISSION ====================
export async function renderTaskDetail(root, taskId) {
  OX.mountAppShell(root, 'tasks', '<div class="panel" style="text-align:center;color:var(--muted)">Đang mở chi tiết nhiệm vụ...</div>');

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
  const totalQty = getTaskQuantity(task);
  const parsedAddr = parseWarehouseAddress(task);
  const symbol = parsedAddr.symbol;
  const exampleStreet = parsedAddr.streets[0]
    ? (parsedAddr.tail ? `${parsedAddr.streets[0].name}, ${parsedAddr.tail}` : parsedAddr.streets[0].name)
    : parsedAddr.rawDetail;
  const hasMultipleStreets = parsedAddr.streets.length > 1;
  const sampleReceiverName = `Nguyễn Văn Đoàn${symbol ? ' ' + symbol : ''}`;

  const itemsHtml = (task.order_items || []).map((it) => {
    const qty = Math.max(1, Number(it.quantity || 1));
    return `
      <div style="padding:14px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;flex-wrap:wrap">
            <span class="item-qty-badge mono">Số lượng: x${qty}</span>
            <a href="${OX.esc(it.product_link)}" target="_blank" rel="noopener noreferrer" style="font-weight:700;color:var(--accent);text-decoration:underline">${OX.esc(it.link_text || 'Link sản phẩm chính hãng')}</a>
          </div>
          <div class="mono text-muted" style="font-size:.75rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${OX.esc(it.product_link)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          <button type="button" class="btn btn-secondary btn-sm" data-copy-link="${OX.esc(it.product_link)}">Sao chép link</button>
          <a href="${OX.esc(it.product_link)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Mở sản phẩm</a>
        </div>
      </div>
    `;
  }).join('') || '<div class="text-muted" style="font-size:.875rem">Xem chi tiết sản phẩm trong phần hướng dẫn đặt đơn.</div>';

  const validImgs = (task.template_images || []).filter((im) => im && (im.proxy_url || im.url));
  const imgsHtml = validImgs.map((im, idx) => {
    const src = im.proxy_url || im.url || '';
    const cap = im.caption ? OX.esc(im.caption) : `Ảnh mẫu ${idx + 1}/${validImgs.length}`;
    return `
      <div class="template-img" data-lb="${OX.esc(src)}">
        <img src="${OX.esc(src)}" alt="${cap}" loading="lazy">
        <div class="template-img-cap">
          <strong>${cap}</strong>
          <span class="text-accent" style="font-weight:500">Bấm để phóng to</span>
        </div>
      </div>
    `;
  }).join('');

  const html = `
    <div style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <a href="/tasks" data-link class="btn btn-secondary btn-sm">← Quay lại danh sách</a>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        ${OX.platformBadge(task.platform)}
        <span class="item-qty-badge mono">Số lượng: x${totalQty}</span>
        <span class="badge ${rem != null && rem <= 5 ? 'badge-danger' : 'badge-ok'} mono">Còn ${rem == null ? 'mở tự do' : `${rem} lượt`}</span>
      </div>
    </div>

    <div class="task-detail-grid">
      <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
        <div class="panel">
          <h1 style="font-size:1.375rem;margin-bottom:14px">${OX.esc(task.title)}</h1>
          <div class="grid-3" style="margin-bottom:14px">
            <div class="metric-cell"><div class="metric-cell-label">Giá chốt OrderX</div><div class="metric-cell-val mono" style="font-size:1.0625rem">${OX.vnd(target)}</div></div>
            <div class="metric-cell profit"><div class="metric-cell-label">Công dự kiến</div><div class="metric-cell-val mono" style="font-size:1.0625rem">${OX.vnd(task.earning_min)} – ${OX.vnd(task.earning_max)}</div></div>
            <div class="metric-cell qty"><div class="metric-cell-label">Số lượng cần đặt</div><div class="metric-cell-val mono" style="font-size:1.0625rem">${totalQty} sản phẩm</div></div>
          </div>
          <div id="td-formula-box" style="padding:10px 12px;border-radius:8px;background:var(--accent-soft);border:1px solid var(--accent-border);font-size:.8125rem;margin-bottom:16px">
            <strong>Công thức tính công:</strong> <span class="mono" id="td-formula-txt"></span>
          </div>
          <h2 style="font-size:.9375rem;margin-bottom:8px">Hướng dẫn & lưu ý đặt đơn</h2>
          <div style="white-space:pre-line;font-size:.875rem;color:var(--text-secondary);background:var(--surface-subtle);padding:12px 14px;border-radius:8px;border:1px solid var(--line)">${OX.esc(task.description || 'Mua đúng link và đúng số lượng yêu cầu.')}</div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Sản phẩm cần đặt</h2>
            <span class="item-qty-badge mono">Tổng SL: ${totalQty} sản phẩm</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">${itemsHtml}</div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Thông tin nhận hàng & Kí hiệu kho</h2>
              ${task.group_name ? `<div class="text-muted" style="font-size:.8125rem">Nhóm kho: ${OX.esc(task.group_name)}</div>` : ''}
            </div>
            ${symbol ? `<span class="item-qty-badge">Kí hiệu: ${OX.esc(symbol)}</span>` : ''}
          </div>

          ${symbol ? `
            <div class="symbol-box">
              <div style="font-weight:700;font-size:.875rem;color:var(--accent);margin-bottom:6px">
                Kí hiệu bắt buộc ghi sau Tên người nhận: <strong style="font-size:1rem">${OX.esc(symbol)}</strong>
              </div>
              <div style="font-size:.8125rem;color:var(--text-secondary);line-height:1.55">
                • Cách ghi tên khi đặt hàng: <strong>[Tên người đặt] + ${OX.esc(symbol)}</strong><br>
                • Ví dụ: Tên bạn là <strong>Nguyễn Văn Đoàn</strong>, kí hiệu <strong>${OX.esc(symbol)}</strong> → tên khi đặt sẽ là: <strong style="color:var(--text)">${OX.esc(sampleReceiverName)}</strong>
              </div>
            </div>
          ` : ''}

          <div class="addr-guide-box">
            <div style="font-size:.75rem;color:var(--muted);margin-bottom:4px">Địa chỉ yêu cầu của kho</div>
            <div style="font-weight:700;color:var(--text);margin-bottom:8px">${OX.esc(parsedAddr.rawDetail)}</div>
            <div style="line-height:1.55">
              • <strong>Địa chỉ:</strong> xx bạn tự ghi số nhà/ngõ bất kỳ cho dài là được${hasMultipleStreets ? ', tên đường chọn bất kỳ trong danh sách' : ''} (Ví dụ: <span style="color:var(--text)">Số 123, ngõ 12/19 ${OX.esc(exampleStreet)}</span>)
            </div>
            <div class="addr-guide-note">* Không chép y nguyên ví dụ trên — hãy bấm "Tạo địa chỉ khác" hoặc tự đổi sang số nhà/ngõ khác của riêng bạn.</div>
          </div>

          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
              <span style="font-size:.8125rem;font-weight:700;color:var(--ok)">Địa chỉ gợi ý tránh trùng đơn (sẵn sàng sao chép đặt hàng)</span>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button type="button" class="btn btn-secondary btn-sm" id="btn-rand-addr">Tạo địa chỉ khác</button>
                <button type="button" class="btn btn-ok btn-sm" id="btn-copy-addr">Sao chép địa chỉ</button>
              </div>
            </div>
            <div class="addr-copy-box">
              <div id="gen-addr-txt" class="addr-copy-text"></div>
            </div>
          </div>
        </div>

        ${imgsHtml ? `
          <div class="panel">
            <div class="panel-head">
              <div><h2 class="panel-title">Ảnh mẫu đặt hàng (${validImgs.length})</h2><div class="text-muted" style="font-size:.8125rem">Bấm trực tiếp vào ảnh để xem phóng to toàn màn hình</div></div>
              <span class="item-qty-badge mono">Đặt đúng SL: x${totalQty}</span>
            </div>
            <div class="template-gallery ${validImgs.length === 1 ? 'single' : ''}">${imgsHtml}</div>
          </div>
        ` : ''}
      </div>

      <div id="submit-proof-section" class="panel sticky-panel">
        <div class="panel-head">
          <div><h2 class="panel-title">Nộp bằng chứng đơn hàng</h2><div class="text-muted" style="font-size:.8125rem">Kiểm tra công dự kiến ngay khi nhập giá mua</div></div>
        </div>

        <div id="pc-box" class="profit-box">
          <div><div style="font-size:.75rem;font-weight:700;color:var(--ok)">Công dự kiến thực nhận</div><div id="pc-hint" style="font-size:.78rem;color:var(--text-secondary)">Nhập giá mua thực tế để tính</div></div>
          <div id="pc-val" class="mono" style="font-size:1.25rem;font-weight:700">—</div>
        </div>

        <form id="f-submit-proof">
          <div class="field">
            <label class="field-label" for="sp-price"><span>Giá mua thực tế (VNĐ) *</span><span class="mono text-muted" style="font-size:.75rem">Chốt: ${OX.vnd(target)}</span></label>
            <div class="input-suffix-wrap"><input class="input mono" type="number" id="sp-price" required min="1000" placeholder="VD: 2200000"><span class="input-suffix">VNĐ</span></div>
          </div>
          <div class="field">
            <label class="field-label" for="sp-code">Mã đơn hàng *</label>
            <input class="input mono" id="sp-code" required placeholder="Nhập chính xác mã đơn từ sàn">
          </div>
          <div class="field">
            <label class="field-label" for="sp-note">Ghi chú đơn hàng</label>
            <input class="input" id="sp-note" placeholder="Không bắt buộc">
          </div>
          <div class="field">
            <label class="field-label"><span>Ảnh chụp đơn hàng * (tối đa 10 ảnh)</span><span id="sp-cnt" class="text-muted mono">0/10</span></label>
            <div id="sp-drop" class="dropzone">
              <input type="file" id="sp-files" accept="image/*" multiple style="display:none">
              <div style="font-weight:700;font-size:.875rem;color:var(--accent);margin-bottom:4px">Chọn ảnh hoặc kéo thả vào đây</div>
              <div class="text-muted" style="font-size:.78rem">Rõ tên, địa chỉ, sản phẩm, mã đơn và tổng tiền thanh toán</div>
            </div>
            <div id="sp-thumbs" class="thumb-grid"></div>
          </div>
          <button type="submit" id="btn-sp-send" class="btn btn-primary btn-lg" style="width:100%">Nộp bằng chứng đơn hàng</button>
        </form>
      </div>
    </div>
  `;

  OX.mountAppShell(root, 'tasks', html);

  let lastSuggestedAddr = '';
  const refreshSuggestedAddr = () => {
    lastSuggestedAddr = generateSuggestedAddress(parsedAddr, lastSuggestedAddr);
    const el = document.getElementById('gen-addr-txt');
    if (el) el.textContent = lastSuggestedAddr;
  };
  refreshSuggestedAddr();
  document.getElementById('btn-rand-addr')?.addEventListener('click', refreshSuggestedAddr);
  document.getElementById('btn-copy-addr')?.addEventListener('click', () => OX.copy(document.getElementById('gen-addr-txt')?.textContent?.trim() || '', 'Đã sao chép địa chỉ gợi ý'));
  document.querySelectorAll('[data-copy-link]').forEach((b) => b.addEventListener('click', () => OX.copy(b.dataset.copyLink, 'Đã sao chép đường dẫn sản phẩm')));
  document.querySelectorAll('[data-lb]').forEach((el) => el.addEventListener('click', () => OX.openLightbox(el.dataset.lb)));

  const updateFormulaAndCalc = () => {
    const fRule = OX.formatOrderFeeRule();
    const fLbl = OX.settings?.order_fee_label || 'Phí dịch vụ & đối soát';
    const fEl = document.getElementById('td-formula-txt');
    if (fEl) {
      const baseExpr = `Giá chốt (${OX.vnd(target)}) − Giá mua${bonus > 0 ? ' + Thưởng (' + OX.vnd(bonus) + ')' : ''}`;
      fEl.textContent = fRule ? `(${baseExpr}) − ${fLbl} (${fRule})` : baseExpr;
    }
    const buy = Number(priceEl.value || 0);
    const box = document.getElementById('pc-box');
    const val = document.getElementById('pc-val');
    const hint = document.getElementById('pc-hint');
    if (!buy) { box.classList.remove('negative'); val.textContent = '—'; hint.textContent = fRule ? `Nhập giá mua để tính (đã trừ ${fLbl} ${fRule})` : 'Nhập giá mua thực tế để tính'; return; }
    const gross = (target - buy) + bonus;
    const calc = OX.calcOrderFee(gross);
    val.textContent = (calc.net >= 0 ? '+' : '') + OX.vnd(calc.net);
    box.classList.toggle('negative', calc.net < 0);
    if (calc.gross < 0) {
      hint.textContent = 'Giá mua đang cao hơn giá chốt';
    } else if (calc.fee > 0) {
      hint.textContent = `Công gộp ${OX.vnd(calc.gross)} − ${calc.label} (${OX.vnd(calc.fee)})`;
    } else {
      hint.textContent = `Biên lợi nhuận ~${target > 0 ? ((calc.net / target) * 100).toFixed(1) : 0}%`;
    }
  };
  const priceEl = document.getElementById('sp-price');
  priceEl.addEventListener('input', updateFormulaAndCalc);
  updateFormulaAndCalc();

  const onDetailWs = (e) => { if (e.detail?.type === 'settings_updated') updateFormulaAndCalc(); };
  window.addEventListener('orderx:ws', onDetailWs);
  OX.onCleanup(() => window.removeEventListener('orderx:ws', onDetailWs));

  let files = [];
  const paintThumbs = () => {
    document.getElementById('sp-cnt').textContent = `${files.length}/10`;
    const g = document.getElementById('sp-thumbs');
    g.innerHTML = files.map((f, i) => `<div class="thumb-item"><img src="${f.url}" alt="Ảnh bằng chứng ${i + 1}" data-tidx="${i}"><button type="button" class="thumb-rm" data-rm="${i}" aria-label="Xóa ảnh">✕</button></div>`).join('');
    g.querySelectorAll('[data-tidx]').forEach((img) => img.addEventListener('click', () => OX.openLightbox(files[Number(img.dataset.tidx)].url)));
    g.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { URL.revokeObjectURL(files[Number(b.dataset.rm)].url); files.splice(Number(b.dataset.rm), 1); paintThumbs(); }));
  };
  const addFiles = (fl) => {
    for (const f of Array.from(fl)) {
      if (!f.type.startsWith('image/') || files.length >= 10) continue;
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
    if (!files.length) return OX.toast('Vui lòng chọn ít nhất 1 ảnh bằng chứng đơn hàng', 'error');
    const btn = document.getElementById('btn-sp-send');
    btn.disabled = true;
    btn.textContent = 'Đang gửi bài nộp...';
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
      OX.cache.history = null;
      OX.cache.tasks = null;
      OX.toast(res.message, 'success');
      OX.go('/history');
    } catch (err) {
      OX.toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Nộp bằng chứng đơn hàng';
    }
  });
}

// ==================== 3. HISTORY (INSTANT CACHE + LIVE WS/SSE UPDATES!) ====================
export async function renderHistory(root) {
  const html = `
    <div class="page-head">
      <div><h1>Đơn đã thực hiện</h1><p>Cập nhật mã vận đơn, gửi xác nhận giao hàng và theo dõi đối soát tự động.</p></div>
      <a href="/tasks" data-link class="btn btn-primary btn-sm">Nhận nhiệm vụ mới</a>
    </div>
    <div class="kpi-strip">
      <div class="kpi-tile"><div class="kpi-label">Công dự kiến (đang xử lý)</div><div id="h-est" class="kpi-val mono text-ok">0 ₫</div></div>
      <div class="kpi-tile"><div class="kpi-label">Tổng công đã đối soát</div><div id="h-done" class="kpi-val mono">0 ₫</div></div>
      <div class="kpi-tile"><div class="kpi-label">Đang chờ báo giao / đối soát</div><div id="h-app" class="kpi-val mono text-warn">0 đơn</div></div>
    </div>
    <div class="panel">
      <div class="tabs" id="h-tabs">
        <button type="button" class="tab active" data-ht="pending">Đang kiểm duyệt <span class="tab-cnt" id="hc-pending">0</span></button>
        <button type="button" class="tab" data-ht="approved">Đã duyệt đơn <span class="tab-cnt" id="hc-approved">0</span></button>
        <button type="button" class="tab" data-ht="completed">Hoàn thành <span class="tab-cnt" id="hc-completed">0</span></button>
        <button type="button" class="tab" data-ht="rejected">Từ chối <span class="tab-cnt" id="hc-rejected">0</span></button>
      </div>
      <div id="h-app-note" style="display:none;padding:10px 14px;border-radius:8px;background:var(--warn-bg);border:1px solid var(--warn-border);margin-bottom:14px;font-size:.875rem;color:var(--warn)">
        Bấm <strong>Báo đã giao</strong> kèm ảnh xác nhận ngay khi đơn giao tới kho để ưu tiên đối soát.
      </div>
      <div style="display:flex;gap:8px;margin-bottom:14px"><input id="h-q" class="input" style="max-width:360px;min-height:38px" placeholder="Tìm mã đơn, mã vận đơn, tên nhiệm vụ..."></div>
      <div id="h-list" style="display:flex;flex-direction:column;gap:12px"></div>
    </div>
  `;
  OX.mountAppShell(root, 'history', html);

  let data = OX.cache.history;
  let tab = 'pending';

  const match = (s, t) => {
    if (t === 'pending') return s.status === 'pending' && !s.is_admin_approved;
    if (t === 'approved') return s.is_admin_approved && (s.status === 'pending' || s.status === 'exported_for_review');
    if (t === 'completed') return s.status === 'completed';
    if (t === 'rejected') return s.status === 'rejected';
    return true;
  };

  function paint() {
    if (!data) return;
    const subs = data.submissions || [];
    const c = data.counts || {};
    ['pending', 'approved', 'completed', 'rejected'].forEach((k) => { const el = document.getElementById(`hc-${k}`); if (el) el.textContent = c[k] || 0; });
    document.getElementById('h-app').textContent = `${c.approved || 0} đơn`;
    document.getElementById('h-est').textContent = OX.vnd(data.totals?.estimated_in_progress || 0);
    document.getElementById('h-done').textContent = OX.vnd(data.totals?.completed_received || 0);
    document.getElementById('h-app-note').style.display = tab === 'approved' ? 'block' : 'none';

    const q = (document.getElementById('h-q')?.value || '').trim().toLowerCase();
    const list = subs.filter((s) => match(s, tab) && (!q || `${s.task_title_snapshot} ${s.order_code} ${s.tracking_code}`.toLowerCase().includes(q)));
    const box = document.getElementById('h-list');
    if (!list.length) { box.innerHTML = '<div style="text-align:center;padding:32px;color:var(--muted);font-size:.875rem">Chưa có đơn hàng nào trong mục này.</div>'; return; }

    box.innerHTML = list.map((s) => {
      const earn = s.status === 'completed' ? s.final_earning : s.estimated_earning;
      let stB = '<span class="badge badge-warn">Đang kiểm duyệt</span>';
      if (s.status === 'completed') stB = '<span class="badge badge-ok">Hoàn thành</span>';
      else if (s.status === 'rejected') stB = '<span class="badge badge-danger">Từ chối</span>';
      else if (s.status === 'exported_for_review') stB = '<span class="badge badge-accent">Chờ đối soát kho</span>';
      else if (s.is_admin_approved) stB = '<span class="badge badge-ok">Đã duyệt đơn</span>';

      const imgs = (s.proof_images || []).concat(s.delivery_images || []).map((u) => `<img src="${OX.esc(u)}" alt="Bằng chứng" class="h-thumb" data-src="${OX.esc(u)}" style="width:46px;height:46px;border-radius:8px;object-fit:cover;cursor:zoom-in;border:1px solid var(--line)">`).join('');
      let acts = '';
      if (tab === 'pending') acts = `<button type="button" class="btn btn-secondary btn-sm" data-trk="${s.id}">${s.tracking_code ? 'Sửa vận đơn' : 'Thêm vận đơn'}</button><button type="button" class="btn btn-danger btn-sm" data-del="${s.id}">Xóa</button>`;
      else if (tab === 'approved') acts = `<button type="button" class="btn btn-secondary btn-sm" data-trk="${s.id}">Vận đơn</button>${s.status === 'exported_for_review' ? '<button type="button" class="btn btn-secondary btn-sm" disabled>Đã báo giao</button>' : `<button type="button" class="btn btn-ok btn-sm" data-dlv="${s.id}">Báo đã giao</button>`}<button type="button" class="btn btn-danger btn-sm" data-del="${s.id}">Xóa</button>`;
      else if (tab === 'rejected' && s.can_resubmit) acts = `<button type="button" class="btn btn-primary btn-sm" data-resub="${s.id}">Nộp lại</button>`;

      return `
        <div style="padding:14px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line);display:flex;flex-direction:column;gap:10px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
            <div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px">${OX.platformBadge(s.platform_snapshot)}${stB}<span class="mono text-muted" style="font-size:.75rem">#${s.id} • ${OX.esc(s.created_at)}</span></div>
              <a href="/tasks/${s.task_id}" data-link style="font-weight:700">${OX.esc(s.task_title_snapshot)}</a>
            </div>
            <div style="text-align:right">
              <div class="text-muted" style="font-size:.75rem">${s.status === 'completed' ? 'Công đã nhận' : 'Công thực nhận (dự kiến)'}</div>
              <div class="mono ${earn >= 0 ? 'text-ok' : 'text-danger'}" style="font-size:1.0625rem;font-weight:700">${earn >= 0 ? '+' : ''}${OX.vnd(earn)}</div>
              ${Number(s.platform_fee || 0) > 0 ? `<div class="mono text-muted" style="font-size:.72rem">Gộp ${OX.vnd(s.gross_earning)} • Phí −${OX.vnd(s.platform_fee)}</div>` : ''}
            </div>
          </div>
          <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:.8125rem;color:var(--text-secondary)">
            <span>Mã đơn: <strong class="mono">${OX.esc(s.order_code)}</strong></span>
            <span>Vận đơn: <strong class="mono">${OX.esc(s.tracking_code || 'Chưa có')}</strong></span>
            <span>Mua: <strong class="mono">${OX.vnd(s.purchase_price)}</strong> / Chốt: <strong class="mono">${OX.vnd(s.target_price_snapshot)}</strong></span>
          </div>
          ${s.admin_note ? `<div style="font-size:.8125rem;padding:8px 10px;border-radius:8px;background:var(--surface);border-left:3px solid var(--accent)"><strong>Ghi chú duyệt:</strong> ${OX.esc(s.admin_note)}</div>` : ''}
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div style="display:flex;gap:6px;flex-wrap:wrap">${imgs || '<span class="text-muted" style="font-size:.75rem">Chưa có ảnh</span>'}</div>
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
          <div class="field"><label class="field-label" for="m-trk-v">Mã vận đơn</label><input class="input mono" id="m-trk-v" value="${OX.esc(s?.tracking_code || '')}" required placeholder="SPX, J&T, LEX..."></div>
          <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Lưu vận đơn</button></div>
        </form>
      `);
      document.getElementById('mf-trk').addEventListener('submit', async (e) => {
        e.preventDefault();
        try { await OX.api(`/api/submissions/${s.id}/tracking`, { method: 'POST', body: { tracking_code: document.getElementById('m-trk-v').value.trim() } }); OX.closeModal(); OX.toast('Đã lưu mã vận đơn', 'success'); load(); }
        catch (err) { OX.toast(err.message, 'error'); }
      });
    }));
    box.querySelectorAll('[data-dlv]').forEach((b) => b.addEventListener('click', () => {
      const id = Number(b.dataset.dlv);
      const d = new Date();
      const ddmm = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      OX.showModal('Báo đã giao hàng', `
        <form id="mf-dlv">
          <div class="grid-2">
            <div class="field"><label class="field-label" for="m-dlv-d">Ngày giao (dd/mm) *</label><input class="input mono" id="m-dlv-d" value="${ddmm}" required></div>
            <div class="field"><label class="field-label" for="m-dlv-s">Tên shipper</label><input class="input" id="m-dlv-s" placeholder="Không bắt buộc"></div>
          </div>
          <div class="field"><label class="field-label" for="m-dlv-f">Ảnh xác nhận đã giao *</label><input class="input" type="file" id="m-dlv-f" accept="image/*" multiple required></div>
          <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-ok">Gửi xác nhận đã giao</button></div>
        </form>
      `);
      document.getElementById('mf-dlv').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fl = Array.from(document.getElementById('m-dlv-f').files || []);
        if (!fl.length) return OX.toast('Chọn ít nhất 1 ảnh đã giao hàng', 'error');
        try {
          const imgs = [];
          for (const f of fl.slice(0, 6)) imgs.push(await OX.fileToCompressedDataUrl(f));
          await OX.api(`/api/submissions/${id}/confirm-delivery`, { method: 'POST', body: { delivery_date: document.getElementById('m-dlv-d').value.trim(), shipper_name: document.getElementById('m-dlv-s').value.trim(), delivery_images: imgs } });
          OX.closeModal(); OX.toast('Đã gửi xác nhận giao hàng', 'success'); load();
        } catch (err) { OX.toast(err.message, 'error'); }
      });
    }));
    box.querySelectorAll('[data-resub]').forEach((b) => b.addEventListener('click', () => {
      const s = subs.find((x) => x.id === Number(b.dataset.resub));
      OX.showModal('Nộp lại bài nộp', `
        <form id="mf-resub">
          <div class="field"><label class="field-label" for="m-rs-p">Giá mua (VNĐ) *</label><input class="input mono" type="number" id="m-rs-p" value="${s.purchase_price}" required></div>
          <div class="field"><label class="field-label" for="m-rs-c">Mã đơn *</label><input class="input mono" id="m-rs-c" value="${OX.esc(s.order_code)}" required></div>
          <div class="field"><label class="field-label" for="m-rs-f">Ảnh bằng chứng mới (tùy chọn)</label><input class="input" type="file" id="m-rs-f" accept="image/*" multiple></div>
          <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="OX.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Nộp lại đơn</button></div>
        </form>
      `);
      document.getElementById('mf-resub').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const imgs = [];
          for (const f of Array.from(document.getElementById('m-rs-f').files || []).slice(0, 10)) imgs.push(await OX.fileToCompressedDataUrl(f));
          await OX.api(`/api/submissions/${s.id}/resubmit`, { method: 'POST', body: { purchase_price: Number(document.getElementById('m-rs-p').value), order_code: document.getElementById('m-rs-c').value.trim(), images: imgs } });
          OX.closeModal(); OX.toast('Đã nộp lại bài', 'success'); tab = 'pending'; load();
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
    try { data = await OX.api('/api/submissions/my-history'); OX.cache.history = data; paint(); }
    catch (err) { OX.toast(err.message, 'error'); }
  }

  if (data) paint();
  else await load();

  const onWs = (e) => {
    if (e.detail?.type === 'submission_updated' || e.detail?.type === 'balance_updated') load();
  };
  window.addEventListener('orderx:ws', onWs);
  OX.onCleanup(() => window.removeEventListener('orderx:ws', onWs));

  document.querySelectorAll('#h-tabs [data-ht]').forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.ht;
    document.querySelectorAll('#h-tabs [data-ht]').forEach((x) => x.classList.toggle('active', x === b));
    paint();
  }));
  document.getElementById('h-q').addEventListener('input', paint);
}

// ==================== 4. WITHDRAWALS (DYNAMIC ADMIN LIMITS + REALTIME LIVE UPDATES) ====================
export async function renderWithdrawals(root) {
  const sys = OX.settings;
  const html = `
    <div class="page-head">
      <div><h1>Ví & Rút tiền</h1><p id="w-sub-desc">${OX.esc(sys.withdrawal_schedule_note)}</p></div>
      <a href="/profile/bank-info" data-link class="btn btn-secondary btn-sm">Cập nhật ngân hàng</a>
    </div>
    <div class="grid-split" style="margin-bottom:24px">
      <div class="wallet-card">
        <div style="font-size:.8125rem;color:#93c5fd;font-weight:500;margin-bottom:6px">Số dư khả dụng</div>
        <div id="w-bal" class="mono" style="font-size:2rem;font-weight:700;margin-bottom:18px">0 ₫</div>
        <div class="grid-2" style="padding-top:14px;border-top:1px solid #243957">
          <div><div style="font-size:.75rem;color:#8aa0bd">Đang chờ chuyển khoản</div><div id="w-pend" class="mono" style="font-weight:700">0 ₫</div></div>
          <div><div style="font-size:.75rem;color:#8aa0bd">Tổng tiền đã rút</div><div id="w-done" class="mono" style="font-weight:700">0 ₫</div></div>
        </div>
        <div id="w-bank" style="margin-top:14px;font-size:.8125rem;background:#182942;padding:10px 12px;border-radius:8px;color:#d6e2f2">Đang tải thông tin ngân hàng...</div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2 class="panel-title">Tạo lệnh rút tiền</h2><span id="w-fee-badge" class="badge badge-ok">Phí 0 ₫</span></div>
        <div id="w-warn" style="display:none;padding:10px 12px;border-radius:8px;background:var(--danger-bg);border:1px solid var(--danger-border);margin-bottom:12px;font-size:.8125rem;color:var(--danger)">
          Chưa xác minh ngân hàng nhận tiền. <a href="/profile/bank-info" data-link style="font-weight:700;text-decoration:underline">Cập nhật ngay</a>
        </div>
        <div id="w-closed" style="display:none;padding:10px 12px;border-radius:8px;background:var(--warn-bg);border:1px solid var(--warn-border);margin-bottom:12px;font-size:.8125rem;color:var(--warn)">
          Cổng rút tiền đang tạm đóng bảo trì.
        </div>
        <form id="f-wd">
          <div class="field">
            <label class="field-label" for="w-amt"><span>Số tiền cần rút (VNĐ) *</span><span id="w-min-lbl" class="mono text-muted" style="font-size:.75rem">Tối thiểu ${OX.vnd(sys.min_withdrawal)}</span></label>
            <div class="input-suffix-wrap"><input class="input mono" type="number" id="w-amt" min="${sys.min_withdrawal}" step="1" required placeholder="${sys.min_withdrawal}"><span class="input-suffix">VNĐ</span></div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px">
            ${[50000, 100000, 200000, 500000].map((v) => `<button type="button" class="btn btn-secondary btn-sm" data-qa="${v}">${v / 1000}K</button>`).join('')}
            <button type="button" class="btn btn-soft btn-sm" id="w-all">Rút toàn bộ</button>
          </div>
          <button type="submit" id="w-submit" class="btn btn-primary btn-lg" style="width:100%">Gửi lệnh rút tiền</button>
        </form>
      </div>
    </div>

    <div class="panel">
      <div class="tabs"><button type="button" class="tab active" data-ft="inc">Sổ cái cộng tiền</button><button type="button" class="tab" data-ft="wd">Lịch sử rút tiền</button></div>
      <div id="fp-inc" class="table-wrap"><table class="ox-table"><thead><tr><th>Loại giao dịch</th><th class="col-num">Số tiền</th><th>Chi tiết</th><th>Thời gian</th></tr></thead><tbody id="tb-inc"></tbody></table></div>
      <div id="fp-wd" class="table-wrap" style="display:none"><table class="ox-table"><thead><tr><th>Mã</th><th class="col-num">Số tiền</th><th>Ngân hàng</th><th>Trạng thái</th><th>Ghi chú</th><th>Thời gian</th></tr></thead><tbody id="tb-wd"></tbody></table></div>
    </div>
  `;
  OX.mountAppShell(root, 'withdrawals', html);

  let avail = 0;
  function paint(res) {
    if (!res) return;
    const cfg = res.settings || OX.settings;
    OX.settings = { ...OX.settings, ...cfg };
    avail = Number(res.balance || 0);
    OX.updateLiveBalance(avail);
    document.getElementById('w-bal').textContent = OX.vnd(avail);
    document.getElementById('w-pend').textContent = OX.vnd(res.pending_withdraw || 0);
    document.getElementById('w-done').textContent = OX.vnd(res.total_withdrawn || 0);
    document.getElementById('w-sub-desc').textContent = cfg.withdrawal_schedule_note || '';
    document.getElementById('w-min-lbl').textContent = `Tối thiểu ${OX.vnd(cfg.min_withdrawal)}`;
    const amtInp = document.getElementById('w-amt');
    if (amtInp) { amtInp.min = String(cfg.min_withdrawal); amtInp.max = String(cfg.max_withdrawal); }
    const feeTxt = (cfg.withdrawal_fee_percent > 0 || cfg.withdrawal_fee_fixed > 0)
      ? `Phí ${cfg.withdrawal_fee_percent ? cfg.withdrawal_fee_percent + '%' : ''}${cfg.withdrawal_fee_percent && cfg.withdrawal_fee_fixed ? ' + ' : ''}${cfg.withdrawal_fee_fixed ? OX.vnd(cfg.withdrawal_fee_fixed) : ''}`
      : 'Phí 0 ₫';
    document.getElementById('w-fee-badge').textContent = feeTxt;
    document.getElementById('w-closed').style.display = cfg.withdrawals_enabled ? 'none' : 'block';
    document.getElementById('w-submit').disabled = !cfg.withdrawals_enabled;

    const u = res.user || {};
    document.getElementById('w-warn').style.display = u.has_bank_info ? 'none' : 'block';
    document.getElementById('w-bank').innerHTML = u.has_bank_info
      ? `Ngân hàng: <strong>${OX.esc(u.bank_name)}</strong> • <span class="mono">${OX.esc(u.bank_account_number)}</span> (${OX.esc(u.bank_account_holder_name)})`
      : 'Chưa liên kết tài khoản ngân hàng';

    document.getElementById('tb-inc').innerHTML = (res.income_history || []).map((tx) => {
      const [lbl, cls] = TYPE_MAP[tx.type] || [tx.type, 'badge-neutral'];
      const a = Number(tx.amount || 0);
      return `<tr><td><span class="badge ${cls}">${lbl}</span></td><td class="col-num mono ${a >= 0 ? 'text-ok' : 'text-danger'}" style="font-weight:700">${a >= 0 ? '+' : ''}${OX.vnd(a)}</td><td>${OX.esc(tx.description)}</td><td class="mono text-muted">${OX.esc(tx.created_at)}</td></tr>`;
    }).join('') || '<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--muted)">Chưa có giao dịch nào.</td></tr>';

    document.getElementById('tb-wd').innerHTML = (res.withdrawal_history || []).map((w) => {
      const st = w.status === 'approved' ? '<span class="badge badge-ok">Đã chuyển khoản</span>' : (w.status === 'rejected' ? '<span class="badge badge-danger">Từ chối</span>' : '<span class="badge badge-warn">Đang xử lý</span>');
      return `<tr><td class="mono">#${w.id}</td><td class="col-num mono" style="font-weight:700">${OX.vnd(w.amount)}</td><td>${OX.esc(w.bank_name)} • <span class="mono">${OX.esc(w.bank_account_number)}</span></td><td>${st}</td><td>${OX.esc(w.admin_notes)}</td><td class="mono text-muted">${OX.esc(w.created_at)}</td></tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--muted)">Chưa có lệnh rút tiền nào.</td></tr>';
  }

  async function load() {
    const res = await OX.api('/api/finances/overview');
    OX.cache.finances = res;
    paint(res);
  }
  if (OX.cache.finances) paint(OX.cache.finances);
  else await load();

  const onWs = (e) => {
    if (['balance_updated', 'withdrawal_updated', 'bank_updated', 'settings_updated'].includes(e.detail?.type)) load();
  };
  window.addEventListener('orderx:ws', onWs);
  OX.onCleanup(() => window.removeEventListener('orderx:ws', onWs));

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
}

// ==================== 5. REFERRALS ====================
export async function renderReferrals(root) {
  const sys = OX.settings;
  const html = `
    <div class="page-head"><div><h1>Hoa hồng giới thiệu</h1><p>Nhận thưởng kích hoạt <strong>${OX.vnd(sys.referral_activation_bonus)}</strong> cho đơn đầu tiên và <strong>${sys.referral_commission_percent}% hoa hồng</strong> trên mỗi đơn hoàn thành.</p></div></div>
    <div class="panel" style="margin-bottom:20px">
      <div class="grid-2">
        <div><label class="field-label" for="rf-code">Mã giới thiệu của bạn</label><div style="display:flex;gap:8px"><input id="rf-code" class="input mono" readonly style="font-weight:700"><button type="button" id="rf-cc" class="btn btn-secondary">Sao chép</button></div></div>
        <div><label class="field-label" for="rf-link">Đường dẫn mời thành viên</label><div style="display:flex;gap:8px"><input id="rf-link" class="input mono" readonly><button type="button" id="rf-cl" class="btn btn-primary">Sao chép link</button></div></div>
      </div>
    </div>
    <div class="kpi-strip">
      <div class="kpi-tile"><div class="kpi-label">Hoa hồng đã nhận</div><div id="rf-rec" class="kpi-val mono text-ok">0 ₫</div></div>
      <div class="kpi-tile"><div class="kpi-label">Hoa hồng đang chờ</div><div id="rf-pen" class="kpi-val mono text-warn">0 ₫</div></div>
      <div class="kpi-tile"><div class="kpi-label">Giao dịch hoa hồng</div><div id="rf-tx" class="kpi-val mono">0</div></div>
      <div class="kpi-tile"><div class="kpi-label">Thành viên đã mời</div><div id="rf-mem" class="kpi-val mono">0</div></div>
    </div>
    <div class="panel">
      <div class="tabs">
        <button type="button" class="tab active" data-rt="p">Đang chờ <span class="tab-cnt" id="rc-p">0</span></button>
        <button type="button" class="tab" data-rt="c">Đã nhận <span class="tab-cnt" id="rc-c">0</span></button>
        <button type="button" class="tab" data-rt="m">Danh sách thành viên <span class="tab-cnt" id="rc-m">0</span></button>
      </div>
      <div id="rp-p" class="table-wrap"><table class="ox-table"><thead><tr><th>Loại</th><th class="col-num">Dự kiến</th><th>Thành viên</th><th>Nhiệm vụ</th><th>Trạng thái</th><th>Ngày</th></tr></thead><tbody id="rtb-p"></tbody></table></div>
      <div id="rp-c" class="table-wrap" style="display:none"><table class="ox-table"><thead><tr><th>Loại</th><th class="col-num">Đã nhận</th><th>Thành viên</th><th>Nhiệm vụ</th><th>Ngày</th></tr></thead><tbody id="rtb-c"></tbody></table></div>
      <div id="rp-m" class="table-wrap" style="display:none"><table class="ox-table"><thead><tr><th>Thành viên</th><th>Hạng</th><th class="col-num">Đơn HT</th><th>Kích hoạt</th><th>Tham gia</th></tr></thead><tbody id="rtb-m"></tbody></table></div>
    </div>
  `;
  OX.mountAppShell(root, 'referrals', html);

  const res = OX.cache.referrals || await OX.api('/api/finances/referrals');
  OX.cache.referrals = res;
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
    const [tl, tc] = TYPE_MAP[p.type] || [p.type, 'badge-neutral'];
    const [sl, sc] = STAGE_MAP[p.stage] || [p.stage, 'badge-neutral'];
    return `<tr><td><span class="badge ${tc}">${tl}</span></td><td class="col-num mono text-warn" style="font-weight:700">+${OX.vnd(p.expected_amount)}</td><td><strong>${OX.esc(p.from_username)}</strong></td><td>${OX.esc(p.task_title)}</td><td><span class="badge ${sc}">${sl}</span></td><td class="mono text-muted">${OX.esc(p.created_at)}</td></tr>`;
  }).join('') || '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--muted)">Chưa có hoa hồng chờ.</td></tr>';

  document.getElementById('rtb-c').innerHTML = (res.completed || []).map((c) => {
    const [tl, tc] = TYPE_MAP[c.type] || [c.type, 'badge-neutral'];
    return `<tr><td><span class="badge ${tc}">${tl}</span></td><td class="col-num mono text-ok" style="font-weight:700">+${OX.vnd(c.amount)}</td><td><strong>${OX.esc(c.from_username)}</strong></td><td>${OX.esc(c.task_title)}</td><td class="mono text-muted">${OX.esc(c.created_at)}</td></tr>`;
  }).join('') || '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--muted)">Chưa có giao dịch hoa hồng nào.</td></tr>';

  document.getElementById('rtb-m').innerHTML = (res.members || []).map((m) => `<tr><td><strong>${OX.esc(m.username)}</strong></td><td><span class="badge badge-accent">${OX.esc(m.rank || 'none')}</span></td><td class="col-num mono">${m.completed_tasks_count}</td><td>${m.referral_activated ? '<span class="badge badge-ok">Đã kích hoạt</span>' : '<span class="badge badge-warn">Chưa đơn đầu</span>'}</td><td class="mono text-muted">${OX.esc(m.created_at)}</td></tr>`).join('') || '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--muted)">Chưa có thành viên nào.</td></tr>';

  document.getElementById('rf-cc').addEventListener('click', () => OX.copy(document.getElementById('rf-code').value, 'Đã sao chép mã giới thiệu'));
  document.getElementById('rf-cl').addEventListener('click', () => OX.copy(document.getElementById('rf-link').value, 'Đã sao chép đường dẫn giới thiệu'));
  document.querySelectorAll('[data-rt]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('[data-rt]').forEach((x) => x.classList.toggle('active', x === b));
    ['p', 'c', 'm'].forEach((k) => { document.getElementById(`rp-${k}`).style.display = b.dataset.rt === k ? 'block' : 'none'; });
  }));
}

// ==================== 6. SUPPORT CHAT (TRUE WS/SSE LIVE CHAT — ZERO POLLING!) ====================
export async function renderSupport(root) {
  OX.unreadSupport = 0;
  OX.setBadge('nav-support-badge', 0);
  const html = `
    <div class="page-head">
      <div><h1>Hỗ trợ trực tuyến</h1><p>Nhắn trực tiếp với bộ phận CSKH OrderX về đơn hàng, đối soát và rút tiền.</p></div>
      <span class="badge badge-ok"><span class="live-dot"></span> Phản hồi trực tuyến</span>
    </div>
    <div class="chat-box" style="height:560px">
      <div id="sc-msgs" class="chat-messages"><div class="text-muted" style="text-align:center;padding:32px">Đang tải lịch sử hội thoại...</div></div>
      <form id="sc-form" class="chat-composer">
        <input type="file" id="sc-file" accept="image/*" style="display:none">
        <button type="button" id="sc-att" class="btn btn-secondary btn-icon" aria-label="Đính kèm ảnh">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
        </button>
        <input id="sc-inp" class="input" placeholder="Nhập nội dung cần hỗ trợ..." style="flex:1">
        <button type="submit" class="btn btn-primary">Gửi tin nhắn</button>
      </form>
    </div>
  `;
  OX.mountAppShell(root, 'support', html);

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
      div.innerHTML = `${m.message ? `<div>${OX.esc(m.message)}</div>` : ''}${m.attachment_url ? `<img src="${OX.esc(m.attachment_url)}" alt="Ảnh đính kèm" style="max-width:220px;border-radius:8px;margin-top:6px;cursor:zoom-in" onclick="OX.openLightbox('${OX.esc(m.attachment_url)}')">` : ''}<div class="chat-meta">${isMe ? 'Bạn' : 'CSKH OrderX'} • ${OX.esc(m.created_at)}</div>`;
      box.appendChild(div);
    }
    box.scrollTop = box.scrollHeight;
  };

  try {
    const r = await OX.api('/api/support/chat?after_id=0');
    if (!r.messages?.length) box.innerHTML = '<div class="text-muted" style="text-align:center;padding:32px;font-size:.875rem">Gửi tin nhắn đầu tiên để được bộ phận CSKH hỗ trợ.</div>';
    else append(r.messages);
  } catch {}

  const onWs = (e) => {
    if (e.detail?.type === 'chat_message' && e.detail.payload?.message_item) {
      append([e.detail.payload.message_item]);
    }
  };
  window.addEventListener('orderx:ws', onWs);
  OX.onCleanup(() => window.removeEventListener('orderx:ws', onWs));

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

// ==================== 7. PROFILE & SMART 68-BANK PICKER ====================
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
    <div class="page-head">
      <div><h1>Hồ sơ cá nhân</h1><p>Quản lý thông tin liên hệ, bảo mật tài khoản và ngân hàng nhận thưởng.</p></div>
      <a href="/profile/bank-info" data-link class="btn btn-primary btn-sm">Thông tin ngân hàng</a>
    </div>

    <div class="panel" style="margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap">
      <div style="display:flex;align-items:center;gap:14px">
        <div class="avatar" style="width:52px;height:52px;font-size:1.25rem">${OX.esc(String(u.username || 'U').slice(0, 1).toUpperCase())}</div>
        <div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <h2 style="font-size:1.25rem">${OX.esc(u.username)}</h2>
            <button type="button" id="btn-rank-modal" class="badge badge-accent" style="cursor:pointer">${OX.esc(ri.label)}</button>
            ${u.telegram_verified
              ? `<span class="badge badge-ok">Telegram: ${OX.esc(u.telegram_username ? '@' + u.telegram_username : 'Đã xác thực')}</span>`
              : `<span class="badge badge-warn">Chưa xác thực Telegram</span>`}
          </div>
          <div class="text-secondary" style="font-size:.875rem;margin-top:2px">${OX.esc(u.email)} • ${u.days_active} ngày • ${u.completed_tasks_count} đơn hoàn thành</div>
        </div>
      </div>
      ${ri.next ? `<div style="min-width:240px;flex:0 1 300px;padding:12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)"><div style="font-size:.8125rem;font-weight:700;margin-bottom:6px">Tiến độ lên hạng ${OX.esc(ri.next.toUpperCase())}</div><div style="font-size:.75rem;display:flex;justify-content:space-between;margin-bottom:3px"><span>Đơn hoàn thành</span><span class="mono">${u.completed_tasks_count}/${ri.orders}</span></div><div class="progress-track" style="margin-bottom:8px"><div class="progress-fill" style="width:${oPct}%"></div></div><div style="font-size:.75rem;display:flex;justify-content:space-between;margin-bottom:3px"><span>Ngày hoạt động</span><span class="mono">${u.days_active}/${ri.days}</span></div><div class="progress-track"><div class="progress-fill" style="width:${dPct}%"></div></div></div>` : ''}
    </div>

    <div class="kpi-strip">
      <div class="kpi-tile"><div class="kpi-label">Số dư hiện tại</div><div class="kpi-val mono text-ok">${OX.vnd(u.balance)}</div></div>
      <div class="kpi-tile"><div class="kpi-label">Tổng công nhiệm vụ</div><div class="kpi-val mono">${OX.vnd(u.total_task_earnings)}</div></div>
      <div class="kpi-tile"><div class="kpi-label">Hoa hồng giới thiệu</div><div class="kpi-val mono text-accent">${OX.vnd(u.total_referral_bonuses)}</div></div>
    </div>

    <div class="grid-split-even">
      <div class="panel">
        <h2 class="panel-title" style="margin-bottom:14px">Thông tin liên hệ</h2>
        <div class="field"><label class="field-label" for="pf-em">Email đăng nhập</label><input id="pf-em" class="input" value="${OX.esc(u.email)}" readonly></div>
        <div class="field"><label class="field-label" for="pf-ref">Mã giới thiệu</label><div style="display:flex;gap:8px"><input id="pf-ref" class="input mono" value="${OX.esc(u.referral_code)}"><button type="button" class="btn btn-secondary" data-pfs="referral_code|pf-ref">Lưu</button></div></div>
        <div class="field"><label class="field-label" for="pf-zn">Tên Zalo</label><div style="display:flex;gap:8px"><input id="pf-zn" class="input" value="${OX.esc(u.zalo_name || '')}"><button type="button" class="btn btn-secondary" data-pfs="zalo_name|pf-zn">Lưu</button></div></div>
        <div class="field" style="margin-bottom:0"><label class="field-label" for="pf-zp">Số điện thoại Zalo</label><div style="display:flex;gap:8px"><input id="pf-zp" class="input mono" value="${OX.esc(u.zalo_phone || '')}"><button type="button" class="btn btn-secondary" data-pfs="zalo_phone|pf-zp">Lưu</button></div></div>
      </div>

      <div class="panel">
        <h2 class="panel-title" style="margin-bottom:14px">Đổi mật khẩu & Ngân hàng</h2>
        <form id="f-chpw">
          <div class="field"><label class="field-label" for="cp-o">Mật khẩu hiện tại</label><input id="cp-o" class="input" type="password" name="current_password" required></div>
          <div class="field"><label class="field-label" for="cp-n">Mật khẩu mới</label><input id="cp-n" class="input" type="password" name="new_password" minlength="6" required></div>
          <button type="submit" class="btn btn-primary" style="width:100%">Cập nhật mật khẩu</button>
        </form>
        <div style="margin-top:16px;padding:12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)">
          <div style="font-weight:700;font-size:.875rem;margin-bottom:4px">Ngân hàng đang liên kết</div>
          ${u.has_bank_info ? `<div class="mono text-ok" style="font-weight:700;font-size:.875rem">${OX.esc(u.bank_name)} — ${OX.esc(u.bank_account_number)}</div><div class="text-secondary" style="font-size:.8125rem">${OX.esc(u.bank_account_holder_name)}</div>` : '<div class="text-danger" style="font-size:.8125rem">Chưa liên kết ngân hàng</div>'}
          <a href="/profile/bank-info" data-link class="btn btn-secondary btn-sm" style="margin-top:10px">Cập nhật ngân hàng (${OX.banks.length})</a>
        </div>
      </div>
    </div>
  `;
  OX.mountAppShell(root, 'profile', html);

  document.getElementById('btn-rank-modal').addEventListener('click', () => {
    const rk = OX.ranks;
    OX.showModal('Mốc thăng hạng thành viên', `
      <div class="table-wrap"><table class="ox-table"><thead><tr><th>Hạng</th><th>Hạng tiếp theo</th><th class="col-num">Số đơn HT</th><th class="col-num">Số ngày</th></tr></thead>
      <tbody>
        <tr><td>Thành viên</td><td><strong>Silver</strong></td><td class="col-num mono">${rk.none?.orders ?? 5}</td><td class="col-num mono">${rk.none?.days ?? 5}</td></tr>
        <tr><td>Silver</td><td><strong>Gold</strong></td><td class="col-num mono">${rk.silver?.orders ?? 15}</td><td class="col-num mono">${rk.silver?.days ?? 15}</td></tr>
        <tr><td>Gold</td><td><strong>Diamond</strong></td><td class="col-num mono">${rk.gold?.orders ?? 30}</td><td class="col-num mono">${rk.gold?.days ?? 30}</td></tr>
        <tr><td>Diamond</td><td>Cao nhất</td><td class="col-num mono">—</td><td class="col-num mono">—</td></tr>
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
    <div class="page-head">
      <div><h1>Thông tin ngân hàng</h1><p>Hỗ trợ đầy đủ <strong>${banks.length} ngân hàng, ngân hàng số & ví điện tử</strong> tại Việt Nam.</p></div>
      <a href="/profile" data-link class="btn btn-secondary btn-sm">← Quay lại Hồ sơ</a>
    </div>
    <div class="grid-split-even">
      <div class="panel">
        <div class="panel-head"><h2 class="panel-title">Cập nhật tài khoản nhận tiền</h2><span class="badge badge-accent">${banks.length} ngân hàng</span></div>
        <form id="f-bank">
          <div class="field">
            <div class="field-label">Chọn nhanh phổ biến</div>
            <div class="pill-group">${quickBanks.map((b) => `<button type="button" class="pill-btn ${u.bank_name === b ? 'active' : ''}" data-qbank="${OX.esc(b)}" style="min-height:32px;font-size:.8125rem">${OX.esc(b.replace(/\s*\([^)]*\)/, ''))}</button>`).join('')}</div>
          </div>
          <div class="field">
            <label class="field-label" for="bk-filter">Tìm và chọn ngân hàng / ví điện tử *</label>
            <input type="text" id="bk-filter" class="input" placeholder="Gõ để lọc nhanh (Cake, Timo, Shinhan, MoMo, VCB...)" style="margin-bottom:8px">
            <select class="select" id="bk-select" name="requested_bank_name" required>
              <option value="">— Chọn trong ${banks.length} ngân hàng & ví —</option>
              ${banks.map((b) => `<option value="${OX.esc(b)}" ${u.bank_name === b ? 'selected' : ''}>${OX.esc(b)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label class="field-label" for="bk-h">Chủ tài khoản (IN HOA không dấu) *</label><input id="bk-h" class="input mono" name="requested_account_holder_name" value="${OX.esc(u.bank_account_holder_name || '')}" required style="text-transform:uppercase" placeholder="TRAN MINH KHOI"></div>
          <div class="field"><label class="field-label" for="bk-n">Số tài khoản / SĐT ví (6–20 số) *</label><input id="bk-n" class="input mono" name="requested_account_number" value="${OX.esc(u.bank_account_number || '')}" required pattern="[0-9]{6,20}" placeholder="Nhập chính xác số tài khoản"></div>
          <div class="field"><label class="field-label" for="bk-b">Chi nhánh / Tỉnh thành *</label><input id="bk-b" class="input" name="requested_bank_branch" value="${OX.esc(u.bank_branch || '')}" required placeholder="CN Hà Nội / TP.HCM / Online"></div>
          <button type="submit" class="btn btn-primary btn-lg" style="width:100%">Gửi yêu cầu xác minh</button>
        </form>
      </div>

      <div class="panel">
        <div class="panel-head"><h2 class="panel-title">Tài khoản đang áp dụng</h2><span class="badge ${u.has_bank_info ? 'badge-ok' : 'badge-danger'}">${u.has_bank_info ? 'Đã xác minh' : 'Chưa liên kết'}</span></div>
        <div style="padding:14px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line);margin-bottom:16px">
          ${u.has_bank_info ? `<div style="font-weight:700;font-size:1rem">${OX.esc(u.bank_name)}</div><div class="mono text-ok" style="font-size:1.125rem;font-weight:700;margin:4px 0">${OX.esc(u.bank_account_number)}</div><div style="font-size:.875rem;color:var(--text-secondary)">${OX.esc(u.bank_account_holder_name)} • ${OX.esc(u.bank_branch)}</div>` : '<div class="text-secondary" style="font-size:.875rem">Chưa liên kết ngân hàng nhận tiền.</div>'}
        </div>
        <div style="padding:10px 12px;border-radius:8px;background:var(--ok-bg);border:1px solid var(--ok-border);font-size:.8125rem;color:var(--ok);margin-bottom:16px">
          Thông tin số tài khoản và tên chủ thẻ luôn được bảo mật tuyệt đối, không hiển thị công khai trên nhóm cộng đồng.
        </div>
        <h3 style="font-size:.9375rem;margin-bottom:8px">Lịch sử yêu cầu</h3>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${reqs.map((r) => `<div style="padding:10px 12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>${OX.esc(r.requested_bank_name)} — <span class="mono">${OX.esc(r.requested_account_number)}</span></strong><span class="badge ${r.status === 'approved' ? 'badge-ok' : (r.status === 'rejected' ? 'badge-danger' : 'badge-warn')}">${r.status === 'approved' ? 'Đã duyệt' : (r.status === 'rejected' ? 'Từ chối' : 'Chờ duyệt')}</span></div><div class="text-muted" style="font-size:.78rem;margin-top:3px">${OX.esc(r.requested_account_holder_name)} • ${OX.esc(r.requested_bank_branch)}</div></div>`).join('') || '<div class="text-muted" style="font-size:.875rem">Chưa có yêu cầu thay đổi nào.</div>'}
        </div>
      </div>
    </div>
  `;
  OX.mountAppShell(root, 'profile', html);

  const onWs = (e) => { if (e.detail?.type === 'bank_updated') renderBankInfo(root); };
  window.addEventListener('orderx:ws', onWs);
  OX.onCleanup(() => window.removeEventListener('orderx:ws', onWs));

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

// ==================== 8. MANDATORY TELEGRAM BOT VERIFICATION GATE (/verify-telegram) ====================
export async function renderVerifyTelegram(root) {
  OX.shellMounted = false;
  OX.startRealtime();

  root.innerHTML = `
    <div class="verify-page">
      <header class="verify-topbar">
        <a href="/" data-link class="brand" aria-label="OrderX">${ICONS.orderx(34)}</a>
        <div style="display:flex;align-items:center;gap:10px">
          <span class="badge badge-neutral">@${OX.esc(OX.user?.username || 'member')}</span>
          <button type="button" id="vg-logout" class="btn btn-secondary btn-sm">Đăng xuất</button>
        </div>
      </header>
      <main class="verify-body">
        <div class="verify-card" style="text-align:center;color:var(--muted)">Đang tải thông tin xác thực Telegram...</div>
      </main>
    </div>
  `;

  const bindLogout = () => {
    document.getElementById('vg-logout')?.addEventListener('click', async () => {
      await OX.api('/api/auth/logout', { method: 'POST' }).catch(() => {});
      OX.user = null;
      OX.cache = { tasks: null, history: null, finances: null, referrals: null };
      OX.shellMounted = false;
      OX.stopRealtime();
      OX.toast('Đã đăng xuất', 'info');
      OX.go('/login');
    });
  };
  bindLogout();

  let info = null;
  try {
    info = await OX.api('/api/telegram/verify-info');
  } catch (err) {
    root.querySelector('.verify-body').innerHTML = `<div class="verify-card"><h2 class="panel-title">Không tải được cấu hình xác thực</h2><p class="text-secondary" style="margin:0">${OX.esc(err.message)}</p><button type="button" id="vg-retry" class="btn btn-primary">Thử lại</button></div>`;
    document.getElementById('vg-retry')?.addEventListener('click', () => renderVerifyTelegram(root));
    return;
  }

  if (info.telegram_verified || !info.required) {
    if (OX.user && info.user) OX.user = { ...OX.user, ...info.user };
    else if (OX.user && info.telegram_verified) OX.user.telegram_verified = true;
    OX.go('/tasks');
    return;
  }

  const groups = Array.isArray(info.required_groups) ? info.required_groups : [];
  const hasGroups = groups.length > 0;
  const botLabel = info.bot_username ? `@${info.bot_username}` : 'Bot Telegram OrderX';
  const startCmd = info.verify_code ? `/start ${info.verify_code}` : '';
  let stepIdx = 1;

  const groupsStepHtml = hasGroups ? `
    <div class="verify-step">
      <div class="verify-step-head"><span class="verify-step-num">${stepIdx++}</span><span>Tham gia ${groups.length} nhóm Telegram bắt buộc</span></div>
      <div class="text-secondary" style="font-size:.8125rem">Bấm vào từng nhóm bên dưới để tham gia trước. Bot sẽ tự động kiểm tra bạn đã vào đủ nhóm chưa.</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${groups.map((g, i) => `
          <div class="verify-group-row">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              ${ICONS.telegram(22)}
              <div style="min-width:0">
                <div style="font-weight:700;font-size:.875rem;color:var(--text)">${i + 1}. ${OX.esc(g.title)}</div>
                <div class="text-muted" style="font-size:.75rem">Nhóm bắt buộc tham gia</div>
              </div>
            </div>
            ${g.invite_url
              ? `<a href="${OX.esc(g.invite_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">Tham gia nhóm ↗</a>`
              : `<span class="badge badge-warn">Chưa có link mời</span>`}
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  const botStepHtml = `
    <div class="verify-step">
      <div class="verify-step-head"><span class="verify-step-num">${stepIdx++}</span><span>Xác thực tài khoản qua ${OX.esc(botLabel)}</span></div>
      <div class="text-secondary" style="font-size:.8125rem">Bấm nút bên dưới để mở Telegram, sau đó nhấn <strong>Start / Bắt đầu</strong> trong Bot. Nếu Bot báo chưa vào đủ nhóm, hãy tham gia rồi bấm nút kiểm tra lại ngay trong Bot.</div>
      ${info.deep_link
        ? `<a href="${OX.esc(info.deep_link)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-lg" style="width:100%;display:inline-flex;align-items:center;justify-content:center;gap:8px">${ICONS.telegram(20)}<span>Mở ${OX.esc(botLabel)} để xác thực ngay</span></a>`
        : `<div class="badge badge-warn">Admin chưa cấu hình tên Bot Telegram</div>`}
      ${startCmd ? `
        <div class="verify-code-box">
          <div style="min-width:0">
            <div class="text-muted" style="font-size:.72rem">Hoặc gửi thủ công lệnh này cho Bot:</div>
            <code class="mono" style="font-size:.8125rem;font-weight:700;color:var(--accent);word-break:break-all">${OX.esc(startCmd)}</code>
          </div>
          <button type="button" id="vg-copy-cmd" class="btn btn-secondary btn-sm">Sao chép lệnh</button>
        </div>
      ` : ''}
    </div>
  `;

  const checkStepHtml = `
    <div class="verify-step">
      <div class="verify-step-head"><span class="verify-step-num">${stepIdx++}</span><span>Hoàn tất & mở khóa tài khoản</span></div>
      <div id="vg-msg" class="text-secondary" style="font-size:.8125rem">Trang web sẽ <strong>tự động mở khóa</strong> ngay khi Bot báo xác thực thành công. Bạn cũng có thể bấm nút bên dưới để kiểm tra tức thì.</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <button type="button" id="vg-recheck" class="btn btn-ok">Tôi đã xác thực — Kiểm tra ngay</button>
        <span style="display:inline-flex;align-items:center;gap:6px;font-size:.78rem;color:var(--ok);font-weight:600"><span class="live-dot"></span>Đang lắng nghe realtime...</span>
      </div>
    </div>
  `;

  root.querySelector('.verify-body').innerHTML = `
    <div class="verify-card">
      <div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <span class="badge badge-accent">Yêu cầu bảo mật & nhận kèo</span>
          <span class="badge badge-neutral mono">@${OX.esc(OX.user?.username || '')}</span>
        </div>
        <h1 style="font-size:1.375rem;margin-bottom:6px">Xác thực tài khoản qua Bot Telegram</h1>
        <p class="text-secondary" style="margin:0;font-size:.875rem">Để bảo vệ tài khoản và nhận thông báo kèo mới trực tiếp qua Telegram, vui lòng hoàn tất bước xác thực 1 lần dưới đây.</p>
      </div>
      ${groupsStepHtml}
      ${botStepHtml}
      ${checkStepHtml}
    </div>
  `;

  document.getElementById('vg-copy-cmd')?.addEventListener('click', () => {
    OX.copy(startCmd, 'Đã sao chép lệnh xác thực — dán vào chat riêng với Bot');
  });

  let checking = false;
  const runRecheck = async (silent = false) => {
    if (checking) return;
    checking = true;
    const btn = document.getElementById('vg-recheck');
    const msgEl = document.getElementById('vg-msg');
    if (btn && !silent) { btn.disabled = true; btn.textContent = 'Đang kiểm tra với Bot...'; }
    try {
      const res = await OX.api('/api/telegram/verify-recheck', { method: 'POST' });
      if (res.verified) {
        if (OX.user) {
          OX.user = { ...OX.user, ...(res.user || {}), telegram_verified: true };
        }
        OX.toast('Xác thực Bot Telegram thành công! Chào mừng vào OrderX.', 'success');
        OX.shellMounted = false;
        OX.go('/tasks');
        return;
      }
      if (!silent) {
        const errText = res.reason || 'Chưa phát hiện xác thực thành công. Hãy mở Bot, tham gia đủ nhóm và bấm kiểm tra lại trong Bot.';
        if (msgEl) msgEl.innerHTML = `<span style="color:var(--danger);font-weight:600">${OX.esc(errText)}</span>`;
        OX.toast(errText, 'warning');
      }
    } catch (err) {
      if (!silent) OX.toast(err.message, 'error');
    } finally {
      checking = false;
      if (btn && document.body.contains(btn)) {
        btn.disabled = false;
        btn.textContent = 'Tôi đã xác thực — Kiểm tra ngay';
      }
    }
  };

  document.getElementById('vg-recheck')?.addEventListener('click', () => runRecheck(false));

  // Auto-check silently when user switches back from Telegram app to browser!
  let lastFocusCheck = 0;
  const onReturn = () => {
    if (document.hidden) return;
    if (Date.now() - lastFocusCheck < 2500) return;
    lastFocusCheck = Date.now();
    runRecheck(true);
  };
  window.addEventListener('focus', onReturn);
  document.addEventListener('visibilitychange', onReturn);
  OX.onCleanup(() => {
    window.removeEventListener('focus', onReturn);
    document.removeEventListener('visibilitychange', onReturn);
  });
}
