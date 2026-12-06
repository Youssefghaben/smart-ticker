/* Smart Ticker 1.7 — shared core for the new modules (window.STS).
 * Loaded first (file-name order), right after the 1.6.2 main script: VIEWS and window.PRO13 exist, the DOM is parsed
 * up to this script, DOMContentLoaded has not fired yet.
 *
 * What lives here (small, dependency-free, used by every 1.7 module):
 *   STS.store      safe localStorage JSON          STS.on/off/emit   event bus
 *   STS.i18n       Arabic strings for new UI       STS.el            tiny DOM builder
 *   STS.layer()    overlay root outside #app       STS.toast / dialog / confirm / prompt / menu (popup menu)
 *   STS.anim       open / close animations         STS.theme         'dark' | 'light' (+ token class for new UI)
 *   STS.fmt        number formatting               STS.features      feature flags (local + admin/cloud)
 *   STS.link       symbol link groups              registries: STS.menus, STS.ctxItems, STS.windows, STS.settingsSections
 *   STS.ready(fn)  after the first screen mounted  STS.view() / STS.inst(view)
 * Never put new UI inside #app: the view renderer patches #app and removes foreign nodes. Use STS.layer().
 */
(function () {
  'use strict';
  if (window.STS && window.STS.__core) { return; }
  const STS = window.STS = Object.assign(window.STS || {}, { __core: 1, version: '2.5.3' });
  // 1.9.7: a popup / floating Pro Chart is a copy of the app inside the main window; it skips the background work
  // (recording, saving, alerts, heartbeat) that the main window already does
  try { const q0 = new URLSearchParams(location.search); STS.embedded = q0.get('embed') === '1' && window.parent !== window; STS.solo = !!q0.get('solo'); } catch (e) { STS.embedded = false; STS.solo = false; }
  // 2.4: window kind on <html> (main window or a popup / floating chart), for rules that must survive redraws
  document.documentElement.classList.add(STS.embedded ? 'sx-embed-win' : STS.solo ? 'sx-solo-win' : 'sx-main-win');

  // ---------- storage ----------
  STS.store = {
    get(k, d) { try { const v = window.localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    raw(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    setRaw(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    del(k) { try { window.localStorage.removeItem(k); } catch (e) { /* blocked */ } },
  };

  // ---------- event bus ----------
  // Known events: 'symbol' {symbol, source, group}, 'view' {id}, 'theme' {theme}, 'lang' {lang}, 'signin' {user},
  // 'signout', 'order' {order}, 'fill' {order}, 'alert' {alert}, 'features', 'cloud' {state}, 'config' {config}
  const LS = Object.create(null);
  STS.on = (ev, fn) => { (LS[ev] || (LS[ev] = [])).push(fn); return () => STS.off(ev, fn); };
  STS.off = (ev, fn) => { const a = LS[ev]; if (a) { const i = a.indexOf(fn); if (i >= 0) { a.splice(i, 1); } } };
  STS.emit = (ev, data) => {
    (LS[ev] || []).slice().forEach((fn) => { try { fn(data); } catch (e) { console.error('[STS] handler for "' + ev + '" failed', e); } });
  };

  // ---------- i18n (the app translates DOM text through window.__stsI18n.D, English -> Arabic) ----------
  const DICT = Object.create(null);
  const mergeDict = () => { const I = window.__stsI18n; if (I && I.D) { Object.assign(I.D, DICT); return true; } return false; };
  STS.i18n = {
    // register Arabic for English UI strings; numbers inside strings use {0}, {1} ... like the app's dictionary
    add(d) { Object.assign(DICT, d); mergeDict(); },
    lang() { const I = window.__stsI18n; if (I && I.lang) { return I.lang; } return STS.store.raw('sts.lang') === 'ar' ? 'ar' : 'en'; },
    rtl() { return STS.i18n.lang() === 'ar'; },
    // translate now (for canvas text, title attributes set by code, etc.)
    t(en) { if (STS.i18n.lang() !== 'ar') { return en; } const I = window.__stsI18n; return (I && I.D && I.D[en]) || DICT[en] || en; },
    // 1.9 (item 6): translate a whole block of new UI (text, tooltips, placeholders) in Arabic mode; exact strings only
    tree(root) {
      if (!root || STS.i18n.lang() !== 'ar') { return; } const I = window.__stsI18n; const D = (I && I.D) || {};
      const tr = (s) => { const k = String(s).replace(/\s+/g, ' ').trim(); if (!k || !/[A-Za-z]/.test(k)) { return null; } const v = D[k] || DICT[k]; if (v) { return String(s).replace(k, v); } const m = /^(\d[\d,.]*) \/ (\d[\d,.]*) bars$/.exec(k); return m ? m[1] + ' / ' + m[2] + ' شمعة' : null; };
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; const todo = [];
      while ((n = w.nextNode())) { const p = n.parentElement; if (p && p.closest('input, textarea, code, .sx-num, .sx-notr')) { continue; } const v = tr(n.textContent); if (v != null && v !== n.textContent) { todo.push([n, v]); } }
      todo.forEach((x) => { x[0].textContent = x[1]; });
      root.querySelectorAll && root.querySelectorAll('[title],[placeholder],[aria-label]').forEach((e) => { ['title', 'placeholder', 'aria-label'].forEach((a) => { const s = e.getAttribute(a); if (s) { const v = tr(s); if (v) { e.setAttribute(a, v); } } }); });
    },
  };
  (function waitI18n(n) { if (!mergeDict() && n < 600) { setTimeout(() => waitI18n(n + 1), 100); } })(0);
  window.addEventListener('sts-lang', () => STS.emit('lang', { lang: STS.i18n.lang() }));

  // ---------- DOM ----------
  // STS.el('div', {class:'x', style:{...}|'css', text:'..', html:'..', on:{click:fn}, attrs..., dataset:{}}, [children])
  STS.el = function el(tag, a, kids) {
    const ns = /^(svg|path|g|line|rect|circle|polyline|polygon|text|defs|linearGradient|stop|clipPath|tspan)$/.test(tag) ? 'http://www.w3.org/2000/svg' : null;
    const e = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
    const o = a || {};
    Object.keys(o).forEach((k) => {
      const v = o[k];
      if (v == null || v === false) { return; }
      if (k === 'class') { e.setAttribute('class', v); } else if (k === 'style') { if (typeof v === 'string') { e.style.cssText = v; } else { Object.assign(e.style, v); } } else if (k === 'text') { e.textContent = v; } else if (k === 'html') { e.innerHTML = v; } else if (k === 'on') { Object.keys(v).forEach((t) => e.addEventListener(t, v[t])); } else if (k === 'dataset') { Object.assign(e.dataset, v); } else if (k === 'value' && 'value' in e) { e.value = v; } else if (k === 'checked' && 'checked' in e) { e.checked = !!v; } else { e.setAttribute(k, v === true ? '' : v); }
    });
    (Array.isArray(kids) ? kids : kids != null ? [kids] : []).forEach((c) => { if (c == null || c === false) { return; } e.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c); });
    return e;
  };
  STS.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  STS.uid = (p) => (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  STS.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- theme: one switch for the whole app (the theme module drives the views; this keeps new UI in step) ----------
  STS.theme = {
    get() { const t = document.documentElement.getAttribute('data-sts-theme'); if (t === 'dark' || t === 'light') { return t; } const s = STS.store.get('sts.theme', null); return s === 'dark' ? 'dark' : 'light'; },
    cls() { return STS.theme.get() === 'dark' ? 't-dark' : 't-bright'; },
    // set by the theme module; anything can call it
    set(t) { const v = t === 'dark' ? 'dark' : 'light'; document.documentElement.setAttribute('data-sts-theme', v); STS.store.set('sts.theme', v); syncLayer(); STS.emit('theme', { theme: v }); },
  };
  // ---------- overlay layer: dialogs, toasts, menus, new floating panels ----------
  let layer = null;
  function syncLayer() { if (layer) { layer.className = 'sx-layer ' + STS.theme.cls(); layer.setAttribute('dir', STS.i18n.rtl() ? 'rtl' : 'ltr'); } }
  STS.layer = () => {
    if (!layer || !layer.isConnected) {
      layer = document.getElementById('sts-layer') || STS.el('div', { id: 'sts-layer' });
      if (!layer.isConnected) { (document.body || document.documentElement).appendChild(layer); }
      syncLayer();
    }
    return layer;
  };
  STS.on('lang', syncLayer);

  // ---------- animations (Web Animations API; respects "reduce motion") ----------
  const reduce = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches || STS.store.get('sts.ui', {}).motion === false; } catch (e) { return false; } };
  const KF = {
    pop: [{ opacity: 0, transform: 'translateY(6px) scale(.97)' }, { opacity: 1, transform: 'none' }],
    fade: [{ opacity: 0 }, { opacity: 1 }],
    slideUp: [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
    slideDown: [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }],
    tab: [{ opacity: 0, transform: 'translateY(4px) scaleX(.6)', maxWidth: '0px' }, { opacity: 1, transform: 'none', maxWidth: '320px' }],
    zoom: [{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }],
  };
  STS.anim = {
    reduce,
    in(el, kind, ms) { if (!el || !el.animate || reduce()) { return Promise.resolve(); } const a = el.animate(KF[kind || 'pop'] || KF.pop, { duration: ms || 180, easing: 'cubic-bezier(.2,.8,.2,1)' }); return a.finished.catch(() => { }); },
    out(el, kind, ms) { if (!el || !el.animate || reduce()) { return Promise.resolve(); } const a = el.animate((KF[kind || 'pop'] || KF.pop).slice().reverse(), { duration: ms || 140, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }); return a.finished.catch(() => { }); },
  };

  // ---------- toast ----------
  STS.toast = function toast(msg, opt) {
    const o = typeof opt === 'string' ? { level: opt } : (opt || {});
    let box = document.getElementById('sx-toasts');
    if (!box || !box.isConnected) { box = STS.el('div', { id: 'sx-toasts', class: 'sx-toasts', role: 'status', 'aria-live': 'polite' }); STS.layer().appendChild(box); }
    const t = STS.el('div', { class: 'sx-toast sx-' + (o.level || 'info') }, [STS.el('span', { class: 'sx-toast-msg', text: String(msg) })]);
    if (o.action) { t.appendChild(STS.el('button', { type: 'button', class: 'sx-toast-act', text: o.action.label, on: { click: () => { try { o.action.run(); } finally { close(); } } } })); }
    t.appendChild(STS.el('button', { type: 'button', class: 'sx-toast-x', 'aria-label': 'Close', text: '×', on: { click: () => close() } }));
    box.appendChild(t); STS.anim.in(t, 'slideUp');
    let done = false;
    const close = () => { if (done) { return; } done = true; STS.anim.out(t, 'slideUp').then(() => t.remove()); };
    if (o.timeout !== 0) { setTimeout(close, o.timeout || (o.level === 'error' ? 7000 : 3800)); }
    return { close };
  };

  // ---------- dialog (modal or not), confirm, prompt ----------
  // STS.dialog({title, body: Node|string, buttons:[{label, primary, danger, run(close) -> false keeps open}], width, modal, onClose, className})
  const OPEN = [];
  STS.dialog = function dialog(o) {
    const L = STS.layer();
    const back = o.modal === false ? null : STS.el('div', { class: 'sx-backdrop' });
    const body = typeof o.body === 'string' ? STS.el('div', { class: 'sx-dlg-text', text: o.body }) : (o.body || STS.el('div'));
    const head = STS.el('div', { class: 'sx-dlg-head' }, [STS.el('div', { class: 'sx-dlg-title', text: o.title || '' }), STS.el('button', { type: 'button', class: 'sx-icon-btn', 'aria-label': 'Close', text: '×', on: { click: () => close() } })]);
    const foot = STS.el('div', { class: 'sx-dlg-foot' });
    const box = STS.el('div', { class: 'sx-dialog ' + (o.className || ''), role: 'dialog', 'aria-modal': o.modal === false ? 'false' : 'true', style: { width: (o.width || 460) + 'px' } }, [head, STS.el('div', { class: 'sx-dlg-body' }, [body]), foot]);
    (o.buttons || []).forEach((b) => {
      foot.appendChild(STS.el('button', { type: 'button', class: 'sx-btn' + (b.primary ? ' sx-primary' : '') + (b.danger ? ' sx-danger' : ''), text: b.label, on: { click: () => { const r = b.run ? b.run(close) : undefined; if (r !== false) { close(); } } } }));
    });
    if (!foot.children.length) { foot.remove(); }
    if (back) { L.appendChild(back); back.addEventListener('mousedown', (e) => { if (e.target === back && o.dismissable !== false) { close(); } }); STS.anim.in(back, 'fade', 120); }
    L.appendChild(box); STS.anim.in(box, 'zoom');
    let closed = false;
    const onKey = (e) => { if (e.key === 'Escape' && OPEN[OPEN.length - 1] === api) { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey, true);
    function close(v) {
      if (closed) { return; } closed = true;
      document.removeEventListener('keydown', onKey, true);
      const i = OPEN.indexOf(api); if (i >= 0) { OPEN.splice(i, 1); }
      Promise.all([STS.anim.out(box, 'zoom'), back ? STS.anim.out(back, 'fade', 120) : null]).then(() => { box.remove(); if (back) { back.remove(); } });
      if (o.onClose) { try { o.onClose(v); } catch (e) { console.error(e); } }
    }
    const api = { el: box, body, close };
    OPEN.push(api);
    setTimeout(() => { const f = box.querySelector('[autofocus],input,select,textarea,button.sx-primary'); if (f) { try { f.focus(); } catch (e) { /* ignore */ } } }, 30);
    return api;
  };
  STS.confirm = (title, msg, ok, danger) => new Promise((res) => {
    let v = false;
    STS.dialog({ title, body: msg, width: 420, onClose: () => res(v), buttons: [{ label: 'Cancel' }, { label: ok || 'OK', primary: !danger, danger: !!danger, run: () => { v = true; } }] });
  });
  STS.prompt = (title, label, value, ok) => new Promise((res) => {
    let v = null;
    const inp = STS.el('input', { class: 'sx-input', type: 'text', value: value || '', autofocus: true });
    const body = STS.el('label', { class: 'sx-field' }, [STS.el('span', { text: label || '' }), inp]);
    const d = STS.dialog({ title, body, width: 420, onClose: () => res(v), buttons: [{ label: 'Cancel' }, { label: ok || 'OK', primary: true, run: () => { v = inp.value; } }] });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { v = inp.value; d.close(); } });
  });

  // ---------- popup menu (right-click menus, dropdowns) ----------
  // STS.menu(x, y, items)  items: [{label, shortcut, icon, disabled, checked, danger, run}, '-' (separator), {label, items:[...]} (sub menu)]
  let openMenu = null;
  STS.menu = function menu(x, y, items, opt) {
    if (openMenu) { openMenu.close(); }
    const L = STS.layer();
    const build = (list) => {
      const m = STS.el('div', { class: 'sx-menu', role: 'menu' });
      list.forEach((it) => {
        if (it === '-' || (it && it.sep)) { m.appendChild(STS.el('div', { class: 'sx-menu-sep' })); return; }
        if (!it || it.hidden) { return; }
        if (it.header) { m.appendChild(STS.el('div', { class: 'sx-menu-head', text: it.header })); return; }
        const row = STS.el('button', { type: 'button', class: 'sx-menu-item' + (it.danger ? ' sx-danger' : '') + (it.items ? ' sx-has-sub' : ''), role: 'menuitem', disabled: !!it.disabled }, [
          STS.el('span', { class: 'sx-menu-ic', text: it.checked ? '✓' : (it.icon || '') }),
          STS.el('span', { class: 'sx-menu-lb', text: it.label }),
          STS.el('span', { class: 'sx-menu-sc', text: it.items ? '›' : (it.shortcut || '') }),
        ]);
        if (it.title) { row.title = it.title; }
        if (it.items) {
          let sub = null;
          row.addEventListener('mouseenter', () => { m.querySelectorAll('.sx-menu').forEach((s) => s.remove()); sub = build(it.items); sub.classList.add('sx-sub'); m.appendChild(sub); const r = row.getBoundingClientRect(); place(sub, STS.i18n.rtl() ? r.left - sub.offsetWidth : r.right, r.top - 4, true); });
        } else {
          row.addEventListener('mouseenter', () => { m.querySelectorAll(':scope > .sx-menu').forEach((s) => s.remove()); });
          row.addEventListener('click', (e) => { e.stopPropagation(); api.close(); if (it.run) { try { it.run(); } catch (err) { console.error(err); STS.toast(String(err.message || err), 'error'); } } });
        }
        m.appendChild(row);
      });
      return m;
    };
    const place = (m, px, py, fixed) => {
      m.style.position = 'fixed'; m.style.left = '0px'; m.style.top = '0px';
      const w = m.offsetWidth; const h = m.offsetHeight;
      // 1.9.7: the layer is scaled by the text size (Display › Auto / 110 % …): mouse positions are screen pixels
      const z = Number(L.style.zoom) || 1;
      const vx = window.innerWidth / z; const vy = window.innerHeight / z;
      let lx = px / z; let ly = py / z;
      if (!fixed && STS.i18n.rtl()) { lx = px - w; }
      if (lx + w > vx - 4) { lx = Math.max(4, vx - w - 4); }
      if (lx < 4) { lx = 4; }
      if (ly + h > vy - 4) { ly = Math.max(4, vy - h - 4); }
      m.style.left = lx + 'px'; m.style.top = ly + 'px';
    };
    const root = build(items);
    L.appendChild(root); place(root, x, y); STS.anim.in(root, 'pop', 120);
    const away = (e) => { if (!root.contains(e.target)) { api.close(); } };
    const esc = (e) => { if (e.key === 'Escape') { api.close(); } };
    setTimeout(() => { document.addEventListener('mousedown', away, true); document.addEventListener('keydown', esc, true); window.addEventListener('blur', api.close); window.addEventListener('resize', api.close); }, 0);
    const api = {
      el: root,
      close() {
        if (api.closed) { return; } api.closed = true; if (openMenu === api) { openMenu = null; }
        document.removeEventListener('mousedown', away, true); document.removeEventListener('keydown', esc, true); window.removeEventListener('blur', api.close); window.removeEventListener('resize', api.close);
        root.remove(); if (opt && opt.onClose) { opt.onClose(); }
      },
    };
    openMenu = api;
    return api;
  };

  // ---------- number formatting ----------
  STS.fmt = {
    num(v, d) { if (v == null || !isFinite(v)) { return '—'; } return Number(v).toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); },
    int(v) { return STS.fmt.num(v, 0); },
    pct(v, d) { if (v == null || !isFinite(v)) { return '—'; } return (v > 0 ? '+' : '') + Number(v).toFixed(d == null ? 2 : d) + '%'; },
    chg(v, d) { if (v == null || !isFinite(v)) { return '—'; } return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); },
    big(v) { if (v == null || !isFinite(v)) { return '—'; } const a = Math.abs(v); const s = v < 0 ? '−' : ''; if (a >= 1e9) { return s + (a / 1e9).toFixed(2) + 'B'; } if (a >= 1e6) { return s + (a / 1e6).toFixed(2) + 'M'; } if (a >= 1e3) { return s + (a / 1e3).toFixed(1) + 'K'; } return s + a.toFixed(0); },
    sar(v) { return STS.fmt.num(v, 2) + ' SAR'; },
    time(t) { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleTimeString('en-GB', { hour12: false }); },
    date(t) { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); },
  };

  // ---------- feature flags: user's local switches + admin (cloud) switches; admin "false" always wins ----------
  STS.features = {
    local: STS.store.get('sts.features', {}) || {},
    remote: {},
    on(f) { if (this.remote[f] === false) { return false; } if (this.local[f] === false) { return false; } return true; },
    setLocal(f, v) { this.local[f] = !!v; STS.store.set('sts.features', this.local); STS.emit('features', { f, v }); },
    setRemote(map) { this.remote = map || {}; STS.emit('features', { remote: true }); },
  };

  // ---------- symbol link groups (Market Watch <-> floating windows <-> Pro Chart) ----------
  // group: 'none' | 'red' | 'green' | 'blue' | 'amber' | 'all'.  Market Watch selection drives 'all' and its own colour.
  STS.link = {
    COLORS: { red: '#E5484D', green: '#12A150', blue: '#1463FF', amber: '#F59E0B' },
    cur: STS.store.get('sts.link', {}) || {},
    get(g) { return this.cur[g || 'all'] || null; },
    set(g, symbol, source) { const k = g || 'all'; if (!symbol || this.cur[k] === symbol) { return; } this.cur[k] = symbol; STS.store.set('sts.link', this.cur); STS.emit('symbol', { symbol, group: k, source: source || '' }); },
  };

  // ---------- registries (the module that owns a menu / window manager / settings renders these) ----------
  function registry(name, idKey) {
    const items = [];
    return {
      items,
      add(it) { const id = it[idKey]; const i = items.findIndex((x) => x[idKey] === id); if (i >= 0) { items[i] = it; } else { items.push(it); } STS.emit(name, { added: it }); return it; },
      remove(id) { const i = items.findIndex((x) => x[idKey] === id); if (i >= 0) { items.splice(i, 1); STS.emit(name, { removed: id }); } },
      get(id) { return items.find((x) => x[idKey] === id) || null; },
      list(filter) { return items.filter((x) => (!x.feature || STS.features.on(x.feature)) && (!filter || filter(x))); },
    };
  }
  // main menu items: {id, menu:'FILE'|'MARKET'|'TRADE'|'QUOTE'|'ANALYZE'|'TOOLS'|'VIEW', group, label, shortcut, feature, run()}
  STS.menus = registry('menus', 'id');
  // right-click items on a symbol: {id, label, group, feature, where:['watch','window','chart'], run(symbol, ctx)}
  STS.ctxItems = registry('ctx', 'id');
  // floating window types: {type, title, icon, feature, w, h, singleton, create(host, win) -> {destroy(), setSymbol(sym)?, settings()?}}
  STS.windows = registry('windows', 'type');
  // settings sections: {id, title, order, keywords, render(host) -> optional cleanup fn}
  STS.settingsSections = registry('settings', 'id');

  // ---------- app helpers ----------
  STS.view = () => (window.PRO13 && window.PRO13.current ? window.PRO13.current() : null);
  // VIEWS is a top-level const of the main script (global lexical binding, not a window property)
  STS.views = () => (typeof VIEWS !== 'undefined' ? VIEWS : {});
  STS.inst = (id) => { const V = STS.views(); return V[id] ? V[id].inst || null : null; };
  STS.open = (id) => { if (window.PRO13 && window.PRO13.has(id)) { window.PRO13.mount(id); } };
  const readyQ = []; let isReady = false;
  STS.ready = (fn) => { if (isReady) { setTimeout(fn, 0); } else { readyQ.push(fn); } };
  document.addEventListener('DOMContentLoaded', () => {
    STS.layer();
    // the 1.6.2 shell mounts the first screen in its own DOMContentLoaded handler, registered before ours
    setTimeout(() => { isReady = true; readyQ.splice(0).forEach((fn) => { try { fn(); } catch (e) { console.error('[STS] ready handler failed', e); } }); }, 0);
  });
  // 'view' {id} is emitted by the framework's own mount() (core/90-framework.js), for nav clicks and PRO13.mount alike.
})();

