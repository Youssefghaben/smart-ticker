/* STS 1.7 — Pro Chart, enhancement list (Nov 2026)
 *  22 drag the top border of an indicator pane to resize it (heights are remembered)
 *  28 colours for indicator lines and for the high / low areas and middle band of oscillator panes
 *  44 Data Window: every value of the bar under the mouse (prices, indicators, patterns, session and cash-flow data),
 *     fields chosen by the user, in its own window
 *  29 / 41 Indicator & strategy library: TradingView-style indicators and trading systems written in PRO Script,
 *     one click adds them to the chart (they appear in the legend / their own pane, strategies mark buy and sell)
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el; const f = STS.fmt;
  const C = VW.chart.cls.prototype; const inst = () => VW.chart.inst;
  STS.i18n.add({ 'Indicator colours': 'ألوان المؤشرات', 'Line': 'خط', 'High area': 'المنطقة العليا', 'Low area': 'المنطقة السفلى', 'Middle band': 'النطاق الأوسط', 'Data Window': 'نافذة البيانات',
    'Fields': 'الحقول', 'Indicator & strategy library': 'مكتبة المؤشرات والاستراتيجيات', 'Indicators': 'المؤشرات', 'Strategies': 'الاستراتيجيات', 'Add': 'إضافة', 'Added': 'أضيف', 'Search': 'بحث' });
  const PREF = () => STS.store.get('sts.chartPrefs', {}) || {};
  const setPref = (p) => STS.store.set('sts.chartPrefs', Object.assign(PREF(), p));
  const rerender = () => { const c = inst(); if (c && c.__render && STS.view() === 'chart') { c.__render(); } };

  // ---------------- render: pane heights, colours ----------------
  const rv = C.renderVals;
  C.renderVals = function () {
    const v = rv.apply(this, arguments); const P = PREF(); const H = P.paneH || {}; const COL = P.colors || {};
    (v.panes || []).forEach((p) => {
      p.h = Math.max(40, Math.min(600, Number(H[p.key]) || 72)) + 'px';
      const c = COL[p.key] || {};
      ['l1', 'l2', 'l3'].forEach((k, i) => { if (c['l' + (i + 1)] && p[k] && p[k].show !== 'none') { p[k] = Object.assign({}, p[k], { color: c['l' + (i + 1)] }); } });
      (p.vals || []).forEach((x, i) => { if (c['l' + (i + 1)]) { x.color = c['l' + (i + 1)]; } });
      // high / low areas: above the highest guide and below the lowest guide (RSI 70 / 30, stochastic 80 / 20 ...)
      const ys = String(p.guides || '').match(/M0 ([\d.]+)H1000/g) || []; const yv = ys.map((s) => Number(s.slice(3, -5))).filter((z) => isFinite(z));
      if (yv.length >= 2 && c.zones !== false) { const top = Math.min(...yv); const bot = Math.max(...yv); p.zoneShow = 'inline'; p.hiH = String(top); p.loY = String(bot); p.loH = String(Math.max(0, 72 - bot)); }
      else { p.zoneShow = 'none'; p.hiH = '0'; p.loY = '0'; p.loH = '0'; }
      p.hiFill = c.hi || 'var(--dn)'; p.loFill = c.lo || 'var(--up)'; p.zoneOp = c.zoneOp != null ? String(c.zoneOp) : '0.07'; p.bandFill = c.band || 'var(--s1)';
    });
    (v.overlays || []).forEach((o, i) => { const lg = (v.overlayLegend || [])[i]; const c = lg ? COL['ov:' + lg.title] : null; if (!c) { return; } ['l1', 'l2', 'l3'].forEach((k, j) => { if (c['l' + (j + 1)] && o[k]) { o[k] = Object.assign({}, o[k], { color: c['l' + (j + 1)] }); } }); if (lg) { (lg.vals || []).forEach((x, j) => { if (c['l' + (j + 1)]) { x.color = c['l' + (j + 1)]; } }); } });
    return v;
  };

  // ---------------- 22 resize panes by dragging their top border ----------------
  document.addEventListener('mousedown', (e) => {
    const g = e.target && e.target.closest && e.target.closest('#app .pc-pane-grip'); if (!g || e.button !== 0) { return; }
    e.preventDefault(); e.stopPropagation();
    const pane = g.closest('.pc-pane'); const key = g.getAttribute('data-pane-key'); const h0 = pane.getBoundingClientRect().height; const y0 = e.clientY; let h = h0;
    document.body.style.cursor = 'row-resize';
    const mv = (ev) => { h = Math.max(40, Math.min(600, h0 - (ev.clientY - y0))); pane.style.height = h + 'px'; };
    const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); document.body.style.cursor = ''; const P = PREF(); const ph = Object.assign({}, P.paneH || {}); ph[key] = Math.round(h); setPref({ paneH: ph }); rerender(); };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  }, true);

  // ---------------- 23 stretch the price scale: drag the price axis up / down, double-click = automatic ----------------
  document.addEventListener('mousedown', (e) => {
    const ax = e.target && e.target.closest && e.target.closest('#app [data-pc-axis]'); const c = inst(); if (!ax || !c || e.button !== 0) { return; }
    e.preventDefault(); const y0 = e.clientY; const s0 = Number((c.state || {}).yScale) || 1;
    const mv = (ev) => { const s = Math.max(0.1, Math.min(20, s0 * Math.exp((ev.clientY - y0) / 160))); c.setState({ yScale: Math.round(s * 1000) / 1000 }); };
    const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); };
    document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
  }, true);
  document.addEventListener('dblclick', (e) => { const ax = e.target && e.target.closest && e.target.closest('#app [data-pc-axis]'); const c = inst(); if (ax && c) { c.setState({ yScale: 0, yOff: 0 }); } }, true);

  // ---------------- 28 colours ----------------
  function openColors() {
    const v = (inst() || {}).__lastV || {}; const COL = Object.assign({}, PREF().colors || {});
    const host = el('div', { class: 'sx-form' });
    const pick = (cur, fallback, set) => { const i = el('input', { type: 'color', value: /^#/.test(cur || '') ? cur : fallback }); i.oninput = () => set(i.value); return i; };
    const items = (v.overlayLegend || []).map((o) => ({ key: 'ov:' + o.title, title: o.title + ' ' + (o.params || ''), lines: (o.vals || []).map((x) => x.label || o.title), pane: false }))
      .concat((v.panes || []).map((p) => ({ key: p.key, title: p.title + ' ' + (p.params || ''), lines: (p.vals || []).map((x) => x.label || p.title), pane: true })));
    if (!items.length) { host.appendChild(el('div', { class: 'sx-empty sx-muted', text: 'No indicators on the chart yet.' })); }
    items.forEach((it) => {
      const c = COL[it.key] = Object.assign({}, COL[it.key] || {});
      const row = el('div', { class: 'sx-li', style: 'flex-wrap:wrap;gap:10px' }, [el('b', { style: 'min-width:150px', text: it.title })]);
      it.lines.slice(0, 3).forEach((ln, j) => row.appendChild(el('label', { class: 'sx-check sx-sm' }, [el('span', { text: T('Line') + ' ' + (ln || j + 1) }), pick(c['l' + (j + 1)], ['#1463ff', '#e5484d', '#12a150'][j], (x) => { c['l' + (j + 1)] = x; })])));
      if (it.pane) {
        row.appendChild(el('label', { class: 'sx-check sx-sm' }, [el('span', { text: T('High area') }), pick(c.hi, '#e5484d', (x) => { c.hi = x; })]));
        row.appendChild(el('label', { class: 'sx-check sx-sm' }, [el('span', { text: T('Low area') }), pick(c.lo, '#12a150', (x) => { c.lo = x; })]));
        row.appendChild(el('label', { class: 'sx-check sx-sm' }, [el('span', { text: T('Middle band') }), pick(c.band, '#1463ff', (x) => { c.band = x; })]));
        const op = el('input', { type: 'range', min: '0', max: '40', value: String(Math.round((c.zoneOp != null ? c.zoneOp : 0.07) * 100)) }); op.oninput = () => { c.zoneOp = Number(op.value) / 100; };
        row.appendChild(el('label', { class: 'sx-check sx-sm' }, [el('span', { text: '%' }), op]));
      }
      row.appendChild(el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Reset'), on: { click: () => { delete COL[it.key]; setPref({ colors: COL }); rerender(); } } }));
      host.appendChild(row);
    });
    STS.dialog({ title: T('Indicator colours'), body: host, width: 760, modal: false, buttons: [{ label: T('Apply'), primary: true, run: () => { setPref({ colors: COL }); rerender(); return false; } }] });
  }

  // ---------------- 44 Data Window ----------------
  function openDataWindow() {
    const ALL = ['Date', 'Open', 'High', 'Low', 'Close', 'Change', 'Range', 'True range', 'Volume', 'Indicators', 'Candle pattern', 'Session: last', 'Session: bid / offer', 'Session: VWAP', 'Session: turnover', 'Session: net cash', 'Session: cash map', 'Session: 52-week high / low'];
    const hide = Object.assign({}, PREF().dwHide || {});
    STS.panel({ id: 'datawindow', title: 'Data Window', w: 380, h: 560, every: 700, tools(bar, ctx) {
      bar.appendChild(el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Fields') + ' ▾', on: { click: (e) => { const r = e.currentTarget.getBoundingClientRect(); STS.menu(r.left, r.bottom + 2, ALL.map((k) => ({ label: k, checked: !hide[k], run: () => { hide[k] = !hide[k]; setPref({ dwHide: hide }); ctx.refresh(); } }))); } } }));
    }, render(b) {
      const c = inst(); const v = c && c.__lastV; b.textContent = '';
      if (!v) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: 'Open Pro Chart once.' })); return; }
      const rows = []; const add = (k, label, value, color) => { if (!hide[k]) { rows.push([label, value, color]); } };
      const d = v.d || {}; add('Date', 'Date', d.date || ''); (v.dataRows || []).forEach((r) => {
        const L = r.label; const k = /^Open|^High|^Low|^Close|^Change|^Range|^True range/.test(L) ? L.split(' ')[0] === 'True' ? 'True range' : L.split(' ')[0] : /pattern/i.test(L) ? 'Candle pattern' : 'Indicators';
        add(k, L, r.value, r.color);
      });
      const raw = c.__lastBars || []; const st = c.state || {}; const sel = st.sel == null ? raw.length - 1 : st.sel; if (raw[sel] && raw[sel][7] != null) { add('Volume', 'Volume', f.int(raw[sel][7])); }
      const sym = String(window.__stsChartSym || '').toUpperCase(); const w = VW.watch.inst; let r = null; try { r = (w ? w.quotes() : []).find((q) => q[0] === sym); } catch (e) { r = null; }
      if (r) {
        add('Session: last', 'Last', f.num(r[3]) + ' (' + f.pct(r[4]) + ')', r[4] > 0 ? 'var(--up)' : r[4] < 0 ? 'var(--dn)' : ''); add('Session: bid / offer', 'Bid / Offer', f.num(r[7]) + ' / ' + f.num(r[8]));
        add('Session: VWAP', 'VWAP', r[10] ? (r[11] / r[10]).toFixed(3) : '—'); add('Session: turnover', 'Turnover', f.big(r[11])); add('Session: net cash', 'Net cash', f.big(r[17]), r[17] > 0 ? 'var(--up)' : r[17] < 0 ? 'var(--dn)' : ''); add('Session: cash map', 'Cash map', r[12] ? Number(r[12]).toFixed(1) + '%' : '—');
      }
      const full = c.__fullBars || []; if (full.length > 1) { const hh = Math.max(...full.map((q) => q[3])); const ll = Math.min(...full.map((q) => q[4])); add('Session: 52-week high / low', 'Period high / low', f.num(hh) + ' / ' + f.num(ll)); }
      const tb = el('table', { class: 'sx-table sx-dense' }); rows.forEach((x) => tb.appendChild(el('tr', {}, [el('td', { class: 'sx-muted', text: x[0] }), el('td', { class: 'r sx-num', style: x[2] ? 'color:' + x[2] : '', text: String(x[1]) })])));
      b.appendChild(el('div', { class: 'sx-h', text: sym + ' · ' + (d.date || '') })); b.appendChild(tb);
    } });
  }

  // ---------------- 29 / 41 indicator & strategy library (PRO Script) ----------------
  const LIB = [
    // [name, kind, description, code]
    ['DEMA (double EMA)', 'Indicator', 'Faster moving average with less lag.', 'Inputs: Len(20);\nPlot1(2 * XAverage(Close, Len) - XAverage(XAverage(Close, Len), Len), "DEMA");'],
    ['TEMA (triple EMA)', 'Indicator', 'Triple-smoothed EMA with very little lag.', 'Inputs: Len(20);\nVars: E1(0), E2(0), E3(0);\nE1 = XAverage(Close, Len);\nE2 = XAverage(E1, Len);\nE3 = XAverage(E2, Len);\nPlot1(3 * E1 - 3 * E2 + E3, "TEMA");'],
    ['Hull moving average', 'Indicator', 'Smooth and responsive average (WMA based).', 'Inputs: Len(16), SqrtLen(4);\nPlot1(WAverage(2 * WAverage(Close, Len / 2) - WAverage(Close, Len), SqrtLen), "HMA");'],
    ['VWMA (volume-weighted MA)', 'Indicator', 'Average price weighted by volume.', 'Inputs: Len(20);\nPlot1(Average(Close * Volume, Len) / Average(Volume, Len), "VWMA");'],
    ['Moving average ribbon', 'Indicator', 'EMAs 10 / 20 / 50: their order shows the trend.', 'Plot1(XAverage(Close, 10), "EMA 10");\nPlot2(XAverage(Close, 20), "EMA 20");\nPlot3(XAverage(Close, 50), "EMA 50");'],
    ['Ichimoku (Tenkan, Kijun, Span B)', 'Indicator', 'Conversion and base lines and the slow cloud line.', 'Inputs: Conv(9), Base(26), SpanB(52);\nPlot1((Highest(High, Conv) + Lowest(Low, Conv)) / 2, "Tenkan");\nPlot2((Highest(High, Base) + Lowest(Low, Base)) / 2, "Kijun");\nPlot3((Highest(High, SpanB) + Lowest(Low, SpanB)) / 2, "Span B");'],
    ['Keltner channels', 'Indicator', 'EMA ± 2 × ATR.', 'Inputs: Len(20), Mult(2);\nPlot1(XAverage(Close, Len) + Mult * ATR(Len), "Upper");\nPlot2(XAverage(Close, Len), "Middle");\nPlot3(XAverage(Close, Len) - Mult * ATR(Len), "Lower");'],
    ['Donchian channels', 'Indicator', 'Highest high and lowest low of N bars.', 'Inputs: Len(20);\nPlot1(Highest(High, Len), "Upper");\nPlot2((Highest(High, Len) + Lowest(Low, Len)) / 2, "Middle");\nPlot3(Lowest(Low, Len), "Lower");'],
    ['Envelopes', 'Indicator', 'SMA ± a percent.', 'Inputs: Len(20), Pct(2.5);\nPlot1(Average(Close, Len) * (1 + Pct / 100), "Upper");\nPlot2(Average(Close, Len), "Basis");\nPlot3(Average(Close, Len) * (1 - Pct / 100), "Lower");'],
    ['ATR bands', 'Indicator', 'Close ± 1.5 × ATR (volatility stop zones).', 'Inputs: Len(14), Mult(1.5);\nPlot1(Close + Mult * ATR(Len), "Upper");\nPlot2(Close - Mult * ATR(Len), "Lower");'],
    ['Bollinger bands %B', 'Indicator', 'Where the close sits inside the bands (0 = lower, 1 = upper).', 'Inputs: Len(20), Devs(2);\nVars: Up(0), Dn(0);\nUp = BollingerBand(Close, Len, Devs);\nDn = BollingerBand(Close, Len, -Devs);\nPlot1((Close - Dn) / (Up - Dn), "%B");\nPlot2(1, "Upper");\nPlot3(0, "Lower");'],
    ['Bollinger bandwidth', 'Indicator', 'Band width in % of the middle line: low values come before big moves.', 'Inputs: Len(20), Devs(2);\nPlot1((BollingerBand(Close, Len, Devs) - BollingerBand(Close, Len, -Devs)) / Average(Close, Len) * 100, "BBW");'],
    ['Williams %R', 'Indicator', 'Where the close is in the N-bar range, 0 to −100.', 'Inputs: Len(14);\nPlot1((Highest(High, Len) - Close) / (Highest(High, Len) - Lowest(Low, Len)) * -100, "%R");\nPlot2(-20, "Overbought");\nPlot3(-80, "Oversold");'],
    ['Stochastic slow (%K, %D)', 'Indicator', 'Smoothed stochastic with its signal line.', 'Inputs: Len(14), Smooth(3);\nPlot1(Average(StochK(Len), Smooth), "%K");\nPlot2(Average(Average(StochK(Len), Smooth), Smooth), "%D");\nPlot3(80, "80");'],
    ['Stochastic RSI', 'Indicator', 'Stochastic of RSI, 0–100.', 'Inputs: Len(14);\nVars: R(0);\nR = RSI(Close, Len);\nPlot1((R - Lowest(R, Len)) / (Highest(R, Len) - Lowest(R, Len)) * 100, "StochRSI");\nPlot2(80, "80");\nPlot3(20, "20");'],
    ['TRIX', 'Indicator', 'Rate of change of a triple EMA, in %.', 'Inputs: Len(15);\nVars: E(0);\nE = XAverage(XAverage(XAverage(Close, Len), Len), Len);\nPlot1(ROC(E, 1), "TRIX");\nPlot2(0, "Zero");'],
    ['Awesome oscillator', 'Indicator', 'SMA 5 − SMA 34 of the median price.', 'Plot1(Average((High + Low) / 2, 5) - Average((High + Low) / 2, 34), "AO");\nPlot2(0, "Zero");'],
    ['Accelerator oscillator', 'Indicator', 'AO minus its 5-bar average.', 'Vars: AO(0);\nAO = Average((High + Low) / 2, 5) - Average((High + Low) / 2, 34);\nPlot1(AO - Average(AO, 5), "AC");\nPlot2(0, "Zero");'],
    ['Percentage price oscillator (PPO)', 'Indicator', 'MACD in % of the slow EMA.', 'Inputs: Fast(12), Slow(26);\nPlot1((XAverage(Close, Fast) - XAverage(Close, Slow)) / XAverage(Close, Slow) * 100, "PPO");\nPlot2(XAverage((XAverage(Close, Fast) - XAverage(Close, Slow)) / XAverage(Close, Slow) * 100, 9), "Signal");'],
    ['MACD with signal', 'Indicator', 'MACD 12/26 and its 9-bar signal line.', 'Vars: M(0);\nM = MACD(Close, 12, 26);\nPlot1(M, "MACD");\nPlot2(XAverage(M, 9), "Signal");\nPlot3(0, "Zero");'],
    ['Chaikin money flow', 'Indicator', 'Buying vs selling pressure from close location and volume.', 'Inputs: Len(20);\nPlot1(Average(((Close - Low) - (High - Close)) / Max(High - Low, 0.0001) * Volume, Len) / Average(Volume, Len), "CMF");\nPlot2(0, "Zero");'],
    ['Elder force index', 'Indicator', 'Price change × volume, smoothed.', 'Inputs: Len(13);\nPlot1(XAverage((Close - Close[1]) * Volume, Len), "Force");\nPlot2(0, "Zero");'],
    ['Elder ray (bull / bear power)', 'Indicator', 'High and low against a 13-bar EMA.', 'Plot1(High - XAverage(Close, 13), "Bull power");\nPlot2(Low - XAverage(Close, 13), "Bear power");\nPlot3(0, "Zero");'],
    ['Coppock curve', 'Indicator', 'Long-term momentum (WMA of two ROCs).', 'Plot1(WAverage(ROC(Close, 14) + ROC(Close, 11), 10), "Coppock");\nPlot2(0, "Zero");'],
    ['Detrended price oscillator', 'Indicator', 'Close minus a past SMA: shows cycles.', 'Inputs: Len(20);\nPlot1(Close - Average(Close, Len)[11], "DPO");\nPlot2(0, "Zero");'],
    ['Historical volatility', 'Indicator', 'Annualised standard deviation of daily returns, %.', 'Inputs: Len(20);\nPlot1(StdDev(ROC(Close, 1), Len) * 15.87, "HV %");'],
    ['Volume moving average', 'Indicator', 'Volume and its 20-bar average.', 'Inputs: Len(20);\nPlot1(Volume, "Volume");\nPlot2(Average(Volume, Len), "Average");'],
    ['Typical and median price', 'Indicator', '(H+L+C)/3 and (H+L)/2.', 'Plot1((High + Low + Close) / 3, "Typical");\nPlot2((High + Low) / 2, "Median");'],
    ['Price channel midline', 'Indicator', 'Middle of the 20-bar range with the close.', 'Inputs: Len(20);\nPlot1((Highest(High, Len) + Lowest(Low, Len)) / 2, "Mid");'],
    ['CCI with ±100 lines', 'Indicator', 'Commodity channel index.', 'Inputs: Len(20);\nPlot1(CCI(Len), "CCI");\nPlot2(100, "+100");\nPlot3(-100, "-100");'],
    ['Momentum + ROC', 'Indicator', 'Price change over N bars, in price and in %.', 'Inputs: Len(10);\nPlot1(ROC(Close, Len), "ROC %");\nPlot2(0, "Zero");'],
    // strategies
    ['Golden / death cross (50 / 200)', 'Strategy', 'Buy when SMA 50 crosses above SMA 200, exit on the cross below.', 'Inputs: Fast(50), Slow(200);\nIf Average(Close, Fast) crosses above Average(Close, Slow) then\n    Buy ("Golden cross") next bar at market;\nIf Average(Close, Fast) crosses below Average(Close, Slow) then\n    Sell ("Death cross") next bar at market;\nPlot1(Average(Close, Fast), "SMA fast");\nPlot2(Average(Close, Slow), "SMA slow");'],
    ['EMA crossover 9 / 21', 'Strategy', 'Short-term trend following.', 'Inputs: Fast(9), Slow(21);\nIf XAverage(Close, Fast) crosses above XAverage(Close, Slow) then\n    Buy ("EMA up") next bar at market;\nIf XAverage(Close, Fast) crosses below XAverage(Close, Slow) then\n    Sell ("EMA down") next bar at market;\nPlot1(XAverage(Close, Fast), "EMA fast");\nPlot2(XAverage(Close, Slow), "EMA slow");'],
    ['RSI 30 / 70 reversal', 'Strategy', 'Buy when RSI leaves oversold, sell when it leaves overbought.', 'Inputs: Len(14), Lo(30), Hi(70);\nIf RSI(Close, Len) crosses above Lo then\n    Buy ("RSI up") next bar at market;\nIf RSI(Close, Len) crosses below Hi then\n    Sell ("RSI down") next bar at market;\nPlot1(RSI(Close, Len), "RSI");'],
    ['MACD signal cross 12 / 26 / 9', 'Strategy', 'Classic MACD system.', 'Vars: M(0), S(0);\nM = MACD(Close, 12, 26);\nS = XAverage(M, 9);\nIf M crosses above S then\n    Buy ("MACD up") next bar at market;\nIf M crosses below S then\n    Sell ("MACD down") next bar at market;\nPlot1(M, "MACD");\nPlot2(S, "Signal");'],
    ['Bollinger mean reversion', 'Strategy', 'Buy below the lower band, exit at the middle line.', 'Inputs: Len(20), Devs(2);\nIf Close crosses above BollingerBand(Close, Len, -Devs) then\n    Buy ("Back inside") next bar at market;\nIf Close crosses above Average(Close, Len) then\n    Sell ("Middle") next bar at market;\nPlot1(BollingerBand(Close, Len, Devs), "Upper");\nPlot2(Average(Close, Len), "Middle");\nPlot3(BollingerBand(Close, Len, -Devs), "Lower");'],
    ['Turtle breakout (20 / 10)', 'Strategy', 'Buy a 20-bar high, exit at a 10-bar low.', 'Inputs: Entry(20), Exit(10);\nIf Close > Highest(High, Entry)[1] then\n    Buy ("20-bar high") next bar at market;\nIf Close < Lowest(Low, Exit)[1] then\n    Sell ("10-bar low") next bar at market;\nPlot1(Highest(High, Entry), "Entry");\nPlot2(Lowest(Low, Exit), "Exit");'],
    ['Keltner breakout', 'Strategy', 'Buy a close above the upper Keltner channel.', 'Inputs: Len(20), Mult(2);\nIf Close crosses above XAverage(Close, Len) + Mult * ATR(Len) then\n    Buy ("Keltner up") next bar at market;\nIf Close crosses below XAverage(Close, Len) then\n    Sell ("Back to middle") next bar at market;\nPlot1(XAverage(Close, Len) + Mult * ATR(Len), "Upper");\nPlot2(XAverage(Close, Len), "Middle");'],
    ['Stochastic cross 20 / 80', 'Strategy', 'Buy when %K crosses above 20, sell when it crosses below 80.', 'Inputs: Len(14), Smooth(3);\nIf Average(StochK(Len), Smooth) crosses above 20 then\n    Buy ("Stoch up") next bar at market;\nIf Average(StochK(Len), Smooth) crosses below 80 then\n    Sell ("Stoch down") next bar at market;\nPlot1(Average(StochK(Len), Smooth), "%K");'],
    ['CCI ±100 trend', 'Strategy', 'Buy when CCI crosses above +100, exit below 0.', 'Inputs: Len(20);\nIf CCI(Len) crosses above 100 then\n    Buy ("CCI > 100") next bar at market;\nIf CCI(Len) crosses below 0 then\n    Sell ("CCI < 0") next bar at market;\nPlot1(CCI(Len), "CCI");'],
    ['Trend pullback (EMA 50 + RSI)', 'Strategy', 'In an up-trend, buy RSI dips below 40; exit above 70.', 'Inputs: Trend(50), Len(14);\nIf Close > XAverage(Close, Trend) and RSI(Close, Len) crosses above 40 then\n    Buy ("Pullback") next bar at market;\nIf RSI(Close, Len) crosses above 70 or Close < XAverage(Close, Trend) then\n    Sell ("Exit") next bar at market;\nSetStopLossPct(4);\nPlot1(XAverage(Close, Trend), "EMA trend");'],
    ['Inside-bar breakout', 'Strategy', 'Buy when price breaks the high of an inside bar.', 'If High[1] < High[2] and Low[1] > Low[2] and Close > High[1] then\n    Buy ("Inside break") next bar at market;\nIf Close < Low[1] then\n    Sell ("Exit") next bar at market;\nSetStopLossPct(3);\nSetProfitTargetPct(6);'],
  ];
  STS.chartLibrary = LIB;
  function openLibrary() {
    let q = ''; let kind = 'all';
    STS.panel({ id: 'indlib', title: 'Indicator & strategy library', w: 720, h: 600, tools(bar, ctx) {
      const s = el('input', { class: 'sx-input sx-sm', placeholder: T('Search'), style: 'width:140px' }); s.oninput = () => { q = s.value.toLowerCase(); ctx.refresh(); }; bar.appendChild(s);
      const seg = el('div', { class: 'sx-seg' }); [['all', 'All'], ['Indicator', 'Indicators'], ['Strategy', 'Strategies']].forEach((x) => { const bt = el('button', { type: 'button', class: 'sx-seg-b' + (kind === x[0] ? ' on' : ''), text: T(x[1]) }); bt.onclick = () => { kind = x[0]; seg.querySelectorAll('button').forEach((z) => z.classList.remove('on')); bt.classList.add('on'); ctx.refresh(); }; seg.appendChild(bt); }); bar.appendChild(seg);
    }, render(b) {
      b.textContent = ''; const c = inst(); const store = c && c.fxLoad ? c.fxLoad() : {};
      LIB.filter((x) => (kind === 'all' || x[1] === kind) && (!q || (x[0] + ' ' + x[2]).toLowerCase().indexOf(q) >= 0)).forEach((x) => {
        const id = 'lib_' + x[0].toLowerCase().replace(/[^a-z0-9]+/g, '_'); const has = !!store[id];
        b.appendChild(el('div', { class: 'sx-li' }, [el('div', { style: 'flex:1;min-width:0' }, [el('b', { text: x[0] }), el('span', { class: 'sx-badge', style: 'margin-inline-start:8px', text: x[1] }), el('div', { class: 'sx-muted', style: 'font-size:12px', text: x[2] })]),
          el('button', { type: 'button', class: 'sx-btn sx-sm', text: '{ }', title: 'Edit the formula', on: { click: () => STS.chart.openFormula({ id, name: x[0], kind: x[1], code: x[3] }) } }),
          el('button', { type: 'button', class: 'sx-btn sx-sm' + (has ? '' : ' sx-primary'), text: has ? '✓ ' + T('Added') : '+ ' + T('Add'), on: { click: () => { const cc = inst(); const st = Object.assign({}, cc.fxLoad()); if (st[id]) { delete st[id]; } else { st[id] = { id, name: x[0], kind: x[1], code: x[3], on: true, at: Date.now() }; } cc.fxSave(st); b.__dirty = 1; } } })]));
      });
    }, every: 1500 });
  }

  STS.chart2 = { openColors, openDataWindow, openLibrary };
  // buttons in the chart toolbar area (right-click menu + settings dialog link to them too)
  const rv2 = C.renderVals;
  C.renderVals = function () {
    const v = rv2.apply(this, arguments);
    if (v.cmenu && v.cmenu.more) { const close = () => this.setState({ chartMenu: null }); v.cmenu.more = v.cmenu.more.concat([['🎨', 'Indicator colours', openColors], ['▤', 'Data Window', openDataWindow], ['∑', 'Indicator & strategy library', openLibrary]].map((m) => ({ ic: m[0], label: T(m[1]), pick: () => { close(); m[2](); } }))); }
    if (v.cx) { v.cx.library = openLibrary; v.cx.dataWin = openDataWindow; v.cx.colors = openColors; }
    return v;
  };
})();

