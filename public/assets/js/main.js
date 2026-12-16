// OrderX v4 User App Entry & Instant Router (Admin lives strictly at /admin.html)
import { OX } from './core.js';
import { renderGuide, renderLanding, renderLogin, renderRegister } from './views-public.js';
import { renderBankInfo, renderHistory, renderProfile, renderReferrals, renderSupport, renderTaskDetail, renderTasks, renderVerifyTelegram, renderWithdrawals } from './views-user.js';

const root = document.getElementById('app');

async function bootstrapSession() {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (res.ok) {
      const data = await res.json();
      OX.user = data.user || null;
      OX.community = data.community || {};
      OX.settings = { ...OX.settings, ...(data.settings || {}) };
      OX.banks = data.banks || [];
      OX.ranks = data.ranks || {};
      OX.latestEventId = Number(data.latest_event_id || 0);
      if (OX.user) OX.startRealtime();
    } else {
      OX.user = null;
    }
  } catch {
    OX.user = null;
  }
}

async function renderRoute(pathname, push = false) {
  OX.runCleanups();
  OX.closeModal();
  if (push && window.location.pathname + window.location.search !== pathname) {
    window.history.pushState({}, '', pathname);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });

  const cleanPath = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';

  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    window.location.href = cleanPath;
    return;
  }

  const mRef = cleanPath.match(/^\/ref\/([A-Za-z0-9_-]+)$/);
  if (mRef) return renderRoute(`/register?ref=${encodeURIComponent(mRef[1].toUpperCase())}`, true);

  if (cleanPath === '/' || cleanPath === '/home') return renderLanding(root);
  if (cleanPath === '/guide' || cleanPath === '/huong-dan') return renderGuide(root);
  if (cleanPath === '/login') {
    if (OX.user) return renderRoute(OX.user.role === 'admin' ? '/admin' : (OX.needsTelegramVerify() ? '/verify-telegram' : '/tasks'), true);
    return renderLogin(root);
  }
  if (cleanPath === '/register') {
    if (OX.user) return renderRoute(OX.needsTelegramVerify() ? '/verify-telegram' : '/tasks', true);
    return renderRegister(root);
  }

  if (!OX.user) return renderRoute('/login', true);

  if (cleanPath === '/verify-telegram') {
    if (!OX.needsTelegramVerify()) return renderRoute(OX.user.role === 'admin' ? '/admin' : '/tasks', true);
    return renderVerifyTelegram(root);
  }

  if (OX.needsTelegramVerify()) {
    return renderRoute('/verify-telegram', true);
  }

  if (cleanPath === '/tasks') return renderTasks(root);
  const mTask = cleanPath.match(/^\/tasks?\/(\d+)$/);
  if (mTask) return renderTaskDetail(root, Number(mTask[1]));
  if (cleanPath === '/history') return renderHistory(root);
  if (cleanPath === '/withdrawals') return renderWithdrawals(root);
  if (cleanPath === '/referrals') return renderReferrals(root);
  if (cleanPath === '/support') return renderSupport(root);
  if (cleanPath === '/profile') return renderProfile(root);
  if (cleanPath === '/profile/bank-info') return renderBankInfo(root);

  return renderLanding(root);
}

OX.navigateFn = (path) => renderRoute(path, true);

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-link]');
  if (!a) return;
  const href = a.getAttribute('href');
  if (!href || href.startsWith('http') || href.startsWith('#')) return;
  e.preventDefault();
  renderRoute(href, true);
});

window.addEventListener('popstate', () => {
  renderRoute(window.location.pathname + window.location.search, false);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    OX.closeModal();
    OX.closeEntryPopup();
    document.getElementById('ox-lightbox')?.classList.remove('open');
  }
});

(async () => {
  await bootstrapSession();
  await renderRoute(window.location.pathname + window.location.search, false);
  OX.maybeShowEntryPopup(false);
})();
