/* STS 1.9 (update 2026-11-19, owner's list item 1) — Scanner accuracy and more indicators
 *  - The scanner's daily history was SIMULATED (a random walk built backwards from today's price; only today's bar was
 *    real), so SMA / RSI / MACD / cross scans could not be right. It now uses the real DFN daily history (the same data
 *    as Pro Chart, loaded a few symbols a second and kept), with today's bar from the live quote. Intraday scans use real
 *    5-minute bars. Symbols whose history has not loaded yet are marked, and the window shows how many are real.
 *  - Formula fixes: SMA(50), EMA(20), SUM(5), ROC(10), REF(1), RSI(14) with one number now mean "of CLOSE over that many
 *    bars" (SMA(50) used to average the number 50, so CLOSE > SMA(50) tested "close above 50"); HHV(10) / LLV(10) use
 *    that length on HIGH / LOW (it used 20 bars of CLOSE); CROSS has CROSSDOWN as its pair.
 *  - 32 more indicators in the condition list and as formula functions.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.scanner || !VW.scanner.cls) { return; }
  const P = VW.scanner.cls.prototype; const T = (s) => STS.i18n.t(s);
  const inst = () => VW.scanner.inst;

  // ---------------- real history ----------------
  const REAL = {}; const Q = []; let qT = null; let gen = 0;
  const key = (sym, tf) => sym + '|' + tf;
  const KEEP_D = 750;
  const tovOf = (b) => (Number(b[7]) || 0) * ((b[2] + b[3] + b[4] + b[5]) / 4);
  const toRow = (b) => ({ d: String(b[6] || b[0]), o: b[2], h: b[3], l: b[4], c: b[5], v: Number(b[7]) || 0, t: tovOf(b), n: 0 });
  const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dLabel = (iso) => { const p = String(iso).split('-'); return p.length === 3 ? p[2] + '-' + (MON3[Number(p[1]) - 1] || '') + '-' + p[0] : String(iso); };
  const ryToday = () => new Date(Date.now() + 10800000).toISOString().slice(0, 10);
  function want(sym, tf) {
    const k = key(sym, tf); const r = REAL[k];
    if (r && Date.now() - r.at < (tf === 'D' ? 30 * 60000 : 60000)) { return r; }
    if (Q.indexOf(k) < 0 && !(r && r.busy)) { Q.push(k); }
    if (!qT) {
      qT = setInterval(() => {
        for (let n = 0; n < 4; n++) {
          const k2 = Q.shift(); if (!k2) { clearInterval(qT); qT = null; return; }
          const [s, tf2] = k2.split('|');
          // 2.4.6: 5 years asked, the last 750 daily bars kept: SMA / EMA 200 and the Wilder averages need the run-in
          // (one year gave EMA(200) only 50 bars after its start, up to 3 % off). Only real bars of the right kind count:
          // the chart's stand-ins (today's hourly bars for a symbol without daily history, daily bars for a symbol
          // without minutes) are not daily / intraday history.
          let L = null; try { L = window.__stsChartSeries(s, tf2 === 'D' ? '1D' : '5m', tf2 === 'D' ? '5Y' : '1D'); } catch (e) { L = null; }
          const right = !!L && (tf2 === 'D' ? L.iv === '1D' : L.iv !== '1D' && L.iv !== '1W' && L.iv !== '1M');
          if (L && L.live && right && L.bars && L.bars.length >= (tf2 === 'D' ? 30 : 5)) {
            REAL[k2] = tf2 === 'D' ? { bars: true, rows: L.bars.slice(-KEEP_D).map(toRow), at: Date.now(), lastD: L.lastD || '', liveD: L.liveD || '' } : { bars: L.bars.slice(), at: Date.now() };
            gen++;
          }
          else { const o = REAL[k2] || {}; o.tries = (o.tries || 0) + 1; o.at = o.at || 0; REAL[k2] = Object.assign(o, { bars: o.bars || null }); if (o.tries < 6) { Q.push(k2); } }
        }
      }, 450);
    }
    return r && r.bars ? r : null;
  }
  const liveOn = () => !!((window.__stsApi || {}).token) || !!(window.__stsP12 && window.__stsP12.ok);
  // 2.4.6: history that arrives later (first reading, or the daily re-reading) replaces the kept series at the next scan
  window.addEventListener('sts-backlog', (e) => { const d = (e && e.detail) || {}; if (!d.sym) { return; } const r = REAL[key(String(d.sym), d.intraday ? 'I' : 'D')]; if (r && r.bars) { r.at = 0; } });
  // the scanner keeps its series; drop them when new real history arrived so the next run uses it
  let seenGen = 0;
  setInterval(() => { const c = inst(); if (c && gen !== seenGen) { seenGen = gen; delete c.__hist; c.__ser = {}; delete c.__R; if (STS.view() === 'scanner' && c.__render) { c.__render(); } } }, 2500);
  const tov = (b) => (Number(b[7]) || 0) * ((b[2] + b[3] + b[4] + b[5]) / 4);
  if (P.hist && !P.__sts19hist) {
    const h0 = P.hist;
    // ---- 2.4.6: the live day of a symbol, kept until its quote or its history changes ----
    // (a) Today's bar exactly once. The kept series (up to 30 minutes old) already ends with the live day as it was when
    //     it was read; the live quote used to be added after it as one more bar whenever the price or the volume had
    //     moved, so during market hours every scan saw today twice ("previous close" was the price of some minutes ago,
    //     the % change did not match Market Watch). The quote's day is DFN's last trade date: the same day replaces the
    //     last bar, a later day is a new bar.
    // (b) Nothing is rebuilt for a symbol whose quote did not move. Every price update used to rebuild made-up minute
    //     bars and made-up daily history for all 500 symbols (and throw them away), then every series and indicator:
    //     0.5 to 1 second of blocked screen per update with the Scanner open or with a formula column in Market Watch.
    const DAY = {}; const QM = new WeakMap();
    const quoteOf = (c, sym) => { const qs = c.quotes(); let m = QM.get(qs); if (!m) { m = {}; qs.forEach((q) => { m[q[0]] = q; }); QM.set(qs, m); } return m[sym] || null; };
    const quoteRow = (q) => { const p = q[3] > 0 ? q[3] : q[16] || 0; return { d: dLabel(ryToday()), o: q[13] || p, h: Math.max(q[14] || p, p), l: Math.min(q[15] || p, p), c: p, v: q[10] || 0, t: q[11] || 0, n: q[17] || 0 }; };
    const dayOf = (q) => {
      const sym = q[0]; const r = want(sym, 'D'); if (!r || !r.rows || !r.rows.length) { return null; }
      const ld0 = window.__stsLiveDay ? window.__stsLiveDay(sym) : '';
      const sig = [r.at, ld0, q[3], q[10], q[11], q[13], q[14], q[15], q[17]].join('|');
      const hit = DAY[sym]; if (hit && hit.sig === sig) { hit.used = Date.now(); return hit; }
      let rows = r.rows; const last = rows[rows.length - 1];
      if (q[3] > 0 && q[13] > 0) {
        const live = { o: q[13], h: Math.max(q[14] || q[3], q[3]), l: Math.min(q[15] || q[3], q[3]), c: q[3], v: q[10] || 0, t: q[11] || 0, n: q[17] || 0 };
        let ld = ld0;
        if (!ld) { const same = Math.abs(last.c - live.c) < 1e-9 && Math.abs((last.v || 0) - live.v) < 1; ld = same || r.liveD ? r.lastD : ryToday(); if (r.lastD && ld < r.lastD) { ld = r.lastD; } }   // a feed without trade dates
        if (!r.lastD || ld === r.lastD) { if (!(live.v === 0 && last.v > 0)) { rows = rows.slice(0, -1); rows.push(Object.assign({}, last, live)); } }   // a quote emptied before the next open does not wipe the last session's bar
        else if (ld > r.lastD) { rows = rows.concat([Object.assign({ d: dLabel(ld) }, live)]); }
      }
      const o = { sig: sig, rows: rows, S: null, used: Date.now() }; DAY[sym] = o; return o;
    };
    setInterval(() => { const cut = Date.now() - 180000; Object.keys(DAY).forEach((k) => { if (DAY[k].used < cut) { delete DAY[k]; } }); }, 60000);   // not used for 3 minutes: memory back
    P.hist = function () {
      if (this.__hist) { return this.__hist; }
      if (!liveOn()) { this.__realN = 0; return h0.call(this); }
      // signed in: real history only. A symbol without it (still loading, or DFN has none) has the quote alone, which no
      // indicator can use; it used to get made-up history and could appear in the results.
      const H = { dates: [], sym: {} }; const qs = this.quotes(); let real = 0;
      qs.forEach((q) => { const d = dayOf(q); if (d) { H.sym[q[0]] = d.rows; real++; } else { H.sym[q[0]] = [quoteRow(q)]; } });
      this.__realN = real; this.__realOf = qs.length; this.__hist = H;
      return H;
    };
    const sim0 = P.sim;
    P.sim = function () {
      if (this.__sim) { return this.__sim; }
      if (!liveOn()) { return sim0.call(this); }
      const qs = this.quotes(); const sec = this.sectorOf(); const S = { clock: 0, sym: {}, live: true };   // no made-up minute bars
      qs.forEach((q) => { S.sym[q[0]] = { q: q, name: q[1], sector: sec[q[0]] || 'other', prev: q[16], tk: this.tickOf((q[3] > 0 ? q[3] : q[16]) || 1), bars: [], bid: q[7], offer: q[8], bidQty: q[6], offerQty: q[9], r: null, noTrade: !(q[3] > 0) }; });
      this.__sim = S; return S;
    };
    const oneBar = (q) => { const x = q ? quoteRow(q) : { d: '', o: 0, h: 0, l: 0, c: 0, v: 0, t: 0, n: 0 }; return { t: [x.d], o: [x.o], h: [x.h], l: [x.l], c: [x.c], v: [x.v], n: [x.n], to: [x.t], cache: {} }; };
    const s0 = P.series;
    P.series = function (sym, tf) {
      if (!liveOn()) { return s0.call(this, sym, tf); }
      if (tf === 'D') {
        const q = quoteOf(this, sym); const d = q ? dayOf(q) : null; if (!d) { return oneBar(q); }
        if (!d.S) { const h = d.rows; d.S = { t: h.map((x) => x.d), o: h.map((x) => x.o), h: h.map((x) => x.h), l: h.map((x) => x.l), c: h.map((x) => x.c), v: h.map((x) => x.v), n: h.map((x) => x.n), to: h.map((x) => x.t), cache: {} }; }
        return d.S;
      }
      this.__ser = this.__ser || {}; const k = sym + '|' + tf; if (this.__ser[k]) { return this.__ser[k]; }
      const r = want(sym, 'I'); let S;
      if (r && r.bars) { const b = r.bars; S = { t: b.map((x) => String(x[6] || x[0])), o: b.map((x) => x[2]), h: b.map((x) => x[3]), l: b.map((x) => x[4]), c: b.map((x) => x[5]), v: b.map((x) => Number(x[7]) || 0), n: b.map(() => 0), to: b.map(tov), cache: {} }; }
      else { S = oneBar(quoteOf(this, sym)); }   // no real minute bars: nothing to scan (it used to be made-up bars)
      this.__ser[k] = S; return S;
    };
    // the AI setup score needs short averages only: worked out on the last 260 bars, without keeping nine full series per symbol
    const ai0 = P.aiScoreSeries;
    P.aiScoreSeries = function (S) {
      const N = S.c.length; if (!liveOn() || N <= 300) { return ai0.call(this, S); }
      const cut = (a) => a.slice(N - 260); const T2 = { t: cut(S.t), o: cut(S.o), h: cut(S.h), l: cut(S.l), c: cut(S.c), v: cut(S.v), n: cut(S.n), to: cut(S.to), cache: {} };
      const o = new Array(N).fill(null); o[N - 1] = this.aiScoreParts(T2).reduce((a, x) => a + (x[2] ? x[1] : 0), 0); return o;
    };
    // the result rows say whether the history behind them is real
    const run0 = P.run;
    P.run = function (scan) {
      const isD = scan.tf === 'D'; const live = liveOn(); let def = '';
      // signed in, the same scan is worked out again at most every 3 seconds (it ran on every price update)
      if (live) { def = JSON.stringify([scan.tf, scan.match, scan.atLeast, scan.sector, scan.list, scan.minTov, scan.crit]) + '|' + STS.i18n.lang(); const M = this.__runMemo; if (M && M.def === def && Date.now() - M.at < M.keep) { return M.R; } }
      const R = run0.call(this, scan);
      const A = window.__stsApi || {}; const errs = (isD ? A.histErr : A.intraErr) || {};
      R.rows.forEach((r) => {
        const x = REAL[key(r.sym, isD ? 'D' : 'I')]; r.realHist = !!(live && x && x.bars);
        // signed in, a symbol whose real history is not there (still loading, or DFN has none) is not in the results
        if (live && !r.realHist) { r.ok = false; r.noHist = true; r.histErr = errs[r.sym] ? String(errs[r.sym]) : ''; }
      });
      if (live) { R.matched = R.rows.filter((r) => r.ok); }
      R.realN = R.rows.filter((r) => r.realHist).length; R.failN = R.rows.filter((r) => r.noHist && r.histErr).length; R.live = live;
      if (live) { this.__runMemo = { def: def, at: Date.now(), keep: Math.max(3000, (R.ms || 0) * 10), R: R }; }
      return R;
    };
    P.__sts19hist = 1;
  }
  STS.scanHistory = { want, state: () => ({ loaded: Object.keys(REAL).filter((k) => REAL[k].bars).length, queued: Q.length }) };

  // ---------------- more indicators ----------------
  const ADD = {
    wma: ['WMA', 'Trend', [['n', 20]]], hma: ['Hull MA', 'Trend', [['n', 20]]], dema: ['DEMA', 'Trend', [['n', 20]]], tema: ['TEMA', 'Trend', [['n', 20]]],
    vwapn: ['Rolling VWAP', 'Trend', [['n', 20]]], psar: ['Parabolic SAR', 'Trend', []], supertrend: ['SuperTrend line', 'Trend', [['n', 10], ['mult', 3]]], stdir: ['SuperTrend direction (1 up, -1 down)', 'Trend', [['n', 10], ['mult', 3]]],
    ichconv: ['Ichimoku conversion line', 'Trend', [['n', 9]]], ichbase: ['Ichimoku base line', 'Trend', [['n', 26]]], pdi: ['+DI', 'Trend', [['n', 14]]], mdi: ['-DI', 'Trend', [['n', 14]]],
    aroonup: ['Aroon up', 'Trend', [['n', 25]]], aroondn: ['Aroon down', 'Trend', [['n', 25]]], distsma: ['% from SMA', 'Trend', [['n', 50]]],
    cci: ['CCI', 'Momentum', [['n', 20]]], willr: ['Williams %R', 'Momentum', [['n', 14]]], stochrsi: ['Stochastic RSI', 'Momentum', [['n', 14]]], mfi: ['Money flow index', 'Momentum', [['n', 14]]],
    trix: ['TRIX', 'Momentum', [['n', 15]]], ppo: ['PPO %', 'Momentum', [['fast', 12], ['slow', 26]]], ao: ['Awesome oscillator', 'Momentum', []], mom: ['Momentum (price change)', 'Momentum', [['n', 10]]], upbars: ['Up closes in a row', 'Momentum', []],
    donup: ['Donchian upper', 'Volatility', [['n', 20]]], donlow: ['Donchian lower', 'Volatility', [['n', 20]]], kcup: ['Keltner upper', 'Volatility', [['n', 20], ['mult', 2]]], kclow: ['Keltner lower', 'Volatility', [['n', 20], ['mult', 2]]],
    stdev: ['Standard deviation', 'Volatility', [['n', 20]]], hv: ['Historical volatility % (annual)', 'Volatility', [['n', 20]]], gap: ['Gap % (open vs previous close)', 'Price', []], high52: ['52-week high', 'Price', []], low52: ['52-week low', 'Price', []],
    cmf: ['Chaikin money flow', 'Volume & cash', [['n', 20]]], pivot: ['Pivot point (previous bar)', 'Price', []],
  };
  const AR = {
    'WMA': 'المتوسط المرجح', 'Hull MA': 'متوسط هَل', 'DEMA': 'المتوسط الأسي المزدوج', 'TEMA': 'المتوسط الأسي الثلاثي', 'Rolling VWAP': 'متوسط السعر المرجح بالكمية', 'Parabolic SAR': 'البارابوليك سار', 'SuperTrend line': 'خط سوبر ترند', 'SuperTrend direction (1 up, -1 down)': 'اتجاه سوبر ترند (1 صاعد، ‎-1 هابط)',
    'Ichimoku conversion line': 'خط التحويل (إيشيموكو)', 'Ichimoku base line': 'خط الأساس (إيشيموكو)', '+DI': '‎+DI', '-DI': '‎-DI', 'Aroon up': 'آرون صاعد', 'Aroon down': 'آرون هابط', '% from SMA': '% عن المتوسط البسيط', 'CCI': 'مؤشر قناة السلع CCI', 'Williams %R': 'وليامز %R', 'Stochastic RSI': 'ستوكاستك RSI', 'Money flow index': 'مؤشر تدفق الأموال',
    'TRIX': 'تريكس', 'PPO %': 'مذبذب السعر النسبي %', 'Awesome oscillator': 'المذبذب الرائع', 'Momentum (price change)': 'الزخم (تغير السعر)', 'Up closes in a row': 'إغلاقات صاعدة متتالية', 'Donchian upper': 'دونشيان العلوي', 'Donchian lower': 'دونشيان السفلي', 'Keltner upper': 'كلتنر العلوي', 'Keltner lower': 'كلتنر السفلي',
    'Standard deviation': 'الانحراف المعياري', 'Historical volatility % (annual)': 'التذبذب التاريخي % (سنوي)', 'Gap % (open vs previous close)': 'الفجوة % (الافتتاح مقابل الإغلاق السابق)', '52-week high': 'أعلى 52 أسبوعاً', '52-week low': 'أدنى 52 أسبوعاً', 'Chaikin money flow': 'تدفق أموال تشايكن', 'Pivot point (previous bar)': 'نقطة الارتكاز (الشمعة السابقة)',
    'Real DFN history': 'تاريخ حقيقي من DFN', 'History loading': 'جارٍ تحميل التاريخ',
  };
  STS.i18n.add(AR);
  if (!P.__sts19inds) {
    const i0 = P.inds; P.inds = function () { return Object.assign(i0.call(this), ADD); };
    const c0 = P.calc;
    P.calc = function (S, ind, p) {
      if (!ADD[ind]) { return c0.call(this, S, ind, p); }
      const d = ADD[ind]; const ps = d[2].map((x, i) => { const v = p && p[i] != null && p[i] !== '' ? Number(p[i]) : x[1]; return isFinite(v) && v > 0 ? v : x[1]; });
      const k = ind + ':' + ps.join(','); if (S.cache[k]) { return S.cache[k]; }
      const out = more(this, S, ind, ps); S.cache[k] = out; return out;
    };
    P.__sts19inds = 1;
  }
  const nulls = (N) => new Array(N).fill(null);
  function wma(a, n) { const o = nulls(a.length); const d = (n * (n + 1)) / 2; for (let i = n - 1; i < a.length; i++) { let s = 0; let ok = true; for (let j = 0; j < n; j++) { const v = a[i - n + 1 + j]; if (v == null) { ok = false; break; } s += v * (j + 1); } if (ok) { o[i] = s / d; } } return o; }
  function tr(S) { const c = S.c; return c.map((x, i) => (i ? Math.max(S.h[i] - S.l[i], Math.abs(S.h[i] - c[i - 1]), Math.abs(S.l[i] - c[i - 1])) : S.h[i] - S.l[i])); }
  function more(me, S, ind, ps) {
    const c = S.c; const N = c.length; const n = Math.max(1, Math.round(ps[0] || 1));
    const sub = (a, b) => me.op2(a, b, (x, y) => x - y);
    switch (ind) {
      case 'wma': return wma(c, n);
      case 'hma': return wma(sub(me.op2(wma(c, Math.max(1, Math.round(n / 2))), 2, (x, y) => x * y), wma(c, n)), Math.max(1, Math.round(Math.sqrt(n))));
      case 'dema': { const e1 = me.ema(c, n); const e2 = me.ema(e1, n); return me.op2(e1, e2, (x, y) => 2 * x - y); }
      case 'tema': { const e1 = me.ema(c, n); const e2 = me.ema(e1, n); const e3 = me.ema(e2, n); return e1.map((x, i) => (x == null || e2[i] == null || e3[i] == null ? null : 3 * x - 3 * e2[i] + e3[i])); }
      case 'vwapn': { const tp = c.map((x, i) => ((S.h[i] + S.l[i] + x) / 3) * (S.v[i] || 0)); const a = me.sma(tp, n); const b = me.sma(S.v, n); return a.map((x, i) => (x == null || !b[i] ? null : x / b[i])); }
      case 'psar': { const o = nulls(N); if (N < 2) { return o; } let up = c[1] >= c[0]; let af = 0.02; let ep = up ? S.h[0] : S.l[0]; let sar = up ? S.l[0] : S.h[0]; for (let i = 1; i < N; i++) { sar = sar + af * (ep - sar); if (up) { sar = Math.min(sar, S.l[i - 1], i > 1 ? S.l[i - 2] : S.l[i - 1]); } else { sar = Math.max(sar, S.h[i - 1], i > 1 ? S.h[i - 2] : S.h[i - 1]); } if (up && S.l[i] < sar) { up = false; sar = ep; ep = S.l[i]; af = 0.02; } else if (!up && S.h[i] > sar) { up = true; sar = ep; ep = S.h[i]; af = 0.02; } else if (up && S.h[i] > ep) { ep = S.h[i]; af = Math.min(0.2, af + 0.02); } else if (!up && S.l[i] < ep) { ep = S.l[i]; af = Math.min(0.2, af + 0.02); } o[i] = sar; } return o; }
      case 'supertrend': case 'stdir': {
        const atr = me.wilder(tr(S), n); const m = ps[1] || 3; const line = nulls(N); const dir = nulls(N); let fu = null; let fl = null; let d = 1;
        for (let i = 0; i < N; i++) { if (atr[i] == null) { continue; } const hl = (S.h[i] + S.l[i]) / 2; const bu = hl + m * atr[i]; const bl = hl - m * atr[i]; fu = fu == null || bu < fu || c[i - 1] > fu ? bu : fu; fl = fl == null || bl > fl || c[i - 1] < fl ? bl : fl; if (d === 1 && c[i] < fl) { d = -1; } else if (d === -1 && c[i] > fu) { d = 1; } line[i] = d === 1 ? fl : fu; dir[i] = d; }
        return ind === 'stdir' ? dir : line;
      }
      case 'ichconv': case 'ichbase': { const hh = me.roll(S.h, n, Math.max); const ll = me.roll(S.l, n, Math.min); return hh.map((x, i) => (x == null || ll[i] == null ? null : (x + ll[i]) / 2)); }
      case 'pdi': case 'mdi': { const pdm = c.map((x, i) => { if (!i) { return null; } const u = S.h[i] - S.h[i - 1]; const d2 = S.l[i - 1] - S.l[i]; return ind === 'pdi' ? (u > d2 && u > 0 ? u : 0) : (d2 > u && d2 > 0 ? d2 : 0); }); const at = me.wilder(tr(S).map((x, i) => (i ? x : null)), n); const dm = me.wilder(pdm, n); return dm.map((x, i) => (x == null || !at[i] ? null : (x / at[i]) * 100)); }
      case 'aroonup': case 'aroondn': { const o = nulls(N); const src = ind === 'aroonup' ? S.h : S.l; for (let i = n; i < N; i++) { let k = i; for (let j = i - n; j <= i; j++) { if (ind === 'aroonup' ? src[j] >= src[k] : src[j] <= src[k]) { k = j; } } o[i] = ((n - (i - k)) / n) * 100; } return o; }
      case 'distsma': { const m = me.sma(c, n); return c.map((x, i) => (m[i] ? ((x - m[i]) / m[i]) * 100 : null)); }
      case 'cci': { const tp = c.map((x, i) => (S.h[i] + S.l[i] + x) / 3); const m = me.sma(tp, n); return tp.map((t, i) => { if (m[i] == null) { return null; } let md = 0; for (let j = i - n + 1; j <= i; j++) { md += Math.abs(tp[j] - m[i]); } md /= n; return md ? (t - m[i]) / (0.015 * md) : 0; }); }
      case 'willr': { const hh = me.roll(S.h, n, Math.max); const ll = me.roll(S.l, n, Math.min); return c.map((x, i) => (hh[i] == null || hh[i] === ll[i] ? null : ((hh[i] - x) / (hh[i] - ll[i])) * -100)); }
      case 'stochrsi': { const r = me.calc(S, 'rsi', [n]); const hh = me.roll(r, n, Math.max); const ll = me.roll(r, n, Math.min); return r.map((x, i) => (x == null || hh[i] == null || hh[i] === ll[i] ? null : ((x - ll[i]) / (hh[i] - ll[i])) * 100)); }
      case 'mfi': { const tp = c.map((x, i) => (S.h[i] + S.l[i] + x) / 3); const pos = tp.map((t, i) => (i && t > tp[i - 1] ? t * (S.v[i] || 0) : 0)); const neg = tp.map((t, i) => (i && t < tp[i - 1] ? t * (S.v[i] || 0) : 0)); const o = nulls(N); let a = 0; let b = 0; for (let i = 0; i < N; i++) { a += pos[i]; b += neg[i]; if (i >= n) { a -= pos[i - n]; b -= neg[i - n]; } if (i >= n) { o[i] = b === 0 ? 100 : 100 - 100 / (1 + a / b); } } return o; }
      case 'trix': { const e = me.ema(me.ema(me.ema(c, n), n), n); return e.map((x, i) => (i && x != null && e[i - 1] ? ((x - e[i - 1]) / e[i - 1]) * 100 : null)); }
      case 'ppo': { const f = me.ema(c, ps[0]); const s = me.ema(c, ps[1]); return f.map((x, i) => (x == null || !s[i] ? null : ((x - s[i]) / s[i]) * 100)); }
      case 'ao': { const md = c.map((x, i) => (S.h[i] + S.l[i]) / 2); return sub(me.sma(md, 5), me.sma(md, 34)); }
      case 'mom': return c.map((x, i) => (i >= n ? x - c[i - n] : null));
      case 'upbars': { let k = 0; return c.map((x, i) => { k = i && x > c[i - 1] ? k + 1 : 0; return k; }); }
      case 'donup': return me.roll(S.h, n, Math.max);
      case 'donlow': return me.roll(S.l, n, Math.min);
      case 'kcup': case 'kclow': { const m = me.ema(c, n); const a = me.wilder(tr(S), n); const k = ps[1] || 2; return m.map((x, i) => (x == null || a[i] == null ? null : x + (ind === 'kcup' ? 1 : -1) * k * a[i])); }
      case 'stdev': return me.std(c, n);
      case 'hv': { const r = c.map((x, i) => (i && c[i - 1] ? Math.log(x / c[i - 1]) : null)); return me.std(r, n).map((x) => (x == null ? null : x * Math.sqrt(252) * 100)); }
      case 'gap': return c.map((x, i) => (i && c[i - 1] ? ((S.o[i] - c[i - 1]) / c[i - 1]) * 100 : null));
      case 'high52': return me.roll(S.h, Math.min(252, N), Math.max);
      case 'low52': return me.roll(S.l, Math.min(252, N), Math.min);
      case 'cmf': { const mfv = c.map((x, i) => (S.h[i] - S.l[i] ? (((x - S.l[i]) - (S.h[i] - x)) / (S.h[i] - S.l[i])) * (S.v[i] || 0) : 0)); const a = me.sma(mfv, n); const b = me.sma(S.v, n); return a.map((x, i) => (x == null || !b[i] ? null : x / b[i])); }
      case 'pivot': return c.map((x, i) => (i ? (S.h[i - 1] + S.l[i - 1] + c[i - 1]) / 3 : null));
      default: return c;
    }
  }

  // ---------------- formula language: fixes and more functions ----------------
  const FN_MORE = { WMA: 'wma', HMA: 'hma', DEMA: 'dema', TEMA: 'tema', VWAP: 'vwapn', PSAR: 'psar', SUPERTREND: 'supertrend', STDIR: 'stdir', CCI: 'cci', WILLR: 'willr', STOCHRSI: 'stochrsi', MFI: 'mfi', TRIX: 'trix', PPO: 'ppo', AO: 'ao', MOM: 'mom', DONUP: 'donup', DONLOW: 'donlow', KCUPPER: 'kcup', KCLOWER: 'kclow', STDEV: 'stdev', HV: 'hv', GAP: 'gap', HIGH52: 'high52', LOW52: 'low52', CMF: 'cmf', PDI: 'pdi', MDI: 'mdi', AROONUP: 'aroonup', AROONDN: 'aroondn', OBV: 'obv', CASHMAP: 'cashmap', BBPCT: 'bbpct', BBWIDTH: 'bbw', ATRP: 'atrp', RELVOL: 'relvol', DIST52: 'dist52', UPBARS: 'upbars' };
  const FN = ['SMA', 'MA', 'AVG', 'EMA', 'RSI', 'MACD', 'MACDSIGNAL', 'MACDHIST', 'HHV', 'LLV', 'REF', 'ATR', 'BBUPPER', 'BBLOWER', 'STOCHK', 'STOCHD', 'ADX', 'CROSS', 'CROSSUP', 'CROSSDOWN', 'ABS', 'MAX', 'MIN', 'ROC', 'SUM', 'AISCORE'].concat(Object.keys(FN_MORE));
  STS.scanFunctions = FN;
  if (P.fxCompile && !P.__sts19fx) {
    P.fxCompile = function (src) {
      const toks = []; const re = /\s*(?:(\d+\.?\d*)|([A-Za-z_][A-Za-z0-9_]*)|(>=|<=|<>|!=|==|[-+*/(),<>=]))/y; let m; let pos = 0; const s = String(src || '');
      while (pos < s.length) { re.lastIndex = pos; m = re.exec(s); if (!m) { if (/^\s*$/.test(s.slice(pos))) { break; } throw new Error('Unexpected "' + s.slice(pos).trim().charAt(0) + '"'); } pos = re.lastIndex; toks.push(m[1] ? { t: 'n', v: Number(m[1]) } : m[2] ? { t: 'id', v: m[2].toUpperCase() } : { t: 'op', v: m[3] }); }
      let i = 0; const peek = () => toks[i]; const eat = (v) => { const k = toks[i]; if (!k || (v && k.v !== v)) { throw new Error('Expected ' + (v || 'a value') + (k ? ' near "' + k.v + '"' : ' at the end')); } i++; return k; };
      const SER = { CLOSE: 'c', C: 'c', OPEN: 'o', O: 'o', HIGH: 'h', H: 'h', LOW: 'l', L: 'l', VOLUME: 'v', V: 'v', NETCASH: 'n', TURNOVER: 'to' };
      const prim = () => {
        const k = peek(); if (!k) { throw new Error('Formula ends too early'); }
        if (k.t === 'n') { i++; return { k: 'num', v: k.v }; }
        if (k.v === '(') { i++; const e = orE(); eat(')'); return e; }
        if (k.t === 'id') {
          i++;
          if (peek() && peek().v === '(') { if (FN.indexOf(k.v) < 0) { throw new Error('Unknown function ' + k.v + '()'); } i++; const args = []; if (peek() && peek().v !== ')') { args.push(orE()); while (peek() && peek().v === ',') { i++; args.push(orE()); } } eat(')'); return { k: 'fn', f: k.v, a: args }; }
          if (SER[k.v]) { return { k: 'ser', s: SER[k.v] }; }
          if (FN.indexOf(k.v) >= 0) { return { k: 'fn', f: k.v, a: [] }; }   // OBV, AO, PSAR … without brackets
          throw new Error('Unknown name ' + k.v);
        }
        throw new Error('Unexpected "' + k.v + '"');
      };
      const un = () => { const k = peek(); if (k && k.v === '-') { i++; return { k: 'neg', a: un() }; } if (k && k.v === 'NOT') { i++; return { k: 'not', a: un() }; } return prim(); };
      const mul = () => { let a = un(); while (peek() && (peek().v === '*' || peek().v === '/')) { const o = toks[i++].v; a = { k: 'bin', o, a, b: un() }; } return a; };
      const add = () => { let a = mul(); while (peek() && (peek().v === '+' || peek().v === '-')) { const o = toks[i++].v; a = { k: 'bin', o, a, b: mul() }; } return a; };
      const cmp = () => { let a = add(); const k = peek(); if (k && ['>', '<', '>=', '<=', '=', '==', '<>', '!='].indexOf(k.v) >= 0) { i++; a = { k: 'bin', o: k.v, a, b: add() }; } return a; };
      const andE = () => { let a = cmp(); while (peek() && peek().v === 'AND') { i++; a = { k: 'bin', o: 'AND', a, b: cmp() }; } return a; };
      const orE = () => { let a = andE(); while (peek() && peek().v === 'OR') { i++; a = { k: 'bin', o: 'OR', a, b: andE() }; } return a; };
      const ast = orE(); if (i < toks.length) { throw new Error('Unexpected "' + toks[i].v + '"'); }
      return ast;
    };
    P.fxEval = function (ast, S) {
      const N = S.c.length; const num = (x) => (Array.isArray(x) ? x : new Array(N).fill(x));
      const isNum = (node) => node && node.k === 'num';
      const E = (n) => {
        if (n.k === 'num') { return n.v; }
        if (n.k === 'ser') { return S[n.s]; }
        if (n.k === 'neg') { return this.op2(num(E(n.a)), -1, (a, b) => a * b); }
        if (n.k === 'not') { return num(E(n.a)).map((x) => (x == null ? null : x ? 0 : 1)); }
        if (n.k === 'bin') {
          const a = E(n.a); const b = E(n.b);
          const F = { '+': (x, y) => x + y, '-': (x, y) => x - y, '*': (x, y) => x * y, '/': (x, y) => (y === 0 ? null : x / y), '>': (x, y) => (x > y ? 1 : 0), '<': (x, y) => (x < y ? 1 : 0), '>=': (x, y) => (x >= y ? 1 : 0), '<=': (x, y) => (x <= y ? 1 : 0), '=': (x, y) => (Math.abs(x - y) < 1e-9 ? 1 : 0), '==': (x, y) => (Math.abs(x - y) < 1e-9 ? 1 : 0), '<>': (x, y) => (Math.abs(x - y) >= 1e-9 ? 1 : 0), '!=': (x, y) => (Math.abs(x - y) >= 1e-9 ? 1 : 0), AND: (x, y) => (x && y ? 1 : 0), OR: (x, y) => (x || y ? 1 : 0) }[n.o];
          if (n.o === 'AND' || n.o === 'OR') { const A = num(a); const B = num(b); return A.map((x, i) => F(x || 0, B[i] || 0)); }
          return this.op2(num(a), num(b), F);
        }
        const a = n.a; const sc = (node, d) => { if (!node) { return d; } const v = E(node); return Array.isArray(v) ? v[v.length - 1] : v; };
        // FN(series, n) or FN(n): a single number is the length and the series is CLOSE (HIGH for HHV, LOW for LLV)
        const srcLen = (defSer, defN) => { if (a.length >= 2) { return [num(E(a[0])), Math.max(1, Math.round(sc(a[1], defN) || defN))]; } if (a.length === 1 && isNum(a[0])) { return [defSer, Math.max(1, Math.round(a[0].v))]; } if (a.length === 1) { return [num(E(a[0])), defN]; } return [defSer, defN]; };
        const lens = (defs) => { const nums = a.filter(isNum).map((q) => q.v); return defs.map((d, i) => (nums[i] != null ? nums[i] : d)); };
        const withSrc = (ind, defs) => { const src = a.length && !isNum(a[0]) ? num(E(a[0])) : null; const L = lens(defs); const SS = src ? { c: src, h: S.h, l: S.l, o: S.o, v: S.v, n: S.n, to: S.to, cache: {} } : S; return this.calc(SS, ind, L); };
        switch (n.f) {
          case 'SMA': case 'MA': case 'AVG': { const q = srcLen(S.c, 20); return this.sma(q[0], q[1]); }
          case 'EMA': { const q = srcLen(S.c, 20); return this.ema(q[0], q[1]); }
          case 'SUM': { const q = srcLen(S.c, 5); const x = q[0]; const k = q[1]; const o = new Array(N).fill(null); let s = 0; for (let i = 0; i < N; i++) { s += x[i] || 0; if (i >= k) { s -= x[i - k] || 0; } if (i >= k - 1) { o[i] = s; } } return o; }
          case 'RSI': return withSrc('rsi', [14]);
          case 'MACD': return withSrc('macd', [12, 26]); case 'MACDSIGNAL': return withSrc('macdsig', [12, 26, 9]); case 'MACDHIST': return withSrc('macdhist', [12, 26, 9]);
          case 'HHV': { const q = srcLen(S.h, 20); return this.roll(q[0], q[1], Math.max); }
          case 'LLV': { const q = srcLen(S.l, 20); return this.roll(q[0], q[1], Math.min); }
          case 'REF': { const q = srcLen(S.c, 1); const x = q[0]; const k = q[1]; return x.map((v, i) => (i >= k ? x[i - k] : null)); }
          case 'ROC': { const q = srcLen(S.c, 10); const x = q[0]; const k = q[1]; return x.map((v, i) => (i >= k && x[i - k] ? ((v - x[i - k]) / x[i - k]) * 100 : null)); }
          case 'ATR': return this.calc(S, 'atr', lens([14])); case 'ADX': return this.calc(S, 'adx', lens([14]));
          case 'STOCHK': return this.calc(S, 'stochk', lens([14, 3])); case 'STOCHD': return this.calc(S, 'stochd', lens([14, 3]));
          case 'BBUPPER': return withSrc('bbup', [20, 2]); case 'BBLOWER': return withSrc('bblow', [20, 2]);
          case 'ABS': return num(E(a[0])).map((v) => (v == null ? null : Math.abs(v)));
          case 'MAX': return this.op2(num(E(a[0])), num(E(a[1])), Math.max); case 'MIN': return this.op2(num(E(a[0])), num(E(a[1])), Math.min);
          case 'CROSS': case 'CROSSUP': case 'CROSSDOWN': { const x = num(E(a[0])); const y = num(E(a[1])); const dn = n.f === 'CROSSDOWN'; return x.map((v, i) => (i && v != null && y[i] != null && x[i - 1] != null && y[i - 1] != null ? (dn ? (x[i - 1] >= y[i - 1] && v < y[i] ? 1 : 0) : (x[i - 1] <= y[i - 1] && v > y[i] ? 1 : 0)) : null)); }
          case 'AISCORE': return this.calc(S, 'aiscore', []);
          default: {
            const ind = FN_MORE[n.f]; if (!ind) { return null; }
            const defs = (this.inds()[ind] || [0, 0, []])[2].map((x) => x[1]);
            return withSrc(ind, defs);
          }
        }
      };
      const r = E(ast); return Array.isArray(r) ? r : new Array(N).fill(r);
    };
    P.__sts19fx = 1;
  }
})();

