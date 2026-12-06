/* STS 1.7 — Pro Chart (Word file C1–C22, G4)
 *  C4/G4 zoom with the mouse wheel, the + / − / Reset buttons and the keyboard; drag to pan; symbol search box (existing)
 *  C3 enlarge the chart or the indicator panes · C5 empty space on all four sides, price axis right and left, indicator
 *  values on the axis · C8 tooltips (choose the fields) · C1 named templates: save, apply, rename, delete, export, import
 *  C2 2 or 4 charts with their own symbol, interval and range, arranged by interval, range or watch-list order
 *  C6 "Formula builder" opens a pop-up editor · C12 buy / sell at a chart level (support, resistance, selected bar)
 *  C13 settings icon · C14 double-click the chart or a pane for its settings · C15 snapshot (PNG, clipboard)
 *  C16 Excel export with the data table and live formulas · C17 alerts on chart levels · C19 own window (detach)
 *  C21 help for every feature and indicator · C22 right-click menu items you can show or hide · Replay
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el; const f = STS.fmt;
  const C = VW.chart.cls.prototype;
  STS.i18n.add({
    'Chart settings': 'إعدادات الرسم', 'Price axis on the left too': 'محور السعر على اليسار أيضاً', 'Indicator values on the price axis': 'قيم المؤشرات على محور السعر', 'Empty bars on the left': 'أعمدة فارغة يساراً',
    'Empty bars on the right': 'أعمدة فارغة يميناً', 'Space above and below (%)': 'مساحة أعلى وأسفل (%)', 'Tooltip': 'التلميح', 'Show tooltips': 'إظهار التلميحات', 'Right-click menu': 'قائمة الزر الأيمن',
    'Templates': 'القوالب', 'Save as template…': 'حفظ كقالب…', 'Template name': 'اسم القالب', 'Apply': 'تطبيق', 'Rename': 'إعادة تسمية', 'Export': 'تصدير', 'Import': 'استيراد', 'No templates yet.': 'لا توجد قوالب بعد.',
    'Multi-chart': 'رسوم متعددة', 'Arrange by': 'ترتيب حسب', 'Interval': 'الفاصل', 'Range': 'المدى', 'Watch-list order': 'ترتيب قائمة المتابعة', 'Formula': 'معادلة', 'Add formula': 'إضافة معادلة',
    'Name': 'الاسم', 'Kind': 'النوع', 'Code': 'الشيفرة', 'Start from': 'ابدأ من', 'Open the full Formula builder': 'فتح منشئ المعادلات الكامل', 'Add to chart': 'إضافة إلى الرسم',
    'Trade from the chart': 'التداول من الرسم', 'At support': 'عند الدعم', 'At resistance': 'عند المقاومة', 'At the selected bar': 'عند العمود المحدد', 'At the last price': 'عند آخر سعر', 'Buy': 'شراء', 'Sell': 'بيع',
    'Snapshot saved': 'تم حفظ الصورة', 'Copied to the clipboard': 'تم النسخ', 'Indicators': 'المؤشرات', 'Visible': 'ظاهر', 'Remove': 'إزالة', 'Help': 'مساعدة', 'Search help…': 'ابحث في المساعدة…',
    'Stop replay': 'إيقاف الإعادة', '▶ Replay': '▶ إعادة', 'Pattern scanner': 'ماسح النماذج', 'Alert at this price': 'تنبيه عند هذا السعر', 'Buy here': 'شراء هنا', 'Sell here': 'بيع هنا', 'Copy price': 'نسخ السعر',
  });
  const PREF = () => STS.store.get('sts.chartPrefs', {}) || {};
  const setPref = (p) => { STS.store.set('sts.chartPrefs', Object.assign(PREF(), p)); rerender(); };
  const inst = () => VW.chart.inst;
  const rerender = () => { const c = inst(); if (c && c.__render && STS.view() === 'chart') { c.__render(); } };
  const sym = () => String(window.__stsChartSym || window.__stsSel || '1120').toUpperCase();

  // ---------------- zoom / pan / replay: the chart shows a window of the bars ----------------
  const bars0 = C.bars;
  C.bars = function () {
    const full = bars0.call(this); const st = this.state || {}; const n = full.length; this.__fullBars = full; if (n < 3) { this.__view = [0, n]; this.__fullN = n; return full; }
    const cnt = STS.clamp(Math.round(st.zoomN || Math.min(n, 150)), Math.min(22, n), n);   // opens on the newest 150 bars; zoom out for more   // the patterns and wave counts need 22 bars
    let end = n - Math.max(0, Math.round(st.panOff || 0));
    if (st.replayAt != null) { end = Math.min(end, Math.max(cnt > 20 ? 20 : 3, st.replayAt)); }
    end = STS.clamp(end, Math.min(cnt, n), n);
    this.__fullN = n; this.__view = [end - cnt, end];
    return full.slice(end - cnt, end);
  };
  function zoom(c, factor) {
    const st = c.state || {}; const n = c.__fullN || 150; const cur = st.zoomN || Math.min(n, 150);
    let next = Math.round(cur * factor);
    // zooming out past the loaded bars loads more history: at most 600 bars, and at most once a second
    // (a wheel spin used to jump straight to 1500 bars, which made the chart slow and buried it in pattern labels)
    if (factor > 1 && cur >= n) { const t = Date.now(); if (t - (zoom.at || 0) > 1000) { zoom.at = t; const nb = Math.min(1000000, Math.round((Number(window.__stsChartNB) || 150) * 2));   /* 1.9.3: zoom out all the way to the first trading day */ if (nb !== window.__stsChartNB) { window.__stsChartNB = nb; if (window.__stsChartSeries) { window.__stsChartSeries.clear(); } } } next = null; }
    c.setState({ zoomN: next == null ? null : STS.clamp(next, Math.min(22, n), n), sel: null });
  }
  function pan(c, bars) { const st = c.state || {}; const n = c.__fullN || 150; const cnt = (c.__lastBars || []).length || n; c.setState({ panOff: STS.clamp((st.panOff || 0) + bars, 0, Math.max(0, n - cnt)), sel: null }); }
  const chartEl = (t) => t && t.closest && t.closest('[data-pc-chart]');
  document.addEventListener('wheel', (e) => { const h = chartEl(e.target); const c = inst(); if (!h || !c) { return; } e.preventDefault(); if (e.shiftKey) { pan(c, e.deltaY > 0 ? -5 : 5); } else { zoom(c, e.deltaY < 0 ? 0.85 : 1.18); } }, { capture: true, passive: false });
  document.addEventListener('mousedown', (e) => {
    const h = chartEl(e.target); const c = inst(); if (!h || !c || e.button !== 0 || (STS.draw && (STS.draw.armed() || (STS.draw.hit && STS.draw.hit(e))))) { return; }   // 1.9: a press on a drawing selects / moves it
    const sx = e.clientX; const w = h.getBoundingClientRect().width; const st = c.state || {}; const cnt = ((c.__lastBars || []).length || 150) + (st.padL == null ? 1 : st.padL) + (st.padR == null ? 5 : st.padR); let moved = 0; const off0 = st.panOff || 0;
    // item 23: drag sideways = through history, drag up / down = move the price scale (double-click the axis: automatic)
    const sy = e.clientY; const hh = h.getBoundingClientRect().height || 1; const y0 = Number(st.yOff) || 0; let lastY = y0;
    const mv = (ev) => {
      const d = Math.round(((ev.clientX - sx) / w) * cnt); const dyF = Math.round(((ev.clientY - sy) / hh) * 200) / 200;
      if (Math.abs(ev.clientX - sx) > 4 || Math.abs(ev.clientY - sy) > 4) { moved = 1; h.style.cursor = 'grabbing'; }
      if (moved && (d !== c.__panD || y0 + dyF !== lastY)) { c.__panD = d; lastY = y0 + dyF; const n = c.__fullN || 150; c.setState({ panOff: STS.clamp(off0 + d, 0, Math.max(0, n - ((c.__lastBars || []).length || n))), yOff: lastY }); }
    };
    const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); h.style.cursor = ''; c.__panD = null; if (moved) { h.addEventListener('click', (ev) => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true }); } };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  }, true);
  document.addEventListener('keydown', (e) => { const h = chartEl(document.activeElement); const c = inst(); if (!h || !c) { return; } if (e.key === '+' || e.key === '=') { zoom(c, 0.85); e.preventDefault(); } else if (e.key === '-' || e.key === '_') { zoom(c, 1.18); e.preventDefault(); } else if (e.key === '0') { c.setState({ zoomN: null, panOff: 0, sel: null }); e.preventDefault(); } }, true);

  // ---------------- C8 tooltip ----------------
  let tip = null;
  document.addEventListener('mousemove', (e) => {
    const h = chartEl(e.target); const c = inst(); const P = PREF();
    if (!h || !c || P.tips === false) { if (tip) { tip.style.display = 'none'; } return; }
    const st = c.state || {}; const raw = c.__lastBars || []; const n = raw.length; if (!n) { return; }
    const LM = st.padL == null ? 1 : st.padL; const RM = st.padR == null ? 5 : st.padR; const r = h.getBoundingClientRect();
    const i = Math.floor((((e.clientX - r.left) / r.width) * (n + LM + RM)) - LM); const b = raw[i];
    if (!b) { if (tip) { tip.style.display = 'none'; } return; }
    if (!tip) { tip = el('div', { class: 'sx-tip' }); STS.layer().appendChild(tip); }
    const p = raw[i - 1]; const ch = p ? b[5] - p[5] : 0; const F = Object.assign({ ohlc: true, chg: true, vol: true, range: true, ind: true }, P.tipFields || {});
    const lines = [el('b', { text: (b[6] || b[0]) })];
    if (F.ohlc) { lines.push(el('div', { class: 'sx-num', text: 'O ' + b[2].toFixed(2) + '  H ' + b[3].toFixed(2) + '  L ' + b[4].toFixed(2) + '  C ' + b[5].toFixed(2) })); }
    if (F.chg && p) { lines.push(el('div', { class: 'sx-num ' + (ch > 0 ? 'sx-up' : ch < 0 ? 'sx-dn' : ''), text: f.chg(ch) + ' (' + f.pct((ch / p[5]) * 100) + ')' })); }
    if (F.vol && b[7] != null) { lines.push(el('div', { class: 'sx-num', text: 'Vol ' + f.big(b[7]) })); }
    if (F.range) { lines.push(el('div', { class: 'sx-num sx-muted', text: 'Range ' + (b[3] - b[4]).toFixed(2) })); }
    if (F.ind && c.__lastV && i === (st.sel == null ? n - 1 : st.sel)) { (c.__lastV.overlayLegend || []).concat(c.__lastV.panes || []).forEach((o) => { (o.vals || []).forEach((v) => lines.push(el('div', { class: 'sx-num', style: 'color:' + v.color, text: o.title + (v.label ? ' ' + v.label : '') + ' ' + v.value }))); }); }
    // item 27: the bar under the mouse becomes the selected bar, so the legend and the tooltip show its indicator values
    if (F.ind && i !== (st.sel == null ? n - 1 : st.sel) && !c.__hoverT) { c.__hoverT = setTimeout(() => { c.__hoverT = null; }, 90); c.setState({ sel: i }); }
    tip.replaceChildren(...lines); tip.style.display = 'block';
    tip.style.left = Math.min(window.innerWidth - tip.offsetWidth - 8, e.clientX + 14) + 'px'; tip.style.top = Math.min(window.innerHeight - tip.offsetHeight - 8, e.clientY + 14) + 'px';
  }, true);

  // ---------------- C1 templates ----------------
  const TK = 'sts.chartTemplates'; const KEYS = ['added', 'hidden', 'show', 'ctype', 'interval', 'tf', 'fav', 'zz', 'ewModel', 'hmModel', 'padL', 'padR', 'padY', 'leftAxis', 'axisVals'];
  const tpls = () => STS.store.get(TK, []) || [];
  function snapOf(c) { const st = c.state || {}; const o = {}; KEYS.forEach((k) => { if (st[k] !== undefined) { o[k] = JSON.parse(JSON.stringify(st[k])); } }); return o; }
  function applyTpl(t) { const c = inst(); if (!c) { return; } const p = {}; KEYS.forEach((k) => { p[k] = t.state[k] !== undefined ? t.state[k] : undefined; }); if (window.__stsChartSeries) { window.__stsChartSeries.clear(); } c.setState(Object.assign(p, { sel: null, zoomN: null, panOff: 0 })); STS.toast(T('Apply') + ' · ' + t.name, 'success'); }
  function openTemplates() {
    const host = el('div');
    const paint = () => {
      host.textContent = ''; const list = tpls();
      host.appendChild(el('div', { class: 'sx-row', style: 'margin-bottom:10px' }, [
        el('button', { type: 'button', class: 'sx-btn sx-primary', text: T('Save as template…'), on: { click: () => STS.prompt(T('Templates'), T('Template name'), 'My template ' + (list.length + 1)).then((nm) => { if (!nm) { return; } const all = tpls(); const ex = all.find((x) => x.name === nm); const t = { id: ex ? ex.id : STS.uid('tp'), name: nm, at: Date.now(), state: snapOf(inst()) }; if (ex) { Object.assign(ex, t); } else { all.push(t); } STS.store.set(TK, all); paint(); }) } }),
        el('button', { type: 'button', class: 'sx-btn', text: T('Import'), on: { click: () => { const i = el('input', { type: 'file', accept: '.json' }); i.onchange = () => { const fl = i.files[0]; if (!fl) { return; } fl.text().then((txt) => { try { const o = JSON.parse(txt); const arr = Array.isArray(o) ? o : [o]; const all = tpls(); arr.filter((x) => x && x.state).forEach((x) => all.push({ id: STS.uid('tp'), name: x.name || 'Imported', at: Date.now(), state: x.state })); STS.store.set(TK, all); paint(); } catch (e) { STS.toast(e.message, 'error'); } }); }; i.click(); } } }),
        el('button', { type: 'button', class: 'sx-btn', text: T('Export') + ' (all)', disabled: !list.length, on: { click: () => download('STS_chart_templates.json', JSON.stringify(list, null, 1)) } }),
      ]));
      if (!list.length) { host.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('No templates yet.') })); return; }
      list.forEach((t) => host.appendChild(el('div', { class: 'sx-li' }, [
        el('div', { style: 'flex:1;min-width:0' }, [el('b', { text: t.name }), el('div', { class: 'sx-muted', style: 'font-size:11.5px', text: Object.keys(t.state.added || {}).filter((k) => t.state.added[k]).length + ' indicators · ' + (t.state.interval || '1D') + (t.state.tf ? ' · ' + t.state.tf : '') + ' · ' + f.date(t.at) })]),
        el('button', { type: 'button', class: 'sx-btn sx-sm sx-primary', text: T('Apply'), on: { click: () => applyTpl(t) } }),
        el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Save'), title: 'Overwrite with the current chart', on: { click: () => { const all = tpls(); const x = all.find((q) => q.id === t.id); x.state = snapOf(inst()); x.at = Date.now(); STS.store.set(TK, all); paint(); } } }),
        el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Rename'), on: { click: () => STS.prompt(T('Rename'), T('Template name'), t.name).then((nm) => { if (nm) { const all = tpls(); all.find((q) => q.id === t.id).name = nm; STS.store.set(TK, all); paint(); } }) } }),
        el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Export'), on: { click: () => download('STS_template_' + t.name.replace(/[^\w-]+/g, '_') + '.json', JSON.stringify(t, null, 1)) } }),
        el('button', { type: 'button', class: 'sx-btn sx-sm sx-danger', text: T('Delete'), on: { click: () => STS.confirm(T('Delete'), t.name, T('Delete'), true).then((ok) => { if (ok) { STS.store.set(TK, tpls().filter((q) => q.id !== t.id)); paint(); } }) } }),
      ])));
    };
    paint(); STS.dialog({ title: T('Templates'), body: host, width: 680 });
  }
  function download(name, text, type) { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: type || 'application/json' })), download: name }); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }

  // ---------------- C2 multi-chart ----------------
  function drawCandles(cv, bars) {
    const dpr = window.devicePixelRatio || 1; const W = cv.clientWidth || 300; const H = cv.clientHeight || 200; cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const cs = getComputedStyle(cv); const up = cs.getPropertyValue('--up').trim() || '#12A150'; const dn = cs.getPropertyValue('--dn').trim() || '#E5484D'; const mute = cs.getPropertyValue('--mute').trim() || '#888'; const line = cs.getPropertyValue('--line').trim() || '#ddd';
    g.clearRect(0, 0, W, H); if (!bars.length) { g.fillStyle = mute; g.font = '12px sans-serif'; g.fillText('No bars yet', 10, 20); return; }
    const R = 50; const n = bars.length; const lo0 = Math.min(...bars.map((b) => b[4])); const hi0 = Math.max(...bars.map((b) => b[3])); const pd = (hi0 - lo0) * 0.07 || 1; const lo = lo0 - pd; const hi = hi0 + pd;
    const sl = (W - R) / (n + 3); const x = (i) => sl * (i + 1); const y = (v) => 6 + ((hi - v) / (hi - lo)) * (H - 22);
    g.strokeStyle = line; g.fillStyle = mute; g.font = '10px IBM Plex Mono, monospace'; for (let k = 0; k <= 4; k++) { const v = lo + ((hi - lo) * k) / 4; g.beginPath(); g.moveTo(0, y(v)); g.lineTo(W - R, y(v)); g.stroke(); g.fillText(v.toFixed(2), W - R + 4, y(v) + 3); }
    bars.forEach((b, i) => { const c = b[5] >= b[2] ? up : dn; g.strokeStyle = c; g.fillStyle = c; g.beginPath(); g.moveTo(x(i), y(b[3])); g.lineTo(x(i), y(b[4])); g.stroke(); const bw = Math.max(1, sl * 0.6); g.fillRect(x(i) - bw / 2, Math.min(y(b[2]), y(b[5])), bw, Math.max(1, Math.abs(y(b[2]) - y(b[5])))); });
    g.fillStyle = mute; [0, n - 1].forEach((i) => g.fillText(bars[i][6] || '', Math.min(W - R - 70, x(i)), H - 3));
  }
  function openMulti(count) {
    const IVS = ['1m', '5m', '15m', '1h', '4h', '1D', '1W', '1M']; const TFS = ['', '1D', '5D', '1M', '3M', '6M', 'YTD', '1Y', '5Y'];
    const pins = ((VW.watch.inst || {}).state || {}).pins || ['1020', '1120', '1180'];
    const cells = Array.from({ length: count }, (_, i) => ({ sym: i === 0 ? sym() : (pins[i - 1] || sym()), iv: ['1D', '1h', '1W', '15m'][i % 4], tf: '' }));
    let by = 'none';
    STS.panel({ id: 'multichart', title: 'Multi-chart', w: count === 2 ? 1000 : 1100, h: count === 2 ? 480 : 720, every: 5000, tools(bar, ctx) {
      const sel = el('select', { class: 'sx-select', title: T('Arrange by') }, [['none', T('Arrange by')], ['iv', T('Interval')], ['tf', T('Range')], ['wl', T('Watch-list order')]].map((x) => el('option', { value: x[0], text: x[1] })));
      sel.onchange = () => { by = sel.value; if (by === 'iv') { cells.sort((a, b) => IVS.indexOf(a.iv) - IVS.indexOf(b.iv)); } else if (by === 'tf') { cells.sort((a, b) => TFS.indexOf(a.tf) - TFS.indexOf(b.tf)); } else if (by === 'wl') { cells.sort((a, b) => ((pins.indexOf(a.sym) + 1) || 99) - ((pins.indexOf(b.sym) + 1) || 99)); } ctx.refresh(); }; bar.appendChild(sel);
    }, render(b) {
      if (!b.__grid || b.__grid.n !== cells.length) { b.textContent = ''; b.__grid = el('div', { class: 'sx-mgrid sx-m' + count }); b.__grid.n = cells.length; b.appendChild(b.__grid); }
      const g = b.__grid; g.textContent = '';
      cells.forEach((c, i) => {
        const s = el('input', { class: 'sx-input sx-sm', value: c.sym, style: 'width:80px' }); s.onchange = () => { c.sym = s.value.trim().toUpperCase(); draw(); };
        const iv = el('select', { class: 'sx-select sx-sm' }, IVS.map((x) => el('option', { value: x, text: x }))); iv.value = c.iv; iv.onchange = () => { c.iv = iv.value; draw(); };
        const tf = el('select', { class: 'sx-select sx-sm' }, TFS.map((x) => el('option', { value: x, text: x || '—' }))); tf.value = c.tf; tf.onchange = () => { c.tf = tf.value; draw(); };
        const info = el('span', { class: 'sx-muted sx-num', style: 'font-size:11px' }); const cv = el('canvas', { class: 'sx-canvas', style: 'flex:1;min-height:0' });
        const draw = () => { let L = { bars: [], live: false }; try { L = window.__stsChartSeries(c.sym, c.iv, c.tf); } catch (e) { /* none */ } const bb = L.live ? L.bars : []; info.textContent = bb.length ? bb[bb.length - 1][5].toFixed(2) + ' · ' + bb.length + ' bars' : 'sample / waiting'; requestAnimationFrame(() => drawCandles(cv, bb)); };
        const open = el('button', { type: 'button', class: 'sx-btn sx-sm', text: '↗', title: 'Open in Pro Chart', on: { click: () => { window.__stsChartSym = c.sym; const ch = inst(); if (ch) { ch.setState({ interval: c.iv, tf: c.tf, sel: null }); } STS.open('chart'); } } });
        g.appendChild(el('div', { class: 'sx-mcell' }, [el('div', { class: 'sx-row', style: 'flex-wrap:nowrap' }, [el('b', { text: '#' + (i + 1) }), s, iv, tf, info, open]), cv]));
        draw();
      });
    } });
  }

  // ---------------- C6 formula pop-up ----------------
  function openFormula(edit) {
    const c = inst(); const store = c.fxLoad ? c.fxLoad() : {};
    const F = VW.formula && VW.formula.cls && VW.formula.cls.prototype; const starters = F && F.templates ? F.templates.call({}) : [];
    const nm = el('input', { class: 'sx-input', value: edit ? edit.name : 'My formula' }); const kind = el('select', { class: 'sx-select' }, ['Indicator', 'Strategy', 'Scan', 'Alert'].map((k) => el('option', { value: k, text: k }))); kind.value = edit ? edit.kind || 'Indicator' : 'Indicator';
    const code = el('textarea', { class: 'sx-input sx-code', rows: '14', spellcheck: 'false' }); code.value = edit ? edit.code : 'Inputs: Len(14);\n\nPlot1(RSI(Close, Len), "RSI");\nPlot2(70, "Overbought");\nPlot3(30, "Oversold");\n';
    const from = el('select', { class: 'sx-select' }, [el('option', { value: '', text: '—' })].concat(starters.map((t) => el('option', { value: t.id, text: t.name })))); from.onchange = () => { const t = starters.find((x) => x.id === from.value); if (t) { code.value = t.code; nm.value = t.name; kind.value = t.kind; } };
    const err = el('div', { class: 'sx-err', style: 'min-height:16px;font-size:12px' });
    const body = el('div', { class: 'sx-form' }, [el('div', { class: 'sx-row', style: 'flex-wrap:nowrap' }, [el('label', { class: 'sx-field', style: 'flex:2' }, [el('span', { text: T('Name') }), nm]), el('label', { class: 'sx-field', style: 'flex:1' }, [el('span', { text: T('Kind') }), kind]), el('label', { class: 'sx-field', style: 'flex:2' }, [el('span', { text: T('Start from') }), from])]), el('label', { class: 'sx-field' }, [el('span', { text: T('Code') + ' (PRO Script)' }), code]), err]);
    STS.dialog({ title: T('Add formula'), body, width: 720, modal: false, buttons: [
      { label: T('Open the full Formula builder'), run: () => { STS.open('formula'); } },
      { label: T('Add to chart'), primary: true, run: () => {
        let parsed = null; try { parsed = c.parse(code.value); } catch (e) { parsed = { errors: [{ line: 0, msg: e.message }] }; }
        if (parsed.errors && parsed.errors.length) { err.textContent = 'Line ' + parsed.errors[0].line + ': ' + parsed.errors[0].msg; return false; }
        const id = edit ? edit.id : STS.uid('fx'); const s = Object.assign({}, c.fxLoad()); s[id] = { id, name: nm.value || 'Formula', kind: kind.value, code: code.value, on: true, at: Date.now() }; c.fxSave(s); STS.toast(T('Add to chart') + ' · ' + nm.value, 'success');
      } },
    ] });
    return store;
  }

  // ---------------- C12 trade at a chart level ----------------
  function levels() { const v = (inst() || {}).__lastV || {}; const num = (s) => { const m = String(s || '').match(/(\d+(?:\.\d+)?)/); return m ? Number(m[1]) : null; }; const sr = v.sr || {}; const raw = (inst() || {}).__lastBars || []; const st = (inst() || {}).state || {}; const sel = st.sel == null ? raw.length - 1 : st.sel; return { sup: num((sr.sLabel || '').split('–')[1]) || num(sr.sLabel), res: num((sr.rLabel || '').replace(/^R\s*/, '')), selPx: raw[sel] ? raw[sel][5] : null, last: raw.length ? raw[raw.length - 1][5] : null }; }
  function openTrade(side0, price0) {
    const L = levels(); let side = side0 || 'buy';
    const px = el('input', { class: 'sx-input', type: 'number', step: '0.01', value: (price0 || L.last || '').toString() }); const qty = el('input', { class: 'sx-input', type: 'number', min: '1', step: '1', value: '100' });
    const bB = el('button', { type: 'button', class: 'sx-btn' }, T('Buy')); const bS = el('button', { type: 'button', class: 'sx-btn' }, T('Sell'));
    const paint = () => { bB.className = 'sx-btn' + (side === 'buy' ? ' sx-buy' : ''); bS.className = 'sx-btn' + (side === 'sell' ? ' sx-sell' : ''); }; bB.onclick = () => { side = 'buy'; paint(); }; bS.onclick = () => { side = 'sell'; paint(); }; paint();
    // item 32: also the Fibonacci levels and horizontal lines drawn on this chart, and the auto Fibonacci levels
    const extra = [];
    (STS.draw ? STS.draw.list() : []).forEach((d) => {
      if (/Fibonacci retracement/.test(d.t) && d.pts.length >= 2) { const p0 = d.pts[0].p; const p1 = d.pts[1].p; [0.236, 0.382, 0.5, 0.618, 0.786].forEach((r) => extra.push(['Fib ' + r, p1 + (p0 - p1) * r])); }
      if (/Horizontal|Price label/.test(d.t) && d.pts.length) { extra.push([T('Line'), d.pts[0].p]); }
      if (/Trend line|Ray|Extended line/.test(d.t) && d.pts.length >= 2) { extra.push([d.t, d.pts[1].p]); }
    });
    ((inst() || {}).__lastV || {}).fibLabels && ((inst().__lastV.fibLabels) || []).forEach((fl) => { const m = String(fl.label || '').match(/([\d.]+)\s*$/); if (m) { extra.push(['Auto ' + String(fl.label).split(' ')[0], Number(m[1])]); } });
    const lv = el('div', { class: 'sx-row' }, [['At support', L.sup], ['At resistance', L.res], ['At the selected bar', L.selPx], ['At the last price', L.last]].filter((x) => x[1]).map((x) => [T(x[0]), x[1]]).concat(extra.filter((x) => isFinite(x[1]) && x[1] > 0).slice(0, 16)).map((x) => el('button', { type: 'button', class: 'sx-btn sx-sm', text: x[0] + ' ' + Number(x[1]).toFixed(2), on: { click: () => { px.value = Number(x[1]).toFixed(2); } } })));
    const body = el('div', { class: 'sx-form' }, [el('div', { class: 'sx-row' }, [el('b', { text: sym() }), bB, bS]), lv, el('label', { class: 'sx-field' }, [el('span', { text: T('Price') }), px]), el('label', { class: 'sx-field' }, [el('span', { text: T('Quantity') }), qty])]);
    STS.dialog({ title: T('Trade from the chart'), body, width: 460, buttons: [{ label: T('Cancel') }, { label: 'Place order', primary: true, run: (close) => {
      const o = { symbol: sym(), side, qty: qty.value, type: 'limit', price: px.value, src: 'chart' };
      if (STS.cloud && STS.cloud.order) { STS.cloud.order(o).then((r) => { STS.toast('Order ' + r.status + ' · ' + r.side.toUpperCase() + ' ' + r.qty + ' ' + r.symbol + ' @ ' + Number(r.price).toFixed(2), 'success'); close(); }).catch((e) => STS.toast(T(e.message), 'error')); return false; }
      const w = VW.watch.inst; if (w) { STS.open('watch'); setTimeout(() => w.openWin('tk', sym(), { side, price: Number(px.value), q: Number(qty.value) }), 200); }
    } }] });
  }

  // ---------------- C15 snapshot ----------------
  async function snapshot() {
    const h = document.querySelector('#app [data-pc-chart]'); if (!h) { return; }
    const r = h.getBoundingClientRect(); const axis = h.nextElementSibling; const ar = axis ? axis.getBoundingClientRect() : { width: 0 };
    const dpr = 2; const W = r.width + ar.width; const H = r.height; const cv = el('canvas'); cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const root = h.closest('.t-dark, .t-bright') || document.body; const cs = getComputedStyle(root);
    g.fillStyle = cs.getPropertyValue('--bg').trim() || '#fff'; g.fillRect(0, 0, W, H);
    const svgs = Array.from(h.querySelectorAll(':scope > svg')).filter((s) => getComputedStyle(s).display !== 'none');
    for (const s of svgs) {
      const cl = s.cloneNode(true); const src = s.querySelectorAll('*'); const dst = cl.querySelectorAll('*');
      src.forEach((n, i) => { const c2 = getComputedStyle(n); const d = dst[i]; ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'fill-opacity', 'stroke-opacity', 'display', 'opacity'].forEach((p) => d.style.setProperty(p, c2.getPropertyValue(p))); d.style.setProperty('vector-effect', 'non-scaling-stroke'); });
      cl.setAttribute('width', r.width); cl.setAttribute('height', r.height); cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(cl));
      await new Promise((res) => { const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, r.width, r.height); res(); }; im.onerror = res; im.src = url; });
    }
    // text overlays (legend, labels, axis)
    g.textBaseline = 'top';
    h.parentElement.querySelectorAll('div, span').forEach((n) => { if (n.children.length || !n.textContent.trim()) { return; } const nr = n.getBoundingClientRect(); if (nr.width <= 0 || nr.left < r.left - 1 || nr.top < r.top - 1 || nr.bottom > r.bottom + 1) { return; } const c2 = getComputedStyle(n); const bg = c2.backgroundColor; if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') { g.fillStyle = bg; g.fillRect(nr.left - r.left, nr.top - r.top, nr.width, nr.height); } g.fillStyle = c2.color; g.font = c2.fontWeight + ' ' + c2.fontSize + ' ' + c2.fontFamily; g.fillText(n.textContent.trim(), nr.left - r.left, nr.top - r.top + 1); });
    g.fillStyle = cs.getPropertyValue('--mute').trim() || '#888'; g.font = '11px sans-serif'; g.fillText('Smart Ticker · ' + sym() + ' · ' + new Date().toLocaleString('en-GB'), 8, H - 16);
    cv.toBlob(async (blob) => {
      if (!blob) { return; }
      const name = 'STS_' + sym() + '_' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.png';
      const a = el('a', { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      let copied = false; try { if (navigator.clipboard && window.ClipboardItem) { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); copied = true; } } catch (e) { copied = false; }
      STS.toast(T('Snapshot saved') + ' · ' + name + (copied ? ' · ' + T('Copied to the clipboard') : ''), 'success');
    }, 'image/png');
  }

  // ---------------- C16 Excel with the data and formulas ----------------
  function toExcel() {
    const c = inst(); const w = VW.watch.inst || (VW.watch.inst = new VW.watch.cls()); if (!w.xlsxBlob) { STS.toast('Excel export is not available', 'error'); return; }
    const raw = c.__lastBars || []; if (!raw.length) { return; }
    const head = ['Date', 'Open', 'High', 'Low', 'Close', 'Volume', 'Change', 'Change %', 'SMA 10', 'SMA 20', 'EMA 12', 'High 20', 'Low 20', 'Typical price'];
    const rowsX = [head].concat(raw.map((b, i) => {
      const R = i + 2; const v = (x) => (x == null ? null : Number(x));
      return [b[6] || b[0], v(b[2]), v(b[3]), v(b[4]), v(b[5]), v(b[7]),
        i ? { f: 'E' + R + '-E' + (R - 1), v: b[5] - raw[i - 1][5] } : null, i ? { f: '(E' + R + '/E' + (R - 1) + '-1)*100', v: ((b[5] / raw[i - 1][5]) - 1) * 100 } : null,
        i >= 9 ? { f: 'AVERAGE(E' + (R - 9) + ':E' + R + ')', v: null } : null, i >= 19 ? { f: 'AVERAGE(E' + (R - 19) + ':E' + R + ')', v: null } : null,
        i === 0 ? { f: 'E2', v: b[5] } : { f: 'E' + R + '*2/13+K' + (R - 1) + '*11/13', v: null }, i >= 19 ? { f: 'MAX(C' + (R - 19) + ':C' + R + ')', v: null } : null, i >= 19 ? { f: 'MIN(D' + (R - 19) + ':D' + R + ')', v: null } : null, { f: '(C' + R + '+D' + R + '+E' + R + ')/3', v: null }];
    }));
    const N = raw.length + 1;
    const summary = [['Symbol', sym()], ['Interval', (c.state || {}).interval || '1D'], ['Bars', raw.length], ['From', raw[0][6] || raw[0][0]], ['To', raw[raw.length - 1][6] || raw[raw.length - 1][0]],
      ['Period return %', { f: '(Data!E' + N + '/Data!E2-1)*100', v: null }], ['Period high', { f: 'MAX(Data!C2:C' + N + ')', v: null }], ['Period low', { f: 'MIN(Data!D2:D' + N + ')', v: null }], ['Average volume', { f: 'AVERAGE(Data!F2:F' + N + ')', v: null }], ['Daily volatility %', { f: 'STDEV(Data!H3:H' + N + ')', v: null }],
      [], ['How to use', 'Change the formulas or the ranges: every column on the Data sheet is a live Excel formula over the bars of the period you exported. Insert › Recommended Charts › Stock draws the candles.']];
    // item 36: the analysis results too — signals, patterns, wave count, indicator values of the selected bar
    const V = c.__lastV || {}; const an = [['Section', 'Item', 'Value', 'Detail']];
    (V.gauges || []).forEach((g) => an.push(['Signal', g.name || '', g.verdict || '', 'sell ' + (g.sell || 0) + ' · neutral ' + (g.neut || 0) + ' · buy ' + (g.buy || 0)]));
    (V.dataRows || []).forEach((r) => an.push(['Data window', r.label, String(r.value), '']));
    const txt = (o) => Object.keys(o || {}).filter((k) => typeof o[k] === 'string' && !/^(var\(|#|rgba|transparent|[\d.]+%$)/.test(o[k]) && k !== 'bg' && k !== 'color').map((k) => o[k]).join(' · ');
    (V.candleList || []).forEach((x) => an.push(['Candle pattern', txt(x), '', '']));
    (V.chartList || []).forEach((x) => an.push(['Chart pattern', txt(x), '', '']));
    if (V.ewName) { an.push(['Elliott wave', V.ewName, V.ewScore || '', V.ewVerdict || '']); }
    if (V.hmVerdict) { an.push(['Harmonic', V.hmVerdict, '', '']); }
    if (V.sr) { an.push(['Support / resistance', V.sr.sLabel || '', V.sr.rLabel || '', '']); }
    const ok = w.saveBlob(w.xlsxBlob([{ name: 'Data', rows: rowsX, widths: [16, 10, 10, 10, 10, 14, 10, 10, 10, 10, 10, 10, 10, 12] }, { name: 'Summary', rows: summary, widths: [20, 60] }, { name: 'Analysis', rows: an, widths: [20, 50, 30, 50] }]),'STS_Chart_' + sym() + '_' + new Date().toISOString().slice(0, 10) + '.xlsx');
    STS.toast(ok ? 'Saved the chart data with formulas to Excel' : 'Saving files is blocked here', ok ? 'success' : 'error');
  }

  // ---------------- C13 settings, C14 indicator settings, C22 menu items ----------------
  const MENU_ITEMS = [['alert', 'Alert at this price'], ['buy', 'Buy here'], ['sell', 'Sell here'], ['copy', 'Copy price'], ['tpl', 'Templates'], ['snap', 'Snapshot'], ['set', 'Chart settings'], ['fx', 'Add formula'], ['help', 'Help']];
  function openSettings() {
    const c = inst(); const st = c.state || {}; const P = PREF();
    const cb = (on, fn) => { const i = el('input', { type: 'checkbox', checked: !!on }); i.onchange = () => fn(i.checked); return i; };
    const num = (v, fn, min, max) => { const i = el('input', { class: 'sx-input sx-sm', type: 'number', min: String(min), max: String(max), value: String(v), style: 'width:70px' }); i.onchange = () => fn(STS.clamp(Number(i.value) || 0, min, max)); return i; };
    const set = (p) => c.setState(p);
    const tf = Object.assign({ ohlc: true, chg: true, vol: true, range: true, ind: true }, P.tipFields || {});
    const hide = P.menuHide || {};
    const body = el('div', { class: 'sx-form' }, [
      el('div', { class: 'sx-h', text: T('Price axis') || 'Price axis' }),
      el('label', { class: 'sx-check' }, [cb(st.leftAxis, (v) => set({ leftAxis: v })), el('span', { text: T('Price axis on the left too') })]),
      el('label', { class: 'sx-check' }, [cb(st.axisVals !== false, (v) => set({ axisVals: v })), el('span', { text: T('Indicator values on the price axis') })]),
      el('div', { class: 'sx-f' }, [el('span', { text: T('Empty bars on the left') }), num(st.padL == null ? 1 : st.padL, (v) => set({ padL: v }), 0, 50)]),
      el('div', { class: 'sx-f' }, [el('span', { text: T('Empty bars on the right') }), num(st.padR == null ? 5 : st.padR, (v) => set({ padR: v }), 0, 80)]),
      el('div', { class: 'sx-f' }, [el('span', { text: T('Space above and below (%)') }), num(st.padY == null ? 6 : st.padY, (v) => set({ padY: v }), 0, 40)]),
      el('div', { class: 'sx-h', text: T('Tooltip') }),
      el('label', { class: 'sx-check' }, [cb(P.tips !== false, (v) => setPref({ tips: v })), el('span', { text: T('Show tooltips') })]),
      el('div', { class: 'sx-row' }, [['ohlc', 'OHLC'], ['chg', 'Change'], ['vol', 'Volume'], ['range', 'Range'], ['ind', T('Indicators')]].map((k) => el('label', { class: 'sx-check sx-sm' }, [cb(tf[k[0]], (v) => { tf[k[0]] = v; setPref({ tipFields: tf }); }), el('span', { text: k[1] })]))),
      el('div', { class: 'sx-h', text: T('Right-click menu') }),
      el('div', { class: 'sx-row' }, MENU_ITEMS.map((k) => el('label', { class: 'sx-check sx-sm' }, [cb(!hide[k[0]], (v) => { hide[k[0]] = !v; setPref({ menuHide: hide }); }), el('span', { text: T(k[1]) })]))),
      el('div', { class: 'sx-h', text: T('Pattern scanner') }),
      el('div', { class: 'sx-row' }, [el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Pattern scanner') + ' ↗', on: { click: openScanner } }), el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Indicators') + '…', on: { click: openIndicators } }), el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Templates') + '…', on: { click: openTemplates } })]),
    ]);
    STS.dialog({ title: T('Chart settings'), body, width: 560, modal: false });
  }
  function openIndicators() {
    const host = el('div');
    const paint = () => {
      const v = (inst() || {}).__lastV || {}; host.textContent = '';
      const list = (v.overlayLegend || []).map((o) => ({ o, where: 'chart' })).concat((v.panes || []).map((o) => ({ o, where: 'pane' })));
      if (!list.length) { host.appendChild(el('div', { class: 'sx-empty sx-muted', text: 'No indicators on the chart yet.' })); }
      list.forEach(({ o, where }) => host.appendChild(el('div', { class: 'sx-li' }, [el('div', { style: 'flex:1' }, [el('b', { text: o.title }), el('span', { class: 'sx-muted', text: '  ' + (o.params || '') + ' · ' + where })]),
        el('button', { type: 'button', class: 'sx-btn sx-sm', text: (o.eye === '◉' || /hide/i.test(o.eyeLabel || '')) ? '👁' : '◌', title: T('Visible'), on: { click: () => { o.toggle && o.toggle(); setTimeout(paint, 60); } } }),
        el('button', { type: 'button', class: 'sx-btn sx-sm sx-danger', text: T('Remove'), on: { click: () => { o.remove && o.remove(); setTimeout(paint, 60); } } })])));
      host.appendChild(el('div', { class: 'sx-row', style: 'margin-top:10px' }, [el('button', { type: 'button', class: 'sx-btn sx-primary', text: '+ ' + T('Indicators'), on: { click: () => inst().setState({ menu: 'catalog', search: '' }) } }), el('button', { type: 'button', class: 'sx-btn', text: '+ ' + T('Add formula'), on: { click: () => openFormula() } }), el('button', { type: 'button', class: 'sx-btn', text: '∑ ' + T('Indicator & strategy library'), on: { click: () => STS.chart2 && STS.chart2.openLibrary() } }), el('button', { type: 'button', class: 'sx-btn', text: '🎨 ' + T('Indicator colours'), on: { click: () => STS.chart2 && STS.chart2.openColors() } }), el('button', { type: 'button', class: 'sx-btn', text: T('Help'), on: { click: () => openHelp() } })]));
    };
    paint(); STS.dialog({ title: T('Indicators'), body: host, width: 560, modal: false });
  }
  function openScanner() {
    STS.panel({ id: 'pc-scanner', title: 'Pattern scanner', w: 820, h: 520, every: 5000, render(b) {
      const v = (inst() || {}).__lastV || {}; const rs = v.scanRows || []; b.textContent = '';
      if (!rs.length) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: 'Open Pro Chart once to run the scanner.' })); return; }
      const tb = el('table', { class: 'sx-table' }); tb.appendChild(el('tr', {}, ['Symbol', 'Name', 'Pattern', 'Bias', 'Last', 'Change %', 'Strength', 'Signals'].map((h) => el('th', { text: h }))));
      rs.forEach((r) => { const tr = el('tr', { class: 'sx-click' }, [r.sym, r.name, r.pattern, r.bias, r.last, r.pct, r.strength, r.flags].map((x, i) => el('td', { text: x, style: i === 3 ? 'color:' + r.biasBg + ';font-weight:700' : i === 5 ? 'color:' + r.color : '' }))); tr.onclick = () => { window.__stsChartSym = r.sym; if (window.__stsChartSeries) { window.__stsChartSeries.clear(); } STS.open('chart'); rerender(); }; tb.appendChild(tr); });
      b.appendChild(tb);
    } });
  }

  // ---------------- C21 help ----------------
  const HELP = [
    ['Zoom and move', 'Mouse wheel over the chart zooms in and out; Shift + wheel or drag with the mouse moves through history. The − / + / Reset buttons under the chart and the keys + − 0 do the same. Zooming out past the loaded bars asks DFN for more history.'],
    ['Enlarge', '⤢ Chart hides the side panels so the price chart fills the screen; ⤢ Panes gives the indicator panes the space. The Maximize button in the title bar does the same as ⤢ Chart.'],
    ['Price axis and space', 'Chart settings (⚙): price axis on the left too, indicator values on the price axis, and how many empty bars and how much space surround the bars.'],
    ['Tooltips', 'Hover a bar to see its date, open, high, low, close, change, volume and range. Choose the fields in Chart settings › Tooltip.'],
    ['Templates', 'Templates saves the indicators, chart type, interval, range and layout under a name. Apply, overwrite, rename, delete, export to a file and import on another PC.'],
    ['Multi-chart', 'The two and four chart buttons open charts side by side, each with its own symbol, interval and range. Arrange them by interval, range or your watch-list order.'],
    ['Formula', 'Formula builder opens a pop-up PRO Script editor: start from a ready strategy or indicator, check it and add it to the chart without leaving Pro Chart.'],
    ['Trade', 'Trade opens an order at the support, resistance, selected bar or last price. The right-click menu has Buy here / Sell here at the price under the mouse.'],
    ['Alerts', 'Alert sets an alert at the selected price; the alert manager (Windows › Alert manager) lists, edits and deletes all alerts.'],
    ['Snapshot', 'The camera button saves a PNG of the chart and copies it to the clipboard.'],
    ['Excel', 'XLS saves the bars with live Excel formulas (change, SMA, EMA, highs and lows, period return, volatility) for the period on screen.'],
    ['Own window', '⧉ opens Pro Chart as its own window that keeps the live data of the main window; Reattach puts it back as a tab.'],
    ['Replay', 'Replay hides the newest bars and plays them back bar by bar.'],
    ['Elliott waves and harmonics', 'AUTO-DETECT shows or hides Elliott waves, harmonic patterns, channels, double tops/bottoms, Fibonacci and candle patterns. The Elliott and Patterns tabs explain each count and the rules it passes.'],
    ['Drawing tools', 'The tool bar on the left groups the drawing tools: lines, Fibonacci, patterns, Elliott waves, shapes and annotations. ★ adds a tool to your favourites bar.'],
    ['SMA', 'Simple moving average: the average close of the last N bars. Price above a rising SMA = up-trend.'], ['EMA', 'Exponential moving average: like SMA but recent bars weigh more, so it turns faster.'],
    ['WMA', 'Weighted moving average: linear weights, newest bar heaviest.'], ['Bollinger Bands', 'SMA ± 2 standard deviations. Narrow bands = low volatility (often before a breakout); closes outside the bands are stretched moves.'],
    ['Keltner Channels', 'EMA ± a multiple of ATR. Similar to Bollinger but based on the average true range.'], ['Donchian Channels', 'Highest high and lowest low of N bars; a close above the upper channel is a breakout.'],
    ['Envelopes', 'Moving average ± a fixed percent.'], ['Parabolic SAR', 'Trailing stop dots that flip when price crosses them; dots below price = up-trend.'],
    ['Pivot points', 'Classic floor pivots (P, R1, R2, S1, S2) from the previous bar\'s high, low and close.'],
    ['RSI', 'Relative strength index 0–100: above 70 overbought, below 30 oversold; divergences warn of turns.'], ['Stochastic', '%K/%D: where the close sits in the recent range; crosses above 20 / below 80 are signals.'],
    ['MACD', 'Difference of a fast and slow EMA with a signal line; crossings and the histogram show momentum.'], ['Williams %R', 'Like stochastic, from 0 to −100; above −20 overbought, below −80 oversold.'],
    ['CCI', 'Commodity channel index: distance of the typical price from its average; above +100 strong, below −100 weak.'], ['ROC', 'Rate of change: percent change over N bars.'], ['Momentum', 'Close minus the close N bars ago.'],
    ['ATR', 'Average true range: the average size of the bars including gaps — a volatility measure used for stops.'], ['Aroon', 'Bars since the highest high / lowest low: Aroon up above down = up-trend.'], ['%B', 'Where the close is inside the Bollinger bands (0 = lower band, 1 = upper band).'],
    ['VWAP', 'Volume-weighted average price of the session (in Time & Sales and the data window).'], ['Strategies', 'Strategies in the Formula builder (MA crossover, RSI reversal, MACD cross, Donchian breakout…) mark buy / sell signals on the chart and back-test them on the bars on screen.'],
  ];
  function openHelp(q0) {
    const q = el('input', { class: 'sx-input', placeholder: T('Search help…'), value: q0 || '' }); const list = el('div', { class: 'sx-help' });
    const paint = () => { const s = q.value.trim().toLowerCase(); list.textContent = ''; HELP.filter((h) => !s || (h[0] + ' ' + h[1]).toLowerCase().indexOf(s) >= 0).forEach((h) => list.appendChild(el('details', { open: !!s }, [el('summary', { text: h[0] }), el('p', { text: h[1] })]))); };
    q.oninput = paint; paint();
    STS.dialog({ title: T('Help') + ' · Pro Chart', body: el('div', {}, [q, list]), width: 640, modal: false });
  }
  STS.chartHelp = openHelp;

  // ---------------- replay ----------------
  function replay() {
    const c = inst(); const st = c.state || {};
    if (st.replayAt != null) { clearInterval(c.__rpT); c.setState({ replayAt: null, sel: null }); return; }
    const n = c.__fullN || 150; c.setState({ replayAt: Math.max(20, Math.round(n * 0.6)), sel: null, panOff: 0 });
    clearInterval(c.__rpT); c.__rpT = setInterval(() => { const s = c.state || {}; if (s.replayAt == null || STS.view() !== 'chart') { clearInterval(c.__rpT); return; } if (s.replayAt >= (c.__fullN || n)) { clearInterval(c.__rpT); c.setState({ replayAt: null }); return; } c.setState({ replayAt: s.replayAt + 1, sel: null }); }, 700);
  }

  // ---------------- render values for the template holes ----------------
  const rv = C.renderVals;
  C.renderVals = function () {
    const v = rv.apply(this, arguments); const st = this.state || {}; const P = PREF();
    this.__lastV = v; try { this.__lastBars = this.bars(); } catch (e) { this.__lastBars = []; }
    const full = this.__fullN || 0; const shown = this.__lastBars.length;
    const max = st.cmax || '';
    v.cx = {
      rootCls: max === 'chart' ? 'pc-max-chart' : max === 'panes' ? 'pc-max-panes' : '',
      leftAxis: !!st.leftAxis,
      zoomTxt: shown && full ? shown + ' / ' + full + ' bars' + (st.panOff ? ' · −' + st.panOff : '') : '',
      zoomIn: () => zoom(this, 0.8), zoomOut: () => zoom(this, 1.25), zoomReset: () => { window.__stsChartNB = 150; if (window.__stsChartSeries) { window.__stsChartSeries.clear(); } this.setState({ zoomN: null, panOff: 0, sel: null, yOff: 0, yScale: 0 }); },
      maxChart: () => this.setState({ cmax: max === 'chart' ? '' : 'chart' }), maxPanes: () => this.setState({ cmax: max === 'panes' ? '' : 'panes' }),
      closeTab: () => { if (STS.tabs) { STS.tabs.close('chart'); } },
      compare: () => STS.screens && STS.screens.openCompare([sym(), 'TASI']),
      alert: () => { const L = levels(); STS.alerts && STS.alerts.edit(sym(), { value: L.selPx || L.last, cond: (L.selPx || 0) >= (L.last || 0) ? 'px>=' : 'px<=' }); },
      trade: () => openTrade('buy'), templates: openTemplates, replay: () => replay(), replayLabel: st.replayAt != null ? '■ ' + T('Stop replay') : T('▶ Replay'),
      lay2: () => openMulti(2), lay4: () => openMulti(4), excel: toExcel, detach: () => STS.detach && STS.detach.screen('chart'), settings: openSettings, help: () => openHelp(), snap: () => { snapshot().catch((e) => STS.toast(e.message, 'error')); },
      clearDraw: () => STS.confirm('Remove all drawings', 'Your drawings on ' + sym() + ' are deleted and the auto-detected layers are hidden. Your formulas stay.', 'OK').then((ok) => { if (ok) { if (STS.draw) { STS.draw.clear(); STS.draw.cancel(); } this.setState({ show: {} }); } }),
      dbl: (e) => { if (e && e.target && e.target.closest && e.target.closest('.bar')) { openIndicators(); } else { openSettings(); } },
      paneDbl: () => openIndicators(),
    };
    v.openBuilder = () => openFormula();
    // candle-pattern labels: never on top of each other (with many bars every candle had a label and hid the chart)
    if (Array.isArray(v.patternMarks) && v.patternMarks.length) {
      const h = document.querySelector('#app [data-pc-chart]'); const wpx = (h && h.clientWidth) || 1000; const gap = (70 / wpx) * 100;
      const kept = []; let last = -1e9;
      v.patternMarks.slice().sort((a, b) => parseFloat(a.left) - parseFloat(b.left)).reverse().forEach((m) => { const x = parseFloat(m.left); if (Math.abs(last - x) >= gap && kept.length < 25) { kept.push(m); last = x; } });
      v.patternMarks = kept;
    }
    // a pattern line with too few bars came out as "—" inside SVG paths (browser errors): draw nothing instead
    const svgOk = (o) => { if (!o || typeof o !== 'object') { return; } Object.keys(o).forEach((k) => { const x = o[k]; if (typeof x === 'string' && x.indexOf('—') >= 0 && /^[ML\d., —-]+$/.test(x)) { o[k] = /,/.test(x) && !/[ML]/.test(x) ? '0,0' : 'M0 0'; } }); };
    ['ch', 'dbl', 'hm'].forEach((k) => svgOk(v[k])); (v.overlays || []).forEach((o) => { svgOk(o); ['l1', 'l2', 'l3'].forEach((k) => svgOk(o[k])); });
    // C22 extra right-click items (each can be hidden in Chart settings)
    if (v.cmenu && v.cmenu.more) {
      const hide = P.menuHide || {}; const raw = this.__lastBars; const sel = st.sel == null ? raw.length - 1 : st.sel; const px = raw[sel] ? raw[sel][5] : null; const close = () => this.setState({ chartMenu: null });
      const extra = [['alert', '🔔', 'Alert at this price', () => { close(); STS.alerts.edit(sym(), { value: px }); }], ['buy', '▲', 'Buy here', () => { close(); openTrade('buy', px); }], ['sell', '▼', 'Sell here', () => { close(); openTrade('sell', px); }], ['copy', '⧉', 'Copy price', () => { close(); try { navigator.clipboard.writeText(px != null ? px.toFixed(2) : ''); } catch (e) { /* blocked */ } }],
        ['tpl', '▤', 'Templates', () => { close(); openTemplates(); }], ['snap', '📷', 'Snapshot', () => { close(); snapshot(); }], ['set', '⚙', 'Chart settings', () => { close(); openSettings(); }], ['fx', 'ƒx', 'Add formula', () => { close(); openFormula(); }], ['help', '?', 'Help', () => { close(); openHelp(); }]]
        .filter((x) => !hide[x[0]]).map((x) => ({ ic: x[1], label: T(x[2]) + (px != null && /price|here/.test(x[2]) ? ' · ' + px.toFixed(2) : ''), pick: x[3] }));
      v.cmenu.more = extra.concat(v.cmenu.more.map((m) => (m.label === 'Formula builder' ? Object.assign({}, m, { pick: () => { close(); openFormula(); } }) : m)));
    }
    return v;
  };
  STS.chart = { zoom: (k) => zoom(inst(), k), openTemplates, openMulti, openFormula, openTrade, snapshot, toExcel, openSettings, openIndicators, openHelp, openScanner };
})();

