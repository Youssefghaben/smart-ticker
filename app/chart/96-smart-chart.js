
/* STS 2.2 — Smart chart: the chart that opens from right-click › Pro Chart, laid out like the Smart chart of the mobile app.
 *  Top bar: interval, chart type, indicators (count), patterns (count), drawing tools on/off, volume, drawings shown /
 *  hidden, price alert, reset view, close. Interval chips 1m … 1M. OHLC legend that follows the mouse, last-price tag and
 *  line, volume, indicator panes (each with settings and close), mouse-wheel zoom and drag to scroll.
 *  Data: the same series as Pro Chart (window.__stsChartSeries: DFN history + live trades).
 * STS 2.4 (owner's list for the right-click chart):
 *  - Indicator menu: the whole Pro Chart list (11 groups, English / Arabic, search). The common ones are worked out here;
 *    the others run through the same PRO Script engine as Pro Chart (STS.chartCatalog); tool items start the matching
 *    drawing tool, pattern layers switch on the pattern recognition below, market-breadth items open their window.
 *  - Analysis tools: 27 drawing tools — lines, rays, horizontal ray, cross, channel, rectangle, ellipse, Fibonacci
 *    retracement / extension / channel / time zones / fan / arcs, Gann fan / box, Andrews pitchfork, XABCD harmonic,
 *    Wolfe wave, long / short position, text, arrow, price range, date & price range.
 *  - Fibonacci retracement: levels 0 … 4.236 with coloured bands and prices, extend left / right, reverse, levels per drawing
 *    (right-click the drawing › Fibonacci levels).
 *  - Pattern recognition (Patterns button): candlestick patterns, double / triple tops and bottoms, head and shoulders,
 *    triangles, wedges, rectangles, support / resistance, trend lines, auto Fibonacci, Elliott waves and harmonic patterns
 *    (Gartley, Bat, Butterfly, Crab, Shark, Cypher), with a list of what was found (click one to see it).
 */
