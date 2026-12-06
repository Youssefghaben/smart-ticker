/* STS 1.9 (update 2026-11-19, owner's list item 5) — a Delete button for every analysis and study feature
 * Analyze › Analysis manager (also in the Pro Chart right-click menu and the Studies library): one window with everything
 * you made, each with Delete, and "Delete all" per kind:
 *   drawings (per chart), indicators on the chart, your formulas, chart templates, multi-chart layouts, scanner scans,
 *   reports, alerts, Excel table templates.
 * The selected drawing on Pro Chart has its own Delete button and the Delete key (41-draw.js).
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el;
  STS.i18n.add({
    'Analysis manager': 'إدارة التحليلات', 'Drawings': 'الرسومات', 'Indicators on the chart': 'المؤشرات على الرسم', 'My formulas': 'معادلاتي', 'Chart templates': 'قوالب الرسم', 'Multi-chart layouts': 'تخطيطات الرسوم المتعددة',
    'Scanner scans': 'عمليات المسح المحفوظة', 'Reports': 'التقارير', 'Alerts': 'التنبيهات', 'Excel templates': 'قوالب إكسل', 'Delete': 'حذف', 'Delete all': 'حذف الكل', 'Nothing here.': 'لا يوجد شيء.',
    'Delete all of them? This cannot be undone.': 'حذف الكل؟ لا يمكن التراجع عن ذلك.', 'Deleted': 'تم الحذف', 'drawings': 'رسومات',
  });
  const LS = { get: (k, d) => { try { const v = window.localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* blocked */ } } };
  const chart = () => VW.chart && VW.chart.inst;
  const CP = VW.chart && VW.chart.cls && VW.chart.cls.prototype;
  const redrawChart = () => { const c = chart(); if (c && c.__render && STS.view() === 'chart') { c.__render(); } if (STS.draw && STS.draw.paint) { STS.draw.paint(); } };
  const resetView = (id, keys) => { const V = VW[id]; const c = V && V.inst; if (c) { keys.forEach((k) => { delete c[k]; }); if (c.state && 'saved' in c.state) { c.state = Object.assign({}, c.state, { saved: null }); } if (c.__render && STS.view() === id) { c.__render(); } } };
  // [kind, title, list() -> [{id, name, sub}], del(id), delAll()]
  const KINDS = [
    ['draw', 'Drawings', () => { const a = LS.get('sts.drawings', {}) || {}; return Object.keys(a).reduce((acc, k) => acc.concat((a[k] || []).map((d) => ({ id: k + '§' + d.id, name: d.t + (d.text ? ' · ' + d.text : ''), sub: k.replace('|', ' · ') }))), []); },
      (id) => { const [k, did] = id.split('§'); const a = LS.get('sts.drawings', {}) || {}; a[k] = (a[k] || []).filter((d) => d.id !== did); if (!a[k].length) { delete a[k]; } LS.set('sts.drawings', a); redrawChart(); }, () => { LS.set('sts.drawings', {}); redrawChart(); }],
    ['ind', 'Indicators on the chart', () => { const c = chart(); const st = (c && c.state) || {}; const names = {}; (c && c.library ? c.library() : []).forEach((g) => g.items.forEach((it) => { names[it[0]] = it[1]; })); return Object.keys(st.added || {}).filter((k) => st.added[k]).map((k) => ({ id: k, name: names[k] || k.toUpperCase(), sub: 'Pro Chart' })); },
      (id) => { const c = chart(); if (!c) { return; } const a = Object.assign({}, c.state.added || {}); delete a[id]; c.setState({ added: a }); }, () => { const c = chart(); if (c) { c.setState({ added: {} }); } }],
    ['fx', 'My formulas', () => { const s = CP && CP.fxLoad ? CP.fxLoad.call(chart() || {}) : {}; return Object.keys(s || {}).filter((k) => !(s[k] && s[k].cat)).map((k) => ({ id: k, name: s[k].name || k, sub: (s[k].kind || 'Formula') + ' · PRO Script' })); },
      (id) => { const c = chart() || {}; const s = Object.assign({}, CP.fxLoad.call(c)); delete s[id]; CP.fxSave.call(c, s); redrawChart(); }, () => { const c = chart() || {}; const s = CP.fxLoad.call(c); const keep = {}; Object.keys(s).forEach((k) => { if (s[k] && s[k].cat) { keep[k] = s[k]; } }); CP.fxSave.call(c, keep); redrawChart(); }],
    ['tpl', 'Chart templates', () => (LS.get('sts.chartTemplates', []) || []).map((t) => ({ id: t.id, name: t.name, sub: (t.state && t.state.interval) || '' })), (id) => LS.set('sts.chartTemplates', (LS.get('sts.chartTemplates', []) || []).filter((t) => t.id !== id)), () => LS.set('sts.chartTemplates', [])],
    ['lay', 'Multi-chart layouts', () => (LS.get('sts.multiLayouts', []) || []).map((t) => ({ id: t.name, name: t.name, sub: (t.cells || []).length + ' charts' })), (id) => LS.set('sts.multiLayouts', (LS.get('sts.multiLayouts', []) || []).filter((t) => t.name !== id)), () => LS.set('sts.multiLayouts', [])],
    ['scan', 'Scanner scans', () => (LS.get('sts.scans', []) || []).map((s, i) => ({ id: s.id || String(i), name: s.name || ('Scan ' + (i + 1)), sub: (s.crit || []).length + ' conditions' })), (id) => { LS.set('sts.scans', (LS.get('sts.scans', []) || []).filter((s, i) => (s.id || String(i)) !== id)); resetView('scanner', ['__R']); }, () => { LS.set('sts.scans', []); resetView('scanner', ['__R']); }],
    ['rep', 'Reports', () => (LS.get('sts.reports', []) || []).map((r, i) => ({ id: r.id || String(i), name: r.name || ('Report ' + (i + 1)), sub: (r.blocks || []).length + ' blocks' })), (id) => { LS.set('sts.reports', (LS.get('sts.reports', []) || []).filter((r, i) => (r.id || String(i)) !== id)); resetView('reports', []); }, () => { LS.set('sts.reports', []); resetView('reports', []); }],
    ['alert', 'Alerts', () => (LS.get('sts.alerts', []) || []).map((a) => ({ id: a.id, name: a.sym + ' · ' + (a.cond || '') + ' ' + (a.value == null ? '' : a.value), sub: a.note || '' })), (id) => { const a = (LS.get('sts.alerts', []) || []).filter((x) => x.id !== id); STS.store.set('sts.alerts', a); STS.emit('alerts', a); }, () => { STS.store.set('sts.alerts', []); STS.emit('alerts', []); }],
    ['xl', 'Excel templates', () => (LS.get('sts.excelTemplates', []) || []).map((t) => ({ id: t.name, name: t.name, sub: (t.feeds || []).length + ' feeds' })), (id) => LS.set('sts.excelTemplates', (LS.get('sts.excelTemplates', []) || []).filter((t) => t.name !== id)), () => LS.set('sts.excelTemplates', [])],
  ];
  function open(kind0) {
    let kind = kind0 || 'draw';
    STS.panel({ id: 'analysis-manager', title: 'Analysis manager', w: 760, h: 560, every: 3000, render(b, ctx) {
      b.textContent = '';
      const nav = el('div', { class: 'sx-tabs', style: 'flex-wrap:wrap' });
      KINDS.forEach((k) => { let n = 0; try { n = k[2]().length; } catch (e) { n = 0; } const bt = el('button', { type: 'button', class: 'sx-tab', 'aria-selected': kind === k[0] ? 'true' : 'false', text: T(k[1]) + ' · ' + n }); bt.onclick = () => { kind = k[0]; ctx.refresh(); }; nav.appendChild(bt); });
      b.appendChild(nav);
      const K = KINDS.find((k) => k[0] === kind); let list = []; try { list = K[2](); } catch (e) { list = []; }
      if (!list.length) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('Nothing here.') })); return; }
      const tb = el('table', { class: 'sx-table sx-dense' });
      list.forEach((it) => tb.appendChild(el('tr', {}, [el('td', { text: it.name }), el('td', { class: 'sx-muted', text: it.sub || '' }), el('td', { class: 'r' }, [el('button', { type: 'button', class: 'sx-btn sx-sm sx-danger', text: '🗑 ' + T('Delete'), on: { click: () => { K[3](it.id); STS.toast(T('Deleted') + ' · ' + it.name, 'success'); ctx.refresh(); } } })])])));
      b.appendChild(tb);
      b.appendChild(el('div', { class: 'sx-row', style: 'margin-top:10px' }, [el('button', { type: 'button', class: 'sx-btn sx-danger', text: T('Delete all') + ' · ' + T(K[1]), on: { click: () => STS.confirm(T('Delete all') + ' · ' + T(K[1]), T('Delete all of them? This cannot be undone.'), T('Delete all'), true).then((ok) => { if (ok) { K[4](); ctx.refresh(); } }) } })]));
    } });
  }
  STS.analysisManager = open;
  STS.actions = STS.actions || {}; STS.actions.analysis = () => open();
  if (STS.menuAdd) { STS.menuAdd('analyze', { id: 'analyze/manage', title: 'Analysis manager', ar: 'إدارة التحليلات', items: [['analyze.manager', 'Analysis manager (delete)…', 'إدارة التحليلات (حذف)…', 'sts:analysis']] }); }
  STS.i18n.add({ 'Analysis manager (delete)…': 'إدارة التحليلات (حذف)…' });
  // Pro Chart right-click menu: Analysis manager
  if (CP) {
    const rv = CP.renderVals;
    CP.renderVals = function () { const v = rv.apply(this, arguments); if (v.cmenu && Array.isArray(v.cmenu.more)) { const close = () => this.setState({ chartMenu: null }); v.cmenu.more = v.cmenu.more.concat([{ ic: '🗑', label: T('Analysis manager'), pick: () => { close(); open('draw'); } }]); } return v; };
  }
})();

