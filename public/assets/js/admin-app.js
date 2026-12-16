// OrderX v4 Standalone Dedicated Admin Panel (/admin.html)
// 10 Dedicated Sections, Live WS/SSE Realtime Updates, Dynamic Business Settings & Zero Clutter
import { RealtimeClient } from './realtime.js';

const SVG = {
  logo: `<img src="/assets/img/logo-orderx.png" alt="OrderX" class="brand-logo">`,
  logoSm: `<img src="/assets/img/logo-orderx.png" alt="OrderX" class="brand-logo-sm">`,
  logoLg: `<img src="/assets/img/logo-orderx.png" alt="OrderX" class="brand-logo-lg">`,
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  subs: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  wd: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
  bank: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 21h18"/><path d="M3 10h18"/><path d="M5 6l7-3 7 3"/><path d="M4 10v11"/><path d="M20 10v11"/><path d="M8 14v3"/><path d="M12 14v3"/><path d="M16 14v3"/></svg>`,
  tasks: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  sync: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
  bot: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 2L11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
  bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  cog: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  menu: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
  eye: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
};

const ADM = {
  user: null,
  kpis: {},
  section: 'overview',
  rt: null,
  activeRoom: null,
  subFilter: 'all',
  cachedTasks: [],
  cachedUsers: [],

  esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  },
  vnd(v) {
    return Math.round(Number(v || 0)).toLocaleString('vi-VN') + '\u00a0₫';
  },
  platLabel(p) {
    return { tiktok: 'TikTok Shop', shopee: 'Shopee', lazada: 'Lazada', tiki: 'Tiki' }[String(p || '').toLowerCase()] || 'TMĐT';
  },
  toast(msg, type = 'info') {
    const st = document.getElementById('ox-toast-stack');
    if (!st) return;
    const el = document.createElement('div');
    el.className = `toast-item ${type}`;
    el.textContent = msg;
    st.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 200); }, 3200);
  },
  async api(url, opts = {}) {
    const method = (opts.method || 'GET').toUpperCase();
    const headers = Object.assign({}, opts.headers || {});
    let body = opts.body;
    if (body && typeof body === 'object') {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const res = await fetch(url, { method, headers, body, credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || data.message || `Lỗi (${res.status})`);
    return data;
  },
  async copy(text, okMsg = 'Đã sao chép') {
    try { await navigator.clipboard.writeText(text); this.toast(okMsg, 'success'); }
    catch {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      this.toast(okMsg, 'success');
    }
  },
  openLightbox(src) {
    const lb = document.getElementById('ox-lightbox');
    const img = document.getElementById('ox-lightbox-img');
    if (lb && img) {
      img.src = src;
      lb.classList.add('open');
      if (!lb.dataset.bound) {
        lb.dataset.bound = '1';
        const close = () => lb.classList.remove('open');
        document.getElementById('ox-lightbox-close')?.addEventListener('click', close);
        lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && lb.classList.contains('open')) close(); });
      }
    }
  },
  showModal(title, bodyHtml, wide = false) {
    const root = document.getElementById('ox-modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" id="adm-modal-bd">
        <div class="modal-dialog ${wide ? 'wide' : ''}">
          <div class="panel-head" style="margin-bottom:14px">
            <h3 class="panel-title">${this.esc(title)}</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="adm-modal-x" aria-label="Đóng">✕</button>
          </div>
          ${bodyHtml}
        </div>
      </div>
    `;
    document.getElementById('adm-modal-x')?.addEventListener('click', () => this.closeModal());
    document.getElementById('adm-modal-bd')?.addEventListener('click', (e) => { if (e.target.id === 'adm-modal-bd') this.closeModal(); });
  },
  closeModal() {
    const root = document.getElementById('ox-modal-root');
    if (root) root.innerHTML = '';
  },
  sanitizeRichHtml(raw) {
    let html = String(raw || '');
    html = html.replace(/<\s*(script|iframe|object|embed|style|form|input|button|textarea|select|meta|link|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
    html = html.replace(/<\s*(script|iframe|object|embed|style|form|input|button|textarea|select|meta|link|base)[^>]*\/?>/gi, '');
    html = html.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    html = html.replace(/(href|src)\s*=\s*("|\')\s*(?:javascript|vbscript|data:(?!image\/))[^"']*\2/gi, '$1="#"');
    return html;
  },
  async uploadMediaFile(file) {
    if (!file || !file.type.startsWith('image/')) throw new Error('Vui lòng chọn tệp ảnh (JPG, PNG, WEBP) hoặc GIF động');
    const isGif = file.type === 'image/gif';
    const isPng = file.type === 'image/png';
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không đọc được tệp'));
      reader.onload = (e) => {
        const raw = e.target.result;
        // Preserve animated GIFs verbatim without canvas flattening!
        if (isGif) {
          if (file.size > 3_400_000) return reject(new Error('Tệp GIF quá lớn (tối đa 3.2MB)'));
          return resolve(raw);
        }
        const img = new Image();
        img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ'));
        img.onload = () => {
          let { width, height } = img;
          const maxDim = 1400;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          const out = isPng && file.size < 900_000
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', 0.84);
          resolve(out);
        };
        img.src = raw;
      };
      reader.readAsDataURL(file);
    });
    const res = await this.api('/api/admin/media/upload', { method: 'POST', body: { data_url: dataUrl } });
    return res.url;
  },
};

window.ADM = ADM;
window.OX = ADM;

const appRoot = document.getElementById('admin-app');

function sectionFromPath(pathname) {
  const clean = pathname.replace(/\/+$/, '');
  const seg = clean.replace(/^\/admin\/?/, '');
  const valid = ['overview', 'submissions', 'withdrawals', 'banks', 'tasks', 'users', 'support', 'sync', 'bot', 'popup', 'settings'];
  return valid.includes(seg) ? seg : 'overview';
}

function goSection(sec, push = true) {
  ADM.section = sec;
  const targetUrl = sec === 'overview' ? '/admin' : `/admin/${sec}`;
  if (push && window.location.pathname !== targetUrl) {
    window.history.pushState({}, '', targetUrl);
  }
  document.querySelectorAll('.admin-nav-item[data-sec]').forEach((a) => {
    a.classList.toggle('active', a.dataset.sec === sec);
  });
  document.getElementById('admin-sidebar')?.classList.remove('open');
  document.getElementById('admin-overlay')?.classList.remove('open');
  renderActiveSection();
}

function renderAdminLogin() {
  appRoot.innerHTML = `
    <div style="min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;background:var(--bg)">
      <div class="auth-card">
        <div style="margin-bottom:20px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px">
            ${SVG.logoLg}
            <span class="badge badge-accent">Admin</span>
          </div>
          <h1 style="font-size:1.25rem;margin-bottom:2px">Quản trị hệ thống</h1>
          <p class="text-secondary" style="margin:0;font-size:.875rem">Đăng nhập tài khoản quản trị viên OrderX</p>
        </div>
        <form id="f-adm-login">
          <div class="field"><label class="field-label" for="al-u">Tài khoản quản trị</label><input id="al-u" class="input" name="username" required autocomplete="username"></div>
          <div class="field">
            <label class="field-label" for="al-p">Mật khẩu</label>
            <div class="pw-wrap"><input id="al-p" class="input" type="password" name="password" required autocomplete="current-password"><button type="button" class="pw-eye" id="al-eye" aria-label="Hiện mật khẩu">${SVG.eye}</button></div>
          </div>
          <button type="submit" class="btn btn-primary btn-lg" style="width:100%">Đăng nhập quản trị</button>
        </form>
        <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line);font-size:.8125rem">
          <a href="/" style="color:var(--accent);font-weight:500">← Quay lại trang chính OrderX</a>
        </div>
      </div>
    </div>
  `;
  document.getElementById('al-eye')?.addEventListener('click', () => {
    const p = document.getElementById('al-p');
    if (p) p.type = p.type === 'password' ? 'text' : 'password';
  });
  document.getElementById('f-adm-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await ADM.api('/api/auth/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      if (res.user?.role !== 'admin') {
        ADM.toast('Tài khoản này không có quyền quản trị viên', 'error');
        return;
      }
      ADM.user = res.user;
      bootWorkspace();
    } catch (err) { ADM.toast(err.message, 'error'); }
  });
}

function renderShell() {
  const u = ADM.user || {};
  appRoot.innerHTML = `
    <div id="admin-overlay" class="sidebar-overlay"></div>
    <div class="admin-shell">
      <aside id="admin-sidebar" class="admin-sidebar" aria-label="Điều hướng quản trị">
        <div class="admin-sidebar-top">
          <a href="/admin" data-sec="overview" class="brand" aria-label="OrderX Admin"><span class="brand-logo-darkwrap"><img src="/assets/img/logo-orderx.png" alt="OrderX" style="height:28px;width:auto;display:block"></span></a>
          <span class="badge" style="background:#182942;color:#93c5fd;border-color:#243957">Admin</span>
        </div>

        <nav class="admin-nav">
          <div class="admin-nav-label">Vận hành hàng ngày</div>
          <a href="/admin" data-sec="overview" class="admin-nav-item">${SVG.home}<span>Tổng quan</span></a>
          <a href="/admin/submissions" data-sec="submissions" class="admin-nav-item">${SVG.subs}<span>Duyệt bài nộp</span><span id="nb-sub" class="nav-count" style="display:none">0</span></a>
          <a href="/admin/withdrawals" data-sec="withdrawals" class="admin-nav-item">${SVG.wd}<span>Duyệt rút tiền</span><span id="nb-wd" class="nav-count" style="display:none">0</span></a>
          <a href="/admin/banks" data-sec="banks" class="admin-nav-item">${SVG.bank}<span>Duyệt ngân hàng</span><span id="nb-bk" class="nav-count" style="display:none">0</span></a>
          <a href="/admin/support" data-sec="support" class="admin-nav-item">${SVG.chat}<span>Hỗ trợ trực tuyến</span><span id="nb-ch" class="nav-count" style="display:none">0</span></a>

          <div class="admin-nav-label">Dữ liệu & Thành viên</div>
          <a href="/admin/tasks" data-sec="tasks" class="admin-nav-item">${SVG.tasks}<span>Quản lý nhiệm vụ</span></a>
          <a href="/admin/users" data-sec="users" class="admin-nav-item">${SVG.users}<span>Thành viên</span></a>

          <div class="admin-nav-label">Tích hợp & Cấu hình</div>
          <a href="/admin/sync" data-sec="sync" class="admin-nav-item">${SVG.sync}<span>Đồng bộ & Giá chốt</span></a>
          <a href="/admin/bot" data-sec="bot" class="admin-nav-item">${SVG.bot}<span>Bot Telegram</span></a>
          <a href="/admin/popup" data-sec="popup" class="admin-nav-item">${SVG.bell}<span>Thông báo & Popup</span></a>
          <a href="/admin/settings" data-sec="settings" class="admin-nav-item">${SVG.cog}<span>Cài đặt hệ thống</span></a>
        </nav>

        <div class="admin-sidebar-foot">
          <a href="/tasks" class="admin-nav-item" style="color:#93c5fd"><span>Mở giao diện Thành viên ↗</span></a>
          <button type="button" id="adm-logout" class="admin-nav-item" style="background:transparent;border:none;cursor:pointer;color:#fda4af;width:100%;text-align:left"><span>Đăng xuất (${ADM.esc(u.username)})</span></button>
        </div>
      </aside>

      <div class="admin-main">
        <header class="app-topbar">
          <div class="topbar-left">
            <button type="button" id="adm-menu-btn" class="btn btn-secondary btn-icon mobile-menu-btn" aria-label="Mở menu">${SVG.menu}</button>
            <span class="topbar-mobile-brand">${SVG.logoSm}<span class="badge badge-accent" style="font-size:.68rem;padding:2px 6px">Admin</span></span>
            <span id="adm-rt-pill" class="live-pill"><span id="adm-rt-dot" class="live-dot warn"></span><span id="adm-rt-txt" class="live-text">Đang nối realtime...</span></span>
            <span id="adm-db-pill" class="badge badge-neutral hide-mobile">DB</span>
          </div>
          <div class="topbar-right">
            <button type="button" id="adm-quick-sync" class="btn btn-secondary btn-sm hide-mobile">Đồng bộ kèo</button>
            <button type="button" id="adm-quick-task" class="btn btn-primary btn-sm">Tạo nhiệm vụ</button>
          </div>
        </header>

        <main id="adm-view" class="app-content"></main>
      </div>
    </div>
  `;

  document.querySelectorAll('[data-sec]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    goSection(a.dataset.sec, true);
  }));
  document.getElementById('adm-menu-btn')?.addEventListener('click', () => {
    document.getElementById('admin-sidebar')?.classList.toggle('open');
    document.getElementById('admin-overlay')?.classList.toggle('open');
  });
  document.getElementById('admin-overlay')?.addEventListener('click', () => {
    document.getElementById('admin-sidebar')?.classList.remove('open');
    document.getElementById('admin-overlay')?.classList.remove('open');
  });
  document.getElementById('adm-logout')?.addEventListener('click', async () => {
    ADM.rt?.stop();
    await ADM.api('/api/auth/logout', { method: 'POST' }).catch(() => {});
    ADM.user = null;
    renderAdminLogin();
  });
  document.getElementById('adm-quick-sync')?.addEventListener('click', async () => {
    const b = document.getElementById('adm-quick-sync');
    b.disabled = true; b.textContent = 'Đang đồng bộ...';
    try {
      const r = await ADM.api('/api/admin/sync/now', { method: 'POST' });
      ADM.toast(r.result?.message || 'Đã đồng bộ xong', 'success');
      refreshOverviewBadges();
      if (ADM.section === 'sync' || ADM.section === 'tasks' || ADM.section === 'overview') renderActiveSection();
    } catch (err) { ADM.toast(err.message, 'error'); }
    finally { b.disabled = false; b.textContent = 'Đồng bộ kèo'; }
  });
  document.getElementById('adm-quick-task')?.addEventListener('click', openCreateTaskModal);
}

function setNavBadge(id, count) {
  const el = document.getElementById(id);
  if (!el) return;
  if (count > 0) { el.textContent = count > 99 ? '99+' : String(count); el.style.display = 'inline-block'; }
  else el.style.display = 'none';
}

async function refreshOverviewBadges() {
  try {
    const r = await ADM.api('/api/admin/overview');
    ADM.kpis = r.kpis || {};
    setNavBadge('nb-sub', ADM.kpis.pending_submissions || 0);
    setNavBadge('nb-wd', ADM.kpis.pending_withdrawals || 0);
    setNavBadge('nb-bk', ADM.kpis.pending_bank_requests || 0);
    setNavBadge('nb-ch', ADM.kpis.unread_support_messages || 0);
    const db = document.getElementById('adm-db-pill');
    if (db) {
      db.textContent = r.db_provider || (r.storage_mode === 'postgres' ? 'PostgreSQL Cloud' : (r.storage_mode === 'local-json' ? 'Local JSON DB' : 'Vercel /tmp'));
      db.className = `badge ${r.storage_mode === 'postgres' ? 'badge-ok' : 'badge-warn'} hide-mobile`;
    }
    return r;
  } catch { return null; }
}

// ==================== SECTION RENDERERS ====================
async function renderActiveSection() {
  const view = document.getElementById('adm-view');
  if (!view) return;
  const map = {
    overview: viewOverview,
    submissions: viewSubmissions,
    withdrawals: viewWithdrawals,
    banks: viewBanks,
    tasks: viewTasks,
    users: viewUsers,
    support: viewSupport,
    sync: viewSync,
    bot: viewBot,
    popup: viewPopup,
    settings: viewSettings,
  };
  await (map[ADM.section] || viewOverview)(view);
}

// 1. OVERVIEW
async function viewOverview(view) {
  const r = await refreshOverviewBadges();
  if (!r) return;
  const k = r.kpis || {};
  const s = r.sync || {};
  const sys = r.settings || {};

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Tổng quan vận hành</h1><p>Hàng chờ cần xử lý, dòng tiền và trạng thái đồng bộ thời gian thực.</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" id="ov-bcast" class="btn btn-secondary btn-sm">Phát thông báo toàn sàn</button>
        <a href="/admin/popup" data-go="popup" class="btn btn-secondary btn-sm">Thiết kế Popup${sys.popup_enabled ? ' (Đang bật)' : ''}</a>
        <a href="/admin/settings" data-go="settings" class="btn btn-soft btn-sm">Phí đơn (${sys.order_fee_percent || 0}%${Number(sys.order_fee_fixed || 0) > 0 ? ' + ' + ADM.vnd(sys.order_fee_fixed) : ''})</a>
      </div>
    </div>

    <div class="kpi-strip">
      <div class="kpi-tile"><div class="kpi-label">Bài nộp chờ duyệt</div><div class="kpi-val num text-warn">${k.pending_submissions || 0}</div><div class="kpi-sub"><a href="/admin/submissions" data-go="submissions" style="color:var(--accent)">Mở hàng chờ duyệt</a></div></div>
      <div class="kpi-tile"><div class="kpi-label">Lệnh rút tiền chờ CK</div><div class="kpi-val num text-danger">${k.pending_withdrawals || 0}</div><div class="kpi-sub num">${ADM.vnd(k.pending_withdrawals_amount || 0)}</div></div>
      <div class="kpi-tile"><div class="kpi-label">Lợi nhuận / Phí đơn (Admin)</div><div class="kpi-val num text-accent">+${ADM.vnd(k.total_admin_profit || 0)}</div><div class="kpi-sub num">Đang chạy: +${ADM.vnd(k.pending_admin_profit || 0)}</div></div>
      <div class="kpi-tile"><div class="kpi-label">Tổng công đã trả User</div><div class="kpi-val num text-ok">${ADM.vnd(k.total_paid_rewards || 0)}</div><div class="kpi-sub num">Đã rút: ${ADM.vnd(k.total_withdrawn_amount || 0)}</div></div>
      <div class="kpi-tile"><div class="kpi-label">Kèo đang mở / Đồng bộ</div><div class="kpi-val num">${k.active_tasks || 0} / ${k.synced_tasks || 0}</div><div class="kpi-sub num">${s.last_latency_ms || 0}ms • ${k.total_users || 0} TV</div></div>
    </div>

    <div class="grid-split-even">
      <div class="panel">
        <div class="panel-head"><h2 class="panel-title">Bài nộp gần đây</h2><a href="/admin/submissions" data-go="submissions" class="btn btn-ghost btn-sm">Xem tất cả</a></div>
        <div class="table-wrap"><table class="ox-table"><thead><tr><th>Thành viên</th><th>Mã đơn</th><th class="col-num">Công</th><th>Trạng thái</th></tr></thead><tbody>
          ${(r.recent_submissions || []).map((x) => `<tr><td><strong>@${ADM.esc(x.username)}</strong></td><td class="mono">${ADM.esc(x.order_code)}</td><td class="col-num mono text-ok">+${ADM.vnd(x.status === 'completed' ? x.final_earning : x.estimated_earning)}</td><td><span class="badge ${x.status === 'completed' ? 'badge-ok' : (x.status === 'rejected' ? 'badge-danger' : 'badge-warn')}">${ADM.esc(x.status)}</span></td></tr>`).join('') || '<tr><td colspan="4" class="text-muted" style="text-align:center;padding:24px">Chưa có bài nộp nào</td></tr>'}
        </tbody></table></div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2 class="panel-title">Lệnh rút tiền gần đây</h2><a href="/admin/withdrawals" data-go="withdrawals" class="btn btn-ghost btn-sm">Xem tất cả</a></div>
        <div class="table-wrap"><table class="ox-table"><thead><tr><th>Thành viên</th><th>Ngân hàng</th><th class="col-num">Số tiền</th><th>Trạng thái</th></tr></thead><tbody>
          ${(r.recent_withdrawals || []).map((w) => `<tr><td><strong>@${ADM.esc(w.username)}</strong></td><td>${ADM.esc(w.bank_name)}</td><td class="col-num mono">${ADM.vnd(w.amount)}</td><td><span class="badge ${w.status === 'approved' ? 'badge-ok' : (w.status === 'rejected' ? 'badge-danger' : 'badge-warn')}">${w.status === 'approved' ? 'Đã CK' : (w.status === 'rejected' ? 'Từ chối' : 'Chờ CK')}</span></td></tr>`).join('') || '<tr><td colspan="4" class="text-muted" style="text-align:center;padding:24px">Chưa có lệnh rút nào</td></tr>'}
        </tbody></table></div>
      </div>
    </div>
  `;

  view.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goSection(a.dataset.go, true); }));
  document.getElementById('ov-bcast')?.addEventListener('click', openBroadcastModal);
}

