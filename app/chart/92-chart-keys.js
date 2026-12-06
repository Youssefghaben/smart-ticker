/* STS 1.9.7 — Pro Chart keyboard shortcuts (owner's "Pro Chart Enhancements" item 2)
 *   Alt+M  Market data panel (the watch list beside the chart: My Watch / Market Watch / saved lists)
 *   Alt+T  Table panel (the Market Pattern Scanner table under the chart)
 *   Alt+I  Indicators panel (Indicators, patterns & tools)
 *   Alt+V  Data tab of the right panel (values of the bar under the mouse)
 *   Alt+/  this list
 * The keys go by their place on the keyboard (event.code), so they also work with the Arabic keyboard layout.
 * They work in the Pro Chart screen and in floating Pro Chart windows; the buttons show them in their tooltips.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  const T = (s) => STS.i18n.t(s);
  STS.i18n.add({ 'Market data panel': 'لوحة بيانات السوق', 'Table panel': 'لوحة الجدول', 'Indicators panel': 'لوحة المؤشرات', 'Data tab': 'تبويب البيانات', 'Keyboard shortcuts': 'اختصارات لوحة المفاتيح', 'Pro Chart shortcuts': 'اختصارات الرسم البياني المتقدم',
    'Indicator pane': 'لوحة المؤشر', 'Price chart': 'الرسم البياني للسعر', 'double-click the pane': 'انقر نقراً مزدوجاً على اللوحة', 'Show': 'إظهار', 'Hide': 'إخفاء' });
  const chart = () => (VW.chart.inst || (STS.inst && STS.inst('chart')));
  const KEYS = [
    ['KeyM', 'Alt+M', 'Market data panel', () => { const b = document.querySelector('.sx-wl-btn'); if (b && b.style.display !== 'none' && b.getClientRects().length) { b.click(); return true; } return false; }],
    ['KeyT', 'Alt+T', 'Table panel', () => { const c = chart(); if (!c) { return false; } const open = (c.state || {}).scanOpen !== false; c.setState({ scanOpen: !open }); return true; }],
    ['KeyI', 'Alt+I', 'Indicators panel', () => { const c = chart(); if (!c) { return false; } const st = c.state || {}; c.setState(st.menu === 'catalog' ? { menu: '' } : { menu: 'catalog', search: '' }); return true; }],
    ['KeyV', 'Alt+V', 'Data tab', () => { const c = chart(); if (!c) { return false; } c.setState({ tab: 'data' }); return true; }],
  ];
  function help() {
    const rows = KEYS.map((k) => STS.el('tr', {}, [STS.el('td', { style: 'padding:4px 14px 4px 0' }, [STS.el('kbd', { class: 'sx-kbd', text: k[1] })]), STS.el('td', { text: T(k[2]) })]));
    rows.push(STS.el('tr', {}, [STS.el('td', { style: 'padding:4px 14px 4px 0' }, [STS.el('kbd', { class: 'sx-kbd', text: 'Alt+/' })]), STS.el('td', { text: T('Keyboard shortcuts') })]));
    STS.dialog({ title: T('Pro Chart shortcuts'), body: STS.el('table', {}, rows), width: 380, buttons: [{ label: 'OK', primary: true }] });
  }
  STS.chartShortcuts = { list: KEYS.map((k) => [k[1], k[2]]), help };
  document.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) { return; }
    if (STS.view() !== 'chart') { return; }
    if (e.code === 'Slash') { e.preventDefault(); e.stopPropagation(); help(); return; }
    const k = KEYS.find((x) => x[0] === e.code); if (!k) { return; }
    e.preventDefault(); e.stopPropagation(); k[3]();
  }, true);

  // tooltips: the shortcut on the button it stands for
  function tips() {
    if (STS.view() !== 'chart') { return; }
    const set = (b, t) => { if (b && b.title !== t) { b.title = t; } };
    document.querySelectorAll('#app button').forEach((b) => {
      const s = b.textContent.trim();
      if (/^Indicators, patterns/.test(s) || /^المؤشرات/.test(s)) { set(b, T('Indicators panel') + ' (Alt+I)'); }
      else if (/MARKET PATTERN SCANNER|ماسح/.test(s) && b.querySelector('span')) { set(b, T('Table panel') + ' (Alt+T)'); }
      else if (s === 'DATA' || s === 'البيانات') { set(b, T('Data tab') + ' (Alt+V)'); }
    });
    set(document.querySelector('.sx-wl-btn'), T('Market data panel') + ' (Alt+M)');
  }
  STS.ready(tips); STS.on('view', () => setTimeout(tips, 120)); setInterval(tips, 1500);
  // the chart redraws its buttons often (that drops the tooltips): put them back right after each redraw
  const CP = VW.chart.cls.prototype;
  // 1.9.7: the Indicators panel opened on the group "chart", which the 1.9.4 grouping no longer has, so it showed
  // "Trend · 0 · Nothing matches". A group that does not exist opens the first real group instead.
  if (CP.setState && !CP.__sts197cat) {
    const s0 = CP.setState; CP.setState = function (u) {
      try { if (u && (u.menu === 'catalog' || 'cat' in u)) { const st = this.state || {}; const want = 'cat' in u ? u.cat : st.cat; const lib = this.library ? this.library() : [];
        const ids = ['fav', 'on', 'fx'].concat(lib.map((g) => g.id)); if (lib.length && ids.indexOf(want) < 0) { u = Object.assign({}, u, { cat: lib[0].id }); } } } catch (e) { /* keep the call */ }
      return s0.call(this, u);
    };
    CP.__sts197cat = 1;
  }
  if (CP.__render && !CP.__sts197tips) { const r0 = CP.__render; CP.__render = function () { const r = r0.apply(this, arguments); try { requestAnimationFrame(tips); } catch (e) { /* none */ } return r; }; CP.__sts197tips = 1; }
})();

