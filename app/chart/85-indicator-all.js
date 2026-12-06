/* STS 1.9.3 — owner's single list of indicators (2026-11-24): one group "All indicators" at the top of the Pro Chart
 * indicator list, in the owner's order, every item working. New here: TMA, Fractals, Price Channel, Accelerator, Fisher
 * transform, Relative Vigor Index, Rainbow oscillator, Volume ROC, NATR, Trend Intensity Index, Schaff Trend Cycle,
 * Hilbert transform (instantaneous trendline), Dominant cycle, Cyber cycle, DeMark pivots, VWAP bands, order flow /
 * delta volume / cumulative delta (estimated from each bar's close location × volume), market profile and TPO profile
 * (time at price) on the chart, Smart Money Concepts on the chart (swing structure, BOS, CHOCH, fair value gaps, order
 * blocks), footprint and liquidity heatmap windows from the live trades and order book, McClellan oscillator /
 * summation and High-Low index (market internals window).
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el;
  const C = VW.chart.cls.prototype; const inst = () => VW.chart.inst;
  const nul = (n) => new Array(n).fill(null);
  const L = (a, d) => { const v = Array.isArray(a) ? a.find((x) => x != null) : a; return Math.max(1, Math.round(Number(v) || d)); };
  const sma = (a, n) => { const o = nul(a.length); let s = 0; let bad = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v == null) { bad++; } else { s += v; } if (i >= n) { const u = a[i - n]; if (u == null) { bad--; } else { s -= u; } } if (i >= n - 1 && !bad) { o[i] = s / n; } } return o; };
  const ema = (a, n) => { const o = nul(a.length); const k = 2 / (n + 1); let e = null; let s = 0; let c = 0; for (let i = 0; i < a.length; i++) { const x = a[i]; if (x == null) { continue; } if (e == null) { s += x; c++; if (c === n) { e = s / n; o[i] = e; } } else { e = x * k + e * (1 - k); o[i] = e; } } return o; };
  const vol = (F) => F.Volume.map((v) => (v == null ? 0 : v));
  const clv = (F) => F.Close.map((c, i) => (F.High[i] - F.Low[i] ? ((c - F.Low[i]) - (F.High[i] - c)) / (F.High[i] - F.Low[i]) : 0));
  const hhv = (a, n, i) => { let m = -Infinity; for (let j = Math.max(0, i - n + 1); j <= i; j++) { if (a[j] != null && a[j] > m) { m = a[j]; } } return m; };
  const llv = (a, n, i) => { let m = Infinity; for (let j = Math.max(0, i - n + 1); j <= i; j++) { if (a[j] != null && a[j] < m) { m = a[j]; } } return m; };
  const med = (F) => F.High.map((h, i) => (h + F.Low[i]) / 2);

  STS.proFns = Object.assign(STS.proFns || {}, {
    TMA: (a) => { const n = L(a[1], 20); const h = Math.ceil((n + 1) / 2); return sma(sma(a[0], h), h); },
    FRACTALUP: (a, F, n) => { const o = nul(n); let last = null; for (let i = 0; i < n; i++) { const j = i - 2; if (j >= 2 && F.High[j] > F.High[j - 1] && F.High[j] > F.High[j - 2] && F.High[j] >= F.High[j + 1] && F.High[j] >= F.High[j + 2]) { last = F.High[j]; } o[i] = last; } return o; },
    FRACTALDN: (a, F, n) => { const o = nul(n); let last = null; for (let i = 0; i < n; i++) { const j = i - 2; if (j >= 2 && F.Low[j] < F.Low[j - 1] && F.Low[j] < F.Low[j - 2] && F.Low[j] <= F.Low[j + 1] && F.Low[j] <= F.Low[j + 2]) { last = F.Low[j]; } o[i] = last; } return o; },
    FISHER: (a, F, n) => { const k = L(a[0], 9); const m = med(F); const o = nul(n); let v = 0; let f = 0; for (let i = 0; i < n; i++) { if (i < k - 1) { continue; } const hh = hhv(m, k, i); const ll = llv(m, k, i); const x = hh - ll ? 0.66 * ((m[i] - ll) / (hh - ll) - 0.5) + 0.67 * v : 0; v = Math.max(-0.999, Math.min(0.999, x)); f = 0.5 * Math.log((1 + v) / (1 - v)) + 0.5 * f; o[i] = f; } return o; },
    RVI: (a, F, n) => { const k = L(a[0], 10); const num = F.Close.map((c, i) => c - F.Open[i]); const den = F.High.map((h, i) => h - F.Low[i]); const sw = (s, i) => (i < 3 ? null : (s[i] + 2 * s[i - 1] + 2 * s[i - 2] + s[i - 3]) / 6); const nn = num.map((_, i) => sw(num, i)); const dd = den.map((_, i) => sw(den, i)); const sn = sma(nn, k); const sd = sma(dd, k); return sn.map((x, i) => (x == null || !sd[i] ? null : x / sd[i])); },
    RAINBOW: (a, F, n) => { const c = F.Close; const lines = []; let s = c; for (let k = 0; k < 10; k++) { s = sma(s, 2); lines.push(s); } return c.map((x, i) => { const vs = lines.map((l) => l[i]); if (vs.some((v) => v == null) || i < 10) { return null; } const avg = vs.reduce((p, q) => p + q, 0) / 10; const hh = hhv(c, 10, i); const ll = llv(c, 10, i); return hh - ll ? (100 * (x - avg)) / (hh - ll) : 0; }); },
    TII: (a, F, n) => { const k = L(a[0], 60); const m = Math.max(1, Math.round(k / 2)); const s = sma(F.Close, k); return F.Close.map((c, i) => { if (i < k + m - 2 || s[i] == null) { return null; } let up = 0; let dn = 0; for (let j = i - m + 1; j <= i; j++) { if (s[j] == null) { return null; } const d = F.Close[j] - s[j]; if (d > 0) { up += d; } else { dn -= d; } } return up + dn ? (100 * up) / (up + dn) : 50; }); },
    STC: (a, F, n) => { const c = F.Close; const m = ema(c, 23).map((x, i, A) => null); const e1 = ema(c, 23); const e2 = ema(c, 50); const mac = e1.map((x, i) => (x == null || e2[i] == null ? null : x - e2[i])); const k = 10; const st = (s) => { const o = nul(n); let p = null; for (let i = 0; i < n; i++) { if (s[i] == null) { continue; } const hh = hhv(s, k, i); const ll = llv(s, k, i); const raw = hh - ll ? ((s[i] - ll) / (hh - ll)) * 100 : (p == null ? 50 : p); p = p == null ? raw : p + 0.5 * (raw - p); o[i] = p; } return o; }; void m; return st(st(mac)); },
    HTTREND: (a, F, n) => { const p = med(F); const o = nul(n); const al = 0.07; for (let i = 0; i < n; i++) { if (i < 7) { o[i] = p[i]; continue; } o[i] = (al - (al * al) / 4) * p[i] + 0.5 * al * al * p[i - 1] - (al - 0.75 * al * al) * p[i - 2] + 2 * (1 - al) * o[i - 1] - (1 - al) * (1 - al) * o[i - 2]; } return o; },
    CYBER: (a, F, n) => { const p = med(F); const al = 0.07; const sm = p.map((x, i) => (i < 3 ? x : (p[i] + 2 * p[i - 1] + 2 * p[i - 2] + p[i - 3]) / 6)); const o = nul(n); for (let i = 0; i < n; i++) { if (i < 7) { o[i] = (p[i] - 2 * (p[i - 1] || p[i]) + (p[i - 2] || p[i])) / 4; continue; } o[i] = (1 - 0.5 * al) * (1 - 0.5 * al) * (sm[i] - 2 * sm[i - 1] + sm[i - 2]) + 2 * (1 - al) * o[i - 1] - (1 - al) * (1 - al) * o[i - 2]; } return o; },
    DCPERIOD: (a, F, n) => { const cy = STS.proFns.CYBER(a, F, n); const o = nul(n); for (let i = 40; i < n; i++) { let best = 10; let bv = -Infinity; for (let lag = 6; lag <= 40; lag++) { let s = 0; for (let j = i - 40 + lag; j <= i; j++) { s += (cy[j] || 0) * (cy[j - lag] || 0); } if (s > bv) { bv = s; best = lag; } } o[i] = best; } return sma(o, 5); },
    DEMARK: (a, F, n) => { const which = L(a[0], 0); return F.Close.map((c, i) => { if (!i) { return null; } const O = F.Open[i - 1]; const H = F.High[i - 1]; const Lo = F.Low[i - 1]; const Cc = F.Close[i - 1]; const X = Cc < O ? H + 2 * Lo + Cc : Cc > O ? 2 * H + Lo + Cc : H + Lo + 2 * Cc; return which === 1 ? X / 2 - Lo : which === 2 ? X / 2 - H : X / 4; }); },
    DELTA: (a, F, n) => { const v = vol(F); return clv(F).map((x, i) => x * v[i]); },
    CUMDELTA: (a, F, n) => { const v = vol(F); let s = 0; return clv(F).map((x, i) => (s += x * v[i])); },
    BUYVOL: (a, F, n) => { const v = vol(F); return clv(F).map((x, i) => ((x + 1) / 2) * v[i]); },
    SELLVOL: (a, F, n) => { const v = vol(F); return clv(F).map((x, i) => ((1 - x) / 2) * v[i]); },
    VWAPDEV: (a, F, n) => { const k = L(a[0], 20); const mult = Number((a[1] || []).find((x) => x != null) || 0); const v = vol(F); const tp = F.Close.map((c, i) => (F.High[i] + F.Low[i] + c) / 3); return tp.map((x, i) => { if (i < k - 1) { return null; } let sv = 0; let spv = 0; for (let j = i - k + 1; j <= i; j++) { sv += v[j]; spv += tp[j] * v[j]; } if (!sv) { return null; } const vw = spv / sv; let q = 0; for (let j = i - k + 1; j <= i; j++) { q += v[j] * (tp[j] - vw) * (tp[j] - vw); } return vw + mult * Math.sqrt(q / sv); }); },
  });
  const SPEC = { TMA: [2, 2, 'Triangular moving average', 'TMA(Price, Length)', 'series'], FRACTALUP: [0, 0, 'Last up fractal (resistance)', 'FractalUp()', 'series'], FRACTALDN: [0, 0, 'Last down fractal (support)', 'FractalDn()', 'series'], FISHER: [0, 1, 'Fisher transform', 'Fisher(9)', 'osc'], RVI: [0, 1, 'Relative vigor index', 'RVI(10)', 'osc'], RAINBOW: [0, 0, 'Rainbow oscillator', 'Rainbow()', 'osc'],
    TII: [0, 1, 'Trend intensity index', 'TII(60)', 'osc'], STC: [0, 0, 'Schaff trend cycle', 'STC()', 'osc'], HTTREND: [0, 0, 'Hilbert instantaneous trendline', 'HTTrend()', 'series'], CYBER: [0, 0, 'Cyber cycle', 'Cyber()', 'osc'], DCPERIOD: [0, 0, 'Dominant cycle period (bars)', 'DCPeriod()', 'osc'], DEMARK: [0, 1, 'DeMark pivot: 0 = P, 1 = R1, 2 = S1', 'DeMark(0)', 'series'],
    DELTA: [0, 0, 'Delta volume (estimated)', 'Delta()', 'osc'], CUMDELTA: [0, 0, 'Cumulative delta (estimated)', 'CumDelta()', 'osc'], BUYVOL: [0, 0, 'Buy volume (estimated)', 'BuyVol()', 'osc'], SELLVOL: [0, 0, 'Sell volume (estimated)', 'SellVol()', 'osc'], VWAPDEV: [0, 2, 'VWAP ± k standard deviations', 'VWAPDev(20, 2)', 'series'] };
  [VW.chart, VW.formula].forEach((V) => { if (!V || !V.cls) { return; } const p = V.cls.prototype; if (p.fnSpec && !p.__sts193spec) { const s0 = p.fnSpec; p.fnSpec = function () { return Object.assign({}, s0.call(this), SPEC); }; const n0 = p.fnName; p.fnName = function (u) { return SPEC[u] ? SPEC[u][3].split('(')[0] : n0.call(this, u); }; p.__sts193spec = 1; } });
  const NEW = {
    p_tma: 'Plot1(TMA(Close, 20), "TMA 20");', p_fractals: 'Plot1(FractalUp(), "Fractal high");\nPlot2(FractalDn(), "Fractal low");', p_pchan: 'Plot1(Highest(High, 20)[1], "Upper");\nPlot2(Lowest(Low, 20)[1], "Lower");\nPlot3((Highest(High, 20)[1] + Lowest(Low, 20)[1]) / 2, "Middle");',
    p_ac: 'Vars: AO(0);\nAO = Average((High + Low) / 2, 5) - Average((High + Low) / 2, 34);\nPlot1(AO - Average(AO, 5), "AC");\nPlot2(0, "0");', p_fisher: 'Vars: FT(0);\nFT = Fisher(9);\nPlot1(FT, "Fisher");\nPlot2(FT[1], "Trigger");\nPlot3(0, "0");',
    p_rvi: 'Vars: R(0);\nR = RVI(10);\nPlot1(R, "RVI");\nPlot2((R + 2 * R[1] + 2 * R[2] + R[3]) / 6, "Signal");\nPlot3(0, "0");', p_rainbow: 'Plot1(Rainbow(), "Rainbow osc.");\nPlot2(0, "0");',
    p_vroc: 'Plot1(ROC(Volume, 14), "Volume ROC %");\nPlot2(0, "0");', p_natr: 'Plot1(ATR(14) / Close * 100, "NATR %");', p_tii: 'Plot1(TII(60), "TII");\nPlot2(80, "80");\nPlot3(20, "20");',
    p_stc: 'Plot1(STC(), "STC");\nPlot2(75, "75");\nPlot3(25, "25");', p_ht: 'Plot1(HTTrend(), "Hilbert trendline");', p_dcycle: 'Plot1(DCPeriod(), "Dominant cycle (bars)");', p_cyber: 'Vars: CC(0);\nCC = Cyber();\nPlot1(CC, "Cyber cycle");\nPlot2(CC[1], "Trigger");\nPlot3(0, "0");',
    p_pivdm: 'Plot1(DeMark(0), "P");\nPlot2(DeMark(1), "R1");\nPlot3(DeMark(2), "S1");', p_vwapb: 'Plot1(VWAPDev(20, 0), "VWAP");\nPlot2(VWAPDev(20, 1), "+1σ");\nPlot3(VWAPDev(20, -1), "-1σ");\nPlot4(VWAPDev(20, 2), "+2σ");\nPlot5(VWAPDev(20, -2), "-2σ");',
    p_oflow: 'Plot1(BuyVol(), "Buy volume");\nPlot2(SellVol(), "Sell volume");', p_delta: 'Plot1(Delta(), "Delta volume");\nPlot2(0, "0");', p_cdelta: 'Vars: CD(0);\nCD = CumDelta();\nPlot1(CD, "Cumulative delta");\nPlot2(XAverage(CD, 20), "EMA 20");',
  };
  if (STS.chartCatalog) { Object.assign(STS.chartCatalog, NEW); }

  // ---------------- the one list ----------------
  const ONE = [
    ['SMA', 'sma'], ['EMA', 'ema'], ['WMA', 'wma'], ['HMA', 'hma'], ['TMA', 'p_tma'], ['VWAP', 'vwap'], ['VWMA', 'vwma'], ['DEMA', 'dema'], ['TEMA', 'tema'], ['KAMA', 'kama'], ['ALMA', 'alma'], ['Moving Average Envelope', 'env'],
    ['Bollinger Bands', 'bb'], ['Bollinger %B', 'bbp'], ['Bollinger Band Width', 'p_bbw'], ['Parabolic SAR', 'psar'], ['SuperTrend', 'supertrend'], ['Ichimoku Cloud', 'ichimoku'], ['Aroon Up', 'p_aroonup'], ['Aroon Down', 'p_aroondn'], ['Aroon Oscillator', 'p_aroonosc'],
    ['Zig Zag', 'zigzag'], ['Alligator', 'p_alligator'], ['Fractals', 'p_fractals'], ['Donchian Channel', 'dc'], ['Keltner Channel', 'kc'], ['Price Channel', 'p_pchan'], ['Linear Regression', 'linreg'], ['Regression Slope', 'p_lrslope'],
    ['RSI', 'rsi'], ['Stochastic Oscillator', 'stoch'], ['Stochastic RSI', 'stochrsi'], ['MACD', 'macd'], ['MACD Histogram', 'p_macdh'], ['Momentum', 'mom'], ['ROC', 'roc'], ['PPO', 'ppo'], ['CCI', 'cci'], ['Williams %R', 'wr'], ['TRIX', 'trix'], ['Ultimate Oscillator', 'uo'],
    ['Chande Momentum Oscillator', 'p_cmo'], ['Detrended Price Oscillator', 'dpo'], ['Awesome Oscillator', 'ao'], ['Accelerator Oscillator', 'p_ac'], ['Fisher Transform', 'p_fisher'], ['Coppock Curve', 'coppock'], ['Relative Vigor Index', 'p_rvi'], ['Elder Ray Index', 'p_elder'], ['Rainbow Oscillator', 'p_rainbow'],
    ['Volume', 'volume'], ['Volume Moving Average', 'p_volma'], ['On Balance Volume (OBV)', 'obv'], ['Accumulation Distribution', 'ad'], ['Chaikin Money Flow', 'cmf'], ['Chaikin Oscillator', 'p_chaikinosc'], ['Money Flow Index (MFI)', 'mfi'], ['Ease of Movement (EMV)', 'eom'],
    ['Volume Oscillator', 'vosc'], ['Positive Volume Index (PVI)', 'p_pvi'], ['Negative Volume Index (NVI)', 'nvi'], ['Price Volume Trend (PVT)', 'pvt'], ['Force Index', 'fi'], ['Klinger Oscillator', 'klinger'], ['Volume Rate of Change', 'p_vroc'],
    ['ATR', 'atr'], ['NATR', 'p_natr'], ['Historical Volatility', 'hv'], ['Standard Deviation', 'stdev'], ['Chaikin Volatility', 'p_chaikinvol'], ['Volatility Ratio', 'p_volratio'], ['Ulcer Index', 'ulcer'],
    ['ADX', 'adx'], ['DMI', 'p_dmi'], ['DI+', 'p_pdi'], ['DI-', 'p_mdi'], ['Vortex Indicator', 'vortex'], ['Trend Intensity Index', 'p_tii'], ['Choppiness Index', 'chop'],
    ['Advance Decline Line', 'panel_adline', 'panel'], ['Advance Decline Ratio', 'panel_adratio', 'panel'], ['McClellan Oscillator', 'panel_mcclellan', 'panel'], ['McClellan Summation Index', 'panel_mcsum', 'panel'], ['Arms Index (TRIN)', 'panel_trin', 'panel'], ['High-Low Index', 'panel_hlindex', 'panel'], ['New Highs-New Lows', 'panel_nhnl', 'panel'],
    ['Schaff Trend Cycle', 'p_stc'], ['Hilbert Transform', 'p_ht'], ['Dominant Cycle', 'p_dcycle'], ['Cyber Cycle', 'p_cyber'],
    ['Pivot Points', 'pivots'], ['Classic Pivot Points', 'pivots'], ['Fibonacci Pivot Points', 'pivfib'], ['Camarilla Pivot Points', 'pivcam'], ['Woodie Pivot Points', 'pivwoodie'], ['Demark Pivot Points', 'p_pivdm'],
    ['Fibonacci Retracement', 'tool_Fibonacci_retracement', 'tool'], ['Fibonacci Extension', 'tool_Trend_based_Fibonacci_extension', 'tool'], ['Gann Fan', 'tool_Gann_fan', 'tool'], ['Gann Grid', 'tool_Gann_box', 'tool'], ['Andrews Pitchfork', 'tool_Andrews_pitchfork', 'tool'],
    ['Volume Profile', 'vprofile', 'overlay'], ['Market Profile', 'mprofile', 'overlay'], ['TPO Profile', 'tpo', 'overlay'], ['Anchored VWAP', 'tool_Anchored_VWAP', 'tool'], ['VWAP Bands', 'p_vwapb'],
    ['Order Flow', 'p_oflow'], ['Delta Volume', 'p_delta'], ['Cumulative Delta', 'p_cdelta'], ['Footprint Chart', 'panel_footprint', 'panel'], ['Liquidity Heatmap', 'panel_liqheat', 'panel'],
    ['Smart Money Concepts (SMC)', 'smc', 'overlay'], ['Fair Value Gap (FVG)', 'smc_fvg', 'overlay'], ['Order Blocks', 'smc_ob', 'overlay'], ['Break of Structure (BOS)', 'smc_bos', 'overlay'], ['Change of Character (CHOCH)', 'smc_choch', 'overlay'],
    ['Doji', 'c_doji', 'layer:candles'], ['Hammer', 'c_hammer', 'layer:candles'], ['Hanging Man', 'c_star', 'layer:candles'], ['Morning Star', 'c_mstar', 'layer:candles'], ['Evening Star', 'c_mstar', 'layer:candles'], ['Engulfing Pattern', 'c_engulf', 'layer:candles'], ['Harami', 'c_harami', 'layer:candles'],
    ['Piercing Pattern', 'c_pierce', 'layer:candles'], ['Dark Cloud Cover', 'c_pierce', 'layer:candles'], ['Three White Soldiers', 'c_soldiers', 'layer:candles'], ['Three Black Crows', 'c_soldiers', 'layer:candles'], ['Spinning Top', 'c_spin', 'layer:candles'], ['Marubozu', 'c_maru', 'layer:candles'],
  ];
  const AR = { 'All indicators': 'كل المؤشرات', TMA: 'المتوسط المثلثي TMA', Fractals: 'الفراكتلات', 'Price Channel': 'قناة السعر', 'Accelerator Oscillator': 'مذبذب التسارع', 'Fisher Transform': 'تحويل فيشر', 'Relative Vigor Index': 'مؤشر القوة النسبية للحيوية', 'Rainbow Oscillator': 'مذبذب قوس قزح',
    'Volume Rate of Change': 'معدل تغير الحجم', NATR: 'ATR النسبي', 'Trend Intensity Index': 'مؤشر شدة الاتجاه', 'McClellan Oscillator': 'مذبذب ماكليلان', 'McClellan Summation Index': 'مؤشر تجميع ماكليلان', 'High-Low Index': 'مؤشر القمم والقيعان', 'Schaff Trend Cycle': 'دورة اتجاه شاف', 'Hilbert Transform': 'تحويل هيلبرت',
    'Dominant Cycle': 'الدورة السائدة', 'Cyber Cycle': 'الدورة السيبرانية', 'Pivot Points': 'نقاط الارتكاز', 'Classic Pivot Points': 'نقاط الارتكاز الكلاسيكية', 'Fibonacci Pivot Points': 'نقاط ارتكاز فيبوناتشي', 'Camarilla Pivot Points': 'نقاط ارتكاز كاماريلا', 'Woodie Pivot Points': 'نقاط ارتكاز وودي', 'Demark Pivot Points': 'نقاط ارتكاز ديمارك',
    'Market Profile': 'ملف السوق', 'TPO Profile': 'ملف TPO', 'Anchored VWAP': 'VWAP المثبت', 'VWAP Bands': 'نطاقات VWAP', 'Order Flow': 'تدفق الأوامر', 'Delta Volume': 'دلتا الحجم', 'Cumulative Delta': 'الدلتا التراكمية', 'Footprint Chart': 'مخطط البصمة', 'Liquidity Heatmap': 'خريطة السيولة الحرارية',
    'Smart Money Concepts (SMC)': 'مفاهيم الأموال الذكية SMC', 'Fair Value Gap (FVG)': 'فجوة القيمة العادلة FVG', 'Order Blocks': 'كتل الأوامر', 'Break of Structure (BOS)': 'كسر الهيكل BOS', 'Change of Character (CHOCH)': 'تغير الطابع CHOCH', Doji: 'دوجي', Hammer: 'المطرقة', 'Hanging Man': 'الرجل المعلق',
    'Morning Star': 'نجمة الصباح', 'Evening Star': 'نجمة المساء', 'Engulfing Pattern': 'نموذج الابتلاع', Harami: 'هارامي', 'Piercing Pattern': 'نموذج الاختراق', 'Dark Cloud Cover': 'غطاء السحابة الداكنة', 'Three White Soldiers': 'الجنود البيض الثلاثة', 'Three Black Crows': 'الغربان السود الثلاثة', 'Spinning Top': 'القمة الدوارة', Marubozu: 'ماروبوزو',
    'Gann Grid': 'شبكة جان', 'Regression Slope': 'ميل الانحدار', 'Elder Ray Index': 'مؤشر أشعة إلدر', 'Volume Moving Average': 'متوسط الحجم', DMI: 'مؤشر الحركة الاتجاهية', 'DI+': 'DI+', 'DI-': 'DI-' };
  STS.i18n.add(AR);
  const lib1 = C.library;
  C.library = function () { const ar = STS.i18n.lang() === 'ar'; return [{ id: 'g_all', name: ar ? AR['All indicators'] : 'All indicators', items: ONE.map((x) => [x[1], ar ? (AR[x[0]] || STS.i18n.t(x[0])) : x[0], '', x[2] || 'live']) }].concat(lib1.call(this)); };
  STS.chartOneList = ONE;

  // ---------------- list items that open windows / overlays ----------------
  const rv = C.renderVals;
  C.renderVals = function () {
    const v = rv.apply(this, arguments);
    try {
      const st = this.state || {}; const added = st.added || {};
      ['panel_footprint', 'panel_liqheat', 'panel_mcclellan', 'panel_mcsum', 'panel_hlindex'].forEach((k) => { if (added[k]) { const a = Object.assign({}, added); delete a[k]; setTimeout(() => { this.setState({ added: a, menu: '' }); if (k === 'panel_footprint') { openFootprint(); } else if (k === 'panel_liqheat') { openHeat(); } else if (STS.marketInternals) { STS.marketInternals(k.slice(6)); } }, 0); } });
      if (Array.isArray(v.libItems)) { const kind = {}; ONE.forEach((x) => { kind[x[0]] = x[2] || 'live'; kind[AR[x[0]] || ''] = x[2] || 'live'; }); v.libItems.forEach((x) => { const k = kind[x.name]; if (k === 'tool') { x.tag = T('DRAWING TOOL'); x.tagColor = 'var(--s2)'; } else if (k === 'panel') { x.tag = T('WINDOW'); x.tagColor = 'var(--s4)'; } else if (k === 'overlay') { x.tag = T('ON CHART'); x.tagColor = 'var(--up)'; } }); }
    } catch (e) { /* keep the chart */ }
    requestAnimationFrame(paintOverlays);
    return v;
  };

  // ---------------- market / TPO profile and Smart Money Concepts on the price chart ----------------
  let ov = null;
  function paintOverlays() {
    const c = inst(); const A = (c && c.state && c.state.added) || {}; const XS = ['smc_sweep', 'smc_eqhl', 'smc_pd', 'smc_mit', 'smc_brk', 'smc_mss']; const on = STS.view() === 'chart' && (A.mprofile || A.tpo || A.smc || A.smc_fvg || A.smc_ob || A.smc_bos || A.smc_choch || XS.some((q) => A[q]));
    if (!on) { if (ov) { ov.style.display = 'none'; } return; }
    const G = STS.draw && STS.draw.geo ? STS.draw.geo() : null; if (!G || !G.bars.length) { return; }
    if (!ov || !ov.isConnected) { ov = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ov.setAttribute('class', 'sx-draw sx-smc'); STS.layer().insertBefore(ov, STS.layer().firstChild); }
    ov.style.display = ''; Object.assign(ov.style, { position: 'fixed', left: G.r.left + 'px', top: G.r.top + 'px', width: G.r.width + 'px', height: G.r.height + 'px', pointerEvents: 'none' });
    ov.setAttribute('viewBox', G.r.left + ' ' + G.r.top + ' ' + G.r.width + ' ' + G.r.height);
    const bars = G.bars; const off = G.off; let h = '';
    const X = (i) => G.i2x(i + off); const Y = (p) => G.p2y(p);
    // market profile / TPO: how many bars traded at each price (time at price), value area 70%, POC
    if (A.mprofile || A.tpo) {
      const lo = Math.min(...bars.map((b) => b[4])); const hi = Math.max(...bars.map((b) => b[3])); const rows = 30; const st = (hi - lo) / rows || 1; const cnt = new Array(rows).fill(0);
      bars.forEach((b) => { for (let i = Math.max(0, Math.floor((b[4] - lo) / st)); i <= Math.min(rows - 1, Math.floor((b[3] - lo) / st)); i++) { cnt[i] += 1; } });
      const mx = Math.max(1, ...cnt); const poc = cnt.indexOf(mx); const total = cnt.reduce((a, b) => a + b, 0); let inVA = cnt[poc]; let lo2 = poc; let hi2 = poc; while (inVA < total * 0.7 && (lo2 > 0 || hi2 < rows - 1)) { const dn = lo2 > 0 ? cnt[lo2 - 1] : -1; const up = hi2 < rows - 1 ? cnt[hi2 + 1] : -1; if (up >= dn) { hi2++; inVA += cnt[hi2]; } else { lo2--; inVA += cnt[lo2]; } }
      const x0 = G.r.left + 4; const maxW = G.r.width * 0.2; const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      cnt.forEach((k, i) => { const y1 = Y(lo + (i + 1) * st); const y2 = Y(lo + i * st); const w = (k / mx) * maxW; const inside = i >= lo2 && i <= hi2; if (A.tpo) { const n = Math.min(k, Math.floor(maxW / 7)); let s = ''; for (let j = 0; j < n; j++) { s += letters[j % 26]; } h += '<text x="' + x0 + '" y="' + (y2 - 2) + '" font-size="9" font-family="IBM Plex Mono, monospace" fill="' + (inside ? 'var(--acc)' : 'var(--mute)') + '">' + s + '</text>'; } else { h += '<rect x="' + x0 + '" y="' + y1 + '" width="' + w + '" height="' + Math.max(1, y2 - y1 - 1) + '" fill="' + (inside ? 'var(--acc)' : 'var(--mute)') + '" fill-opacity="0.25"/>'; } });
      const py = Y(lo + (poc + 0.5) * st); h += '<line x1="' + G.r.left + '" y1="' + py + '" x2="' + G.r.right + '" y2="' + py + '" stroke="var(--acc)" stroke-width="1" stroke-dasharray="6 3"/><text x="' + (x0 + maxW + 6) + '" y="' + (py - 3) + '" font-size="10" fill="var(--acc)">POC</text>';
      [[hi2 + 1, 'VAH'], [lo2, 'VAL']].forEach((q) => { const yy = Y(lo + q[0] * st); h += '<line x1="' + G.r.left + '" y1="' + yy + '" x2="' + G.r.right + '" y2="' + yy + '" stroke="var(--mute)" stroke-width="0.8" stroke-dasharray="2 3"/><text x="' + (x0 + maxW + 6) + '" y="' + (yy - 3) + '" font-size="9.5" fill="var(--mute)">' + q[1] + '</text>'; });
    }
    // Smart Money Concepts
    const all = A.smc; if (all || A.smc_fvg || A.smc_ob || A.smc_bos || A.smc_choch || XS.some((q) => A[q])) {
      const n = bars.length; const H = bars.map((b) => b[3]); const Lw = bars.map((b) => b[4]); const O = bars.map((b) => b[2]); const Cl = bars.map((b) => b[5]); const k = 2;
      const swH = []; const swL = []; for (let i = k; i < n - k; i++) { let a = true; let b = true; for (let j = 1; j <= k; j++) { if (!(H[i] > H[i - j] && H[i] >= H[i + j])) { a = false; } if (!(Lw[i] < Lw[i - j] && Lw[i] <= Lw[i + j])) { b = false; } } if (a) { swH.push(i); } if (b) { swL.push(i); } }
      // structure: a close beyond the last swing high / low; with the trend = BOS, against it = CHOCH
      let trend = 0; let lh = null; let ll = null; const events = []; let si = 0; let sj = 0;
      for (let i = 0; i < n; i++) {
        while (si < swH.length && swH[si] + k <= i) { lh = swH[si]; si++; } while (sj < swL.length && swL[sj] + k <= i) { ll = swL[sj]; sj++; }
        if (lh != null && Cl[i] > H[lh] && (!events.length || events[events.length - 1].lvl !== lh)) { events.push({ i, from: lh, p: H[lh], kind: trend < 0 ? 'CHOCH' : 'BOS', up: true, lvl: lh }); trend = 1; lh = null; }
        else if (ll != null && Cl[i] < Lw[ll] && (!events.length || events[events.length - 1].lvl !== ll)) { events.push({ i, from: ll, p: Lw[ll], kind: trend > 0 ? 'CHOCH' : 'BOS', up: false, lvl: ll }); trend = -1; ll = null; }
      }
      events.forEach((e) => { if ((e.kind === 'BOS' && (all || A.smc_bos)) || (e.kind === 'CHOCH' && (all || A.smc_choch))) { const col = e.up ? 'var(--up)' : 'var(--dn)'; h += '<line x1="' + X(e.from) + '" y1="' + Y(e.p) + '" x2="' + X(e.i) + '" y2="' + Y(e.p) + '" stroke="' + col + '" stroke-width="1.3" stroke-dasharray="' + (e.kind === 'CHOCH' ? '5 3' : 'none') + '"/><text x="' + ((X(e.from) + X(e.i)) / 2 - 12) + '" y="' + (Y(e.p) + (e.up ? -4 : 12)) + '" font-size="10" font-weight="700" fill="' + col + '">' + e.kind + '</text>'; }
        // order block: the last opposite candle before the move that broke structure
        if (all || A.smc_ob) { let j = e.i - 1; while (j > e.from && (e.up ? Cl[j] >= O[j] : Cl[j] <= O[j])) { j--; } if (j >= 0) { const top = Math.max(O[j], Cl[j], H[j]); const bot = Math.min(O[j], Cl[j], Lw[j]); h += '<rect x="' + X(j) + '" y="' + Y(top) + '" width="' + Math.max(4, G.r.right - X(j) - 60) + '" height="' + Math.max(2, Y(bot) - Y(top)) + '" fill="' + (e.up ? 'var(--up)' : 'var(--dn)') + '" fill-opacity="0.10" stroke="' + (e.up ? 'var(--up)' : 'var(--dn)') + '" stroke-opacity="0.5" stroke-width="0.8"/><text x="' + (X(j) + 3) + '" y="' + (Y(top) + 10) + '" font-size="9" fill="var(--mute)">OB</text>'; } } });
      // 1.9.4: market structure shift, liquidity sweeps, equal highs / lows, premium & discount, mitigation and breaker blocks
      const body = Cl.map((c, i) => Math.abs(c - O[i])); const avgB = body.reduce((a, b) => a + b, 0) / Math.max(1, n);
      const ln = (x1, y1, x2, y2, col, w, dash) => '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + w + '" stroke-dasharray="' + (dash || 'none') + '"/>';
      const tx = (x, y, s, col, w) => '<text x="' + x + '" y="' + y + '" font-size="10" font-weight="' + (w || 400) + '" fill="' + col + '">' + s + '</text>';
      if (A.smc_mss) { events.filter((e) => e.kind === 'CHOCH' && body[e.i] > 1.5 * avgB).forEach((e) => { const col = e.up ? 'var(--up)' : 'var(--dn)'; h += ln(X(e.from), Y(e.p), X(e.i), Y(e.p), col, 1.8) + tx(X(e.i) - 26, Y(e.p) + (e.up ? -4 : 12), 'MSS', col, 700); }); }
      if (A.smc_sweep) { for (let i = 1; i < n; i++) { const ph = swH.filter((s) => s + k < i).slice(-1)[0]; const pl = swL.filter((s) => s + k < i).slice(-1)[0]; if (ph != null && H[i] > H[ph] && Cl[i] < H[ph]) { h += ln(X(ph), Y(H[ph]), X(i), Y(H[ph]), 'var(--dn)', 0.8, '2 2') + tx(X(i) - 4, Y(H[i]) - 4, '✕', 'var(--dn)'); } if (pl != null && Lw[i] < Lw[pl] && Cl[i] > Lw[pl]) { h += ln(X(pl), Y(Lw[pl]), X(i), Y(Lw[pl]), 'var(--up)', 0.8, '2 2') + tx(X(i) - 4, Y(Lw[i]) + 12, '✕', 'var(--up)'); } } }
      if (A.smc_eqhl) { const pair = (list, arr, lab, col) => { for (let a = 0; a < list.length; a++) { for (let b = a + 1; b < list.length; b++) { if (Math.abs(arr[list[a]] - arr[list[b]]) / arr[list[a]] < 0.0015) { h += ln(X(list[a]), Y(arr[list[a]]), X(list[b]), Y(arr[list[b]]), col, 1.2, '4 3') + tx(X(list[b]), Y(arr[list[b]]) - 4, lab, col, 700); } } } }; pair(swH, H, 'EQH', 'var(--dn)'); pair(swL, Lw, 'EQL', 'var(--up)'); }
      if (A.smc_pd && swH.length && swL.length) { const top = Math.max(...swH.map((i) => H[i])); const bot = Math.min(...swL.map((i) => Lw[i])); const mid = (top + bot) / 2; h += '<rect x="' + G.r.left + '" y="' + Y(top) + '" width="' + G.r.width + '" height="' + Math.max(1, Y(mid) - Y(top)) + '" fill="#E5484D" fill-opacity="0.06"/><rect x="' + G.r.left + '" y="' + Y(mid) + '" width="' + G.r.width + '" height="' + Math.max(1, Y(bot) - Y(mid)) + '" fill="#12A150" fill-opacity="0.06"/>' + ln(G.r.left, Y(mid), G.r.right, Y(mid), 'var(--mute)', 1, '6 4') + tx(G.r.left + 6, Y(top) + 12, 'Premium', 'var(--dn)', 700) + tx(G.r.left + 6, Y(bot) - 4, 'Discount', 'var(--up)', 700) + tx(G.r.left + 6, Y(mid) - 3, 'Equilibrium ' + mid.toFixed(2), 'var(--mute)'); }
      if (A.smc_mit || A.smc_brk) { events.forEach((e) => { let j = e.i - 1; while (j > e.from && (e.up ? Cl[j] >= O[j] : Cl[j] <= O[j])) { j--; } if (j < 0) { return; } const top = Math.max(O[j], Cl[j], H[j]); const bot = Math.min(O[j], Cl[j], Lw[j]); let touched = false; let broken = false; for (let q = e.i + 1; q < n; q++) { if (Lw[q] <= top && H[q] >= bot) { touched = true; } if (e.up ? Cl[q] < bot : Cl[q] > top) { broken = true; break; } } const lab = broken ? (A.smc_brk ? 'Breaker' : '') : touched ? (A.smc_mit ? 'Mitigation' : '') : ''; if (!lab) { return; } const col = broken ? '#8B5CF6' : '#F59E0B'; h += '<rect x="' + X(j) + '" y="' + Y(top) + '" width="' + Math.max(4, G.r.right - X(j) - 60) + '" height="' + Math.max(2, Y(bot) - Y(top)) + '" fill="' + col + '" fill-opacity="0.10" stroke="' + col + '" stroke-opacity="0.6" stroke-width="0.8"/>' + tx(X(j) + 3, Y(top) + 10, lab, col); }); }
      if (all || A.smc_fvg) { for (let i = 2; i < n; i++) { const up = Lw[i] > H[i - 2]; const dn = H[i] < Lw[i - 2]; if (!up && !dn) { continue; } const top = up ? Lw[i] : Lw[i - 2]; const bot = up ? H[i - 2] : H[i]; let filled = false; for (let j = i + 1; j < n; j++) { if (up ? Lw[j] <= bot : H[j] >= top) { filled = true; break; } } if (filled) { continue; } h += '<rect x="' + X(i - 1) + '" y="' + Y(top) + '" width="' + Math.max(4, G.r.right - X(i - 1) - 60) + '" height="' + Math.max(2, Y(bot) - Y(top)) + '" fill="' + (up ? '#12A150' : '#E5484D') + '" fill-opacity="0.12"/><text x="' + (X(i - 1) + 3) + '" y="' + (Y(top) + 10) + '" font-size="9" fill="var(--mute)">FVG</text>'; } }
    }
    ov.innerHTML = h;
  }
  window.addEventListener('resize', () => requestAnimationFrame(paintOverlays));

  // ---------------- footprint (today's trades by minute and price, buy vs sell) ----------------
  function openFootprint() {
    STS.panel({ id: 'footprint', title: 'Footprint Chart', w: 860, h: 620, sym: STS.link.get('all') || '1120', every: 3000, render(b, ctx) {
      b.textContent = ''; const F = window.__stsFeed || {}; const tr = ((F.tapeBy && F.tapeBy[ctx.sym]) || (F.tape || []).filter((t) => t.sym === ctx.sym)).slice().reverse();
      if (!tr.length) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('The footprint is built from the live trades of today: connect the DFN Client API.') })); return; }
      const step = 5; const bk = new Map(); tr.forEach((t) => { const p = String(t.t || '').split(':'); const m = Number(p[0]) * 60 + Number(p[1] || 0); const k = Math.floor(m / step) * step; const g = bk.get(k) || new Map(); const pk = Number(t.price).toFixed(2); const c = g.get(pk) || { b: 0, s: 0 }; if (t.side === 'Buy') { c.b += t.qty || 0; } else if (t.side === 'Sell') { c.s += t.qty || 0; } g.set(pk, c); bk.set(k, g); });
      const keys = Array.from(bk.keys()).sort((x, y) => x - y).slice(-12); const prices = Array.from(new Set([].concat(...keys.map((k) => Array.from(bk.get(k).keys()))))).sort((x, y) => Number(y) - Number(x));
      const tb = el('table', { class: 'sx-table sx-dense sx-foot' }); tb.appendChild(el('tr', {}, [el('th', { text: T('Price') })].concat(keys.map((k) => el('th', { class: 'r', text: String(Math.floor(k / 60)).padStart(2, '0') + ':' + String(k % 60).padStart(2, '0') })))));
      const mx = Math.max(1, ...[].concat(...keys.map((k) => Array.from(bk.get(k).values()).map((c) => c.b + c.s))));
      prices.forEach((p) => { tb.appendChild(el('tr', {}, [el('td', { class: 'sx-num', text: p })].concat(keys.map((k) => { const c = bk.get(k).get(p); if (!c) { return el('td', {}); } const d = c.b - c.s; return el('td', { class: 'r sx-num', style: 'background:' + (d >= 0 ? 'rgba(18,161,80,' : 'rgba(229,72,77,') + (0.08 + 0.5 * ((c.b + c.s) / mx)).toFixed(2) + ')', title: T('Buy') + ' ' + c.b + ' · ' + T('Sell') + ' ' + c.s, text: STS.fmt.big(c.s) + ' × ' + STS.fmt.big(c.b) }); })))); });
      b.appendChild(tb); b.appendChild(el('div', { class: 'sx-note', text: T('Each cell: sell volume × buy volume traded at that price in that 5-minute period (from the live trades). Green = more buying, red = more selling.') }));
    } });
  }
  // ---------------- liquidity heatmap (the order book over time) ----------------
  const BOOK = {};
  if (!STS.embedded) setInterval(() => { const F = window.__stsFeed || {}; Object.keys(F.depth || {}).forEach((s) => { const d = F.depth[s] && F.depth[s].price; if (!d) { return; } const snap = { t: new Date().toTimeString().slice(0, 8), lv: (d.bids || []).map((x) => [x.p, x.q, 'b']).concat((d.asks || []).map((x) => [x.p, x.q, 'a'])) }; const L2 = BOOK[s] || (BOOK[s] = []); L2.push(snap); if (L2.length > 240) { L2.shift(); } }); }, 5000);
  function openHeat() {
    STS.panel({ id: 'liqheat', title: 'Liquidity Heatmap', w: 900, h: 600, sym: STS.link.get('all') || '1120', every: 5000, render(b, ctx) {
      b.textContent = ''; const w = VW.watch && VW.watch.inst; if (w && w.__apiDepthSub && (window.__stsApi || {}).mbeAuth) { try { w.__apiDepthSub(ctx.sym, 'price'); } catch (e) { /* none */ } }
      const S = BOOK[ctx.sym] || []; if (S.length < 2) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('Recording the order book of this symbol every 5 seconds (needs the DFN depth by price). Keep the window open.') })); return; }
      const prices = Array.from(new Set([].concat(...S.map((s) => s.lv.map((x) => x[0]))))).sort((x, y) => y - x); const mx = Math.max(1, ...[].concat(...S.map((s) => s.lv.map((x) => x[1]))));
      const cv = el('canvas', { class: 'sx-canvas', style: 'height:460px;width:100%' }); b.appendChild(cv);
      requestAnimationFrame(() => { const dpr = window.devicePixelRatio || 1; const W = cv.clientWidth; const H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr); const cw = (W - 60) / S.length; const rh = H / prices.length;
        S.forEach((s, i) => s.lv.forEach((x) => { const r = prices.indexOf(x[0]); const a = Math.min(1, 0.1 + x[1] / mx); g.fillStyle = x[2] === 'b' ? 'rgba(18,161,80,' + a + ')' : 'rgba(229,72,77,' + a + ')'; g.fillRect(i * cw, r * rh, Math.ceil(cw), Math.ceil(rh)); }));
        g.fillStyle = getComputedStyle(cv).getPropertyValue('--mute') || '#888'; g.font = '10px IBM Plex Mono, monospace'; prices.forEach((p, r) => { if (r % Math.max(1, Math.ceil(prices.length / 20)) === 0) { g.fillText(Number(p).toFixed(2), W - 56, r * rh + rh / 2 + 3); } }); });
      b.appendChild(el('div', { class: 'sx-note', text: T('Bids (green) and offers (red) resting in the book at each price over time; brighter = more quantity. Recorded every 5 seconds while the app is open.') }));
    } });
  }
  STS.footprint = openFootprint; STS.liquidityHeatmap = openHeat;
  STS.i18n.add({ 'Footprint Chart': 'مخطط البصمة', 'Liquidity Heatmap': 'خريطة السيولة الحرارية', Price: 'السعر', Buy: 'شراء', Sell: 'بيع',
    'The footprint is built from the live trades of today: connect the DFN Client API.': 'يُبنى مخطط البصمة من صفقات اليوم المباشرة: اتصل بواجهة DFN.',
    'Each cell: sell volume × buy volume traded at that price in that 5-minute period (from the live trades). Green = more buying, red = more selling.': 'كل خلية: كمية البيع × كمية الشراء المنفذة عند ذلك السعر خلال 5 دقائق (من الصفقات المباشرة). الأخضر = شراء أكثر، الأحمر = بيع أكثر.',
    'Recording the order book of this symbol every 5 seconds (needs the DFN depth by price). Keep the window open.': 'يُسجَّل دفتر أوامر هذا الرمز كل 5 ثوانٍ (يحتاج عمق DFN حسب السعر). أبقِ النافذة مفتوحة.',
    'Bids (green) and offers (red) resting in the book at each price over time; brighter = more quantity. Recorded every 5 seconds while the app is open.': 'طلبات الشراء (أخضر) والعروض (أحمر) في الدفتر عند كل سعر عبر الوقت؛ الأفتح = كمية أكبر. تُسجَّل كل 5 ثوانٍ ما دام التطبيق مفتوحاً.' });
  STS.actions = STS.actions || {}; STS.actions.footprint = () => openFootprint(); STS.actions.liqheat = () => openHeat();
})();