// 2. SUBMISSIONS
async function viewSubmissions(view) {
  view.innerHTML = `
    <div class="page-head">
      <div><h1>Duyệt bài nộp</h1><p>Kiểm tra ảnh bằng chứng, duyệt sơ bộ và hoàn tất cộng tiền công realtime vào ví thành viên.</p></div>
    </div>
    <div class="toolbar">
      <div class="pill-group" id="sub-pills">
        ${[['all', 'Tất cả'], ['pending', 'Chờ duyệt'], ['approved', 'Đã duyệt / Báo giao'], ['completed', 'Hoàn thành'], ['rejected', 'Từ chối'], ['deleted', 'User đã xóa']].map(([k, l]) => `<button type="button" class="pill-btn ${ADM.subFilter === k ? 'active' : ''}" data-sf="${k}">${l}</button>`).join('')}
      </div>
    </div>
    <div id="adm-sub-body" style="display:flex;flex-direction:column;gap:12px"></div>
  `;

  async function loadList() {
    const r = await ADM.api(`/api/admin/submissions?filter=${ADM.subFilter}`);
    const list = r.submissions || [];
    const box = document.getElementById('adm-sub-body');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<div class="panel" style="text-align:center;color:var(--muted)">Không có bài nộp nào trong trạng thái này.</div>';
      return;
    }
    box.innerHTML = list.map((s) => {
      const imgs = (s.proof_images || []).concat(s.delivery_images || []).map((u) => `<img src="${ADM.esc(u)}" alt="Bằng chứng" onclick="ADM.openLightbox('${ADM.esc(u)}')" style="width:52px;height:52px;border-radius:8px;object-fit:cover;cursor:zoom-in;border:1px solid var(--line)">`).join('');
      const stCls = s.is_deleted ? 'badge-neutral' : (s.status === 'completed' ? 'badge-ok' : (s.status === 'rejected' ? 'badge-danger' : (s.status === 'exported_for_review' ? 'badge-accent' : 'badge-warn')));
      const stLabel = s.is_deleted ? 'User đã xóa' : s.status;
      return `
        <article class="panel panel-tight" style="display:flex;flex-direction:column;gap:10px">
          <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
                <strong>@${ADM.esc(s.username)}</strong>
                <span class="platform-pill">${ADM.esc(ADM.platLabel(s.platform_snapshot))}</span>
                <span class="badge ${stCls}">${ADM.esc(stLabel)}</span>
                <span class="mono text-muted" style="font-size:.75rem">#${s.id} • ${ADM.esc(s.created_at)}</span>
              </div>
              <div style="font-weight:700">${ADM.esc(s.task_title_snapshot)}</div>
              <div class="text-secondary" style="font-size:.8125rem;margin-top:3px">
                Mã đơn: <span class="mono">${ADM.esc(s.order_code)}</span> • Vận đơn: <span class="mono">${ADM.esc(s.tracking_code || 'Chưa có')}</span> • Mua: <span class="mono">${ADM.vnd(s.purchase_price)}</span> / Chốt: <span class="mono">${ADM.vnd(s.target_price_snapshot)}</span>
              </div>
            </div>
            <div style="text-align:right">
              <div class="text-muted" style="font-size:.72rem">Trả User</div>
              <div class="mono text-ok" style="font-weight:700;font-size:1.125rem">+${ADM.vnd(s.status === 'completed' ? s.final_earning : s.estimated_earning)}</div>
              ${Number(s.final_admin_profit ?? s.admin_profit_snapshot ?? s.platform_fee ?? 0) > 0 ? `<div class="badge badge-accent mono" style="margin-top:4px">Lời Admin: +${ADM.vnd(s.final_admin_profit ?? s.admin_profit_snapshot ?? s.platform_fee)}</div>` : ''}
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div style="display:flex;gap:6px;flex-wrap:wrap">${imgs || '<span class="text-muted" style="font-size:.75rem">Không có ảnh đính kèm</span>'}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${s.is_deleted
                ? `<button type="button" class="btn btn-primary btn-sm" data-restore="${s.id}">Khôi phục bài nộp</button>`
                : `${s.status !== 'completed' && !s.is_admin_approved ? `<button type="button" class="btn btn-secondary btn-sm" data-rv="${s.id}|approve|0">Duyệt sơ bộ</button>` : ''}
                   ${s.status !== 'completed' ? `<button type="button" class="btn btn-ok btn-sm" data-rv="${s.id}|complete|${Math.round(Number(s.estimated_earning || 0))}">Hoàn tất & Cộng ví</button>` : ''}
                   ${s.status !== 'completed' && s.status !== 'rejected' ? `<button type="button" class="btn btn-danger btn-sm" data-rv="${s.id}|reject|0">Từ chối</button>` : ''}`}
            </div>
          </div>
        </article>
      `;
    }).join('');

    box.querySelectorAll('[data-restore]').forEach((b) => b.addEventListener('click', async () => {
      try {
        const res = await ADM.api(`/api/admin/submissions/${b.dataset.restore}/restore`, { method: 'POST' });
        ADM.toast(res.message, 'success');
        loadList();
        refreshOverviewBadges();
      } catch (err) { ADM.toast(err.message, 'error'); }
    }));

    box.querySelectorAll('[data-rv]').forEach((b) => b.addEventListener('click', async () => {
      const [id, action, def] = b.dataset.rv.split('|');
      if (action === 'approve') {
        try { const res = await ADM.api(`/api/admin/submissions/${id}/review`, { method: 'POST', body: { action: 'approve' } }); ADM.toast(res.message, 'success'); loadList(); refreshOverviewBadges(); }
        catch (err) { ADM.toast(err.message, 'error'); }
        return;
      }
      if (action === 'complete') {
        ADM.showModal(`Hoàn tất đối soát đơn #${id}`, `
          <form id="mf-comp">
            <div class="field"><label class="field-label" for="mc-e">Số tiền công cộng vào ví (VNĐ)</label><input id="mc-e" class="input mono" type="number" value="${def}" required></div>
            <div class="field"><label class="field-label" for="mc-n">Ghi chú đối soát</label><input id="mc-n" class="input" value="Đã đối soát thành công và cộng tiền"></div>
            <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="ADM.closeModal()">Hủy</button><button type="submit" class="btn btn-ok">Cộng tiền ngay</button></div>
          </form>
        `);
        document.getElementById('mf-comp').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            const res = await ADM.api(`/api/admin/submissions/${id}/review`, { method: 'POST', body: { action: 'complete', final_earning: Number(document.getElementById('mc-e').value), admin_note: document.getElementById('mc-n').value.trim() } });
            ADM.closeModal(); ADM.toast(res.message, 'success'); loadList(); refreshOverviewBadges();
          } catch (err) { ADM.toast(err.message, 'error'); }
        });
        return;
      }
      if (action === 'reject') {
        ADM.showModal(`Từ chối bài nộp #${id}`, `
          <form id="mf-rej">
            <div class="field"><label class="field-label" for="mr-n">Lý do từ chối</label><textarea id="mr-n" class="textarea" required>Ảnh bằng chứng chưa đầy đủ thông tin hoặc sai sản phẩm</textarea></div>
            <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="ADM.closeModal()">Hủy</button><button type="submit" class="btn btn-danger">Xác nhận từ chối</button></div>
          </form>
        `);
        document.getElementById('mf-rej').addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            const res = await ADM.api(`/api/admin/submissions/${id}/review`, { method: 'POST', body: { action: 'reject', admin_note: document.getElementById('mr-n').value.trim() } });
            ADM.closeModal(); ADM.toast(res.message, 'success'); loadList(); refreshOverviewBadges();
          } catch (err) { ADM.toast(err.message, 'error'); }
        });
      }
    }));
  }

  document.querySelectorAll('#sub-pills [data-sf]').forEach((b) => b.addEventListener('click', () => {
    ADM.subFilter = b.dataset.sf;
    document.querySelectorAll('#sub-pills [data-sf]').forEach((x) => x.classList.toggle('active', x === b));
    loadList();
  }));
  loadList();
}

