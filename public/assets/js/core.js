// OrderX Core SPA Runtime — SVG Brand Logos, API Client, Skeletons, App Shell (Strict User/Admin Isolation)
export const ICONS = {
  orderx: (s = 36) => `<svg width="${s}" height="${s}" viewBox="0 0 40 40" fill="none"><defs><linearGradient id="oxG" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#2563EB"/><stop offset="55%" stop-color="#0EA5E9"/><stop offset="100%" stop-color="#38BDF8"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#oxG)"/><path d="M12.5 12.5L27.5 27.5M27.5 12.5L12.5 27.5" stroke="#FFF" stroke-width="3.6" stroke-linecap="round"/><circle cx="20" cy="20" r="3.4" fill="#FFF"/><circle cx="29.5" cy="10.5" r="2.6" fill="#BAE6FD"/></svg>`,
  shopee: (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill="#EE4D2D"/><path d="M8.5 8.5V7.5C8.5 5.57 10.07 4 12 4C13.93 4 15.5 5.57 15.5 7.5V8.5" stroke="#FFF" stroke-width="1.8" stroke-linecap="round"/><rect x="5.5" y="8" width="13" height="11.5" rx="2.5" fill="#FFF" fill-opacity="0.18" stroke="#FFF" stroke-width="1.6"/><path d="M14.2 11.4C13.6 10.9 12.8 10.7 12 10.8C10.9 10.9 10.2 11.5 10.2 12.3C10.2 13.1 10.9 13.4 12.1 13.7C13.3 14 14.3 14.5 14.3 15.6C14.3 16.7 13.2 17.4 11.8 17.4C10.8 17.4 10 17 9.5 16.4" stroke="#FFF" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  tiktok: (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill="#0F172A"/><path d="M14.5 6.2C15.2 7.3 16.3 8.1 17.6 8.3V10.6C16.4 10.5 15.3 10.1 14.5 9.4V14.3C14.5 16.9 12.4 18.8 9.8 18.6C7.6 18.4 6 16.5 6.2 14.2C6.4 12 8.2 10.4 10.5 10.5V12.8C9.5 12.7 8.6 13.4 8.5 14.4C8.4 15.4 9.2 16.3 10.2 16.3C11.3 16.3 12.1 15.5 12.1 14.3V5.5H14.5V6.2Z" fill="#25F4EE"/><path d="M15.1 6.7C15.8 7.8 16.9 8.6 18.1 8.8V11.1C16.9 11 15.8 10.6 15.1 9.9V14.8C15.1 17.3 13 19.2 10.4 19C8.2 18.8 6.6 17 6.8 14.7C7 12.5 8.8 10.9 11.1 11V13.3C10.1 13.2 9.2 13.9 9.1 14.9C9 15.9 9.8 16.8 10.8 16.8C11.9 16.8 12.7 16 12.7 14.8V6H15.1V6.7Z" fill="#FE2C55" fill-opacity="0.88"/><path d="M14.8 6.45C15.5 7.55 16.6 8.35 17.85 8.55V10.85C16.65 10.75 15.55 10.35 14.8 9.65V14.55C14.8 17.1 12.7 19 10.1 18.8C7.9 18.6 6.3 16.75 6.5 14.45C6.7 12.25 8.5 10.65 10.8 10.75V13.05C9.8 12.95 8.9 13.65 8.8 14.65C8.7 15.65 9.5 16.55 10.5 16.55C11.6 16.55 12.4 15.75 12.4 14.55V5.75H14.8V6.45Z" fill="#FFF"/></svg>`,
  lazada: (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill="#2563EB"/><path d="M12 18.2L6.4 13.3C5.3 12.3 5.2 10.6 6.2 9.4C7.2 8.2 9 8.1 10.2 9.1L12 10.6L13.8 9.1C15 8.1 16.8 8.2 17.8 9.4C18.8 10.6 18.7 12.3 17.6 13.3L12 18.2Z" fill="#FFF"/></svg>`,
  tiki: (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="6" fill="#0B74E5"/><path d="M6.5 9.2H17.5M12 9.2V16.8" stroke="#FFF" stroke-width="2.2" stroke-linecap="round"/><circle cx="8.2" cy="14.5" r="1.4" fill="#38BDF8"/><circle cx="15.8" cy="14.5" r="1.4" fill="#38BDF8"/></svg>`,
  telegram: (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="11" fill="#229ED9"/><path d="M16.9 7.8L15 16.8C14.85 17.45 14.48 17.6 13.95 17.28L11.05 15.14L9.65 16.49C9.5 16.64 9.37 16.77 9.07 16.77L9.28 13.82L14.65 8.97C14.88 8.76 14.6 8.65 14.29 8.85L7.65 13.03L4.8 12.14C4.18 11.95 4.17 11.52 4.93 11.22L16.05 6.94C16.57 6.75 17.02 7.06 16.9 7.8Z" fill="#FFF"/></svg>`,
  zalo: (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect width="24" height="24" rx="7" fill="#0068FF"/><path d="M6.2 8.3H12.2L6.5 15.7H12.5" stroke="#FFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16.5" cy="13.5" r="2.3" stroke="#FFF" stroke-width="1.8"/></svg>`,
  eye: (s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
};

export const OX = {
  user: null,
  sync: null,
  community: {},
  banks: [],
  ranks: {},
  latestEventId: 0,
  pollInitialized: false,
  pollTimer: null,
  cleanupFns: [],
  navigateFn: null,

  esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  },

  vnd(v) {
    return Math.round(Number(v || 0)).toLocaleString('vi-VN') + ' ₫';
  },

  platformLabel(p) {
    return { tiktok: 'TikTok Shop', shopee: 'Shopee', lazada: 'Lazada', tiki: 'Tiki' }[(p || '').toLowerCase()] || 'TMĐT';
  },

  platformBadge(p) {
    const k = (p || 'tiktok').toLowerCase();
    const fn = ICONS[k] || ICONS.tiktok;
    return `<span class="platform-pill platform-${this.esc(k)}">${fn(16)}<span>${this.esc(this.platformLabel(k))}</span></span>`;
  },

  skeletonCards(count = 3) {
    return Array.from({ length: count }).map(() => `
      <div class="skeleton-card">
        <div style="display:flex;justify-content:space-between"><div class="skeleton-box" style="width:110px;height:24px"></div><div class="skeleton-box" style="width:76px;height:24px"></div></div>
        <div class="skeleton-box" style="width:88%;height:22px"></div>
        <div class="skeleton-box" style="width:100%;height:34px"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div class="skeleton-box" style="height:54px"></div><div class="skeleton-box" style="height:54px"></div></div>
        <div class="skeleton-box" style="width:100%;height:40px;border-radius:12px"></div>
      </div>
    `).join('');
  },

  toast(msg, type = 'info') {
    const stack = document.getElementById('ox-toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast-item ${type}`;
    el.innerHTML = `<span>${this.esc(msg)}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all .2s ease';
      setTimeout(() => el.remove(), 220);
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
        this.sync = null;
        this.go('/login');
      }
      throw new Error(data.error || data.message || `Lỗi máy chủ (${res.status})`);
    }
    return data;
  },

  async copy(text, okMsg = 'Đã sao chép!') {
    try {
      await navigator.clipboard.writeText(text);
      this.toast(okMsg, 'success');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      this.toast(okMsg, 'success');
    }
  },

  openLightbox(src) {
    const lb = document.getElementById('ox-lightbox');
    const img = document.getElementById('ox-lightbox-img');
    if (lb && img) { img.src = src; lb.classList.add('open'); }
  },

  showModal(title, bodyHtml, wide = false) {
    const root = document.getElementById('ox-modal-root');
    root.innerHTML = `
      <div class="modal-backdrop open" id="ox-active-modal">
        <div class="modal-dialog ${wide ? 'wide' : ''}">
          <div class="card-header" style="margin-bottom:14px">
            <h3 class="card-title">${this.esc(title)}</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="ox-modal-close">✕</button>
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
    const u = this.user;
    return `
      <header class="guest-nav">
        <div class="guest-nav-inner">
          <a href="/" data-link class="ox-brand">
            <span class="ox-brand-mark">${ICONS.orderx(34)}</span>
            <span class="ox-brand-text">Order<span>X</span></span>
            <span class="ox-brand-badge">PRO</span>
          </a>
          <nav class="guest-links">
            <a href="/#quy-trinh">Quy trình 6 bước</a>
            <a href="/#nen-tang">Các sàn TMĐT</a>
            <a href="/guide" data-link>Hướng dẫn chi tiết</a>
            <a href="/#faq">Câu hỏi thường gặp</a>
          </nav>
          <div style="display:flex;align-items:center;gap:8px">
            ${u ? `<a href="${u.role === 'admin' ? '/admin' : '/tasks'}" data-link class="btn btn-primary btn-sm">Vào hệ thống →</a>`
                : `<a href="/login" data-link class="btn btn-secondary btn-sm">Đăng nhập</a>
                   <a href="/register" data-link class="btn btn-primary btn-sm">Đăng ký ngay</a>`}
          </div>
        </div>
      </header>
      <main>${innerHtml}</main>
    `;
  },

  renderAppShell(activeNav, innerHtml) {
    const u = this.user || {};
    const s = this.sync || {};
    const c = this.community || {};
    const isAdmin = u.role === 'admin';
    const initial = String(u.username || 'U').slice(0, 1).toUpperCase();
    const tgUrl = (c.telegram_bot_url || '').trim();
    const zaloUrl = (c.zalo_group_url || '').trim();
    const hasTgLink = tgUrl && tgUrl !== 'https://t.me';
    const hasZaloLink = zaloUrl && zaloUrl !== 'https://zalo.me';

    // Topbar left indicator: ONLY Admin sees sync health; Regular Users see a clean OrderX Online badge!
    const statusPillHtml = isAdmin
      ? `<a href="/admin" data-link class="sync-live-pill">
           <span id="topbar-sync-dot" class="pulse-dot ${s.last_sync_status === 'ok' ? '' : (s.last_sync_status === 'error' ? 'err' : 'warn')}"></span>
           <span id="topbar-sync-text" class="sync-text-long">${s.last_sync_status === 'ok' ? `Sync OK • ${s.last_fetched_count || 0} kèo` : 'Admin Sync'}</span>
         </a>`
      : `<a href="/tasks" data-link class="user-live-pill">
           <span class="pulse-dot"></span>
           <span class="live-label-long">OrderX Live</span>
         </a>`;

    return `
      <div id="sidebar-overlay" class="sidebar-overlay"></div>
      <div class="app-shell">
        <aside id="app-sidebar" class="app-sidebar">
          <div class="sidebar-header">
            <a href="/tasks" data-link class="ox-brand">
              <span class="ox-brand-mark">${ICONS.orderx(34)}</span>
              <span class="ox-brand-text">Order<span>X</span></span>
            </a>
            <span class="ox-brand-badge">PRO</span>
          </div>
          <nav class="sidebar-nav">
            <div class="nav-section-label">Săn Sale & Nhiệm Vụ</div>
            <a href="/tasks" data-link class="nav-link ${activeNav === 'tasks' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              <span>Trung tâm Nhiệm vụ</span>
            </a>
            <a href="/history" data-link class="nav-link ${activeNav === 'history' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
              <span>Nhiệm vụ đã thực hiện</span>
            </a>
            <a href="/guide" data-link class="nav-link ${activeNav === 'guide' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
              <span>Hướng dẫn săn sale</span>
            </a>

            <div class="nav-section-label">Tài Chính & Đội Nhóm</div>
            <a href="/withdrawals" data-link class="nav-link ${activeNav === 'withdrawals' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
              <span>Ví & Rút tiền</span>
            </a>
            <a href="/referrals" data-link class="nav-link ${activeNav === 'referrals' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              <span>Hoa hồng giới thiệu</span>
            </a>

            <div class="nav-section-label">Tài Khoản & Hỗ Trợ</div>
            <a href="/support" data-link class="nav-link ${activeNav === 'support' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              <span>Hỗ trợ trực tuyến</span>
              <span id="nav-support-badge" class="nav-badge" style="display:none">0</span>
            </a>
            <a href="/profile" data-link class="nav-link ${activeNav === 'profile' ? 'active' : ''}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              <span>Hồ sơ & Ngân hàng</span>
            </a>

            ${isAdmin ? `
              <div class="nav-section-label">Quản Trị Hệ Thống</div>
              <a href="/admin" data-link class="nav-link ${activeNav === 'admin' ? 'active' : ''}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
                <span>Admin Panel</span>
              </a>
            ` : ''}

            ${hasTgLink ? `
              <div class="sidebar-tg-card">
                <div style="display:flex;align-items:center;gap:7px;font-weight:700;color:#0369a1;margin-bottom:4px">
                  ${ICONS.telegram(18)}<span>Nhóm Báo Kèo OrderX</span>
                </div>
                <div style="color:#475569;margin-bottom:8px;line-height:1.4">Nhận cảnh báo kèo mới công cao tức thì trên Telegram!</div>
                <a href="${this.esc(tgUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" style="width:100%;font-size:.75rem">Tham gia Telegram ↗</a>
              </div>
            ` : ''}
          </nav>

          <div class="sidebar-footer">
            <a href="/profile" data-link class="sidebar-user-chip">
              <div class="avatar-circle">${this.esc(initial)}</div>
              <div style="min-width:0;flex:1">
                <div style="font-weight:700;font-size:.87rem;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${this.esc(u.username)}</div>
                <div style="font-size:.71rem;color:#2563eb;text-transform:uppercase;font-weight:700">★ ${this.esc(u.rank || 'none')}</div>
              </div>
            </a>
            <button id="ox-logout-btn" class="btn btn-ghost btn-sm" style="justify-content:flex-start;color:#e11d48">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              <span>Đăng xuất</span>
            </button>
          </div>
        </aside>

        <div class="app-main">
          <header class="app-topbar">
            <div class="topbar-left">
              <button id="mobile-menu-btn" class="btn btn-secondary btn-icon mobile-menu-btn" aria-label="Menu">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
              </button>
              <a href="/tasks" data-link class="topbar-mobile-brand">${ICONS.orderx(24)}<span>Order<span style="color:#2563eb">X</span></span></a>
              ${statusPillHtml}
              ${hasZaloLink ? `<a href="${this.esc(zaloUrl)}" target="_blank" rel="noopener noreferrer" class="social-pill hide-mobile">${ICONS.zalo(16)}<span>Zalo</span></a>` : ''}
              ${hasTgLink ? `<a href="${this.esc(tgUrl)}" target="_blank" rel="noopener noreferrer" class="social-pill hide-mobile">${ICONS.telegram(16)}<span>Telegram</span></a>` : ''}
            </div>

            <div class="topbar-right">
              <a href="/withdrawals" data-link class="balance-pill mono">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/></svg>
                <span id="topbar-balance-val">${this.vnd(u.balance)}</span>
              </a>

              <div class="notif-wrap">
                <button id="notif-toggle-btn" class="btn btn-secondary btn-icon" style="position:relative" aria-label="Thông báo">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                  <span id="notif-unread-badge" class="nav-badge" style="position:absolute;top:-5px;right:-5px;display:none">0</span>
                </button>
                <div id="notif-popover" class="notif-popover">
                  <div class="notif-head">
                    <strong style="font-size:.92rem">Thông báo OrderX</strong>
                    <div style="display:flex;gap:5px">
                      <button id="notif-mark-all" class="btn btn-ghost btn-sm" style="padding:3px 7px;font-size:.74rem">Đọc hết</button>
                      <button id="notif-clear-read" class="btn btn-ghost btn-sm" style="padding:3px 7px;font-size:.74rem;color:#e11d48">Xóa đã đọc</button>
                    </div>
                  </div>
                  <div id="notif-list" class="notif-list"></div>
                </div>
              </div>

              <a href="/support" data-link class="btn btn-primary btn-sm btn-mobile-hide">Hỗ trợ 24/7</a>
            </div>
          </header>

          <main class="app-content">${innerHtml}</main>
        </div>
      </div>

      <nav class="mobile-bottom-nav" aria-label="Điều hướng di động">
        <a href="/tasks" data-link class="mbn-item ${activeNav === 'tasks' ? 'active' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          <span>Nhiệm vụ</span>
        </a>
        <a href="/history" data-link class="mbn-item ${activeNav === 'history' ? 'active' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          <span>Lịch sử</span>
        </a>
        <a href="/withdrawals" data-link class="mbn-item ${activeNav === 'withdrawals' ? 'active' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
          <span>Ví tiền</span>
        </a>
        <a href="/guide" data-link class="mbn-item ${activeNav === 'guide' ? 'active' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          <span>Hướng dẫn</span>
        </a>
        ${isAdmin ? `
          <a href="/admin" data-link class="mbn-item ${activeNav === 'admin' ? 'active' : ''}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
            <span>Admin</span>
          </a>
        ` : `
          <a href="/profile" data-link class="mbn-item ${activeNav === 'profile' ? 'active' : ''}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span>Hồ sơ</span>
          </a>
        `}
      </nav>
    `;
  },

  bindShellEvents() {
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
      this.sync = null;
      this.stopPoller();
      this.toast('Đã đăng xuất an toàn', 'info');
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
    const closeOutside = (e) => {
      if (nPop && !nPop.contains(e.target) && e.target !== nBtn) nPop.classList.remove('open');
    };
    document.addEventListener('click', closeOutside);
    this.onCleanup(() => document.removeEventListener('click', closeOutside));

    document.getElementById('notif-mark-all')?.addEventListener('click', async () => {
      await this.api('/api/notifications/read-all', { method: 'POST' });
      this.loadNotifications();
    });
    document.getElementById('notif-clear-read')?.addEventListener('click', async () => {
      await this.api('/api/notifications/clear-read', { method: 'POST' });
      this.loadNotifications();
    });
  },

  async loadNotifications() {
    const list = document.getElementById('notif-list');
    if (!list) return;
    try {
      const res = await this.api('/api/notifications');
      this.setBadge('notif-unread-badge', res.unread_count || 0);
      if (!res.items?.length) {
        list.innerHTML = '<div style="padding:26px;text-align:center;color:#64748b;font-size:.85rem">Chưa có thông báo nào</div>';
        return;
      }
      list.innerHTML = res.items.map((n) => `
        <div class="notif-item ${n.is_read ? '' : 'unread'}" data-nid="${n.id}" data-nlink="${this.esc(n.link || '')}">
          <div style="font-weight:700;font-size:.85rem;color:#0f172a;margin-bottom:2px">${this.esc(n.title)}</div>
          <div style="font-size:.79rem;color:#475569">${this.esc(n.body)}</div>
          <div style="font-size:.71rem;color:#94a3b8;margin-top:4px">${this.esc(n.created_at)}</div>
        </div>
      `).join('');
      list.querySelectorAll('.notif-item').forEach((el) => {
        el.addEventListener('click', async () => {
          await this.api(`/api/notifications/${el.dataset.nid}/read`, { method: 'POST' }).catch(() => {});
          document.getElementById('notif-popover')?.classList.remove('open');
          if (el.dataset.nlink) this.go(el.dataset.nlink);
        });
      });
    } catch {}
  },

  setBadge(id, count) {
    const el = document.getElementById(id);
    if (!el) return;
    if (count > 0) { el.textContent = count > 99 ? '99+' : String(count); el.style.display = 'inline-flex'; }
    else el.style.display = 'none';
  },

  startPoller() {
    if (this.pollTimer) return;
    const tick = async () => {
      if (!this.user || document.hidden) return;
      try {
        const isTasks = window.location.pathname === '/tasks';
        const data = await this.api(`/api/realtime/poll?since=${this.latestEventId}${isTasks && this.pollInitialized ? '&include_tasks=1' : ''}`);
        const wasInit = this.pollInitialized;
        this.pollInitialized = true;
        if (data.latest_event_id > this.latestEventId) this.latestEventId = data.latest_event_id;
        if (typeof data.user_balance === 'number') {
          this.user.balance = data.user_balance;
          const b = document.getElementById('topbar-balance-val');
          if (b) b.textContent = this.vnd(data.user_balance);
        }
        if (data.community) this.community = data.community;
        this.setBadge('notif-unread-badge', data.unread_notifications || 0);
        this.setBadge('nav-support-badge', data.unread_support || 0);

        // Update sync indicator ONLY if Admin
        if (this.user.role === 'admin' && data.sync) {
          this.sync = data.sync;
          const dot = document.getElementById('topbar-sync-dot');
          const txt = document.getElementById('topbar-sync-text');
          if (dot && txt) {
            dot.classList.remove('warn', 'err');
            if (!data.sync.connected) { dot.classList.add('warn'); txt.textContent = 'Chờ cấu hình Sync'; }
            else if (data.sync.status === 'ok') txt.textContent = `Sync OK • ${data.sync.live_synced_count} kèo`;
            else if (data.sync.status === 'reconnecting') { dot.classList.add('warn'); txt.textContent = 'Đang tự nối lại...'; }
            else if (data.sync.status === 'error') { dot.classList.add('err'); txt.textContent = 'Cảnh báo Sync'; }
            else { dot.classList.add('warn'); txt.textContent = 'Đang đồng bộ...'; }
          }
        }
        if (wasInit && data.events?.length > 0) {
          window.dispatchEvent(new CustomEvent('orderx:realtime', { detail: data }));
        }
      } catch {}
    };
    tick();
    this.pollTimer = setInterval(tick, 7000);
  },

  stopPoller() {
    if (this.pollTimer) { clearInterval(this.pollTimer); this.pollTimer = null; }
  },
};

window.OX = OX;
