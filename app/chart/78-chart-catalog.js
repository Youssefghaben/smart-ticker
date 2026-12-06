/* STS 1.9 (update 2026-11-19, owner's list item 4) — every indicator in the Pro Chart indicator list really draws
 * The list named ~45 indicators (DEMA, TEMA, Hull, KAMA, ALMA, VWMA, VWAP, Ichimoku, Supertrend, ADX, Vortex, linear
 * regression, MA ribbon, McGinley, Stochastic RSI, Ultimate, Awesome, TRIX, KST, Connors RSI, TSI, DPO, PPO, Coppock,
 * SMI, standard deviation, historical volatility, Choppiness, Chandelier, Ulcer, Volume, OBV, A/D, CMF, MFI, Force
 * index, Klinger, Ease of movement, PVT, Volume oscillator, NVI, Fibonacci / Camarilla / Woodie pivots) that only showed
 * "needs longer history / queued" when added. Each one is now worked out (PRO Script, with the warm-up bars) and drawn
 * on the chart or in its own pane, and taken off again with ✕ or the list.
 * New built-in PRO Script functions (also in the Formula Builder): KAMA, ALMA, McGinley, SuperTrend, ADX, PDI, MDI,
 * LinReg, CRSI, Chop, Ulcer, OBV, AD, PVT, NVI, Klinger.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  const nul = (n) => new Array(n).fill(null);
  const len = (a, d) => { const v = Array.isArray(a) ? a.find((x) => x != null) : a; return Math.max(1, Math.round(Number(v) || d)); };
  const tr = (F, n) => { const o = nul(n); for (let i = 0; i < n; i++) { o[i] = i ? Math.max(F.High[i] - F.Low[i], Math.abs(F.High[i] - F.Close[i - 1]), Math.abs(F.Low[i] - F.Close[i - 1])) : F.High[i] - F.Low[i]; } return o; };
  const rma = (a, L) => { const o = nul(a.length); let e = null; let s = 0; let k = 0; for (let i = 0; i < a.length; i++) { const x = a[i]; if (x == null) { continue; } if (e == null) { s += x; k++; if (k === L) { e = s / L; o[i] = e; } } else { e = (e * (L - 1) + x) / L; o[i] = e; } } return o; };
  const emaA = (a, L) => { const o = nul(a.length); const k = 2 / (L + 1); let e = null; let s = 0; let c = 0; for (let i = 0; i < a.length; i++) { const x = a[i]; if (x == null) { continue; } if (e == null) { s += x; c++; if (c === L) { e = s / L; o[i] = e; } } else { e = x * k + e * (1 - k); o[i] = e; } } return o; };
  const cum = (n, step) => { const o = nul(n); let v = 0; for (let i = 0; i < n; i++) { const d = step(i); if (d == null) { o[i] = i ? o[i - 1] : null; continue; } v += d; o[i] = v; } return o; };
  STS.proFns = Object.assign(STS.proFns || {}, {
    KAMA: (a, F, n) => { const s = a[0]; const L = len(a[1], 10); const fa = 2 / (len(a[2], 2) + 1); const sl = 2 / (len(a[3], 30) + 1); const o = nul(n); let k = null; for (let i = L; i < n; i++) { if (s[i] == null || s[i - L] == null) { continue; } let vol = 0; for (let j = i - L + 1; j <= i; j++) { vol += Math.abs(s[j] - s[j - 1]); } const er = vol ? Math.abs(s[i] - s[i - L]) / vol : 0; const sc = Math.pow(er * (fa - sl) + sl, 2); k = k == null ? s[i - 1] : k; k = k + sc * (s[i] - k); o[i] = k; } return o; },
    ALMA: (a, F, n) => { const s = a[0]; const L = len(a[1], 9); const off = Number((a[2] || [])[0] != null ? a[2].find((x) => x != null) : 0.85); const sig = Number((a[3] || [])[0] != null ? a[3].find((x) => x != null) : 6); const m = off * (L - 1); const sd = L / sig; const w = Array.from({ length: L }, (_, j) => Math.exp(-((j - m) * (j - m)) / (2 * sd * sd))); const ws = w.reduce((x, y) => x + y, 0); const o = nul(n); for (let i = L - 1; i < n; i++) { let t = 0; let ok = true; for (let j = 0; j < L; j++) { const v = s[i - L + 1 + j]; if (v == null) { ok = false; break; } t += v * w[j]; } if (ok) { o[i] = t / ws; } } return o; },
    MCGINLEY: (a, F, n) => { const s = a[0]; const L = len(a[1], 14); const o = nul(n); let m = null; for (let i = 0; i < n; i++) { if (s[i] == null) { continue; } m = m == null ? s[i] : m + (s[i] - m) / (L * Math.pow(s[i] / m, 4)); o[i] = i >= L - 1 ? m : null; } return o; },
    SUPERTREND: (a, F, n) => { const L = len(a[0], 10); const k = Number((a[1] || []).find((x) => x != null) || 3); const at = rma(tr(F, n), L); const o = nul(n); let fu = null; let fl = null; let d = 1; for (let i = 0; i < n; i++) { if (at[i] == null) { continue; } const hl = (F.High[i] + F.Low[i]) / 2; const bu = hl + k * at[i]; const bl = hl - k * at[i]; fu = fu == null || bu < fu || F.Close[i - 1] > fu ? bu : fu; fl = fl == null || bl > fl || F.Close[i - 1] < fl ? bl : fl; if (d === 1 && F.Close[i] < fl) { d = -1; } else if (d === -1 && F.Close[i] > fu) { d = 1; } o[i] = d === 1 ? fl : fu; } return o; },
    ADX: (a, F, n) => dmi(F, n, len(a[0], 14)).adx, PDI: (a, F, n) => dmi(F, n, len(a[0], 14)).pdi, MDI: (a, F, n) => dmi(F, n, len(a[0], 14)).mdi,
    LINREG: (a, F, n) => { const s = a[0]; const L = len(a[1], 14); const o = nul(n); const sx = (L * (L - 1)) / 2; const sxx = ((L - 1) * L * (2 * L - 1)) / 6; for (let i = L - 1; i < n; i++) { let sy = 0; let sxy = 0; let ok = true; for (let j = 0; j < L; j++) { const v = s[i - L + 1 + j]; if (v == null) { ok = false; break; } sy += v; sxy += j * v; } if (!ok) { continue; } const b = (L * sxy - sx * sy) / (L * sxx - sx * sx); const a0 = (sy - b * sx) / L; o[i] = a0 + b * (L - 1); } return o; },
    CRSI: (a, F, n) => { const c = F.Close; const rl = len(a[0], 3); const sl = len(a[1], 2); const pl = len(a[2], 100); const rsiOf = (s, L) => { const up = s.map((v, i) => (i && v != null && s[i - 1] != null ? Math.max(0, v - s[i - 1]) : null)); const dn = s.map((v, i) => (i && v != null && s[i - 1] != null ? Math.max(0, s[i - 1] - v) : null)); const u = rma(up, L); const d = rma(dn, L); return u.map((x, i) => (x == null || d[i] == null ? null : d[i] === 0 ? 100 : 100 - 100 / (1 + x / d[i]))); }; let st = 0; const streak = c.map((v, i) => { if (!i) { return 0; } st = v > c[i - 1] ? (st > 0 ? st + 1 : 1) : v < c[i - 1] ? (st < 0 ? st - 1 : -1) : 0; return st; }); const r1 = rsiOf(c, rl); const r2 = rsiOf(streak, sl); const roc = c.map((v, i) => (i ? (v - c[i - 1]) / c[i - 1] : null)); const pr = roc.map((v, i) => { if (i < pl || v == null) { return null; } let k = 0; for (let j = i - pl; j < i; j++) { if (roc[j] != null && roc[j] < v) { k++; } } return (k / pl) * 100; }); return r1.map((x, i) => (x == null || r2[i] == null || pr[i] == null ? null : (x + r2[i] + pr[i]) / 3)); },
    CHOP: (a, F, n) => { const L = len(a[0], 14); const t = tr(F, n); const o = nul(n); for (let i = L; i < n; i++) { let s = 0; let hh = -Infinity; let ll = Infinity; for (let j = i - L + 1; j <= i; j++) { s += t[j]; hh = Math.max(hh, F.High[j]); ll = Math.min(ll, F.Low[j]); } o[i] = hh > ll ? (100 * Math.log10(s / (hh - ll))) / Math.log10(L) : null; } return o; },
    ULCER: (a, F, n) => { const s = a[0]; const L = len(a[1], 14); const o = nul(n); for (let i = 2 * L - 2; i < n; i++) { let q = 0; for (let j = i - L + 1; j <= i; j++) { let mx = -Infinity; for (let k = j - L + 1; k <= j; k++) { mx = Math.max(mx, s[k]); } const dd = ((s[j] - mx) / mx) * 100; q += dd * dd; } o[i] = Math.sqrt(q / L); } return o; },
    OBV: (a, F, n) => cum(n, (i) => (i && F.Volume[i] != null ? (F.Close[i] > F.Close[i - 1] ? F.Volume[i] : F.Close[i] < F.Close[i - 1] ? -F.Volume[i] : 0) : (i ? null : 0))),
    AD: (a, F, n) => cum(n, (i) => (F.Volume[i] == null ? null : F.High[i] - F.Low[i] ? (((F.Close[i] - F.Low[i]) - (F.High[i] - F.Close[i])) / (F.High[i] - F.Low[i])) * F.Volume[i] : 0)),
    PVT: (a, F, n) => cum(n, (i) => (i && F.Volume[i] != null && F.Close[i - 1] ? ((F.Close[i] - F.Close[i - 1]) / F.Close[i - 1]) * F.Volume[i] : (i ? null : 0))),
    NVI: (a, F, n) => { const o = nul(n); let v = 1000; for (let i = 0; i < n; i++) { if (i && F.Volume[i] != null && F.Volume[i - 1] != null && F.Volume[i] < F.Volume[i - 1] && F.Close[i - 1]) { v *= F.Close[i] / F.Close[i - 1]; } o[i] = v; } return o; },
    KLINGER: (a, F, n) => { const f = len(a[0], 34); const s = len(a[1], 55); const tp = F.Close.map((c, i) => F.High[i] + F.Low[i] + c); const vf = tp.map((t, i) => (i && F.Volume[i] != null ? (t > tp[i - 1] ? 1 : -1) * F.Volume[i] : null)); const ef = emaA(vf, f); const es = emaA(vf, s); return ef.map((x, i) => (x == null || es[i] == null ? null : x - es[i])); },
  });
  function dmi(F, n, L) {
    const up = nul(n); const dn = nul(n); for (let i = 1; i < n; i++) { const u = F.High[i] - F.High[i - 1]; const d = F.Low[i - 1] - F.Low[i]; up[i] = u > d && u > 0 ? u : 0; dn[i] = d > u && d > 0 ? d : 0; }
    const at = rma(tr(F, n).map((x, i) => (i ? x : null)), L); const pu = rma(up, L); const pd = rma(dn, L);
    const pdi = at.map((x, i) => (x && pu[i] != null ? (pu[i] / x) * 100 : null)); const mdi = at.map((x, i) => (x && pd[i] != null ? (pd[i] / x) * 100 : null));
    const dx = pdi.map((p, i) => (p == null || mdi[i] == null || p + mdi[i] === 0 ? null : (Math.abs(p - mdi[i]) / (p + mdi[i])) * 100));
    return { pdi, mdi, adx: rma(dx, L) };
  }
  // the PRO Script parser accepts them (name: [min args, max args, description, signature, kind])
  const SPEC = { KAMA: [2, 4, 'Kaufman adaptive moving average', 'KAMA(Price, Length, Fast, Slow)', 'series'], ALMA: [2, 4, 'Arnaud Legoux moving average', 'ALMA(Price, Length, Offset, Sigma)', 'series'], MCGINLEY: [2, 2, 'McGinley dynamic', 'McGinley(Price, Length)', 'series'],
    SUPERTREND: [1, 2, 'SuperTrend line', 'SuperTrend(Length, Mult)', 'series'], ADX: [1, 1, 'Average directional index', 'ADX(Length)', 'osc'], PDI: [1, 1, '+DI', 'PDI(Length)', 'osc'], MDI: [1, 1, '−DI', 'MDI(Length)', 'osc'], LINREG: [2, 2, 'Linear regression value', 'LinReg(Price, Length)', 'series'],
    CRSI: [0, 3, 'Connors RSI', 'CRSI(3, 2, 100)', 'osc'], CHOP: [1, 1, 'Choppiness index', 'Chop(Length)', 'osc'], ULCER: [2, 2, 'Ulcer index', 'Ulcer(Price, Length)', 'osc'], OBV: [0, 0, 'On-balance volume', 'OBV()', 'osc'], AD: [0, 0, 'Accumulation / distribution', 'AD()', 'osc'],
    PVT: [0, 0, 'Price volume trend', 'PVT()', 'osc'], NVI: [0, 0, 'Negative volume index', 'NVI()', 'osc'], KLINGER: [0, 3, 'Klinger oscillator', 'Klinger(34, 55, 13)', 'osc'] };
  [VW.chart, VW.formula].forEach((V) => { if (!V || !V.cls) { return; } const p = V.cls.prototype; if (p.fnSpec && !p.__sts19spec) { const s0 = p.fnSpec; p.fnSpec = function () { return Object.assign({}, s0.call(this), SPEC); }; const n0 = p.fnName; p.fnName = function (u) { return SPEC[u] ? SPEC[u][3].split('(')[0] : n0.call(this, u); }; p.__sts19spec = 1; } });

  // ---------------- the indicator list: key → formula ----------------
  const P = (code) => code;
  const CAT = {
    dema: P('Vars: E(0);\nE = XAverage(Close, 20);\nPlot1(2 * E - XAverage(E, 20), "DEMA 20");'),
    tema: P('Vars: E1(0), E2(0);\nE1 = XAverage(Close, 20);\nE2 = XAverage(E1, 20);\nPlot1(3 * E1 - 3 * E2 + XAverage(E2, 20), "TEMA 20");'),
    hma: P('Plot1(WAverage(2 * WAverage(Close, 5) - WAverage(Close, 9), 3), "HMA 9");'),
    kama: P('Plot1(KAMA(Close, 10, 2, 30), "KAMA");'), alma: P('Plot1(ALMA(Close, 9, 0.85, 6), "ALMA");'),
    vwma: P('Plot1(Average(Close * Volume, 20) / Average(Volume, 20), "VWMA 20");'),
    vwap: P('Plot1(Average((High + Low + Close) / 3 * Volume, 20) / Average(Volume, 20), "VWAP 20");'),
    ichimoku: P('Vars: Conv(0), Base(0);\nConv = (Highest(High, 9) + Lowest(Low, 9)) / 2;\nBase = (Highest(High, 26) + Lowest(Low, 26)) / 2;\nPlot1(Conv, "Conversion");\nPlot2(Base, "Base");\nPlot3((Conv + Base) / 2, "Span A");\nPlot4((Highest(High, 52) + Lowest(Low, 52)) / 2, "Span B");'),
    supertrend: P('Plot1(SuperTrend(10, 3), "SuperTrend");'),
    adx: P('Plot1(ADX(14), "ADX");\nPlot2(PDI(14), "+DI");\nPlot3(MDI(14), "-DI");'),
    vortex: P('Vars: TRs(0);\nTRs = Average(Max(High - Low, Max(Abs(High - Close[1]), Abs(Low - Close[1]))), 14);\nPlot1(Average(Abs(High - Low[1]), 14) / TRs, "+VI");\nPlot2(Average(Abs(Low - High[1]), 14) / TRs, "-VI");'),
    linreg: P('Plot1(LinReg(Close, 14), "LinReg 14");'),
    maribbon: P('Plot1(XAverage(Close, 5), "5");\nPlot2(XAverage(Close, 10), "10");\nPlot3(XAverage(Close, 20), "20");\nPlot4(XAverage(Close, 30), "30");\nPlot5(XAverage(Close, 40), "40");\nPlot6(XAverage(Close, 50), "50");'),
    mcginley: P('Plot1(McGinley(Close, 14), "McGinley 14");'),
    stochrsi: P('Vars: R(0), K(0);\nR = RSI(Close, 14);\nK = Average((R - Lowest(R, 14)) / (Highest(R, 14) - Lowest(R, 14)) * 100, 3);\nPlot1(K, "%K");\nPlot2(Average(K, 3), "%D");\nPlot3(80, "80");\nPlot4(20, "20");'),
    uo: P('Vars: BP(0), TRx(0);\nBP = Close - Min(Low, Close[1]);\nTRx = Max(High, Close[1]) - Min(Low, Close[1]);\nPlot1(100 * (4 * Average(BP, 7) / Average(TRx, 7) + 2 * Average(BP, 14) / Average(TRx, 14) + Average(BP, 28) / Average(TRx, 28)) / 7, "UO");\nPlot2(70, "70");\nPlot3(30, "30");'),
    ao: P('Plot1(Average((High + Low) / 2, 5) - Average((High + Low) / 2, 34), "AO");\nPlot2(0, "0");'),
    trix: P('Vars: E(0);\nE = XAverage(XAverage(XAverage(Close, 18), 18), 18);\nPlot1(ROC(E, 1), "TRIX");\nPlot2(0, "0");'),
    kst: P('Vars: K(0);\nK = Average(ROC(Close, 10), 10) + 2 * Average(ROC(Close, 15), 10) + 3 * Average(ROC(Close, 20), 10) + 4 * Average(ROC(Close, 30), 15);\nPlot1(K, "KST");\nPlot2(Average(K, 9), "Signal");'),
    crsi: P('Plot1(CRSI(3, 2, 100), "CRSI");\nPlot2(90, "90");\nPlot3(10, "10");'),
    tsi: P('Vars: M(0), T(0);\nM = Close - Close[1];\nT = 100 * XAverage(XAverage(M, 25), 13) / XAverage(XAverage(Abs(M), 25), 13);\nPlot1(T, "TSI");\nPlot2(XAverage(T, 7), "Signal");\nPlot3(0, "0");'),
    dpo: P('Plot1(Close - Average(Close, 20)[11], "DPO");\nPlot2(0, "0");'),
    ppo: P('Vars: PP(0);\nPP = (XAverage(Close, 12) - XAverage(Close, 26)) / XAverage(Close, 26) * 100;\nPlot1(PP, "PPO");\nPlot2(XAverage(PP, 9), "Signal");\nPlot3(PP - XAverage(PP, 9), "Hist");'),
    coppock: P('Plot1(WAverage(ROC(Close, 14) + ROC(Close, 11), 10), "Coppock");\nPlot2(0, "0");'),
    smi: P('Vars: M(0), T(0);\nM = Close - Close[1];\nT = XAverage(XAverage(M, 5), 20) / XAverage(XAverage(Abs(M), 5), 20);\nPlot1(T, "SMI");\nPlot2(XAverage(T, 5), "Signal");'),
    stdev: P('Plot1(StdDev(Close, 20), "StdDev 20");'),
    hv: P('Plot1(StdDev(ROC(Close, 1), 20) * 15.87, "HV 20 %");'),
    chop: P('Plot1(Chop(14), "CHOP");\nPlot2(61.8, "61.8");\nPlot3(38.2, "38.2");'),
    chandelier: P('Plot1(Highest(High, 22) - 3 * ATR(22), "Long stop");\nPlot2(Lowest(Low, 22) + 3 * ATR(22), "Short stop");'),
    ulcer: P('Plot1(Ulcer(Close, 14), "Ulcer");'),
    volume: P('Plot1(Volume, "Volume");\nPlot2(Average(Volume, 20), "Avg 20");'),
    obv: P('Plot1(OBV(), "OBV");'), ad: P('Plot1(AD(), "A/D");'),
    cmf: P('Plot1(Average(((Close - Low) - (High - Close)) / Max(High - Low, 0.0001) * Volume, 20) / Average(Volume, 20), "CMF");\nPlot2(0, "0");'),
    mfi: P('Vars: TP(0), Pos(0), Neg(0);\nTP = (High + Low + Close) / 3;\nPos = (TP > TP[1]) * TP * Volume;\nNeg = (TP < TP[1]) * TP * Volume;\nPlot1(100 - 100 / (1 + Average(Pos, 14) / Max(Average(Neg, 14), 0.0001)), "MFI");\nPlot2(80, "80");\nPlot3(20, "20");'),
    fi: P('Plot1(XAverage((Close - Close[1]) * Volume, 13), "Force");\nPlot2(0, "0");'),
    klinger: P('Vars: K(0);\nK = Klinger(34, 55, 13);\nPlot1(K, "Klinger");\nPlot2(XAverage(K, 13), "Signal");'),
    eom: P('Plot1(Average(((High + Low) / 2 - (High[1] + Low[1]) / 2) * (High - Low) / Max(Volume / 1000000, 0.0001), 14), "EOM");\nPlot2(0, "0");'),
    pvt: P('Plot1(PVT(), "PVT");'), nvi: P('Vars: N(0);\nN = NVI();\nPlot1(N, "NVI");\nPlot2(XAverage(N, 255), "Signal");'),
    vosc: P('Plot1((Average(Volume, 5) - Average(Volume, 10)) / Max(Average(Volume, 10), 0.0001) * 100, "VO %");\nPlot2(0, "0");'),
    pivfib: P('Vars: PV(0), R(0);\nPV = (High[1] + Low[1] + Close[1]) / 3;\nR = High[1] - Low[1];\nPlot1(PV, "P");\nPlot2(PV + 0.382 * R, "R1");\nPlot3(PV - 0.382 * R, "S1");\nPlot4(PV + 0.618 * R, "R2");\nPlot5(PV - 0.618 * R, "S2");'),
    pivcam: P('Vars: R(0);\nR = High[1] - Low[1];\nPlot1(Close[1] + R * 1.1 / 6, "H3");\nPlot2(Close[1] + R * 1.1 / 12, "H2");\nPlot3(Close[1] - R * 1.1 / 12, "L2");\nPlot4(Close[1] - R * 1.1 / 6, "L3");'),
    pivwoodie: P('Vars: PV(0);\nPV = (High[1] + Low[1] + 2 * Close[1]) / 4;\nPlot1(PV, "P");\nPlot2(2 * PV - Low[1], "R1");\nPlot3(2 * PV - High[1], "S1");\nPlot4(PV + High[1] - Low[1], "R2");\nPlot5(PV - High[1] + Low[1], "S2");'),
  };
  STS.chartCatalog = CAT;
  const C = VW.chart.cls.prototype;
  const rv = C.renderVals;
  C.renderVals = function () {
    const v = rv.apply(this, arguments);
    try {
      const st = this.state || {}; const added = st.added || {}; const fx = this.fxLoad ? this.fxLoad() : {}; let nx = null;
      const names = {}; (this.library ? this.library() : []).forEach((c) => c.items.forEach((it) => { names[it[0]] = it[1]; }));
      this.__catMine = this.__catMine || {};
      Object.keys(CAT).forEach((k) => {
        const id = 'cat_' + k; const has = !!fx[id];
        if (added[k] && !has) {
          if (this.__catMine[k]) { delete this.__catMine[k]; const a = Object.assign({}, added); delete a[k]; setTimeout(() => this.setState({ added: a }), 0); return; }   // removed with ✕ on the chart
          nx = nx || Object.assign({}, fx); nx[id] = { id, name: names[k] || k, kind: 'Indicator', code: CAT[k], on: true, at: Date.now(), cat: k }; this.__catMine[k] = 1;
        } else if (!added[k] && has && fx[id].cat) { nx = nx || Object.assign({}, fx); delete nx[id]; delete this.__catMine[k]; }
        else if (added[k] && has) { this.__catMine[k] = 1; }
      });
      if (nx) { setTimeout(() => this.fxSave(nx), 0); }
      if (Array.isArray(v.libOnly)) { const drop = {}; Object.keys(CAT).forEach((k) => { drop[names[k] || k] = 1; }); v.libOnly = v.libOnly.filter((x) => !drop[x.name]); v.hasLibOnly = v.libOnly.length > 0; }
    } catch (e) { /* keep the chart */ }
    return v;
  };
  // in the list these are LIVE now (they were tagged "needs history" / "needs volume")
  const lib0 = C.library;
  C.library = function () { return lib0.call(this).map((c) => Object.assign({}, c, { items: c.items.map((it) => (CAT[it[0]] ? [it[0], it[1], it[2], 'live'].concat(it.slice(4)) : it)) })); };
})();