// 3. WITHDRAWALS
async function viewWithdrawals(view) {
  const r = await ADM.api('/api/admin/withdrawals');
  const list = r.withdrawals || [];
  view.innerHTML = `
    <div class="page-head">
      <div><h1>Duyệt rút tiền</h1><p>Khi bấm xác nhận đã chuyển khoản, ví người dùng tự cập nhật realtime và Group Telegram nhận thông báo đã ẩn STK.</p></div>
      <a href="/admin/settings" data-go="settings" class="btn btn-secondary btn-sm">Cấu hình hạn mức & phí rút</a>
    </div>
    <div class="table-wrap">
      <table class="ox-table">
        <thead><tr><th>Mã</th><th>Thành viên</th><th class="col-num">Thực chuyển</th><th>Tài khoản nhận</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
        <tbody>
          ${list.map((w) => {
            const net = Number(w.net_amount ?? w.amount);
            const fee = Number(w.fee || 0);
            return `
              <tr>
                <td class="mono">#${w.id}<div class="text-muted" style="font-size:.72rem">${ADM.esc(w.created_at)}</div></td>
                <td><strong>@${ADM.esc(w.username)}</strong><div class="text-muted" style="font-size:.75rem">${ADM.esc(w.zalo_phone || '')}</div></td>
                <td class="col-num">
                  <div class="mono text-ok" style="font-weight:700">${ADM.vnd(net)}</div>
                  ${fee > 0 ? `<div class="text-muted mono" style="font-size:.72rem">Phí: ${ADM.vnd(fee)}</div>` : ''}
                  <button type="button" class="btn btn-ghost btn-sm" style="min-height:26px;padding:0 6px;font-size:.72rem" data-cp="${Math.round(net)}">Copy số tiền</button>
                </td>
                <td>
                  <div style="font-weight:700">${ADM.esc(w.bank_name)}</div>
                  <div style="display:flex;align-items:center;gap:6px;margin-top:2px">
                    <span class="mono text-accent" style="font-weight:700">${ADM.esc(w.bank_account_number)}</span>
                    <button type="button" class="btn btn-soft btn-sm" style="min-height:24px;padding:0 7px;font-size:.72rem" data-cp="${ADM.esc(w.bank_account_number)}">Copy STK</button>
                  </div>
                  <div class="text-muted" style="font-size:.75rem">${ADM.esc(w.bank_account_holder_name)}</div>
                </td>
                <td><span class="badge ${w.status === 'approved' ? 'badge-ok' : (w.status === 'rejected' ? 'badge-danger' : 'badge-warn')}">${w.status === 'approved' ? 'Đã CK' : (w.status === 'rejected' ? 'Từ chối' : 'Chờ xử lý')}</span></td>
                <td>${w.status === 'pending' ? `<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-ok btn-sm" data-wdp="${w.id}|approved">Xác nhận đã CK</button><button type="button" class="btn btn-danger btn-sm" data-wdp="${w.id}|rejected">Từ chối</button></div>` : '<span class="text-muted">—</span>'}</td>
              </tr>
            `;
          }).join('') || '<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--muted)">Chưa có yêu cầu rút tiền nào.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
  view.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goSection(a.dataset.go, true); }));
  view.querySelectorAll('[data-cp]').forEach((b) => b.addEventListener('click', () => ADM.copy(b.dataset.cp, `Đã sao chép: ${b.dataset.cp}`)));
  view.querySelectorAll('[data-wdp]').forEach((b) => b.addEventListener('click', async () => {
    const [id, dec] = b.dataset.wdp.split('|');
    b.disabled = true;
    try {
      const res = await ADM.api(`/api/admin/withdrawals/${id}/process`, { method: 'POST', body: { decision: dec } });
      ADM.toast(res.message, 'success');
      refreshOverviewBadges();
      viewWithdrawals(view);
    } catch (err) { ADM.toast(err.message, 'error'); b.disabled = false; }
  }));
}

// 4. BANKS
async function viewBanks(view) {
  const r = await ADM.api('/api/admin/bank-requests');
  const list = r.requests || [];
  view.innerHTML = `
    <div class="page-head"><div><h1>Duyệt thông tin ngân hàng</h1><p>Xác minh tài khoản nhận tiền của thành viên trước khi rút thưởng.</p></div></div>
    <div class="table-wrap">
      <table class="ox-table">
        <thead><tr><th>Thành viên</th><th>Ngân hàng</th><th>Số tài khoản</th><th>Chủ tài khoản & Chi nhánh</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
        <tbody>
          ${list.map((x) => `
            <tr>
              <td><strong>@${ADM.esc(x.username)}</strong></td>
              <td>${ADM.esc(x.requested_bank_name)}</td>
              <td class="mono" style="font-weight:700">${ADM.esc(x.requested_account_number)}</td>
              <td><div>${ADM.esc(x.requested_account_holder_name)}</div><div class="text-muted" style="font-size:.75rem">${ADM.esc(x.requested_bank_branch)}</div></td>
              <td><span class="badge ${x.status === 'approved' ? 'badge-ok' : (x.status === 'rejected' ? 'badge-danger' : 'badge-warn')}">${x.status === 'approved' ? 'Đã duyệt' : (x.status === 'rejected' ? 'Từ chối' : 'Chờ duyệt')}</span></td>
              <td>${x.status === 'pending' ? `<div style="display:flex;gap:6px"><button type="button" class="btn btn-ok btn-sm" data-bkp="${x.id}|approved">Duyệt</button><button type="button" class="btn btn-danger btn-sm" data-bkp="${x.id}|rejected">Từ chối</button></div>` : '—'}</td>
            </tr>
          `).join('') || '<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--muted)">Không có yêu cầu đổi ngân hàng nào.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
  view.querySelectorAll('[data-bkp]').forEach((b) => b.addEventListener('click', async () => {
    const [id, dec] = b.dataset.bkp.split('|');
    try { await ADM.api(`/api/admin/bank-requests/${id}/process`, { method: 'POST', body: { decision: dec } }); ADM.toast('Đã xử lý yêu cầu ngân hàng', 'success'); refreshOverviewBadges(); viewBanks(view); }
    catch (err) { ADM.toast(err.message, 'error'); }
  }));
}

// 5. TASKS
async function viewTasks(view) {
  const r = await ADM.api('/api/admin/tasks');
  ADM.cachedTasks = r.tasks || [];
  view.innerHTML = `
    <div class="page-head">
      <div><h1>Quản lý nhiệm vụ</h1><p>Tìm kiếm, ẩn hiện kèo, kiểm tra chênh lệch giá gốc vs giá chốt OrderX.</p></div>
      <button type="button" id="tk-new" class="btn btn-primary btn-sm">Tạo nhiệm vụ mới</button>
    </div>
    <div class="toolbar"><input id="tk-q" class="input" style="max-width:360px" placeholder="Tìm theo tên nhiệm vụ, sàn, nguồn..."></div>
    <div class="table-wrap"><table class="ox-table"><thead><tr><th>ID</th><th>Nhiệm vụ</th><th>Sàn</th><th class="col-num">Giá gốc → Giá OrderX</th><th class="col-num">Slot</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody id="tk-tb"></tbody></table></div>
  `;
  function paint() {
    const q = (document.getElementById('tk-q')?.value || '').trim().toLowerCase();
    const list = ADM.cachedTasks.filter((t) => !q || `${t.title} ${t.platform} ${t.external_source}`.toLowerCase().includes(q));
    document.getElementById('tk-tb').innerHTML = list.map((t) => {
      const d = Number(t.effective_target_price) - Number(t.base_target_price);
      const priceHtml = d !== 0
        ? `<div class="mono text-muted" style="font-size:.73rem;text-decoration:line-through">${ADM.vnd(t.base_target_price)}</div><div class="mono text-ok" style="font-weight:700">${ADM.vnd(t.effective_target_price)} (${d > 0 ? '+' : ''}${ADM.vnd(d)})</div>`
        : `<div class="mono" style="font-weight:700">${ADM.vnd(t.effective_target_price)}</div>`;
      return `<tr><td class="mono">#${t.id}<div class="text-muted" style="font-size:.72rem">${ADM.esc(t.external_source)}</div></td><td><strong>${ADM.esc(t.title)}</strong></td><td><span class="platform-pill">${ADM.esc(ADM.platLabel(t.platform))}</span></td><td class="col-num">${priceHtml}</td><td class="col-num mono">${t.remaining_submissions ?? '∞'}</td><td><span class="badge ${t.status === 'active' ? 'badge-ok' : 'badge-neutral'}">${ADM.esc(t.status)}</span></td><td><div style="display:flex;gap:6px"><button type="button" class="btn btn-secondary btn-sm" data-ts="${t.id}|${t.status === 'active' ? 'hidden' : 'active'}">${t.status === 'active' ? 'Ẩn' : 'Hiện'}</button><button type="button" class="btn btn-soft btn-sm" data-tp="${t.id}|${t.effective_target_price}">Đổi giá</button></div></td></tr>`;
    }).join('') || '<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--muted)">Hiện tại chưa có nhiệm vụ nào — bấm Đồng bộ ngay hoặc Tạo nhiệm vụ mới.</td></tr>';
    document.querySelectorAll('[data-ts]').forEach((b) => b.addEventListener('click', async () => {
      const [id, st] = b.dataset.ts.split('|');
      await ADM.api(`/api/admin/tasks/${id}`, { method: 'POST', body: { status: st } });
      ADM.toast('Đã cập nhật trạng thái kèo', 'success');
      viewTasks(view);
    }));
    document.querySelectorAll('[data-tp]').forEach((b) => b.addEventListener('click', () => {
      const [id, cur] = b.dataset.tp.split('|');
      ADM.showModal(`Ghi đè giá chốt #${id}`, `
        <form id="mf-po">
          <div class="field"><label class="field-label" for="mpo-v">Giá chốt ghi đè (VNĐ — để trống để dùng công thức chung)</label><input id="mpo-v" class="input mono" type="number" value="${cur}"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="ADM.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Lưu giá chốt</button></div>
        </form>
      `);
      document.getElementById('mf-po').addEventListener('submit', async (e) => {
        e.preventDefault();
        const v = document.getElementById('mpo-v').value.trim();
        await ADM.api(`/api/admin/tasks/${id}`, { method: 'POST', body: { local_price_override: v === '' ? null : Number(v) } });
        ADM.closeModal(); ADM.toast('Đã cập nhật giá chốt', 'success'); viewTasks(view);
      });
    }));
  }
  document.getElementById('tk-q').addEventListener('input', paint);
  document.getElementById('tk-new').addEventListener('click', openCreateTaskModal);
  paint();
}

// 6. USERS
async function viewUsers(view) {
  const r = await ADM.api('/api/admin/users');
  ADM.cachedUsers = r.users || [];
  const verifiedTotal = ADM.cachedUsers.filter((u) => u.role !== 'admin' && u.telegram_verified).length;
  const memberTotal = ADM.cachedUsers.filter((u) => u.role !== 'admin').length;

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Quản lý thành viên</h1><p>Tra cứu số dư, trạng thái xác thực Telegram (${verifiedTotal}/${memberTotal} đã xác thực), ngân hàng và gửi tin nhắn riêng qua Bot.</p></div>
      <button type="button" id="us-tg-all" class="btn btn-primary btn-sm">Gửi tin nhắn Telegram (Riêng / Tất cả)</button>
    </div>
    <div class="toolbar"><input id="us-q" class="input" style="max-width:360px" placeholder="Tìm username, email, SĐT Zalo, Telegram..."></div>
    <div class="table-wrap"><table class="ox-table"><thead><tr><th>Thành viên</th><th>Telegram</th><th>Vai trò & Hạng</th><th class="col-num">Số dư ví</th><th class="col-num">Đơn HT</th><th>Ngân hàng</th><th>Thao tác</th></tr></thead><tbody id="us-tb"></tbody></table></div>
  `;
  function paint() {
    const q = (document.getElementById('us-q')?.value || '').trim().toLowerCase();
    const list = ADM.cachedUsers.filter((u) => !q || `${u.username} ${u.email} ${u.zalo_phone} ${u.telegram_username || ''}`.toLowerCase().includes(q));
    document.getElementById('us-tb').innerHTML = list.map((u) => {
      const tgCell = u.role === 'admin'
        ? '<span class="badge badge-neutral">Admin</span>'
        : (u.telegram_verified
          ? `<span class="badge badge-ok">✓ Đã xác thực</span><div class="text-muted mono" style="font-size:.72rem;margin-top:2px">${ADM.esc(u.telegram_username ? '@' + u.telegram_username : (u.telegram_full_name || 'Đã liên kết'))}</div>`
          : '<span class="badge badge-warn">Chưa xác thực</span>');
      return `
        <tr>
          <td><strong>@${ADM.esc(u.username)}</strong><div class="text-muted" style="font-size:.75rem">${ADM.esc(u.email)} • ${ADM.esc(u.zalo_phone || '—')}</div></td>
          <td>${tgCell}</td>
          <td><span class="badge badge-accent">${ADM.esc(u.role)}</span> <span class="badge badge-neutral">${ADM.esc(u.rank)}</span></td>
          <td class="col-num mono text-ok" style="font-weight:700">${ADM.vnd(u.balance)}</td>
          <td class="col-num mono">${u.completed_tasks_count}</td>
          <td style="font-size:.8125rem">${u.has_bank_info ? `${ADM.esc(u.bank_name)}<div class="mono text-muted" style="font-size:.75rem">${ADM.esc(u.bank_account_number)}</div>` : '<span class="text-muted">Chưa liên kết</span>'}</td>
          <td>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button type="button" class="btn btn-soft btn-sm" data-adj="${u.id}|${ADM.esc(u.username)}">Ví</button>
              ${u.telegram_verified && u.has_telegram_chat ? `<button type="button" class="btn btn-primary btn-sm" data-tgdm="${u.id}">Nhắn TG</button>` : ''}
              ${u.role !== 'admin' && u.telegram_verified ? `<button type="button" class="btn btn-secondary btn-sm" data-tgrst="${u.id}|${ADM.esc(u.username)}">Gỡ TG</button>` : ''}
            </div>
          </td>
        </tr>
      `;
    }).join('');
    document.querySelectorAll('[data-adj]').forEach((b) => b.addEventListener('click', () => {
      const [id, un] = b.dataset.adj.split('|');
      ADM.showModal(`Điều chỉnh số dư @${un}`, `
        <form id="mf-adj">
          <div class="field"><label class="field-label" for="ma-d">Số tiền cộng (+) hoặc trừ (-) (VNĐ)</label><input id="ma-d" class="input mono" type="number" value="50000" required></div>
          <div class="field"><label class="field-label" for="ma-r">Lý do hiển thị trong lịch sử ví</label><input id="ma-r" class="input" value="Thưởng thành tích từ OrderX"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="ADM.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Xác nhận</button></div>
        </form>
      `);
      document.getElementById('mf-adj').addEventListener('submit', async (e) => {
        e.preventDefault();
        const delta = Number(document.getElementById('ma-d').value || 0);
        if (!delta) return;
        await ADM.api(`/api/admin/users/${id}/adjust`, { method: 'POST', body: { balance_delta: delta, reason: document.getElementById('ma-r').value.trim() } });
        ADM.closeModal(); ADM.toast('Đã cập nhật số dư thành viên realtime', 'success'); viewUsers(view);
      });
    }));
    document.querySelectorAll('[data-tgdm]').forEach((b) => b.addEventListener('click', () => {
      openSendTelegramModal(Number(b.dataset.tgdm));
    }));
    document.querySelectorAll('[data-tgrst]').forEach((b) => b.addEventListener('click', async () => {
      const [id, un] = b.dataset.tgrst.split('|');
      if (!confirm(`Gỡ xác thực Telegram của @${un}? Thành viên sẽ phải xác thực lại Bot Telegram khi vào web.`)) return;
      try {
        const res = await ADM.api(`/api/admin/users/${id}/reset-telegram`, { method: 'POST' });
        ADM.toast(res.message, 'success');
        viewUsers(view);
      } catch (err) { ADM.toast(err.message, 'error'); }
    }));
  }
  document.getElementById('us-q').addEventListener('input', paint);
  document.getElementById('us-tg-all').addEventListener('click', () => openSendTelegramModal(null));
  paint();
}

// 7. SUPPORT CHAT (LIVE WS/SSE + AUTO TELEGRAM MIRROR!)
async function viewSupport(view) {
  view.innerHTML = `
    <div class="page-head"><div><h1>Hỗ trợ trực tuyến</h1><p>Tin nhắn gửi realtime lên website và tự động chuyển tiếp qua Bot Telegram tới đúng tài khoản thành viên đã xác thực.</p></div></div>
    <div class="chat-layout">
      <div id="sp-rooms" class="panel panel-tight" style="padding:0;overflow-y:auto;max-height:520px"></div>
      <div class="chat-box">
        <div id="sp-msgs" class="chat-messages"><div class="text-muted" style="text-align:center;padding:36px">Chọn một hội thoại bên trái để bắt đầu trả lời.</div></div>
        <form id="sp-form" class="chat-composer"><input id="sp-inp" class="input" placeholder="Nhập nội dung phản hồi (tự gửi cả Telegram)..."><button type="submit" class="btn btn-primary">Gửi phản hồi</button></form>
      </div>
    </div>
  `;
  await loadSupportRooms();
  if (ADM.activeRoom) await openSupportRoom(ADM.activeRoom);
  document.getElementById('sp-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!ADM.activeRoom) return ADM.toast('Vui lòng chọn hội thoại bên trái', 'warning');
    const inp = document.getElementById('sp-inp');
    const msg = inp.value.trim();
    if (!msg) return;
    inp.value = '';
    try {
      const r = await ADM.api(`/api/admin/support/rooms/${ADM.activeRoom}/reply`, { method: 'POST', body: { message: msg } });
      appendSupportBubble({ ...r.message_item, telegram_sent: Boolean(r.telegram_sent) });
      loadSupportRooms();
    } catch (err) { ADM.toast(err.message, 'error'); }
  });
}

async function loadSupportRooms() {
  const el = document.getElementById('sp-rooms');
  if (!el) return;
  const r = await ADM.api('/api/admin/support/rooms');
  el.innerHTML = (r.rooms || []).map((rm) => `
    <button type="button" data-rm="${rm.id}" style="width:100%;text-align:left;padding:12px 14px;border:none;border-bottom:1px solid var(--line);cursor:pointer;background:${ADM.activeRoom === rm.id ? 'var(--accent-soft)' : 'var(--surface)'}">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
        <div style="display:flex;align-items:center;gap:6px;min-width:0">
          <strong>@${ADM.esc(rm.username)}</strong>
          ${rm.telegram_verified ? '<span class="badge badge-ok" style="padding:1px 6px;font-size:.68rem">TG ✓</span>' : ''}
        </div>
        ${rm.unread_count ? `<span class="nav-count">${rm.unread_count}</span>` : ''}
      </div>
      <div class="text-muted" style="font-size:.78rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px">${ADM.esc(rm.last_message || 'Chưa có tin nhắn')}</div>
    </button>
  `).join('') || '<div class="text-muted" style="padding:20px;text-align:center;font-size:.875rem">Chưa có hội thoại nào.</div>';
  el.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => openSupportRoom(Number(b.dataset.rm))));
}

function appendSupportBubble(m) {
  const b = document.getElementById('sp-msgs');
  if (!b || !m) return;
  const div = document.createElement('div');
  div.className = `chat-bubble ${m.sender_role === 'admin' ? 'me' : 'other'}`;
  const tgTag = m.sender_role === 'admin' && m.telegram_sent ? ' • Đã gửi Telegram' : '';
  div.innerHTML = `${m.message ? `<div>${ADM.esc(m.message)}</div>` : ''}${m.attachment_url ? `<img src="${ADM.esc(m.attachment_url)}" alt="Ảnh đính kèm" onclick="ADM.openLightbox('${ADM.esc(m.attachment_url)}')" style="max-width:220px;border-radius:8px;margin-top:6px;cursor:zoom-in">` : ''}<div class="chat-meta">${m.sender_role === 'admin' ? 'Admin' : '@' + ADM.esc(m.sender_username || 'user')} • ${ADM.esc(m.created_at)}${tgTag}</div>`;
  b.appendChild(div);
  b.scrollTop = b.scrollHeight;
}

async function openSupportRoom(rid) {
  ADM.activeRoom = rid;
  const r = await ADM.api(`/api/admin/support/rooms/${rid}`);
  const b = document.getElementById('sp-msgs');
  if (!b) return;
  b.innerHTML = '';
  for (const m of r.messages || []) appendSupportBubble(m);
  loadSupportRooms();
  refreshOverviewBadges();
}

// 8. SYNC & PRICE MARKUP STUDIO
async function viewSync(view) {
  const r = await ADM.api('/api/admin/sync');
  const s = r.settings || {};
  const logs = r.logs || [];

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Đồng bộ nguồn & Tăng giá chốt</h1><p>Đồng bộ chạy nền tự phục hồi (không gây lag khi người dùng chuyển tab) và công thức giá chốt % / VNĐ.</p></div>
      <div style="display:flex;gap:8px"><button type="button" id="sy-test" class="btn btn-secondary btn-sm">Kiểm tra kết nối</button><button type="button" id="sy-now" class="btn btn-ok btn-sm">Đồng bộ ngay</button></div>
    </div>

    <div class="grid-split">
      <form id="f-sy" style="display:flex;flex-direction:column;gap:16px">
        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">Kết nối nguồn đồng bộ</h2><span class="badge ${s.last_sync_status === 'ok' ? 'badge-ok' : 'badge-warn'}">${ADM.esc(s.connected_account || s.username_masked || 'Chưa kết nối')}</span></div>
          <div class="grid-2">
            <div class="field"><label class="field-label" for="sy-base">API Base URL</label><input id="sy-base" class="input mono" value="${ADM.esc(s.api_base)}"></div>
            <div class="field"><label class="field-label" for="sy-mode">Xác thực</label><select id="sy-mode" class="select"><option value="credentials" ${s.auth_mode !== 'token' ? 'selected' : ''}>Tài khoản & Mật khẩu (Tự gia hạn)</option><option value="token" ${s.auth_mode === 'token' ? 'selected' : ''}>Refresh / Access Token</option></select></div>
          </div>
          <div id="sy-cred" class="grid-2" style="display:${s.auth_mode === 'token' ? 'none' : 'grid'}">
            <div class="field"><label class="field-label" for="sy-u">Username / SĐT nguồn</label><input id="sy-u" class="input" placeholder="Để trống nếu giữ nguyên"></div>
            <div class="field"><label class="field-label" for="sy-p">Mật khẩu nguồn</label><input id="sy-p" class="input" type="password" placeholder="Mã hóa AES-256-GCM"></div>
          </div>
          <div id="sy-tok" style="display:${s.auth_mode === 'token' ? 'block' : 'none'}">
            <div class="field"><label class="field-label" for="sy-ref">Refresh Token</label><textarea id="sy-ref" class="textarea mono"></textarea></div>
          </div>
          <div class="grid-2">
            <div class="field" style="margin-bottom:0"><label class="field-label" for="sy-int">Chu kỳ đồng bộ nền (giây)</label><input id="sy-int" class="input mono" type="number" min="10" max="300" value="${s.sync_interval_sec || 15}"></div>
            <div style="display:flex;flex-direction:column;justify-content:center;gap:8px;font-size:.875rem">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="sy-en" ${s.enabled ? 'checked' : ''}> Bật đồng bộ tự động nền</label>
              <span class="text-muted" style="font-size:.78rem">Khi hết kèo thật, hệ thống tự báo "Hết nhiệm vụ" (không hiện kèo demo).</span>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">Công thức tăng giá chốt (% & VNĐ)</h2><span class="badge badge-ok">Tự tính lại toàn bộ kèo</span></div>
          <div class="pill-group" style="margin-bottom:14px">
            ${[['both|0|0', 'Giá gốc (0)'], ['percent|1|0', '+1%'], ['percent|2|0', '+2%'], ['fixed|0|20000', '+20.000 ₫'], ['fixed|0|50000', '+50.000 ₫'], ['both|2|20000', '+2% và +20K']].map(([v, l]) => `<button type="button" class="pill-btn" data-mp="${v}">${l}</button>`).join('')}
          </div>
          <div class="grid-2">
            <div class="field"><label class="field-label" for="sy-mm">Chế độ tính</label><select id="sy-mm" class="select"><option value="both" ${s.price_markup_mode === 'both' ? 'selected' : ''}>Kết hợp % và VNĐ</option><option value="percent" ${s.price_markup_mode === 'percent' ? 'selected' : ''}>Chỉ theo %</option><option value="fixed" ${s.price_markup_mode === 'fixed' ? 'selected' : ''}>Chỉ cộng VNĐ</option></select></div>
            <div class="field"><label class="field-label" for="sy-ru">Làm tròn giá chốt</label><select id="sy-ru" class="select">${[1000, 5000, 10000, 500, 0].map((v) => `<option value="${v}" ${Number(s.price_round_unit ?? 1000) === v ? 'selected' : ''}>${v === 0 ? 'Không làm tròn' : `Làm tròn ${v.toLocaleString('vi-VN')} ₫`}</option>`).join('')}</select></div>
          </div>
          <div class="grid-2">
            <div class="field"><label class="field-label" for="sy-pct">Tăng thêm (%)</label><div class="input-suffix-wrap"><input id="sy-pct" class="input mono" type="number" step="0.1" value="${s.price_percent || 0}"><span class="input-suffix">%</span></div></div>
            <div class="field"><label class="field-label" for="sy-fix">Cộng cố định (VNĐ)</label><div class="input-suffix-wrap"><input id="sy-fix" class="input mono" type="number" step="1000" value="${s.price_offset || 0}"><span class="input-suffix">VNĐ</span></div></div>
          </div>
          <div style="padding:12px 14px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:.875rem">
            <span>Mô phỏng kèo gốc <strong class="mono">3.000.000 ₫</strong></span>
            <strong id="sy-sim" class="mono text-ok">→ 3.000.000 ₫ (+0 ₫)</strong>
          </div>
        </div>

        <div><button type="submit" class="btn btn-primary btn-lg">Lưu cấu hình đồng bộ & Áp dụng giá mới</button></div>
      </form>

      <div class="panel">
        <div class="panel-head"><h2 class="panel-title">Nhật ký đồng bộ</h2><span class="badge badge-neutral mono">${s.last_latency_ms || 0}ms • ${s.total_sync_ok || 0} OK</span></div>
        <div class="terminal">
          ${logs.length ? logs.map((l) => `<div><span style="color:#8aa0bd">[${ADM.esc(l.created_at)}]</span> <span style="color:${l.status === 'ok' ? '#4ade80' : (l.status === 'warn' ? '#fbbf24' : '#f87171')}">[${ADM.esc(l.status.toUpperCase())}]</span> ${ADM.esc(l.message)}</div>`).join('') : 'Chưa có nhật ký đồng bộ.'}
        </div>
      </div>
    </div>
  `;

  const sim = () => {
    const mode = document.getElementById('sy-mm').value;
    const pct = Number(document.getElementById('sy-pct').value || 0);
    const fix = Number(document.getElementById('sy-fix').value || 0);
    const ru = Number(document.getElementById('sy-ru').value || 0);
    const base = 3000000;
    const pA = (mode === 'percent' || mode === 'both') ? base * pct / 100 : 0;
    const fA = (mode === 'fixed' || mode === 'both') ? fix : 0;
    let out = Math.max(0, base + pA + fA);
    out = (ru > 0 && (pA !== 0 || fA !== 0)) ? Math.round(out / ru) * ru : Math.round(out);
    const d = out - base;
    document.getElementById('sy-sim').textContent = `→ ${ADM.vnd(out)} (${d >= 0 ? '+' : ''}${ADM.vnd(d)})`;
  };
  sim();
  ['sy-mm', 'sy-pct', 'sy-fix', 'sy-ru'].forEach((id) => { document.getElementById(id).addEventListener('input', sim); document.getElementById(id).addEventListener('change', sim); });
  document.getElementById('sy-mode').addEventListener('change', (e) => {
    document.getElementById('sy-cred').style.display = e.target.value === 'token' ? 'none' : 'grid';
    document.getElementById('sy-tok').style.display = e.target.value === 'token' ? 'block' : 'none';
  });
  document.querySelectorAll('[data-mp]').forEach((b) => b.addEventListener('click', () => {
    const [m, p, f] = b.dataset.mp.split('|');
    document.getElementById('sy-mm').value = m;
    document.getElementById('sy-pct').value = p;
    document.getElementById('sy-fix').value = f;
    sim();
  }));
  document.getElementById('f-sy').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await ADM.api('/api/admin/sync', {
        method: 'POST',
        body: {
          api_base: document.getElementById('sy-base').value.trim(),
          auth_mode: document.getElementById('sy-mode').value,
          username: document.getElementById('sy-u').value.trim(),
          password: document.getElementById('sy-p').value,
          refresh_token: document.getElementById('sy-ref')?.value.trim() || '',
          sync_interval_sec: Number(document.getElementById('sy-int').value || 15),
          enabled: document.getElementById('sy-en').checked,
          price_markup_mode: document.getElementById('sy-mm').value,
          price_round_unit: Number(document.getElementById('sy-ru').value || 0),
          price_percent: Number(document.getElementById('sy-pct').value || 0),
          price_offset: Number(document.getElementById('sy-fix').value || 0),
        },
      });
      ADM.toast(res.message, 'success');
      viewSync(view);
    } catch (err) { ADM.toast(err.message, 'error'); }
  });
  document.getElementById('sy-test').addEventListener('click', async () => {
    try { const res = await ADM.api('/api/admin/sync/test', { method: 'POST' }); ADM.toast(res.message, 'success'); viewSync(view); }
    catch (err) { ADM.toast(err.message, 'error'); }
  });
  document.getElementById('sy-now').addEventListener('click', async () => {
    try { const res = await ADM.api('/api/admin/sync/now', { method: 'POST' }); ADM.toast(res.result?.message || 'Đã đồng bộ', 'success'); viewSync(view); }
    catch (err) { ADM.toast(err.message, 'error'); }
  });
}

