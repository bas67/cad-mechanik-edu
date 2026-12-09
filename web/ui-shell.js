/* CAD Mechanik EDU 2.13.0 — interface shell: menus, panels, collapsible tool groups, toasts.
   Presentation only: every action is delegated to the existing buttons handled by app.js. */
(function() {
  'use strict';
  const $ = id => document.getElementById(id);
  const t = s => globalThis.CadLocale?.t(s) ?? s;
  const UI_KEY = 'cad-mechanik-edu-ui-v1';
  const isDesktop = () => !!window.cadDesktop;
  let state = {};
  try {
    state = JSON.parse(localStorage.getItem(UI_KEY) || '{}') || {};
  } catch {
    state = {};
  }
  const persist = () => {
    try {
      localStorage.setItem(UI_KEY, JSON.stringify(state));
    } catch {}
  };
  const anyDialogOpen = () => !!document.querySelector('dialog[open]');
  const typing = () => ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName) || document
    .activeElement?.isContentEditable;
  const relayout = () => requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));

  /* ---------- Toast ---------- */
  let toastTimer = 0;

  function toast(message, actionLabel, action, ms = 6000) {
    const box = $('toast');
    if (!box) return;
    $('toastText').textContent = t(message);
    const btn = $('toastAction');
    btn.hidden = !actionLabel;
    if (actionLabel) {
      btn.textContent = t(actionLabel);
      btn.onclick = () => {
        hide();
        action?.();
      };
    }
    box.hidden = false;
    requestAnimationFrame(() => box.classList.add('show'));
    clearTimeout(toastTimer);
    if (ms) toastTimer = setTimeout(hide, ms);

    function hide() {
      box.classList.remove('show');
      setTimeout(() => {
        box.hidden = true;
      }, 200);
    }
    $('toastClose').onclick = hide;
  }
  window.CadToast = toast;

  /* ---------- Menubar ---------- */
  const menus = [...document.querySelectorAll('.menubar .menu')];
  let openMenu = null;

  function closeMenus(focusButton) {
    if (!openMenu) return;
    const btn = openMenu.querySelector('.menuBtn');
    openMenu.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    if (focusButton) btn.focus();
    openMenu = null;
  }

  function showMenu(menu, focusFirst) {
    if (openMenu && openMenu !== menu) closeMenus();
    menu.classList.add('open');
    menu.querySelector('.menuBtn').setAttribute('aria-expanded', 'true');
    openMenu = menu;
    if (focusFirst) items(menu)[0]?.focus();
  }
  const items = menu => [...menu.querySelectorAll('.menuPanel > button:not([hidden]):not(:disabled)')];
  for (const menu of menus) {
    const btn = menu.querySelector('.menuBtn');
    btn.addEventListener('click', e => {
      e.stopPropagation();
      openMenu === menu ? closeMenus() : showMenu(menu);
    });
    btn.addEventListener('mouseenter', () => {
      if (openMenu && openMenu !== menu && matchMedia('(hover:hover)').matches) showMenu(menu);
    });
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        showMenu(menu, true);
      }
    });
    menu.querySelector('.menuPanel').addEventListener('click', e => {
      if (e.target.closest('button')) {
        closeMenus();
        document.querySelector('.menubar')?.classList.remove('open');
        $('menuToggle')?.setAttribute('aria-expanded', 'false');
      }
    });
    menu.querySelector('.menuPanel').addEventListener('keydown', e => {
      const list = items(menu),
        i = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        list[(i + 1) % list.length]?.focus();
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        list[(i - 1 + list.length) % list.length]?.focus();
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const j = menus.indexOf(menu),
          next = menus[(j + (e.key === 'ArrowRight' ? 1 : -1) + menus.length) % menus.length];
        showMenu(next, true);
      }
    });
  }
  document.addEventListener('click', e => {
    if (openMenu && !openMenu.contains(e.target)) closeMenus();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && openMenu) {
      e.stopPropagation();
      e.preventDefault();
      closeMenus(true);
    }
  }, true);

  // Mobile hamburger
  const toggle = $('menuToggle'),
    bar = $('menubar');
  toggle?.addEventListener('click', e => {
    e.stopPropagation();
    const open = !bar.classList.contains('open');
    bar.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', e => {
    if (bar?.classList.contains('open') && !bar.contains(e.target) && e.target !== toggle) {
      bar.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  // Ctrl+N cannot be intercepted in browsers (it opens a new window) – show it only in the desktop app.
  if (!isDesktop()) document.querySelector('#new kbd')?.remove();
  if (/Mac|iPhone|iPad/.test(navigator.platform || '')) document.querySelectorAll('.menuPanel kbd').forEach(k => {
    k.textContent = k.textContent.replace('Ctrl+', '⌘');
  });

  // Proxy buttons: data-click / data-export / data-mirror
  document.querySelectorAll('[data-click]').forEach(b => b.addEventListener('click', () => $(b.dataset.click)
  ?.click()));
  document.querySelectorAll('[data-export]').forEach(b => b.addEventListener('click', () => {
    const sel = $('export');
    sel.value = b.dataset.export;
    sel.dispatchEvent(new Event('change', {
      bubbles: true
    }));
  }));
  document.querySelectorAll('[data-mirror]').forEach(b => {
    const src = $(b.dataset.mirror);
    if (!src) return;
    const sync = () => {
      b.disabled = src.disabled;
    };
    sync();
    new MutationObserver(sync).observe(src, {
      attributes: true,
      attributeFilter: ['disabled']
    });
  });

  /* ---------- Panels (tools / right / console) ---------- */
  state.hidden = state.hidden || {};

  function applyPanels() {
    for (const p of ['tools', 'right', 'console']) {
      document.body.classList.toggle('hide-' + p, !!state.hidden[p]);
      document.querySelectorAll(`[data-toggle-panel="${p}"]`).forEach(b => b.setAttribute('aria-checked', String(!
        state.hidden[p])));
    }
    relayout();
  }

  function togglePanel(p) {
    state.hidden[p] = !state.hidden[p];
    persist();
    applyPanels();
  }
  if (window.cadDesktop?.onMenu) window.cadDesktop.onMenu(a => {
    if (typeof a === 'string' && a.startsWith('panel:')) togglePanel(a.slice(6));
  });
  document.querySelectorAll('[data-toggle-panel]').forEach(b => {
    b.setAttribute('role', 'menuitemcheckbox');
    b.addEventListener('click', () => togglePanel(b.dataset.togglePanel));
  });
  applyPanels();

  /* ---------- Tool buttons ---------- */
  const ICONS = {
    select: 'M4 2.5v10.5l3-3 2.2 4.5 1.8-.9-2.2-4.4H13z',
    pan: 'M8 1.5v13M1.5 8h13M8 1.5 6.2 3.3M8 1.5l1.8 1.8M8 14.5l-1.8-1.8M8 14.5l1.8-1.8M1.5 8l1.8-1.8M1.5 8l1.8 1.8M14.5 8l-1.8-1.8M14.5 8l-1.8 1.8',
    line: 'M2.5 13.5 13.5 2.5M2.5 13.5h0M13.5 2.5h0',
    poly: 'M2 13 5.5 5l4 6L14 3',
    rect: 'M2.5 4h11v8h-11z',
    circle: 'M8 2.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11z',
    arc: 'M2.5 12a5.5 5.5 0 0 1 11 0',
    polygon: 'M8 2l5.2 3v6L8 14l-5.2-3V5z',
    measure: 'M2 11.5 11.5 2l2.5 2.5L4.5 14zM5 9.5l1 1M7 7.5l1.5 1.5M9 5.5l1 1',
    dim: 'M2 4v8M14 4v8M2 8h12M2 8l2-1.5M2 8l2 1.5M14 8l-2-1.5M14 8l-2 1.5',
    dimaligned: 'M2 10 10 2M6 14 14 6M3.5 12.5 12.5 3.5',
    dimhorizontal: 'M2 3v10M14 3v10M2 11h12M2 11l2-1.4M14 11l-2-1.4M5 5h6',
    dimvertical: 'M3 2h10M3 14h10M11 2v12M11 2l-1.4 2M11 14l-1.4-2M5 5v6',
    text: 'M3 3.5h10M8 3.5v10M6 13.5h4',
    move: 'M8 1.5v13M1.5 8h13M8 1.5 6.2 3.3M8 1.5l1.8 1.8M8 14.5l-1.8-1.8M8 14.5l1.8-1.8M1.5 8l1.8-1.8M1.5 8l1.8 1.8M14.5 8l-1.8-1.8M14.5 8l-1.8 1.8',
    copy: 'M5.5 5.5h8v8h-8zM2.5 10.5v-8h8',
    rotate: 'M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3',
    mirror: 'M8 1.5v13M6 4 2 12h4zM10 4l4 8h-4z',
    paste: 'M5 2.5h6v2H5zM4 3.5H2.5v11h11v-11H12M5.5 8h5M5.5 10.5h5',
    area: 'M2.5 4.5 7 2l6.5 3v8l-8 1-3-3zM8 6.5v3M6.5 8h3',
    dimrough: 'M2 9l2 4 4.5-10H14M2.8 10.6h3.2',
    dimgdt: 'M1.5 5h13v6h-13zM6 5v6M3.8 6.5v3M2.6 9.5h2.4',
    dimdatum: 'M8 14.5 5.5 10.5h5zM8 10.5V8M5 2.5h6V8H5z',
    dimcont: 'M2 4v8M8 4v8M14 4v8M2 9h12M2 9l1.6-1.2M8 9l-1.6-1.2M8 9l1.6-1.2M14 9l-1.6-1.2',
    dimbase: 'M2 3v11M8 6v8M14 3v11M2 12h6M2 6h12M2 12l1.6-1.2M8 12l-1.6-1.2M2 6l1.6-1.2M14 6l-1.6-1.2',
    hatchpick: 'M2.5 2.5h11v11h-11zM2.5 8 8 2.5M2.5 13.5l11-11M8 13.5l5.5-5.5'
  };

  function icon(d) {
    const ns = 'http://www.w3.org/2000/svg',
      svg = document.createElementNS(ns, 'svg'),
      p = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'none');
    p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '1.5');
    p.setAttribute('stroke-linecap', 'round');
    p.setAttribute('stroke-linejoin', 'round');
    svg.append(p);
    return svg;
  }
  const desc = new Map();
  try {
    if (typeof tools !== 'undefined')
      for (const [id, , , hint] of tools) desc.set(id, hint);
  } catch {}
  const dimBox = $('dimTools'),
    modBody = document.querySelector('[data-grp="modify"] .grpBody');
  let modBox = null;
  if (modBody) {
    modBox = document.createElement('div');
    modBox.id = 'modTools';
    modBody.prepend(modBox);
  }
  document.querySelectorAll('#tools [data-tool]').forEach(b => {
    const id = b.dataset.tool;
    if (dimBox && /^dim./.test(id)) dimBox.append(b);
    if (modBox && ['move', 'copy', 'rotate', 'mirror', 'paste'].includes(id)) modBox.append(b);
    const m = b.textContent.match(/^(\S+)\s+(.*?)(?:\s+\(([^)]+)\))?$/);
    if (m) {
      b.textContent = '';
      const ic = document.createElement('span');
      ic.className = 'ic';
      ic.setAttribute('aria-hidden', 'true');
      if (ICONS[id]) ic.append(icon(ICONS[id]));
      else ic.textContent = m[1];
      const lb = document.createElement('span');
      lb.className = 'lb';
      lb.textContent = m[2];
      b.append(ic, lb);
      if (m[3]) {
        const k = document.createElement('kbd');
        k.textContent = m[3];
        b.append(k);
        b.setAttribute('aria-keyshortcuts', m[3]);
      }
    }
    if (desc.has(id)) b.title = t(desc.get(id));
  });
  if (dimBox && !dimBox.children.length) dimBox.remove();
  // Command buttons: move the "(COMMAND)" suffix into a subtle tag
  document.querySelectorAll('.tools .grpBody > button').forEach(b => {
    const m = b.textContent.match(/^(.*?)\s*\(([A-Z]{3,})\)$/);
    if (m) {
      b.textContent = '';
      const lb = document.createElement('span');
      lb.className = 'lb';
      lb.textContent = m[1];
      const c = document.createElement('code');
      c.textContent = m[2];
      b.append(lb, c);
      b.title = m[2];
    }
  });

  /* ---------- Collapsible groups ---------- */
  state.groups = state.groups || {};
  document.querySelectorAll('.tools .grp').forEach(g => {
    const key = g.dataset.grp,
      head = g.querySelector('.grpHead');
    if (key in state.groups) g.classList.toggle('collapsed', !!state.groups[key]);
    head.setAttribute('aria-expanded', String(!g.classList.contains('collapsed')));
    head.addEventListener('click', () => {
      const c = g.classList.toggle('collapsed');
      head.setAttribute('aria-expanded', String(!c));
      state.groups[key] = c;
      persist();
    });
  });

  /* ---------- Keyboard ---------- */
  document.addEventListener('keydown', e => {
    if (anyDialogOpen()) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && !isDesktop()) {
      const target = {
        s: 'save',
        o: 'load'
      } [k];
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        $(target).click();
      }
      return;
    }
    if (!e.ctrlKey && !e.metaKey && !e.altKey && k === 'f' && !typing()) {
      e.preventDefault();
      $('fit').click();
    }
  }, true);

  /* ---------- Unsaved hint before closing the tab (web) ---------- */
  // The drawing is auto-saved locally; we only remind about it once per session on first edit.
  let reminded = false;
  const status = $('status');
  if (status && !isDesktop()) new MutationObserver(() => {
    if (reminded || !/^[1-9]/.test(status.textContent)) return;
    reminded = true;
    if (!state.autosaveSeen) {
      state.autosaveSeen = true;
      persist();
      toast(
        'Rysunek zapisuje się automatycznie w tej przeglądarce. Do oddania pracy i kopii użyj Plik → Zapisz projekt (Ctrl+S).',
        '', null, 9000);
    }
  }).observe(status, {
    childList: true,
    characterData: true,
    subtree: true
  });

  /* ---------- PWA update notice ---------- */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) toast('Dostępna jest nowa wersja CAD Mechanik EDU. Zapisz projekt i odśwież stronę.',
        'Odśwież', () => location.reload(), 0);
    });
  }
})();
