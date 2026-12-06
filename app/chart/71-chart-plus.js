/* STS 1.9 — Pro Chart (owner's list 2026-11-19, items 4, 8, 9, 10, 11; item 7 is in parts chart/05 + chart/14)
 *  4  minimize / maximize buttons on the price chart and on every indicator pane (top-right corner of the pane)
 *  8  Chart Center: Pro Chart in its own program window (Analyze › Chart Center, Ctrl+Shift+K)
 *  9  it is the full Pro Chart screen (every study, drawing tool, pattern, template, formula, alert, trade, AI …)
 *  10 more technical indicators and strategies in the Indicator & strategy library (Ichimoku, ADX / DMI, MFI, Hull MA,
 *     TEMA, DEMA, ZLEMA, rolling VWAP, Vortex, Ultimate oscillator, KST, Mass index, Chandelier exit, pivots …)
 *  11 Multi-chart: 2, 3, 4 or 6 charts, each with its own symbol, interval and range; save, load, rename and delete
 *     layouts (and the last one comes back)
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el; const f = STS.fmt;
  const C = VW.chart.cls.prototype;
  const inst = () => VW.chart.inst;
  const PREF = () => STS.store.get('sts.chartPrefs', {}) || {};
  const setPref = (p) => STS.store.set('sts.chartPrefs', Object.assign(PREF(), p));
  const rerender = () => { const c = inst(); if (c && c.__render && STS.view() === 'chart') { c.__render(); } };
  STS.i18n.add({
    'Minimize': 'تصغير', 'Maximize': 'تكبير', 'Restore': 'استعادة', 'Chart Center': 'مركز الرسوم البيانية', 'Multi-chart': 'رسوم متعددة', 'Layouts': 'التخطيطات',
    'Save layout…': 'حفظ التخطيط…', 'Layout name': 'اسم التخطيط', 'Load': 'تحميل', 'Charts': 'الرسوم', 'Volume': 'الكمية', 'Moving averages': 'المتوسطات المتحركة',
    'No saved layouts yet.': 'لا توجد تخطيطات محفوظة بعد.', 'Open in Pro Chart': 'فتح في الرسم البياني', 'Price chart': 'الرسم السعري', 'Saved': 'تم الحفظ',
  });

  // ---------------- item 4: minimize / maximize the price chart and each indicator pane ----------------
  const rv = C.renderVals;
  C.renderVals = function () {
    const v = rv.apply(this, arguments); const st = this.state || {}; const P = PREF(); const MIN = P.paneMin || {};
    const one = /^pane:/.test(st.cmax || '') ? st.cmax.slice(5) : '';
    (v.panes || []).forEach((p) => { if (MIN[p.key] && p.key !== one) { p.h = '24px'; } });
    if (v.cx) {
      if (one) { v.cx.rootCls = (v.cx.rootCls || '') + ' pc-max-1pane'; }
      if (P.priceMin && !one) { v.cx.rootCls = (v.cx.rootCls || '') + ' pc-min-price'; }
    }
    paneCss(one);
    return v;
  };
  let pStyle = null;
  function paneCss(one) {
    if (!pStyle || !pStyle.isConnected) { pStyle = document.head.appendChild(el('style', { id: 'sx-pane-max' })); }
    const k = String(one || '').replace(/["\\]/g, '');
    const css = k ? '.pc-max-1pane .pc-pane[data-pane-key="' + k + '"] { display: flex !important; flex: 1 1 0 !important; height: auto !important; min-height: 160px; }' : '';
    if (pStyle.textContent !== css) { pStyle.textContent = css; }
  }
  function paneAct(key, what) {
    const c = inst(); if (!c) { return; } const st = c.state || {}; const P = PREF();
    if (key === '__price') {
      if (what === 'max') { c.setState({ cmax: st.cmax === 'chart' ? '' : 'chart' }); setPref({ priceMin: false }); }
      else { setPref({ priceMin: !P.priceMin }); if (st.cmax === 'chart') { c.setState({ cmax: '' }); } else { rerender(); } }
      return;
    }
    if (what === 'max') { const on = st.cmax === 'pane:' + key; const m = Object.assign({}, P.paneMin || {}); delete m[key]; setPref({ paneMin: m }); c.setState({ cmax: on ? '' : 'pane:' + key }); return; }
    const m = Object.assign({}, P.paneMin || {}); if (m[key]) { delete m[key]; } else { m[key] = true; } setPref({ paneMin: m });
    if (st.cmax === 'pane:' + key) { c.setState({ cmax: '' }); } else { rerender(); }
  }
  STS.chartPane = paneAct;
  // the buttons float over the top-right corner of each pane (the chart screen redraws its own markup all the time)
  let bar = null;
  function paintPaneButtons() {
    const on = STS.view() === 'chart' && !document.hidden;
    if (!on) { if (bar) { bar.style.display = 'none'; } return; }
    const c = inst(); if (!c) { return; } const st = c.state || {}; const P = PREF(); const MIN = P.paneMin || {};
    if (!bar || !bar.isConnected) { bar = el('div', { class: 'sx-panebtns' }); STS.layer().appendChild(bar); bar.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b && b.getAttribute('data-a') !== 'set') { paneAct(b.getAttribute('data-k'), b.getAttribute('data-a')); setTimeout(paintPaneButtons, 60); } }); }
    bar.style.display = '';
    const spots = [];
    const price = document.querySelector('#app [data-pc-chart]'); if (price && price.offsetParent) { spots.push({ k: '__price', el: price, r: price.getBoundingClientRect(), min: !!P.priceMin, max: st.cmax === 'chart' }); }
    document.querySelectorAll('#app .pc-pane[data-pane-key]').forEach((p) => { if (!p.offsetParent) { return; } const k = p.getAttribute('data-pane-key'); spots.push({ k, el: p, r: p.getBoundingClientRect(), min: !!MIN[k] && st.cmax !== 'pane:' + k, max: st.cmax === 'pane:' + k }); });
    // not when another window covers this corner (checked with the buttons out of the way)
    bar.style.visibility = 'hidden';
    // 1.9.7: only windows, dialogs and menus hide the strip (the chart's own hover readouts under the mouse used to
    // hide it too, so after maximising a pane there was no □ left to restore it)
    spots.forEach((s) => { const hit = document.elementFromPoint(s.r.right - 30, s.r.top + 9); s.hid = !!hit && (hit.closest('#app') ? !s.el.contains(hit) : !!hit.closest('.sx-panel, .sx-dialog, .sx-menu, .sx-wl, section[data-win], [role="dialog"], .sx-ac, .sx-symdd')); });   // inside the chart screen: only the pane itself (the Indicators panel covering it hides the strip)
    bar.style.visibility = '';
    // 1.9.7: one control strip at the top of every pane: ⚙ settings · – minimise · □ maximise (same look everywhere).
    // The layer is scaled by the text size (Display › Auto / 110 %…): pane rectangles are screen pixels.
    const z = Number(STS.layer().style.zoom) || 1;
    const sig = JSON.stringify(spots.map((s) => [s.k, Math.round(s.r.right), Math.round(s.r.top), s.min, s.max, s.r.height > 8, s.hid])) + '|' + z + '|' + STS.i18n.lang();
    if (bar.__sig === sig) { return; } bar.__sig = sig; bar.textContent = '';
    spots.forEach((s) => {
      if (s.r.height < 8 || s.r.width < 60 || s.hid) { return; }
      const price = s.k === '__price'; const W = 3 * 24 + 4;
      const g = el('div', { class: 'sx-panebtn-g' + (price ? ' sx-panebtn-price' : ''), role: 'toolbar', 'aria-label': T(price ? 'Price chart' : 'Indicator pane'), style: { left: Math.round(s.r.right / z - W - (price ? 64 : 8)) + 'px', top: Math.round(s.r.top / z + 3) + 'px' } }, [
        el('button', { type: 'button', 'data-k': s.k, 'data-a': 'set', title: T(price ? 'Indicator settings' : 'Indicator settings') + (price ? '' : ' (' + T('double-click the pane') + ')'), 'aria-label': T('Indicator settings'), text: '⚙' }),
        el('button', { type: 'button', 'data-k': s.k, 'data-a': 'min', title: T(s.min ? 'Restore' : 'Minimize'), 'aria-label': T(s.min ? 'Restore' : 'Minimize'), text: s.min ? '▢' : '–' }),
        el('button', { type: 'button', 'data-k': s.k, 'data-a': 'max', title: T(s.max ? 'Restore' : 'Maximize'), 'aria-label': T(s.max ? 'Restore' : 'Maximize'), text: s.max ? '❐' : '□' }),
      ]);
      bar.appendChild(g);
    });
  }
  setInterval(paintPaneButtons, 350); STS.on('view', () => setTimeout(paintPaneButtons, 80)); window.addEventListener('resize', () => { if (bar) { bar.__sig = ''; } });

  // ---------------- items 8 / 9: Chart Center ----------------
  function chartCenter() { if (STS.detach && STS.detach.screen) { STS.detach.screen('chart'); } }
  STS.chartCenter = chartCenter;
  if (STS.detach && STS.detach.solo === 'chart') { STS.ready(() => { document.title = T('Chart Center') + ' · Smart Ticker'; document.documentElement.classList.add('sx-chart-center'); }); }
  document.addEventListener('keydown', (e) => { if (e.ctrlKey && e.shiftKey && (e.key === 'K' || e.key === 'k')) { e.preventDefault(); chartCenter(); } }, true);

  // ---------------- item 10: more indicators and strategies (PRO Script, computed with the warm-up bars) ----------------
  const MORE = [
    ['Ichimoku cloud', 'Indicator', 'Conversion (9), base (26), leading spans A and B (52) and the lagging line.', 'Vars: Conv(0), Base(0);\nConv = (Highest(High, 9) + Lowest(Low, 9)) / 2;\nBase = (Highest(High, 26) + Lowest(Low, 26)) / 2;\nPlot1(Conv, "Conversion");\nPlot2(Base, "Base");\nPlot3((Conv + Base) / 2, "Span A");\nPlot4((Highest(High, 52) + Lowest(Low, 52)) / 2, "Span B");'],
    ['ADX / DMI', 'Indicator', 'Average directional index with +DI and −DI (trend strength, 14).', 'Inputs: Len(14);\nVars: Up(0), Dn(0), PDM(0), MDM(0), TRw(0), PDI(0), MDI(0);\nUp = High - High[1];\nDn = Low[1] - Low;\nPDM = (Up > Dn and Up > 0) * Up;\nMDM = (Dn > Up and Dn > 0) * Dn;\nTRw = XAverage(Max(High - Low, Max(Abs(High - Close[1]), Abs(Low - Close[1]))), Len * 2 - 1);\nPDI = 100 * XAverage(PDM, Len * 2 - 1) / TRw;\nMDI = 100 * XAverage(MDM, Len * 2 - 1) / TRw;\nPlot1(XAverage(100 * Abs(PDI - MDI) / Max(PDI + MDI, 0.0001), Len * 2 - 1), "ADX");\nPlot2(PDI, "+DI");\nPlot3(MDI, "-DI");'],
    ['Money flow index (MFI)', 'Indicator', 'Volume-weighted RSI, 0–100 (14).', 'Inputs: Len(14);\nVars: TP(0), Pos(0), Neg(0);\nTP = (High + Low + Close) / 3;\nPos = (TP > TP[1]) * TP * Volume;\nNeg = (TP < TP[1]) * TP * Volume;\nPlot1(100 - 100 / (1 + Average(Pos, Len) / Max(Average(Neg, Len), 0.0001)), "MFI");\nPlot2(80, "80");\nPlot3(20, "20");'],
    ['Hull moving average', 'Indicator', 'Fast, smooth average with little lag (20).', 'Plot1(WAverage(2 * WAverage(Close, 10) - WAverage(Close, 20), 4), "HMA 20");'],
    ['TEMA (triple EMA)', 'Indicator', 'Triple exponential average (20).', 'Inputs: Len(20);\nVars: E1(0), E2(0), E3(0);\nE1 = XAverage(Close, Len);\nE2 = XAverage(E1, Len);\nE3 = XAverage(E2, Len);\nPlot1(3 * E1 - 3 * E2 + E3, "TEMA");'],
    ['DEMA (double EMA)', 'Indicator', 'Double exponential average (20).', 'Inputs: Len(20);\nVars: E1(0);\nE1 = XAverage(Close, Len);\nPlot1(2 * E1 - XAverage(E1, Len), "DEMA");'],
    ['Zero-lag EMA', 'Indicator', 'EMA of the close plus its momentum (20).', 'Inputs: Len(20);\nPlot1(XAverage(Close + (Close - Close[9]), Len), "ZLEMA");'],
    ['Rolling VWAP', 'Indicator', 'Volume-weighted average price over the last N bars (20).', 'Inputs: Len(20);\nPlot1(Average((High + Low + Close) / 3 * Volume, Len) / Max(Average(Volume, Len), 0.0001), "VWAP");'],
    ['Vortex indicator', 'Indicator', '+VI and −VI (14): trend start and direction.', 'Inputs: Len(14);\nVars: TRs(0);\nTRs = Average(Max(High - Low, Max(Abs(High - Close[1]), Abs(Low - Close[1]))), Len);\nPlot1(Average(Abs(High - Low[1]), Len) / TRs, "+VI");\nPlot2(Average(Abs(Low - High[1]), Len) / TRs, "-VI");\nPlot3(1, "1");'],
    ['Ultimate oscillator', 'Indicator', 'Buying pressure over 7, 14 and 28 bars, 0–100.', 'Vars: BP(0), TRx(0);\nBP = Close - Min(Low, Close[1]);\nTRx = Max(High, Close[1]) - Min(Low, Close[1]);\nPlot1(100 * (4 * Average(BP, 7) / Average(TRx, 7) + 2 * Average(BP, 14) / Average(TRx, 14) + Average(BP, 28) / Average(TRx, 28)) / 7, "UO");\nPlot2(70, "70");\nPlot3(30, "30");'],
    ['Know sure thing (KST)', 'Indicator', 'Weighted sum of four smoothed rates of change, with signal.', 'Vars: K(0);\nK = Average(ROC(Close, 10), 10) + 2 * Average(ROC(Close, 15), 10) + 3 * Average(ROC(Close, 20), 10) + 4 * Average(ROC(Close, 30), 15);\nPlot1(K, "KST");\nPlot2(Average(K, 9), "Signal");\nPlot3(0, "Zero");'],
    ['Mass index', 'Indicator', 'Range expansion: a "reversal bulge" above 27 then below 26.5.', 'Vars: E(0);\nE = XAverage(High - Low, 9);\nPlot1(Average(E / XAverage(E, 9), 25) * 25, "Mass");\nPlot2(27, "27");\nPlot3(26.5, "26.5");'],
    ['Chandelier exit', 'Indicator', 'Trailing stop 3 × ATR from the 22-bar high (long) and low (short).', 'Inputs: Len(22), Mult(3);\nPlot1(Highest(High, Len) - Mult * ATR(Len), "Long stop");\nPlot2(Lowest(Low, Len) + Mult * ATR(Len), "Short stop");'],
    ['Pivot points (classic)', 'Indicator', 'P, R1, S1, R2, S2 from the previous bar.', 'Vars: P(0);\nP = (High[1] + Low[1] + Close[1]) / 3;\nPlot1(P, "P");\nPlot2(2 * P - Low[1], "R1");\nPlot3(2 * P - High[1], "S1");\nPlot4(P + (High[1] - Low[1]), "R2");\nPlot5(P - (High[1] - Low[1]), "S2");'],
    ['Pivot points (Fibonacci)', 'Indicator', 'P ± 0.382 / 0.618 / 1 × the previous range.', 'Vars: P(0), R(0);\nP = (High[1] + Low[1] + Close[1]) / 3;\nR = High[1] - Low[1];\nPlot1(P, "P");\nPlot2(P + 0.382 * R, "R1");\nPlot3(P - 0.382 * R, "S1");\nPlot4(P + 0.618 * R, "R2");\nPlot5(P - 0.618 * R, "S2");'],
    ['Camarilla pivots', 'Indicator', 'Close ± 1.1/12 and 1.1/6 × the previous range.', 'Vars: R(0);\nR = High[1] - Low[1];\nPlot1(Close[1] + R * 1.1 / 6, "H3");\nPlot2(Close[1] + R * 1.1 / 12, "H2");\nPlot3(Close[1] - R * 1.1 / 12, "L2");\nPlot4(Close[1] - R * 1.1 / 6, "L3");'],
    ['Relative vigor index', 'Indicator', 'Close − open against the range, with signal.', 'Inputs: Len(10);\nVars: R(0);\nR = Average(Close - Open, Len) / Max(Average(High - Low, Len), 0.0001);\nPlot1(R, "RVI");\nPlot2(Average(R, 4), "Signal");\nPlot3(0, "Zero");'],
    ['Balance of power', 'Indicator', '(Close − Open) / (High − Low), smoothed (14).', 'Plot1(Average((Close - Open) / Max(High - Low, 0.0001), 14), "BOP");\nPlot2(0, "Zero");'],
    ['Ease of movement', 'Indicator', 'How easily price moves with volume (14).', 'Plot1(Average(((High + Low) / 2 - (High[1] + Low[1]) / 2) * (High - Low) / Max(Volume / 1000000, 0.0001), 14), "EOM");\nPlot2(0, "Zero");'],
    ['Price volume trend (rate)', 'Indicator', 'Volume × % change, smoothed (14).', 'Plot1(Average(ROC(Close, 1) * Volume / 100, 14), "PVT rate");\nPlot2(0, "Zero");'],
    ['Standard deviation channel', 'Indicator', 'SMA 20 ± 1 and 2 standard deviations.', 'Inputs: Len(20);\nVars: M(0), S(0);\nM = Average(Close, Len);\nS = StdDev(Close, Len);\nPlot1(M + 2 * S, "+2σ");\nPlot2(M + S, "+1σ");\nPlot3(M, "Mean");\nPlot4(M - S, "-1σ");\nPlot5(M - 2 * S, "-2σ");'],
    ['Squeeze (Bollinger inside Keltner)', 'Indicator', '1 while the Bollinger bands are inside the Keltner channel (volatility squeeze), with momentum.', 'Inputs: Len(20);\nPlot1((BollingerBand(Close, Len, 2) < XAverage(Close, Len) + 1.5 * ATR(Len)) * (BollingerBand(Close, Len, -2) > XAverage(Close, Len) - 1.5 * ATR(Len)), "Squeeze on");\nPlot2((Close - (Highest(High, Len) + Lowest(Low, Len)) / 2) / Max(ATR(Len), 0.0001), "Momentum");'],
    // strategies
    ['ADX trend filter + EMA cross', 'Strategy', 'EMA 9 / 21 cross, only when ADX > 20.', 'Vars: Up(0), Dn(0), PDM(0), MDM(0), TRw(0), PDI(0), MDI(0), ADX(0);\nUp = High - High[1];\nDn = Low[1] - Low;\nPDM = (Up > Dn and Up > 0) * Up;\nMDM = (Dn > Up and Dn > 0) * Dn;\nTRw = XAverage(Max(High - Low, Max(Abs(High - Close[1]), Abs(Low - Close[1]))), 27);\nPDI = 100 * XAverage(PDM, 27) / TRw;\nMDI = 100 * XAverage(MDM, 27) / TRw;\nADX = XAverage(100 * Abs(PDI - MDI) / Max(PDI + MDI, 0.0001), 27);\nIf XAverage(Close, 9) crosses above XAverage(Close, 21) and ADX > 20 then\n    Buy ("Trend up") next bar at market;\nIf XAverage(Close, 9) crosses below XAverage(Close, 21) then\n    Sell ("Exit") next bar at market;\nPlot1(XAverage(Close, 9), "EMA 9");\nPlot2(XAverage(Close, 21), "EMA 21");'],
    ['MFI 20 / 80 reversal', 'Strategy', 'Buy when MFI leaves 20, sell when it leaves 80.', 'Vars: TP(0), Pos(0), Neg(0), M(0);\nTP = (High + Low + Close) / 3;\nPos = (TP > TP[1]) * TP * Volume;\nNeg = (TP < TP[1]) * TP * Volume;\nM = 100 - 100 / (1 + Average(Pos, 14) / Max(Average(Neg, 14), 0.0001));\nIf M crosses above 20 then\n    Buy ("MFI up") next bar at market;\nIf M crosses below 80 then\n    Sell ("MFI down") next bar at market;\nPlot1(M, "MFI");'],
    ['Ichimoku TK cross', 'Strategy', 'Buy when the conversion line crosses above the base line above the cloud.', 'Vars: Conv(0), Base(0), SpanA(0), SpanB(0);\nConv = (Highest(High, 9) + Lowest(Low, 9)) / 2;\nBase = (Highest(High, 26) + Lowest(Low, 26)) / 2;\nSpanA = (Conv + Base) / 2;\nSpanB = (Highest(High, 52) + Lowest(Low, 52)) / 2;\nIf Conv crosses above Base and Close > Max(SpanA, SpanB) then\n    Buy ("TK cross") next bar at market;\nIf Conv crosses below Base then\n    Sell ("TK down") next bar at market;\nPlot1(Conv, "Conversion");\nPlot2(Base, "Base");'],
    ['Chandelier trend ride', 'Strategy', 'Buy a 20-bar high, exit on the chandelier stop.', 'If Close > Highest(High, 20)[1] then\n    Buy ("Breakout") next bar at market;\nIf Close < Highest(High, 22) - 3 * ATR(22) then\n    Sell ("Chandelier") next bar at market;\nPlot1(Highest(High, 22) - 3 * ATR(22), "Stop");'],
    ['Squeeze breakout', 'Strategy', 'After a volatility squeeze, buy the close above the upper Bollinger band.', 'If Close crosses above BollingerBand(Close, 20, 2) and BollingerBand(Close, 20, 2)[1] < XAverage(Close, 20)[1] + 1.5 * ATR(20)[1] then\n    Buy ("Squeeze up") next bar at market;\nIf Close crosses below Average(Close, 20) then\n    Sell ("Middle") next bar at market;\nPlot1(BollingerBand(Close, 20, 2), "Upper");\nPlot2(Average(Close, 20), "Middle");'],
  ];
  if (Array.isArray(STS.chartLibrary)) { MORE.forEach((m) => { if (!STS.chartLibrary.some((x) => x[0] === m[0])) { const i = STS.chartLibrary.findIndex((x) => x[1] === 'Strategy'); if (m[1] === 'Indicator' && i >= 0) { STS.chartLibrary.splice(i, 0, m); } else { STS.chartLibrary.push(m); } } }); }
  STS.chartMore = MORE;

  // ---------------- item 11: multi-chart with saved layouts ----------------
  const LK = 'sts.multiLayouts'; const LAST = 'sts.multiLast';
  const IVS = ['1m', '5m', '15m', '30m', '1h', '4h', '1D', '1W', '1M']; const TFS = ['', '1D', '5D', '1M', '3M', '6M', 'YTD', '1Y', '5Y', 'ALL'];
  const layouts = () => STS.store.get(LK, []) || [];
  function drawCandles(cv, bars, opt) {
    const dpr = window.devicePixelRatio || 1; const Wd = cv.clientWidth || 300; const H = cv.clientHeight || 200; cv.width = Wd * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const cs = getComputedStyle(cv); const up = cs.getPropertyValue('--up').trim() || '#12A150'; const dn = cs.getPropertyValue('--dn').trim() || '#E5484D'; const mute = cs.getPropertyValue('--mute').trim() || '#888'; const line = cs.getPropertyValue('--line').trim() || '#ddd';
    g.clearRect(0, 0, Wd, H); if (!bars.length) { g.fillStyle = mute; g.font = '12px sans-serif'; g.fillText(T('No data yet'), 10, 20); return; }
    const VOL = opt.vol ? Math.round(H * 0.18) : 0; const PH = H - 18 - VOL;
    const R = 52; const n = bars.length; const lo0 = Math.min(...bars.map((b) => b[4])); const hi0 = Math.max(...bars.map((b) => b[3])); const pd = (hi0 - lo0) * 0.07 || 1; const lo = lo0 - pd; const hi = hi0 + pd;
    const sl = (Wd - R) / (n + 2); const x = (i) => sl * (i + 1); const y = (v) => 6 + ((hi - v) / (hi - lo)) * (PH - 6);
    g.strokeStyle = line; g.fillStyle = mute; g.font = '10px IBM Plex Mono, monospace'; g.lineWidth = 1;
    for (let k = 0; k <= 4; k++) { const v = lo + ((hi - lo) * k) / 4; g.beginPath(); g.moveTo(0, y(v)); g.lineTo(Wd - R, y(v)); g.stroke(); g.fillText(v.toFixed(2), Wd - R + 4, y(v) + 3); }
    if (VOL) { const mv = Math.max(...bars.map((b) => b[7] || 0)) || 1; bars.forEach((b, i) => { const hh = ((b[7] || 0) / mv) * (VOL - 4); g.fillStyle = (b[5] >= b[2] ? up : dn) + '55'; g.fillRect(x(i) - Math.max(1, sl * 0.3), H - 18 - hh, Math.max(1, sl * 0.6), hh); }); }
    bars.forEach((b, i) => { const col = b[5] >= b[2] ? up : dn; g.strokeStyle = col; g.fillStyle = col; g.beginPath(); g.moveTo(x(i), y(b[3])); g.lineTo(x(i), y(b[4])); g.stroke(); const bw = Math.max(1, sl * 0.6); g.fillRect(x(i) - bw / 2, Math.min(y(b[2]), y(b[5])), bw, Math.max(1, Math.abs(y(b[2]) - y(b[5])))); });
    if (opt.ma) {
      [[20, '#1463FF'], [50, '#F59E0B']].forEach((m) => { const L = m[0]; if (n < L) { return; } g.strokeStyle = m[1]; g.lineWidth = 1.4; g.beginPath(); let s = 0; bars.forEach((b, i) => { s += b[5]; if (i >= L) { s -= bars[i - L][5]; } if (i >= L - 1) { const v = s / L; if (i === L - 1) { g.moveTo(x(i), y(v)); } else { g.lineTo(x(i), y(v)); } } }); g.stroke(); });
    }
    g.fillStyle = mute; g.font = '10px IBM Plex Mono, monospace'; [0, Math.floor(n / 2), n - 1].forEach((i) => g.fillText(String(bars[i][6] || bars[i][0] || ''), Math.min(Wd - R - 70, Math.max(0, x(i) - 20)), H - 4));
  }
  function openMulti(count, preset) {
    const last = STS.store.get(LAST, null);
    const src = preset || (last && !count ? last : null);
    const n0 = count || (src ? src.cells.length : 4);
    const pins = ((VW.watch.inst || {}).state || {}).pins || ['1120', '2222', '1180', '1010', '7010', '2010'];
    const base = String(window.__stsChartSym || window.__stsSel || '1120').toUpperCase();
    const def = (i) => ({ sym: i === 0 ? base : (pins[i - 1] || base), iv: ['1D', '1h', '1W', '15m', '1M', '5m'][i % 6], tf: '' });
    const L = { name: src ? src.name || '' : '', vol: src ? src.vol !== false : true, ma: src ? !!src.ma : true, cells: Array.from({ length: n0 }, (_, i) => Object.assign(def(i), src && src.cells[i] ? src.cells[i] : {})) };
    const remember = () => STS.store.set(LAST, JSON.parse(JSON.stringify(L)));
    const p = STS.panel({ id: 'multichart', title: 'Multi-chart', w: 1180, h: 760, every: 5000, tools(barEl, ctx) {
      const cnt = el('select', { class: 'sx-select sx-sm', title: T('Charts'), style: 'width:auto' }, [2, 3, 4, 6].map((k) => el('option', { value: k, text: k + ' ' + T('Charts') }))); cnt.value = String(L.cells.length);
      cnt.onchange = () => { const k = Number(cnt.value); while (L.cells.length < k) { L.cells.push(def(L.cells.length)); } L.cells.length = k; remember(); ctx.body.__grid = null; ctx.refresh(); };
      const vol = el('input', { type: 'checkbox', checked: L.vol }); vol.onchange = () => { L.vol = vol.checked; remember(); ctx.refresh(); };
      const ma = el('input', { type: 'checkbox', checked: L.ma }); ma.onchange = () => { L.ma = ma.checked; remember(); ctx.refresh(); };
      const lay = el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Layouts') + ' ▾' });
      lay.onclick = (ev) => {
        const r = ev.currentTarget.getBoundingClientRect(); const list = layouts();
        STS.menu(r.left, r.bottom + 2, [
          { label: T('Save layout…'), icon: '💾', run: () => STS.prompt(T('Save layout…'), T('Layout name'), L.name || ('Layout ' + (list.length + 1))).then((nm) => { if (!nm) { return; } const all = layouts().filter((x) => x.name !== nm); all.push(Object.assign(JSON.parse(JSON.stringify(L)), { name: nm, at: Date.now() })); STS.store.set(LK, all); L.name = nm; remember(); ctx.setTitle(T('Multi-chart') + ' · ' + nm); STS.toast(T('Saved') + ' · ' + nm, 'success'); }) },
          '-', list.length ? { header: T('Load') } : { label: T('No saved layouts yet.'), disabled: true },
        ].concat(list.map((x) => ({ label: x.name + ' · ' + x.cells.length + ' ' + T('Charts'), items: [
          { label: T('Load'), run: () => { p.close(); setTimeout(() => openMulti(0, x), 200); } },
          { label: T('Rename'), run: () => STS.prompt(T('Rename'), T('Layout name'), x.name).then((nm) => { if (nm) { const all = layouts(); const q = all.find((z) => z.name === x.name); if (q) { q.name = nm; } STS.store.set(LK, all); } }) },
          { label: T('Delete'), danger: true, run: () => STS.store.set(LK, layouts().filter((z) => z.name !== x.name)) },
        ] }))));
      };
      barEl.appendChild(cnt); barEl.appendChild(el('label', { class: 'sx-check sx-sm' }, [vol, el('span', { text: T('Volume') })])); barEl.appendChild(el('label', { class: 'sx-check sx-sm' }, [ma, el('span', { text: 'MA 20 / 50' })])); barEl.appendChild(lay);
    }, render(b) {
      const k = L.cells.length;
      if (!b.__grid || b.__grid.n !== k) {
        b.textContent = ''; const g = el('div', { class: 'sx-mgrid2', style: { gridTemplateColumns: 'repeat(' + (k <= 2 ? 2 : k === 3 ? 3 : k === 4 ? 2 : 3) + ', 1fr)' } }); g.n = k; b.__grid = g; b.appendChild(g);
        g.__cells = L.cells.map((c, i) => {
          const s = el('input', { class: 'sx-input sx-sm', value: c.sym, style: 'width:84px' });
          const iv = el('select', { class: 'sx-select sx-sm', style: 'width:auto' }, IVS.map((x) => el('option', { value: x, text: x }))); iv.value = c.iv;
          const tf = el('select', { class: 'sx-select sx-sm', style: 'width:auto' }, TFS.map((x) => el('option', { value: x, text: x || '—' }))); tf.value = c.tf;
          const info = el('span', { class: 'sx-muted sx-num', style: 'font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis' }); const cv = el('canvas', { class: 'sx-canvas', style: 'flex:1;min-height:0;width:100%' });
          const open = el('button', { type: 'button', class: 'sx-btn sx-sm', text: '↗', title: T('Open in Pro Chart') });
          const cell = { c, s, iv, tf, info, cv };
          const upd = () => { c.sym = s.value.trim().toUpperCase() || c.sym; c.iv = iv.value; c.tf = tf.value; remember(); paint(cell); };
          s.onchange = upd; iv.onchange = upd; tf.onchange = upd;
          open.onclick = () => { window.__stsChartSym = c.sym; const ch = inst(); if (ch) { ch.setState({ interval: c.iv, tf: c.tf, sel: null }); } STS.open('chart'); };
          g.appendChild(el('div', { class: 'sx-mcell' }, [el('div', { class: 'sx-row', style: 'flex-wrap:nowrap;gap:6px' }, [el('b', { text: '#' + (i + 1) }), s, iv, tf, info, open]), cv]));
          return cell;
        });
      }
      const paint = (cell) => { let S = { bars: [], live: false }; try { S = window.__stsChartSeries(cell.c.sym, cell.c.iv, cell.c.tf); } catch (e) { /* none */ } const bb = (S.bars || []).slice(-260); const lastB = bb[bb.length - 1]; const prev = bb[bb.length - 2]; cell.info.textContent = lastB ? f.num(lastB[5]) + (prev ? ' ' + f.pct((lastB[5] / prev[5] - 1) * 100) : '') + ' · ' + bb.length + (S.live ? '' : ' · sample') : '—'; requestAnimationFrame(() => drawCandles(cell.cv, bb, L)); };
      b.__grid.__cells.forEach(paint);
    } });
    if (L.name) { p.setTitle(T('Multi-chart') + ' · ' + L.name); }
    remember();
    return p;
  }
  STS.multiChart = openMulti;
  // the Pro Chart 2 / 4 chart buttons open this multi-chart
  const rv3 = C.renderVals;
  C.renderVals = function () { const v = rv3.apply(this, arguments); if (v.cx) { v.cx.lay2 = () => openMulti(2); v.cx.lay4 = () => openMulti(4); } return v; };

  // ---------------- menus ----------------
  STS.actions = STS.actions || {};
  Object.assign(STS.actions, { chartcenter: () => chartCenter(), multichart: () => openMulti(0), lib: () => { STS.open('chart'); setTimeout(() => STS.chart2 && STS.chart2.openLibrary(), 250); } });
  if (STS.menuAdd) {
    STS.menuAdd('analyze', { id: 'analyze/charts', title: 'Chart Center', ar: 'مركز الرسوم البيانية', items: [
      ['analyze.chart-center', 'Chart Center (own window)', 'مركز الرسوم البيانية (نافذة مستقلة)', 'sts:chartcenter', 'Ctrl+Shift+K'], ['analyze.multi-chart', 'Multi-chart and layouts', 'رسوم متعددة وتخطيطات', 'sts:multichart'],
      ['analyze.ind-library', 'Indicator & strategy library', 'مكتبة المؤشرات والاستراتيجيات', 'sts:lib']] });
  }
})();