// 9. TELEGRAM BOT
async function viewBot(view) {
  const r = await ADM.api('/api/admin/sync');
  const s = r.settings || {};
  const reqGroups = Array.isArray(s.required_telegram_groups) ? s.required_telegram_groups : [];

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Cấu hình Bot Telegram Node.js</h1><p>Xác thực user bắt buộc (kiểm tra join Group), gửi kèo mới tới cả Group & từng user, và nhắn tin riêng tới từng thành viên hoặc tất cả.</p></div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <button type="button" id="bt-open-dm" class="btn btn-primary btn-sm">Gửi tin nhắn riêng tới User / Tất cả</button>
        <span class="badge ${s.telegram_webhook_active ? 'badge-ok' : 'badge-neutral'}">${s.telegram_bot_username ? '@' + ADM.esc(s.telegram_bot_username) + ' • ' : ''}${s.telegram_webhook_active ? 'Webhook đang chạy' : 'Webhook chưa bật'}</span>
      </div>
    </div>

    <div class="grid-split">
      <div style="display:flex;flex-direction:column;gap:16px">
        <form id="f-bot" class="panel">
          <div class="grid-2" style="margin-bottom:16px">
            <div style="padding:12px;border-radius:8px;background:var(--accent-soft);border:1px solid var(--accent-border);font-size:.8125rem">
              <strong>Kênh 1 — Group & DM thành viên</strong>
              <div class="text-secondary" style="margin-top:4px">Bắn kèo mới tới cả Group lẫn từng thành viên đã xác thực Bot; báo rút tiền ẩn STK lên Group.</div>
            </div>
            <div style="padding:12px;border-radius:8px;background:var(--ok-bg);border:1px solid var(--ok-border);font-size:.8125rem">
              <strong>Kênh 2 — Admin DM riêng tư</strong>
              <div class="text-secondary" style="margin-top:4px">Nhận duyệt bài, báo giao, lệnh rút (đủ STK), đổi NH & chat có nút bấm duyệt 1 chạm.</div>
            </div>
          </div>

          <div class="field">
            <label class="field-label" for="bt-tok"><span>Telegram Bot Token (@BotFather)</span><button type="button" id="bt-ver" class="btn btn-soft btn-sm">Kiểm tra Token & Menu /</button></label>
            <input id="bt-tok" class="input mono" type="password" placeholder="${s.has_telegram_token ? 'Đã lưu mã hóa — để trống nếu giữ nguyên' : 'Dán Bot Token từ @BotFather'}">
          </div>
          <div class="grid-2">
            <div class="field"><label class="field-label" for="bt-gid">Group Chat ID chính</label><input id="bt-gid" class="input mono" value="${ADM.esc(s.telegram_group_chat_id || '')}" placeholder="-100..."><div class="field-hint">Thêm Bot vào Group rồi gõ /chatid</div></div>
            <div class="field"><label class="field-label" for="bt-aid">Admin Chat ID (riêng tư)</label><input id="bt-aid" class="input mono" value="${ADM.esc(s.telegram_admin_chat_id || '')}" placeholder="ID cá nhân"><div class="field-hint">Nhắn riêng cho Bot lệnh /chatid</div></div>
          </div>
          <div class="grid-2">
            <div class="field"><label class="field-label" for="bt-url">Link Telegram hiển thị web</label><input id="bt-url" class="input" value="${ADM.esc(s.telegram_bot_url || '')}" placeholder="https://t.me/..."></div>
            <div class="field"><label class="field-label" for="bt-zalo">Link nhóm Zalo</label><input id="bt-zalo" class="input" value="${ADM.esc(s.zalo_group_url || '')}" placeholder="https://zalo.me/g/..."></div>
          </div>

          <div class="grid-2" style="padding:12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line);margin-bottom:16px;font-size:.8125rem">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="bt-en" ${s.telegram_enabled ? 'checked' : ''}> Bật Bot Telegram</label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:700;color:var(--accent)"><input type="checkbox" id="bt-reqv" ${s.require_telegram_verify !== false ? 'checked' : ''}> Bắt buộc user xác thực Bot (mới & cũ)</label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="bt-tsk" ${s.tg_notify_tasks ? 'checked' : ''}> Group: Báo kèo mới realtime</label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:700;color:var(--ok)"><input type="checkbox" id="bt-utsk" ${s.tg_notify_users_new_tasks !== false ? 'checked' : ''}> User DM: Gửi kèo mới cho từng user</label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="bt-wdg" ${s.tg_notify_withdrawal_group !== false ? 'checked' : ''}> Group: Báo rút tiền (Ẩn STK)</label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="bt-sub" ${s.tg_notify_submissions ? 'checked' : ''}> Admin DM: Duyệt bài & Báo giao</label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="bt-wd" ${s.tg_notify_withdrawals ? 'checked' : ''}> Admin DM: Lệnh rút tiền mới</label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="bt-bk" ${s.tg_notify_banks ? 'checked' : ''}> Admin DM: Duyệt ngân hàng</label>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="bt-sp" ${s.tg_notify_support ? 'checked' : ''}> Admin DM: Tin nhắn hỗ trợ</label>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="submit" class="btn btn-primary">Lưu cấu hình Bot</button>
            <button type="button" id="bt-wh" class="btn btn-ok">Kích hoạt Webhook & Menu /</button>
            <button type="button" id="bt-t1" class="btn btn-secondary btn-sm">Test Kèo Group</button>
            <button type="button" id="bt-t2" class="btn btn-secondary btn-sm">Test Rút Tiền Group</button>
            <button type="button" id="bt-t3" class="btn btn-secondary btn-sm">Test Admin DM</button>
          </div>
        </form>

        <div class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Các Group bắt buộc tham gia khi xác thực (${reqGroups.length})</h2>
              <div class="text-muted" style="font-size:.8125rem">Thiết lập trực tiếp ngay tại Group: thêm Bot làm <strong>Quản trị viên</strong> trong Group cần bắt buộc join rồi gõ <code>/setjoin</code> (hoặc <code>/setjoin https://t.me/link_moi</code>). Gõ <code>/deljoin</code> trong Group để gỡ.</div>
            </div>
          </div>

          <div class="table-wrap" style="margin-bottom:14px">
            <table class="ox-table">
              <thead><tr><th>Tên nhóm</th><th>Chat ID</th><th>Link mời</th><th></th></tr></thead>
              <tbody>
                ${reqGroups.length ? reqGroups.map((g) => `
                  <tr>
                    <td><strong>${ADM.esc(g.title)}</strong></td>
                    <td class="mono" style="font-size:.8rem">${ADM.esc(g.chat_id)}</td>
                    <td style="font-size:.8rem">${g.invite_url ? `<a href="${ADM.esc(g.invite_url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent)">${ADM.esc(g.invite_url)}</a>` : '<span class="text-muted">Chưa có link mời</span>'}</td>
                    <td style="text-align:right"><button type="button" class="btn btn-danger btn-sm" data-delgrp="${ADM.esc(g.chat_id)}">Gỡ</button></td>
                  </tr>
                `).join('') : '<tr><td colspan="4" style="text-align:center;padding:18px;color:var(--muted)">Chưa có group nào — hãy gõ <code>/setjoin</code> ngay trong Group Telegram hoặc thêm thủ công bên dưới.</td></tr>'}
              </tbody>
            </table>
          </div>

          <form id="f-add-grp" style="padding:12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)">
            <div style="font-size:.8125rem;font-weight:700;margin-bottom:8px">Thêm / Cập nhật link mời Group thủ công</div>
            <div class="grid-3">
              <input id="gr-id" class="input mono" placeholder="Chat ID (-100...)" required>
              <input id="gr-t" class="input" placeholder="Tên nhóm (VD: Cộng đồng OrderX)" required>
              <input id="gr-l" class="input" placeholder="Link mời https://t.me/...">
            </div>
            <div style="margin-top:8px;display:flex;justify-content:flex-end"><button type="submit" class="btn btn-secondary btn-sm">Lưu Group yêu cầu</button></div>
          </form>

          <form id="f-purge-grp" style="margin-top:14px;padding:12px;border-radius:8px;background:var(--danger-bg);border:1px solid var(--danger-border)">
            <div style="font-size:.8125rem;font-weight:700;color:var(--danger);margin-bottom:4px">Dọn xóa tin nhắn cũ trong Group (/delete [id_group])</div>
            <div class="text-secondary" style="font-size:.78rem;margin-bottom:8px">Yêu cầu đã thêm Bot làm <strong>Quản trị viên có quyền Xóa tin nhắn</strong> trong nhóm. Có thể gõ trực tiếp <code>/delete [id_group]</code> trong Telegram hoặc chạy ngay tại đây.</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <input id="pg-id" class="input mono" style="flex:1;min-width:190px;background:var(--surface)" value="${ADM.esc(s.telegram_group_chat_id || '')}" placeholder="Nhập ID Group (-100...)" required>
              <button type="submit" id="pg-btn" class="btn btn-danger btn-sm">Xóa tin nhắn trong Group</button>
            </div>
          </form>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2 class="panel-title">Danh sách lệnh Bot</h2></div>
        <div class="table-wrap">
          <table class="ox-table">
            <thead><tr><th>Lệnh</th><th>Phạm vi</th><th>Tác dụng</th></tr></thead>
            <tbody>
              <tr><td class="mono">/delete [id_group]</td><td>Admin DM / Group</td><td>Xóa hàng loạt tin nhắn cũ trong nhóm (Bot cần quyền Admin xóa tin)</td></tr>
              <tr><td class="mono">/setjoin [link]</td><td>Tại Group</td><td>Thêm Group hiện tại vào danh sách bắt buộc join khi xác thực</td></tr>
              <tr><td class="mono">/deljoin</td><td>Tại Group / Admin</td><td>Gỡ Group khỏi danh sách bắt buộc join</td></tr>
              <tr><td class="mono">/listjoin</td><td>Group / Admin</td><td>Xem toàn bộ các Group đang bắt buộc join</td></tr>
              <tr><td class="mono">/dm user nội_dung</td><td>Admin DM</td><td>Nhắn tin riêng trực tiếp qua Bot tới 1 thành viên cụ thể</td></tr>
              <tr><td class="mono">/guitatca nội_dung</td><td>Admin DM</td><td>Gửi tin nhắn riêng tới toàn bộ thành viên đã xác thực</td></tr>
              <tr><td class="mono">/admin</td><td>Admin DM</td><td>Mở bảng điều khiển và nút bấm duyệt</td></tr>
              <tr><td class="mono">/duyet</td><td>Admin DM</td><td>Xem hàng chờ duyệt bài và bấm duyệt</td></tr>
              <tr><td class="mono">/hoantat ID [tiền]</td><td>Admin DM</td><td>Đối soát hoàn tất và cộng ví ngay</td></tr>
              <tr><td class="mono">/rut</td><td>Admin DM</td><td>Duyệt rút tiền & báo Group ẩn STK</td></tr>
              <tr><td class="mono">/bank</td><td>Admin DM</td><td>Duyệt yêu cầu đổi ngân hàng</td></tr>
              <tr><td class="mono">/sync</td><td>Admin DM</td><td>Đồng bộ kèo nguồn ngay lập tức</td></tr>
              <tr><td class="mono">/gia % VNĐ</td><td>Admin DM</td><td>Chỉnh giá chốt (VD: /gia 2 20000 hoặc /gia 0 -10000)</td></tr>
              <tr><td class="mono">/phidon % VNĐ</td><td>Admin DM</td><td>Đặt phí công đơn hàng để thu lợi nhuận (VD: /phidon 15 5000)</td></tr>
              <tr><td class="mono">/minrut VNĐ</td><td>Admin DM</td><td>Đổi hạn mức rút tối thiểu tức thì</td></tr>
              <tr><td class="mono">/keo</td><td>Group / Chung</td><td>Xem kèo đang mở theo từng sàn</td></tr>
              <tr><td class="mono">/tim từ_khóa</td><td>Group / Chung</td><td>Tìm nhanh kèo theo tên sản phẩm</td></tr>
              <tr><td class="mono">/taikhoan</td><td>User DM</td><td>Xem thông tin tài khoản, hạng & số dư đồng bộ 1-1 từ web</td></tr>
              <tr><td class="mono">/vi</td><td>User DM</td><td>Xem chi tiết số dư ví & 6 giao dịch thu nhập gần nhất</td></tr>
              <tr><td class="mono">/don</td><td>User DM</td><td>Xem trạng thái 6 đơn hàng đã nộp gần nhất</td></tr>
              <tr><td class="mono">/lichsurut</td><td>User DM</td><td>Xem lịch sử các lệnh rút tiền gần nhất</td></tr>
              <tr><td class="mono">/hotro nội_dung</td><td>User DM</td><td>Nhắn trực tiếp tới khung Hỗ trợ Admin (đồng bộ 2 chiều)</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  document.getElementById('bt-open-dm').addEventListener('click', () => openSendTelegramModal(null));

  document.getElementById('f-bot').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await ADM.api('/api/admin/sync', {
        method: 'POST',
        body: {
          telegram_enabled: document.getElementById('bt-en').checked,
          require_telegram_verify: document.getElementById('bt-reqv').checked,
          tg_notify_users_new_tasks: document.getElementById('bt-utsk').checked,
          telegram_bot_token: document.getElementById('bt-tok').value.trim(),
          telegram_group_chat_id: document.getElementById('bt-gid').value.trim(),
          telegram_admin_chat_id: document.getElementById('bt-aid').value.trim(),
          telegram_bot_url: document.getElementById('bt-url').value.trim(),
          zalo_group_url: document.getElementById('bt-zalo').value.trim(),
          tg_notify_tasks: document.getElementById('bt-tsk').checked,
          tg_notify_withdrawal_group: document.getElementById('bt-wdg').checked,
          tg_notify_submissions: document.getElementById('bt-sub').checked,
          tg_notify_withdrawals: document.getElementById('bt-wd').checked,
          tg_notify_banks: document.getElementById('bt-bk').checked,
          tg_notify_support: document.getElementById('bt-sp').checked,
        },
      });
      ADM.toast(res.message, 'success');
      viewBot(view);
    } catch (err) { ADM.toast(err.message, 'error'); }
  });
  document.getElementById('f-add-grp').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await ADM.api('/api/admin/telegram/groups', {
        method: 'POST',
        body: {
          chat_id: document.getElementById('gr-id').value.trim(),
          title: document.getElementById('gr-t').value.trim(),
          invite_url: document.getElementById('gr-l').value.trim(),
        },
      });
      ADM.toast(res.message, 'success');
      viewBot(view);
    } catch (err) { ADM.toast(err.message, 'error'); }
  });
  document.getElementById('f-purge-grp')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const cid = document.getElementById('pg-id').value.trim();
    if (!confirm(`Xác nhận quét xóa toàn bộ tin nhắn gần đây trong Group ${cid}? Thao tác này không thể hoàn tác!`)) return;
    const btn = document.getElementById('pg-btn');
    btn.disabled = true;
    btn.textContent = 'Đang quét xóa...';
    try {
      const res = await ADM.api('/api/admin/telegram/purge-group', { method: 'POST', body: { chat_id: cid, max_scan: 2500 } });
      ADM.toast(res.message, 'success');
    } catch (err) { ADM.toast(err.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Xóa tin nhắn trong Group'; }
  });
  view.querySelectorAll('[data-delgrp]').forEach((b) => b.addEventListener('click', async () => {
    const cid = b.dataset.delgrp;
    if (!confirm(`Gỡ group ${cid} khỏi danh sách bắt buộc tham gia?`)) return;
    try {
      const res = await ADM.api('/api/admin/telegram/groups/delete', { method: 'POST', body: { chat_id: cid } });
      ADM.toast(res.message, 'success');
      viewBot(view);
    } catch (err) { ADM.toast(err.message, 'error'); }
  }));
  document.getElementById('bt-ver').addEventListener('click', async () => {
    try { const res = await ADM.api('/api/admin/telegram/verify', { method: 'POST', body: { bot_token: document.getElementById('bt-tok').value.trim() } }); ADM.toast(res.message, 'success'); viewBot(view); }
    catch (err) { ADM.toast(err.message, 'error'); }
  });
  document.getElementById('bt-wh').addEventListener('click', async () => {
    try { const res = await ADM.api('/api/admin/telegram/setup-webhook', { method: 'POST' }); ADM.toast(res.message, 'success'); viewBot(view); }
    catch (err) { ADM.toast(err.message, 'warning'); }
  });
  const testTg = async (kind) => {
    try { const res = await ADM.api('/api/admin/telegram/test', { method: 'POST', body: { kind } }); ADM.toast(res.message, 'success'); }
    catch (err) { ADM.toast(err.message, 'warning'); }
  };
  document.getElementById('bt-t1').addEventListener('click', () => testTg('group_task'));
  document.getElementById('bt-t2').addEventListener('click', () => testTg('group_payout'));
  document.getElementById('bt-t3').addEventListener('click', () => testTg('admin_review'));
}