(function () {
  'use strict';
  const STS = window.STS; if (!STS || !STS.panel || STS.smartChart) { return; }
  const T = (s) => (STS.i18n && STS.i18n.t ? STS.i18n.t(s) : s);
  const AR = () => !!(STS.i18n && STS.i18n.rtl && STS.i18n.rtl());
  const K = 'sts.smartChart';
  // 2.4.2: the chart follows the app theme (Settings › theme / the theme button): one palette per theme, switched live
  const THEMES = {
    dark: { bg: '#0d141c', panel: '#121b25', grid: '#1b2633', line: '#223040', ink: '#c9d4e0', mute: '#7f8fa3', up: '#22c58b', dn: '#f0506e', acc: '#22c58b', sma: '#f5a524', ema: '#4ea1ff', bb: '#a78bfa', cross: '#5d7189',
      hover: '#1a2532', bdHover: '#36506a', onAcc: '#06231a', tag: '#2a3a4c', tagInk: '#04150f', legend: 'rgba(13,20,28,.78)', neutral: '#cbd5e1', fibN: '#9aa4b2', hi: '#ffffff', text: '#e2e8f0', shadow: 'rgba(0,0,0,.45)', volUp: 'rgba(34,197,139,.22)', volDn: 'rgba(240,80,110,.22)', scheme: 'dark' },
    light: { bg: '#ffffff', panel: '#f3f6fa', grid: '#edf1f6', line: '#d6dee8', ink: '#0b1524', mute: '#5b6676', up: '#00924a', dn: '#dc1f26', acc: '#1463ff', sma: '#d97706', ema: '#2563eb', bb: '#7c3aed', cross: '#98a2b3',
      hover: '#e3eaf4', bdHover: '#9fb3cc', onAcc: '#ffffff', tag: '#e3eaf4', tagInk: '#ffffff', legend: 'rgba(255,255,255,.88)', neutral: '#475569', fibN: '#64748b', hi: '#1463ff', text: '#1e293b', shadow: 'rgba(15,23,42,.20)', volUp: 'rgba(0,146,74,.16)', volDn: 'rgba(220,31,38,.14)', scheme: 'light' },
  };
  const isLight = () => { try { return STS.theme.get() === 'light'; } catch (e) { return false; } };
  const C = Object.assign({}, THEMES[isLight() ? 'light' : 'dark']);
  // colours made for a dark chart (white, near-white) are drawn in the text colour on the light chart
  const onTheme = (col) => (C.scheme === 'light' && /^#(fff|ffffff|f5f5f5|e2e8f0|cbd5e1|f1f5f9)$/i.test(String(col || '')) ? C.ink : col);
  const LIVE = new Set();   // repaint functions of the open charts
  function retheme() {
    Object.assign(C, THEMES[isLight() ? 'light' : 'dark']);
    const old = document.getElementById('sts-smart-css'); if (old) { old.remove(); css(); }
    LIVE.forEach((f) => { try { f(); } catch (e) { /* a closed chart */ } });
  }
  if (STS.on) { STS.on('theme', () => setTimeout(retheme, 0)); }
  const PAL = ['#4ea1ff', '#f5a524', '#a78bfa', '#22c58b', '#f0506e', '#38bdf8', '#facc15', '#e879f9'];
  const IVS = [['1m', '1m'], ['5m', '5m'], ['15m', '15m'], ['1h', '1H'], ['4h', '4H'], ['1D', '1D'], ['1W', '1W'], ['1M', '1M']];
  // indicators worked out here (the rest of the Pro Chart list runs through the PRO Script engine)
  const IND = {
    sma: { name: 'SMA', p: 20, pane: false, color: '#f5a524' },
    sma2: { name: 'SMA', p: 50, pane: false, color: '#e879f9' },
    ema: { name: 'EMA', p: 20, pane: false, color: '#4ea1ff' },
    wma: { name: 'WMA', p: 10, pane: false, color: '#38bdf8' },
    bb: { name: 'BB', p: 20, pane: false, color: '#a78bfa' },
    env: { name: 'Envelope', p: 10, pane: false, color: '#94a3b8' },
    kc: { name: 'Keltner', p: 20, pane: false, color: '#2dd4bf' },
    dc: { name: 'Donchian', p: 20, pane: false, color: '#fb923c' },
    psar: { name: 'SAR', p: 2, pane: false, color: '#facc15', dots: true },
    zigzag: { name: 'ZigZag', p: 5, pane: false, color: '#f5f5f5' },
    rsi: { name: 'RSI', p: 14, pane: true, color: '#c084fc', lv: [70, 30], fix: [0, 100] },
    macd: { name: 'MACD', p: 12, pane: true, color: '#4ea1ff' },
    mfi: { name: 'MFI', p: 5, pane: true, color: '#9ad53a', lv: [80, 20], fix: [0, 100] },
    wr: { name: 'W%R', p: 5, pane: true, color: '#f472b6', lv: [-20, -80], fix: [-100, 0] },
    stoch: { name: 'Stoch', p: 14, pane: true, color: '#facc15', lv: [80, 20], fix: [0, 100] },
    atr: { name: 'ATR', p: 14, pane: true, color: '#38bdf8' },
    mom: { name: 'Momentum', p: 10, pane: true, color: '#60a5fa', lv: [0] },
    roc: { name: 'ROC', p: 12, pane: true, color: '#34d399', lv: [0] },
    cci: { name: 'CCI', p: 20, pane: true, color: '#fbbf24', lv: [100, -100] },
    bbp: { name: '%B', p: 20, pane: true, color: '#a78bfa', lv: [1, 0] },
  };
  // drawing tools: [key, name, icon path, points]
  const TOOLS = [
    ['trend', 'Trend line', 'M4 20L20 4', 2], ['ray', 'Ray', 'M4 20L14 10M14 10L21 3', 2], ['ext', 'Extended line', 'M2 22L22 2', 2],
    ['hline', 'Horizontal line', 'M2 12H22M12 10v4', 1], ['hray', 'Horizontal ray', 'M6 12H22M6 9v6', 1], ['vline', 'Vertical line', 'M12 2V22M10 12h4', 1], ['cross', 'Cross line', 'M2 12H22M12 2V22', 1],
    ['chan', 'Parallel channel', 'M3 14L14 3M10 21L21 10', 3], ['rect', 'Rectangle', 'M4 6h16v12H4z', 2], ['ellipse', 'Ellipse', 'M12 6c5 0 9 2.7 9 6s-4 6-9 6-9-2.7-9-6 4-6 9-6z', 2],
    ['fib', 'Fibonacci retracement', 'M3 5h18M3 9h18M3 13h18M3 19h18M5 19L19 5', 2], ['fibext', 'Trend-based Fibonacci extension', 'M3 19L9 7l4 6M3 5h18M3 10h18M3 15h18', 3],
    ['fibchan', 'Fibonacci channel', 'M3 13L13 3M7 17L17 7M11 21L21 11', 3], ['fibtime', 'Fibonacci time zones', 'M4 3v18M7 3v18M10 3v18M15 3v18M22 3v18', 2],
    ['fibfan', 'Fibonacci fan', 'M3 21L21 3M3 21L21 9M3 21L21 15M3 21h18', 2], ['fibarc', 'Fibonacci arcs', 'M4 20a16 16 0 0 1 16-16M8 20a12 12 0 0 1 12-12M12 20a8 8 0 0 1 8-8', 2],
    ['gannfan', 'Gann fan', 'M3 21L21 3M3 21L12 3M3 21L21 12M3 21L7 3M3 21L21 17', 2], ['gannbox', 'Gann box', 'M3 3h18v18H3zM3 12h18M12 3v18M3 3l18 18', 2],
    ['pitch', 'Andrews pitchfork', 'M3 14L10 12M10 6L21 4M10 12L21 12M10 18L21 20M10 6v12', 3], ['xabcd', 'XABCD harmonic pattern', 'M2 18L7 6l4 8 5-10 6 14M7 6L11 14M16 4l6 14', 5],
    ['wolfe', 'Wolfe wave', 'M2 6l5 12 4-9 4 7 5-12M2 6l13 4', 5], ['long', 'Long position', 'M4 4h16v8H4zM4 12h16v6H4z', 3], ['short', 'Short position', 'M4 6h16v6H4zM4 12h16v8H4z', 3],
    ['text', 'Text', 'M5 5h14M12 5v15', 1], ['arrow', 'Arrow', 'M4 20L19 5M11 5h8v8', 2], ['range', 'Price range', 'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4', 2],
    ['drange', 'Date and price range', 'M4 4h16v16H4zM8 12h8M12 8v8', 2],
  ];
  // Pro Chart list items that are drawing tools here
  const TOOLMAP = { tool_Fibonacci_retracement: 'fib', tool_Trend_based_Fibonacci_extension: 'fibext', tool_Fibonacci_expansion: 'fibext', tool_Fibonacci_speed_resistance_fan: 'fibfan',
    tool_Fibonacci_speed_resistance_arcs: 'fibarc', tool_Fibonacci_time_zones: 'fibtime', tool_Fibonacci_channel: 'fibchan', tool_Shark_pattern: 'xabcd', tool_Wolfe_wave: 'wolfe',
    tool_Gann_fan: 'gannfan', tool_Gann_box: 'gannbox', tool_Andrews_pitchfork: 'pitch' };
  const LAYERMAP = { fibret: ['fib'], ew_layer: ['ew'], hm_auto: ['hm', 'all'], hm_gartley: ['hm', 'gartley'], hm_butterfly: ['hm', 'butterfly'], hm_bat: ['hm', 'bat'], hm_crab: ['hm', 'crab'], hm_cypher: ['hm', 'cypher'] };
  // Fibonacci levels and colours (the usual chart palette); on = shown on a new drawing
  const FIBL = [[0, '#9aa4b2', 1], [0.236, '#f23645', 1], [0.382, '#ff9800', 1], [0.5, '#4caf50', 1], [0.618, '#089981', 1], [0.786, '#00bcd4', 1], [1, '#9aa4b2', 1],
    [1.272, '#2962ff', 0], [1.618, '#2962ff', 1], [2.618, '#f23645', 0], [3.618, '#9c27b0', 0], [4.236, '#e91e63', 0]];
  const FIBX = [0, 0.382, 0.618, 1, 1.272, 1.618, 2.618];
  const FIBN = [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89];
  const ICON = { type: 'M7 4v4M7 16v4M5 8h4v8H5zM17 3v3M17 15v6M15 6h4v9h-4z', ind: 'M3 17l5-6 4 3 8-9M3 21h18', pat: 'M2 16l4-7 4 5 4-9 4 6 4-3M2 21h20', draw: 'M4 20l4-1L19 8l-3-3L5 16zM14 6l3 3', vol: 'M4 4h16v16H4zM4 12h16', layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', alert: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20h4M19 4v4M17 6h4', reset: 'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4', close: 'M6 6l12 12M18 6L6 18', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', pro: 'M14 4h6v6M20 4l-9 9M18 14v5H5V6h5' };
  const svg = (d, s) => '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // ---------- math ----------
  const nul = (n) => new Array(n).fill(null);
  const sma = (a, p) => { const o = nul(a.length); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= p) { s -= a[i - p]; } if (i >= p - 1) { o[i] = s / p; } } return o; };
  const ema = (a, p) => { const o = nul(a.length); const k = 2 / (p + 1); let e = null; for (let i = 0; i < a.length; i++) { if (a[i] == null) { continue; } e = e == null ? a[i] : a[i] * k + e * (1 - k); if (i >= p - 1) { o[i] = e; } } return o; };
  const wma = (a, p) => { const o = nul(a.length); const den = p * (p + 1) / 2; for (let i = p - 1; i < a.length; i++) { let s = 0; for (let j = 0; j < p; j++) { s += a[i - j] * (p - j); } o[i] = s / den; } return o; };
  const sd = (a, p, m) => a.map((_, i) => { if (m[i] == null) { return null; } let s = 0; for (let j = i - p + 1; j <= i; j++) { s += (a[j] - m[i]) ** 2; } return Math.sqrt(s / p); });
  const hh = (B, p) => B.map((b, i) => { if (i < p - 1) { return null; } let m = -Infinity; for (let j = i - p + 1; j <= i; j++) { m = Math.max(m, B[j].h); } return m; });
  const ll = (B, p) => B.map((b, i) => { if (i < p - 1) { return null; } let m = Infinity; for (let j = i - p + 1; j <= i; j++) { m = Math.min(m, B[j].l); } return m; });
  function rsi(c, p) { const o = nul(c.length); let g = 0; let l = 0; for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1]; const up = Math.max(d, 0); const dn = Math.max(-d, 0); if (i <= p) { g += up / p; l += dn / p; if (i === p) { o[i] = l ? 100 - 100 / (1 + g / l) : 100; } } else { g = (g * (p - 1) + up) / p; l = (l * (p - 1) + dn) / p; o[i] = l ? 100 - 100 / (1 + g / l) : 100; } } return o; }
  function mfi(B, p) { const o = nul(B.length); const tp = B.map((b) => (b.h + b.l + b.c) / 3); for (let i = p; i < B.length; i++) { let pos = 0; let neg = 0; for (let j = i - p + 1; j <= i; j++) { const f = tp[j] * (B[j].v || 0); if (tp[j] > tp[j - 1]) { pos += f; } else if (tp[j] < tp[j - 1]) { neg += f; } } o[i] = neg ? 100 - 100 / (1 + pos / neg) : (pos ? 100 : 50); } return o; }
  function wr(B, p) { const H = hh(B, p); const L = ll(B, p); return B.map((b, i) => (H[i] == null ? null : H[i] === L[i] ? -50 : -100 * (H[i] - b.c) / (H[i] - L[i]))); }
  function stoch(B, p) { const H = hh(B, p); const L = ll(B, p); return B.map((b, i) => (H[i] == null ? null : H[i] === L[i] ? 50 : 100 * (b.c - L[i]) / (H[i] - L[i]))); }
  function atr(B, p) { const tr = B.map((b, i) => (i ? Math.max(b.h - b.l, Math.abs(b.h - B[i - 1].c), Math.abs(b.l - B[i - 1].c)) : b.h - b.l)); const o = nul(B.length); let a = null; for (let i = 0; i < B.length; i++) { if (i < p) { a = (a || 0) + tr[i] / p; if (i === p - 1) { o[i] = a; } } else { a = (a * (p - 1) + tr[i]) / p; o[i] = a; } } return o; }
  function cci(B, p) { const tp = B.map((b) => (b.h + b.l + b.c) / 3); const m = sma(tp, p); return tp.map((x, i) => { if (m[i] == null) { return null; } let d = 0; for (let j = i - p + 1; j <= i; j++) { d += Math.abs(tp[j] - m[i]); } d /= p; return d ? (x - m[i]) / (0.015 * d) : 0; }); }
  function psar(B, step, max) {
    const o = nul(B.length); if (B.length < 3) { return o; }
    let up = B[1].c >= B[0].c; let af = step; let ep = up ? B[0].h : B[0].l; let sar = up ? B[0].l : B[0].h;
    for (let i = 1; i < B.length; i++) {
      sar += af * (ep - sar);
      if (up) { sar = Math.min(sar, B[i - 1].l, i > 1 ? B[i - 2].l : B[i - 1].l); if (B[i].l < sar) { up = false; sar = ep; ep = B[i].l; af = step; } else if (B[i].h > ep) { ep = B[i].h; af = Math.min(max, af + step); } }
      else { sar = Math.max(sar, B[i - 1].h, i > 1 ? B[i - 2].h : B[i - 1].h); if (B[i].h > sar) { up = true; sar = ep; ep = B[i].h; af = step; } else if (B[i].l < ep) { ep = B[i].l; af = Math.min(max, af + step); } }
      o[i] = sar;
    }
    return o;
  }
  // swing points: a high / low is confirmed when price turns by pct %
  function zig(B, pct) {
    const th = pct / 100; const P = []; if (B.length < 2) { return P; }
    let dir = 0; let hi = { i: 0, p: B[0].h }; let lo = { i: 0, p: B[0].l };
    for (let i = 1; i < B.length; i++) {
      const b = B[i];
      if (dir === 0) {
        if (b.h > hi.p) { hi = { i, p: b.h }; } if (b.l < lo.p) { lo = { i, p: b.l }; }
        if (hi.p >= lo.p * (1 + th)) { if (lo.i < hi.i) { P.push({ i: lo.i, p: lo.p, k: 'L' }); dir = 1; } else { P.push({ i: hi.i, p: hi.p, k: 'H' }); dir = -1; } }
      } else if (dir === 1) {
        if (b.h >= hi.p) { hi = { i, p: b.h }; } else if (b.l <= hi.p * (1 - th)) { P.push({ i: hi.i, p: hi.p, k: 'H' }); dir = -1; lo = { i, p: b.l }; }
      } else if (b.l <= lo.p) { lo = { i, p: b.l }; } else if (b.h >= lo.p * (1 + th)) { P.push({ i: lo.i, p: lo.p, k: 'L' }); dir = 1; hi = { i, p: b.h }; }
    }
    if (dir === 1) { P.push({ i: hi.i, p: hi.p, k: 'H', open: true }); } else if (dir === -1) { P.push({ i: lo.i, p: lo.p, k: 'L', open: true }); }
    return P;
  }
  function calc(id, B, p) {
    const c = B.map((b) => b.c);
    if (id === 'sma' || id === 'sma2') { return [sma(c, p)]; }
    if (id === 'ema') { return [ema(c, p)]; }
    if (id === 'wma') { return [wma(c, p)]; }
    if (id === 'bb') { const m = sma(c, p); const s = sd(c, p, m); return [m, m.map((x, i) => (x == null ? null : x + 2 * s[i])), m.map((x, i) => (x == null ? null : x - 2 * s[i]))]; }
    if (id === 'env') { const m = sma(c, p); return [m, m.map((x) => (x == null ? null : x * 1.02)), m.map((x) => (x == null ? null : x * 0.98))]; }
    if (id === 'kc') { const m = ema(c, p); const a = atr(B, p); return [m, m.map((x, i) => (x == null || a[i] == null ? null : x + 1.5 * a[i])), m.map((x, i) => (x == null || a[i] == null ? null : x - 1.5 * a[i]))]; }
    if (id === 'dc') { const H = hh(B, p); const L = ll(B, p); return [H.map((x, i) => (x == null ? null : (x + L[i]) / 2)), H, L]; }
    if (id === 'psar') { return [psar(B, 0.02, 0.2)]; }
    if (id === 'rsi') { return [rsi(c, p)]; }
    if (id === 'mfi') { return [mfi(B, p)]; }
    if (id === 'wr') { return [wr(B, p)]; }
    if (id === 'stoch') { const k = stoch(B, p); return [k, sma(k.map((x) => (x == null ? 0 : x)), 3).map((x, i) => (k[i] == null || i < p + 1 ? null : x))]; }
    if (id === 'atr') { return [atr(B, p)]; }
    if (id === 'mom') { return [c.map((x, i) => (i < p ? null : x - c[i - p]))]; }
    if (id === 'roc') { return [c.map((x, i) => (i < p || !c[i - p] ? null : (x / c[i - p] - 1) * 100))]; }
    if (id === 'cci') { return [cci(B, p)]; }
    if (id === 'bbp') { const m = sma(c, p); const s = sd(c, p, m); return [c.map((x, i) => (m[i] == null || !s[i] ? null : (x - (m[i] - 2 * s[i])) / (4 * s[i])))]; }
    if (id === 'macd') { const f = ema(c, p); const s = ema(c, Math.round(p * 26 / 12)); const m = f.map((x, i) => (x == null || s[i] == null ? null : x - s[i])); const firstI = m.findIndex((x) => x != null); const sig = nul(m.length); if (firstI >= 0) { const e = ema(m.slice(firstI), 9); e.forEach((x, i) => { sig[firstI + i] = x; }); } return [m, sig, m.map((x, i) => (x == null || sig[i] == null ? null : x - sig[i]))]; }
    return [];
  }
  // the rest of the Pro Chart list: PRO Script code from the catalog, run by the Formula engine
  const CAT = () => STS.chartCatalog || {};
  const engine = () => { const V = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!V || !V.formula || !V.formula.cls) { return null; } return V.formula.inst || (V.formula.inst = new V.formula.cls()); };
  const PARSED = {};
  // 2.4.9: an indicator that takes longer than 0.4 s once is not worked out again in this session (it is noted in the log)
  const SLOW = {};
  function catRun(id, B) {
    const code = CAT()[id]; const F = engine(); if (!code || !F || SLOW[id]) { return null; }
    const t0 = performance.now();
    try {
      let P = PARSED[id]; if (!P) { P = PARSED[id] = F.parse(code); }
      if (!P || !P.prog || (P.errors || []).length) { return null; }
      const R = F.run(P.prog, B.map((b, i) => [i, 0, b.o, b.h, b.l, b.c, b.t, b.v]));
      const ms = performance.now() - t0; if (ms > 400) { SLOW[id] = ms; if (window.__stsTrail) { window.__stsTrail('slow indicator ' + id + ' ' + Math.round(ms) + ' ms · switched off for this session'); } try { const D = window.__STS_DESKTOP; if (D && D.apiBase) { fetch(D.apiBase + '/__log', { method: 'POST', headers: { 'Content-Type': 'text/plain', 'X-STS': '1' }, body: 'slow indicator ' + id + ' took ' + Math.round(ms) + ' ms on ' + B.length + ' bars · not worked out again in this session' }).catch(() => {}); } } catch (e2) { /* ignore */ } }
      const plots = (R.plots || []).filter((pl) => pl && Array.isArray(pl.v)).map((pl) => ({ label: pl.label || '', v: pl.v.map((x) => (x == null || !isFinite(x) ? null : +x)) }));
      if (!plots.length) { return null; }
      // on the price chart when the values sit in the price range, otherwise in a pane of its own
      const cl = B.slice(-120).map((b) => b.c).sort((a, b) => a - b); const mc = cl[cl.length >> 1] || 1;
      const vv = plots[0].v.slice(-120).filter((x) => x != null).map(Math.abs).sort((a, b) => a - b); const mv = vv[vv.length >> 1];
      plots.overlay = mv != null && mv > mc * 0.6 && mv < mc * 1.6;
      return plots;
    } catch (e) { return null; }
  }

  // ---------- pattern recognition ----------
  const body = (b) => Math.abs(b.c - b.o); const rngB = (b) => b.h - b.l; const upW = (b) => b.h - Math.max(b.o, b.c); const loW = (b) => Math.min(b.o, b.c) - b.l;
  const bull = (b) => b.c > b.o; const bear = (b) => b.c < b.o;
  function candles(B) {
    const out = [];
    for (let i = 2; i < B.length; i++) {
      const b = B[i]; const p = B[i - 1]; const q = B[i - 2]; const r = rngB(b); if (!(r > 0)) { continue; }
      let ab = 0; let n = 0; for (let j = Math.max(0, i - 10); j < i; j++) { ab += body(B[j]); n++; } ab = n ? ab / n : body(b);
      let ref = 0; let m = 0; for (let j = Math.max(0, i - 6); j <= i - 2; j++) { ref += B[j].c; m++; } ref = m ? ref / m : p.c;
      const upT = p.c > ref; const dnT = p.c < ref; const f = [];
      const add = (code, name, bias) => f.push({ i, code, name, bias });
      // three-bar patterns
      if (bear(q) && body(q) > ab && body(p) < ab * 0.5 && Math.max(p.o, p.c) <= q.c + ab * 0.1 && bull(b) && b.c > (q.o + q.c) / 2) { add('MS', 'Morning star', 'bull'); }
      if (bull(q) && body(q) > ab && body(p) < ab * 0.5 && Math.min(p.o, p.c) >= q.c - ab * 0.1 && bear(b) && b.c < (q.o + q.c) / 2) { add('ES', 'Evening star', 'bear'); }
      if (bull(q) && bull(p) && bull(b) && p.c > q.c && b.c > p.c && p.o > q.o && p.o < q.c && b.o > p.o && b.o < p.c && body(q) > ab * 0.6 && body(p) > ab * 0.6 && body(b) > ab * 0.6 && upW(b) < body(b) * 0.5) { add('3W', 'Three white soldiers', 'bull'); }
      if (bear(q) && bear(p) && bear(b) && p.c < q.c && b.c < p.c && p.o < q.o && p.o > q.c && b.o < p.o && b.o > p.c && body(q) > ab * 0.6 && body(p) > ab * 0.6 && body(b) > ab * 0.6 && loW(b) < body(b) * 0.5) { add('3B', 'Three black crows', 'bear'); }
      // two-bar patterns
      if (bear(p) && bull(b) && b.c >= p.o && b.o <= p.c && body(b) > body(p)) { add('BE', 'Bullish engulfing', 'bull'); }
      if (bull(p) && bear(b) && b.o >= p.c && b.c <= p.o && body(b) > body(p)) { add('SE', 'Bearish engulfing', 'bear'); }
      if (bear(p) && body(p) > ab && bull(b) && b.o > p.c && b.c < p.o && body(b) < body(p) * 0.6) { add('BH', 'Bullish harami', 'bull'); }
      if (bull(p) && body(p) > ab && bear(b) && b.o < p.c && b.c > p.o && body(b) < body(p) * 0.6) { add('SH', 'Bearish harami', 'bear'); }
      if (bear(p) && body(p) > ab * 0.8 && bull(b) && b.o < p.c && b.c > (p.o + p.c) / 2 && b.c < p.o) { add('PL', 'Piercing line', 'bull'); }
      if (bull(p) && body(p) > ab * 0.8 && bear(b) && b.o > p.c && b.c < (p.o + p.c) / 2 && b.c > p.o) { add('DC', 'Dark cloud cover', 'bear'); }
      // one-bar patterns
      if (!f.length) {
        if (body(b) <= 0.08 * r) { add('D', 'Doji', 'neutral'); }
        else if (loW(b) >= 2 * body(b) && upW(b) <= Math.max(body(b) * 0.4, r * 0.1)) { if (dnT) { add('H', 'Hammer', 'bull'); } else if (upT) { add('HM', 'Hanging man', 'bear'); } }
        else if (upW(b) >= 2 * body(b) && loW(b) <= Math.max(body(b) * 0.4, r * 0.1)) { if (dnT) { add('IH', 'Inverted hammer', 'bull'); } else if (upT) { add('SS', 'Shooting star', 'bear'); } }
        else if (body(b) >= 0.95 * r && body(b) > ab * 1.3) { add('M', bull(b) ? 'Bullish marubozu' : 'Bearish marubozu', bull(b) ? 'bull' : 'bear'); }
      }
      f.slice(0, 2).forEach((x) => out.push(x));
    }
    return out;
  }
  const near = (a, b, t) => Math.abs(a - b) / ((Math.abs(a) + Math.abs(b)) / 2 || 1) <= t;
  function chartPats(B, P, sens) {
    const out = []; const tol = Math.max(0.012, sens / 100 * 0.5); const lastI = B.length - 1;
    const closeAfter = (i, fn) => { for (let j = i + 1; j <= lastI; j++) { if (fn(B[j].c, j)) { return j; } } return -1; };
    const used = new Set(); const take = (idx) => idx.some((k) => used.has(k)) ? false : (idx.forEach((k) => used.add(k)), true);
    for (let k = P.length - 1; k >= 4; k--) {
      const [a, b, c, d, e] = [P[k - 4], P[k - 3], P[k - 2], P[k - 1], P[k]];
      // head and shoulders (tops: H L H L H) and inverse
      if (a.k === 'H' && c.p > a.p * (1 + tol) && c.p > e.p * (1 + tol) && near(a.p, e.p, tol * 2.5) && take([k - 4, k - 3, k - 2, k - 1, k])) {
        const nk = (i) => b.p + (d.p - b.p) * (i - b.i) / ((d.i - b.i) || 1); const cf = closeAfter(e.i, (cl, j) => cl < nk(j));
        out.push({ type: 'hs', name: 'Head and shoulders', bias: 'bear', pts: [a, b, c, d, e], neck: [b, d], from: a.i, to: e.i, status: cf >= 0 ? 'confirmed' : 'forming', target: nk(e.i) - (c.p - nk(c.i)) }); continue;
      }
      if (a.k === 'L' && c.p < a.p * (1 - tol) && c.p < e.p * (1 - tol) && near(a.p, e.p, tol * 2.5) && take([k - 4, k - 3, k - 2, k - 1, k])) {
        const nk = (i) => b.p + (d.p - b.p) * (i - b.i) / ((d.i - b.i) || 1); const cf = closeAfter(e.i, (cl, j) => cl > nk(j));
        out.push({ type: 'ihs', name: 'Inverse head and shoulders', bias: 'bull', pts: [a, b, c, d, e], neck: [b, d], from: a.i, to: e.i, status: cf >= 0 ? 'confirmed' : 'forming', target: nk(e.i) + (nk(c.i) - c.p) }); continue;
      }
      // triple tops / bottoms
      if (near(a.p, c.p, tol) && near(c.p, e.p, tol) && near(a.p, e.p, tol) && take([k - 4, k - 3, k - 2, k - 1, k])) {
        const top = a.k === 'H'; const neck = top ? Math.min(b.p, d.p) : Math.max(b.p, d.p); const cf = closeAfter(e.i, (cl) => (top ? cl < neck : cl > neck));
        out.push({ type: top ? 't3' : 'b3', name: top ? 'Triple top' : 'Triple bottom', bias: top ? 'bear' : 'bull', pts: [a, b, c, d, e], level: neck, from: a.i, to: e.i, status: cf >= 0 ? 'confirmed' : 'forming', target: top ? neck - ((a.p + c.p + e.p) / 3 - neck) : neck + (neck - (a.p + c.p + e.p) / 3) }); continue;
      }
    }
    for (let k = P.length - 1; k >= 2; k--) {
      const [a, b, c] = [P[k - 2], P[k - 1], P[k]];
      if (near(a.p, c.p, tol) && take([k - 2, k - 1, k])) {
        const top = a.k === 'H'; const neck = b.p; const cf = closeAfter(c.i, (cl) => (top ? cl < neck : cl > neck)); const avg = (a.p + c.p) / 2;
        out.push({ type: top ? 'dt' : 'db', name: top ? 'Double top' : 'Double bottom', bias: top ? 'bear' : 'bull', pts: [a, b, c], level: neck, from: a.i, to: c.i, status: cf >= 0 ? 'confirmed' : 'forming', target: top ? neck - (avg - neck) : neck + (neck - avg) });
      }
    }
    // the current formation: triangles, wedges, rectangle (last two highs and two lows)
    const H = P.filter((x) => x.k === 'H').slice(-2); const L = P.filter((x) => x.k === 'L').slice(-2);
    if (H.length === 2 && L.length === 2 && Math.min(H[0].i, L[0].i) > lastI - 160) {
      const sH = (H[1].p - H[0].p) / ((H[1].i - H[0].i) || 1); const sL = (L[1].p - L[0].p) / ((L[1].i - L[0].i) || 1);
      const fH = near(H[0].p, H[1].p, tol); const fL = near(L[0].p, L[1].p, tol); let t = null;
      if (fH && fL) { t = ['rect', 'Rectangle', 'neutral']; }
      else if (fH && sL > 0) { t = ['asc', 'Ascending triangle', 'bull']; }
      else if (fL && sH < 0) { t = ['desc', 'Descending triangle', 'bear']; }
      else if (sH < 0 && sL > 0) { t = ['sym', 'Symmetrical triangle', 'neutral']; }
      else if (sH > 0 && sL > 0 && sL > sH) { t = ['rw', 'Rising wedge', 'bear']; }
      else if (sH < 0 && sL < 0 && sH < sL) { t = ['fw', 'Falling wedge', 'bull']; }
      if (t) { out.push({ type: t[0], name: t[1], bias: t[2], lines: [[H[0], H[1]], [L[0], L[1]]], from: Math.min(H[0].i, L[0].i), to: lastI, status: 'forming' }); }
    }
    return out.sort((x, y) => x.to - y.to);
  }
  function srLevels(B, P, last) {
    const tol = 0.012; const cl = [];
    P.filter((x) => !x.open).forEach((x) => { const c = cl.find((q) => Math.abs(q.p - x.p) / q.p <= tol); if (c) { c.p = (c.p * c.n + x.p) / (c.n + 1); c.n++; c.i = Math.max(c.i, x.i); c.from = Math.min(c.from, x.i); } else { cl.push({ p: x.p, n: 1, i: x.i, from: x.i }); } });
    const good = cl.filter((q) => q.n >= 2);
    const above = good.filter((q) => q.p >= last).sort((a, b) => a.p - b.p).slice(0, 3); const below = good.filter((q) => q.p < last).sort((a, b) => b.p - a.p).slice(0, 3);
    return above.map((q) => Object.assign(q, { kind: 'R' })).concat(below.map((q) => Object.assign(q, { kind: 'S' })));
  }
  function trendLines(P) {
    const out = []; const H = P.filter((x) => x.k === 'H' && !x.open).slice(-2); const L = P.filter((x) => x.k === 'L' && !x.open).slice(-2);
    if (L.length === 2 && L[1].p > L[0].p) { out.push({ a: L[0], b: L[1], kind: 'support' }); }
    if (H.length === 2 && H[1].p < H[0].p) { out.push({ a: H[0], b: H[1], kind: 'resistance' }); }
    return out;
  }
  function autoFib(B) {
    const n = Math.min(B.length, 150); const s = B.length - n; let hi = s; let lo = s;
    for (let i = s; i < B.length; i++) { if (B[i].h > B[hi].h) { hi = i; } if (B[i].l < B[lo].l) { lo = i; } }
    if (hi === lo) { return null; }
    return lo < hi ? { up: true, a: { i: lo, p: B[lo].l }, b: { i: hi, p: B[hi].h } } : { up: false, a: { i: hi, p: B[hi].h }, b: { i: lo, p: B[lo].l } };
  }
  function elliott(P) {
    for (let k = P.length - 1; k >= 5; k--) {
      const w = P.slice(k - 5, k + 1); const s = w[0].k === 'L' ? 1 : -1; const v = w.map((x) => x.p * s);
      const w1 = v[1] - v[0]; const w3 = v[3] - v[2]; const w5 = v[5] - v[4];
      if (v[2] > v[0] && v[3] > v[1] && v[4] > v[1] && v[5] > v[3] && !(w3 < w1 && w3 < w5)) { return { kind: 'impulse', pts: w, labels: ['0', '1', '2', '3', '4', '5'], bias: s > 0 ? 'bull' : 'bear' }; }
      if (k === P.length - 1 || k === P.length - 2) { /* keep looking further back for an impulse */ }
    }
    if (P.length >= 4) {
      const w = P.slice(-4); const A = Math.abs(w[1].p - w[0].p); const Bm = Math.abs(w[2].p - w[1].p); const Cm = Math.abs(w[3].p - w[2].p);
      if (A && Bm / A >= 0.382 && Bm / A <= 0.886 && Cm / A >= 0.618 && Cm / A <= 1.618) { return { kind: 'abc', pts: w, labels: ['', 'A', 'B', 'C'], bias: w[3].k === 'L' ? 'bull' : 'bear' }; }
    }
    return null;
  }
  const HMD = {
    gartley: { name: 'Gartley', ab: [0.58, 0.66], bc: [0.382, 0.886], cd: [1.13, 1.618], ad: [0.75, 0.82] },
    bat: { name: 'Bat', ab: [0.382, 0.5], bc: [0.382, 0.886], cd: [1.618, 2.618], ad: [0.85, 0.92] },
    butterfly: { name: 'Butterfly', ab: [0.75, 0.82], bc: [0.382, 0.886], cd: [1.618, 2.618], ad: [1.24, 1.66] },
    crab: { name: 'Crab', ab: [0.382, 0.618], bc: [0.382, 0.886], cd: [2.24, 3.618], ad: [1.55, 1.68] },
    shark: { name: 'Shark', ab: [0.382, 0.886], bc: [1.13, 1.618], cd: [1.618, 2.24], ad: [0.886, 1.13] },
    cypher: { name: 'Cypher', ab: [0.382, 0.618], xc: [1.13, 1.414], dc: [0.75, 0.82] },
  };
  const inR = (x, r, t) => x >= r[0] * (1 - (t || 0.04)) && x <= r[1] * (1 + (t || 0.04));
  function hmRatios(X, A, B2, C2, D) { const XA = Math.abs(A.p - X.p) || 1e-9; const AB = Math.abs(B2.p - A.p) || 1e-9; const BC = Math.abs(C2.p - B2.p) || 1e-9; const CD = Math.abs(D.p - C2.p); return { ab: AB / XA, bc: BC / AB, cd: CD / BC, ad: Math.abs(D.p - A.p) / XA, xc: Math.abs(C2.p - X.p) / XA, dc: CD / (Math.abs(C2.p - X.p) || 1e-9) }; }
  function hmMatch(r) { for (const k of Object.keys(HMD)) { const d = HMD[k]; if (k === 'cypher' ? inR(r.ab, d.ab) && inR(r.xc, d.xc) && inR(r.dc, d.dc) : inR(r.ab, d.ab) && inR(r.bc, d.bc) && inR(r.cd, d.cd) && inR(r.ad, d.ad)) { return k; } } return null; }
  function harmonics(P, only) {
    const out = []; let lastTo = -1;
    for (let k = 4; k < P.length; k++) {
      const [X, A, B2, C2, D] = P.slice(k - 4, k + 1); const r = hmRatios(X, A, B2, C2, D); const m = hmMatch(r);
      if (m && (only === 'all' || only === m) && X.i > lastTo) { out.push({ kind: m, name: HMD[m].name, pts: [X, A, B2, C2, D], r, bias: D.k === 'L' ? 'bull' : 'bear', from: X.i, to: D.i }); lastTo = D.i - 1; }
    }
    return out.slice(-3);
  }
  function analyze(B, S) {
    const pat = S.pat; const P = zig(B, pat.sens || 3); const last = B.length ? B[B.length - 1].c : 0;
    return { P, candles: pat.candles ? candles(B) : [], chart: pat.chart ? chartPats(B, P, pat.sens || 3) : [], sr: pat.sr ? srLevels(B, P, last) : [], tl: pat.trend ? trendLines(P) : [],
      fib: pat.fib ? autoFib(B) : null, ew: pat.ew ? elliott(P) : null, hm: pat.hm ? harmonics(P, pat.hmOnly || 'all') : [] };
  }

  // ---------- data ----------
  function demoBars(sym, n) {
    const rows = ((window.__stsFeed || {}).rows || []); const r = rows.find((x) => x && String(x[0]) === sym);
    const last = r && Number(r[3]) > 0 ? Number(r[3]) : 50; let seed = 0; for (const ch of sym) { seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; }
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const out = []; let c = last; const day = 864e5; const now = Date.now();
    for (let i = 0; i < n; i++) { const o = c; c = o * (1 + (rnd() - 0.5) * 0.03); out.unshift({ o: c, h: Math.max(o, c) * (1 + rnd() * 0.008), l: Math.min(o, c) * (1 - rnd() * 0.008), c: o, v: Math.round(2e5 + rnd() * 2e6), t: new Date(now - i * day).toISOString().slice(0, 10) }); }
    const k = last / out[out.length - 1].c; out.forEach((b) => { b.o *= k; b.h *= k; b.l *= k; b.c *= k; });
    return out;
  }
  // 2.4.9: every bar has a finite, positive open, high, low and close (a missing one is the close), the high is the highest and the
  // low the lowest of them, the volume is a number, and no more than 3000 bars are kept (the chart draws a few hundred)
  function cleanBars(list) {
    const out = []; const src = Array.isArray(list) ? list : [];
    for (let i = Math.max(0, src.length - 3000); i < src.length; i++) {
      const b = src[i]; if (!b) { continue; } const c = +b[5]; if (!(c > 0) || !isFinite(c)) { continue; }
      let o = +b[2]; let h = +b[3]; let l = +b[4]; if (!(o > 0) || !isFinite(o)) { o = c; } if (!(h > 0) || !isFinite(h)) { h = Math.max(o, c); } if (!(l > 0) || !isFinite(l)) { l = Math.min(o, c); }
      const v = +b[7];
      out.push({ t: String(b[6] || b[0] || ''), o: o, h: Math.max(h, o, c), l: Math.min(l, o, c), c: c, v: v > 0 && isFinite(v) ? v : 0 });
    }
    return out;
  }
  function series(sym, iv) {
    let s = null; const done = STEP('chart data', sym + ' ' + iv); try { s = window.__stsChartSeries ? window.__stsChartSeries(sym, iv, '') : null; } catch (e) { s = null; } finally { done(); }
    if (s && s.live && s.bars && s.bars.length && String(s.sym).toUpperCase() === sym) {
      return { live: true, iv: s.iv || iv, src: s.src || '', name: s.name || sym, bars: cleanBars(s.bars) };
    }
    return { live: false, iv: iv, src: s && s.src ? s.src : 'DEMO', name: sym, bars: demoBars(sym, 220), demo: true };
  }
  const fmtP = (v) => (v == null || !isFinite(v) ? '—' : Math.abs(v) >= 1000 ? v.toFixed(1) : v.toFixed(2));
  const fmtV = (v) => { const a = Math.abs(v); return a >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : a >= 1e3 ? (v / 1e3).toFixed(1) + 'K' : String(Math.round(v)); };
  const niceStep = (span, n) => { const raw = span / Math.max(1, n); const p = Math.pow(10, Math.floor(Math.log10(raw))); const m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; };

  function css() {
    if (document.getElementById('sts-smart-css')) { return; }
    const st = document.createElement('style'); st.id = 'sts-smart-css';
    st.textContent = [
      '.ssc{position:absolute;inset:0;display:flex;flex-direction:column;color-scheme:' + C.scheme + ';background:' + C.bg + ';color:' + C.ink + ';font:500 13px var(--num,ui-monospace,monospace);user-select:none}',
      '.ssc-row{display:flex;align-items:center;gap:8px;padding:6px 10px;flex:none;overflow-x:auto;scrollbar-width:thin}',
      '.ssc-row::-webkit-scrollbar{height:4px}',
      '.ssc-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:40px;height:34px;padding:0 12px;border:1px solid ' + C.line + ';border-radius:9px;background:' + C.panel + ';color:' + C.ink + ';font:600 14px var(--num,ui-monospace,monospace);cursor:pointer;flex:none}',
      '.ssc-b:hover{border-color:' + C.bdHover + '}.ssc-b.on{background:' + C.acc + ';border-color:' + C.acc + ';color:' + C.onAcc + '}',
      '.ssc-b.sm{height:32px;min-width:36px;padding:0 10px}.ssc-sep{width:1px;height:24px;background:' + C.line + ';flex:none}',
      '.ssc-cv{position:relative;flex:1;min-height:120px;overflow:hidden}.ssc-cv canvas{position:absolute;left:0;top:0;cursor:crosshair}',
      '.ssc-pbtn{position:absolute;width:26px;height:24px;border:0;border-radius:6px;background:' + C.hover + ';color:' + C.mute + ';cursor:pointer;font:600 13px sans-serif}.ssc-pbtn:hover{color:' + C.ink + '}',
      '.ssc-pop{position:fixed;z-index:2147480000;min-width:240px;max-width:380px;max-height:64vh;overflow:auto;padding:6px;border:1px solid ' + C.line + ';border-radius:10px;background:' + C.panel + ';color:' + C.ink + ';box-shadow:0 10px 30px ' + C.shadow + ';font:500 13px var(--sans,system-ui)}',
      '.ssc-pop label{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:6px;cursor:pointer}.ssc-pop label:hover{background:' + C.hover + '}',
      '.ssc-pop input[type=number]{width:64px;margin-inline-start:auto;padding:3px 6px;border:1px solid ' + C.line + ';border-radius:6px;background:' + C.bg + ';color:' + C.ink + '}',
      '.ssc-pop input[type=search]{width:100%;box-sizing:border-box;margin:2px 0 6px;padding:7px 10px;border:1px solid ' + C.line + ';border-radius:8px;background:' + C.bg + ';color:' + C.ink + ';font:inherit}',
      '.ssc-pop h4{margin:8px 8px 4px;font:700 11px var(--sans,system-ui);letter-spacing:.04em;color:' + C.mute + ';text-transform:uppercase;cursor:pointer}.ssc-pop h4 span{float:inline-end}',
      '.ssc-pop .ssc-x{margin-inline-start:auto;border:0;background:transparent;color:' + C.mute + ';cursor:pointer;font:600 14px sans-serif;padding:0 4px}.ssc-pop .ssc-x:hover{color:' + C.ink + '}',
      '.ssc-pop .ssc-tag{margin-inline-start:auto;font:600 10px var(--sans,system-ui);color:' + C.mute + ';border:1px solid ' + C.line + ';border-radius:4px;padding:0 4px}',
      '.ssc-pop .ssc-chips{display:flex;gap:4px;padding:4px 8px}.ssc-pop .ssc-chips button{flex:1;height:26px;border:1px solid ' + C.line + ';border-radius:6px;background:' + C.bg + ';color:' + C.ink + ';cursor:pointer;font:600 12px var(--num,monospace)}.ssc-pop .ssc-chips button.on{background:' + C.acc + ';color:' + C.onAcc + ';border-color:' + C.acc + '}',
      '.ssc-pop .ssc-li{display:flex;gap:8px;align-items:baseline;padding:5px 8px;border-radius:6px;cursor:pointer}.ssc-pop .ssc-li:hover{background:' + C.hover + '}.ssc-pop .ssc-li small{margin-inline-start:auto;color:' + C.mute + '}',
      '.ssc-note{position:absolute;right:74px;top:8px;padding:2px 8px;border-radius:6px;background:rgba(224,138,0,.18);color:#f0b44c;font:600 11px var(--sans,system-ui);pointer-events:none}',
    ].join('\n');
    document.head.appendChild(st);
  }
  STS.i18n && STS.i18n.add && STS.i18n.add({
    'Smart chart': 'الرسم البياني الذكي', 'Pro Chart window (all tools)': 'نافذة الرسم البياني الاحترافي (كل الأدوات)', 'Open in Pro Chart (all tools)': 'فتح في الرسم البياني الاحترافي (كل الأدوات)', 'Full Pro Chart screen': 'شاشة الرسم البياني الكاملة',
    'Chart type: candles, bars, line, area': 'نوع الرسم: شموع، أعمدة، خط، مساحة', 'Drawing tools': 'أدوات الرسم', 'Show / hide drawings': 'إظهار / إخفاء الرسومات', 'Price alert at the last price': 'تنبيه سعري عند آخر سعر',
    'Reset the view': 'إعادة ضبط العرض', 'Remove all drawings of': 'إزالة جميع رسومات', 'DEMO DATA · sign in to DFN for live charts': 'بيانات تجريبية · سجّل الدخول إلى DFN للرسوم المباشرة',
    'Indicators': 'المؤشرات', 'Search indicators': 'ابحث في المؤشرات', 'Active': 'المفعّلة', 'Patterns': 'الأنماط', 'Pattern recognition': 'التعرف على الأنماط', 'Candlestick patterns': 'أنماط الشموع',
    'Chart patterns': 'أنماط الرسم البياني', 'Support and resistance': 'الدعم والمقاومة', 'Trend lines': 'خطوط الاتجاه', 'Auto Fibonacci': 'فيبوناتشي تلقائي', 'Elliott waves': 'موجات إليوت',
    'Harmonic patterns': 'الأنماط التوافقية', 'Sensitivity': 'الحساسية', 'Found on this chart': 'ما وُجد في هذا الرسم', 'Nothing found with these settings.': 'لم يُعثر على شيء بهذه الإعدادات.',
    'confirmed': 'مؤكد', 'forming': 'قيد التكوين', 'Fibonacci levels': 'مستويات فيبوناتشي', 'Extend left': 'تمديد لليسار', 'Extend right': 'تمديد لليمين', 'Reverse': 'عكس', 'Prices on the levels': 'الأسعار على المستويات',
    'Delete drawing': 'حذف الرسم', 'Colour': 'اللون', 'Drawing tool': 'أداة رسم', 'Opens its window': 'يفتح نافذته', 'Pattern layer': 'طبقة أنماط', 'Period': 'الفترة', 'Remove': 'إزالة', 'Settings': 'الإعدادات',
    'Trend line': 'خط اتجاه', 'Ray': 'شعاع', 'Extended line': 'خط ممتد', 'Horizontal line': 'خط أفقي', 'Horizontal ray': 'شعاع أفقي', 'Vertical line': 'خط عمودي', 'Cross line': 'خط متقاطع', 'Parallel channel': 'قناة متوازية',
    'Rectangle': 'مستطيل', 'Ellipse': 'قطع ناقص', 'Fibonacci retracement': 'تصحيح فيبوناتشي', 'Trend-based Fibonacci extension': 'امتداد فيبوناتشي حسب الاتجاه', 'Fibonacci channel': 'قناة فيبوناتشي',
    'Fibonacci time zones': 'المناطق الزمنية لفيبوناتشي', 'Fibonacci fan': 'مروحة فيبوناتشي', 'Fibonacci arcs': 'أقواس فيبوناتشي', 'Gann fan': 'مروحة جان', 'Gann box': 'صندوق جان', 'Andrews pitchfork': 'شوكة أندروز',
    'XABCD harmonic pattern': 'نمط XABCD التوافقي', 'Wolfe wave': 'موجة وولف', 'Long position': 'مركز شراء', 'Short position': 'مركز بيع', 'Text': 'نص', 'Arrow': 'سهم', 'Price range': 'نطاق السعر', 'Date and price range': 'نطاق التاريخ والسعر',
    'Doji': 'دوجي', 'Hammer': 'المطرقة', 'Hanging man': 'الرجل المشنوق', 'Inverted hammer': 'المطرقة المقلوبة', 'Shooting star': 'الشهاب', 'Bullish engulfing': 'الابتلاع الشرائي', 'Bearish engulfing': 'الابتلاع البيعي',
    'Bullish harami': 'هارامي شرائي', 'Bearish harami': 'هارامي بيعي', 'Piercing line': 'الخط الثاقب', 'Dark cloud cover': 'غطاء السحابة الداكنة', 'Morning star': 'نجمة الصباح', 'Evening star': 'نجمة المساء',
    'Three white soldiers': 'الجنود الثلاثة البيض', 'Three black crows': 'الغربان الثلاثة السود', 'Bullish marubozu': 'ماروبوزو شرائي', 'Bearish marubozu': 'ماروبوزو بيعي',
    'Head and shoulders': 'الرأس والكتفين', 'Inverse head and shoulders': 'الرأس والكتفين المقلوب', 'Double top': 'القمة المزدوجة', 'Double bottom': 'القاع المزدوج', 'Triple top': 'القمة الثلاثية', 'Triple bottom': 'القاع الثلاثي',
    'Ascending triangle': 'المثلث الصاعد', 'Descending triangle': 'المثلث الهابط', 'Symmetrical triangle': 'المثلث المتماثل', 'Rising wedge': 'الوتد الصاعد', 'Falling wedge': 'الوتد الهابط',
    'Support': 'دعم', 'Resistance': 'مقاومة', 'Target': 'الهدف', 'Stop': 'الإيقاف', 'Neckline': 'خط العنق', 'Impulse wave': 'موجة دافعة', 'Correction': 'تصحيح', 'bars': 'شمعة',
  });

  // 2.4.8: crash guard. A step is a piece of work that could stop the window: while it runs its name is kept, so a window that
  // dies in it is found at the next start and that part is switched off (see 98-health.js). Safe mode starts plain.
  const STEP = (k, d) => (window.__stsStep ? window.__stsStep(k, d) : () => {});
  const INTRA = (iv) => /^(1m|5m|15m|30m|1h|4h)$/.test(String(iv));
  const BANS = () => { const t = Date.now(); if (!BANS.c || t - BANS.t > 1000) { BANS.c = new Set(window.__stsGuard && window.__stsGuard.list ? window.__stsGuard.list() : []); BANS.t = t; } return BANS.c; };
  const ivAllowed = (iv) => !(INTRA(iv) && BANS().has('chart intraday'));
  function open(symIn, ivIn) {
    css();
    const sym = String(symIn || (STS.link && STS.link.get && STS.link.get('all')) || '1120').toUpperCase();
    window.__stsDoing = 'smart chart ' + sym + ' ' + (ivIn || '');   // 2.4.2: shown in the log if the page stops answering
    if (window.__stsTrail) { window.__stsTrail('smart chart ' + sym + ' ' + (ivIn || '')); }
    BANS.c = null;
    if (BANS().has('chart')) {   // 2.4.8: the window closed unexpectedly in this chart three times: the Pro Chart window instead
      try { STS.toast('The smart chart is switched off after unexpected closes · opening the Pro Chart window · Settings › Charts › Crash protection turns it back on', 'warning'); if (STS.floatChart) { STS.floatChart(sym, ivIn ? { iv: ivIn } : undefined); } } catch (err) { /* none */ }
      return null;
    }
    const PAT0 = { candles: true, chart: true, sr: true, trend: false, fib: false, ew: false, hm: false, hmOnly: 'all', sens: 3 };
    const S0 = Object.assign({ iv: '1D', type: 'candles', draw: false, vol: true, shown: true, inds: { sma: { on: true, p: 20 }, mfi: { on: true, p: 5 }, wr: { on: true, p: 5 } } }, STS.store.get(K, {}) || {});
    const S = Object.assign({}, S0, { iv: ivIn || S0.iv }); S.pat = Object.assign({}, PAT0, S0.pat || {}); S.inds = Object.assign({}, S0.inds || {}); S.gOpen = Object.assign({}, S0.gOpen || {});
    if (!ivAllowed(S.iv)) { S.iv = '1D'; try { STS.toast('Intraday smart charts are switched off after unexpected closes · showing the daily chart · Settings › Charts › Crash protection turns them back on', 'warning'); } catch (err) { /* none */ } }
    if (window.__stsSafe) { S.pat = { candles: false, chart: false, sr: false, trend: false, fib: false, ew: false, hm: false, hmOnly: 'all', sens: 3 }; S.inds = {}; S.shown = false; }   // safe mode: a plain chart
    const save = () => { const keep = Object.assign({}, S); delete keep.tool; STS.store.set(K, keep); };
    const DK = () => 'sts.smartChart.draw.' + sym;
    let drawings = STS.store.get(DK(), []) || [];
    const saveDrawings = () => STS.store.set(DK(), drawings);
    let data = series(sym, S.iv); let view = { n: 90, end: 0 }; let hover = -1; let mouse = null; let pending = null; let sel = -1;
    // results cached per data / settings (paint runs on every mouse move)
    let sig = ''; let memo = {}; let A = null;
    const dataSig = () => { const B = data.bars; const L = B[B.length - 1]; return B.length + '|' + (L ? L.t + ':' + L.o + ':' + L.h + ':' + L.l + ':' + L.c + ':' + L.v : ''); };
    const fresh = () => { const s = dataSig(); if (s !== sig) { sig = s; memo = {}; A = null; } };
    const ind = (k) => { fresh(); const key = k + '|' + ((S.inds[k] || {}).p || ''); if (!(key in memo)) { const done = STEP('chart indicator', k + ' ' + sym + ' ' + S.iv + ' ' + data.bars.length); try { memo[key] = IND[k] ? calc(k, data.bars, Math.max(2, Number((S.inds[k] || {}).p) || IND[k].p)) : catRun(k, data.bars); } finally { done(); } } return memo[key]; };
    const pats = () => { fresh(); if (!A) { const done = STEP('chart patterns', sym + ' ' + S.iv + ' ' + data.bars.length); try { A = analyze(data.bars, S); } finally { done(); } } return A; };
    const isCat = (k) => !IND[k] && !!CAT()[k];
    const activeInds = () => Object.keys(S.inds).filter((k) => S.inds[k] && S.inds[k].on && (IND[k] || isCat(k) || k === 'vprofile') && !BANS().has('chart indicator ' + k));
    const paneOf = (k) => (IND[k] ? IND[k].pane : k === 'vprofile' ? false : isCat(k) ? !((ind(k) || {}).overlay) : false);
    const catName = (k) => { let n = k; (STS.chartGroups || []).some((g) => (g[3] || []).some((it) => (it.id === k ? (n = AR() && it.ar ? it.ar : it.en, true) : false))); return n; };
    const indName = (k) => (IND[k] ? IND[k].name : k === 'vprofile' ? 'Volume profile' : catName(k));

    return STS.panel({ id: 'smart-chart-' + Date.now().toString(36), geoKey: 'smart-chart', title: 'Smart chart', w: Math.min(1180, window.innerWidth - 60), h: Math.min(700, window.innerHeight - 100), render(b, ctx) {
      if (b.__ssc) { return; } b.style.padding = '0'; b.style.position = 'relative';
      const setTitle = () => ctx.setTitle && ctx.setTitle(T('Smart chart') + ' · ' + sym + (data.name && data.name !== sym ? ' ' + data.name : ''));
      const root = document.createElement('div'); root.className = 'ssc'; b.__ssc = root; b.appendChild(root);
      const row1 = document.createElement('div'); row1.className = 'ssc-row';
      const row2 = document.createElement('div'); row2.className = 'ssc-row'; row2.style.paddingTop = '0';
      const row3 = document.createElement('div'); row3.className = 'ssc-row'; row3.style.paddingTop = '0';
      const cv = document.createElement('div'); cv.className = 'ssc-cv';
      const can = document.createElement('canvas'); cv.appendChild(can);
      const note = document.createElement('div'); note.className = 'ssc-note'; cv.appendChild(note);
      root.append(row1, row2, row3, cv);
      const btn = (html, title, on, cls) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'ssc-b' + (cls ? ' ' + cls : ''); x.innerHTML = html; x.title = T(title); x.addEventListener('click', on); return x; };
      const ivLabel = () => (IVS.find((x) => x[0] === S.iv) || [0, S.iv])[1];
      const bIv = btn('', 'Interval', (e) => popIv(e.currentTarget));
      const bType = btn(svg(ICON.type), 'Chart type: candles, bars, line, area', () => { const ts = ['candles', 'bars', 'line', 'area']; S.type = ts[(ts.indexOf(S.type) + 1) % ts.length]; save(); paint(); });
      const bInd = btn('', 'Indicators', (e) => popInd(e.currentTarget));
      const bPat = btn('', 'Pattern recognition', (e) => popPat(e.currentTarget));
      const bDraw = btn(svg(ICON.draw), 'Drawing tools', () => { S.draw = !S.draw; S.tool = S.draw ? 'trend' : null; pending = null; save(); paintBar(); layout(); });
      const bVol = btn(svg(ICON.vol), 'Volume', () => { S.vol = !S.vol; save(); paintBar(); paint(); });
      const bLay = btn(svg(ICON.layers), 'Show / hide drawings', () => { S.shown = !S.shown; save(); paintBar(); paint(); });
      const bAl = btn(svg(ICON.alert), 'Price alert at the last price', () => { const last = data.bars.length ? data.bars[data.bars.length - 1].c : ''; if (STS.alerts && STS.alerts.edit) { STS.alerts.edit(sym, { cond: 'px>=', value: last ? +last.toFixed(2) : '' }); } });
      const bReset = btn(svg(ICON.reset), 'Reset the view', () => { view = { n: 90, end: 0 }; paint(); });
      // 2.4.7: the full Pro Chart for this symbol at this interval, one step away: the PRO button, Ctrl+G, or right-click
      const openPro = (screen) => {
        try {
          if (!screen && STS.floatChart) { STS.floatChart(sym, { iv: S.iv }); return; }
          window.__stsChartSym = sym; if (STS.link && STS.link.set) { STS.link.set('all', sym, 'smart-chart'); }
          if (window.__stsChartSeries && window.__stsChartSeries.clear) { window.__stsChartSeries.clear(); }
          proIv(S.iv); STS.open('chart');
        } catch (err) { if (STS.toast) { STS.toast(String(err.message || err), 'error'); } }
      };
      const bPro = btn(svg(ICON.pro) + ' PRO', 'Open in Pro Chart (all tools)', () => openPro(false)); bPro.title += ' · Ctrl+G'; bPro.dataset.pro = '1';
      const bClose = btn(svg(ICON.close), 'Close', () => { const x = b.closest('.sx-panel'); const c = x && [...x.querySelectorAll('.sx-p-head .sx-icon-btn')].find((y) => y.textContent === '×'); if (c) { c.click(); } });
      const sep = () => { const x = document.createElement('span'); x.className = 'ssc-sep'; return x; };
      row1.append(bIv, bType, bInd, bPat, bDraw, sep(), bVol, bLay, bAl, bReset, sep(), bPro, bClose);
      const chips = IVS.map((x) => { const c = btn(x[1], x[1], () => { if (!ivAllowed(x[0])) { STS.toast('Intraday smart charts are switched off after unexpected closes · Settings › Charts › Crash protection', 'warning'); return; } S.iv = x[0]; save(); reload(true); }, 'sm'); c.dataset.iv = x[0]; return c; });
      row2.append(...chips);
      const pickTool = (k) => { S.tool = S.tool === k ? null : k; if (S.tool && !S.draw) { S.draw = true; save(); } pending = null; paintBar(); layout(); };
      const toolBtns = TOOLS.map((t) => { const c = btn(svg(t[2]), t[1], () => pickTool(t[0]), 'sm'); c.dataset.tool = t[0]; return c; });
      const bTrash = btn(svg(ICON.trash), 'Remove all drawings of', () => { drawings = []; sel = -1; saveDrawings(); paint(); }, 'sm'); bTrash.title += ' ' + sym;
      row3.append(...toolBtns, bTrash);
      const patCount = () => { const a = pats(); return a.chart.length + a.hm.length + (a.ew ? 1 : 0) + a.candles.filter((x) => x.i >= data.bars.length - 30).length; };
      function paintBar() {
        bIv.innerHTML = ivLabel() + ' <span style="color:' + C.mute + ';font-size:11px">▾</span>';
        bInd.innerHTML = svg(ICON.ind) + ' ' + activeInds().length;
        bPat.innerHTML = svg(ICON.pat) + ' ' + patCount();
        bDraw.classList.toggle('on', !!S.draw); bVol.classList.toggle('on', !!S.vol); bLay.classList.toggle('on', !S.shown);
        chips.forEach((c) => c.classList.toggle('on', c.dataset.iv === S.iv));
        toolBtns.forEach((c) => c.classList.toggle('on', c.dataset.tool === S.tool));
        row3.style.display = S.draw ? '' : 'none';
      }
      function pop(anchor, build, at) {
        document.querySelectorAll('.ssc-pop').forEach((x) => x.remove());
        const p = document.createElement('div'); p.className = 'ssc-pop'; p.dir = AR() ? 'rtl' : 'ltr'; build(p); document.body.appendChild(p);
        const r = at || anchor.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(r.left, window.innerWidth - p.offsetWidth - 8)) + 'px'; p.style.top = Math.max(8, Math.min(r.bottom + 4, window.innerHeight - p.offsetHeight - 8)) + 'px';
        const off = (e) => { if (!p.contains(e.target) && e.target !== anchor && !(anchor && anchor.contains && anchor.contains(e.target))) { p.remove(); document.removeEventListener('mousedown', off, true); } };
        setTimeout(() => document.addEventListener('mousedown', off, true), 0);
        return p;
      }
      const row = (p, kids, onClick) => { const l = document.createElement('label'); kids.forEach((k) => l.append(k)); if (onClick) { l.onclick = onClick; } p.appendChild(l); return l; };
      const span = (t, color) => { const s = document.createElement('span'); s.textContent = t; if (color) { s.style.color = color; } return s; };
      const check = (on, fn) => { const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!on; c.onchange = () => fn(c.checked); return c; };
      function popIv(a) { pop(a, (p) => IVS.forEach((x) => { row(p, [span((x[0] === S.iv ? '● ' : '○ ') + x[1])], () => { if (!ivAllowed(x[0])) { p.remove(); STS.toast('Intraday smart charts are switched off after unexpected closes · Settings › Charts › Crash protection', 'warning'); return; } S.iv = x[0]; save(); p.remove(); reload(true); }); })); }
      const changed = () => { memo = {}; A = null; save(); paintBar(); layout(); };
      function popInd(a) {
        const p0 = pop(a, (p) => {
          const q = document.createElement('input'); q.type = 'search'; q.placeholder = T('Search indicators'); p.appendChild(q);
          const box = document.createElement('div'); p.appendChild(box);
          const fill = () => {
            box.textContent = ''; const f = q.value.trim().toLowerCase();
            const act = activeInds();
            if (act.length && !f) {
              const h = document.createElement('h4'); h.textContent = T('Active') + ' · ' + act.length; box.appendChild(h);
              act.forEach((k, ix) => {
                const d = IND[k]; const nm = span(indName(k) + (d && !d.pane ? ' · ' + T('on price') : ''), d ? d.color : PAL[ix % PAL.length]);
                const kids = [check(true, () => { S.inds[k].on = false; changed(); fill(); }), nm];
                if (d) { const n = document.createElement('input'); n.type = 'number'; n.min = '2'; n.max = '400'; n.value = String(S.inds[k].p || d.p); n.title = T('Period'); n.onclick = (e) => e.stopPropagation(); n.onchange = () => { S.inds[k].p = Math.max(2, Math.min(400, Number(n.value) || d.p)); changed(); }; kids.push(n); }
                const x = document.createElement('button'); x.type = 'button'; x.className = 'ssc-x'; x.textContent = '×'; x.title = T('Remove'); x.onclick = (e) => { e.preventDefault(); delete S.inds[k]; changed(); fill(); }; kids.push(x);
                row(box, kids);
              });
            }
            const groups = (STS.chartGroups || []).map((g) => ({ id: g[0], name: AR() && g[2] ? g[2] : g[1], items: g[3] || [] }));
            groups.unshift({ id: 'g_basic', name: AR() ? 'الأساسية' : 'Basic', items: Object.keys(IND).filter((k) => k !== 'sma2').map((k) => ({ id: k, en: IND[k].name, ar: '', kind: 'live' })) });
            groups.forEach((g) => {
              const items = g.items.filter((it) => { const nm = (AR() && it.ar ? it.ar : it.en) || it.id; return (!f || nm.toLowerCase().includes(f) || it.id.includes(f)) && kindOf(it); });
              if (!items.length) { return; }
              const openG = f || S.gOpen[g.id];
              const h = document.createElement('h4'); h.innerHTML = esc(g.name) + ' · ' + items.length + '<span>' + (openG ? '▾' : '▸') + '</span>'; h.onclick = () => { S.gOpen[g.id] = !S.gOpen[g.id]; save(); fill(); }; box.appendChild(h);
              if (!openG) { return; }
              items.forEach((it) => {
                const kd = kindOf(it); const nm = (AR() && it.ar ? it.ar : it.en) || it.id;
                if (kd === 'native' || kd === 'cat' || kd === 'vprofile') {
                  row(box, [check(S.inds[it.id] && S.inds[it.id].on, (v) => { S.inds[it.id] = Object.assign({ p: IND[it.id] ? IND[it.id].p : '' }, S.inds[it.id] || {}, { on: v }); changed(); }), span(nm)]);
                } else if (kd === 'tool') {
                  const tg = span(T('Drawing tool')); tg.className = 'ssc-tag'; row(box, [span('✎'), span(nm), tg], () => { p0.remove(); pickTool(TOOLMAP[it.id]); });
                } else if (kd === 'layer') {
                  const L = LAYERMAP[it.id]; const on = !!S.pat[L[0]] && (!L[1] || S.pat.hmOnly === L[1]); const tg = span(T('Pattern layer')); tg.className = 'ssc-tag';
                  row(box, [check(on, (v) => { S.pat[L[0]] = v; if (L[1]) { S.pat.hmOnly = L[1]; } changed(); fill(); }), span(nm), tg]);
                } else if (kd === 'panel') {
                  const tg = span(T('Opens its window')); tg.className = 'ssc-tag'; row(box, [span('⧉'), span(nm), tg], () => { p0.remove(); STS.marketInternals(it.id.replace(/^panel_/, '')); });
                }
              });
            });
          };
          q.oninput = fill; fill(); setTimeout(() => q.focus(), 0);
        });
      }
      function kindOf(it) {
        if (IND[it.id]) { return 'native'; } if (it.id === 'vprofile') { return 'vprofile'; } if (CAT()[it.id]) { return 'cat'; }
        if (it.kind === 'tool' && TOOLMAP[it.id]) { return 'tool'; } if (LAYERMAP[it.id]) { return 'layer'; } if (it.kind === 'panel' && STS.marketInternals) { return 'panel'; }
        return null;
      }
      function popPat(a) {
        pop(a, (p) => {
          const h = document.createElement('h4'); h.textContent = T('Pattern recognition'); p.appendChild(h);
          [['candles', 'Candlestick patterns'], ['chart', 'Chart patterns'], ['sr', 'Support and resistance'], ['trend', 'Trend lines'], ['fib', 'Auto Fibonacci'], ['ew', 'Elliott waves'], ['hm', 'Harmonic patterns']].forEach((x) => {
            row(p, [check(S.pat[x[0]], (v) => { S.pat[x[0]] = v; if (x[0] === 'hm' && v) { S.pat.hmOnly = 'all'; } changed(); popPat(a); }), span(T(x[1]))]);
          });
          const sh = document.createElement('h4'); sh.textContent = T('Sensitivity') + ' (%)'; p.appendChild(sh);
          const ch = document.createElement('div'); ch.className = 'ssc-chips';
          [1.5, 3, 5, 8].forEach((v) => { const c = document.createElement('button'); c.type = 'button'; c.textContent = String(v); c.className = S.pat.sens === v ? 'on' : ''; c.onclick = () => { S.pat.sens = v; changed(); popPat(a); }; ch.appendChild(c); });
          p.appendChild(ch);
          const R = pats(); const B = data.bars; const list = [];
          R.chart.forEach((x) => list.push({ name: T(x.name), bias: x.bias, i: x.to, st: T(x.status) }));
          R.hm.forEach((x) => list.push({ name: x.name + ' (' + T('Harmonic patterns').toLowerCase() + ')', bias: x.bias, i: x.to, st: '' }));
          if (R.ew) { list.push({ name: T(R.ew.kind === 'impulse' ? 'Impulse wave' : 'Correction') + ' · ' + T('Elliott waves'), bias: R.ew.bias, i: R.ew.pts[R.ew.pts.length - 1].i, st: '' }); }
          R.candles.slice(-12).forEach((x) => list.push({ name: T(x.name), bias: x.bias, i: x.i, st: '' }));
          const lh = document.createElement('h4'); lh.textContent = T('Found on this chart') + ' · ' + list.length; p.appendChild(lh);
          if (!list.length) { const e = document.createElement('div'); e.style.cssText = 'padding:6px 8px;color:' + C.mute; e.textContent = T('Nothing found with these settings.'); p.appendChild(e); }
          list.sort((x, y) => y.i - x.i).forEach((x) => {
            const d = document.createElement('div'); d.className = 'ssc-li';
            const dot = span(x.bias === 'bull' ? '▲' : x.bias === 'bear' ? '▼' : '◆', x.bias === 'bull' ? C.up : x.bias === 'bear' ? C.dn : C.mute);
            const tt = document.createElement('small'); tt.textContent = (B[x.i] ? B[x.i].t : '') + (x.st ? ' · ' + x.st : '');
            d.append(dot, span(x.name), tt); d.onclick = () => { focusBar(x.i); }; p.appendChild(d);
          });
        });
      }
      function focusBar(i) { const n = view.n; view.end = Math.max(0, Math.min(data.bars.length - 10, data.bars.length - 1 - i - Math.floor(n / 4))); hover = i; paint(); }

      // ---------- geometry ----------
      let W = 0; let H = 0; let dpr = 1; let zf = 1; const AX = 64; const TX = 22;
      let panes = [];
      function layout() { const done = STEP('chart layout', sym + ' ' + S.iv); try { layout0(); } finally { done(); } }
      function layout0() {
        const r = cv.getBoundingClientRect(); zf = (r.width && cv.clientWidth) ? r.width / cv.clientWidth : 1; if (!isFinite(zf) || zf < 0.25 || zf > 4) { zf = 1; }
        // 2.4.9: the drawing area is never asked for from a bad number: the pixel ratio is at most 2, and the whole canvas at most 6 million pixels
        dpr = Math.min(2, (window.devicePixelRatio || 1) * zf); if (!isFinite(dpr) || dpr <= 0) { dpr = 1; } W = Math.max(100, Math.min(6000, Math.floor(cv.clientWidth))); H = Math.max(100, Math.min(4000, Math.floor(cv.clientHeight)));
        if (W * H * dpr * dpr > 6e6) { dpr = Math.max(1, Math.sqrt(6e6 / (W * H))); }
        const cw = Math.round(W * dpr); const ch = Math.round(H * dpr); if (can.width !== cw) { can.width = cw; } if (can.height !== ch) { can.height = ch; } can.style.width = W + 'px'; can.style.height = H + 'px';
        const subs = activeInds().filter((k) => paneOf(k));
        const ph = subs.length ? Math.max(44, Math.min(90, Math.floor((H - TX) * Math.min(0.2, 0.55 / subs.length)))) : 0;
        const mainH = H - TX - ph * subs.length;
        panes = [{ id: 'main', y: 0, h: mainH }].concat(subs.map((k, i) => ({ id: k, y: mainH + i * ph, h: ph })));
        cv.querySelectorAll('.ssc-pbtn').forEach((x) => x.remove());
        panes.slice(1).forEach((pn) => {
          const g = document.createElement('button'); g.className = 'ssc-pbtn'; g.textContent = '⚙'; g.title = T('Settings'); g.style.left = (W - AX - 64) + 'px'; g.style.top = (pn.y + 6) + 'px';
          g.onclick = () => popInd(g);
          const x = document.createElement('button'); x.className = 'ssc-pbtn'; x.textContent = '×'; x.title = T('Remove'); x.style.left = (W - AX - 34) + 'px'; x.style.top = (pn.y + 6) + 'px';
          x.onclick = () => { if (S.inds[pn.id]) { S.inds[pn.id].on = false; } changed(); };
          cv.append(g, x);
        });
        paint();
      }
      const visible = () => { const B = data.bars; const len = B.length; const n = Math.max(10, Math.min(len, view.n)); const end = Math.max(Math.min(n, len), len - view.end); return { from: Math.max(0, end - n), to: Math.min(len, end), n }; };   // 2.4.8: fewer than 10 bars read past the end of the data (an error on every redraw)
      const plotW = () => W - AX;
      const xOf = (i, v) => ((i - v.from) + 0.5) * (plotW() / v.n);
      const iOf = (x, v) => Math.floor(x / (plotW() / v.n)) + v.from;
      let yMain = null;
      const FONT = () => getComputedStyle(root).fontFamily;

      // ---------- paint ----------
      // 2.4.9: the chart is drawn by the processor ("willReadFrequently"), not by a graphics-card canvas, which on some computers
      // lost its context and blanked the window; drawing waits for the next screen refresh (many mouse moves = one drawing)
      const ctx2d = () => { try { return can.getContext('2d', { willReadFrequently: true }); } catch (e) { return can.getContext('2d'); } };
      let raf = 0; let slowN = 0;
      function paintSoon() { if (raf) { return; } raf = requestAnimationFrame(() => { raf = 0; if (root.isConnected) { paint(); } }); }
      function paint() { const done = STEP('chart paint', sym + ' ' + S.iv + ' ' + data.bars.length); const t0 = performance.now(); try { paint0(); } finally { done(); const ms = performance.now() - t0; if (ms > 250 && ++slowN <= 5 && window.__stsTrail) { window.__stsTrail('slow chart paint ' + Math.round(ms) + ' ms ' + sym + ' ' + S.iv); } } }
      function paint0() {
        const g = ctx2d(); if (!g || !W) { return; }
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
        const B = data.bars; if (!B.length) { g.fillStyle = C.mute; g.font = '13px sans-serif'; g.fillText(T('Loading chart…'), 20, 30); return; }
        const v = visible(); const bw = plotW() / v.n;
        const vis = B.slice(v.from, v.to);
        const ov = activeInds().filter((k) => !paneOf(k) && k !== 'vprofile').map((k, ix) => ({ k, d: IND[k], s: IND[k] ? ind(k) : (ind(k) || []).map((pl) => pl.v), lab: IND[k] ? null : (ind(k) || []).map((pl) => pl.label), col: onTheme(IND[k] ? IND[k].color : PAL[ix % PAL.length]) })).filter((o) => o.s && o.s.length);
        let lo = Infinity; let hi = -Infinity; vis.forEach((b) => { lo = Math.min(lo, b.l); hi = Math.max(hi, b.h); });
        ov.forEach((o) => { if (o.k === 'zigzag') { return; } o.s.forEach((line) => { for (let i = v.from; i < v.to; i++) { const y = line[i]; if (y != null && y > lo * 0.5 && y < hi * 1.5) { lo = Math.min(lo, y); hi = Math.max(hi, y); } } }); });
        // 2.4.1: flat bars plus an average gave a range of ~1e-14 (rounding), the grid loop below then never ended and
        // the window froze (blank). The range is now at least 0.1 % of the price.
        { const minS = Math.max(Math.abs(hi), Math.abs(lo), 0.01) * 0.001; if (!(hi - lo >= minS) || !isFinite(hi - lo)) { const mid = isFinite((hi + lo) / 2) ? (hi + lo) / 2 : (B[B.length - 1].c || 1); hi = mid + minS * 5; lo = mid - minS * 5; } }
        const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
        const M = panes[0]; const top = M.y + 8; const bot = M.y + M.h - 6;
        const y = (p) => bot - (p - lo) / (hi - lo) * (bot - top); yMain = { y, lo, hi, top, bot };
        g.font = '12px ' + FONT(); g.textBaseline = 'middle';
        const st = niceStep(hi - lo, Math.max(3, Math.floor((bot - top) / 46)));
        g.strokeStyle = C.grid; g.lineWidth = 1; g.fillStyle = C.mute;
        for (let p = Math.ceil(lo / st) * st, k = 0; st > 0 && p <= hi && k < 60; p += st, k++) { const yy = Math.round(y(p)) + 0.5; g.beginPath(); g.moveTo(0, yy); g.lineTo(plotW(), yy); g.stroke(); g.fillText(fmtP(p), plotW() + 8, yy); }
        const every = Math.max(1, Math.round(110 / bw));
        g.fillStyle = C.mute; g.textAlign = 'center';
        for (let i = v.from; i < v.to; i++) { if ((i - v.from) % every !== 0) { continue; } const xx = Math.round(xOf(i, v)) + 0.5; g.strokeStyle = C.grid; g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx, H - TX); g.stroke(); g.fillText(shortT(B[i].t), xx, H - TX / 2); }
        g.textAlign = 'left';
        // clip the price area so lines that run off it do not cross the panes
        g.save(); g.beginPath(); g.rect(0, M.y, plotW(), M.h); g.clip();
        if (S.vol) { let vm = 0; vis.forEach((b) => { vm = Math.max(vm, b.v || 0); }); const vh = (bot - top) * 0.18; if (vm) { for (let i = v.from; i < v.to; i++) { const b = B[i]; const h = (b.v || 0) / vm * vh; g.fillStyle = (b.c >= b.o ? C.up : C.dn) + '40'; g.fillRect(xOf(i, v) - bw * 0.35, bot - h, Math.max(1, bw * 0.7), h); } } }
        if (S.inds.vprofile && S.inds.vprofile.on) { volProfile(g, v, B, y, top, bot); }
        const R = pats();
        if (S.pat.sr) { R.sr.forEach((q) => { const yy = Math.round(y(q.p)) + 0.5; g.strokeStyle = q.kind === 'R' ? C.dn : C.up; g.globalAlpha = 0.55; g.setLineDash([6, 4]); g.lineWidth = 1; g.beginPath(); g.moveTo(xOf(q.from, v), yy); g.lineTo(plotW(), yy); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; g.font = '11px ' + FONT(); g.fillStyle = g.strokeStyle; g.fillText(T(q.kind === 'R' ? 'Resistance' : 'Support') + ' ' + fmtP(q.p) + ' ×' + q.n, Math.max(4, Math.min(xOf(q.from, v), plotW() - 170)), yy - 8); }); }
        if (S.pat.fib && R.fib) { drawFibLevels(g, { x: xOf(R.fib.a.i, v), y: y(R.fib.a.p), p: R.fib.a.p }, { x: xOf(R.fib.b.i, v), y: y(R.fib.b.p), p: R.fib.b.p }, y, { ext: 'right', fl: FIBL.filter((x) => x[2]).map((x) => x[0]), auto: true }); }
        if (S.type === 'line' || S.type === 'area') {
          g.beginPath(); for (let i = v.from; i < v.to; i++) { const xx = xOf(i, v); const yy = y(B[i].c); if (i === v.from) { g.moveTo(xx, yy); } else { g.lineTo(xx, yy); } }
          g.strokeStyle = C.acc; g.lineWidth = 2; g.stroke();
          if (S.type === 'area') { g.lineTo(xOf(v.to - 1, v), bot); g.lineTo(xOf(v.from, v), bot); g.closePath(); const gr = g.createLinearGradient(0, top, 0, bot); gr.addColorStop(0, C.acc + '55'); gr.addColorStop(1, C.acc + '00'); g.fillStyle = gr; g.fill(); }
        } else {
          for (let i = v.from; i < v.to; i++) {
            const b = B[i]; const xx = xOf(i, v); const upb = b.c >= b.o; g.strokeStyle = g.fillStyle = upb ? C.up : C.dn; g.lineWidth = 1;
            g.beginPath(); g.moveTo(Math.round(xx) + 0.5, y(b.h)); g.lineTo(Math.round(xx) + 0.5, y(b.l)); g.stroke();
            const w = Math.max(1, bw * 0.62);
            if (S.type === 'bars') { g.beginPath(); g.moveTo(xx - w / 2, y(b.o)); g.lineTo(xx, y(b.o)); g.moveTo(xx, y(b.c)); g.lineTo(xx + w / 2, y(b.c)); g.stroke(); }
            else { const y1 = y(Math.max(b.o, b.c)); const h = Math.max(1, Math.abs(y(b.o) - y(b.c))); g.fillRect(xx - w / 2, y1, w, h); }
          }
        }
        ov.forEach((o) => {
          if (o.k === 'zigzag') { const P = zig(B, Number(S.inds.zigzag.p) || IND.zigzag.p); g.beginPath(); P.forEach((q, ix) => { const xx = xOf(q.i, v); const yy = y(q.p); if (!ix) { g.moveTo(xx, yy); } else { g.lineTo(xx, yy); } }); g.strokeStyle = o.col; g.globalAlpha = 0.8; g.lineWidth = 1.4; g.stroke(); g.globalAlpha = 1; return; }
          o.s.forEach((line, li) => {
            if (o.d && o.d.dots) { g.fillStyle = o.col; for (let i = v.from; i < v.to; i++) { if (line[i] != null) { g.beginPath(); g.arc(xOf(i, v), y(line[i]), Math.max(1.2, Math.min(2.5, bw * 0.15)), 0, 7); g.fill(); } } return; }
            g.beginPath(); let on = false; for (let i = v.from; i < v.to; i++) { if (line[i] == null) { on = false; continue; } const xx = xOf(i, v); const yy = y(line[i]); if (!on) { g.moveTo(xx, yy); on = true; } else { g.lineTo(xx, yy); } }
            g.strokeStyle = o.d ? o.col : PAL[(ov.indexOf(o) + li) % PAL.length]; g.globalAlpha = o.d && li ? 0.6 : 1; g.lineWidth = 1.6; g.stroke(); g.globalAlpha = 1;
          });
        });
        if (S.pat.trend) { R.tl.forEach((t) => { const a = { x: xOf(t.a.i, v), y: y(t.a.p) }; const b2 = { x: xOf(t.b.i, v), y: y(t.b.p) }; g.strokeStyle = t.kind === 'support' ? C.up : C.dn; g.lineWidth = 1.4; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(a.x, a.y); const k = (plotW() - a.x) / ((b2.x - a.x) || 1); g.lineTo(plotW(), a.y + (b2.y - a.y) * k); g.stroke(); g.globalAlpha = 1; }); }
        if (S.pat.chart) { R.chart.forEach((x) => drawChartPat(g, x, v, y)); }
        if (S.pat.hm) { R.hm.forEach((x) => drawXabcd(g, x.pts.map((q) => ({ x: xOf(q.i, v), y: y(q.p), p: q.p })), x.bias === 'bull' ? C.up : C.dn, x.name)); }
        if (S.pat.ew && R.ew) { drawWaves(g, R.ew, v, y); }
        if (S.pat.candles) { drawCandles(g, R.candles, v, y, bw); }
        if (S.shown) { drawings.forEach((d, i) => drawShape(g, d, v, y, i === sel)); }
        if (pending && mouse && S.tool) { const pts = pending.pts.concat([ptAt(mouse.x, mouse.y, v)]); drawShape(g, { k: S.tool, pts, txt: '' }, v, y, true); }
        g.restore();
        // last price line + tag
        const last = B[B.length - 1]; const prev = B.length > 1 ? B[B.length - 2].c : last.o; const lc = last.c >= prev ? C.up : C.dn; const ly = y(last.c);
        if (ly >= top - 2 && ly <= bot + 2) { g.setLineDash([3, 4]); g.strokeStyle = lc; g.lineWidth = 1; g.beginPath(); g.moveTo(0, Math.round(ly) + 0.5); g.lineTo(plotW(), Math.round(ly) + 0.5); g.stroke(); g.setLineDash([]); }
        const tagY = Math.max(top + 10, Math.min(bot - 10, ly)); g.fillStyle = lc; roundRect(g, plotW() + 2, tagY - 11, AX - 4, 22, 5); g.fill(); g.fillStyle = C.tagInk; g.font = 'bold 12px ' + FONT(); g.fillText(fmtP(last.c), plotW() + 8, tagY); g.font = '12px ' + FONT();
        panes.slice(1).forEach((pn) => paintPane(g, pn, v, B));
        g.strokeStyle = C.line; g.lineWidth = 1; panes.forEach((pn) => { if (pn.y) { g.beginPath(); g.moveTo(0, pn.y + 0.5); g.lineTo(W, pn.y + 0.5); g.stroke(); } }); g.beginPath(); g.moveTo(plotW() + 0.5, 0); g.lineTo(plotW() + 0.5, H - TX); g.stroke(); g.beginPath(); g.moveTo(0, H - TX + 0.5); g.lineTo(W, H - TX + 0.5); g.stroke();
        const hi2 = hover >= v.from && hover < v.to ? hover : B.length - 1;
        if (mouse && hover >= v.from && hover < v.to) {
          const xx = Math.round(xOf(hover, v)) + 0.5; g.strokeStyle = C.cross; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx, H - TX); g.stroke();
          if (mouse.y < H - TX) { g.beginPath(); g.moveTo(0, Math.round(mouse.y) + 0.5); g.lineTo(plotW(), Math.round(mouse.y) + 0.5); g.stroke(); }
          g.setLineDash([]);
          if (mouse.y >= top && mouse.y <= bot) { const p = lo + (bot - mouse.y) / (bot - top) * (hi - lo); g.fillStyle = C.tag; roundRect(g, plotW() + 2, mouse.y - 10, AX - 4, 20, 4); g.fill(); g.fillStyle = C.ink; g.fillText(fmtP(p), plotW() + 8, mouse.y); }
          const tl = B[hover].t; g.font = '11px ' + FONT(); const tw = g.measureText(tl).width + 12; g.fillStyle = C.tag; roundRect(g, xx - tw / 2, H - TX + 2, tw, TX - 4, 4); g.fill(); g.fillStyle = C.ink; g.textAlign = 'center'; g.fillText(tl, xx, H - TX / 2); g.textAlign = 'left'; g.font = '12px ' + FONT();
        }
        const h = B[hi2]; const chg = hi2 > 0 ? (h.c - B[hi2 - 1].c) / B[hi2 - 1].c * 100 : 0; const lg = chg >= 0 ? C.up : C.dn;
        const cpL = S.pat.candles ? R.candles.filter((x) => x.i === hi2).length : 0; const nL = 1 + (cpL ? 1 : 0) + ov.filter((o) => o.k !== 'zigzag').length;
        g.fillStyle = C.legend; roundRect(g, 4, 4, Math.min(plotW() - 8, 430), 18 * nL + 8, 6); g.fill();   // 2.4: legend stays readable over drawings and patterns
        g.font = '13px ' + FONT(); let lx = 10; const ly0 = 16;
        [['O', h.o], ['H', h.h], ['L', h.l], ['C', h.c]].forEach((x) => { g.fillStyle = lg; const t = x[0] + ' ' + fmtP(x[1]) + '  '; g.fillText(t, lx, ly0); lx += g.measureText(t).width; });
        g.fillText((chg >= 0 ? '+' : '') + chg.toFixed(2) + '%', lx, ly0); lx += 70; g.fillStyle = C.mute; g.fillText('V ' + fmtV(h.v || 0), lx, ly0);
        let oy = ly0 + 20;
        const cp = S.pat.candles ? R.candles.filter((x) => x.i === hi2) : [];
        if (cp.length) { g.fillStyle = cp[0].bias === 'bull' ? C.up : cp[0].bias === 'bear' ? C.dn : C.ink; g.fillText(cp.map((x) => T(x.name)).join(' · '), 10, oy); oy += 18; }
        ov.forEach((o) => { if (o.k === 'zigzag') { return; } g.fillStyle = o.col; const val = o.s[0] ? o.s[0][hi2] : null; g.fillText(indName(o.k) + (o.d ? (S.inds[o.k].p || o.d.p) : '') + '  ' + fmtP(val), 10, oy); oy += 18; });
        note.textContent = data.demo ? T('DEMO DATA · sign in to DFN for live charts') : '';
        note.style.display = data.demo ? '' : 'none';
      }
      function paintPane(g, pn, v, B) {
        const d = IND[pn.id]; const raw = ind(pn.id); if (!raw) { return; }
        const s = d ? raw : raw.map((pl) => pl.v); const labels = d ? null : raw.map((pl) => pl.label);
        const p = d ? (S.inds[pn.id].p || d.p) : ''; const top = pn.y + 8; const bot = pn.y + pn.h - 6;
        let lo = Infinity; let hi = -Infinity; s.forEach((line) => { for (let i = v.from; i < v.to; i++) { const x = line[i]; if (x != null) { lo = Math.min(lo, x); hi = Math.max(hi, x); } } });
        if (d && d.lv) { d.lv.forEach((L) => { lo = Math.min(lo, L); hi = Math.max(hi, L); }); } if (d && d.fix) { lo = d.fix[0]; hi = d.fix[1]; }
        if (!(hi - lo >= Math.max(Math.abs(hi), Math.abs(lo), 1e-6) * 1e-6)) { const mid = isFinite((hi + lo) / 2) ? (hi + lo) / 2 : 0; hi = mid + Math.max(Math.abs(mid) * 0.01, 1e-6); lo = mid - Math.max(Math.abs(mid) * 0.01, 1e-6); }
        const y = (x) => bot - (x - lo) / (hi - lo) * (bot - top);
        g.save(); g.beginPath(); g.rect(0, pn.y, plotW(), pn.h); g.clip();
        g.font = '11px ' + FONT(); g.fillStyle = C.mute;
        if (d && d.lv) { g.setLineDash([3, 4]); g.strokeStyle = C.grid; d.lv.forEach((L) => { g.beginPath(); g.moveTo(0, Math.round(y(L)) + 0.5); g.lineTo(plotW(), Math.round(y(L)) + 0.5); g.stroke(); }); g.setLineDash([]); }
        if (pn.id === 'macd') { const hst = s[2]; const z = y(0); const bw = plotW() / v.n; for (let i = v.from; i < v.to; i++) { if (hst[i] == null) { continue; } g.fillStyle = (hst[i] >= 0 ? C.up : C.dn) + '99'; g.fillRect(xOf(i, v) - bw * 0.3, Math.min(z, y(hst[i])), Math.max(1, bw * 0.6), Math.abs(y(hst[i]) - z)); } }
        const cols = d ? [onTheme(d.color), '#f5a524', pn.id === 'macd' ? null : '#94a3b8'] : PAL;
        s.forEach((line, li) => { if (!cols[li]) { return; } g.beginPath(); let on = false; for (let i = v.from; i < v.to; i++) { if (line[i] == null) { on = false; continue; } const xx = xOf(i, v); const yy = y(line[i]); if (!on) { g.moveTo(xx, yy); on = true; } else { g.lineTo(xx, yy); } } g.strokeStyle = cols[li]; g.lineWidth = 1.5; g.stroke(); });
        g.restore();
        if (d && d.lv) { g.font = '11px ' + FONT(); g.fillStyle = C.mute; d.lv.forEach((L) => g.fillText(String(L), plotW() + 8, y(L))); } else { g.font = '11px ' + FONT(); g.fillStyle = C.mute; g.fillText(fmtP(hi), plotW() + 8, top + 4); g.fillText(fmtP(lo), plotW() + 8, bot - 4); }
        const hi2 = hover >= v.from && hover < v.to ? hover : B.length - 1;
        g.font = '13px ' + FONT(); let lx = 10;
        const head = indName(pn.id) + (p ? ' ' + p : '') + '   '; g.fillStyle = C.mute; g.fillText(head, lx, pn.y + 16); lx += g.measureText(head).width;
        s.slice(0, 4).forEach((line, li) => { const val = line[hi2]; const t = (labels && labels[li] ? labels[li] + ' ' : '') + (val == null ? '—' : Math.abs(val) >= 1e4 ? fmtV(val) : val.toFixed(2)) + '  '; g.fillStyle = cols[li] || C.mute; g.fillText(t, lx, pn.y + 16); lx += g.measureText(t).width; });
      }
      function volProfile(g, v, B, y, top, bot) {
        const N = 24; let lo = Infinity; let hi = -Infinity; for (let i = v.from; i < v.to; i++) { lo = Math.min(lo, B[i].l); hi = Math.max(hi, B[i].h); } if (!(hi > lo)) { return; }
        const bins = new Array(N).fill(0); const up = new Array(N).fill(0); for (let i = v.from; i < v.to; i++) { const b = B[i]; const k = Math.min(N - 1, Math.floor(((b.h + b.l + b.c) / 3 - lo) / (hi - lo) * N)); bins[k] += b.v || 0; if (b.c >= b.o) { up[k] += b.v || 0; } }
        const mx = Math.max(...bins) || 1; const wmax = plotW() * 0.22; const poc = bins.indexOf(mx);
        for (let k = 0; k < N; k++) { const y1 = y(lo + (k + 1) * (hi - lo) / N); const y2 = y(lo + k * (hi - lo) / N); const w = bins[k] / mx * wmax; const wu = bins[k] ? w * up[k] / bins[k] : 0; g.fillStyle = C.volUp; g.fillRect(plotW() - w, y1 + 1, wu, Math.max(1, y2 - y1 - 2)); g.fillStyle = C.volDn; g.fillRect(plotW() - w + wu, y1 + 1, w - wu, Math.max(1, y2 - y1 - 2)); if (k === poc) { g.strokeStyle = '#f5a524'; g.lineWidth = 1; g.beginPath(); g.moveTo(plotW() - w, (y1 + y2) / 2); g.lineTo(plotW(), (y1 + y2) / 2); g.stroke(); } }
      }
      function drawCandles(g, list, v, y, bw) {
        const B = data.bars; g.font = 'bold 10px ' + FONT(); g.textAlign = 'center';
        // the 25 most recent in view (all of them are in the Patterns list)
        list.filter((x) => x.i >= v.from && x.i < v.to).slice(-25).forEach((x) => { const b = B[x.i]; const xx = xOf(x.i, v); const upS = x.bias !== 'bear';
          const yy = upS ? y(b.l) + 8 : y(b.h) - 8; const col = x.bias === 'bull' ? C.up : x.bias === 'bear' ? C.dn : C.neutral; g.fillStyle = col;
          g.beginPath(); if (upS) { g.moveTo(xx, yy - 4); g.lineTo(xx - 4, yy + 2); g.lineTo(xx + 4, yy + 2); } else { g.moveTo(xx, yy + 4); g.lineTo(xx - 4, yy - 2); g.lineTo(xx + 4, yy - 2); } g.closePath(); g.fill();
          if (bw >= 9) { g.fillText(x.code, xx, upS ? yy + 11 : yy - 11); }
        });
        g.textAlign = 'left';
      }
      function drawChartPat(g, x, v, y) {
        const col = x.bias === 'bull' ? C.up : x.bias === 'bear' ? C.dn : '#a78bfa'; g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.6;
        const P = (q) => ({ x: xOf(q.i, v), y: y(q.p) });
        if (x.pts) { g.globalAlpha = 0.9; g.beginPath(); x.pts.forEach((q, i) => { const a = P(q); if (!i) { g.moveTo(a.x, a.y); } else { g.lineTo(a.x, a.y); } }); g.stroke(); g.globalAlpha = 1; }
        const endX = Math.min(plotW(), xOf(x.to, v) + 60);
        if (x.neck) { const a = P(x.neck[0]); const b2 = P(x.neck[1]); const k = (endX - a.x) / ((b2.x - a.x) || 1); g.setLineDash([5, 4]); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(endX, a.y + (b2.y - a.y) * k); g.stroke(); g.setLineDash([]); }
        if (x.level != null) { const yy = y(x.level); g.setLineDash([5, 4]); g.beginPath(); g.moveTo(xOf(x.from, v), yy); g.lineTo(endX, yy); g.stroke(); g.setLineDash([]); }
        if (x.lines) { x.lines.forEach((Ln) => { const a = P(Ln[0]); const b2 = P(Ln[1]); const k = (plotW() - a.x) / ((b2.x - a.x) || 1); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(plotW(), a.y + (b2.y - a.y) * k); g.stroke(); }); }
        if (x.target != null && isFinite(x.target)) { const yy = y(x.target); g.globalAlpha = 0.7; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(xOf(x.to, v), yy); g.lineTo(endX, yy); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; g.font = '11px ' + FONT(); g.fillText(T('Target') + ' ' + fmtP(x.target), Math.min(endX - 4, plotW() - 90), yy - 8); }
        const lbl = x.pts ? x.pts.reduce((m, q) => (x.bias === 'bull' ? (q.p < m.p ? q : m) : (q.p > m.p ? q : m)), x.pts[0]) : (x.lines ? x.lines[0][1] : null);
        if (lbl) { const a = P(lbl); g.font = 'bold 12px ' + FONT(); const t = T(x.name) + (x.status === 'confirmed' ? ' ✓' : ''); const tw = g.measureText(t).width + 10; const M0 = panes[0]; const ly = Math.max(M0.y + 30, Math.min(M0.y + M0.h - 16, x.bias === 'bull' ? a.y + 22 : a.y - 22)); const lx = Math.max(tw / 2 + 4, Math.min(plotW() - tw / 2 - 4, a.x)); g.globalAlpha = 0.9; roundRect(g, lx - tw / 2, ly - 10, tw, 20, 5); g.fillStyle = C.legend; g.fill(); g.strokeStyle = col; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1; g.fillStyle = col; g.textAlign = 'center'; g.fillText(t, lx, ly); g.textAlign = 'left'; }
        g.restore();
      }
      function drawWaves(g, ew, v, y) {
        const col = ew.kind === 'impulse' ? '#60a5fa' : '#f5a524'; g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.6; g.beginPath();
        ew.pts.forEach((q, i) => { const xx = xOf(q.i, v); const yy = y(q.p); if (!i) { g.moveTo(xx, yy); } else { g.lineTo(xx, yy); } }); g.stroke();
        g.font = 'bold 13px ' + FONT(); g.textAlign = 'center';
        ew.pts.forEach((q, i) => { const lb = ew.labels[i]; if (!lb) { return; } const xx = xOf(q.i, v); const yy = y(q.p) + (q.k === 'H' ? -14 : 16); g.beginPath(); g.arc(xx, yy, 9, 0, 7); g.fillStyle = C.bg; g.fill(); g.strokeStyle = col; g.lineWidth = 1.2; g.stroke(); g.fillStyle = col; g.fillText(lb, xx, yy + 1); });
        g.textAlign = 'left'; g.restore();
      }
      function roundRect(g, x, y0, w, h, r) { g.beginPath(); g.moveTo(x + r, y0); g.arcTo(x + w, y0, x + w, y0 + h, r); g.arcTo(x + w, y0 + h, x, y0 + h, r); g.arcTo(x, y0 + h, x, y0, r); g.arcTo(x, y0, x + w, y0, r); g.closePath(); }
      function shortT(t) { const m = /^(\d{2})-([A-Za-z]{3})-(\d{4})$/.exec(t); if (m) { return m[1] + ' ' + m[2]; } const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t); if (d) { return d[3] + '/' + d[2]; } return t.length > 11 ? t.slice(-5) : t; }

      // ---------- drawings ----------
      // a point is { t: bar time label, e: bars from the end (for bars that are not loaded), p: price }
      function ptAt(x, yy, v) { const i = Math.max(0, Math.min(data.bars.length - 1, iOf(x, v))); const p = yMain ? yMain.lo + (yMain.bot - yy) / (yMain.bot - yMain.top) * (yMain.hi - yMain.lo) : 0; return { t: data.bars[i].t, e: data.bars.length - 1 - i, p }; }
      function idxOf(pt) { const B = data.bars; for (let i = B.length - 1; i >= 0; i--) { if (B[i].t === pt.t) { return i; } } return B.length - 1 - (pt.e || 0); }
      const FIBC = (f) => { const x = FIBL.find((q) => Math.abs(q[0] - f) < 1e-6); return !x || x[1] === '#9aa4b2' ? C.fibN : onTheme(x[1]); };
      // Fibonacci retracement: level 1 at the first point, 0 at the second (as on the other charts)
      function drawFibLevels(g, a, b2, y, o) {
        const lv = (o.fl || FIBL.filter((x) => x[2]).map((x) => x[0])).slice().sort((p, q) => p - q);
        const xs = o.ext === 'left' || o.ext === 'both' ? 0 : Math.min(a.x, b2.x); const xe = o.ext === 'right' || o.ext === 'both' || o.auto ? plotW() : Math.max(a.x, b2.x, Math.min(a.x, b2.x) + 40);
        const from = o.rev ? a : b2; const to = o.rev ? b2 : a;
        const P = (f) => from.p + (to.p - from.p) * f;
        for (let i = 0; i + 1 < lv.length; i++) { const y1 = y(P(lv[i])); const y2 = y(P(lv[i + 1])); g.globalAlpha = 0.07; g.fillStyle = FIBC(lv[i + 1]); g.fillRect(xs, Math.min(y1, y2), xe - xs, Math.abs(y2 - y1)); }
        g.globalAlpha = 1; g.font = '11px ' + FONT(); g.lineWidth = 1;
        lv.forEach((f) => { const yy = Math.round(y(P(f))) + 0.5; g.strokeStyle = g.fillStyle = FIBC(f); g.beginPath(); g.moveTo(xs, yy); g.lineTo(xe, yy); g.stroke(); const t = (f === Math.round(f) ? String(f) : f.toFixed(3)) + (o.price === false ? '' : ' (' + fmtP(P(f)) + ')'); g.fillText(t, Math.max(4, Math.min(xs + 4, plotW() - 120)), yy - 7); });
        if (!o.auto) { g.setLineDash([3, 3]); g.strokeStyle = C.fibN; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b2.x, b2.y); g.stroke(); g.setLineDash([]); }
        else { g.font = 'bold 11px ' + FONT(); g.fillStyle = C.fibN; g.fillText(T('Auto Fibonacci'), Math.max(4, Math.min(a.x, b2.x)), Math.min(a.y, b2.y) - 22); }
      }
      function drawXabcd(g, P, col, name) {
        const N = ['X', 'A', 'B', 'C', 'D']; g.save(); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.6;
        if (P.length >= 3) { g.globalAlpha = 0.12; g.beginPath(); g.moveTo(P[0].x, P[0].y); g.lineTo(P[1].x, P[1].y); g.lineTo(P[2].x, P[2].y); g.closePath(); g.fill(); }
        if (P.length >= 5) { g.beginPath(); g.moveTo(P[2].x, P[2].y); g.lineTo(P[3].x, P[3].y); g.lineTo(P[4].x, P[4].y); g.closePath(); g.fill(); }
        g.globalAlpha = 1; g.beginPath(); P.forEach((q, i) => { if (!i) { g.moveTo(q.x, q.y); } else { g.lineTo(q.x, q.y); } }); g.stroke();
        g.setLineDash([3, 3]); g.globalAlpha = 0.7; if (P.length >= 3) { g.beginPath(); g.moveTo(P[0].x, P[0].y); g.lineTo(P[2].x, P[2].y); g.stroke(); } if (P.length >= 5) { g.beginPath(); g.moveTo(P[2].x, P[2].y); g.lineTo(P[4].x, P[4].y); g.stroke(); g.beginPath(); g.moveTo(P[1].x, P[1].y); g.lineTo(P[3].x, P[3].y); g.stroke(); } g.setLineDash([]); g.globalAlpha = 1;
        g.font = 'bold 12px ' + FONT(); g.textAlign = 'center'; P.forEach((q, i) => { const upp = i + 1 < P.length ? q.y < P[i + 1].y : q.y < P[i - 1].y; g.fillText(N[i], q.x, q.y + (upp ? -10 : 14)); });
        if (P.length === 5) {
          const r = hmRatios(...P.map((q) => ({ p: q.p }))); g.font = '11px ' + FONT(); g.fillStyle = C.ink;
          const mid = (a, b2) => ({ x: (a.x + b2.x) / 2, y: (a.y + b2.y) / 2 }); const m1 = mid(P[0], P[2]); const m2 = mid(P[1], P[3]); const m3 = mid(P[2], P[4]);
          g.fillText(r.ab.toFixed(3), m1.x, m1.y); g.fillText(r.bc.toFixed(3), m2.x, m2.y); g.fillText(r.cd.toFixed(3), m3.x, m3.y);
          const nm = name || (hmMatch(r) ? HMD[hmMatch(r)].name : ''); if (nm) { g.font = 'bold 12px ' + FONT(); g.fillStyle = col; const t = nm + ' · XD ' + r.ad.toFixed(3); const tw = g.measureText(t).width; const M0 = panes[0]; g.fillText(t, Math.max(tw / 2 + 4, Math.min(plotW() - tw / 2 - 4, P[4].x)), Math.max(M0.y + 30, Math.min(M0.y + M0.h - 30, P[4].y + (P[4].y > P[3].y ? 30 : -24)))); }
        }
        g.textAlign = 'left'; g.restore();
      }
      function drawShape(g, d, v, y, hiLite) {
        const P = d.pts.map((pt) => ({ x: xOf(idxOf(pt), v), y: y(pt.p), p: pt.p, i: idxOf(pt) }));
        g.save(); g.strokeStyle = hiLite ? C.hi : onTheme(d.c || '#4ea1ff'); g.fillStyle = g.strokeStyle; g.lineWidth = hiLite ? 2 : 1.6; g.font = '11px ' + FONT();
        const L = (a, b2) => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b2.x, b2.y); g.stroke(); };
        const ext = (a, b2, both) => { const dx = b2.x - a.x; const dy = b2.y - a.y; if (!dx && !dy) { return; } const k = 4000 / Math.hypot(dx, dy); const e2 = { x: b2.x + dx * k, y: b2.y + dy * k }; const e1 = both ? { x: a.x - dx * k, y: a.y - dy * k } : a; L(e1, e2); };
        const a = P[0]; const b2 = P[1] || P[0]; const c3 = P[2];
        const k = d.k;
        if (k === 'trend') { L(a, b2); }
        else if (k === 'ray') { ext(a, b2, false); }
        else if (k === 'ext') { ext(a, b2, true); }
        else if (k === 'hline') { L({ x: 0, y: a.y }, { x: plotW(), y: a.y }); g.fillText(fmtP(a.p), 6, a.y - 8); }
        else if (k === 'hray') { L(a, { x: plotW(), y: a.y }); g.fillText(fmtP(a.p), a.x + 4, a.y - 8); }
        else if (k === 'vline') { L({ x: a.x, y: 0 }, { x: a.x, y: H - TX }); }
        else if (k === 'cross') { L({ x: 0, y: a.y }, { x: plotW(), y: a.y }); L({ x: a.x, y: 0 }, { x: a.x, y: H - TX }); g.fillText(fmtP(a.p), 6, a.y - 8); }
        else if (k === 'rect') { g.globalAlpha = 0.15; g.fillRect(Math.min(a.x, b2.x), Math.min(a.y, b2.y), Math.abs(b2.x - a.x), Math.abs(b2.y - a.y)); g.globalAlpha = 1; g.strokeRect(Math.min(a.x, b2.x), Math.min(a.y, b2.y), Math.abs(b2.x - a.x), Math.abs(b2.y - a.y)); }
        else if (k === 'ellipse') { g.beginPath(); g.ellipse((a.x + b2.x) / 2, (a.y + b2.y) / 2, Math.max(1, Math.abs(b2.x - a.x) / 2), Math.max(1, Math.abs(b2.y - a.y) / 2), 0, 0, 7); g.globalAlpha = 0.12; g.fill(); g.globalAlpha = 1; g.stroke(); }
        else if (k === 'chan') { L(a, b2); if (c3) { const dy = c3.y - a.y; L({ x: a.x, y: a.y + dy }, { x: b2.x, y: b2.y + dy }); g.globalAlpha = 0.1; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b2.x, b2.y); g.lineTo(b2.x, b2.y + dy); g.lineTo(a.x, a.y + dy); g.closePath(); g.fill(); g.globalAlpha = 1; } }
        else if (k === 'fib') { drawFibLevels(g, a, b2, y, { fl: d.fl, ext: d.ext || 'none', rev: !!d.rev, price: d.price !== false }); }
        else if (k === 'fibext') {
          L(a, b2); if (c3) { L(b2, c3); const lv = d.fl || FIBX; const xe = d.ext === 'none' ? Math.max(c3.x + 60, b2.x) : plotW(); lv.forEach((f) => { const p = c3.p + (b2.p - a.p) * f; const yy = Math.round(y(p)) + 0.5; g.strokeStyle = g.fillStyle = FIBC(f); g.beginPath(); g.moveTo(c3.x, yy); g.lineTo(xe, yy); g.stroke(); g.fillText(String(f) + ' (' + fmtP(p) + ')', c3.x + 4, yy - 7); }); }
        }
        else if (k === 'fibchan') {
          L(a, b2); if (c3) { const dy = c3.y - a.y; [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618].forEach((f) => { g.strokeStyle = FIBC(f); g.globalAlpha = f === 0 || f === 1 ? 1 : 0.75; ext({ x: a.x, y: a.y + dy * f }, { x: b2.x, y: b2.y + dy * f }, false); g.fillStyle = FIBC(f); g.fillText(String(f), a.x - 34, a.y + dy * f); }); g.globalAlpha = 1; }
        }
        else if (k === 'fibtime') { const u = b2.i - a.i || 1; FIBN.forEach((n) => { const i = a.i + n * u; if (i > v.to + 200) { return; } const xx = Math.round(xOf(i, v)) + 0.5; g.strokeStyle = g.fillStyle = n === 0 ? C.fibN : PAL[n % PAL.length]; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx, H - TX); g.stroke(); g.globalAlpha = 1; g.fillText(String(n), xx + 3, 12); }); }
        else if (k === 'fibfan') { [0.236, 0.382, 0.5, 0.618, 0.786, 1].forEach((f) => { const tgt = { x: b2.x, y: a.y + (b2.y - a.y) * f }; g.strokeStyle = g.fillStyle = FIBC(f); ext(a, tgt, false); g.fillText(String(f), b2.x + 4, tgt.y - 4); }); }
        else if (k === 'fibarc') { const R0 = Math.hypot(b2.x - a.x, b2.y - a.y); const upA = b2.y > a.y; L(a, b2); [0.382, 0.5, 0.618, 1].forEach((f) => { g.strokeStyle = g.fillStyle = FIBC(f); g.beginPath(); g.arc(b2.x, b2.y, R0 * f, upA ? Math.PI : 0, upA ? 2 * Math.PI : Math.PI); g.stroke(); g.fillText(String(f), b2.x + 3, b2.y + (upA ? -R0 * f - 3 : R0 * f + 10)); }); }
        else if (k === 'gannfan') { const dx = b2.x - a.x; const dy = b2.y - a.y; [[1, 8], [1, 4], [1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [4, 1], [8, 1]].forEach((r) => { const tgt = { x: a.x + dx * r[1] / Math.max(r[0], r[1]) * (r[0] >= r[1] ? 1 : 1), y: a.y + dy * r[0] / r[1] }; const t2 = r[0] <= r[1] ? { x: a.x + dx, y: a.y + dy * r[0] / r[1] } : { x: a.x + dx * r[1] / r[0], y: a.y + dy }; g.strokeStyle = g.fillStyle = r[0] === r[1] ? '#f5a524' : PAL[(r[0] + r[1]) % PAL.length]; ext(a, t2, false); g.fillText(r[0] + 'x' + r[1], t2.x + 3, t2.y - 3); void tgt; }); }
        else if (k === 'gannbox') { const xs = Math.min(a.x, b2.x); const xe = Math.max(a.x, b2.x); const ys = Math.min(a.y, b2.y); const ye = Math.max(a.y, b2.y); g.globalAlpha = 0.08; g.fillRect(xs, ys, xe - xs, ye - ys); g.globalAlpha = 1; g.strokeRect(xs, ys, xe - xs, ye - ys); [0.25, 0.382, 0.5, 0.618, 0.75].forEach((f) => { g.globalAlpha = 0.6; L({ x: xs + (xe - xs) * f, y: ys }, { x: xs + (xe - xs) * f, y: ye }); L({ x: xs, y: ys + (ye - ys) * f }, { x: xe, y: ys + (ye - ys) * f }); g.globalAlpha = 1; g.fillText(String(f), xs + (xe - xs) * f + 2, ys - 4); }); L({ x: xs, y: ye }, { x: xe, y: ys }); L({ x: xs, y: ys }, { x: xe, y: ye }); }
        else if (k === 'pitch') { if (c3) { const m = { x: (b2.x + c3.x) / 2, y: (b2.y + c3.y) / 2 }; L(a, m); L(b2, c3); ext(a, m, false); const dx = m.x - a.x; const dy = m.y - a.y; ext(b2, { x: b2.x + dx, y: b2.y + dy }, false); ext(c3, { x: c3.x + dx, y: c3.y + dy }, false); } else { L(a, b2); } }
        else if (k === 'xabcd') { drawXabcd(g, P, hiLite ? C.hi : onTheme(d.c || '#a78bfa')); }
        else if (k === 'wolfe') { g.beginPath(); P.forEach((q, i) => { if (!i) { g.moveTo(q.x, q.y); } else { g.lineTo(q.x, q.y); } }); g.stroke(); g.textAlign = 'center'; g.font = 'bold 12px ' + FONT(); P.forEach((q, i) => g.fillText(String(i + 1), q.x, q.y + (i % 2 ? 14 : -8))); g.textAlign = 'left'; if (P.length >= 3) { g.setLineDash([4, 4]); ext(P[0], P[2], false); } if (P.length >= 4) { ext(P[1], P[3], false); } if (P.length >= 5) { g.strokeStyle = '#f5a524'; ext(P[0], P[3], false); g.fillStyle = '#f5a524'; g.fillText(T('Target'), P[4].x + 6, P[4].y); } g.setLineDash([]); }
        else if (k === 'long' || k === 'short') {
          if (c3 || P.length >= 2) {
            const tgt = b2; const stp = c3 || { x: b2.x, y: a.y + (a.y - b2.y) / 2, p: a.p - (b2.p - a.p) / 2 }; const xs = a.x; const xe = Math.max(a.x + 80, b2.x, stp.x);
            g.globalAlpha = 0.18; g.fillStyle = C.up; g.fillRect(xs, Math.min(a.y, tgt.y), xe - xs, Math.abs(tgt.y - a.y)); g.fillStyle = C.dn; g.fillRect(xs, Math.min(a.y, stp.y), xe - xs, Math.abs(stp.y - a.y)); g.globalAlpha = 1;
            g.strokeStyle = C.neutral; L({ x: xs, y: a.y }, { x: xe, y: a.y });
            const gain = tgt.p - a.p; const risk = a.p - stp.p; const rr = risk ? Math.abs(gain / risk) : 0;
            g.font = 'bold 11px ' + FONT(); g.fillStyle = C.up; g.fillText(T('Target') + ' ' + fmtP(tgt.p) + ' (' + (a.p ? (gain / a.p * 100).toFixed(2) : '0') + '%)', xs + 4, tgt.y + (tgt.y < a.y ? 12 : -6));
            g.fillStyle = C.dn; g.fillText(T('Stop') + ' ' + fmtP(stp.p) + ' (' + (a.p ? (-risk / a.p * 100).toFixed(2) : '0') + '%)', xs + 4, stp.y + (stp.y < a.y ? 12 : -6));
            g.fillStyle = C.text; g.fillText((k === 'long' ? 'Long' : 'Short') + ' · R:R ' + rr.toFixed(2), xs + 4, a.y - 6);
          }
        }
        else if (k === 'text') { g.font = 'bold 13px sans-serif'; g.fillText(d.txt || 'Text', a.x, a.y); }
        else if (k === 'arrow') { L(a, b2); const an = Math.atan2(b2.y - a.y, b2.x - a.x); g.beginPath(); g.moveTo(b2.x, b2.y); g.lineTo(b2.x - 12 * Math.cos(an - 0.45), b2.y - 12 * Math.sin(an - 0.45)); g.lineTo(b2.x - 12 * Math.cos(an + 0.45), b2.y - 12 * Math.sin(an + 0.45)); g.closePath(); g.fill(); }
        else if (k === 'range' || k === 'drange') {
          const upR = b2.p >= a.p; g.strokeStyle = g.fillStyle = upR ? C.up : C.dn; g.globalAlpha = 0.15; g.fillRect(Math.min(a.x, b2.x), Math.min(a.y, b2.y), Math.max(30, Math.abs(b2.x - a.x)), Math.abs(b2.y - a.y)); g.globalAlpha = 1;
          L({ x: (a.x + b2.x) / 2, y: a.y }, { x: (a.x + b2.x) / 2, y: b2.y }); if (k === 'drange') { L({ x: a.x, y: (a.y + b2.y) / 2 }, { x: b2.x, y: (a.y + b2.y) / 2 }); }
          const dp = b2.p - a.p; g.font = 'bold 12px sans-serif'; let t = (dp >= 0 ? '+' : '') + fmtP(dp) + ' (' + (a.p ? (dp / a.p * 100).toFixed(2) : '0') + '%)';
          if (k === 'drange') { const nB = Math.abs(b2.i - a.i); let vol = 0; for (let i = Math.min(a.i, b2.i); i <= Math.max(a.i, b2.i); i++) { vol += (data.bars[i] || {}).v || 0; } t += ' · ' + nB + ' ' + T('bars') + ' · V ' + fmtV(vol); }
          g.fillText(t, Math.max(a.x, b2.x) + 6, b2.y);
        }
        g.restore();
      }
      function hit(x, yy, v) {
        if (!yMain || !S.shown) { return -1; }
        const y = yMain.y; const near2 = (px, py, qx, qy) => { const dx = qx - px; const dy = qy - py; const l2 = dx * dx + dy * dy; const t = l2 ? Math.max(0, Math.min(1, ((x - px) * dx + (yy - py) * dy) / l2)) : 0; return Math.hypot(px + t * dx - x, py + t * dy - yy) < 6; };
        const BOX = ['rect', 'range', 'drange', 'fib', 'fibext', 'fibchan', 'fibfan', 'fibarc', 'gannfan', 'gannbox', 'pitch', 'xabcd', 'wolfe', 'long', 'short', 'ellipse'];
        for (let i = drawings.length - 1; i >= 0; i--) {
          const d = drawings[i]; const P = d.pts.map((pt) => ({ x: xOf(idxOf(pt), v), y: y(pt.p) })); const a = P[0]; const b2 = P[1] || a;
          if ((d.k === 'hline' || d.k === 'cross') && Math.abs(yy - a.y) < 6) { return i; }
          if (d.k === 'hray' && Math.abs(yy - a.y) < 6 && x >= a.x - 6) { return i; }
          if ((d.k === 'vline' || d.k === 'cross') && Math.abs(x - a.x) < 6) { return i; }
          if (d.k === 'fibtime' && P.length > 1) { const u = idxOf(d.pts[1]) - idxOf(d.pts[0]) || 1; if (FIBN.some((n) => Math.abs(xOf(idxOf(d.pts[0]) + n * u, v) - x) < 5)) { return i; } }
          if (BOX.indexOf(d.k) >= 0) { const xs = Math.min(...P.map((q) => q.x)); const xe = Math.max(...P.map((q) => q.x)) + ((d.k === 'fib' && d.ext && d.ext !== 'none') || d.k === 'fibext' ? 4000 : 60); const ys = Math.min(...P.map((q) => q.y)); const ye = Math.max(...P.map((q) => q.y)); if (x >= xs - 4 && x <= xe && yy >= ys - 6 && yy <= ye + 6) { return i; } }
          if (d.k === 'text' && x >= a.x - 4 && x <= a.x + 120 && Math.abs(yy - a.y + 5) < 12) { return i; }
          for (let j = 0; j + 1 < P.length; j++) { if (near2(P[j].x, P[j].y, P[j + 1].x, P[j + 1].y)) { return i; } }
          if (d.k === 'chan' && P[2]) { const dy = P[2].y - a.y; if (near2(a.x, a.y + dy, b2.x, b2.y + dy)) { return i; } }
        }
        return -1;
      }
      function fibSettings(h, ev) {
        const d = drawings[h]; const isRet = d.k === 'fib'; const base = isRet ? FIBL.map((x) => x[0]) : FIBL.map((x) => x[0]).filter((f) => f <= 2.618);
        const cur = d.fl || (isRet ? FIBL.filter((x) => x[2]).map((x) => x[0]) : FIBX);
        pop(null, (p) => {
          const hd = document.createElement('h4'); hd.textContent = T('Fibonacci levels'); p.appendChild(hd);
          base.forEach((f) => row(p, [check(cur.indexOf(f) >= 0, (on) => { const s = new Set(d.fl || cur); if (on) { s.add(f); } else { s.delete(f); } d.fl = [...s].sort((q, w) => q - w); saveDrawings(); paint(); }), span(String(f), FIBC(f))]));
          if (isRet) {
            const ex = document.createElement('div'); ex.className = 'ssc-chips';
            [['none', '—', ''], ['left', '◂', T('Extend left')], ['right', '▸', T('Extend right')], ['both', '◂ ▸', T('Extend left') + ' · ' + T('Extend right')]].forEach((o) => { const c = document.createElement('button'); c.type = 'button'; c.textContent = o[1]; c.title = o[2]; c.className = (d.ext || 'none') === o[0] ? 'on' : ''; c.onclick = () => { d.ext = o[0]; saveDrawings(); paint(); ex.querySelectorAll('button').forEach((z) => z.classList.remove('on')); c.classList.add('on'); }; ex.appendChild(c); });
            p.appendChild(ex);
            row(p, [check(!!d.rev, (on) => { d.rev = on; saveDrawings(); paint(); }), span(T('Reverse'))]);
            row(p, [check(d.price !== false, (on) => { d.price = on; saveDrawings(); paint(); }), span(T('Prices on the levels'))]);
          } else {
            row(p, [check(d.ext !== 'none', (on) => { d.ext = on ? 'right' : 'none'; saveDrawings(); paint(); }), span(T('Extend right'))]);
          }
        }, { left: ev.clientX, bottom: ev.clientY });
      }

      // ---------- mouse ----------
      let drag = null;
      can.addEventListener('mousemove', (e) => {
        const r = can.getBoundingClientRect(); mouse = { x: (e.clientX - r.left) / zf, y: (e.clientY - r.top) / zf }; const v = visible(); hover = Math.min(data.bars.length - 1, iOf(Math.min(mouse.x, plotW() - 1), v));
        if (drag) { const bw = plotW() / v.n; const dBars = Math.round((mouse.x - drag.x) / bw); view.end = Math.max(0, Math.min(data.bars.length - 10, drag.end + dBars)); }
        can.style.cursor = drag ? 'grabbing' : S.tool ? 'crosshair' : hit(mouse.x, mouse.y, v) >= 0 ? 'pointer' : 'crosshair';
        paintSoon();
      });
      can.addEventListener('mouseleave', () => { mouse = null; hover = -1; drag = null; paintSoon(); });
      can.addEventListener('mousedown', (e) => {
        if (e.button !== 0) { return; } const r = can.getBoundingClientRect(); const x = (e.clientX - r.left) / zf; const yy = (e.clientY - r.top) / zf; const v = visible();
        if (S.tool && yMain && yy <= yMain.bot + 6 && x < plotW()) {
          const t = TOOLS.find((q) => q[0] === S.tool); const pt = ptAt(x, yy, v);
          if (!pending) { pending = { pts: [pt] }; } else { pending.pts.push(pt); }
          if (pending.pts.length >= t[3]) {
            const d = { k: S.tool, pts: pending.pts, c: S.tool === 'xabcd' ? '#a78bfa' : '#4ea1ff' }; pending = null;
            if (d.k === 'fib') { d.fl = FIBL.filter((q) => q[2]).map((q) => q[0]); d.ext = 'none'; }
            const done = () => { drawings.push(d); saveDrawings(); sel = drawings.length - 1; paint(); };
            if (d.k === 'text') { STS.prompt(T('Text'), T('Text on the chart'), '', T('Add')).then((txt) => { if (txt) { d.txt = txt; done(); } }); } else { done(); }
            if (!e.shiftKey) { S.tool = null; paintBar(); }
          }
          paint(); return;
        }
        const h = hit(x, yy, v); sel = h; if (h < 0) { drag = { x, end: view.end }; } paint();
      });
      window.addEventListener('mouseup', () => { drag = null; });
      can.addEventListener('dblclick', () => { view = { n: 90, end: 0 }; paint(); });
      can.addEventListener('contextmenu', (e) => {
        const r = can.getBoundingClientRect(); const h = hit((e.clientX - r.left) / zf, (e.clientY - r.top) / zf, visible());
        if (h < 0) {   // 2.4.7: not on a drawing: the chart's own menu (it was the browser's)
          e.preventDefault(); e.stopPropagation();
          STS.menu(e.clientX, e.clientY, [{ header: sym + ' · ' + ivLabel() },
            { label: T('Pro Chart window (all tools)'), icon: '↗', shortcut: 'Ctrl+G', run: () => openPro(false) },
            { label: T('Full Pro Chart screen'), run: () => openPro(true) },
            '-', { label: T('Reset the view'), icon: '↺', run: () => { view = { n: 90, end: 0 }; paint(); } }]);
          return;
        }
        e.preventDefault(); e.stopPropagation(); sel = h; paint();
        const d = drawings[h]; const fibLike = d.k === 'fib' || d.k === 'fibext';
        STS.menu(e.clientX, e.clientY, [
          { label: T('Fibonacci levels') + '…', hidden: !fibLike, run: () => fibSettings(h, e) },
          { label: T('Delete drawing'), icon: '🗑', run: () => { drawings.splice(h, 1); sel = -1; saveDrawings(); paint(); } },
          { label: T('Colour') + '…', run: () => { const cs = ['#4ea1ff', '#22c58b', '#f0506e', '#f5a524', '#a78bfa', '#ffffff']; const i2 = cs.indexOf(drawings[h].c); drawings[h].c = cs[(i2 + 1) % cs.length]; saveDrawings(); paint(); } }]);
      });
      can.addEventListener('wheel', (e) => { e.preventDefault(); const f = e.deltaY > 0 ? 1.15 : 1 / 1.15; view.n = Math.max(15, Math.min(Math.max(15, data.bars.length), Math.round(view.n * f))); paintSoon(); }, { passive: false });
      root.tabIndex = 0;
      const act = { root: root, panel: b.closest('.sx-panel') || root, run: () => openPro(false) };
      ACT = act; act.panel.addEventListener('mousedown', () => { ACT = act; }, true);
      root.addEventListener('keydown', (e) => { if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && String(e.key).toLowerCase() === 'g') { e.preventDefault(); e.stopPropagation(); openPro(false); return; } if ((e.key === 'Delete' || e.key === 'Backspace') && sel >= 0) { drawings.splice(sel, 1); sel = -1; saveDrawings(); paint(); e.preventDefault(); } if (e.key === 'Escape') { pending = null; S.tool = null; paintBar(); paint(); } });

      // ---------- live data ----------
      let lastSig = '';
      function reload(reset) {
        data = series(sym, S.iv); if (reset) { view = { n: 90, end: 0 }; pending = null; }
        lastSig = dataSig() + (data.demo ? 'd' : ''); setTitle(); paintBar(); layout();
      }
      const rp = () => { if (!root.isConnected) { LIVE.delete(rp); return; } paintBar(); layout(); }; LIVE.add(rp);
      const tick = setInterval(() => {
        if (!root.isConnected) { clearInterval(tick); LIVE.delete(rp); return; }
        const d2 = series(sym, S.iv); const old = data; data = d2; const s2 = dataSig() + (d2.demo ? 'd' : '');
        if (s2 !== lastSig || d2.demo !== old.demo) { const grew = d2.bars.length - old.bars.length; lastSig = s2; if (grew > 0 && view.end > 0) { view.end += grew; } setTitle(); paintBar(); paint(); } else { data = old; }
      }, 1000);
      const ro = new ResizeObserver(() => layout()); ro.observe(cv);
      reload(true); setTimeout(layout, 30);
    } });
  }
  STS.smartChart = open;

  // 2.4.7: Ctrl+G opens the full Pro Chart from the context chart. It acts on the context chart that was opened or
  // clicked last, until something else is clicked or another key is pressed outside it - so the keys of Market Watch,
  // the Scanner and the other windows keep doing what they did.
  let ACT = null;
  const own = (t) => !!(t && t.nodeType === 1 && (ACT.panel.contains(t) || (t.closest && t.closest('.ssc-pop, .sx-menu'))));   // the chart's window, its pop-ups and its menu
  document.addEventListener('mousedown', (e) => { if (ACT && !own(e.target)) { ACT = null; } }, true);
  document.addEventListener('keydown', (e) => {
    if (!ACT) { return; } if (!ACT.root.isConnected) { ACT = null; return; }
    const k = String(e.key || '').toLowerCase(); if (k === 'control' || k === 'shift' || k === 'alt' || k === 'meta') { return; }
    const t = e.target; const inside = own(t);
    if (e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && k === 'g') {
      if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) { return; }
      e.preventDefault(); e.stopImmediatePropagation(); ACT.run(); return;
    }
    if (!inside) { ACT = null; }
  }, true);
  // the Pro Chart screen at the context chart's interval, as soon as its view exists
  function proIv(iv) { let n = 0; const t = setInterval(() => { n += 1; const c = typeof VIEWS !== 'undefined' && VIEWS.chart && VIEWS.chart.inst; if (c && c.setState) { clearInterval(t); if ((c.state || {}).interval !== iv) { c.setState({ interval: iv, sel: null }); } } else if (n > 80) { clearInterval(t); } }, 50); }

  // right-click › Pro Chart (and its 1 min / 15 min / daily / weekly items) opens the Smart chart; the full Pro Chart window
  // stays in the same menu as "Pro Chart window (all tools)"
  const VW = typeof VIEWS !== 'undefined' ? VIEWS : null;
  const W = VW && VW.watch && VW.watch.cls && VW.watch.cls.prototype;
  if (W && W.openWin && !W.__sts22smart) {
    const o0 = W.openWin;
    W.openWin = function (type, sym, extra) {
      if (type === 'pc' && !(STS.detach && STS.detach.solo) && !(extra && extra.full)) { open(sym, extra && extra.iv); try { this.setState({ menu: '', ctx: '' }); } catch (e) { /* none */ } return; }
      if (type === 'pc' && extra && extra.full && STS.floatChart) { STS.floatChart(sym); try { this.setState({ menu: '', ctx: '' }); } catch (e) { /* none */ } return; }
      return o0.apply(this, arguments);
    };
    W.__sts22smart = 1;
  }
})();

