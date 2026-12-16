// OrderX v4 Core SPA Runtime — Instant Tab Cache + Live WebSocket/SSE Push + Clean pro-web-ui Shell
import { RealtimeClient } from './realtime.js';

export const ICONS = {
  orderx: (h = 38) => `<img src="/assets/img/logo-orderx.png" alt="OrderX" class="brand-logo" style="height:${h}px;width:auto">`,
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
    order_fee_percent: 10,
    order_fee_fixed: 0,
    order_fee_label: 'Phí dịch vụ & đối soát',
    withdrawals_enabled: true,
    withdrawal_schedule_note: 'Đối soát và chuyển khoản vào cuối mỗi ngày (18:00 – 22:00)',
    referral_activation_bonus: 10000,
    referral_commission_percent: 5,
    registration_enabled: true,
    announcement_enabled: false,
    announcement_text: '',
    announcement_link: '',
    popup_enabled: false,
    popup_title: '',
    popup_content_html: '',
    popup_image_url: '',
    popup_image_link: '',
    popup_cta_text: '',
    popup_cta_link: '',
    popup_frequency: 'once_per_session',
    popup_audience: 'all',
    popup_version: 1,
  },
  popupShownInPage: false,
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

  calcOrderFee(grossEarning) {
    const s = this.settings || {};
    const gross = Math.round(Number(grossEarning || 0));
    const pct = Math.max(0, Math.min(80, Number(s.order_fee_percent ?? 0)));
    const fixed = Math.max(0, Math.round(Number(s.order_fee_fixed ?? 0)));
    const label = s.order_fee_label || 'Phí dịch vụ & đối soát';
    if (gross <= 0 || (pct === 0 && fixed === 0)) {
      return { gross, pct, fixed, label, fee: 0, net: gross };
    }
    const fee = Math.min(gross, Math.max(0, Math.round(gross * (pct / 100)) + fixed));
    return { gross, pct, fixed, label, fee, net: gross - fee };
  },

  formatOrderFeeRule() {
    const s = this.settings || {};
    const pct = Math.max(0, Number(s.order_fee_percent ?? 0));
    const fixed = Math.max(0, Math.round(Number(s.order_fee_fixed ?? 0)));
    const parts = [];
    if (pct > 0) parts.push(`${pct}%`);
    if (fixed > 0) parts.push(this.vnd(fixed));
    return parts.join(' + ');
  },

  platformLabel(p) {
    return { tiktok: 'TikTok Shop', shopee: 'Shopee', lazada: 'Lazada', tiki: 'Tiki' }[(p || '').toLowerCase()] || 'TMĐT';
  },

  platformBadge(p) {
    const k = (p || 'tiktok').toLowerCase();
    const fn = ICONS[k] || ICONS.tiktok;
    return `<span class="platform-pill">${fn(15)}<span>${this.esc(this.platformLabel(k))}</span></span>`;
  },

  toast(msg, type = 'info', link = '') {
    const stack = document.getElementById('ox-toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast-item ${type}${link ? ' clickable' : ''}`;
    el.textContent = link ? `${msg}  →` : msg;
    if (link) {
      el.title = 'Bấm để mở liên kết';
      el.addEventListener('click', () => {
        el.remove();
        this.openLink(link);
      });
    }
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 180ms ease-out';
      setTimeout(() => el.remove(), 200);
    }, link ? 5200 : 3400);
  },

  openLink(rawUrl) {
    const url = String(rawUrl || '').trim();
    if (!url) return;
    if (/^https?:\/\//i.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else if (url.startsWith('/') && !url.startsWith('//')) {
      this.go(url);
    }
  },

  sanitizeRichHtml(raw) {
    let html = String(raw || '');
    html = html.replace(/<\s*(script|iframe|object|embed|style|form|input|button|textarea|select|meta|link|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
    html = html.replace(/<\s*(script|iframe|object|embed|style|form|input|button|textarea|select|meta|link|base)[^>]*\/?>/gi, '');
    html = html.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    html = html.replace(/(href|src)\s*=\s*("|\')\s*(?:javascript|vbscript|data:(?!image\/))[^"']*\2/gi, '$1="#"');
    return html;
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
      } else if (res.status === 403 && data.code === 'TELEGRAM_VERIFY_REQUIRED' && window.location.pathname !== '/verify-telegram') {
        if (this.user) this.user.telegram_verified = false;
        this.shellMounted = false;
        this.go('/verify-telegram');
      }
      throw new Error(data.error || data.message || `Lỗi máy chủ (${res.status})`);
    }
    return data;
  },

  needsTelegramVerify() {
    if (!this.user || this.user.role === 'admin') return false;
    if (this.user.telegram_verified) return false;
    if (this.settings?.require_telegram_verify === false) return false;
    return Boolean(this.community?.bot_ready);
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

  renderAnnouncementMarkup() {
    const s = this.settings || {};
    if (!s.announcement_enabled || !s.announcement_text) return '';
    const link = String(s.announcement_link || '').trim();
    if (link && /^https?:\/\//i.test(link)) {
      return `<a href="${this.esc(link)}" target="_blank" rel="noopener noreferrer" class="announcement-bar"><span>${this.esc(s.announcement_text)}</span><span class="announcement-link-tag">Mở liên kết ↗</span></a>`;
    }
    if (link && link.startsWith('/') && !link.startsWith('//')) {
      return `<a href="${this.esc(link)}" data-link class="announcement-bar"><span>${this.esc(s.announcement_text)}</span><span class="announcement-link-tag">Xem ngay →</span></a>`;
    }
    return `<div class="announcement-bar">${this.esc(s.announcement_text)}</div>`;
  },

  renderGuestShell(innerHtml) {
    this.shellMounted = false;
    const u = this.user;
    const ann = this.renderAnnouncementMarkup();
    return `
      ${ann}
      <header class="guest-header">
        <div class="guest-header-inner">
          <a href="/" data-link class="brand" aria-label="OrderX">${ICONS.orderx(38)}</a>
          <nav class="guest-nav" aria-label="Điều hướng chính">
            <a href="/#nen-tang">Sàn hỗ trợ</a>
            <a href="/#quy-trinh">Quy trình đặt đơn</a>
            <a href="/guide" data-link>Hướng dẫn chi tiết</a>
            <a href="/#faq">Câu hỏi thường gặp</a>
          </nav>
          <div style="display:flex;align-items:center;gap:8px">
            ${u
              ? (this.needsTelegramVerify()
                ? `<a href="/verify-telegram" data-link class="btn btn-primary btn-sm">Xác thực Telegram</a>`
                : `<a href="${u.role === 'admin' ? '/admin' : '/tasks'}" ${u.role === 'admin' ? '' : 'data-link'} class="btn btn-primary btn-sm">Mở bàn làm việc</a>`)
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
              <a href="/tasks" data-link class="brand" aria-label="OrderX">${ICONS.orderx(38)}</a>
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
                <a href="/tasks" data-link class="topbar-mobile-brand" aria-label="OrderX"><img src="/assets/img/logo-orderx.png" alt="OrderX" class="brand-logo-sm"></a>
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
    if (slot) slot.innerHTML = this.renderAnnouncementMarkup();
  },

  closeEntryPopup() {
    const root = document.getElementById('ox-popup-root');
    if (root) root.innerHTML = '';
  },

  maybeShowEntryPopup(fromLivePush = false) {
    const s = this.settings || {};
    if (!s.popup_enabled) return;
    if (!s.popup_title && !s.popup_content_html && !s.popup_image_url) return;

    const aud = s.popup_audience || 'all';
    if (aud === 'logged_in' && !this.user) return;
    if (aud === 'guest' && this.user) return;

    const ver = String(s.popup_version || 1);
    const freq = s.popup_frequency || 'once_per_session';
    const today = new Date().toISOString().slice(0, 10);

    try {
      if (localStorage.getItem(`ox_popup_hide_day_${ver}`) === today) return;
      if (!fromLivePush) {
        if (freq === 'once_per_session' && sessionStorage.getItem(`ox_popup_sess_${ver}`) === '1') return;
        if (freq === 'once_per_day' && localStorage.getItem(`ox_popup_day_${ver}`) === today) return;
        if (freq === 'once_per_version' && localStorage.getItem(`ox_popup_ver_${ver}`) === '1') return;
        if (freq === 'every_visit' && this.popupShownInPage) return;
      }
    } catch {}

    const root = document.getElementById('ox-popup-root');
    if (!root) return;

    this.popupShownInPage = true;
    try {
      sessionStorage.setItem(`ox_popup_sess_${ver}`, '1');
      if (freq === 'once_per_day') localStorage.setItem(`ox_popup_day_${ver}`, today);
      if (freq === 'once_per_version') localStorage.setItem(`ox_popup_ver_${ver}`, '1');
    } catch {}

    const imgUrl = String(s.popup_image_url || '').trim();
    const imgLink = String(s.popup_image_link || '').trim();
    const imgBlock = imgUrl
      ? `<div class="entry-popup-media">${
          imgLink
            ? `<a href="${this.esc(imgLink)}" class="ox-pp-link" data-pplink="${this.esc(imgLink)}"><img src="${this.esc(imgUrl)}" alt="Thông báo OrderX"></a>`
            : `<img src="${this.esc(imgUrl)}" alt="Thông báo OrderX">`
        }</div>`
      : '';

    const ctaText = String(s.popup_cta_text || '').trim();
    const ctaLink = String(s.popup_cta_link || '').trim();
    const ctaBtn = ctaText && ctaLink
      ? `<a href="${this.esc(ctaLink)}" class="btn btn-primary btn-sm ox-pp-link" data-pplink="${this.esc(ctaLink)}">${this.esc(ctaText)}</a>`
      : '';

    root.innerHTML = `
      <div class="entry-popup-backdrop" id="ox-pp-bd" role="dialog" aria-modal="true" aria-label="${this.esc(s.popup_title || 'Thông báo từ OrderX')}">
        <div class="entry-popup-card">
          <button type="button" class="entry-popup-close" id="ox-pp-x" aria-label="Đóng thông báo">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
          ${imgBlock}
          <div class="entry-popup-body">
            ${s.popup_title ? `<h2 class="entry-popup-title">${this.esc(s.popup_title)}</h2>` : ''}
            ${s.popup_content_html ? `<div class="entry-popup-content" id="ox-pp-content">${this.sanitizeRichHtml(s.popup_content_html)}</div>` : ''}
          </div>
          <div class="entry-popup-foot">
            <label style="display:flex;align-items:center;gap:6px;font-size:.8125rem;color:var(--muted);cursor:pointer">
              <input type="checkbox" id="ox-pp-hide-today"> Ẩn trong hôm nay
            </label>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-secondary btn-sm" id="ox-pp-close">Đóng</button>
              ${ctaBtn}
            </div>
          </div>
        </div>
      </div>
    `;

    const dismiss = () => {
      if (document.getElementById('ox-pp-hide-today')?.checked) {
        try { localStorage.setItem(`ox_popup_hide_day_${ver}`, today); } catch {}
      }
      this.closeEntryPopup();
    };
    document.getElementById('ox-pp-x')?.addEventListener('click', dismiss);
    document.getElementById('ox-pp-close')?.addEventListener('click', dismiss);
    document.getElementById('ox-pp-bd')?.addEventListener('click', (e) => {
      if (e.target.id === 'ox-pp-bd') dismiss();
    });

    // Handle CTA & banner image links cleanly (internal SPA or external new tab)
    root.querySelectorAll('.ox-pp-link').forEach((a) => {
      a.addEventListener('click', (e) => {
        const href = a.dataset.pplink || a.getAttribute('href') || '';
        if (!href) return;
        e.preventDefault();
        dismiss();
        this.openLink(href);
      });
    });

    // Handle inline links inside Rich HTML body cleanly too
    const bodyBox = document.getElementById('ox-pp-content');
    bodyBox?.querySelectorAll('a[href]').forEach((a) => {
      const href = a.getAttribute('href') || '';
      if (/^https?:\/\//i.test(href)) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
      } else if (href.startsWith('/') && !href.startsWith('//')) {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          dismiss();
          this.go(href);
        });
      }
    });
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
      list.innerHTML = res.items.map((n) => {
        const lk = String(n.link || '').trim();
        const isExt = /^https?:\/\//i.test(lk);
        const linkCue = lk
          ? `<div class="notif-link-cue">${isExt ? 'Mở liên kết ↗' : 'Xem chi tiết →'}</div>`
          : '';
        return `
          <div class="notif-row ${n.is_read ? '' : 'unread'}" data-nid="${n.id}" data-nlink="${this.esc(lk)}">
            <div style="font-weight:700;font-size:.875rem;margin-bottom:2px">${this.esc(n.title)}</div>
            <div class="text-secondary" style="font-size:.8125rem">${this.esc(n.body)}</div>
            ${linkCue}
            <div class="text-muted mono" style="font-size:.72rem;margin-top:4px">${this.esc(n.created_at)}</div>
          </div>
        `;
      }).join('');
      list.querySelectorAll('.notif-row').forEach((el) => {
        el.addEventListener('click', async () => {
          await this.api(`/api/notifications/${el.dataset.nid}/read`, { method: 'POST' }).catch(() => {});
          document.getElementById('notif-popover')?.classList.remove('open');
          this.refreshBadgeCounts();
          if (el.dataset.nlink) this.openLink(el.dataset.nlink);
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
            const n = evt.payload.notification;
            this.toast(n.title, n.type === 'warning' ? 'warning' : 'success', n.link || '');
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
          const prevPopVer = Number(this.settings?.popup_version || 0);
          this.settings = { ...this.settings, ...evt.payload.settings };
          this.cache.tasks = null;
          this.refreshAnnouncement();
          const nextPopVer = Number(this.settings?.popup_version || 0);
          if (this.settings.popup_enabled && nextPopVer && nextPopVer !== prevPopVer) {
            this.maybeShowEntryPopup(true);
          }
        }
        if (evt.type === 'telegram_verified') {
          if (this.user) {
            this.user.telegram_verified = true;
            this.user.telegram_username = evt.payload?.telegram_username || this.user.telegram_username || '';
            this.user.telegram_full_name = evt.payload?.telegram_full_name || this.user.telegram_full_name || '';
          }
          this.toast('Xác thực Bot Telegram thành công! Tài khoản đã được mở khóa.', 'success');
          if (window.location.pathname === '/verify-telegram') {
            this.shellMounted = false;
            this.go('/tasks');
          }
        }
        if (evt.type === 'telegram_unverified') {
          if (this.user && this.user.role !== 'admin') {
            this.user.telegram_verified = false;
            this.shellMounted = false;
            this.toast('Tài khoản cần xác thực lại qua Bot Telegram', 'warning');
            this.go('/verify-telegram');
          }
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
