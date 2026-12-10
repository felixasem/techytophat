'use strict';

window.TTH = (function () {
  let csrfToken = '';
  let currentMember = null;

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, val] of Object.entries(attrs)) {
      if (val === undefined || val === null || val === false) continue;
      if (key === 'className') {
        node.className = val;
      } else if (key === 'textContent') {
        node.textContent = String(val);
      } else if (key.startsWith('on') && typeof val === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), val);
      } else if (key === 'dataset' && typeof val === 'object') {
        for (const [dk, dv] of Object.entries(val)) {
          node.dataset[dk] = String(dv);
        }
      } else if (val === true) {
        node.setAttribute(key, '');
      } else {
        node.setAttribute(key, String(val));
      }
    }
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      if (child === null || child === undefined || child === false) continue;
      if (typeof child === 'string' || typeof child === 'number') {
        node.appendChild(document.createTextNode(String(child)));
      } else {
        node.appendChild(child);
      }
    }
    return node;
  }

  function svgEl(viewBox, paths, size = 20) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    for (const item of paths) {
      const shape = document.createElementNS(ns, item.tag);
      for (const [k, v] of Object.entries(item.attrs)) {
        shape.setAttribute(k, String(v));
      }
      svg.appendChild(shape);
    }
    return svg;
  }

  function createLogoSvg(size = 28) {
    return svgEl(
      '0 0 64 64',
      [
        { tag: 'rect', attrs: { width: 64, height: 64, rx: 16, fill: 'currentColor' } },
        { tag: 'path', attrs: { d: 'M16 44h32', stroke: '#66d4e8', 'stroke-width': 4.5, 'stroke-linecap': 'round' } },
        { tag: 'path', attrs: { d: 'M21 44V21a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v23', fill: 'var(--bg-card, #ffffff)' } },
        { tag: 'rect', attrs: { x: 21, y: 35, width: 22, height: 5, fill: '#66d4e8' } },
        { tag: 'circle', attrs: { cx: 49, cy: 17, r: 3.2, fill: '#66d4e8' } },
        { tag: 'path', attrs: { d: 'M43 21h4l2-4', stroke: '#66d4e8', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } }
      ],
      size
    );
  }

  function createBookmarkIcon(filled) {
    return svgEl(
      '0 0 24 24',
      [
        {
          tag: 'path',
          attrs: {
            d: 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z',
            fill: filled ? 'currentColor' : 'none',
            stroke: 'currentColor',
            'stroke-width': 2,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round'
          }
        }
      ],
      16
    );
  }

  function createExternalIcon() {
    return svgEl(
      '0 0 24 24',
      [
        { tag: 'path', attrs: { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
        { tag: 'polyline', attrs: { points: '15 3 21 3 21 9', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } },
        { tag: 'line', attrs: { x1: 10, y1: 14, x2: 21, y2: 3, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' } }
      ],
      14
    );
  }

  function createCloseIcon() {
    return svgEl(
      '0 0 24 24',
      [
        { tag: 'line', attrs: { x1: 18, y1: 6, x2: 6, y2: 18, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' } },
        { tag: 'line', attrs: { x1: 6, y1: 6, x2: 18, y2: 18, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' } }
      ],
      18
    );
  }

  function createThemeIcon(isDark) {
    if (isDark) {
      return svgEl(
        '0 0 24 24',
        [
          { tag: 'circle', attrs: { cx: 12, cy: 12, r: 5, stroke: 'currentColor', 'stroke-width': 2 } },
          { tag: 'path', attrs: { d: 'M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' } }
        ],
        17
      );
    }
    return svgEl(
      '0 0 24 24',
      [
        { tag: 'path', attrs: { d: 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } }
      ],
      17
    );
  }

  function initTheme() {
    const saved = localStorage.getItem('tth_theme');
    const theme = saved === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    syncThemeButtons();
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('tth_theme', next);
    syncThemeButtons();
  }

  function syncThemeButtons() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.textContent = '';
      btn.appendChild(createThemeIcon(isDark));
      btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    });
  }

  function hydrateBrandMarks() {
    document.querySelectorAll('[data-brand-mark]').forEach((slot) => {
      const size = Number(slot.dataset.size || 28);
      slot.textContent = '';
      slot.appendChild(createLogoSvg(size));
    });
  }

  function showToast(message) {
    let region = document.getElementById('toast-region');
    if (!region) {
      region = el('div', { id: 'toast-region', className: 'toast-region', role: 'status', 'aria-live': 'polite' });
      document.body.appendChild(region);
    }
    const toast = el('div', { className: 'toast', textContent: message });
    region.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3000);
  }

  function setCsrfToken(token) {
    if (token) csrfToken = token;
  }

  async function api(url, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = { Accept: 'application/json', ...(options.headers || {}) };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }

    const resp = await fetch(url, {
      method,
      headers,
      credentials: 'same-origin',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });

    let data = {};
    try {
      data = await resp.json();
    } catch {
      data = {};
    }

    if (resp.status === 401 && window.location.pathname !== '/') {
      window.location.href = `/?next=${encodeURIComponent(window.location.pathname)}`;
      throw new Error('Authentication required');
    }

    if (!resp.ok) {
      const err = new Error(data.error || `Request failed (${resp.status})`);
      err.status = resp.status;
      throw err;
    }
    return data;
  }

  function safeExternalUrl(raw) {
    try {
      const u = new URL(raw);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    } catch {
      return '#';
    }
    return '#';
  }

  function pricingBadgeClass(pricing) {
    if (pricing === 'Free') return 'badge badge-free';
    if (pricing === 'Open Source') return 'badge badge-os';
    if (pricing === 'Freemium') return 'badge badge-freemium';
    return 'badge badge-paid';
  }

  async function copyToClipboard(text, label = 'Copied to clipboard') {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = el('textarea', { className: 'copy-fallback-ta', value: text });
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(label);
      return true;
    } catch {
      showToast('Copy failed — please copy manually');
      return false;
    }
  }

  async function loadMemberShell() {
    const data = await api('/api/me');
    setCsrfToken(data.csrfToken);
    currentMember = data.member;

    const toolsBadge = document.getElementById('nav-tools-count');
    const libBadge = document.getElementById('nav-library-count');
    if (toolsBadge && data.stats) toolsBadge.textContent = String(data.stats.toolCount);
    if (libBadge && data.stats) libBadge.textContent = String(data.stats.resourceCount);

    const memberBtn = document.getElementById('member-menu-btn');
    if (memberBtn && currentMember) {
      memberBtn.textContent = '';
      const initial = (currentMember.name || 'T').trim().charAt(0).toUpperCase();
      memberBtn.appendChild(el('span', { className: 'member-avatar', textContent: initial }));
      memberBtn.appendChild(el('span', { textContent: currentMember.name.split(' ')[0] }));
      memberBtn.addEventListener('click', () => openProfileDrawer(data.savedCounts));
    }

    return data;
  }

  function openProfileDrawer(savedCounts = { tools: 0, resources: 0 }) {
    if (!currentMember) return;
    const existing = document.getElementById('profile-drawer');
    if (existing) existing.remove();

    const notifyCheckbox = el('input', { type: 'checkbox', checked: currentMember.notifyDrops });
    const newsCheckbox = el('input', { type: 'checkbox', checked: currentMember.newsletter });

    async function savePrefs() {
      try {
        const res = await api('/api/me/preferences', {
          method: 'PATCH',
          body: {
            notifyDrops: notifyCheckbox.checked,
            newsletter: newsCheckbox.checked
          }
        });
        currentMember = res.member;
        showToast('Preferences saved');
      } catch (err) {
        showToast(err.message);
      }
    }

    notifyCheckbox.addEventListener('change', savePrefs);
    newsCheckbox.addEventListener('change', savePrefs);

    const closeDrawer = () => backdrop.remove();

    const signOutBtn = el('button', {
      type: 'button',
      className: 'btn btn-outline',
      textContent: 'Sign out of TechyTopHat',
      onClick: async () => {
        try {
          await api('/api/signout', { method: 'POST' });
          window.location.href = '/';
        } catch (err) {
          showToast(err.message);
        }
      }
    });

    const panel = el('div', { className: 'drawer-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Member profile' }, [
      el('div', { className: 'modal-header' }, [
        el('div', {}, [
          el('h2', { className: 'modal-title', textContent: currentMember.name }),
          el('p', { className: 'card-cat', textContent: currentMember.email })
        ]),
        el('button', { type: 'button', className: 'btn-icon', 'aria-label': 'Close profile', onClick: closeDrawer }, [createCloseIcon()])
      ]),
      el('div', { className: 'badge-row' }, [
        el('span', { className: 'badge badge-os', textContent: currentMember.role }),
        el('span', { className: 'badge badge-neutral', textContent: currentMember.knowsCoding ? 'Coder' : 'No-Code Builder' }),
        el('span', { className: 'badge badge-neutral', textContent: currentMember.countryName })
      ]),
      el('div', { className: 'modal-section' }, [
        el('h4', { textContent: 'Your Saved Stack' }),
        el('div', { className: 'badge-row' }, [
          el('a', { href: '/tools?saved=true', className: 'btn btn-outline btn-sm', textContent: `Saved Tools (${savedCounts.tools})` }),
          el('a', { href: '/library?saved=true', className: 'btn btn-outline btn-sm', textContent: `Saved Resources (${savedCounts.resources})` })
        ])
      ]),
      el('div', { className: 'modal-section' }, [
        el('h4', { textContent: 'Email Preferences' }),
        el('div', { className: 'checkbox-list' }, [
          el('label', { className: 'checkbox-item' }, [
            notifyCheckbox,
            el('span', {}, ['Email me when new resources go live'])
          ]),
          el('label', { className: 'checkbox-item' }, [
            newsCheckbox,
            el('span', {}, [
              'Subscribe to the TechyTopHat newsletter',
              el('span', { className: 'checkbox-sub', textContent: 'Weekly AI updates and new workflows' })
            ])
          ])
        ])
      ]),
      el('div', { className: 'modal-section drawer-footer' }, [signOutBtn])
    ]);

    const backdrop = el(
      'div',
      {
        id: 'profile-drawer',
        className: 'drawer-backdrop',
        onClick: (e) => {
          if (e.target === backdrop) closeDrawer();
        }
      },
      [panel]
    );

    document.body.appendChild(backdrop);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    hydrateBrandMarks();
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', toggleTheme);
    });
  });

  return {
    el,
    svgEl,
    createLogoSvg,
    createBookmarkIcon,
    createExternalIcon,
    createCloseIcon,
    showToast,
    setCsrfToken,
    api,
    safeExternalUrl,
    pricingBadgeClass,
    copyToClipboard,
    loadMemberShell
  };
})();