// 10. NOTIFICATIONS, LINKABLE ANNOUNCEMENT & RICH ENTRY POPUP STUDIO (/admin/popup)
async function viewPopup(view) {
  const r = await ADM.api('/api/admin/settings');
  const s = r.settings || {};

  const EMOJI_GROUPS = [
    { label: 'Quà tặng & Sự kiện (Gift)', items: ['🎁', '🎀', '🎉', '🎊', '🧧', '💰', '💵', '💎', '🏆', '🥇', '⭐', '🔥', '✨', '🎯'] },
    { label: 'Thông báo & Hành động', items: ['📢', '🔔', '📣', '⚡', '🚀', '📌', '👉', '✅', '❗', '💡', '🆕', '⏰', '🔗', '🛒'] },
    { label: 'Cảm xúc & Giao tiếp', items: ['❤️', '💙', '🧡', '👍', '🙌', '🤝', '😍', '🥳', '😎', '👏', '💯', '👑'] },
  ];

  const COLORS = ['#0f1c2e', '#1d63dc', '#dc2626', '#0f7a4f', '#d97706', '#7c3aed', '#5d708a'];

  view.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Thông báo & Popup chào mừng</h1>
        <p>Gắn liên kết cho mọi thông báo và thiết kế Popup sinh động (ảnh, GIF động, kiểu chữ, gắn link chữ, emoji & quà tặng).</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" id="pp-open-bcast" class="btn btn-secondary btn-sm">Phát thông báo chuông (có link)</button>
        <button type="button" id="pp-test-modal" class="btn btn-soft btn-sm">Xem thử Popup thật</button>
      </div>
    </div>

    <form id="f-ann-top" class="panel" style="margin-bottom:20px">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Thanh thông báo đầu trang (gắn link khi bấm)</h2>
          <div class="text-muted" style="font-size:.8125rem">Hiển thị cố định phía trên cùng website — khi thành viên bấm vào sẽ mở ngay liên kết đã gắn.</div>
        </div>
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:.875rem;font-weight:700"><input type="checkbox" id="pt-en" ${s.announcement_enabled ? 'checked' : ''}> Bật thanh thông báo</label>
      </div>
      <div class="grid-2">
        <div class="field" style="margin-bottom:0">
          <label class="field-label" for="pt-txt">Nội dung thanh thông báo</label>
          <input id="pt-txt" class="input" value="${ADM.esc(s.announcement_text || '')}" placeholder="VD: 🎁 Thưởng thêm 20K cho đơn hàng đầu tiên hôm nay!">
        </div>
        <div class="field" style="margin-bottom:0">
          <label class="field-label" for="pt-link">Liên kết khi click vào thông báo (tùy chọn)</label>
          <input id="pt-link" class="input" value="${ADM.esc(s.announcement_link || '')}" placeholder="VD: /tasks, /guide hoặc https://t.me/...">
        </div>
      </div>
      <div style="margin-top:12px;display:flex;justify-content:flex-end">
        <button type="submit" class="btn btn-primary btn-sm">Lưu thanh thông báo</button>
      </div>
    </form>

    <div class="grid-split">
      <form id="f-popup" class="panel" style="display:flex;flex-direction:column;gap:14px">
        <div class="panel-head" style="margin-bottom:0">
          <div>
            <h2 class="panel-title">Thiết kế Popup khi vào website</h2>
            <div class="text-muted" style="font-size:.8125rem">Hỗ trợ đầy đủ ảnh/GIF động, kiểu chữ, màu sắc, gắn link vào chữ và Emoji/Gift.</div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:.875rem;font-weight:700"><input type="checkbox" id="pp-en" ${s.popup_enabled ? 'checked' : ''}> Bật Popup</label>
        </div>

        <div class="grid-2">
          <div class="field" style="margin-bottom:0">
            <label class="field-label" for="pp-freq">Tần suất hiển thị</label>
            <select id="pp-freq" class="select">
              <option value="once_per_session" ${s.popup_frequency === 'once_per_session' ? 'selected' : ''}>1 lần mỗi phiên truy cập</option>
              <option value="once_per_day" ${s.popup_frequency === 'once_per_day' ? 'selected' : ''}>1 lần mỗi ngày</option>
              <option value="once_per_version" ${s.popup_frequency === 'once_per_version' ? 'selected' : ''}>Chỉ hiện lại khi cập nhật nội dung mới</option>
              <option value="every_visit" ${s.popup_frequency === 'every_visit' ? 'selected' : ''}>Luôn hiện mỗi khi vào trang</option>
            </select>
          </div>
          <div class="field" style="margin-bottom:0">
            <label class="field-label" for="pp-aud">Đối tượng hiển thị</label>
            <select id="pp-aud" class="select">
              <option value="all" ${s.popup_audience === 'all' ? 'selected' : ''}>Tất cả (Khách & Thành viên)</option>
              <option value="logged_in" ${s.popup_audience === 'logged_in' ? 'selected' : ''}>Chỉ thành viên đã đăng nhập</option>
              <option value="guest" ${s.popup_audience === 'guest' ? 'selected' : ''}>Chỉ khách chưa đăng nhập</option>
            </select>
          </div>
        </div>

        <div class="field" style="margin-bottom:0">
          <label class="field-label" for="pp-title">Tiêu đề Popup</label>
          <input id="pp-title" class="input" value="${ADM.esc(s.popup_title || '')}" placeholder="VD: 🎁 Chương trình ưu đãi đặc biệt tuần này!">
          <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px">
            ${['🎁', '🎉', '📢', '🔥', '💰', '⚡', '🏆', '✨'].map((em) => `<button type="button" class="emoji-btn" style="width:28px;height:28px;font-size:.95rem" data-title-em="${em}" title="Chèn vào tiêu đề">${em}</button>`).join('')}
          </div>
        </div>

        <div style="padding:12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px">
            <strong style="font-size:.875rem">Ảnh / GIF nổi bật đầu Popup</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <input type="file" id="pp-img-file" accept="image/*,.gif" style="display:none">
              <button type="button" id="pp-img-up" class="btn btn-secondary btn-sm">Tải Ảnh / GIF từ máy</button>
              <button type="button" id="pp-img-clr" class="btn btn-ghost btn-sm" style="color:var(--danger)">Xóa ảnh</button>
            </div>
          </div>
          <div class="grid-2">
            <div class="field" style="margin-bottom:0">
              <label class="field-label" for="pp-img">URL Ảnh / GIF động</label>
              <input id="pp-img" class="input" value="${ADM.esc(s.popup_image_url || '')}" placeholder="Dán link https://... (.png, .jpg, .gif) hoặc tải từ máy">
            </div>
            <div class="field" style="margin-bottom:0">
              <label class="field-label" for="pp-img-link">Liên kết khi bấm vào ảnh (tùy chọn)</label>
              <input id="pp-img-link" class="input" value="${ADM.esc(s.popup_image_link || '')}" placeholder="VD: /tasks hoặc https://t.me/...">
            </div>
          </div>
        </div>

        <div class="field" style="margin-bottom:0">
          <div class="field-label">
            <span>Nội dung Popup (kiểu chữ, màu, gắn link chữ, ảnh/GIF & Emoji/Gift)</span>
          </div>
          <div class="rte-wrap">
            <div class="rte-toolbar" id="pp-tb">
              <button type="button" class="rte-btn" data-cmd="bold" title="In đậm"><b>B</b></button>
              <button type="button" class="rte-btn" data-cmd="italic" title="In nghiêng"><i>I</i></button>
              <button type="button" class="rte-btn" data-cmd="underline" title="Gạch chân"><u>U</u></button>
              <button type="button" class="rte-btn" data-cmd="strikeThrough" title="Gạch ngang"><s>S</s></button>
              <span class="rte-sep"></span>
              <select id="pp-fsize" class="rte-select" title="Cỡ chữ">
                <option value="">Cỡ chữ</option>
                <option value="13px">Nhỏ (13px)</option>
                <option value="15px">Vừa (15px)</option>
                <option value="18px">Lớn (18px)</option>
                <option value="22px">Tiêu đề (22px)</option>
              </select>
              <span class="rte-sep"></span>
              ${COLORS.map((c) => `<button type="button" class="rte-color-dot" data-fg="${c}" style="background:${c}" title="Màu chữ ${c}"></button>`).join('')}
              <input type="color" id="pp-fg-pick" value="#1d63dc" title="Chọn màu chữ tùy ý" style="width:24px;height:24px;border:none;padding:0;background:transparent;cursor:pointer">
              <button type="button" class="rte-btn" data-bg="#fef08a" title="Tô nền vàng nổi bật" style="background:#fef08a;color:#0f1c2e">A</button>
              <button type="button" class="rte-btn" data-bg="transparent" title="Bỏ tô nền">A̸</button>
              <span class="rte-sep"></span>
              <button type="button" class="rte-btn" data-cmd="justifyLeft" title="Căn trái">Trái</button>
              <button type="button" class="rte-btn" data-cmd="justifyCenter" title="Căn giữa">Giữa</button>
              <button type="button" class="rte-btn" data-cmd="justifyRight" title="Căn phải">Phải</button>
              <button type="button" class="rte-btn" data-cmd="insertUnorderedList" title="Danh sách gạch đầu dòng">• DS</button>
              <button type="button" class="rte-btn" data-cmd="insertOrderedList" title="Danh sách đánh số">1. DS</button>
              <span class="rte-sep"></span>
              <button type="button" class="rte-btn" id="pp-tog-link" title="Gắn link cho đoạn chữ đang bôi đen">🔗 Gắn link chữ</button>
              <button type="button" class="rte-btn" data-cmd="unlink" title="Gỡ liên kết khỏi chữ">Gỡ link</button>
              <button type="button" class="rte-btn" id="pp-tog-media" title="Chèn ảnh hoặc GIF vào nội dung">🖼️ Ảnh / GIF</button>
              <button type="button" class="rte-btn" id="pp-tog-emoji" title="Chèn Emoji & Quà tặng">🎁 Emoji / Gift</button>
            </div>

            <div class="rte-subbar" id="pp-bar-link">
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">
                <div style="flex:1;min-width:150px"><label class="field-label" style="font-size:.75rem">Chữ hiển thị</label><input id="pp-lk-txt" class="input" style="min-height:36px;font-size:.875rem" placeholder="VD: Bấm xem ngay"></div>
                <div style="flex:1.4;min-width:190px"><label class="field-label" style="font-size:.75rem">Đường dẫn (URL hoặc /tasks, /guide)</label><input id="pp-lk-url" class="input" style="min-height:36px;font-size:.875rem" placeholder="https://t.me/... hoặc /tasks"></div>
                <button type="button" id="pp-lk-apply" class="btn btn-primary btn-sm">Chèn link</button>
              </div>
            </div>

            <div class="rte-subbar" id="pp-bar-media">
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">
                <div style="flex:1.5;min-width:200px"><label class="field-label" style="font-size:.75rem">URL Ảnh / GIF động</label><input id="pp-md-url" class="input" style="min-height:36px;font-size:.875rem" placeholder="https://.../gift.gif"></div>
                <div style="flex:1;min-width:150px"><label class="field-label" style="font-size:.75rem">Gắn link khi click ảnh (tùy chọn)</label><input id="pp-md-link" class="input" style="min-height:36px;font-size:.875rem" placeholder="/tasks hoặc https://..."></div>
                <input type="file" id="pp-md-file" accept="image/*,.gif" style="display:none">
                <button type="button" id="pp-md-up" class="btn btn-secondary btn-sm">Tải từ máy</button>
                <button type="button" id="pp-md-insert" class="btn btn-primary btn-sm">Chèn ảnh/GIF</button>
              </div>
            </div>

            <div class="rte-subbar" id="pp-bar-emoji">
              ${EMOJI_GROUPS.map((g) => `
                <div style="margin-bottom:8px">
                  <div style="font-size:.72rem;font-weight:700;color:var(--muted)">${g.label}</div>
                  <div class="emoji-grid">${g.items.map((em) => `<button type="button" class="emoji-btn" data-ins-em="${em}">${em}</button>`).join('')}</div>
                </div>
              `).join('')}
            </div>

            <div id="pp-editor" class="rte-editor" contenteditable="true" data-placeholder="Nhập nội dung thông báo... Bôi đen chữ để đổi kiểu, đổi màu hoặc bấm Gắn link chữ.">${ADM.sanitizeRichHtml(s.popup_content_html || '')}</div>
          </div>
        </div>

        <div class="grid-2">
          <div class="field" style="margin-bottom:0">
            <label class="field-label" for="pp-cta-txt">Nút hành động chính (tùy chọn)</label>
            <input id="pp-cta-txt" class="input" value="${ADM.esc(s.popup_cta_text || '')}" placeholder="VD: 🎁 Tham gia ngay / Mở kèo hot">
          </div>
          <div class="field" style="margin-bottom:0">
            <label class="field-label" for="pp-cta-link">Liên kết của nút hành động</label>
            <input id="pp-cta-link" class="input" value="${ADM.esc(s.popup_cta_link || '')}" placeholder="VD: /tasks hoặc https://t.me/...">
          </div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:4px">
          <button type="submit" class="btn btn-primary btn-lg">Lưu & Cập nhật Popup Realtime</button>
        </div>
      </form>

      <div class="panel sticky-panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Xem trước trực tiếp</h2>
            <div class="text-muted" style="font-size:.8125rem">Hiển thị giống thực tế khi thành viên truy cập website.</div>
          </div>
          <span id="pp-pv-badge" class="badge ${s.popup_enabled ? 'badge-ok' : 'badge-neutral'}">${s.popup_enabled ? 'Đang bật' : 'Đang tắt'}</span>
        </div>
        <div id="pp-preview" style="border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface)"></div>
      </div>
    </div>
  `;

  const editor = document.getElementById('pp-editor');
  let savedRange = null;

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const r0 = sel.getRangeAt(0);
      if (editor.contains(r0.commonAncestorContainer)) savedRange = r0.cloneRange();
    }
  };
  const restoreSelection = () => {
    editor.focus();
    if (!savedRange) return;
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange);
  };
  editor.addEventListener('keyup', saveSelection);
  editor.addEventListener('mouseup', saveSelection);
  editor.addEventListener('blur', saveSelection);

  const insertHtmlAtCursor = (htmlStr) => {
    restoreSelection();
    document.execCommand('insertHTML', false, htmlStr);
    saveSelection();
    renderPreview();
  };

  const getDraft = () => ({
    popup_enabled: document.getElementById('pp-en').checked,
    popup_frequency: document.getElementById('pp-freq').value,
    popup_audience: document.getElementById('pp-aud').value,
    popup_title: document.getElementById('pp-title').value.trim(),
    popup_image_url: document.getElementById('pp-img').value.trim(),
    popup_image_link: document.getElementById('pp-img-link').value.trim(),
    popup_content_html: ADM.sanitizeRichHtml(editor.innerHTML),
    popup_cta_text: document.getElementById('pp-cta-txt').value.trim(),
    popup_cta_link: document.getElementById('pp-cta-link').value.trim(),
  });

  const buildPopupCardHtml = (d, isLiveModal = false) => {
    const imgBlock = d.popup_image_url
      ? `<div class="entry-popup-media">${
          d.popup_image_link
            ? `<a href="${ADM.esc(d.popup_image_link)}" target="_blank" rel="noopener noreferrer"><img src="${ADM.esc(d.popup_image_url)}" alt="Ảnh thông báo"></a>`
            : `<img src="${ADM.esc(d.popup_image_url)}" alt="Ảnh thông báo">`
        }</div>`
      : '';
    const ctaBlock = d.popup_cta_text && d.popup_cta_link
      ? `<a href="${ADM.esc(d.popup_cta_link)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${ADM.esc(d.popup_cta_text)}</a>`
      : '';
    return `
      ${isLiveModal ? `<button type="button" class="entry-popup-close" id="pp-modal-close-x" aria-label="Đóng"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>` : ''}
      ${imgBlock}
      <div class="entry-popup-body">
        ${d.popup_title ? `<h3 class="entry-popup-title">${ADM.esc(d.popup_title)}</h3>` : ''}
        <div class="entry-popup-content">${d.popup_content_html || '<span class="text-muted">Chưa có nội dung Popup...</span>'}</div>
      </div>
      <div class="entry-popup-foot">
        <label style="display:flex;align-items:center;gap:6px;font-size:.8125rem;color:var(--muted)"><input type="checkbox" disabled> Ẩn trong hôm nay</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-secondary btn-sm" ${isLiveModal ? 'id="pp-modal-close-btn"' : 'disabled'}>Đóng</button>
          ${ctaBlock}
        </div>
      </div>
    `;
  };

  const renderPreview = () => {
    const d = getDraft();
    const badge = document.getElementById('pp-pv-badge');
    if (badge) {
      badge.className = `badge ${d.popup_enabled ? 'badge-ok' : 'badge-neutral'}`;
      badge.textContent = d.popup_enabled ? 'Đang bật' : 'Đang tắt';
    }
    const pv = document.getElementById('pp-preview');
    if (pv) pv.innerHTML = buildPopupCardHtml(d, false);
  };
  renderPreview();

  ['pp-en', 'pp-title', 'pp-img', 'pp-img-link', 'pp-cta-txt', 'pp-cta-link'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', renderPreview);
    document.getElementById(id)?.addEventListener('change', renderPreview);
  });
  editor.addEventListener('input', renderPreview);

  // Quick emoji insert for Title
  view.querySelectorAll('[data-title-em]').forEach((b) => b.addEventListener('click', () => {
    const inp = document.getElementById('pp-title');
    inp.value = (inp.value ? inp.value + ' ' : '') + b.dataset.titleEm;
    renderPreview();
  }));

  // Banner image / GIF uploader (preserves animated GIFs!)
  const ppImgFile = document.getElementById('pp-img-file');
  document.getElementById('pp-img-up').addEventListener('click', () => ppImgFile.click());
  ppImgFile.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const btn = document.getElementById('pp-img-up');
    btn.disabled = true;
    btn.textContent = 'Đang tải...';
    try {
      const url = await ADM.uploadMediaFile(f);
      document.getElementById('pp-img').value = url;
      renderPreview();
      ADM.toast('Đã tải ảnh/GIF lên thành công', 'success');
    } catch (err) { ADM.toast(err.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Tải Ảnh / GIF từ máy'; ppImgFile.value = ''; }
  });
  document.getElementById('pp-img-clr').addEventListener('click', () => {
    document.getElementById('pp-img').value = '';
    renderPreview();
  });

  // Toolbar commands
  const closeSubbars = (exceptId = '') => {
    ['pp-bar-link', 'pp-bar-media', 'pp-bar-emoji'].forEach((id) => {
      if (id !== exceptId) document.getElementById(id)?.classList.remove('open');
    });
  };

  view.querySelectorAll('#pp-tb [data-cmd]').forEach((b) => b.addEventListener('mousedown', (e) => {
    e.preventDefault();
    restoreSelection();
    document.execCommand(b.dataset.cmd, false, null);
    saveSelection();
    renderPreview();
  }));

  document.getElementById('pp-fsize').addEventListener('change', (e) => {
    const sz = e.target.value;
    if (!sz) return;
    restoreSelection();
    const sel = window.getSelection();
    const txt = sel ? sel.toString() : '';
    if (txt) {
      document.execCommand('insertHTML', false, `<span style="font-size:${sz}">${ADM.esc(txt)}</span>`);
    } else {
      document.execCommand('insertHTML', false, `<span style="font-size:${sz}">Văn bản cỡ ${sz}</span>`);
    }
    e.target.value = '';
    saveSelection();
    renderPreview();
  });

  view.querySelectorAll('#pp-tb [data-fg]').forEach((b) => b.addEventListener('mousedown', (e) => {
    e.preventDefault();
    restoreSelection();
    document.execCommand('foreColor', false, b.dataset.fg);
    saveSelection();
    renderPreview();
  }));
  document.getElementById('pp-fg-pick').addEventListener('input', (e) => {
    restoreSelection();
    document.execCommand('foreColor', false, e.target.value);
    saveSelection();
    renderPreview();
  });
  view.querySelectorAll('#pp-tb [data-bg]').forEach((b) => b.addEventListener('mousedown', (e) => {
    e.preventDefault();
    restoreSelection();
    document.execCommand('hiliteColor', false, b.dataset.bg);
    saveSelection();
    renderPreview();
  }));

  // Subbar: Link selected text
  document.getElementById('pp-tog-link').addEventListener('mousedown', (e) => {
    e.preventDefault();
    saveSelection();
    const bar = document.getElementById('pp-bar-link');
    const willOpen = !bar.classList.contains('open');
    closeSubbars('pp-bar-link');
    bar.classList.toggle('open', willOpen);
    if (willOpen) {
      const selTxt = savedRange ? savedRange.toString().trim() : '';
      document.getElementById('pp-lk-txt').value = selTxt;
      document.getElementById('pp-lk-url').focus();
    }
  });
  document.getElementById('pp-lk-apply').addEventListener('click', () => {
    const url = document.getElementById('pp-lk-url').value.trim();
    const txt = document.getElementById('pp-lk-txt').value.trim() || url;
    if (!url || (!url.startsWith('/') && !/^https?:\/\//i.test(url))) {
      return ADM.toast('Nhập liên kết hợp lệ bắt đầu bằng https:// hoặc /', 'error');
    }
    const isExt = /^https?:\/\//i.test(url);
    const aHtml = `<a href="${ADM.esc(url)}"${isExt ? ' target="_blank" rel="noopener noreferrer"' : ''} style="color:#1d63dc;text-decoration:underline;font-weight:600">${ADM.esc(txt)}</a>`;
    insertHtmlAtCursor(aHtml);
    document.getElementById('pp-bar-link').classList.remove('open');
    document.getElementById('pp-lk-url').value = '';
    document.getElementById('pp-lk-txt').value = '';
  });

  // Subbar: Insert inline Image / GIF
  document.getElementById('pp-tog-media').addEventListener('mousedown', (e) => {
    e.preventDefault();
    saveSelection();
    const bar = document.getElementById('pp-bar-media');
    const willOpen = !bar.classList.contains('open');
    closeSubbars('pp-bar-media');
    bar.classList.toggle('open', willOpen);
  });
  const mdFile = document.getElementById('pp-md-file');
  document.getElementById('pp-md-up').addEventListener('click', () => mdFile.click());
  mdFile.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const btn = document.getElementById('pp-md-up');
    btn.disabled = true; btn.textContent = 'Đang tải...';
    try {
      const url = await ADM.uploadMediaFile(f);
      document.getElementById('pp-md-url').value = url;
      ADM.toast('Đã tải ảnh/GIF — bấm "Chèn ảnh/GIF" để thêm vào bài', 'success');
    } catch (err) { ADM.toast(err.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Tải từ máy'; mdFile.value = ''; }
  });
  document.getElementById('pp-md-insert').addEventListener('click', () => {
    const src = document.getElementById('pp-md-url').value.trim();
    const link = document.getElementById('pp-md-link').value.trim();
    if (!src || (!src.startsWith('/api/media/') && !src.startsWith('/assets/') && !/^https?:\/\//i.test(src))) {
      return ADM.toast('Nhập URL ảnh/GIF hợp lệ hoặc tải ảnh từ máy', 'error');
    }
    const imgTag = `<img src="${ADM.esc(src)}" alt="Ảnh minh họa">`;
    const htmlStr = link && (link.startsWith('/') || /^https?:\/\//i.test(link))
      ? `<a href="${ADM.esc(link)}"${/^https?:\/\//i.test(link) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${imgTag}</a>`
      : imgTag;
    insertHtmlAtCursor(htmlStr);
    document.getElementById('pp-bar-media').classList.remove('open');
    document.getElementById('pp-md-url').value = '';
    document.getElementById('pp-md-link').value = '';
  });

  // Subbar: Emoji & Gift picker
  document.getElementById('pp-tog-emoji').addEventListener('mousedown', (e) => {
    e.preventDefault();
    saveSelection();
    const bar = document.getElementById('pp-bar-emoji');
    const willOpen = !bar.classList.contains('open');
    closeSubbars('pp-bar-emoji');
    bar.classList.toggle('open', willOpen);
  });
  view.querySelectorAll('[data-ins-em]').forEach((b) => b.addEventListener('mousedown', (e) => {
    e.preventDefault();
    insertHtmlAtCursor(b.dataset.insEm);
  }));

  // Save Top Announcement Bar
  document.getElementById('f-ann-top').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await ADM.api('/api/admin/settings', {
        method: 'POST',
        body: {
          announcement_enabled: document.getElementById('pt-en').checked,
          announcement_text: document.getElementById('pt-txt').value.trim(),
          announcement_link: document.getElementById('pt-link').value.trim(),
          bump_popup_version: false,
        },
      });
      ADM.toast(res.message, 'success');
    } catch (err) { ADM.toast(err.message, 'error'); }
  });

  // Save Popup Settings Realtime
  document.getElementById('f-popup').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await ADM.api('/api/admin/settings', { method: 'POST', body: getDraft() });
      ADM.toast('Đã lưu Popup và cập nhật tức thì tới toàn website', 'success');
      if (res.settings) renderPreview();
    } catch (err) { ADM.toast(err.message, 'error'); }
  });

  // Real Full-Screen Preview Button
  document.getElementById('pp-test-modal').addEventListener('click', () => {
    const d = getDraft();
    const root = document.getElementById('ox-modal-root');
    root.innerHTML = `<div class="entry-popup-backdrop" id="pp-live-bd"><div class="entry-popup-card">${buildPopupCardHtml(d, true)}</div></div>`;
    const close = () => { root.innerHTML = ''; };
    document.getElementById('pp-modal-close-x')?.addEventListener('click', close);
    document.getElementById('pp-modal-close-btn')?.addEventListener('click', close);
    document.getElementById('pp-live-bd')?.addEventListener('click', (ev) => { if (ev.target.id === 'pp-live-bd') close(); });
  });

  document.getElementById('pp-open-bcast').addEventListener('click', openBroadcastModal);
}

