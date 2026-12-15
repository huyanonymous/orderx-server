// OrderX SPA Main Entry & History API Router
import { OX } from './core.js';
import { renderGuide, renderLanding, renderLogin, renderRegister } from './views-public.js';
import { renderBankInfo, renderHistory, renderProfile, renderReferrals, renderSupport, renderTaskDetail, renderTasks, renderWithdrawals } from './views-user.js';
import { renderAdmin } from './views-admin.js';

const root = document.getElementById('app');

async function bootstrapSession() {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (res.ok) {
      const data = await res.json();
      OX.user = data.user || null;
      OX.sync = data.sync || null;
      OX.community = data.community || {};
      OX.banks = data.banks || [];
      OX.ranks = data.ranks || {};
      if (OX.user) OX.startPoller();
    } else {
      OX.user = null;
      OX.sync = null;
    }
  } catch {
    OX.user = null;
    OX.sync = null;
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

  // Referral redirect /ref/CODE -> /register?ref=CODE
  const mRef = cleanPath.match(/^\/ref\/([A-Za-z0-9_-]+)$/);
  if (mRef) {
    return renderRoute(`/register?ref=${encodeURIComponent(mRef[1].toUpperCase())}`, true);
  }

  if (cleanPath === '/' || cleanPath === '/home') return renderLanding(root);
  if (cleanPath === '/guide' || cleanPath === '/huong-dan') return renderGuide(root);
  if (cleanPath === '/login') {
    if (OX.user) return renderRoute(OX.user.role === 'admin' ? '/admin' : '/tasks', true);
    return renderLogin(root);
  }
  if (cleanPath === '/register') {
    if (OX.user) return renderRoute('/tasks', true);
    return renderRegister(root);
  }

  // Protected routes
  if (!OX.user) return renderRoute('/login', true);

  if (cleanPath === '/tasks') return renderTasks(root);
  const mTask = cleanPath.match(/^\/tasks?\/(\d+)$/);
  if (mTask) return renderTaskDetail(root, Number(mTask[1]));
  if (cleanPath === '/history') return renderHistory(root);
  if (cleanPath === '/withdrawals') return renderWithdrawals(root);
  if (cleanPath === '/referrals') return renderReferrals(root);
  if (cleanPath === '/support') return renderSupport(root);
  if (cleanPath === '/profile') return renderProfile(root);
  if (cleanPath === '/profile/bank-info') return renderBankInfo(root);
  if (cleanPath === '/admin' || cleanPath.startsWith('/admin/')) {
    if (OX.user.role !== 'admin') return renderRoute('/tasks', true);
    return renderAdmin(root);
  }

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
    document.getElementById('ox-lightbox')?.classList.remove('open');
  }
});

(async () => {
  await bootstrapSession();
  await renderRoute(window.location.pathname + window.location.search, false);
})();
