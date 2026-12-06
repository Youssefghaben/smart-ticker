/* STS 1.9.2 (owner's indicator list, 2026-11-21) — the Pro Chart indicator list in the owner's groups, all working
 * Groups (English / Arabic): Trend, Momentum, Volume, Volatility, Strength, Cash flow, Statistical, Professional market,
 * Fibonacci tools, Advanced analysis, Smart Ticker. Every item draws (on the price chart or in its own pane), starts the
 * matching drawing tool (Fibonacci / Gann / Wolfe / pitchfork / Elliott), shows an auto-detected layer, or opens its
 * window (market breadth, A/D, TRIN, tick index, new highs / lows, Relative Rotation Graph).
 * New PRO Script functions: VIDYA, CMO, SMMA, PVI, ChaikinOsc, ChaikinVol, VolRatio, RSIDiv, LRSlope, LRForecast,
 * StdErr, RSquared, ZScore, Beta, Correl, RSComp, II, SMIndex, CashMeter, InstFlow, Pressure, SmartCash, SmartFlow,
 * SmartScore, SmartTrend, SmartMom, InstAct, BigTrades, CloseStr, SectorRS, RSRank, Sentiment.
 * Honest notes: TASI / sector comparisons use DFN history (sign-in); breadth, A/D, TRIN and tick need the whole board,
 * so they are recorded live from the board while the app is open (kept for the day); Smart Money Index uses the daily
 * approximation (close-minus-open against the opening gap) because intraday hourly data per day is not in the feed.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el; const f = STS.fmt;
  const C = VW.chart.cls.prototype; const inst = () => VW.chart.inst;
  const nul = (n) => new Array(n).fill(null);
  const L = (a, d) => { const v = Array.isArray(a) ? a.find((x) => x != null) : a; return Math.max(1, Math.round(Number(v) || d)); };
  const num = (a, d) => { const v = Array.isArray(a) ? a.find((x) => x != null) : a; return v == null || !isFinite(Number(v)) ? d : Number(v); };
  const sma = (a, n) => { const o = nul(a.length); let s = 0; let bad = 0; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v == null) { bad++; } else { s += v; } if (i >= n) { const u = a[i - n]; if (u == null) { bad--; } else { s -= u; } } if (i >= n - 1 && !bad) { o[i] = s / n; } } return o; };
  const ema = (a, n) => { const o = nul(a.length); const k = 2 / (n + 1); let e = null; let s = 0; let c = 0; for (let i = 0; i < a.length; i++) { const x = a[i]; if (x == null) { continue; } if (e == null) { s += x; c++; if (c === n) { e = s / n; o[i] = e; } } else { e = x * k + e * (1 - k); o[i] = e; } } return o; };
  const rma = (a, n) => { const o = nul(a.length); let e = null; let s = 0; let c = 0; for (let i = 0; i < a.length; i++) { const x = a[i]; if (x == null) { continue; } if (e == null) { s += x; c++; if (c === n) { e = s / n; o[i] = e; } } else { e = (e * (n - 1) + x) / n; o[i] = e; } } return o; };
  const sum = (a, n) => { const o = nul(a.length); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i] || 0; if (i >= n) { s -= a[i - n] || 0; } if (i >= n - 1) { o[i] = s; } } return o; };
  const std = (a, n) => { const m = sma(a, n); return a.map((x, i) => { if (m[i] == null) { return null; } let q = 0; for (let j = i - n + 1; j <= i; j++) { q += (a[j] - m[i]) * (a[j] - m[i]); } return Math.sqrt(q / n); }); };
  const tr = (F) => F.Close.map((c, i) => (i ? Math.max(F.High[i] - F.Low[i], Math.abs(F.High[i] - F.Close[i - 1]), Math.abs(F.Low[i] - F.Close[i - 1])) : F.High[i] - F.Low[i]));
  const clv = (F) => F.Close.map((c, i) => (F.High[i] - F.Low[i] ? ((c - F.Low[i]) - (F.High[i] - c)) / (F.High[i] - F.Low[i]) : 0));
  const rsiOf = (s, n) => { const up = s.map((v, i) => (i && v != null && s[i - 1] != null ? Math.max(0, v - s[i - 1]) : null)); const dn = s.map((v, i) => (i && v != null && s[i - 1] != null ? Math.max(0, s[i - 1] - v) : null)); const u = rma(up, n); const d = rma(dn, n); return u.map((x, i) => (x == null || d[i] == null ? null : d[i] === 0 ? 100 : 100 - 100 / (1 + x / d[i]))); };
  const clamp = (v, a, b) => (v == null ? null : Math.max(a, Math.min(b, v)));
  const vol = (F) => F.Volume.map((v) => (v == null ? 0 : v));
  // linear regression over a window ending at i (x = 0..n-1)
  function lr(a, n, i) { let sx = 0; let sy = 0; let sxy = 0; let sxx = 0; for (let j = 0; j < n; j++) { const y = a[i - n + 1 + j]; if (y == null) { return null; } sx += j; sy += y; sxy += j * y; sxx += j * j; } const b = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1); const a0 = (sy - b * sx) / n; let se = 0; let st = 0; const my = sy / n; for (let j = 0; j < n; j++) { const y = a[i - n + 1 + j]; const fy = a0 + b * j; se += (y - fy) * (y - fy); st += (y - my) * (y - my); } return { b, a0, last: a0 + b * (n - 1), next: a0 + b * n, se: Math.sqrt(se / Math.max(1, n - 2)), r2: st ? 1 - se / st : 1 }; }
  const perLr = (a, n, key) => a.map((_, i) => (i < n - 1 ? null : ((x) => (x ? x[key] : null))(lr(a, n, i))));

  // ---- reference series (TASI, sector index) lined up with the chart's bars by date ----
  const SECTOR_CODES = { energy: 'TENI', mat: 'TMTI', cap: 'TCGI', comm: 'TCSI', trans: 'TTNI', cons: 'TCDI', csvc: 'TCSI2', media: 'TMDI', dret: 'TRLI', sret: 'TFSI', food: 'TFBI', hce: 'THEI', pharma: 'TPBI', banks: 'TBNI', fin: 'TDFI', ins: 'TISI', tel: 'TTSI', util: 'TUTI', reit: 'TRTI', re: 'TRMI', soft: 'TSSI', hpp: 'THPI' };
  function refClose(sym, F) {
    const c = inst(); const st = (c && c.state) || {}; let R = null;
    try { R = window.__stsChartSeries(sym, st.interval || '1D', st.tf || ''); } catch (e) { R = null; }
    if (!R || !R.live || !R.bars || !R.bars.length) { return null; }
    const m = new Map(); R.bars.forEach((b) => { m.set(String(b[6] || b[0]), b[5]); });
    const out = (F.Time || []).map((t) => (m.has(t) ? m.get(t) : null));
    return out.some((v) => v != null) ? out : null;
  }
  const sectorOf = () => { const s = String(window.__stsChartSym || window.__stsSel || '1120').toUpperCase(); return STS.tdwl ? SECTOR_CODES[STS.tdwl.sector(s)] : null; };
  const rets = (a) => a.map((v, i) => (i && v != null && a[i - 1] ? v / a[i - 1] - 1 : null));

  STS.proFns = Object.assign(STS.proFns || {}, {
    CMO: (a, F, n) => { const s = a[0] || F.Close; const k = L(a[1], 9); const up = s.map((v, i) => (i && v != null && s[i - 1] != null ? Math.max(0, v - s[i - 1]) : 0)); const dn = s.map((v, i) => (i && v != null && s[i - 1] != null ? Math.max(0, s[i - 1] - v) : 0)); const su = sum(up, k); const sd = sum(dn, k); return su.map((x, i) => (x == null || x + sd[i] === 0 ? null : (100 * (x - sd[i])) / (x + sd[i]))); },
    VIDYA: (a, F, n) => { const s = a[0]; const k = L(a[1], 14); const cmo = STS.proFns.CMO([s, 9], F, n); const al = 2 / (k + 1); const o = nul(n); let v = null; for (let i = 0; i < n; i++) { if (s[i] == null || cmo[i] == null) { continue; } const w = al * Math.abs(cmo[i]) / 100; v = v == null ? s[i] : w * s[i] + (1 - w) * v; o[i] = v; } return o; },
    SMMA: (a) => rma(a[0], L(a[1], 14)),
    PVI: (a, F, n) => { const o = nul(n); let v = 1000; for (let i = 0; i < n; i++) { if (i && F.Volume[i] != null && F.Volume[i - 1] != null && F.Volume[i] > F.Volume[i - 1] && F.Close[i - 1]) { v *= F.Close[i] / F.Close[i - 1]; } o[i] = v; } return o; },
    CHAIKINOSC: (a, F, n) => { const ad = []; let s = 0; const c = clv(F); for (let i = 0; i < n; i++) { s += c[i] * (F.Volume[i] || 0); ad.push(s); } const e3 = ema(ad, L(a[0], 3)); const e10 = ema(ad, L(a[1], 10)); return e3.map((x, i) => (x == null || e10[i] == null ? null : x - e10[i])); },
    CHAIKINVOL: (a, F, n) => { const k = L(a[0], 10); const e = ema(F.High.map((h, i) => h - F.Low[i]), k); return e.map((x, i) => (i >= k && x != null && e[i - k] ? ((x - e[i - k]) / e[i - k]) * 100 : null)); },
    VOLRATIO: (a, F, n) => { const t = tr(F); const at = rma(t, L(a[0], 14)); return t.map((x, i) => (at[i] ? x / at[i] : null)); },
    RSIDIV: (a, F, n) => { const k = L(a[0], 14); const lb = L(a[1], 20); const r = rsiOf(F.Close, k); const o = nul(n); for (let i = lb; i < n; i++) { if (r[i] == null) { continue; } let jl = -1; let jh = -1; for (let j = i - lb; j <= i - 5; j++) { if (jl < 0 || F.Low[j] < F.Low[jl]) { jl = j; } if (jh < 0 || F.High[j] > F.High[jh]) { jh = j; } } o[i] = 0; if (jl >= 0 && r[jl] != null && F.Low[i] < F.Low[jl] && r[i] > r[jl]) { o[i] = 1; } if (jh >= 0 && r[jh] != null && F.High[i] > F.High[jh] && r[i] < r[jh]) { o[i] = -1; } } return o; },
    LRSLOPE: (a, F, n) => perLr(a[0], L(a[1], 14), 'b'), LRFORECAST: (a, F, n) => perLr(a[0], L(a[1], 14), 'next'), STDERR: (a, F, n) => perLr(a[0], L(a[1], 14), 'se'), RSQUARED: (a, F, n) => perLr(a[0], L(a[1], 14), 'r2'),
    ZSCORE: (a, F, n) => { const s = a[0]; const k = L(a[1], 20); const m = sma(s, k); const d = std(s, k); return s.map((v, i) => (m[i] == null || !d[i] ? null : (v - m[i]) / d[i])); },
    BETA: (a, F, n) => { const k = L(a[0], 60); const ref = refClose('TASI', F); if (!ref) { return nul(n); } const x = rets(ref); const y = rets(F.Close); const o = nul(n); for (let i = k; i < n; i++) { let sx = 0; let sy = 0; let sxx = 0; let sxy = 0; let c = 0; for (let j = i - k + 1; j <= i; j++) { if (x[j] == null || y[j] == null) { continue; } sx += x[j]; sy += y[j]; sxx += x[j] * x[j]; sxy += x[j] * y[j]; c++; } if (c > 5) { const vx = sxx / c - (sx / c) ** 2; o[i] = vx ? (sxy / c - (sx / c) * (sy / c)) / vx : null; } } return o; },
    CORREL: (a, F, n) => { const k = L(a[0], 20); const ref = refClose('TASI', F); if (!ref) { return nul(n); } const x = rets(ref); const y = rets(F.Close); const o = nul(n); for (let i = k; i < n; i++) { let sx = 0; let sy = 0; let sxx = 0; let syy = 0; let sxy = 0; let c = 0; for (let j = i - k + 1; j <= i; j++) { if (x[j] == null || y[j] == null) { continue; } sx += x[j]; sy += y[j]; sxx += x[j] * x[j]; syy += y[j] * y[j]; sxy += x[j] * y[j]; c++; } if (c > 5) { const cv = sxy / c - (sx / c) * (sy / c); const d = Math.sqrt((sxx / c - (sx / c) ** 2) * (syy / c - (sy / c) ** 2)); o[i] = d ? cv / d : null; } } return o; },
    RSCOMP: (a, F, n) => { const ref = refClose('TASI', F); if (!ref) { return nul(n); } let b = null; return F.Close.map((c, i) => { if (ref[i] == null || !c) { return null; } const r = c / ref[i]; if (b == null) { b = r; } return (r / b) * 100; }); },
    SECTORRS: (a, F, n) => { const code = sectorOf(); const ref = code ? refClose(code, F) : null; if (!ref) { return nul(n); } let b = null; return F.Close.map((c, i) => { if (ref[i] == null || !c) { return null; } const r = c / ref[i]; if (b == null) { b = r; } return (r / b) * 100; }); },
    RSRANK: (a, F, n) => { const k = L(a[0], 63); const rs = STS.proFns.RSCOMP([], F, n); const base = rs.some((v) => v != null) ? rs : F.Close; const ret = base.map((v, i) => (i >= k && v != null && base[i - k] ? v / base[i - k] - 1 : null)); return ret.map((v, i) => { if (v == null) { return null; } let below = 0; let cnt = 0; for (let j = Math.max(0, i - 252); j <= i; j++) { if (ret[j] != null) { cnt++; if (ret[j] <= v) { below++; } } } return cnt > 10 ? (below / cnt) * 100 : null; }); },
    SENTIMENT: (a, F, n) => { const ref = refClose('TASI', F); const s = ref || F.Close; const r = rsiOf(s, 14); const m = sma(s, 20); const d = std(s, 20); return s.map((v, i) => (r[i] == null || m[i] == null || !d[i] ? null : (r[i] + clamp(((v - (m[i] - 2 * d[i])) / (4 * d[i])) * 100, 0, 100)) / 2)); },
    II: (a, F, n) => { const k = L(a[0], 21); const v = vol(F); const x = F.Close.map((c, i) => (F.High[i] - F.Low[i] ? ((2 * c - F.High[i] - F.Low[i]) / (F.High[i] - F.Low[i])) * v[i] : 0)); const s1 = sum(x, k); const s2 = sum(v, k); return s1.map((q, i) => (q == null || !s2[i] ? null : (q / s2[i]) * 100)); },
    SMINDEX: (a, F, n) => { const o = nul(n); let s = 0; for (let i = 0; i < n; i++) { if (i) { s += -(F.Open[i] - F.Close[i - 1]) + (F.Close[i] - F.Open[i]); } o[i] = s; } return o; },
    CASHMETER: (a, F, n) => { const k = L(a[0], 20); const v = vol(F); const cf = clv(F).map((x, i) => x * v[i] * ((F.High[i] + F.Low[i] + F.Close[i]) / 3)); const pos = sum(cf.map((x) => Math.max(0, x)), k); const tot = sum(cf.map((x) => Math.abs(x)), k); return pos.map((p, i) => (p == null || !tot[i] ? null : (p / tot[i]) * 100)); },
    INSTFLOW: (a, F, n) => { const k = L(a[0], 20); const v = vol(F); const av = sma(v, k); const o = nul(n); let s = 0; for (let i = 0; i < n; i++) { if (i && av[i] && v[i] > 1.5 * av[i]) { s += Math.sign(F.Close[i] - F.Close[i - 1]) * v[i] * F.Close[i]; } o[i] = s; } return o; },
    PRESSURE: (a, F, n) => { const k = L(a[0], 14); const bp = sum(F.Close.map((c, i) => c - F.Low[i]), k); const sp = sum(F.Close.map((c, i) => F.High[i] - c), k); return bp.map((b, i) => (b == null || b + sp[i] === 0 ? null : (100 * (b - sp[i])) / (b + sp[i]))); },
    SMARTCASH: (a, F, n) => { const v = vol(F); let s = 0; return clv(F).map((x, i) => { s += x * v[i] * ((F.High[i] + F.Low[i] + F.Close[i]) / 3); return s; }); },
    SMARTFLOW: (a, F, n) => { const k = L(a[0], 14); const v = vol(F); const tp = F.Close.map((c, i) => (F.High[i] + F.Low[i] + c) / 3); const pos = sum(tp.map((t, i) => (i && t > tp[i - 1] ? t * v[i] : 0)), k); const neg = sum(tp.map((t, i) => (i && t < tp[i - 1] ? t * v[i] : 0)), k); const cm = sum(clv(F).map((x, i) => x * v[i]), 20); const sv = sum(v, 20); return pos.map((p, i) => { if (p == null || cm[i] == null || !sv[i]) { return null; } const mfi = neg[i] ? 100 - 100 / (1 + p / neg[i]) : 100; return clamp((mfi - 50) + (cm[i] / sv[i]) * 100 * 0.5, -100, 100); }); },
    SMARTSCORE: (a, F, n) => { const c = F.Close; const s20 = sma(c, 20); const s50 = sma(c, 50); const r = rsiOf(c, 14); const e12 = ema(c, 12); const e26 = ema(c, 26); const m = e12.map((x, i) => (x == null || e26[i] == null ? null : x - e26[i])); const sg = ema(m, 9); const v = vol(F); const v5 = sma(v, 5); const v20 = sma(v, 20); const at = rma(tr(F), 14); const hh = c.map((_, i) => (i < 19 ? null : Math.max(...F.High.slice(i - 19, i + 1)))); const cm = sum(clv(F).map((x, i) => x * v[i]), 5);
      return c.map((x, i) => { if (s50[i] == null) { return null; } let p = 0; if (x > s50[i]) { p += 20; } if (s20[i] > s50[i]) { p += 10; } if (r[i] >= 50 && r[i] <= 70) { p += 15; } if (m[i] != null && sg[i] != null && m[i] - sg[i] > 0) { p += 15; } if (v20[i] && v5[i] > v20[i] * 1.1) { p += 10; } if (cm[i] > 0) { p += 15; } if (at[i] && (at[i] / x) * 100 < 3) { p += 5; } if (hh[i] && x >= hh[i] * 0.98) { p += 10; } return p; }); },
    SMARTTREND: (a, F, n) => { const c = F.Close; const e20 = ema(c, 20); const e50 = ema(c, 50); const st = STS.proFns.SUPERTREND ? STS.proFns.SUPERTREND([[10], [3]], F, n) : nul(n); const adx = STS.proFns.ADX ? STS.proFns.ADX([[14]], F, n) : nul(n); return c.map((x, i) => { if (e50[i] == null) { return null; } let s = 0; s += e20[i] > e50[i] ? 1 : -1; s += x > e20[i] ? 1 : -1; if (st[i] != null) { s += x > st[i] ? 1 : -1; } const strength = adx[i] != null ? Math.min(1, adx[i] / 25) : 1; return (s / 3) * 100 * strength; }); },
    SMARTMOM: (a, F, n) => { const c = F.Close; const r = rsiOf(c, 14); const hh = c.map((_, i) => (i < 13 ? null : Math.max(...F.High.slice(i - 13, i + 1)))); const ll = c.map((_, i) => (i < 13 ? null : Math.min(...F.Low.slice(i - 13, i + 1)))); const tp = c.map((x, i) => (F.High[i] + F.Low[i] + x) / 3); const tm = sma(tp, 20); return c.map((x, i) => { if (r[i] == null || hh[i] == null || tm[i] == null || i < 10) { return null; } let md = 0; for (let j = i - 19; j <= i; j++) { md += Math.abs(tp[j] - tm[i]); } md /= 20; const cci = md ? (tp[i] - tm[i]) / (0.015 * md) : 0; const st = hh[i] - ll[i] ? ((x - ll[i]) / (hh[i] - ll[i])) * 100 : 50; const roc = c[i - 10] ? ((x - c[i - 10]) / c[i - 10]) * 100 : 0; return ((r[i] - 50) * 2 + (st - 50) * 2 + clamp(cci / 2, -100, 100) + clamp(roc * 10, -100, 100)) / 4; }); },
    INSTACT: (a, F, n) => { const k = L(a[0], 20); const v = vol(F); const m = sma(v, k); const d = std(v, k); const c = clv(F); return v.map((x, i) => (m[i] == null || !d[i] ? null : ((x - m[i]) / d[i]) * (c[i] >= 0 ? 1 : -1))); },
    BIGTRADES: (a, F, n) => { const k = L(a[0], 20); const v = vol(F); const m = sma(v, k); return v.map((x, i) => (!m[i] ? null : x > 2 * m[i] ? (x / m[i]) * (i && F.Close[i] < F.Close[i - 1] ? -1 : 1) : 0)); },
    CLOSESTR: (a, F, n) => ema(clv(F).map((x) => x * 100), L(a[0], 5)),
  });
  const SPEC = { CMO: [1, 2, 'Chande momentum oscillator', 'CMO(Price, Length)', 'osc'], VIDYA: [2, 2, 'Variable moving average (VIDYA)', 'VIDYA(Price, Length)', 'series'], SMMA: [2, 2, 'Smoothed moving average', 'SMMA(Price, Length)', 'series'], PVI: [0, 0, 'Positive volume index', 'PVI()', 'osc'],
    CHAIKINOSC: [0, 2, 'Chaikin oscillator', 'ChaikinOsc(3, 10)', 'osc'], CHAIKINVOL: [0, 1, 'Chaikin volatility %', 'ChaikinVol(10)', 'osc'], VOLRATIO: [0, 1, 'Volatility ratio', 'VolRatio(14)', 'osc'], RSIDIV: [0, 2, 'RSI divergence: +1 bullish, -1 bearish', 'RSIDiv(14, 20)', 'osc'],
    LRSLOPE: [2, 2, 'Linear regression slope', 'LRSlope(Price, Length)', 'osc'], LRFORECAST: [2, 2, 'Linear regression forecast (next bar)', 'LRForecast(Price, Length)', 'series'], STDERR: [2, 2, 'Standard error of the regression', 'StdErr(Price, Length)', 'osc'], RSQUARED: [2, 2, 'R-squared of the regression', 'RSquared(Price, Length)', 'osc'],
    ZSCORE: [2, 2, 'Z-score', 'ZScore(Price, Length)', 'osc'], BETA: [0, 1, 'Beta against TASI', 'Beta(60)', 'osc'], CORREL: [0, 1, 'Correlation with TASI', 'Correl(20)', 'osc'], RSCOMP: [0, 0, 'Relative strength against TASI (100 = start)', 'RSComp()', 'osc'],
    SECTORRS: [0, 0, 'Relative strength against the sector index', 'SectorRS()', 'osc'], RSRANK: [0, 1, 'Relative strength percentile 0-100', 'RSRank(63)', 'osc'], SENTIMENT: [0, 0, 'Market sentiment 0-100 (TASI)', 'Sentiment()', 'osc'], II: [0, 1, 'Intraday intensity (money flow) %', 'II(21)', 'osc'],
    SMINDEX: [0, 0, 'Smart Money Index (daily)', 'SMIndex()', 'osc'], CASHMETER: [0, 1, 'Cash flow meter 0-100', 'CashMeter(20)', 'osc'], INSTFLOW: [0, 1, 'Institutional flow (cumulative)', 'InstFlow(20)', 'osc'], PRESSURE: [0, 1, 'Buyer / seller pressure -100..100', 'Pressure(14)', 'osc'],
    SMARTCASH: [0, 0, 'Smart cash flow (cumulative)', 'SmartCash()', 'osc'], SMARTFLOW: [0, 1, 'Smart money flow -100..100', 'SmartFlow(14)', 'osc'], SMARTSCORE: [0, 0, 'Smart scanner conditions 0-100', 'SmartScore()', 'osc'], SMARTTREND: [0, 0, 'Smart trend direction -100..100', 'SmartTrend()', 'osc'],
    SMARTMOM: [0, 0, 'Smart momentum -100..100', 'SmartMom()', 'osc'], INSTACT: [0, 1, 'Institutional activity index', 'InstAct(20)', 'osc'], BIGTRADES: [0, 1, 'Big trades (volume shocks)', 'BigTrades(20)', 'osc'], CLOSESTR: [0, 1, 'Auction / closing strength -100..100', 'CloseStr(5)', 'osc'] };
  [VW.chart, VW.formula].forEach((V) => { if (!V || !V.cls) { return; } const p = V.cls.prototype; if (p.fnSpec && !p.__sts192spec) { const s0 = p.fnSpec; p.fnSpec = function () { return Object.assign({}, s0.call(this), SPEC); }; const n0 = p.fnName; p.fnName = function (u) { return SPEC[u] ? SPEC[u][3].split('(')[0] : n0.call(this, u); }; p.__sts192spec = 1; } });

  // ---------------- formulas for the new list items ----------------
  const NEW = {
    p_vma: 'Plot1(VIDYA(Close, 14), "VMA 14");', p_ama: 'Plot1(KAMA(Close, 10, 2, 30), "AMA");',
    p_alligator: 'Vars: M(0);\nM = (High + Low) / 2;\nPlot1(SMMA(M, 13)[8], "Jaw");\nPlot2(SMMA(M, 8)[5], "Teeth");\nPlot3(SMMA(M, 5)[3], "Lips");',
    p_rsidiv: 'Plot1(RSI(Close, 14), "RSI");\nPlot2(50 + 40 * RSIDiv(14, 20), "Divergence");\nPlot3(70, "70");\nPlot4(30, "30");',
    p_macdh: 'Vars: M(0);\nM = MACD(Close, 12, 26);\nPlot1(M - XAverage(M, 9), "Histogram");\nPlot2(0, "0");',
    p_cmo: 'Plot1(CMO(Close, 9), "CMO");\nPlot2(50, "50");\nPlot3(-50, "-50");',
    p_elder: 'Plot1(High - XAverage(Close, 13), "Bull power");\nPlot2(Low - XAverage(Close, 13), "Bear power");\nPlot3(0, "0");',
    p_volma: 'Plot1(Volume, "Volume");\nPlot2(Average(Volume, 20), "MA 20");\nPlot3(Average(Volume, 50), "MA 50");',
    p_chaikinosc: 'Plot1(ChaikinOsc(3, 10), "Chaikin osc.");\nPlot2(0, "0");', p_pvi: 'Vars: P(0);\nP = PVI();\nPlot1(P, "PVI");\nPlot2(XAverage(P, 255), "Signal");',
    p_bbw: 'Plot1((BollingerBand(Close, 20, 2) - BollingerBand(Close, 20, -2)) / Average(Close, 20) * 100, "BB width %");',
    p_volratio: 'Plot1(VolRatio(14), "Volatility ratio");\nPlot2(1, "1");', p_chaikinvol: 'Plot1(ChaikinVol(10), "Chaikin volatility %");\nPlot2(0, "0");',
    p_kcw: 'Plot1(4 * ATR(20) / XAverage(Close, 20) * 100, "Keltner width %");',
    p_pdi: 'Plot1(PDI(14), "+DI");', p_mdi: 'Plot1(MDI(14), "-DI");', p_dmi: 'Plot1(PDI(14), "+DI");\nPlot2(MDI(14), "-DI");\nPlot3(ADX(14), "ADX");',
    p_aroonup: 'Plot1((25 - (25 - 0)) * 0 + 100 * (Highest(High, 26) = High) + 0, "Aroon up (new high)");', p_aroonosc: 'Plot1(LRSlope(Close, 1) * 0 + (100 * (Highest(High, 26) = High)) - (100 * (Lowest(Low, 26) = Low)), "Aroon osc. (signal)");',
    p_ii: 'Plot1(II(21), "Intraday money flow %");\nPlot2(0, "0");', p_smi: 'Vars: S(0);\nS = SMIndex();\nPlot1(S, "Smart Money Index");\nPlot2(Average(S, 20), "MA 20");',
    p_cashmeter: 'Plot1(CashMeter(20), "Cash flow meter");\nPlot2(50, "50");', p_instflow: 'Plot1(InstFlow(20), "Institutional flow");', p_pressure: 'Plot1(Pressure(14), "Buy / sell pressure");\nPlot2(0, "0");',
    p_lrslope: 'Plot1(LRSlope(Close, 14), "LR slope");\nPlot2(0, "0");', p_lrfc: 'Plot1(LRForecast(Close, 14), "LR forecast");', p_stderr: 'Plot1(StdErr(Close, 14), "Std. error");', p_r2: 'Plot1(RSquared(Close, 14), "R²");\nPlot2(0.7, "0.7");',
    p_z: 'Plot1(ZScore(Close, 20), "Z-score");\nPlot2(2, "+2");\nPlot3(-2, "-2");\nPlot4(0, "0");', p_beta: 'Plot1(Beta(60), "Beta vs TASI");\nPlot2(1, "1");', p_corr: 'Plot1(Correl(20), "Correlation vs TASI");\nPlot2(0, "0");',
    p_rscomp: 'Vars: R(0);\nR = RSComp();\nPlot1(R, "RS vs TASI");\nPlot2(Average(R, 20), "MA 20");\nPlot3(100, "100");',
    p_ewo: 'Plot1(Average((High + Low) / 2, 5) - Average((High + Low) / 2, 35), "EWO");\nPlot2(0, "0");',
    p_smartcash: 'Vars: S(0);\nS = SmartCash();\nPlot1(S, "Smart cash flow");\nPlot2(XAverage(S, 20), "EMA 20");', p_smartflow: 'Plot1(SmartFlow(14), "Smart money flow");\nPlot2(0, "0");',
    p_smartscore: 'Plot1(SmartScore(), "Smart conditions");\nPlot2(60, "60");', p_smarttrend: 'Plot1(SmartTrend(), "Smart trend");\nPlot2(0, "0");', p_smartmom: 'Plot1(SmartMom(), "Smart momentum");\nPlot2(0, "0");',
    p_instact: 'Plot1(InstAct(20), "Institutional activity");\nPlot2(2, "+2");\nPlot3(-2, "-2");', p_bigtrades: 'Plot1(BigTrades(20), "Big trades");\nPlot2(0, "0");', p_closestr: 'Plot1(CloseStr(5), "Closing / auction strength");\nPlot2(0, "0");',
    p_sectorrs: 'Vars: R(0);\nR = SectorRS();\nPlot1(R, "RS vs sector");\nPlot2(Average(R, 20), "MA 20");\nPlot3(100, "100");', p_rsrank: 'Plot1(RSRank(63), "RS rank");\nPlot2(80, "80");\nPlot3(20, "20");',
    p_sentiment: 'Plot1(Sentiment(), "Market sentiment");\nPlot2(70, "70");\nPlot3(30, "30");',
  };
  // Aroon up / down / oscillator need "bars since": exact functions
  Object.assign(STS.proFns, {
    AROONUP: (a, F, n) => { const k = L(a[0], 25); const o = nul(n); for (let i = k; i < n; i++) { let j0 = i; for (let j = i - k; j <= i; j++) { if (F.High[j] >= F.High[j0]) { j0 = j; } } o[i] = ((k - (i - j0)) / k) * 100; } return o; },
    AROONDN: (a, F, n) => { const k = L(a[0], 25); const o = nul(n); for (let i = k; i < n; i++) { let j0 = i; for (let j = i - k; j <= i; j++) { if (F.Low[j] <= F.Low[j0]) { j0 = j; } } o[i] = ((k - (i - j0)) / k) * 100; } return o; },
  });
  Object.assign(SPEC, { AROONUP: [0, 1, 'Aroon up', 'AroonUp(25)', 'osc'], AROONDN: [0, 1, 'Aroon down', 'AroonDn(25)', 'osc'] });
  Object.assign(NEW, { p_aroonup: 'Plot1(AroonUp(25), "Aroon up");\nPlot2(70, "70");', p_aroondn: 'Plot1(AroonDn(25), "Aroon down");\nPlot2(30, "30");', p_aroonosc: 'Plot1(AroonUp(25) - AroonDn(25), "Aroon oscillator");\nPlot2(0, "0");' });
  if (STS.chartCatalog) { Object.assign(STS.chartCatalog, NEW); }

  // ---------------- the list, in the owner's groups ----------------
  const I = (id, en, ar, p, kind) => ({ id, en, ar, p: p || '', kind: kind || 'live' });
  const TOOL = (name, ar) => I('tool_' + name.replace(/[^A-Za-z0-9]+/g, '_'), name, ar, '', 'tool');
  const PANEL = (id, en, ar) => I('panel_' + id, en, ar, '', 'panel');
  const GROUPS = [
    ['g_trend', 'Trend indicators', 'مؤشرات الاتجاه', [I('sma', 'Simple Moving Average (SMA)', 'المتوسط المتحرك البسيط', '5'), I('ema', 'Exponential Moving Average (EMA)', 'المتوسط المتحرك الأسي', '9'), I('wma', 'Weighted Moving Average (WMA)', 'المتوسط المتحرك المرجح', '10'), I('hma', 'Hull Moving Average (HMA)', 'متوسط هَل', '9'), I('p_vma', 'Variable Moving Average (VMA)', 'المتوسط المتغير', '14'), I('p_ama', 'Adaptive Moving Average (AMA)', 'المتوسط التكيفي', '10 2 30'), I('maribbon', 'Moving Average Ribbon', 'شريط المتوسطات', '5–50'), I('env', 'Moving Average Envelope', 'غلاف المتوسط', '10 2%'), I('bb', 'Bollinger Bands', 'نطاقات بولينجر', '10 2'), I('kc', 'Keltner Channels', 'قنوات كلتنر', '10 1.5'), I('dc', 'Donchian Channels', 'قنوات دونشيان', '10'), I('psar', 'Parabolic SAR', 'البارابوليك سار', '0.02 0.2'), I('ichimoku', 'Ichimoku Cloud', 'سحابة إيشيموكو', '9 26 52'), I('supertrend', 'SuperTrend', 'سوبر ترند', '10 3'), I('p_alligator', 'Alligator', 'التمساح', '13 8 5'), I('zigzag', 'Zig Zag', 'زيج زاج', 'pivots')]],
    ['g_mom', 'Momentum indicators', 'مؤشرات الزخم', [I('rsi', 'Relative Strength Index (RSI)', 'مؤشر القوة النسبية', '14'), I('p_rsidiv', 'RSI Divergence', 'انحراف RSI', '14 20'), I('stoch', 'Stochastic Oscillator', 'مذبذب ستوكاستك', '9 3 3'), I('stochrsi', 'Stochastic RSI', 'ستوكاستك RSI', '14'), I('macd', 'MACD', 'الماكد', '5 13 4'), I('p_macdh', 'MACD Histogram', 'مدرج الماكد', '12 26 9'), I('mom', 'Momentum', 'الزخم', '10'), I('roc', 'Rate of Change (ROC)', 'معدل التغير', '9'), I('cci', 'Commodity Channel Index (CCI)', 'مؤشر قناة السلع', '14'), I('wr', 'Williams %R', 'وليامز %R', '14'), I('trix', 'TRIX', 'تريكس', '18'), I('uo', 'Ultimate Oscillator', 'المذبذب النهائي', '7 14 28'), I('p_cmo', 'Chande Momentum Oscillator (CMO)', 'مذبذب تشاند للزخم', '9'), I('p_elder', 'Elder Ray', 'أشعة إلدر', '13')]],
    ['g_vol', 'Volume indicators', 'مؤشرات الحجم', [I('obv', 'On Balance Volume (OBV)', 'حجم التوازن', ''), I('volume', 'Volume', 'الحجم', 'bars'), I('p_volma', 'Volume Moving Average', 'متوسط الحجم', '20 50'), I('mfi', 'Money Flow Index (MFI)', 'مؤشر تدفق الأموال', '14'), I('cmf', 'Chaikin Money Flow (CMF)', 'تدفق أموال تشايكن', '20'), I('p_chaikinosc', 'Chaikin Oscillator', 'مذبذب تشايكن', '3 10'), I('vosc', 'Volume Oscillator', 'مذبذب الحجم', '5 10'), I('eom', 'Ease of Movement (EMV)', 'سهولة الحركة', '14'), I('nvi', 'Negative Volume Index (NVI)', 'مؤشر الحجم السلبي', ''), I('p_pvi', 'Positive Volume Index (PVI)', 'مؤشر الحجم الإيجابي', ''), I('ad', 'Accumulation Distribution Line (A/D)', 'خط التجميع والتوزيع', ''), I('vwap', 'Volume Weighted Average Price (VWAP)', 'متوسط السعر المرجح بالحجم', '20'), I('vprofile', 'Volume Profile', 'ملف الحجم', '24 rows', 'overlay')]],
    ['g_vty', 'Volatility indicators', 'مؤشرات التذبذب', [I('atr', 'Average True Range (ATR)', 'متوسط المدى الحقيقي', '14'), I('p_bbw', 'Bollinger Band Width', 'عرض نطاقات بولينجر', '20 2'), I('bbp', 'Bollinger Band %B', 'بولينجر %B', '10 2'), I('stdev', 'Standard Deviation', 'الانحراف المعياري', '20'), I('hv', 'Historical Volatility', 'التذبذب التاريخي', '20'), I('p_volratio', 'Volatility Ratio', 'نسبة التذبذب', '14'), I('p_chaikinvol', 'Chaikin Volatility', 'تذبذب تشايكن', '10'), I('p_kcw', 'Keltner Channel Width', 'عرض قناة كلتنر', '20')]],
    ['g_str', 'Strength indicators', 'مؤشرات القوة والاتجاه', [I('adx', 'Average Directional Index (ADX)', 'مؤشر الاتجاه المتوسط', '14'), I('p_pdi', 'Positive Directional Indicator (+DI)', 'مؤشر الاتجاه الموجب', '14'), I('p_mdi', 'Negative Directional Indicator (-DI)', 'مؤشر الاتجاه السالب', '14'), I('p_dmi', 'Directional Movement Index (DMI)', 'مؤشر الحركة الاتجاهية', '14'), I('p_aroonup', 'Aroon Up', 'آرون صاعد', '25'), I('p_aroondn', 'Aroon Down', 'آرون هابط', '25'), I('p_aroonosc', 'Aroon Oscillator', 'مذبذب آرون', '25')]],
    ['g_cash', 'Cash flow indicators', 'مؤشرات التدفق النقدي', [I('mfi', 'Money Flow Index (MFI)', 'مؤشر تدفق الأموال', '14'), I('cmf', 'Chaikin Money Flow', 'تدفق أموال تشايكن', '20'), I('ad', 'Accumulation Distribution', 'التجميع والتوزيع', ''), I('p_ii', 'Intraday Money Flow', 'التدفق النقدي اللحظي', '21'), I('p_smi', 'Smart Money Index', 'مؤشر الأموال الذكية', 'daily'), I('p_cashmeter', 'Cash Flow Meter', 'مقياس التدفق النقدي', '20'), I('p_instflow', 'Institutional Flow', 'تدفق المؤسسات', '20'), I('p_pressure', 'Buyer/Seller Pressure', 'ضغط المشترين / البائعين', '14')]],
    ['g_stat', 'Statistical indicators', 'المؤشرات الإحصائية', [I('p_beta', 'Beta', 'بيتا', '60 · TASI'), I('p_corr', 'Correlation Coefficient', 'معامل الارتباط', '20 · TASI'), I('linreg', 'Linear Regression', 'الانحدار الخطي', '14'), I('p_lrslope', 'Linear Regression Slope', 'ميل الانحدار الخطي', '14'), I('p_lrfc', 'Linear Regression Forecast', 'توقع الانحدار الخطي', '14'), I('p_stderr', 'Standard Error', 'الخطأ المعياري', '14'), I('p_r2', 'R-Squared', 'معامل التحديد R²', '14'), I('p_z', 'Z-Score', 'الدرجة المعيارية Z', '20')]],
    ['g_mkt', 'Professional market indicators', 'مؤشرات السوق الاحترافية', [PANEL('breadth', 'Market Breadth', 'اتساع السوق'), PANEL('adline', 'Advance / Decline Line', 'خط الصاعد / الهابط'), PANEL('adratio', 'Advance / Decline Ratio', 'نسبة الصاعد / الهابط'), PANEL('tick', 'Tick Index', 'مؤشر التك'), PANEL('trin', 'Arms Index (TRIN)', 'مؤشر آرمز TRIN'), PANEL('nhnl', 'New Highs/New Lows', 'القمم / القيعان الجديدة'), I('p_rscomp', 'Relative Strength Comparison', 'مقارنة القوة النسبية', 'TASI'), PANEL('rrg', 'Relative Rotation Graph (RRG)', 'مخطط الدوران النسبي RRG')]],
    ['g_fib', 'Fibonacci tools', 'أدوات فيبوناتشي', [TOOL('Fibonacci retracement', 'تصحيح فيبوناتشي'), TOOL('Trend-based Fibonacci extension', 'امتداد فيبوناتشي'), TOOL('Fibonacci expansion', 'توسع فيبوناتشي'), TOOL('Fibonacci speed resistance fan', 'مروحة فيبوناتشي'), TOOL('Fibonacci speed resistance arcs', 'أقواس فيبوناتشي'), TOOL('Fibonacci time zones', 'المناطق الزمنية لفيبوناتشي'), TOOL('Fibonacci channel', 'قناة فيبوناتشي'), I('fibret', 'Auto Fibonacci retracement', 'تصحيح فيبوناتشي تلقائي', 'last swing', 'layer:fib')]],
    ['g_adv', 'Advanced analysis', 'موجات ونماذج متقدمة', [I('ew_layer', 'Elliott Wave', 'موجات إليوت', 'auto', 'layer:elliott'), I('p_ewo', 'Elliott Wave Oscillator', 'مذبذب موجات إليوت', '5 35'), I('hm_auto', 'Harmonic Patterns (best fit)', 'النماذج التوافقية', 'auto', 'layer:harmonic'), I('hm_gartley', 'Gartley', 'جارتلي', 'XABCD', 'layer:harmonic'), I('hm_butterfly', 'Butterfly', 'الفراشة', 'XABCD', 'layer:harmonic'), I('hm_bat', 'Bat', 'الخفاش', 'XABCD', 'layer:harmonic'), I('hm_crab', 'Crab', 'السلطعون', 'XABCD', 'layer:harmonic'), TOOL('Shark pattern', 'القرش'), I('hm_cypher', 'Cypher', 'سايفر', 'XABCD', 'layer:harmonic'), TOOL('Wolfe wave', 'موجة وولف'), TOOL('Gann fan', 'مروحة جان'), TOOL('Gann box', 'شبكة جان'), TOOL('Andrews pitchfork', 'شوكة أندروز')]],
    ['g_smart', 'Smart Ticker indicators', 'مؤشرات Smart Ticker الذكية', [I('p_smartcash', 'Smart Cash Flow', 'التدفق النقدي الذكي', ''), I('p_smartflow', 'Smart Money Flow', 'تدفق الأموال الذكية', '14'), I('p_smartscore', 'Smart Scanner Conditions', 'شروط الماسح الذكية', '0-100'), I('p_smarttrend', 'Smart Trend Direction', 'اتجاه الترند الذكي', ''), I('p_smartmom', 'Smart Momentum', 'الزخم الذكي', ''), I('p_instact', 'Institutional Activity Index', 'مؤشر نشاط المؤسسات', '20'), I('p_bigtrades', 'Big Trades Indicator', 'مؤشر الصفقات الكبيرة', '20'), I('p_closestr', 'Auction Strength Indicator', 'مؤشر قوة المزاد', '5'), I('p_sectorrs', 'Sector Rotation Indicator', 'مؤشر دوران القطاعات', 'sector'), I('p_rsrank', 'Relative Strength Ranking', 'ترتيب القوة النسبية', '63'), I('p_sentiment', 'Market Sentiment Indicator', 'مؤشر معنويات السوق', 'TASI')]],
  ];
  // the Shark pattern is drawn with the XABCD tool (0-X-A-B-C points)
  const TOOLNAME = { tool_Shark_pattern: 'XABCD pattern', tool_Anchored_VWAP: 'Anchored VWAP' };
  const dict = {}; GROUPS.forEach((g) => { dict[g[1]] = g[2]; g[3].forEach((it) => { dict[it.en] = it.ar; }); }); STS.i18n.add(dict);
  const lib0 = C.library;
  C.library = function () {
    const old = lib0.call(this); const ar = STS.i18n.lang() === 'ar'; const used = {};
    const groups = GROUPS.map((g) => ({ id: g[0], name: ar ? g[2] : g[1], items: g[3].map((it) => { used[it.id] = 1; return [it.id, ar ? it.ar : it.en, it.p, it.kind]; }) }));
    // everything else that was in the list stays, in "More indicators & patterns"
    const rest = []; old.forEach((c) => c.items.forEach((it) => { if (!used[it[0]]) { rest.push(it); } }));
    return groups.concat(rest.length ? [{ id: 'g_more', name: ar ? 'مؤشرات ونماذج أخرى' : 'More indicators & patterns', items: rest }] : []);
  };
  STS.chartGroups = GROUPS;

  // ---------------- tools, windows and layers started from the list ----------------
  const rv = C.renderVals;
  C.renderVals = function () {
    const v = rv.apply(this, arguments);
    try {
      const st = this.state || {}; const added = st.added || {};
      const keys = Object.keys(added).filter((k) => added[k] && (/^tool_/.test(k) || /^panel_/.test(k) || k === 'ew_layer'));
      if (keys.length) {
        const a = Object.assign({}, added); keys.forEach((k) => { delete a[k]; });
        const up = { added: a };
        keys.forEach((k) => {
          if (/^tool_/.test(k)) { const it = GROUPS.reduce((x, g) => x || g[3].find((q) => q.id === k), null); up.tool = TOOLNAME[k] || (it ? it.en : ''); up.menu = ''; }
          else if (k === 'ew_layer') { up.show = Object.assign({}, st.show || {}, { elliott: true }); up.tab = 'elliott'; }
          else { setTimeout(() => openInternals(k.slice(6)), 0); up.menu = ''; }
        });
        setTimeout(() => this.setState(up), 0);
      }
      // tags in the list: TOOL / WINDOW / ON CHART instead of "needs history"
      if (Array.isArray(v.libItems)) {
        const kindByName = {}; GROUPS.forEach((g) => g[3].forEach((it) => { kindByName[it.en] = it.kind; kindByName[it.ar] = it.kind; }));
        v.libItems.forEach((x) => { const k = kindByName[x.name]; if (k === 'tool') { x.tag = T('DRAWING TOOL'); x.tagColor = 'var(--s2)'; x.action = T('DRAW'); } else if (k === 'panel') { x.tag = T('WINDOW'); x.tagColor = 'var(--s4)'; x.action = T('OPEN'); } else if (k === 'overlay') { x.tag = T('ON CHART'); x.tagColor = 'var(--up)'; } });
      }
      if (Array.isArray(v.libOnly)) { v.libOnly = v.libOnly.filter((x) => !/Volume profile/i.test(x.name) && x.name !== 'Volume Profile' && x.name !== 'ملف الحجم'); v.hasLibOnly = v.libOnly.length > 0; }
    } catch (e) { /* keep the chart */ }
    requestAnimationFrame(paintProfile);
    return v;
  };
  STS.i18n.add({ 'DRAWING TOOL': 'أداة رسم', 'WINDOW': 'نافذة', 'OPEN': 'فتح', 'DRAW': 'رسم', 'ON CHART': 'على الرسم' });
  // Fibonacci expansion and Wolfe wave in the drawing tool bar too
  const td0 = C.toolData;
  if (td0) { C.toolData = function () { return td0.call(this).map((g) => (g[0] === 'fib' && !g[3].some((x) => x[0] === 'Fibonacci expansion') ? [g[0], g[1], g[2], g[3].concat([['Fibonacci expansion', '']])] : g[0] === 'harmonic' && !g[3].some((x) => x[0] === 'Wolfe wave') ? [g[0], g[1], g[2], g[3].concat([['Wolfe wave', '']])] : g)); }; }

  // ---------------- volume profile on the price chart ----------------
  let vp = null;
  function paintProfile() {
    const c = inst(); const on = c && c.state && c.state.added && c.state.added.vprofile && STS.view() === 'chart';
    if (!on) { if (vp) { vp.style.display = 'none'; } return; }
    const G = STS.draw && STS.draw.geo ? STS.draw.geo() : null; if (!G) { return; }
    const bars = G.bars; if (!bars.length) { return; }
    const lo = Math.min(...bars.map((b) => b[4])); const hi = Math.max(...bars.map((b) => b[3])); const rows = 24; const step = (hi - lo) / rows || 1;
    const bins = new Array(rows).fill(0).map(() => ({ up: 0, dn: 0 }));
    bars.forEach((b) => { const v = Number(b[7]) || 0; if (!v) { return; } const a = Math.floor((b[4] - lo) / step); const z = Math.min(rows - 1, Math.floor((b[3] - lo) / step)); const k = Math.max(1, z - a + 1); for (let i = Math.max(0, a); i <= z; i++) { if (b[5] >= b[2]) { bins[i].up += v / k; } else { bins[i].dn += v / k; } } });
    const mx = Math.max(1, ...bins.map((x) => x.up + x.dn)); const poc = bins.reduce((m, x, i) => (x.up + x.dn > bins[m].up + bins[m].dn ? i : m), 0);
    if (!vp || !vp.isConnected) { vp = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); vp.setAttribute('class', 'sx-draw sx-vprofile'); STS.layer().insertBefore(vp, STS.layer().firstChild); }
    vp.style.display = ''; Object.assign(vp.style, { position: 'fixed', left: G.r.left + 'px', top: G.r.top + 'px', width: G.r.width + 'px', height: G.r.height + 'px', pointerEvents: 'none' });
    vp.setAttribute('viewBox', G.r.left + ' ' + G.r.top + ' ' + G.r.width + ' ' + G.r.height);
    const maxW = G.r.width * 0.22; let html = '';
    bins.forEach((x, i) => { const y1 = G.p2y(lo + (i + 1) * step); const y2 = G.p2y(lo + i * step); const h = Math.max(1, y2 - y1 - 1); const wu = (x.up / mx) * maxW; const wd = (x.dn / mx) * maxW; const xr = G.r.right - 4; html += '<rect x="' + (xr - wu - wd) + '" y="' + y1 + '" width="' + wu + '" height="' + h + '" fill="var(--up)" fill-opacity="0.28"/><rect x="' + (xr - wd) + '" y="' + y1 + '" width="' + wd + '" height="' + h + '" fill="var(--dn)" fill-opacity="0.28"/>'; });
    const py = G.p2y(lo + (poc + 0.5) * step); html += '<line x1="' + G.r.left + '" y1="' + py + '" x2="' + G.r.right + '" y2="' + py + '" stroke="var(--acc)" stroke-dasharray="5 4" stroke-width="1"/><text x="' + (G.r.left + 6) + '" y="' + (py - 4) + '" fill="var(--acc)" font-size="10.5" font-family="IBM Plex Mono, monospace">POC ' + (lo + (poc + 0.5) * step).toFixed(2) + '</text>';
    vp.innerHTML = html;
  }
  window.addEventListener('resize', () => requestAnimationFrame(paintProfile));

  // ---------------- market internals: breadth, A/D, TRIN, tick, new highs / lows (recorded from the live board) ----------------
  const IK = 'sts.internals';
  const day = () => new Date(Date.now() + (new Date().getTimezoneOffset() + 180) * 60000).toISOString().slice(0, 10);
  function sample() {
    const w = VW.watch && VW.watch.inst; if (!w || !w.quotes) { return null; }
    const rows = (w.quotes() || []).filter((r) => r && r[0] && !/^(TASI|NOMUC)/i.test(String(r[0])) && (!STS.tdwl || STS.tdwl.type(r) === 'eq') && r[10] > 0);
    if (!rows.length) { return null; }
    const adv = rows.filter((r) => r[4] > 0); const dec = rows.filter((r) => r[4] < 0);
    const av = adv.reduce((s, r) => s + (r[10] || 0), 0); const dv = dec.reduce((s, r) => s + (r[10] || 0), 0);
    return { t: new Date().toTimeString().slice(0, 5), n: rows.length, adv: adv.length, dec: dec.length, unch: rows.length - adv.length - dec.length, av, dv, up: rows.filter((r) => r[2] > 0).length, dn: rows.filter((r) => r[2] < 0).length, nh: rows.filter((r) => r[14] && r[3] >= r[14]).length, nl: rows.filter((r) => r[15] && r[3] <= r[15]).length };
  }
  function record() {
    const s = sample(); if (!s) { return; } let D = STS.store.get(IK, null); if (!D || D.day !== day()) { D = { day: day(), pts: [] }; }
    const last = D.pts[D.pts.length - 1]; if (last && last.t === s.t) { D.pts[D.pts.length - 1] = s; } else { D.pts.push(s); } if (D.pts.length > 600) { D.pts.shift(); } STS.store.set(IK, D);
  }
  if (!STS.embedded) { setInterval(record, 15000); STS.ready(() => setTimeout(record, 4000)); }
  const METRICS = {
    breadth: ['Market Breadth', (p) => (p.n ? ((p.adv - p.dec) / p.n) * 100 : null), '% (advancers − decliners) / traded stocks'],
    adline: ['Advance / Decline Line', null, 'running sum of (advancers − decliners), one point per sample'],
    adratio: ['Advance / Decline Ratio', (p) => (p.dec ? p.adv / p.dec : null), 'advancers ÷ decliners'],
    tick: ['Tick Index', (p) => p.up - p.dn, 'stocks whose last trade was an uptick − downtick'],
    trin: ['Arms Index (TRIN)', (p) => (p.dec && p.dv && p.av ? (p.adv / p.dec) / (p.av / p.dv) : null), '(advancers ÷ decliners) ÷ (advancing volume ÷ declining volume); below 1 = buying pressure'],
    nhnl: ['New Highs/New Lows', (p) => p.nh - p.nl, 'stocks at their day high − stocks at their day low'],
    // 1.9.3: McClellan oscillator / summation and the High-Low index over the recorded samples
    mcclellan: ['McClellan Oscillator', null, 'EMA 19 − EMA 39 of (advancers − decliners), over the recorded samples'],
    mcsum: ['McClellan Summation Index', null, 'running sum of the McClellan oscillator'],
    hlindex: ['High-Low Index', null, '10-sample average of new highs ÷ (new highs + new lows) × 100'],
  };
  const emaS = (a, n) => { const k = 2 / (n + 1); let e = null; return a.map((x) => { if (x == null) { return e; } e = e == null ? x : x * k + e * (1 - k); return e; }); };
  function series(sel, P) {
    if (sel === 'adline') { let s = 0; return P.map((p) => (s += p.adv - p.dec)); }
    if (sel === 'mcclellan' || sel === 'mcsum') { const ad = P.map((p) => p.adv - p.dec); const a = emaS(ad, 19); const b = emaS(ad, 39); const osc = a.map((x, i) => (x == null || b[i] == null ? null : x - b[i])); if (sel === 'mcclellan') { return osc; } let s = 0; return osc.map((x) => (s += x || 0)); }
    if (sel === 'hlindex') { const r = P.map((p) => (p.nh + p.nl ? (p.nh / (p.nh + p.nl)) * 100 : 50)); return r.map((x, i) => { const w = r.slice(Math.max(0, i - 9), i + 1); return w.reduce((a, b2) => a + b2, 0) / w.length; }); }
    return P.map(METRICS[sel][1]);
  }
  function openInternals(which) {
    if (which === 'rrg') { openRRG(); return; }
    let sel = METRICS[which] ? which : 'breadth';
    STS.panel({ id: 'internals', title: 'Market internals', w: 860, h: 560, every: 5000, tools(bar, ctx) {
      const s = el('select', { class: 'sx-select sx-sm', style: 'width:auto' }, Object.keys(METRICS).map((k) => el('option', { value: k, text: T(METRICS[k][0]) }))); s.value = sel; s.onchange = () => { sel = s.value; ctx.refresh(); }; bar.appendChild(s);
    }, render(b, ctx) {
      record(); b.textContent = ''; const D = STS.store.get(IK, { pts: [] }) || { pts: [] }; const P = D.pts || []; const M = METRICS[sel];
      const vals = series(sel, P);
      const cur = P[P.length - 1];
      b.appendChild(el('div', { class: 'sx-kpis' }, [['Advancing', cur ? cur.adv : '—', 'sx-up'], ['Declining', cur ? cur.dec : '—', 'sx-dn'], ['Unchanged', cur ? cur.unch : '—', ''], [M[0], vals.length && vals[vals.length - 1] != null ? Number(vals[vals.length - 1]).toFixed(2) : '—', ''], ['Samples', P.length, '']].map((q) => el('div', { class: 'sx-kpi' }, [el('span', { text: T(q[0]) }), el('b', { class: 'sx-num ' + q[2], text: String(q[1]) })]))));
      const cv = el('canvas', { class: 'sx-canvas', style: 'height:300px;width:100%' }); b.appendChild(cv);
      requestAnimationFrame(() => STS.lineChart && STS.lineChart(cv, [{ color: '#1463FF', pts: vals }], { labels: P.map((p) => p.t), empty: 'Recording from the live board — a point every 15 seconds' }));
      b.appendChild(el('div', { class: 'sx-note', text: T(M[0]) + ' = ' + M[2] + '. ' + T('Recorded from the live board every 15 seconds while the app is open (kept for today). Main-market and Nomu equities with trades.') }));
    } });
  }
  // Relative Rotation Graph: sectors against TASI (RS-ratio and RS-momentum, last 5 weeks as a tail)
  function openRRG() {
    STS.panel({ id: 'rrg', title: 'Relative Rotation Graph (RRG)', w: 820, h: 680, every: 15000, render(b) {
      b.textContent = ''; const get = (s) => { try { const R = window.__stsChartSeries(s, '1W', '1Y'); return R && R.live && R.bars && R.bars.length > 20 ? R.bars : null; } catch (e) { return null; } };
      const tasi = get('TASI'); const names = STS.tdwl ? STS.tdwl.names() : {}; const pts = [];
      if (tasi) {
        const tm = new Map(tasi.map((q) => [String(q[6] || q[0]), q[5]]));
        Object.keys(SECTOR_CODES).forEach((k) => { const bars = get(SECTOR_CODES[k]); if (!bars) { return; } const rs = bars.map((q) => { const t = tm.get(String(q[6] || q[0])); return t ? (q[5] / t) * 100 : null; }).filter((v) => v != null); if (rs.length < 20) { return; } const m10 = sma(rs, 10); const ratio = rs.map((v, i) => (m10[i] ? 100 * (v / m10[i]) : null)); const mom = ratio.map((v, i) => (i >= 4 && v != null && ratio[i - 4] ? 100 * (v / ratio[i - 4]) : null)); const tail = []; for (let i = ratio.length - 5; i < ratio.length; i++) { if (ratio[i] != null && mom[i] != null) { tail.push([ratio[i], mom[i]]); } } if (tail.length) { pts.push({ k, name: STS.i18n.lang() === 'ar' && STS.tdwl ? STS.tdwl.nameAr(k) : (names[k] || k), tail }); } });
      }
      if (!pts.length) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('The RRG needs the weekly history of TASI and the sector indices from DFN (sign in to the DFN Client API).') })); return; }
      const cv = el('canvas', { class: 'sx-canvas', style: 'height:520px;width:100%' }); b.appendChild(cv);
      requestAnimationFrame(() => {
        const dpr = window.devicePixelRatio || 1; const W = cv.clientWidth; const H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
        const all = pts.reduce((a, p) => a.concat(p.tail), []); const xs = all.map((q) => q[0]); const ys = all.map((q) => q[1]); const sx = Math.max(2, ...xs.map((x) => Math.abs(x - 100))) * 1.15; const sy = Math.max(2, ...ys.map((y) => Math.abs(y - 100))) * 1.15;
        const X = (x) => W / 2 + ((x - 100) / sx) * (W / 2 - 20); const Y = (y) => H / 2 - ((y - 100) / sy) * (H / 2 - 20);
        [['Leading', 'rgba(18,161,80,.08)', W / 2, 0], ['Weakening', 'rgba(245,158,11,.08)', W / 2, H / 2], ['Lagging', 'rgba(229,72,77,.08)', 0, H / 2], ['Improving', 'rgba(20,99,255,.08)', 0, 0]].forEach((q) => { g.fillStyle = q[1]; g.fillRect(q[2], q[3], W / 2, H / 2); g.fillStyle = '#64748B'; g.font = '600 12px IBM Plex Sans, sans-serif'; g.fillText(T(q[0]), q[2] + 8, q[3] + 16); });
        g.strokeStyle = '#94A3B8'; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
        const cols = ['#1463FF', '#E5484D', '#12A150', '#F59E0B', '#8B5CF6', '#06B6D4', '#D6336C', '#64748B'];
        pts.forEach((p, i) => { const c = cols[i % cols.length]; g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 1.5; g.beginPath(); p.tail.forEach((q, j) => { if (j) { g.lineTo(X(q[0]), Y(q[1])); } else { g.moveTo(X(q[0]), Y(q[1])); } }); g.stroke(); const lq = p.tail[p.tail.length - 1]; g.beginPath(); g.arc(X(lq[0]), Y(lq[1]), 4, 0, Math.PI * 2); g.fill(); g.font = '11px IBM Plex Sans, sans-serif'; g.fillText(p.name, X(lq[0]) + 6, Y(lq[1]) - 4); });
      });
      b.appendChild(el('div', { class: 'sx-note', text: T('Sector indices against TASI, weekly: right = stronger than TASI (RS-ratio), up = gaining strength (RS-momentum); the tail shows the last 5 weeks.') }));
    } });
  }
  STS.marketInternals = openInternals;
  STS.i18n.add({
    'Market internals': 'مؤشرات السوق الداخلية', 'McClellan Oscillator': 'مذبذب ماكليلان', 'McClellan Summation Index': 'مؤشر تجميع ماكليلان', 'High-Low Index': 'مؤشر القمم والقيعان', 'Samples': 'العينات', 'Advancing': 'مرتفعة', 'Declining': 'منخفضة', 'Unchanged': 'دون تغيير', 'Leading': 'قائد', 'Weakening': 'يضعف', 'Lagging': 'متأخر', 'Improving': 'يتحسن',
    'Recorded from the live board every 15 seconds while the app is open (kept for today). Main-market and Nomu equities with trades.': 'يُسجَّل من شاشة السوق المباشرة كل 15 ثانية ما دام التطبيق مفتوحاً (يُحفظ لليوم). أسهم السوق الرئيسية ونمو المتداولة.',
    'The RRG needs the weekly history of TASI and the sector indices from DFN (sign in to the DFN Client API).': 'يحتاج مخطط الدوران النسبي إلى التاريخ الأسبوعي لتاسي ومؤشرات القطاعات من DFN (سجّل الدخول إلى واجهة DFN).',
    'Sector indices against TASI, weekly: right = stronger than TASI (RS-ratio), up = gaining strength (RS-momentum); the tail shows the last 5 weeks.': 'مؤشرات القطاعات مقابل تاسي أسبوعياً: اليمين = أقوى من تاسي، الأعلى = قوة متزايدة؛ الذيل يوضح آخر 5 أسابيع.',
    'Recording from the live board — a point every 15 seconds': 'التسجيل من الشاشة المباشرة — نقطة كل 15 ثانية',
  });
  STS.actions = STS.actions || {}; STS.actions.internals = () => openInternals('breadth'); STS.actions.rrg = () => openRRG();
  if (STS.menuAdd) { STS.menuAdd('analyze', { id: 'analyze/internals', title: 'Market internals', ar: 'مؤشرات السوق الداخلية', items: [['analyze.internals', 'Market internals (breadth, A/D, TRIN, tick)', 'مؤشرات السوق الداخلية', 'sts:internals'], ['analyze.rrg', 'Relative Rotation Graph (RRG)', 'مخطط الدوران النسبي', 'sts:rrg']] }); }
})();