// 11. SYSTEM BUSINESS SETTINGS (MIN WITHDRAWAL, FEES, REFERRALS, RANKS, ANNOUNCEMENT!)
async function viewSettings(view) {
  const r = await ADM.api('/api/admin/settings');
  const s = r.settings || {};

  view.innerHTML = `
    <div class="page-head">
      <div><h1>Cài đặt quy tắc hệ thống</h1><p>Tùy chỉnh hạn mức rút tiền, phí giao dịch, thưởng giới thiệu, mốc thăng hạng và thông báo — áp dụng realtime ngay khi lưu.</p></div>
    </div>

    <form id="f-sys" style="display:flex;flex-direction:column;gap:16px">
      <div class="panel" style="border-color:var(--accent-border)">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Phí công đơn hàng & Lợi nhuận trung gian (Admin tự set)</h2>
            <div class="text-muted" style="font-size:.8125rem">Tự động khấu trừ phí dịch vụ trên công mỗi đơn để đảm bảo lợi nhuận cho sàn — cập nhật trực tiếp vào bảng tính công của thành viên.</div>
          </div>
          <span id="cs-of-badge" class="badge badge-accent mono">Phí hiện tại</span>
        </div>
        <div class="grid-3">
          <div class="field" style="margin-bottom:0">
            <label class="field-label" for="cs-ofp">Phí dịch vụ theo % công đơn</label>
            <div class="input-suffix-wrap"><input id="cs-ofp" class="input mono" type="number" min="0" max="80" step="0.5" value="${s.order_fee_percent ?? 10}"><span class="input-suffix">%</span></div>
          </div>
          <div class="field" style="margin-bottom:0">
            <label class="field-label" for="cs-off">Phí cố định cộng thêm / đơn</label>
            <div class="input-suffix-wrap"><input id="cs-off" class="input mono" type="number" min="0" step="1" value="${s.order_fee_fixed ?? 0}"><span class="input-suffix">VNĐ</span></div>
          </div>
          <div class="field" style="margin-bottom:0">
            <label class="field-label" for="cs-ofl">Tên hiển thị khoản phí</label>
            <input id="cs-ofl" class="input" value="${ADM.esc(s.order_fee_label || 'Phí dịch vụ & đối soát')}" placeholder="Phí dịch vụ & đối soát">
          </div>
        </div>
        <div style="margin-top:14px;padding:12px 14px;border-radius:8px;background:var(--accent-soft);border:1px solid var(--accent-border);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:.875rem">
            <span style="font-weight:700;color:var(--text)">Mô phỏng thử 1 đơn có công gộp:</span>
            <input id="cs-of-test" class="input mono" type="number" min="1000" step="1000" value="100000" style="width:130px;min-height:34px;padding:4px 10px">
          </div>
          <div id="cs-of-sim" class="mono" style="font-size:.875rem;font-weight:700"></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">Hạn mức & Chính sách rút tiền</h2></div>
          <div class="grid-2">
            <div class="field"><label class="field-label" for="cs-min">Rút tối thiểu (VNĐ)</label><div class="input-suffix-wrap"><input id="cs-min" class="input mono" type="number" min="1000" step="1" value="${s.min_withdrawal}"><span class="input-suffix">VNĐ</span></div></div>
            <div class="field"><label class="field-label" for="cs-max">Rút tối đa / lệnh (VNĐ)</label><div class="input-suffix-wrap"><input id="cs-max" class="input mono" type="number" min="10000" step="1" value="${s.max_withdrawal}"><span class="input-suffix">VNĐ</span></div></div>
          </div>
          <div class="grid-2">
            <div class="field"><label class="field-label" for="cs-fp">Phí rút theo (%)</label><div class="input-suffix-wrap"><input id="cs-fp" class="input mono" type="number" min="0" max="20" step="0.1" value="${s.withdrawal_fee_percent}"><span class="input-suffix">%</span></div></div>
            <div class="field"><label class="field-label" for="cs-ff">Phí cố định / lệnh (VNĐ)</label><div class="input-suffix-wrap"><input id="cs-ff" class="input mono" type="number" min="0" step="1" value="${s.withdrawal_fee_fixed}"><span class="input-suffix">VNĐ</span></div></div>
          </div>
          <div class="field"><label class="field-label" for="cs-note">Lịch chuyển khoản hiển thị cho thành viên</label><input id="cs-note" class="input" value="${ADM.esc(s.withdrawal_schedule_note)}"></div>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:.875rem"><input type="checkbox" id="cs-wden" ${s.withdrawals_enabled ? 'checked' : ''}> Cho phép thành viên tạo lệnh rút tiền</label>
        </div>

        <div class="panel">
          <div class="panel-head"><h2 class="panel-title">Hoa hồng giới thiệu & Cổng đăng ký</h2></div>
          <div class="grid-2">
            <div class="field"><label class="field-label" for="cs-rb">Thưởng kích hoạt đơn đầu (VNĐ)</label><div class="input-suffix-wrap"><input id="cs-rb" class="input mono" type="number" min="0" step="1" value="${s.referral_activation_bonus}"><span class="input-suffix">VNĐ</span></div></div>
            <div class="field"><label class="field-label" for="cs-rc">Tỷ lệ hoa hồng trọn đời (%)</label><div class="input-suffix-wrap"><input id="cs-rc" class="input mono" type="number" min="0" max="50" step="0.5" value="${s.referral_commission_percent}"><span class="input-suffix">%</span></div></div>
          </div>
          <div class="field"><label class="field-label" for="cs-name">Tên hiển thị hệ thống</label><input id="cs-name" class="input" value="${ADM.esc(s.site_name)}"></div>
          <div class="field"><label class="field-label" for="cs-ann">Nội dung thanh thông báo toàn trang (tùy chọn)</label><input id="cs-ann" class="input" value="${ADM.esc(s.announcement_text)}" placeholder="VD: Lịch đối soát hôm nay chốt lúc 20:00..."></div>
          <div class="field"><label class="field-label" for="cs-annlink">Liên kết khi bấm vào thanh thông báo (tùy chọn)</label><input id="cs-annlink" class="input" value="${ADM.esc(s.announcement_link || '')}" placeholder="VD: /tasks, /guide hoặc https://t.me/..."></div>
          <div style="display:flex;gap:18px;flex-wrap:wrap;font-size:.875rem;align-items:center;justify-content:space-between">
            <div style="display:flex;gap:16px;flex-wrap:wrap">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="cs-annen" ${s.announcement_enabled ? 'checked' : ''}> Hiện thanh thông báo</label>
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer"><input type="checkbox" id="cs-regen" ${s.registration_enabled ? 'checked' : ''}> Mở đăng ký mới</label>
            </div>
            <a href="/admin/popup" id="cs-go-popup" class="btn btn-soft btn-sm">Mở trình tạo Popup →</a>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h2 class="panel-title">Mốc tự động thăng hạng thành viên</h2></div>
        <div class="grid-3">
          <div style="padding:12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)">
            <strong style="display:block;margin-bottom:10px">Hạng Silver</strong>
            <div class="grid-2">
              <div class="field" style="margin-bottom:0"><label class="field-label" for="cs-so">Số đơn HT</label><input id="cs-so" class="input mono" type="number" min="1" value="${s.rank_silver_orders}"></div>
              <div class="field" style="margin-bottom:0"><label class="field-label" for="cs-sd">Số ngày</label><input id="cs-sd" class="input mono" type="number" min="1" value="${s.rank_silver_days}"></div>
            </div>
          </div>
          <div style="padding:12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)">
            <strong style="display:block;margin-bottom:10px">Hạng Gold</strong>
            <div class="grid-2">
              <div class="field" style="margin-bottom:0"><label class="field-label" for="cs-go">Số đơn HT</label><input id="cs-go" class="input mono" type="number" min="2" value="${s.rank_gold_orders}"></div>
              <div class="field" style="margin-bottom:0"><label class="field-label" for="cs-gd">Số ngày</label><input id="cs-gd" class="input mono" type="number" min="2" value="${s.rank_gold_days}"></div>
            </div>
          </div>
          <div style="padding:12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)">
            <strong style="display:block;margin-bottom:10px">Hạng Diamond</strong>
            <div class="grid-2">
              <div class="field" style="margin-bottom:0"><label class="field-label" for="cs-do">Số đơn HT</label><input id="cs-do" class="input mono" type="number" min="3" value="${s.rank_diamond_orders}"></div>
              <div class="field" style="margin-bottom:0"><label class="field-label" for="cs-dd">Số ngày</label><input id="cs-dd" class="input mono" type="number" min="3" value="${s.rank_diamond_days}"></div>
            </div>
          </div>
        </div>
      </div>

      <div><button type="submit" class="btn btn-primary btn-lg">Lưu toàn bộ cài đặt hệ thống</button></div>
    </form>

    <div class="panel" id="db-guard-panel" style="margin-top:20px;border-color:var(--ok-border, var(--line))">
      <div class="panel-head">
        <div>
          <h2 class="panel-title">Bảo vệ, Sao lưu & Di chuyển Cơ sở dữ liệu</h2>
          <div class="text-muted" style="font-size:.8125rem">Hệ thống tự động tạo bản sao lưu định kỳ mỗi 30 phút trong PostgreSQL Cloud để chống mất dữ liệu khi Redeploy hoặc thao tác nhầm.</div>
        </div>
        <span id="db-status-badge" class="badge badge-neutral">Đang kiểm tra DB...</span>
      </div>

      <div id="db-stats-row" class="grid-3" style="margin-bottom:14px"></div>

      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
        <button type="button" id="db-btn-snap" class="btn btn-primary btn-sm">Tạo bản sao lưu ngay</button>
        <a href="/api/admin/db/export" id="db-btn-export" class="btn btn-secondary btn-sm" download>Tải file Backup (.json)</a>
        <input type="file" id="db-import-file" accept=".json,application/json" style="display:none">
        <button type="button" id="db-btn-import" class="btn btn-soft btn-sm">Khôi phục từ file (.json)</button>
      </div>

      <div style="margin-bottom:16px">
        <div style="font-size:.8125rem;font-weight:700;margin-bottom:8px;color:var(--text)">Các điểm sao lưu tự động trên Cloud (Khôi phục 1 chạm)</div>
        <div id="db-snap-list" class="text-muted" style="font-size:.85rem">Đang tải danh sách sao lưu...</div>
      </div>

      <div style="padding:14px;border-radius:10px;background:var(--surface-subtle);border:1px solid var(--line)">
        <div style="font-size:.875rem;font-weight:700;margin-bottom:4px">Di chuyển toàn bộ dữ liệu từ PostgreSQL cũ (VD: Neon → Supabase)</div>
        <div class="text-muted" style="font-size:.8125rem;margin-bottom:10px">Khi Neon hết giới hạn quota đầu tháng (hoặc tạm mở khóa), dán chuỗi <code>postgresql://...</code> cũ vào đây để kéo 100% thành viên, số dư, đơn nộp, ảnh & cấu hình sang DB hiện tại. Hệ thống tự lưu bản dự phòng trước khi ghi đè.</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <input id="db-mig-url" class="input mono" type="password" autocomplete="off" placeholder="postgresql://user:pass@host/db?sslmode=require" style="flex:1;min-width:220px">
          <button type="button" id="db-btn-mig" class="btn btn-secondary btn-sm">Kéo dữ liệu từ DB cũ</button>
        </div>
      </div>
    </div>
  `;

  const paintOrderFeeSim = () => {
    const pct = Math.max(0, Math.min(80, Number(document.getElementById('cs-ofp')?.value || 0)));
    const fix = Math.max(0, Math.round(Number(document.getElementById('cs-off')?.value || 0)));
    const gross = Math.max(0, Math.round(Number(document.getElementById('cs-of-test')?.value || 100000)));
    const fee = gross > 0 ? Math.min(gross, Math.round(gross * (pct / 100)) + fix) : 0;
    const net = gross - fee;
    const sim = document.getElementById('cs-of-sim');
    if (sim) {
      sim.innerHTML = `<span class="text-ok">User nhận: ${ADM.vnd(net)}</span>  |  <span class="text-accent">Admin lời: +${ADM.vnd(fee)}</span>`;
    }
    const bd = document.getElementById('cs-of-badge');
    if (bd) bd.textContent = pct === 0 && fix === 0 ? 'Miễn phí (0 ₫)' : `${pct}%${fix > 0 ? ' + ' + ADM.vnd(fix) : ''} / đơn`;
  };
  ['cs-ofp', 'cs-off', 'cs-of-test'].forEach((id) => document.getElementById(id)?.addEventListener('input', paintOrderFeeSim));
  paintOrderFeeSim();

  document.getElementById('cs-go-popup')?.addEventListener('click', (e) => {
    e.preventDefault();
    goSection('popup', true);
  });

  async function loadDbStatusPanel() {
    const badge = document.getElementById('db-status-badge');
    const stats = document.getElementById('db-stats-row');
    const list = document.getElementById('db-snap-list');
    if (!badge || !stats || !list) return;
    try {
      const d = await ADM.api('/api/admin/db/status');
      badge.textContent = d.persistent ? `${d.provider} (An toàn — Không mất khi Redeploy)` : `${d.provider} — CẢNH BÁO TẠM THỜI`;
      badge.className = `badge ${d.persistent ? 'badge-ok' : 'badge-err'}`;
      const c = d.counts || {};
      stats.innerHTML = `
        <div style="padding:10px 12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)">
          <div class="text-muted" style="font-size:.75rem">Dữ liệu hiện có</div>
          <div class="mono" style="font-weight:700;font-size:.92rem;margin-top:2px">${c.users || 0} user • ${c.submissions || 0} đơn • ${c.withdrawals || 0} rút</div>
        </div>
        <div style="padding:10px 12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)">
          <div class="text-muted" style="font-size:.75rem">Ảnh/GIF & Dung lượng state</div>
          <div class="mono" style="font-weight:700;font-size:.92rem;margin-top:2px">${c.media || 0} file • ~${d.state_kb || 0} KB</div>
        </div>
        <div style="padding:10px 12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line)">
          <div class="text-muted" style="font-size:.75rem">Nguồn kết nối đang dùng</div>
          <div class="mono" style="font-weight:700;font-size:.92rem;margin-top:2px">${ADM.esc(d.env_source || 'none')} • ${(d.backups || []).length} snapshot</div>
        </div>
      `;
      const snaps = d.backups || [];
      if (snaps.length === 0) {
        list.innerHTML = '<div style="padding:10px 12px;border-radius:8px;background:var(--surface-subtle);border:1px dashed var(--line)">Chưa có bản sao lưu nào — bấm <strong>Tạo bản sao lưu ngay</strong> ở trên hoặc đợi hệ thống tự chụp sau khi có thay đổi.</div>';
      } else {
        list.innerHTML = `<div class="table-wrap"><table class="table"><thead><tr><th>#</th><th>Loại</th><th>Dữ liệu</th><th>Thời gian</th><th></th></tr></thead><tbody>${
          snaps.slice(0, 10).map((b) => {
            const dt = b.created_at ? new Date(b.created_at).toLocaleString('vi-VN') : '';
            const lbl = b.label === 'auto' ? '<span class="badge badge-neutral">Tự động</span>' : `<span class="badge badge-accent">${ADM.esc(b.label)}</span>`;
            return `<tr><td class="mono">#${b.id}</td><td>${lbl}</td><td class="mono">${b.users_count} user • ${b.submissions_count} đơn • ${b.tasks_count} kèo</td><td style="font-size:.8rem;color:var(--muted)">${ADM.esc(dt)}</td><td style="text-align:right"><button type="button" class="btn btn-secondary btn-sm" data-restore-snap="${b.id}">Khôi phục</button></td></tr>`;
          }).join('')
        }</tbody></table></div>`;
        list.querySelectorAll('[data-restore-snap]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const sid = btn.dataset.restoreSnap;
            if (!confirm(`Khôi phục toàn bộ dữ liệu về bản sao lưu #${sid}? Hệ thống sẽ tự chụp bản hiện tại trước khi khôi phục.`)) return;
            try {
              btn.disabled = true;
              const res = await ADM.api(`/api/admin/db/restore-snapshot/${sid}`, { method: 'POST' });
              ADM.toast(res.message, 'success');
              refreshOverviewBadges();
              loadDbStatusPanel();
            } catch (err) { ADM.toast(err.message, 'error'); btn.disabled = false; }
          });
        });
      }
    } catch (err) {
      badge.textContent = 'Lỗi kiểm tra DB';
      badge.className = 'badge badge-err';
      list.textContent = err.message || 'Không tải được trạng thái DB';
    }
  }
  loadDbStatusPanel();

  document.getElementById('db-btn-snap')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const res = await ADM.api('/api/admin/db/snapshot', { method: 'POST', body: { label: 'manual' } });
      ADM.toast(res.message, 'success');
      loadDbStatusPanel();
    } catch (err) { ADM.toast(err.message, 'error'); }
    finally { btn.disabled = false; }
  });

  document.getElementById('db-btn-import')?.addEventListener('click', () => {
    document.getElementById('db-import-file')?.click();
  });
  document.getElementById('db-import-file')?.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (!confirm(`Khôi phục toàn bộ database từ file "${f.name}"? Bản hiện tại sẽ được tự sao lưu trước.`)) return;
    try {
      const text = await f.text();
      const parsed = JSON.parse(text);
      const res = await ADM.api('/api/admin/db/import', { method: 'POST', body: { bundle: parsed } });
      ADM.toast(res.message, 'success');
      refreshOverviewBadges();
      loadDbStatusPanel();
    } catch (err) { ADM.toast(err.message || 'File backup không hợp lệ', 'error'); }
  });

  document.getElementById('db-btn-mig')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const inp = document.getElementById('db-mig-url');
    const url = (inp?.value || '').trim();
    if (!url) { ADM.toast('Hãy dán chuỗi postgresql:// của DB cũ trước', 'warning'); return; }
    if (!confirm('Kéo toàn bộ dữ liệu từ DB cũ sang DB hiện tại? Bản hiện tại sẽ được tự sao lưu trước khi ghi đè.')) return;
    btn.disabled = true;
    try {
      const res = await ADM.api('/api/admin/db/migrate', { method: 'POST', body: { source_url: url } });
      if (inp) inp.value = '';
      ADM.toast(res.message, 'success');
      refreshOverviewBadges();
      loadDbStatusPanel();
    } catch (err) { ADM.toast(err.message, 'error'); }
    finally { btn.disabled = false; }
  });

  document.getElementById('f-sys').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await ADM.api('/api/admin/settings', {
        method: 'POST',
        body: {
          site_name: document.getElementById('cs-name').value.trim(),
          order_fee_percent: Number(document.getElementById('cs-ofp').value),
          order_fee_fixed: Number(document.getElementById('cs-off').value),
          order_fee_label: document.getElementById('cs-ofl').value.trim(),
          min_withdrawal: Number(document.getElementById('cs-min').value),
          max_withdrawal: Number(document.getElementById('cs-max').value),
          withdrawal_fee_percent: Number(document.getElementById('cs-fp').value),
          withdrawal_fee_fixed: Number(document.getElementById('cs-ff').value),
          withdrawal_schedule_note: document.getElementById('cs-note').value.trim(),
          withdrawals_enabled: document.getElementById('cs-wden').checked,
          referral_activation_bonus: Number(document.getElementById('cs-rb').value),
          referral_commission_percent: Number(document.getElementById('cs-rc').value),
          announcement_text: document.getElementById('cs-ann').value.trim(),
          announcement_link: document.getElementById('cs-annlink').value.trim(),
          announcement_enabled: document.getElementById('cs-annen').checked,
          registration_enabled: document.getElementById('cs-regen').checked,
          rank_silver_orders: Number(document.getElementById('cs-so').value),
          rank_silver_days: Number(document.getElementById('cs-sd').value),
          rank_gold_orders: Number(document.getElementById('cs-go').value),
          rank_gold_days: Number(document.getElementById('cs-gd').value),
          rank_diamond_orders: Number(document.getElementById('cs-do').value),
          rank_diamond_days: Number(document.getElementById('cs-dd').value),
        },
      });
      ADM.toast(res.message, 'success');
    } catch (err) { ADM.toast(err.message, 'error'); }
  });
}

