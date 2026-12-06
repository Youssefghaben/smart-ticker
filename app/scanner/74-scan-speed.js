/* STS 1.9 — item 16: Scanner accuracy and speed
 *  - highest / lowest over N bars (HHV, LLV, % from 52-week high, stochastic) in one pass with a sliding window, and a
 *    missing value is skipped (it used to count as 0, which made LLV / stochastic wrong around gaps);
 *  - standard deviation (Bollinger) and "net cash flow, sum n" with running sums (they re-added the whole window on
 *    every bar, twice for the net-cash sum);
 *  The PRO Script engine used by Pro Chart formulas, the Formula Builder and the library got the same treatment
 *  (parts chart/03 and formula/02: one-pass Average / StdDev / Highest / Lowest, Wilder ATR, EMA across gaps).
 */
(function () {
  'use strict';
  const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!VW || !VW.scanner || !VW.scanner.cls) { return; }
  const P = VW.scanner.cls.prototype;
  function slide(a, n, better) {
    const o = new Array(a.length).fill(null); const q = [];
    for (let i = 0; i < a.length; i++) {
      if (a[i] != null) { while (q.length && !better(a[q[q.length - 1]], a[i])) { q.pop(); } q.push(i); }
      while (q.length && q[0] <= i - n) { q.shift(); }
      if (i >= n - 1 && q.length) { o[i] = a[q[0]]; }
    }
    return o;
  }
  function sum(a, n) {
    const o = new Array(a.length).fill(null); let s = 0;
    for (let i = 0; i < a.length; i++) { s += a[i] == null ? 0 : a[i]; if (i >= n) { s -= a[i - n] == null ? 0 : a[i - n]; } if (i >= n - 1) { o[i] = s; } }
    return o;
  }
  if (P.roll && !P.__sts19) {
    const r0 = P.roll;
    P.roll = function (a, n, f) {
      const k = Math.max(1, Math.round(n));
      if (f === Math.max) { return slide(a, k, (x, y) => x > y); }
      if (f === Math.min) { return slide(a, k, (x, y) => x < y); }
      return r0.call(this, a, n, f);
    };
    P.std = function (a, n) {
      const o = new Array(a.length).fill(null); let s1 = 0; let s2 = 0; let bad = 0;
      for (let i = 0; i < a.length; i++) {
        const v = a[i]; if (v == null) { bad++; } else { s1 += v; s2 += v * v; }
        if (i >= n) { const u = a[i - n]; if (u == null) { bad--; } else { s1 -= u; s2 -= u * u; } }
        if (i >= n - 1 && !bad) { const m = s1 / n; o[i] = Math.sqrt(Math.max(0, s2 / n - m * m)); }
      }
      return o;
    };
    const c0 = P.calc;
    P.calc = function (S, ind, p) {
      if (ind !== 'netcashn') { return c0.call(this, S, ind, p); }
      const d = this.inds()[ind]; const v = p && p[0] != null && p[0] !== '' ? Number(p[0]) : d[2][0][1]; const n = Math.round(isFinite(v) && v > 0 ? v : d[2][0][1]);
      const key = ind + ':' + n; if (S.cache[key]) { return S.cache[key]; }
      const out = sum(S.n, n); S.cache[key] = out; return out;
    };
    P.__sts19 = 1;
  }
  window.STS && (window.STS.scanMath = { slide, sum });
})();

