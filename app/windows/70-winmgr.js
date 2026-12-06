/* STS 1.9 — window management (owner's list 2026-11-19, items 1, 3, 5, 6)
 *  1  every window opens in front: the Market Watch floating windows (Time & Sales, Depth, Detail Quote …) and the panels
 *     (Sector indices, Liquidity flow …) share one front-to-back order (STS.z, see 30-panels.js); a floating window pops
 *     out into its own program window (the title-bar ⇗ button, and "Detach to its own window" in its right-click menu),
 *     which comes to the front at once; panels can stay on top (📌) or on top of other programs (⇱).
 *  3  Windows › Arrange: cascade, tile, minimize all, restore all, close all; snapping while dragging (30-panels.js).
 *  5  several Time & Sales windows at once, each with its own symbol ("New window" opens another one even for the same
 *     symbol; type a symbol in its title bar).
 *  6  the same for Depth by price, Order book (depth by order) and Cash flow — Cash flow is its own window now (it used to
 *     switch an open Detail Quote window to its cash tab).
 * Also: STS.menuAdd(menuId, section) adds sections to the main menus; STS.actions[id] = fn adds 'sts:<id>' menu actions.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch || !VW.watch.cls) { return; }
  const T = (s) => STS.i18n.t(s);
  const W = VW.watch.cls.prototype;
  const watch = () => VW.watch.inst || null;
  STS.i18n.add({
    'Arrange windows': 'ترتيب النوافذ', 'Cascade': 'تتالي', 'Tile': 'تجانب', 'Minimize all': 'تصغير الكل', 'Restore all': 'استعادة الكل', 'Close all windows': 'إغلاق جميع النوافذ',
    'New window': 'نافذة جديدة', 'New Time & Sales window': 'نافذة سجل صفقات جديدة', 'New Depth by price window': 'نافذة عمق حسب السعر جديدة', 'New Order book window': 'نافذة دفتر أوامر جديدة',
    'New Cash flow window': 'نافذة تدفق نقدي جديدة', 'New Detail quote window': 'نافذة عرض سعر تفصيلي جديدة', 'Order book': 'دفتر الأوامر', 'Pop out': 'فصل النافذة',
    'Detach to its own window': 'فصل إلى نافذة مستقلة', 'Type a symbol in the title bar of the new window.': 'اكتب الرمز في شريط عنوان النافذة الجديدة.',
    'The window could not open (pop-ups blocked).': 'تعذر فتح النافذة (النوافذ المنبثقة محظورة).', 'Window': 'النافذة',
  });

  // ---------------- actions and menu sections other modules can add ----------------
  STS.actions = STS.actions || {};
  if (STS.action && !STS.action.__19) {
    const a0 = STS.action;
    STS.action = function (id, sym, ctx) { const fn = STS.actions[id]; if (fn) { const r = fn(sym, ctx || {}); return r !== false; } return a0(id, sym, ctx); };
    STS.action.__19 = 1;
  }
  const SECS = []; // {menu, sec, before}
  STS.menuAdd = function (menuId, sec, opt) { SECS.push({ menu: menuId, sec, at: opt && opt.at }); };
  const mk = (s) => Object.assign({ hidden: false }, s, { items: s.items.map((x) => ({ id: x[0], label: x[1], ar: x[2], key: x[4] || '', hint: '', act: x[3], hidden: false, sub: [] })) });
  function inject(tree) {
    if (!tree || !Array.isArray(tree.menus)) { return tree; }
    SECS.forEach((q) => {
      const m = tree.menus.find((x) => x.id === q.menu); if (!m || !Array.isArray(m.sections)) { return; }
      const s = mk(q.sec); const i = m.sections.findIndex((x) => x.id === s.id);
      if (i >= 0) {
        // keep what the user hid in Menu Studio, add items that are new in this version
        const have = m.sections[i]; s.items.forEach((it) => { if (!have.items.some((x) => x.id === it.id)) { have.items.push(it); } });
      } else if (q.at === 0) { m.sections.unshift(s); } else { m.sections.push(s); }
    });
    return tree;
  }
  if (W.__msSimple && !W.__sts19menu) {
    const s0 = W.__msSimple; W.__msSimple = function () { return inject(s0.apply(this, arguments)); };
    const m0 = W.__msMigrate; W.__msMigrate = function (tree) { m0.call(this, tree); inject(tree); };
    const t0 = W.__msTree; W.__msTree = function () { const t = t0.call(this); inject(t); return t; };
    const a0 = W.__msActions; if (a0) { W.__msActions = function () { return a0.call(this).concat(SECS.reduce((acc, q) => acc.concat(q.sec.items.filter((x) => /^sts:/.test(x[3])).map((x) => [x[3], x[1], 'Windows'])), [])); }; }
    W.__sts19menu = 1;
  }

  // ---------------- item 1: floating windows come in front of the panels ----------------
  let gStyle = null;
  function raiseGroup() {
    if (!gStyle || !gStyle.isConnected) { gStyle = document.head.appendChild(STS.el('style', { id: 'sx-wingroup' })); }
    const panels = Object.values(STS.panels || {}).some((p) => !p.detached && !p.minimized);
    // the floating windows live in one box inside Market Watch (z-index 28): lift that box above the panels
    const css = panels && STS.z ? '#app div:has(> section[data-win]) { z-index: ' + STS.z.next() + ' !important; }' : '';
    if (gStyle.textContent !== css) { gStyle.textContent = css; }
  }
  STS.raiseWindows = raiseGroup;
  document.addEventListener('mousedown', (e) => { if (e.target && e.target.closest && e.target.closest('#app section[data-win]')) { raiseGroup(); } }, true);

  // ---------------- items 5 / 6: several windows of a kind ----------------
  if (W.openWin && !W.__sts19open) {
    const o0 = W.openWin;
    W.openWin = function (type, sym, extra) {
      const x = Object.assign({}, extra || {}); const fresh = !!x.fresh; delete x.fresh;
      const fn = type === 'pc' ? 'chart' : type;
      if (this.__fnOff && this.__fnOff()[fn]) { return o0.call(this, type, sym, extra); }
      const wins = this.getWins();
      const isCash = (w) => w.type === 'dq' && w.tab === 'cash';
      if (!fresh) {
        if (type !== 'dq') { const r = o0.call(this, type, sym, x); raiseGroup(); return r; }
        // Detail quote and Cash flow are separate windows: reuse only the one of the same kind
        const want = x.tab === 'cash'; const same = wins.find((w) => w.type === 'dq' && w.sym === sym && !w.link && isCash(w) === want);
        if (same) { this.patchWin(same.id, Object.assign({ z: wins.reduce((m, w) => Math.max(m, w.z || 0), 0) + 1, min: false }, x)); this.setState({ card: false, ctx: '', menu: '' }); raiseGroup(); return; }
      }
      if (type === 'tk') { Object.assign(x, { q: null }, extra || {}); delete x.fresh; }
      const st = this.state || {}; const list = wins.map((w) => Object.assign({}, w));
      const top = list.reduce((m, w) => Math.max(m, w.z || 0), 0) + 1;
      const d = this.winDefaults(type, st.cmW) || { x: 80, y: 200, w: 520, h: 480 };
      const n = list.filter((w) => w.type === type).length;
      const seq = Math.max(st.winSeq || 4, 4, ...list.map((w) => Number(String(w.id).replace(/\D/g, '')) || 0)) + 1;
      list.push(Object.assign({ id: 'w' + seq, type, sym, x: d.x + n * 26, y: d.y + n * 26, w: d.w, h: d.h, z: top, min: false, max: false, link: false, tab: 'quote', side: 'all', big: 1000 }, x));
      this.setState({ wins: list, winSeq: seq, card: false, ctx: '', menu: '' });
      raiseGroup();
      return 'w' + seq;
    };
    W.__sts19open = 1;
  }
  // "Cash flow" from the menus and the right-click menu opens its own window
  if (W.__msRun && !W.__sts19cf) {
    const r0 = W.__msRun;
    W.__msRun = function (it) { const act = (it && it.act) || ''; if (act === 'win:cf' && this.__fnOn && this.__fnOn(act)) { this.setState({ menu: '', msFly: '' }); this.openWin('dq', (this.state || {}).sel || '1020', { tab: 'cash' }); return; } return r0.call(this, it); };
    W.__sts19cf = 1;
  }
  function newWin(type, extra) {
    const w = watch(); if (!w) { STS.open('watch'); }
    STS.open('watch');
    setTimeout(() => {
      const ww = watch(); if (!ww) { return; }
      const id = ww.openWin(type, (ww.state || {}).sel || STS.link.get('all') || '1020', Object.assign({ fresh: true }, extra || {}));
      // put the cursor in the new window's symbol box
      setTimeout(() => { const box = document.querySelector('#app [data-win="' + id + '"] input.td-sym'); if (box) { try { box.focus(); box.select(); } catch (e) { /* ignore */ } } }, 120);
      STS.toast(T('Type a symbol in the title bar of the new window.'), 'info');
    }, 150);
  }
  STS.newWindow = newWin;
  Object.assign(STS.actions, {
    'new:ts': () => newWin('ts'), 'new:dbp': () => newWin('dbp'), 'new:dbo': () => newWin('dbo'), 'new:cf': () => newWin('dq', { tab: 'cash' }), 'new:dq': () => newWin('dq'),
    'win:cascade': () => arrange('cascade'), 'win:tile': () => arrange('tile'), 'win:minall': () => arrange('min'), 'win:restall': () => arrange('restore'), 'win:closeall': () => arrange('close'),
  });

  // ---------------- item 1: a floating window in its own program window ----------------
  const qs = new URLSearchParams(location.search);
  const SOLO_WIN = qs.get('solo') === 'watch' && qs.get('win') ? (() => { try { return JSON.parse(qs.get('win')); } catch (e) { return null; } })() : null;
  function popOut(id) {
    const w = watch(); const win = w && w.getWins().find((x) => x.id === id); if (!win) { return; }
    const node = document.querySelector('#app [data-win="' + id + '"]'); const r = node ? node.getBoundingClientRect() : { left: 80, top: 80, width: win.w, height: win.h };
    const spec = { type: win.type, sym: win.link ? ((w.state || {}).sel || win.sym) : win.sym, tab: win.tab, side: win.side, big: win.big, fs: win.fs };
    const url = location.pathname + '?solo=watch&win=' + encodeURIComponent(JSON.stringify(spec)) + '#watch';
    const pw = window.open(url, 'sts-win-' + id + '-' + Date.now().toString(36), 'popup=yes,width=' + Math.round(r.width) + ',height=' + Math.round(r.height + 30) + ',left=' + Math.round((window.screenX || 0) + r.left + 24) + ',top=' + Math.round((window.screenY || 0) + r.top + 48));
    if (!pw) { STS.toast(T('The window could not open (pop-ups blocked).'), 'error'); return; }
    try { pw.focus(); } catch (e) { /* ignore */ }
    w.setState({ wins: w.getWins().filter((x) => x.id !== id) });
  }
  STS.detach = STS.detach || {};
  STS.detach.window = (win) => popOut(win && win.id ? win.id : win);
  // the title-bar ⇗ button used to show a message only
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('#app section[data-win] button[aria-label="Pop out"]'); if (!b || SOLO_WIN) { return; }
    e.stopPropagation(); e.preventDefault(); popOut(b.closest('section[data-win]').getAttribute('data-win'));
  }, true);
  if (SOLO_WIN) {
    document.documentElement.classList.add('sx-solo-win');
    // this window shows one floating window filling the whole window; it never saves workspaces
    W.__wsSaveCur = function () { return false; };
    STS.ready(() => setTimeout(() => {
      const w = watch(); if (!w) { return; }
      const titles = { ts: 'Time and Sales', dbp: 'Depth by price', dbo: 'Order book', dq: SOLO_WIN.tab === 'cash' ? 'Cash flow' : 'Detail quote', mts: 'Market Time & Sales', pc: 'Pro Chart', tk: 'Order ticket' };
      document.title = T(titles[SOLO_WIN.type] || 'Window') + ' · ' + (SOLO_WIN.sym || '') + ' · Smart Ticker';
      w.setState({ wins: [Object.assign({ id: 'w1', x: 0, y: 0, w: window.innerWidth, h: window.innerHeight, z: 1, min: false, max: true, link: false, tab: 'quote', side: 'all', big: 1000 }, SOLO_WIN, { id: 'w1' })], winSeq: 1 });
      // closing the window inside closes the program window
      setInterval(() => { const ww = watch(); if (ww && !ww.getWins().length) { window.close(); } }, 700);
    }, 400));
  }

  // ---------------- item 3: arrange ----------------
  function arrange(kind) {
    const w = watch(); const P = Object.values(STS.panels || {}).filter((p) => !p.detached);
    const wins = w ? w.getWins() : [];
    if (kind === 'close') { if (w) { w.setState({ wins: [] }); } P.forEach((p) => p.close()); return; }
    if (kind === 'min') { if (w && wins.length) { w.setState({ wins: wins.map((x) => Object.assign({}, x, { min: true })) }); } P.forEach((p) => p.minimize && p.minimize()); return; }
    if (kind === 'restore') { if (w && wins.length) { w.setState({ wins: wins.map((x) => Object.assign({}, x, { min: false })) }); } P.forEach((p) => p.restore && p.restore()); return; }
    // cascade / tile: the floating windows in Market Watch (if it is showing) and every panel, on one grid
    const showWatch = STS.view() === 'watch' && w && wins.length;
    const root = document.querySelector('#app section[data-win]'); const box = root ? root.parentElement.getBoundingClientRect() : { left: 0, top: 0 };
    const items = [];
    if (showWatch) { wins.forEach((x) => items.push({ kind: 'w', x })); }
    P.forEach((p) => items.push({ kind: 'p', p }));
    if (!items.length) { return; }
    const top = 96; const VWd = window.innerWidth; const VH = window.innerHeight - top - 30;
    const place = (it, X, Y, Wd, H) => { if (it.kind === 'p') { it.p.place(X, Y, Wd, H); } else { it.nx = { x: Math.round(X - box.left), y: Math.round(Y - box.top), w: Math.round(Wd), h: Math.round(H), min: false, max: false }; } };
    if (kind === 'cascade') { items.forEach((it, i) => place(it, 30 + i * 30, top + i * 30, Math.min(760, VWd * 0.55), Math.min(520, VH * 0.75))); }
    if (kind === 'tile') { const n = items.length; const cols = Math.ceil(Math.sqrt(n * (VWd / Math.max(1, VH)) / 1.4)) || 1; const rows = Math.ceil(n / cols); const cw = VWd / cols; const rh = VH / rows; items.forEach((it, i) => place(it, (i % cols) * cw + 2, top + Math.floor(i / cols) * rh + 2, cw - 4, rh - 4)); }
    if (showWatch) { const byId = {}; items.filter((it) => it.kind === 'w').forEach((it) => { byId[it.x.id] = it.nx; }); w.setState({ wins: wins.map((x, i) => Object.assign({}, x, byId[x.id] || {}, { z: i + 1 })) }); }
    raiseGroup();
  }
  STS.arrange = arrange;

  // ---------------- menus ----------------
  STS.menuAdd('windows', { id: 'windows/new', title: 'New window', ar: 'نافذة جديدة', items: [
    ['windows.new-ts', 'New Time & Sales window', 'نافذة سجل صفقات جديدة', 'sts:new:ts'], ['windows.new-dbp', 'New Depth by price window', 'نافذة عمق حسب السعر جديدة', 'sts:new:dbp'],
    ['windows.new-dbo', 'New Order book window', 'نافذة دفتر أوامر جديدة', 'sts:new:dbo'], ['windows.new-cf', 'New Cash flow window', 'نافذة تدفق نقدي جديدة', 'sts:new:cf'], ['windows.new-dq', 'New Detail quote window', 'نافذة عرض سعر تفصيلي جديدة', 'sts:new:dq']] }, { at: 0 });
  STS.menuAdd('windows', { id: 'windows/arrange', title: 'Arrange windows', ar: 'ترتيب النوافذ', items: [
    ['windows.cascade', 'Cascade', 'تتالي', 'sts:win:cascade'], ['windows.tile', 'Tile', 'تجانب', 'sts:win:tile'], ['windows.minall', 'Minimize all', 'تصغير الكل', 'sts:win:minall'],
    ['windows.restall', 'Restore all', 'استعادة الكل', 'sts:win:restall'], ['windows.closeall', 'Close all windows', 'إغلاق جميع النوافذ', 'sts:win:closeall']] });
  STS.menuAdd('quote', { id: 'quote/new', title: 'New window', ar: 'نافذة جديدة', items: [
    ['quote.new-ts', 'New Time & Sales window', 'نافذة سجل صفقات جديدة', 'sts:new:ts'], ['quote.new-dbp', 'New Depth by price window', 'نافذة عمق حسب السعر جديدة', 'sts:new:dbp'],
    ['quote.new-dbo', 'New Order book window', 'نافذة دفتر أوامر جديدة', 'sts:new:dbo'], ['quote.new-cf', 'New Cash flow window', 'نافذة تدفق نقدي جديدة', 'sts:new:cf']] });

  // right-click a floating window's title bar: "New window" of the same kind
  document.addEventListener('contextmenu', (e) => {
    const sec = e.target && e.target.closest && e.target.closest('#app [data-win]'); if (!sec || e.target.closest('.td-body, input, textarea')) { return; }
    setTimeout(() => {
      const m = document.querySelector('#sts-layer .sx-menu'); const w = watch(); if (!m || !w) { return; }
      const win = w.getWins().find((x) => x.id === sec.getAttribute('data-win')); if (!win || win.type === 'mts') { return; }
      const b = STS.el('button', { type: 'button', class: 'sx-menu-item', role: 'menuitem' }, [STS.el('span', { class: 'sx-menu-ic', text: '+' }), STS.el('span', { class: 'sx-menu-lb', text: T('New window') }), STS.el('span', { class: 'sx-menu-sc' })]);
      b.onclick = () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); newWin(win.type, win.type === 'dq' ? { tab: win.tab === 'cash' ? 'cash' : 'quote' } : null); };
      m.insertBefore(b, m.firstChild);
    }, 0);
  });
})();