function openCreateTaskModal() {
  ADM.showModal('Tạo nhiệm vụ mới', `
    <form id="mf-nt">
      <div class="grid-2"><div class="field"><label class="field-label">Tiêu đề</label><input class="input" name="title" required></div><div class="field"><label class="field-label">Sàn TMĐT</label><select class="select" name="platform"><option value="tiktok">TikTok Shop</option><option value="shopee">Shopee</option><option value="lazada">Lazada</option><option value="tiki">Tiki</option></select></div></div>
      <div class="grid-3"><div class="field"><label class="field-label">Giá chốt (VNĐ)</label><input class="input mono" type="number" name="effective_target_price" required></div><div class="field"><label class="field-label">Công tối thiểu</label><input class="input mono" type="number" name="earning_min" value="40000"></div><div class="field"><label class="field-label">Công tối đa</label><input class="input mono" type="number" name="earning_max" value="90000"></div></div>
      <div class="grid-2"><div class="field"><label class="field-label">Link sản phẩm</label><input class="input" name="product_link"></div><div class="field"><label class="field-label">Số lượng</label><input class="input mono" type="number" name="quantity" value="1"></div></div>
      <div class="grid-2"><div class="field"><label class="field-label">Kí hiệu kho</label><input class="input" name="address_name" placeholder="Kí hiệu OX"></div><div class="field"><label class="field-label">Giới hạn slot</label><input class="input mono" type="number" name="max_submissions" value="20"></div></div>
      <div class="field"><label class="field-label">Địa chỉ kho</label><input class="input" name="address_detail"></div>
      <div class="field"><label class="field-label">Hướng dẫn đặt đơn</label><textarea class="textarea" name="description"></textarea></div>
      <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="ADM.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Đăng nhiệm vụ</button></div>
    </form>
  `, true);
  document.getElementById('mf-nt').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await ADM.api('/api/admin/tasks', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) });
      ADM.closeModal(); ADM.toast(r.message, 'success');
      refreshOverviewBadges();
      if (ADM.section === 'tasks' || ADM.section === 'overview') renderActiveSection();
    } catch (err) { ADM.toast(err.message, 'error'); }
  });
}

