/* STS 1.7 — screen tabs and theme
 *  X1  tabs and screens animate when they open and close
 *  X2  every screen tab has a close button; closed tabs come back from the "+" menu; the app remembers open tabs and
 *      can start with my tabs or with a clean start page (sts.tabs = {closed:[...], start:'restore'|'clean'})
 *  G21 one click switches the WHOLE app (every screen, top bar, new windows) between dark and light
 *  G23 clearer fonts (tabular numbers, smoother text, minimum label size) — CSS in 10-shell.css
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW) { return; }
  STS.i18n.add({
    'Close tab': 'إغلاق التبويب', 'Open a screen': 'فتح شاشة', 'Closed screens': 'الشاشات المغلقة', 'Reopen all screens': 'إعادة فتح كل الشاشات',
    'Close all screens': 'إغلاق كل الشاشات', 'On start': 'عند التشغيل', 'Open all tabs': 'فتح كل التبويبات','Restore my tabs': 'استعادة تبويباتي', 'Start clean': 'بدء نظيف',
    'Dark': 'داكن', 'Light': 'فاتح', 'Switch to dark theme': 'التبديل إلى المظهر الداكن', 'Switch to light theme': 'التبديل إلى المظهر الفاتح',
    'Start': 'البداية', 'All screens are closed': 'كل الشاشات مغلقة', 'Pick a screen to open it. Closed tabs come back from the + button in the top bar.': 'اختر شاشة لفتحها. تعود التبويبات المغلقة من زر + في الشريط العلوي.',
    'Animations': 'الحركات', 'Market Watch': 'مراقبة السوق', 'US Market': 'السوق الأمريكي', 'Auctions': 'المزادات', 'Reports': 'التقارير', 'Scanner': 'الماسح',
    'Pro Chart': 'الرسم الاحترافي', 'Menu map': 'خريطة القوائم', 'Studies library': 'مكتبة الدراسات', 'Formula builder': 'منشئ المعادلات', 'Profile': 'الملف الشخصي',
  });

  // ---------------- start page (shown when every tab is closed) ----------------
  const tpl = document.createElement('template'); tpl.id = 'tpl-home';
  tpl.innerHTML = '<div class="{{themeClass}}" style="height:100%;background:var(--bg);color:var(--ink);font-family:var(--sans)"><div class="sx-home">'
    + '<div class="sx-home-t">All screens are closed</div><div class="sx-home-s">Pick a screen to open it. Closed tabs come back from the + button in the top bar.</div>'
    + '<div class="sx-home-g"><sc-for list="{{tiles}}" as="t"><button type="button" class="sx-home-tile" onclick="{{t.open}}"><span class="sx-home-ic">{{t.ic}}</span><span>{{t.label}}</span></button></sc-for></div></div></div>';
  document.body.appendChild(tpl);
  const ICONS = { watch: '▦', us: '$', portfolio: '◔', auctions: '⚖', reports: '▤', scanner: '⌕', chart: '📈', menus: '☰', library: '∑', formula: 'ƒ', profile: '◉' };
  class Home extends DCLogic {
    renderVals() {
      return {
        themeClass: STS.theme.cls() + ' sx-scope pro',   // sx-scope carries the theme colours and fonts (the start page has no view CSS of its own)
        tiles: tabIds().filter((id) => id !== 'home').map((id) => ({ ic: ICONS[id] || '▢', label: labelOf(id), open: () => reopen(id, true) })),
      };
    }
  }
  VW.home = { label: 'Start', cls: Home, css: '' };

  // ---------------- state ----------------
  // owner's request (11-Nov-2026): the app opens with EVERY screen tab open (floating windows still start closed).
  // + menu › On start: Open all tabs (default) · Restore my tabs · Start clean
  const SOLO = new URLSearchParams(location.search).get('solo');
  const S = Object.assign({ closed: [], start: 'all' }, STS.store.get('sts.tabs', {}) || {});
  if (!STS.store.get('sts.tabs.v3', false)) { S.start = 'all'; S.closed = []; STS.store.set('sts.tabs.v3', true); STS.store.set('sts.tabs', { closed: [], start: 'all' }); }
  const save = () => { if (!SOLO) { STS.store.set('sts.tabs', { closed: S.closed, start: S.start }); } };
  const nav = () => document.getElementById('nav-tabs');
  const btn = (id) => nav() && nav().querySelector('.nav-tab[data-view="' + id + '"]');
  const tabIds = () => Array.from(document.querySelectorAll('#nav-tabs .nav-tab[data-view]')).map((b) => b.dataset.view);
  const labelOf = (id) => { const b = btn(id); const l = b && b.querySelector('.sx-tab-lb'); return l ? l.textContent : (VW[id] ? VW[id].label : id); };
  const isOff = (b) => !b || b.style.display === 'none';                               // switched off in Settings › Functions
  const visible = () => tabIds().filter((id) => id !== 'home' && !S.closed.includes(id) && !isOff(btn(id)));
  const mountView = (id) => { const b = btn(id); if (b) { b.click(); } else if (window.PRO13) { window.PRO13.mount(id); } };

  function closeTab(id) {
    const b = btn(id); if (!b || S.closed.includes(id)) { return; }
    const wasCurrent = b.getAttribute('aria-pressed') === 'true';
    S.closed.push(id); save();
    STS.anim.out(b, 'tab', 170).then(() => { b.classList.add('sx-closed'); });
    if (wasCurrent) {
      const order = tabIds().filter((x) => x !== 'home');
      const i = order.indexOf(id);
      const next = order.slice(i + 1).concat(order.slice(0, i).reverse()).find((x) => !S.closed.includes(x) && !isOff(btn(x)));
      if (next) { mountView(next); } else { window.PRO13.mount('home'); }
    }
  }
  function reopen(id, go) {
    const b = btn(id); if (!b) { return; }
    S.closed = S.closed.filter((x) => x !== id); save();
    if (b.classList.contains('sx-closed')) { b.classList.remove('sx-closed'); STS.anim.in(b, 'tab', 200); }
    if (go) { mountView(id); }
  }
  STS.tabs = { close: closeTab, reopen, closed: () => S.closed.slice(), setStart(v) { S.start = v === 'clean' || v === 'restore' ? v : 'all'; save(); }, start: () => S.start };

  function plusMenu(ev) {
    const r = ev.currentTarget.getBoundingClientRect();
    const closed = S.closed.filter((id) => btn(id) && !isOff(btn(id)));
    const items = [{ header: closed.length ? 'Closed screens' : 'Open a screen' }];
    (closed.length ? closed : visible()).forEach((id) => items.push({ label: labelOf(id), icon: ICONS[id] || '▢', run: () => reopen(id, true) }));
    items.push('-');
    items.push({ label: 'Reopen all screens', disabled: !closed.length, run: () => { closed.forEach((id) => reopen(id, false)); } });
    items.push({ label: 'Close all screens', run: () => { visible().forEach((id) => closeTab(id)); } });
    items.push('-', { header: 'On start' });
    items.push({ label: 'Open all tabs', checked: S.start === 'all', run: () => STS.tabs.setStart('all') });
    items.push({ label: 'Restore my tabs', checked: S.start === 'restore', run: () => STS.tabs.setStart('restore') });
    items.push({ label: 'Start clean', checked: S.start === 'clean', run: () => STS.tabs.setStart('clean') });
    items.push('-', { label: 'Animations', checked: (STS.store.get('sts.ui', {}) || {}).motion !== false, run: () => { const u = STS.store.get('sts.ui', {}) || {}; u.motion = u.motion === false; STS.store.set('sts.ui', u); } });
    STS.menu(STS.i18n.rtl() ? r.right : r.left, r.bottom + 2, items);
  }

  // ---------------- theme for the whole app ----------------
  const want = () => (STS.theme.get() === 'dark' ? 'dark' : 'bright');           // the views call light "bright"
  let syncing = false;
  const origSet = DCLogic.prototype.setState;
  DCLogic.prototype.setState = function (u) {
    // a view's own theme switch (◐, THEME menu, settings) now switches the whole app
    if (!syncing && u && Object.prototype.hasOwnProperty.call(u, 'theme') && (u.theme === 'dark' || u.theme === 'bright' || u.theme === 'light')) {
      const t = u.theme === 'dark' ? 'dark' : 'light';
      if (t !== STS.theme.get()) { setTimeout(() => STS.theme.set(t), 0); }
    }
    return origSet.call(this, u);
  };
  Object.keys(VW).forEach((id) => {
    const V = VW[id]; const P = V.cls && V.cls.prototype; if (!P || !P.renderVals || P.__stsTheme) { return; }
    const orig = P.renderVals;
    P.renderVals = function () { if (this.state && this.state.theme !== want()) { this.state = Object.assign({}, this.state, { theme: want() }); } return orig.apply(this, arguments); };
    P.__stsTheme = 1;
  });
  function applyTheme() {
    const t = STS.theme.get();
    document.documentElement.setAttribute('data-sts-theme', t);
    syncing = true;
    try {
      Object.keys(VW).forEach((id) => {
        const c = VW[id].inst; if (!c || !c.state) { return; }
        if (c.state.theme !== want()) { c.state = Object.assign({}, c.state, { theme: want() }); if (id === 'watch' && c.__mwSave && c.state.mw) { try { c.__mwSave(c.state.mw, { theme: want() }); } catch (e) { /* ignore */ } } }
        if (STS.view() === id && c.__render) { c.__render(); }
      });
    } finally { syncing = false; }
    const tb = document.getElementById('sx-theme-btn');
    if (tb) { tb.textContent = t === 'dark' ? '☀' : '☾'; tb.title = t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'; tb.setAttribute('aria-label', tb.title); }
  }
  STS.on('theme', applyTheme);
  // first run of 1.7: take the theme the user had in Market Watch
  if (!STS.store.raw('sts.theme')) { const p = STS.store.get('sts.mwPrefs', {}) || {}; STS.store.set('sts.theme', p.theme === 'dark' ? 'dark' : 'light'); }
  document.documentElement.setAttribute('data-sts-theme', STS.theme.get());

  // ---------------- wire the top bar ----------------
  STS.ready(() => {
    const n = nav(); if (!n) { return; }
    const hb = btn('home'); if (hb) { hb.classList.add('sx-home-tab'); }
    tabIds().forEach((id) => {
      if (id === 'home') { return; }
      const b = btn(id); const label = b.textContent;
      b.textContent = '';
      b.appendChild(STS.el('span', { class: 'sx-tab-lb', text: label }));
      const x = STS.el('span', { class: 'sx-tab-x', role: 'button', 'aria-label': 'Close tab', title: 'Close tab', text: '×' });
      x.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); closeTab(id); });
      x.addEventListener('mousedown', (e) => e.stopPropagation());
      b.appendChild(x);
      b.addEventListener('auxclick', (e) => { if (e.button === 1) { e.preventDefault(); closeTab(id); } });     // middle click closes
    });
    n.appendChild(STS.el('button', { type: 'button', class: 'nav-tab sx-tab-plus', title: 'Open a screen', 'aria-label': 'Open a screen', text: '+', on: { click: plusMenu } }));
    const lang = document.getElementById('nav-lang');
    const tb = STS.el('button', { type: 'button', id: 'sx-theme-btn', class: 'sx-theme-btn', on: { click: () => STS.theme.set(STS.theme.get() === 'dark' ? 'light' : 'dark') } });
    if (lang && lang.parentNode) { lang.parentNode.insertBefore(tb, lang); } else { document.getElementById('nav').appendChild(tb); }

    // closed tabs stay closed; "start clean" closes everything and shows the start page
    if (SOLO) { S.closed = []; } else if (S.start === 'clean') { S.closed = tabIds().filter((id) => id !== 'home'); save(); } else if (S.start === 'all') { S.closed = []; save(); }
    S.closed.forEach((id) => { const b = btn(id); if (b) { b.classList.add('sx-closed'); } });
    const cur = STS.view();
    if (!cur || cur === 'home' || S.closed.includes(cur) || (btn(cur) && isOff(btn(cur)))) { const v = visible(); if (v.length) { mountView(v[0]); } else { window.PRO13.mount('home'); } }
    applyTheme();

    // screen change: animate the new screen in and tell the modules
    let last = STS.view();
    const mo = new MutationObserver(() => {
      const c = STS.view(); if (c === last) { return; }
      last = c; STS.emit('view', { id: c });
      const app = document.getElementById('app'); if (app) { STS.anim.in(app, 'fade', 160); }
      const pb = n.querySelector('.nav-tab[aria-pressed="true"]');           // "US Market" is the watch view too: go by the pressed tab
      if (pb && pb.dataset.view && pb.dataset.view !== 'home') { reopen(pb.dataset.view, false); }
    });
    mo.observe(n, { attributes: true, subtree: true, attributeFilter: ['aria-pressed'] });
    // a tab hidden by Settings › Functions must not leave its screen showing
    const origApply = window.PRO13.applyNav;
    window.PRO13.applyNav = function () { const r = origApply.apply(this, arguments); const c = STS.view(); const b = btn(c); if (b && isOff(b)) { const v = visible(); if (v.length) { mountView(v[0]); } else { window.PRO13.mount('home'); } } return r; };
  });
})();

