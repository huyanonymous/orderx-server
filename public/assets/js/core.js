// OrderX v4 Core SPA Runtime — Instant Tab Cache + Live WebSocket/SSE Push + Clean pro-web-ui Shell
import { RealtimeClient } from './realtime.js';

export const ICONS = {
  orderx: (s = 32) => `<svg width="${s}" height="${s}" viewBox="0 0 40 40" fill="none" aria-hidden="true"><rect width="40" height="40" rx="10" fill="#1D63DC"/><path d="M13 13L27 27M27 13L13 27" stroke="#FFF" stroke-width="3.4" stroke-linecap="round"/><circle cx="20" cy="20" r="3" fill="#FFF"/></svg>`,
  shopee: (s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#EE4D2D"/><path d="M8.5 8.5V7.5C8.5 5.57 10.07 4 12 4C13.93 4 15.5 5.57 15.5 7.5V8.5" stroke="#FFF" stroke-width="1.8" stroke-linecap="round"/><rect x="5.5" y="8" width="13" height="11.5" rx="2" fill="#FFF" fill-opacity="0.16" stroke="#FFF" stroke-width="1.6"/><path d="M14.2 11.4C13.6 10.9 12.8 10.7 12 10.8C10.9 10.9 10.2 11.5 10.2 12.3C10.2 13.1 10.9 13.4 12.1 13.7C13.3 14 14.3 14.5 14.3 15.6C14.3 16.7 13.2 17.4 11.8 17.4C10.8 17.4 10 17 9.5 16.4" stroke="#FFF" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  tiktok: (s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#0F1C2E"/><path d="M14.8 6.45C15.5 7.55 16.6 8.35 17.85 8.55V10.85C16.65 10.75 15.55 10.35 14.8 9.65V14.55C14.8 17.1 12.7 19 10.1 18.8C7.9 18.6 6.3 16.75 6.5 14.45C6.7 12.25 8.5 10.65 10.8 10.75V13.05C9.8 12.95 8.9 13.65 8.8 14.65C8.7 15.65 9.5 16.55 10.5 16.55C11.6 16.55 12.4 15.75 12.4 14.55V5.75H14.8V6.45Z" fill="#FFF"/></svg>`,
  lazada: (s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#1D63DC"/><path d="M12 18.2L6.4 13.3C5.3 12.3 5.2 10.6 6.2 9.4C7.2 8.2 9 8.1 10.2 9.1L12 10.6L13.8 9.1C15 8.1 16.8 8.2 17.8 9.4C18.8 10.6 18.7 12.3 17.6 13.3L12 18.2Z" fill="#FFF"/></svg>`,
  tiki: (s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#0B74E5"/><path d="M6.5 9.2H17.5M12 9.2V16.8" stroke="#FFF" stroke-width="2.2" stroke-linecap="round"/><circle cx="8.2" cy="14.5" r="1.4" fill="#BAE6FD"/><circle cx="15.8" cy="14.5" r="1.4" fill="#BAE6FD"/></svg>`,
  telegram: (s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#229ED9"/><path d="M16.9 7.8L15 16.8C14.85 17.45 14.48 17.6 13.95 17.28L11.05 15.14L9.65 16.49C9.5 16.64 9.37 16.77 9.07 16.77L9.28 13.82L14.65 8.97C14.88 8.76 14.6 8.65 14.29 8.85L7.65 13.03L4.8 12.14C4.18 11.95 4.17 11.52 4.93 11.22L16.05 6.94C16.57 6.75 17.02 7.06 16.9 7.8Z" fill="#FFF"/></svg>`,
  zalo: (s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#0068FF"/><path d="M6.2 8.3H12.2L6.5 15.7H12.5" stroke="#FFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16.5" cy="13.5" r="2.3" stroke="#FFF" stroke-width="1.8"/></svg>`,
  eye: (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
};

export const OX = {
  user: null,
  community: {},
  settings: {
    site_name: 'OrderX',
    min_withdrawal: 20001,
    max_withdrawal: 50000000,
    withdrawal_fee_percent: 0,
    withdrawal_fee_fixed: 0,
    withdrawals_enabled: true,
    withdrawal_schedule_note: 'Đối soát và chuyển khoản vào cuối mỗi ngày (18:00 – 22:00)',
    referral_activation_bonus: 10000,
    referral_commission_percent: 5,
    registration_enabled: true,
    announcement_enabled: false,
    announcement_text: '',
  },
  banks: [],
  ranks: {},
  // Client-side instant cache (0ms tab switching — updated live by WS/SSE push!)
  cache: {
    tasks: null,
    history: null,
    finances: null,
    referrals: null,
  },
  rt: null,
  rtStatus: { status: 'connecting', transport: 'sse' },
  latestEventId: 0,
  unreadNotif: 0,
  unreadSupport: 0,
  shellMounted: false,
  cleanupFns: [],
  navigateFn: null,

  esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  },

  vnd(v) {
    return Math.round(Number(v || 0)).toLocaleString('vi-VN') + '\u00a0₫';
  },

  platformLabel(p) {
    return { tiktok: 'TikTok Shop', shopee: 'Shopee', lazada: 'Lazada', tiki: 'Tiki' }[(p || '').toLowerCase()] || 'TMĐT';
  },

  platformBadge(p) {
    const k = (p || 'tiktok').toLowerCase();
    const fn = ICONS[k] || ICONS.tiktok;
    return `<span class="platform-pill">${fn(15)}<span>${this.esc(this.platformLabel(k))}</span></span>`;
  },

  toast(msg, type = 'info') {
    const stack = document.getElementById('ox-toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast-item ${type}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 180ms ease-out';
      setTimeout(() => el.remove(), 200);
    }, 3400);
  },

  async api(url, opts = {}) {
    const method = (opts.method || 'GET').toUpperCase();
    const headers = Object.assign({}, opts.headers || {});
    let body = opts.body;
    if (body && typeof body === 'object' && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const res = await fetch(url, { method, headers, body, credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && !window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
        this.user = null;
        this.shellMounted = false;
        this.stopRealtime();
        this.go('/login');
      }
      throw new Error(data.error || data.message || `Lỗi máy chủ (${res.status})`);
    }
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
      <div class="modal-backdrop" id="ox-active-modal">
        <div class="modal-dialog ${wide ? 'wide' : ''}">
          <div class="panel-head" style="margin-bottom:14px">
            <h3 class="panel-title">${this.esc(title)}</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="ox-modal-close" aria-label="Đóng">✕</button>
          </div>
          ${bodyHtml}
        </div>
      </div>
    `;
    const bd = document.getElementById('ox-active-modal');
    document.getElementById('ox-modal-close')?.addEventListener('click', () => this.closeModal());
    bd?.addEventListener('click', (e) => { if (e.target === bd) this.closeModal(); });
  },

  closeModal() {
    const root = document.getElementById('ox-modal-root');
    if (root) root.innerHTML = '';
  },

  async fileToCompressedDataUrl(file, maxDim = 1100, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Không đọc được tệp ảnh'));
      reader.readAsDataURL(file);
    });
  },

  onCleanup(fn) { this.cleanupFns.push(fn); },
  runCleanups() {
    while (this.cleanupFns.length) {
      try { this.cleanupFns.pop()(); } catch {}
    }
  },

  go(path) {
    if (this.navigateFn) this.navigateFn(path);
    else window.location.href = path;
  },

  renderGuestShell(innerHtml) {
    this.shellMounted = false;
    const u = this.user;
    const ann = this.settings?.announcement_enabled && this.settings?.announcement_text
      ? `<div class="announcement-bar">${this.esc(this.settings.announcement_text)}</div>` : '';
    return `
      ${ann}
      <header class="guest-header">
        <div class="guest-header-inner">
          <a href="/" data-link class="brand">${ICONS.orderx(30)}<span>${this.esc(this.settings?.site_name || 'OrderX')}</span></a>
          <nav class="guest-nav" aria-label="Điều hướng chính">
            <a href="/#nen-tang">Sàn hỗ trợ</a>
            <a href="/#quy-trinh">Quy trình đặt đơn</a>
            <a href="/guide" data-link>Hướng dẫn chi tiết</a>
            <a href="/#faq">Câu hỏi thường gặp</a>
          </nav>
          <div style="display:flex;align-items:center;gap:8px">
            ${u
              ? `<a href="${u.role === 'admin' ? '/admin' : '/tasks'}" ${u.role === 'admin' ? '' : 'data-link'} class="btn btn-primary btn-sm">Mở bàn làm việc</a>`
              : `<a href="/login" data-link class="btn btn-secondary btn-sm">Đăng nhập</a>
                 <a href="/register" data-link class="btn btn-primary btn-sm">Tạo tài khoản</a>`}
          </div>
        </div>
      </header>
      <main>${innerHtml}</main>
    `;
  },

  // Mount persistent User App Shell ONCE — switching tabs swaps ONLY #ox-page-body with ZERO shell flicker!
  mountAppShell(root, activeNav, innerHtml) {
    const u = this.user || {};
    const c = this.community || {};
    const isAdmin = u.role === 'admin';

    if (!this.shellMounted || !document.getElementById('ox-page-body')) {
      const initial = String(u.username || 'U').slice(0, 1).toUpperCase();
      const tgUrl = (c.telegram_bot_url || '').trim();
      const zaloUrl = (c.zalo_group_url || '').trim();
      const hasTg = tgUrl && tgUrl !== 'https://t.me';
      const hasZalo = zaloUrl && zaloUrl !== 'https://zalo.me';

      root.innerHTML = `
        <div id="ox-ann-slot"></div>
        <div id="sidebar-overlay" class="sidebar-overlay"></div>
        <div class="app-shell">
          <aside id="app-sidebar" class="app-sidebar" aria-label="Menu điều hướng">
            <div class="sidebar-top">
              <a href="/tasks" data-link class="brand">${ICONS.orderx(30)}<span id="ox-site-name">${this.esc(this.settings?.site_name || 'OrderX')}</span></a>
            </div>
            <nav class="sidebar-nav">
              <div class="nav-group-label">Công việc</div>
              <a href="/tasks" data-link data-nav="tasks" class="nav-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                <span>Danh sách nhiệm vụ</span>
              </a>
              <a href="/history" data-link data-nav="history" class="nav-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                <span>Đơn đã thực hiện</span>
              </a>
              <a href="/guide" data-link data-nav="guide" class="nav-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                <span>Hướng dẫn đặt đơn</span>
              </a>

              <div class="nav-group-label">Tài chính & Nhóm</div>
              <a href="/withdrawals" data-link data-nav="withdrawals" class="nav-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                <span>Ví & Rút tiền</span>
              </a>
              <a href="/referrals" data-link data-nav="referrals" class="nav-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                <span>Hoa hồng giới thiệu</span>
              </a>

              <div class="nav-group-label">Tài khoản</div>
              <a href="/support" data-link data-nav="support" class="nav-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                <span>Hỗ trợ trực tuyến</span>
                <span id="nav-support-badge" class="nav-count" style="display:none">0</span>
              </a>
              <a href="/profile" data-link data-nav="profile" class="nav-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                <span>Hồ sơ & Ngân hàng</span>
              </a>

              ${isAdmin ? `
                <div class="nav-group-label">Quản trị</div>
                <a href="/admin" class="nav-item">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
                  <span>Mở Admin Panel ↗</span>
                </a>
              ` : ''}

              ${hasTg ? `
                <div style="margin-top:auto;padding:12px;border-radius:8px;background:var(--surface-subtle);border:1px solid var(--line);font-size:.8125rem">
                  <div style="display:flex;align-items:center;gap:6px;font-weight:700;margin-bottom:4px">${ICONS.telegram(16)}<span>Nhóm báo kèo</span></div>
                  <div class="text-secondary" style="font-size:.75rem;margin-bottom:8px">Nhận thông báo kèo mới trực tiếp trên Telegram.</div>
                  <a href="${this.esc(tgUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm" style="width:100%">Tham gia nhóm</a>
                </div>
              ` : ''}
            </nav>

            <div class="sidebar-foot">
              <a href="/profile" data-link class="user-chip">
                <div class="avatar">${this.esc(initial)}</div>
                <div style="min-width:0;flex:1">
                  <div style="font-weight:700;font-size:.875rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this.esc(u.username)}</div>
                  <div id="ox-user-rank-lbl" style="font-size:.72rem;color:var(--accent);font-weight:500">${this.esc((this.ranks[u.rank]?.label) || u.rank || 'Thành viên')}</div>
                </div>
              </a>
              <button type="button" id="ox-logout-btn" class="btn btn-ghost btn-sm" style="justify-content:flex-start;color:var(--danger)">Đăng xuất</button>
            </div>
          </aside>

          <div class="app-main">
            <header class="app-topbar">
              <div class="topbar-left">
                <button type="button" id="mobile-menu-btn" class="btn btn-secondary btn-icon mobile-menu-btn" aria-label="Mở menu">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                </button>
                <a href="/tasks" data-link class="topbar-mobile-brand">${ICONS.orderx(24)}<span>${this.esc(this.settings?.site_name || 'OrderX')}</span></a>
                <span class="live-pill" title="Kết nối cập nhật trực tiếp"><span id="ox-live-dot" class="live-dot"></span><span id="ox-live-txt" class="live-text">Trực tuyến</span></span>
                ${hasZalo ? `<a href="${this.esc(zaloUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm hide-mobile">${ICONS.zalo(15)}<span>Zalo</span></a>` : ''}
              </div>

              <div class="topbar-right">
                <a href="/withdrawals" data-link class="balance-pill mono">
                  <span id="topbar-balance-val">${this.vnd(u.balance)}</span>
                </a>

                <div class="notif-wrap">
                  <button type="button" id="notif-toggle-btn" class="btn btn-secondary btn-icon" style="position:relative" aria-label="Thông báo">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                    <span id="notif-unread-badge" class="nav-count" style="position:absolute;top:-4px;right:-4px;display:none">0</span>
                  </button>
                  <div id="notif-popover" class="notif-popover">
                    <div class="notif-head">
                      <strong style="font-size:.875rem">Thông báo</strong>
                      <div style="display:flex;gap:4px">
                        <button type="button" id="notif-mark-all" class="btn btn-ghost btn-sm" style="min-height:28px;padding:0 8px">Đọc hết</button>
                        <button type="button" id="notif-clear-read" class="btn btn-ghost btn-sm" style="min-height:28px;padding:0 8px;color:var(--danger)">Xóa đã đọc</button>
                      </div>
                    </div>
                    <div id="notif-list" class="notif-list"></div>
                  </div>
                </div>
              </div>
            </header>

            <main id="ox-page-body" class="app-content"></main>
          </div>
        </div>

        <nav class="mobile-bottom-nav" aria-label="Điều hướng di động">
          <a href="/tasks" data-link data-nav="tasks" class="mbn-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg><span>Nhiệm vụ</span></a>
          <a href="/history" data-link data-nav="history" class="mbn-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg><span>Lịch sử</span></a>
          <a href="/withdrawals" data-link data-nav="withdrawals" class="mbn-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg><span>Ví tiền</span></a>
          <a href="/support" data-link data-nav="support" class="mbn-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span>Hỗ trợ</span></a>
          <a href="/profile" data-link data-nav="profile" class="mbn-item"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg><span>Hồ sơ</span></a>
        </nav>
      `;

      this.shellMounted = true;
      this.bindPersistentShellEvents();
      this.refreshAnnouncement();
      this.refreshBadgeCounts();
    }

    // Update active nav & swap inner body cleanly
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.classList.toggle('active', el.dataset.nav === activeNav);
    });
    document.getElementById('app-sidebar')?.classList.remove('open');
    document.getElementById('sidebar-overlay')?.classList.remove('open');
    const bodyEl = document.getElementById('ox-page-body');
    if (bodyEl) bodyEl.innerHTML = innerHtml;
  },

  refreshAnnouncement() {
    const slot = document.getElementById('ox-ann-slot');
    if (!slot) return;
    if (this.settings?.announcement_enabled && this.settings?.announcement_text) {
      slot.innerHTML = `<div class="announcement-bar">${this.esc(this.settings.announcement_text)}</div>`;
    } else {
      slot.innerHTML = '';
    }
  },

  bindPersistentShellEvents() {
    const sb = document.getElementById('app-sidebar');
    const ov = document.getElementById('sidebar-overlay');
    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
      sb?.classList.toggle('open');
      ov?.classList.toggle('open');
    });
    ov?.addEventListener('click', () => {
      sb?.classList.remove('open');
      ov?.classList.remove('open');
    });
    document.getElementById('ox-logout-btn')?.addEventListener('click', async () => {
      await this.api('/api/auth/logout', { method: 'POST' }).catch(() => {});
      this.user = null;
      this.cache = { tasks: null, history: null, finances: null, referrals: null };
      this.shellMounted = false;
      this.stopRealtime();
      this.toast('Đã đăng xuất', 'info');
      this.go('/login');
    });

    const nBtn = document.getElementById('notif-toggle-btn');
    const nPop = document.getElementById('notif-popover');
    nBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !nPop.classList.contains('open');
      nPop.classList.toggle('open');
      if (open) this.loadNotifications();
    });
    document.addEventListener('click', (e) => {
      if (nPop && !nPop.contains(e.target) && !nBtn?.contains(e.target)) nPop.classList.remove('open');
    });
    document.getElementById('notif-mark-all')?.addEventListener('click', async () => {
      await this.api('/api/notifications/read-all', { method: 'POST' });
      this.loadNotifications();
    });
    document.getElementById('notif-clear-read')?.addEventListener('click', async () => {
      await this.api('/api/notifications/clear-read', { method: 'POST' });
      this.loadNotifications();
    });
  },

  async refreshBadgeCounts() {
    if (!this.user) return;
    try {
      const r = await this.api(`/api/realtime/poll?since=${this.latestEventId}`);
      this.setBadge('notif-unread-badge', r.unread_notifications || 0);
      this.setBadge('nav-support-badge', r.unread_support || 0);
      if (typeof r.user_balance === 'number') this.updateLiveBalance(r.user_balance);
    } catch {}
  },

  updateLiveBalance(newBal) {
    if (!this.user) return;
    this.user.balance = Number(newBal || 0);
    const el = document.getElementById('topbar-balance-val');
    if (el) el.textContent = this.vnd(this.user.balance);
  },

  async loadNotifications() {
    const list = document.getElementById('notif-list');
    if (!list) return;
    try {
      const res = await this.api('/api/notifications');
      this.setBadge('notif-unread-badge', res.unread_count || 0);
      if (!res.items?.length) {
        list.innerHTML = '<div style="padding:24px;text-align:center;color:var(--muted);font-size:.875rem">Chưa có thông báo nào.</div>';
        return;
      }
      list.innerHTML = res.items.map((n) => `
        <div class="notif-row ${n.is_read ? '' : 'unread'}" data-nid="${n.id}" data-nlink="${this.esc(n.link || '')}">
          <div style="font-weight:700;font-size:.875rem;margin-bottom:2px">${this.esc(n.title)}</div>
          <div class="text-secondary" style="font-size:.8125rem">${this.esc(n.body)}</div>
          <div class="text-muted mono" style="font-size:.72rem;margin-top:4px">${this.esc(n.created_at)}</div>
        </div>
      `).join('');
      list.querySelectorAll('.notif-row').forEach((el) => {
        el.addEventListener('click', async () => {
          await this.api(`/api/notifications/${el.dataset.nid}/read`, { method: 'POST' }).catch(() => {});
          document.getElementById('notif-popover')?.classList.remove('open');
          this.refreshBadgeCounts();
          if (el.dataset.nlink) this.go(el.dataset.nlink);
        });
      });
    } catch {}
  },

  setBadge(id, count) {
    const el = document.getElementById(id);
    if (!el) return;
    if (count > 0) { el.textContent = count > 99 ? '99+' : String(count); el.style.display = 'inline-block'; }
    else el.style.display = 'none';
  },

  // Start ONE persistent WS/SSE connection for the whole user session
  startRealtime() {
    if (!this.user || this.rt) return;
    this.rt = new RealtimeClient({
      onStatus: (st) => {
        this.rtStatus = st;
        const dot = document.getElementById('ox-live-dot');
        const txt = document.getElementById('ox-live-txt');
        if (!dot || !txt) return;
        dot.classList.remove('warn', 'err');
        if (st.status === 'connected') txt.textContent = 'Trực tuyến';
        else { dot.classList.add('warn'); txt.textContent = 'Đang kết nối lại...'; }
      },
      onEvent: (evt) => {
        if (Number(evt.id || 0) > this.latestEventId) this.latestEventId = Number(evt.id);

        if (evt.type === 'balance_updated' && typeof evt.payload?.balance === 'number') {
          this.updateLiveBalance(evt.payload.balance);
          this.cache.finances = null;
          if (evt.payload?.delta > 0) {
            this.toast(`+${this.vnd(evt.payload.delta)} — ${evt.payload.reason || 'Cập nhật số dư'}`, 'success');
          }
        }
        if (evt.type === 'notification_new') {
          this.unreadNotif++;
          this.setBadge('notif-unread-badge', this.unreadNotif);
          if (evt.payload?.notification?.title) {
            this.toast(evt.payload.notification.title, evt.payload.notification.type === 'warning' ? 'warning' : 'success');
          }
        }
        if (evt.type === 'submission_updated') {
          this.cache.history = null;
        }
        if (evt.type === 'withdrawal_updated') {
          this.cache.finances = null;
        }
        if (evt.type === 'task_added' || evt.type === 'task_updated' || evt.type === 'task_closed' || evt.type === 'slots_changed') {
          this.cache.tasks = null;
        }
        if (evt.type === 'settings_updated' && evt.payload?.settings) {
          this.settings = { ...this.settings, ...evt.payload.settings };
          this.refreshAnnouncement();
        }
        if (evt.type === 'chat_message' && window.location.pathname !== '/support') {
          this.unreadSupport++;
          this.setBadge('nav-support-badge', this.unreadSupport);
          this.toast('Bạn có phản hồi mới từ bộ phận Hỗ trợ', 'info');
        }

        window.dispatchEvent(new CustomEvent('orderx:ws', { detail: evt }));
      },
    });
    this.rt.start(this.latestEventId);
  },

  stopRealtime() {
    if (this.rt) { this.rt.stop(); this.rt = null; }
  },
};

window.OX = OX;
