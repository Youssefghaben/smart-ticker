/* STS 1.9.4 — items 2 and 3: indicator panel controls and indicator settings after the indicator is on the chart
 *  ⚙ next to each indicator (legend gear on the price chart, ⚙ button on every indicator pane beside – and □):
 *    period / lengths, source (close, open, high, low, median, typical, weighted), calculation type (simple, exponential,
 *    weighted, triangular, Hull, smoothed), colour, line width and line style of every line, Save, Restore defaults —
 *    the indicator changes in place (no remove / add again).
 *  Built-in indicators become an editable copy when changed; Restore defaults puts the built-in back.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el; const C = VW.chart.cls.prototype; const inst = () => VW.chart.inst;
  STS.i18n.add({
    'Indicator settings': 'إعدادات المؤشر', 'Period': 'الفترة', 'Source': 'المصدر', 'Calculation type': 'نوع الحساب', 'Lines': 'الخطوط', 'Colour': 'اللون', 'Width': 'السماكة', 'Style': 'النمط', 'Solid': 'متصل', 'Dashed': 'متقطع', 'Dotted': 'منقط', 'Hidden': 'مخفي',
    'Save': 'حفظ', 'Restore defaults': 'استعادة الافتراضي', 'Cancel': 'إلغاء', 'Parameters': 'المعاملات', 'Close': 'الإغلاق', 'Open': 'الافتتاح', 'High': 'الأعلى', 'Low': 'الأدنى', 'Median (H+L)/2': 'الوسيط (H+L)/2', 'Typical (H+L+C)/3': 'النموذجي (H+L+C)/3', 'Weighted (H+L+2C)/4': 'المرجح (H+L+2C)/4',
    'Simple': 'بسيط', 'Exponential': 'أسي', 'Weighted': 'مرجح', 'Triangular': 'مثلثي', 'Hull': 'هَل', 'Smoothed': 'ممهد', 'Line': 'خط', 'Indicator settings saved': 'تم حفظ إعدادات المؤشر',
  });
  const SRC = [['Close', 'Close'], ['Open', 'Open'], ['High', 'High'], ['Low', 'Low'], ['((High + Low) / 2)', 'Median (H+L)/2'], ['((High + Low + Close) / 3)', 'Typical (H+L+C)/3'], ['((High + Low + 2 * Close) / 4)', 'Weighted (H+L+2C)/4']];
  const MA = [['Average', 'Simple'], ['XAverage', 'Exponential'], ['WAverage', 'Weighted'], ['TMA', 'Triangular'], ['SMMA', 'Smoothed']];
  // built-in indicators (worked out inside the chart with fixed settings) → editable PRO Script with the same defaults
  const BUILT = {
    sma: ['SMA', 'Plot1({MA}({SRC}, {P1=5}), "SMA");', 'Average'], ema: ['EMA', 'Plot1({MA}({SRC}, {P1=9}), "EMA");', 'XAverage'], wma: ['WMA', 'Plot1({MA}({SRC}, {P1=10}), "WMA");', 'WAverage'],
    bb: ['BB', 'Plot1(BollingerBand({SRC}, {P1=10}, {P2=2}), "Upper");\nPlot2(Average({SRC}, {P1=10}), "Middle");\nPlot3(BollingerBand({SRC}, {P1=10}, -{P2=2}), "Lower");'],
    kc: ['KC', 'Plot1(XAverage({SRC}, {P1=10}) + {P2=1.5} * ATR({P1=10}), "Upper");\nPlot2(XAverage({SRC}, {P1=10}), "Middle");\nPlot3(XAverage({SRC}, {P1=10}) - {P2=1.5} * ATR({P1=10}), "Lower");'],
    dc: ['DC', 'Plot1(Highest(High, {P1=10}), "Upper");\nPlot2((Highest(High, {P1=10}) + Lowest(Low, {P1=10})) / 2, "Middle");\nPlot3(Lowest(Low, {P1=10}), "Lower");'],
    env: ['ENV', 'Plot1({MA}({SRC}, {P1=10}) * (1 + {P2=2} / 100), "Upper");\nPlot2({MA}({SRC}, {P1=10}), "Basis");\nPlot3({MA}({SRC}, {P1=10}) * (1 - {P2=2} / 100), "Lower");', 'Average'],
    rsi: ['RSI', 'Plot1(RSI({SRC}, {P1=14}), "RSI");\nPlot2({P2=70}, "Overbought");\nPlot3({P3=30}, "Oversold");'], wr: ['%R', 'Plot1((Highest(High, {P1=14}) - Close) / (Highest(High, {P1=14}) - Lowest(Low, {P1=14})) * -100, "%R");\nPlot2(-20, "-20");\nPlot3(-80, "-80");'],
    stoch: ['STOCH', 'Plot1(Average(StochK({P1=9}), {P2=3}), "%K");\nPlot2(Average(Average(StochK({P1=9}), {P2=3}), {P3=3}), "%D");\nPlot3(80, "80");'], macd: ['MACD', 'Vars: M(0);\nM = MACD({SRC}, {P1=5}, {P2=13});\nPlot1(M, "MACD");\nPlot2(XAverage(M, {P3=4}), "Signal");\nPlot3(0, "0");'],
    cci: ['CCI', 'Plot1(CCI({P1=14}), "CCI");\nPlot2(100, "+100");\nPlot3(-100, "-100");'], roc: ['ROC', 'Plot1(ROC({SRC}, {P1=9}), "ROC");\nPlot2(0, "0");'], mom: ['MOM', 'Plot1(Momentum({SRC}, {P1=10}), "MOM");\nPlot2(0, "0");'],
    atr: ['ATR', 'Plot1(ATR({P1=14}), "ATR");'], aroon: ['AROON', 'Plot1(AroonUp({P1=10}), "Up");\nPlot2(AroonDn({P1=10}), "Down");'], bbp: ['%B', 'Plot1((Close - BollingerBand({SRC}, {P1=10}, -{P2=2})) / (BollingerBand({SRC}, {P1=10}, {P2=2}) - BollingerBand({SRC}, {P1=10}, -{P2=2})), "%B");\nPlot2(1, "1");\nPlot3(0, "0");'],
  };
  const fill = (tpl, p) => tpl.replace(/\{SRC\}/g, p.src || 'Close').replace(/\{MA\}/g, p.ma || 'Average').replace(/\{P(\d)=([\d.]+)\}/g, (m, i, d) => String(p['P' + i] != null ? p['P' + i] : d));
  const defs = (tpl) => { const o = {}; tpl.replace(/\{P(\d)=([\d.]+)\}/g, (m, i, d) => { o['P' + i] = Number(d); return m; }); return o; };
  // any other formula: its numbers inside function calls are the parameters; Close is the source; MA functions the type
  function scan(code) {
    const params = []; let i = 0;
    const out = String(code).replace(/(\b[A-Za-z]\w*\s*\([^()]*?)(\b\d+(?:\.\d+)?\b)(?=\s*\))/g, (m, pre, num) => { const fn = (pre.match(/([A-Za-z]\w*)\s*\($/) || pre.match(/([A-Za-z]\w*)\s*\(/) || [])[1] || ''; params.push({ i, v: Number(num), fn }); return pre + '{N' + (i++) + '}'; });
    return { tpl: out, params };
  }
  const fxs = () => (inst() && inst().fxLoad ? inst().fxLoad() : {});
  function lookup(key) {
    const c = inst(); const st = (c && c.state) || {};
    if (/^fx:/.test(key)) { const id = key.slice(3).replace(/:pane$/, ''); const e = fxs()[id]; return e ? { kind: 'fx', id, e } : null; }
    if (BUILT[key] && st.added && st.added[key]) { return { kind: 'built', id: key }; }
    const e = fxs()['cat_' + key]; if (e) { return { kind: 'fx', id: 'cat_' + key, e }; }
    return null;
  }
  function open(key) {
    const L = lookup(key); if (!L) { STS.toast(T('Indicator settings') + ': ' + key, 'info'); return; }
    const c = inst(); let code; let name; let isBuilt = L.kind === 'built'; let tpl; let P; let builtKey = isBuilt ? L.id : (L.e.builtin || null);
    if (isBuilt || builtKey) { const B = BUILT[builtKey]; name = B[0]; tpl = B[1]; P = Object.assign({ src: 'Close', ma: B[2] || 'Average' }, defs(tpl), isBuilt ? {} : (L.e.params || {})); }
    else { code = L.e.orig || L.e.code; name = L.e.name; const s = scan(code); tpl = s.tpl; P = { src: /\bClose\b/.test(code) ? 'Close' : '', ma: (code.match(/\b(XAverage|WAverage|TMA|SMMA|Average)\b/) || [])[1] || '' }; s.params.forEach((q) => { P['N' + q.i] = (L.e.params && L.e.params['N' + q.i] != null) ? L.e.params['N' + q.i] : q.v; }); P.__scan = s.params; P.__srcOn = !!P.src; P.__maOn = !!P.ma; if (L.e.params) { if (L.e.params.src) { P.src = L.e.params.src; } if (L.e.params.ma) { P.ma = L.e.params.ma; } } }
    const body = el('div', { class: 'sx-form' }); const inputs = {};
    body.appendChild(el('div', { class: 'sx-h', text: T('Parameters') }));
    const numKeys = Object.keys(P).filter((k) => /^[PN]\d+$/.test(k)).sort();
    numKeys.forEach((k, n) => { const lab = k[0] === 'P' ? (n === 0 ? T('Period') : T('Parameters') + ' ' + (n + 1)) : (((P.__scan || []).find((q) => 'N' + q.i === k) || {}).fn || T('Parameters')) + ' · ' + (n + 1); const inp = el('input', { class: 'sx-input', type: 'number', step: 'any', value: String(P[k]), style: 'width:120px' }); inputs[k] = inp; body.appendChild(el('label', { class: 'sx-f', style: 'display:flex;gap:10px;align-items:center;margin:5px 0' }, [el('span', { style: 'flex:0 0 160px', text: lab }), inp])); });
    let srcSel = null; let maSel = null;
    if ((isBuilt || builtKey) ? /\{SRC\}/.test(tpl) : P.__srcOn) { srcSel = el('select', { class: 'sx-select', style: 'width:auto' }, SRC.map((s) => el('option', { value: s[0], text: T(s[1]) }))); srcSel.value = P.src || 'Close'; body.appendChild(el('label', { class: 'sx-f', style: 'display:flex;gap:10px;align-items:center;margin:5px 0' }, [el('span', { style: 'flex:0 0 160px', text: T('Source') }), srcSel])); }
    if ((isBuilt || builtKey) ? /\{MA\}/.test(tpl) : P.__maOn) { maSel = el('select', { class: 'sx-select', style: 'width:auto' }, MA.map((s) => el('option', { value: s[0], text: T(s[1]) }))); maSel.value = P.ma || 'Average'; body.appendChild(el('label', { class: 'sx-f', style: 'display:flex;gap:10px;align-items:center;margin:5px 0' }, [el('span', { style: 'flex:0 0 160px', text: T('Calculation type') }), maSel])); }
    // lines: colour, width, style
    const cur = (L.e && L.e.style) || []; const nLines = Math.max(1, ((isBuilt || builtKey ? tpl : code).match(/Plot\d/g) || []).length);
    body.appendChild(el('div', { class: 'sx-h', text: T('Lines') })); const lines = [];
    for (let i = 0; i < Math.min(nLines, 6); i++) { const s = cur[i] || {}; const col = el('input', { type: 'color', value: /^#/.test(s.color || '') ? s.color : ['#1463ff', '#e08a00', '#12a150', '#8b5cf6', '#e5484d', '#06b6d4'][i] }); const w = el('select', { class: 'sx-select', style: 'width:auto' }, [1, 1.5, 2, 3, 4].map((x) => el('option', { value: x, text: x + ' px' }))); w.value = String(s.w || 1.6 > 1.5 ? (s.w || 2) : 1.5); const d = el('select', { class: 'sx-select', style: 'width:auto' }, [['none', 'Solid'], ['6 4', 'Dashed'], ['2 3', 'Dotted'], ['hide', 'Hidden']].map((x) => el('option', { value: x[0], text: T(x[1]) }))); d.value = s.hide ? 'hide' : (s.dash || 'none'); const on = el('input', { type: 'checkbox', checked: !!s.color }); col.oninput = () => { on.checked = true; }; lines.push({ col, w, d, on }); body.appendChild(el('div', { class: 'sx-row', style: 'flex-wrap:nowrap;margin:4px 0' }, [el('span', { style: 'flex:0 0 60px', text: T('Line') + ' ' + (i + 1) }), on, col, w, d])); }
    const collect = () => { const p = {}; numKeys.forEach((k) => { const v = Number(inputs[k].value); p[k] = isFinite(v) && inputs[k].value !== '' ? v : P[k]; }); if (srcSel) { p.src = srcSel.value; } if (maSel) { p.ma = maSel.value; } return p; };
    const styleOf = () => lines.map((x) => ({ color: x.on.checked ? x.col.value : '', w: Number(x.w.value), dash: x.d.value === 'hide' ? 'none' : x.d.value, hide: x.d.value === 'hide' }));
    const build = (p) => { if (isBuilt || builtKey) { return fill(tpl, p); } let s = tpl.replace(/\{N(\d+)\}/g, (m, i) => String(p['N' + i] != null ? p['N' + i] : P['N' + i])); if (p.src && p.src !== 'Close') { s = s.replace(/\bClose\b/g, p.src); } if (p.ma && P.ma && p.ma !== P.ma) { s = s.replace(/\b(XAverage|WAverage|TMA|SMMA|Average)\b(?=\s*\()/g, p.ma); } return s; };
    STS.dialog({ title: T('Indicator settings') + ' · ' + name, body, width: 560, modal: false, buttons: [
      { label: T('Restore defaults'), run: () => {
        const fx = Object.assign({}, fxs());
        if (builtKey) { delete fx[L.id]; c.fxSave(fx); const a = Object.assign({}, c.state.added || {}); a[builtKey] = true; c.setState({ added: a }); }
        else if (isBuilt) { /* already default */ }
        else { const e = Object.assign({}, fx[L.id]); e.code = e.orig || (STS.chartCatalog && /^cat_/.test(L.id) ? STS.chartCatalog[L.id.slice(4)] : e.code); delete e.style; delete e.params; delete e.orig; fx[L.id] = e; c.fxSave(fx); }
        STS.toast(T('Restore defaults') + ' · ' + name, 'success');
      } },
      { label: T('Cancel') },
      { label: T('Save'), primary: true, run: () => {
        const p = collect(); const fx = Object.assign({}, fxs()); const newCode = build(p);
        try { const ps = c.parse(newCode); if (ps.errors.length) { STS.toast('Line ' + ps.errors[0].line + ': ' + ps.errors[0].msg, 'error'); return false; } } catch (e) { STS.toast(e.message, 'error'); return false; }
        if (isBuilt) { const id = 'set_' + builtKey; fx[id] = { id, name: BUILT[builtKey][0] + ' ' + Object.keys(p).filter((k) => /^P/.test(k)).map((k) => p[k]).join(' '), kind: 'Indicator', code: newCode, on: true, at: Date.now(), builtin: builtKey, params: p, style: styleOf() }; c.fxSave(fx); const a = Object.assign({}, c.state.added || {}); delete a[builtKey]; c.setState({ added: a }); }
        else { const e = Object.assign({}, fx[L.id]); if (!e.orig && !e.builtin) { e.orig = e.code; } e.code = newCode; e.params = p; e.style = styleOf(); if (e.builtin) { e.name = BUILT[e.builtin][0] + ' ' + Object.keys(p).filter((k) => /^P/.test(k)).map((k) => p[k]).join(' '); } fx[L.id] = e; c.fxSave(fx); }
        STS.toast(T('Indicator settings saved'), 'success');
      } },
    ] });
  }
  STS.indSettings = open;
  // apply the saved colours / widths / styles, and point every legend gear here
  const rv = C.renderVals;
  C.renderVals = function () {
    const v = rv.apply(this, arguments);
    try {
      const fx = this.fxLoad ? this.fxLoad() : {};
      const paint = (o, id) => { const s = (fx[id] || {}).style; if (!s) { return; } ['l1', 'l2', 'l3'].forEach((k, i) => { const q = s[i]; if (q && o[k] && o[k].show !== 'none') { o[k] = Object.assign({}, o[k], q.color ? { color: q.color } : {}, { w: String(q.w || o[k].w), dash: q.dash || 'none' }, q.hide ? { show: 'none' } : {}); } }); };
      (v.overlays || []).forEach((o) => { if (/^fx:/.test(o.key)) { paint(o, o.key.slice(3)); } });
      (v.panes || []).forEach((p) => { if (/^fx:/.test(p.key)) { paint(p, p.key.slice(3).replace(/:pane$/, '')); const s = (fx[p.key.slice(3).replace(/:pane$/, '')] || {}).style; if (s) { (p.vals || []).forEach((x, i) => { if (s[i] && s[i].color) { x.color = s[i].color; } }); } } });
      (v.overlayLegend || []).forEach((lg) => { const s = /^fx:/.test(lg.key) ? (fx[lg.key.slice(3)] || {}).style : null; if (s) { (lg.vals || []).forEach((x, i) => { if (s[i] && s[i].color) { x.color = s[i].color; } }); } lg.settings = () => open(lg.key); });
    } catch (e) { /* keep the chart */ }
    return v;
  };
  // ⚙ beside the – and □ of every indicator pane (71-chart-plus.js draws those)
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('.sx-panebtn-g button[data-a="set"]'); if (b) { e.stopPropagation(); const k = b.getAttribute('data-k'); open(k === '__price' ? '' : k); } }, true);
  // (1.9.7: 71-chart-plus.js now draws the ⚙ itself, with – and □, at the top of every pane)
  // double-click an indicator pane: its settings
  document.addEventListener('dblclick', (e) => { const p = e.target && e.target.closest && e.target.closest('#app .pc-pane[data-pane-key]'); if (p) { e.stopPropagation(); e.preventDefault(); open(p.getAttribute('data-pane-key')); } }, true);
})();