function openBroadcastModal() {
  ADM.showModal('Phát thông báo toàn sàn (có gắn link)', `
    <form id="mf-bc">
      <div class="field"><label class="field-label" for="bc-t">Tiêu đề *</label><input id="bc-t" class="input" name="title" required placeholder="VD: 🎁 Kèo mới công cao vừa mở!"></div>
      <div class="field"><label class="field-label" for="bc-b">Nội dung thông báo *</label><textarea id="bc-b" class="textarea" name="body" required placeholder="Nhập nội dung thông báo gửi tới toàn bộ thành viên..."></textarea></div>
      <div class="field">
        <label class="field-label" for="bc-l">Liên kết khi click vào thông báo (tùy chọn)</label>
        <input id="bc-l" class="input" name="link" placeholder="VD: /tasks, /guide hoặc https://t.me/...">
        <div class="field-hint">Hỗ trợ đường dẫn nội bộ (<code>/tasks</code>, <code>/withdrawals</code>) hoặc liên kết ngoài (<code>https://...</code>).</div>
      </div>
      <label style="display:flex;align-items:center;gap:8px;font-size:.875rem;margin-bottom:16px;cursor:pointer"><input type="checkbox" id="bc-tg" checked> Đồng thời gửi lên Group Telegram (kèm nút mở liên kết)</label>
      <div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn btn-secondary" onclick="ADM.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Gửi thông báo</button></div>
    </form>
  `);
  document.getElementById('mf-bc').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    body.also_telegram_group = document.getElementById('bc-tg').checked;
    try { const r = await ADM.api('/api/admin/notifications/broadcast', { method: 'POST', body }); ADM.closeModal(); ADM.toast(r.message, 'success'); }
    catch (err) { ADM.toast(err.message, 'error'); }
  });
}

async function openSendTelegramModal(preselectUserId = null) {
  let users = Array.isArray(ADM.cachedUsers) && ADM.cachedUsers.length ? ADM.cachedUsers : [];
  if (!users.length) {
    try {
      const r = await ADM.api('/api/admin/users');
      users = r.users || [];
      ADM.cachedUsers = users;
    } catch {}
  }
  const verifiedUsers = users.filter((u) => u.telegram_verified && u.has_telegram_chat);
  const initTarget = preselectUserId ? 'user' : 'all';

  ADM.showModal('Gửi tin nhắn riêng qua Bot Telegram', `
    <form id="mf-tgdm">
      <div class="field">
        <label class="field-label" for="tdm-mode">Đối tượng nhận tin</label>
        <select id="tdm-mode" class="select">
          <option value="all" ${initTarget === 'all' ? 'selected' : ''}>Tất cả thành viên đã xác thực Telegram (${verifiedUsers.length} người)</option>
          <option value="user" ${initTarget === 'user' ? 'selected' : ''}>Gửi riêng tới 1 thành viên cụ thể</option>
        </select>
      </div>
      <div class="field" id="tdm-uwrap" style="display:${initTarget === 'user' ? 'block' : 'none'}">
        <label class="field-label" for="tdm-uid">Chọn thành viên đã xác thực Telegram</label>
        <select id="tdm-uid" class="select">
          ${verifiedUsers.length
            ? verifiedUsers.map((u) => `<option value="${u.id}" ${Number(preselectUserId) === Number(u.id) ? 'selected' : ''}>@${ADM.esc(u.username)} ${u.telegram_username ? '(TG: @' + ADM.esc(u.telegram_username) + ')' : ''}</option>`).join('')
            : '<option value="">Chưa có thành viên nào xác thực Telegram</option>'}
        </select>
      </div>
      <div class="field"><label class="field-label" for="tdm-title">Tiêu đề (tùy chọn)</label><input id="tdm-title" class="input" placeholder="VD: Thông báo quan trọng từ Admin OrderX"></div>
      <div class="field"><label class="field-label" for="tdm-msg">Nội dung tin nhắn *</label><textarea id="tdm-msg" class="textarea" required placeholder="Nhập nội dung gửi trực tiếp qua Bot Telegram tới thành viên..."></textarea></div>
      <div class="field"><label class="field-label" for="tdm-link">Liên kết nút bấm đính kèm (tùy chọn)</label><input id="tdm-link" class="input" placeholder="VD: /tasks, /withdrawals hoặc https://..."></div>
      <label style="display:flex;align-items:center;gap:8px;font-size:.875rem;margin-bottom:16px;cursor:pointer"><input type="checkbox" id="tdm-web" checked> Đồng thời gửi thông báo chuông trên website</label>
      <div style="display:flex;justify-content:flex-end;gap:8px">
        <button type="button" class="btn btn-secondary" onclick="ADM.closeModal()">Hủy</button>
        <button type="submit" id="tdm-sub" class="btn btn-primary">Gửi qua Bot Telegram</button>
      </div>
    </form>
  `);

  document.getElementById('tdm-mode').addEventListener('change', (e) => {
    document.getElementById('tdm-uwrap').style.display = e.target.value === 'user' ? 'block' : 'none';
  });

  document.getElementById('mf-tgdm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const target = document.getElementById('tdm-mode').value;
    const uid = Number(document.getElementById('tdm-uid')?.value || 0);
    if (target === 'user' && !uid) {
      ADM.toast('Chưa chọn thành viên đã xác thực Telegram', 'warning');
      return;
    }
    const btn = document.getElementById('tdm-sub');
    btn.disabled = true;
    btn.textContent = 'Đang gửi...';
    try {
      const r = await ADM.api('/api/admin/telegram/send-user', {
        method: 'POST',
        body: {
          target,
          user_id: target === 'user' ? uid : null,
          title: document.getElementById('tdm-title').value.trim(),
          message: document.getElementById('tdm-msg').value.trim(),
          link: document.getElementById('tdm-link').value.trim(),
          also_web_notification: document.getElementById('tdm-web').checked,
        },
      });
      ADM.closeModal();
      ADM.toast(r.message, r.ok ? 'success' : 'warning');
    } catch (err) {
      ADM.toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Gửi qua Bot Telegram';
    }
  });
}

function startAdminRealtime(initialEventId = 0) {
  ADM.rt?.stop();
  ADM.rt = new RealtimeClient({
    onStatus({ status, transport }) {
      const dot = document.getElementById('adm-rt-dot');
      const txt = document.getElementById('adm-rt-txt');
      if (!dot || !txt) return;
      dot.classList.remove('warn', 'err');
      if (status === 'connected') txt.textContent = transport === 'ws' ? 'WebSocket Live' : 'Realtime Stream';
      else { dot.classList.add('warn'); txt.textContent = 'Đang kết nối lại...'; }
    },
    onEvent(evt) {
      refreshOverviewBadges();
      if (evt.type === 'chat_message') {
        const msg = evt.payload?.message_item;
        if (ADM.section === 'support') {
          if (ADM.activeRoom && Number(evt.payload?.room_id) === Number(ADM.activeRoom)) {
            appendSupportBubble(msg);
          }
          loadSupportRooms();
        } else {
          ADM.toast(`Tin nhắn mới từ @${msg?.sender_username || 'thành viên'}`, 'info');
        }
      } else if (evt.type === 'admin_refresh') {
        const ent = evt.payload?.entity;
        if (ADM.section === 'overview' || ADM.section === ent) renderActiveSection();
      } else if (evt.type === 'task_added' || evt.type === 'task_updated' || evt.type === 'task_closed') {
        if (ADM.section === 'tasks' || ADM.section === 'overview') renderActiveSection();
      }
    },
  });
  ADM.rt.start(initialEventId);
}

async function bootWorkspace(initialEventId = 0) {
  renderShell();
  startAdminRealtime(initialEventId);
  goSection(sectionFromPath(window.location.pathname), false);
}

window.addEventListener('popstate', () => {
  if (ADM.user?.role === 'admin') goSection(sectionFromPath(window.location.pathname), false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { ADM.closeModal(); document.getElementById('ox-lightbox')?.classList.remove('open'); }
});

(async () => {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (res.ok) {
      const data = await res.json();
      if (data.user?.role === 'admin') {
        ADM.user = data.user;
        return bootWorkspace(data.latest_event_id || 0);
      }
    }
  } catch {}
  renderAdminLogin();
})();
