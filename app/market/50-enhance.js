/* STS 1.7 — enhancement list (Nov 2026)
 *  3  theoretical open / close: prices on the tick grid, two decimals, whole-share volumes
 *  8  trade conditions in Market Time & Sales and Time & Sales (min quantity, min value, price range, tick)
 *  9  cash flow from the session's trades when DFN does not send cash-flow fields (window.__stsCashOf)
 *  18 text size for the whole app · 19 one organised Settings window (search, sections) · 33 settings icon on windows
 *  43 company (long) name: STS.tdwl.longName
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el;
  STS.i18n.add({
    'Settings': 'الإعدادات', 'Search settings…': 'ابحث في الإعدادات…', 'General': 'عام', 'Appearance': 'المظهر', 'Market Watch & windows': 'مراقبة السوق والنوافذ', 'Pro Chart': 'الرسم الاحترافي',
    'Alerts': 'التنبيهات', 'Excel': 'إكسل', 'Connection & data': 'الاتصال والبيانات', 'About': 'حول', 'Text size': 'حجم الخط', 'On start': 'عند التشغيل', 'Open all tabs': 'فتح كل التبويبات',
    'Restore my tabs': 'استعادة تبويباتي', 'Start clean': 'بدء نظيف', 'Sign-in screen at start': 'شاشة الدخول عند التشغيل', 'Animations': 'الحركات', 'Theme': 'المظهر', 'Language': 'اللغة',
    'New windows follow the Market Watch selection': 'النوافذ الجديدة تتبع اختيار مراقبة السوق', 'Pro Chart follows the Market Watch selection': 'الرسم الاحترافي يتبع اختيار مراقبة السوق',
    'Close floating windows when the app starts': 'إغلاق النوافذ العائمة عند التشغيل', 'Market Watch columns, colours and rules…': 'أعمدة وألوان وقواعد مراقبة السوق…', 'All Market Watch settings…': 'كل إعدادات مراقبة السوق…',
    'Chart settings…': 'إعدادات الرسم…', 'Chart templates…': 'قوالب الرسم…', 'Show tooltips': 'إظهار التلميحات', 'Magnet (snap drawings to prices)': 'المغناطيس (التصاق الرسومات بالأسعار)',
    'Alert manager…': 'إدارة التنبيهات…', 'Allow Windows notifications': 'السماح بإشعارات ويندوز', 'Live Excel file…': 'ملف إكسل المباشر…', 'DFN Client API (sign-in, live data)…': 'واجهة DFN (الدخول والبيانات المباشرة)…',
    'Trade conditions': 'شروط الصفقات', 'Minimum quantity': 'أقل كمية', 'Minimum value (SAR)': 'أقل قيمة (ريال)', 'Price from': 'السعر من', 'Price to': 'السعر إلى', 'Tick': 'الاتجاه',
    'Any': 'أي', 'Up ticks': 'صعود', 'Down ticks': 'هبوط', 'Unchanged': 'دون تغيير', 'Conditions': 'الشروط', 'Clear': 'مسح', 'Apply': 'تطبيق', 'Window settings': 'إعدادات النافذة',
  });
  const watch = () => VW.watch.inst || (VW.watch.inst = new VW.watch.cls());

  // ---------------- 43 company (long) names ----------------
  if (STS.tdwl) {
    let map = null; let n0 = -1;
    STS.tdwl.longName = (sym, fallback) => {
      const Tk = window.__stsTickers; const n = Array.isArray(Tk) ? Tk.length : 0;
      if (n !== n0) { map = Object.create(null); (Tk || []).forEach((x) => { if (x && x.tickerId != null) { map[String(x.tickerId)] = x.longDesc || x.longName || x.companyName || x.compName || x.shortDesc || ''; } }); n0 = n; }
      return (map && map[String(sym)]) || fallback || String(sym);
    };
  }

  // ---------------- 9 cash flow from the session's trades ----------------
  window.__stsCashOf = (sym) => {
    const F = window.__stsFeed || {}; const list = (F.tapeBy && F.tapeBy[sym]) || []; if (!list.length) { return null; }
    let inV = 0; let outV = 0; list.forEach((t) => { if (t.side === 'Buy') { inV += t.val; } else if (t.side === 'Sell') { outV += t.val; } });
    return { inV, outV, tov: inV + outV };
  };

  // ---------------- 3 theoretical prices: tick grid, 2 decimals ----------------
  const A = VW.auctions && VW.auctions.cls && VW.auctions.cls.prototype;
  if (A && A.uncross && !A.__stsRound) {
    const r2 = (v) => Math.round(Number(v) * 100) / 100;
    const b0 = A.book; A.book = function () { return (b0.apply(this, arguments) || []).map((o) => [o[0], o[1] == null ? null : r2(o[1]), Math.round(Number(o[2]) || 0)]); };
    const u0 = A.uncross; A.uncross = function (orders, ref) {
      const u = u0.call(this, orders, ref);
      if (u.cross) { u.price = r2(u.price); u.vol = Math.round(u.vol); u.sur = Math.round(u.sur); }
      u.bestBid = r2(u.bestBid || 0); u.bestAsk = r2(u.bestAsk || 0); (u.levels || []).forEach((l) => { l.p = r2(l.p); });
      return u;
    };
    A.__stsRound = 1;
  }

  // ---------------- 8 conditions + 33 settings icon on each floating window ----------------
  const W = VW.watch.cls.prototype;
  function condDialog(w, win) {
    const num = (v) => el('input', { class: 'sx-input', type: 'number', step: 'any', min: '0', value: v || '' });
    const mq = num(win.minQ); const mv = num(win.minVal); const lo = num(win.pxLo); const hi = num(win.pxHi);
    const tk = el('select', { class: 'sx-select' }, [['', 'Any'], ['up', 'Up ticks'], ['dn', 'Down ticks'], ['eq', 'Unchanged']].map((x) => el('option', { value: x[0], text: T(x[1]) }))); tk.value = win.tickF || '';
    const body = el('div', { class: 'sx-form' }, [['Minimum quantity', mq], ['Minimum value (SAR)', mv], ['Price from', lo], ['Price to', hi], ['Tick', tk]].map((q) => el('div', { class: 'sx-f' }, [el('span', { text: T(q[0]) }), q[1]])));
    STS.dialog({ title: T('Trade conditions'), body, width: 440, buttons: [
      { label: T('Clear'), run: () => { w.patchWin(win.id, { minQ: 0, minVal: 0, pxLo: 0, pxHi: 0, tickF: '' }); } },
      { label: T('Apply'), primary: true, run: () => { w.patchWin(win.id, { minQ: Number(mq.value) || 0, minVal: Number(mv.value) || 0, pxLo: Number(lo.value) || 0, pxHi: Number(hi.value) || 0, tickF: tk.value }); } },
    ] });
  }
  // one settings dialog per floating window: the window's ⚙ (w.settings → winSettings, 21-window-settings.js) opens the
  // full dialog (text size, colours, row height, columns) from 20-market.js
  if (STS.winSettings) { W.winSettings = function (id) { STS.winSettings(id); }; }
  if (W.windowVals && !W.__stsWinX) {
    const wv = W.windowVals;
    W.windowVals = function () {
      const R = wv.apply(this, arguments); const wins = this.getWins();
      (R.list || []).forEach((v, i) => {
        const win = wins[i]; if (!win) { return; }
        v.settingsW = () => STS.winSettings && STS.winSettings(win.id);
        const n = ['minQ', 'minVal', 'pxLo', 'pxHi'].filter((k) => win[k]).length + (win.tickF ? 1 : 0);
        v.mCond = () => condDialog(this, win); v.condCls = 'td-chip' + (n ? ' on' : ''); v.condTxt = T('Conditions') + (n ? ' · ' + n : '') + '…';
      });
      return R;
    };
    W.__stsWinX = 1;
  }

  // ---------------- 18 text size for the whole app ----------------
  const UI = () => STS.store.get('sts.ui', {}) || {};
  function applyZoom() { const z = Number(UI().zoom) || 1; const s = document.getElementById('shell'); if (s) { s.style.zoom = z === 1 ? '' : String(z); } const L = document.getElementById('sts-layer'); if (L) { L.style.zoom = z === 1 ? '' : String(z); } }
  STS.ready(applyZoom);

  // ---------------- 19 one organised Settings window ----------------
  function openSettings(section) {
    const ui = UI(); const setUI = (p) => { STS.store.set('sts.ui', Object.assign(UI(), p)); };
    const w = watch(); const s0 = w.__setGet ? w.__setGet() : {};
    const cb = (on, fn) => { const i = el('input', { type: 'checkbox', class: 'sx-switch', checked: !!on }); i.onchange = () => fn(i.checked); return i; };
    const sel = (opts, val, fn) => { const s = el('select', { class: 'sx-select', style: 'width:auto' }, opts.map((o) => el('option', { value: o[0], text: T(o[1]) }))); s.value = val; s.onchange = () => fn(s.value); return s; };
    const btn = (label, fn) => el('button', { type: 'button', class: 'sx-btn sx-sm', text: T(label), on: { click: fn } });
    const row = (label, ctrl, keys) => el('div', { class: 'sx-set-row', dataset: { k: (T(label) + ' ' + label + ' ' + (keys || '')).toLowerCase() } }, [el('span', { text: T(label) }), ctrl]);
    const SECS = [
      ['general', 'General', [
        row('On start', sel([['all', 'Open all tabs'], ['restore', 'Restore my tabs'], ['clean', 'Start clean']], STS.tabs ? STS.tabs.start() : 'all', (v) => STS.tabs && STS.tabs.setStart(v)), 'tabs start'),
        row('Sign-in screen at start', cb(STS.store.get('sts.gate', true) !== false, (v) => STS.store.set('sts.gate', v)), 'login'),
        row('Animations', cb(ui.motion !== false, (v) => setUI({ motion: v })), 'motion'),
        row('Language', sel([['en', 'English'], ['ar', 'العربية']], STS.i18n.lang(), (v) => { if (window.__stsI18n) { window.__stsI18n.set(v); } }), 'arabic english'),
      ]],
      ['look', 'Appearance', [
        row('Theme', sel([['light', 'Light'], ['dark', 'Dark']], STS.theme.get(), (v) => STS.theme.set(v)), 'dark light'),
        row('Text size', sel([['0.9', '90%'], ['1', '100%'], ['1.1', '110%'], ['1.25', '125%'], ['1.4', '140%']], String(ui.zoom || 1), (v) => { if (STS.display && STS.display.setZoom) { STS.display.setZoom(Number(v)); return; } setUI({ zoom: Number(v) }); applyZoom(); }), 'font zoom bigger readability'),
        row('Window settings', btn('Right-click a window title', () => STS.toast(T('Right-click the title bar of any floating window, or click its ⚙ button'), 'info')), 'fonts colours columns per window'),
      ]],
      ['watch', 'Market Watch & windows', [
        row('New windows follow the Market Watch selection', cb(ui.linkNew !== false, (v) => setUI({ linkNew: v })), 'link'),
        row('Pro Chart follows the Market Watch selection', cb(ui.chartFollows !== false, (v) => setUI({ chartFollows: v })), 'link chart'),
        row('Close floating windows when the app starts', cb(s0.closeOnStart !== false, (v) => w.__setPut && w.__setPut({ closeOnStart: v })), 'windows start'),
        row('Market Watch columns, colours and rules…', btn('Open', () => { STS.open('watch'); setTimeout(() => w.setState({ czOpen: true }), 200); }), 'columns colors'),
        row('All Market Watch settings…', btn('Open', () => { STS.open('watch'); setTimeout(() => w.__setOpen && w.__setOpen(), 200); }), 'classic functions backup reset'),
      ]],
      ['chart', 'Pro Chart', [
        row('Chart settings…', btn('Open', () => { STS.open('chart'); setTimeout(() => STS.chart && STS.chart.openSettings(), 300); }), 'axis padding tooltip'),
        row('Chart templates…', btn('Open', () => { STS.open('chart'); setTimeout(() => STS.chart && STS.chart.openTemplates(), 300); }), 'template'),
        row('Show tooltips', cb((STS.store.get('sts.chartPrefs', {}) || {}).tips !== false, (v) => STS.store.set('sts.chartPrefs', Object.assign(STS.store.get('sts.chartPrefs', {}) || {}, { tips: v }))), 'tooltip'),
        row('Magnet (snap drawings to prices)', cb((STS.store.get('sts.chartPrefs', {}) || {}).magnet !== false, (v) => STS.store.set('sts.chartPrefs', Object.assign(STS.store.get('sts.chartPrefs', {}) || {}, { magnet: v }))), 'drawing'),
      ]],
      ['alerts', 'Alerts', [
        row('Alert manager…', btn('Open', () => STS.alerts && STS.alerts.open()), 'alert'),
        row('Allow Windows notifications', btn('Allow', () => { try { Notification.requestPermission(); } catch (e) { /* none */ } }), 'notification'),
      ]],
      ['excel', 'Excel', [row('Live Excel file…', btn('Open', () => STS.excel && STS.excel.open()), 'excel live link csv')]],
      ['conn', 'Connection & data', [
        row('DFN Client API (sign-in, live data)…', btn('Open', () => { STS.open('watch'); setTimeout(() => w.__apiOpen && w.__apiOpen(), 200); }), 'api login'),
        row('Server', el('span', { class: 'sx-muted', text: (STS.cloud && STS.cloud.state) || '—' }), 'cloud'),
      ]],
      ['about', 'About', [
        row('Smart Ticker', el('span', { class: 'sx-num', text: (STS.version || '1.8.1') + ' · launcher ' + (((window.__STS_DESKTOP || {}).version) || 'web') }), 'version'),
        row('Signed in as', el('span', { text: STS.user ? STS.user.info().full : '—' }), 'user'),
      ]],
    ];
    const nav = el('div', { class: 'sx-set-nav' }); const pane = el('div', { class: 'sx-set-pane' });
    const search = el('input', { class: 'sx-input', placeholder: T('Search settings…') });
    let cur = section || 'general';
    const paint = () => {
      const q = search.value.trim().toLowerCase(); nav.textContent = ''; pane.textContent = '';
      SECS.forEach((s) => nav.appendChild(el('button', { type: 'button', class: 'sx-set-nb' + (!q && s[0] === cur ? ' on' : ''), text: T(s[1]), on: { click: () => { cur = s[0]; search.value = ''; paint(); } } })));
      SECS.filter((s) => (q ? true : s[0] === cur)).forEach((s) => { const rows = s[2].filter((r) => !q || r.dataset.k.indexOf(q) >= 0); if (!rows.length) { return; } pane.appendChild(el('div', { class: 'sx-h', text: T(s[1]) })); rows.forEach((r) => pane.appendChild(r)); });
    };
    search.oninput = paint; paint();
    STS.dialog({ title: T('Settings'), body: el('div', {}, [search, el('div', { class: 'sx-set' }, [nav, pane])]), width: 820, modal: false });
  }
  STS.settings = { open: openSettings };
  STS.ready(() => {
    const lang = document.getElementById('nav-lang');
    const b = el('button', { type: 'button', class: 'sx-theme-btn', title: T('Settings'), 'aria-label': T('Settings'), text: '⚙', on: { click: () => openSettings() } });
    if (lang && lang.parentNode) { lang.parentNode.insertBefore(b, lang); }
    document.addEventListener('keydown', (e) => { if (e.ctrlKey && e.key === ',' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); openSettings(); } }, true);
  });
})();

