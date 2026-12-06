/* STS 1.9.9 — DFN daily history (bl-data /chart-data/v2.0/history-ohlc) in pages of 5000 bars
 * Since 1.9.3 the app asked for every daily bar in ONE request (numOfRecords=20000&pageSize=20000). DFN answers that with
 * HTTP 400 every time (launcher.log 28-Nov: 636 x 400, 0 x 200; 30-Nov: 217 x 400), so every chart silently fell back to
 * the PRO 12 archive. The intraday calls, which ask for pages of 5000 (20-stream-detect.js), work with the same sign-in.
 * Now: newest first, 5000 bars a page, next pages until DFN has no more (Tadawul daily history is ~9000 bars = 2 pages).
 * If DFN refuses that query it tries the query 1.7.0-1.9.2 used (numOfRecords=3300&pageSize=5000), and remembers which
 * one works for the rest of the sign-in. If both are refused the chart uses the PRO 12 archive, as before; after 3 such
 * symbols in a row the app stops asking DFN for daily history until the next sign-in (no flood of 400s).
 */
(function () {
  'use strict';
  const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; const W = VW && VW.watch && VW.watch.cls;
  if (!W || !W.prototype.__apiOhlc || W.prototype.__sts199ohlc) { return; }
  W.prototype.__sts199ohlc = 1;
  const PAGE = 5000; const MAX_PAGES = 8;   // 8 x 5000 = 40000 daily bars, far more than any Tadawul stock has
  const tell = (sym, bars) => { try { window.dispatchEvent(new CustomEvent('sts-backlog', { detail: { sym: sym, bars: bars } })); } catch (err) { /* ignore */ } };

  W.prototype.__apiOhlc = function (sym) {
    const c = this.__apiCfg(); const S = this.__apiS();
    const ex = ((((window.__stsFeed || {}).intl || []).find((r) => r[0] === sym) || [])[23]) || 'TDWL';
    const base = this.__apiUrl(c.back).replace(/\/+$/, '') + (c.backPath || '/chart-data/v2.0/history-ohlc');
    const q = '?exchange=' + encodeURIComponent(ex) + '&symbol=' + encodeURIComponent(sym);
    // what this sign-in has learned about DFN's daily history: which query works, or that none does
    if (S.histTok !== S.token) { S.histTok = S.token; S.histStyle = ''; S.histBad = 0; }
    const p12 = () => this.__p12On && this.__p12On();
    const fail = (status, why) => {   // same as before 1.9.9: PRO 12 archive, else the error on the chart
      if (p12()) { this.__p12Daily(sym, why || (status ? 'HTTP ' + status : 'no data')); return; }
      const what = why || (status ? 'HTTP ' + status : 'no data');
      S.histMsg = status ? 'Backlog request failed (HTTP ' + status + ')' : (why || 'No OHLC data in the backlog answer — see the raw response');
      (S.histErr = S.histErr || {})[sym] = what; const again = !status || status >= 500; if (again) { this.__apiHistRetry(sym); }
      this.__apiDiag('history ' + sym + ': ' + what + (again ? ' · trying again in 2 minutes' : '')); tell(sym, null); this.setState({ apiTick: Date.now() });
    };
    if (S.histStyle === 'none') { fail(400, 'DFN daily history refused this sign-in\'s queries'); return; }
    const get = (url) => this.__apiFetch(url, { method: 'GET', headers: { Authorization: S.token } });
    const parse = (r) => {
      const j = r.json || {}; const rec = (j.OHLCData || [])[0];
      if (!r.ok || !rec || !Array.isArray(rec.data)) { return null; }
      return { fd: (j.FieldDesc || ['Date', 'Open', 'High', 'Low', 'Close', 'Volume']).map((x) => String(x).toLowerCase()), data: rec.data };
    };
    const m = new Map();   // ISO date -> bar (a bar repeated on two pages counts once)
    // 2.4.6: a Saudi daily bar is dated in Riyadh time (UTC+3): a bar stamped 00:00 Riyadh is 21:00 UTC of the day before,
    // which used to give every bar the previous day's date; a bar stamped 00:00 UTC keeps its date either way
    const OFF = ex === 'TDWL' ? 10800 : 0;
    const add = (p) => {
      const ix = (n) => p.fd.indexOf(n); let n = 0;
      p.data.forEach((a) => {
        const ts0 = Number(a[ix('date')]); const ts = isFinite(ts0) && Math.abs(ts0) < 4.2e9 ? ts0 : NaN; const d = isFinite(ts) ? new Date((ts + OFF) * 1000).toISOString().slice(0, 10) : String(a[ix('date')]);   // 2.4.9: a stamp that is not a date no longer stops the page
        if (isFinite(ts) && S.histStampTok !== S.token) { S.histStampTok = S.token; const sod = ((ts % 86400) + 86400) % 86400; this.__apiDiag('history: DFN stamps daily bars at ' + String(Math.floor(sod / 3600)).padStart(2, '0') + ':' + String(Math.floor((sod % 3600) / 60)).padStart(2, '0') + ' UTC (' + sym + ' newest bar ' + d + ')'); }
        const b = { d: d, o: +a[ix('open')], h: +a[ix('high')], l: +a[ix('low')], c: +a[ix('close')], v: +a[ix('volume')] };
        if (b.c > 0 && isFinite(b.c) && !m.has(d)) { if (!(b.o > 0) || !isFinite(b.o)) { b.o = b.c; } if (!(b.h > 0) || !isFinite(b.h)) { b.h = Math.max(b.o, b.c); } if (!(b.l > 0) || !isFinite(b.l)) { b.l = Math.min(b.o, b.c); } b.h = Math.max(b.h, b.o, b.c); b.l = Math.min(b.l, b.o, b.c); if (!(b.v >= 0) || !isFinite(b.v)) { b.v = 0; } m.set(d, b); n += 1; }
      });
      return n;
    };
    const done = (style, pages) => {
      S.histStyle = style; S.histBad = 0;
      const bars = Array.from(m.values()).sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : 0));
      S.hist = S.hist || {}; S.hist[sym] = bars; if (S.histErr) { delete S.histErr[sym]; }
      (S.histDay = S.histDay || {})[sym] = new Date(Date.now() + 10800000).toISOString().slice(0, 10);   // 2.4.6: the Riyadh day it was read (read again on a later day)
      S.histMsg = bars.length ? sym + ': ' + bars.length + ' daily bars · ' + bars[0].d + ' → ' + bars[bars.length - 1].d : 'No bars returned';
      this.__apiDiag('history ' + sym + ': ' + bars.length + ' daily bars from DFN (' + pages + (pages === 1 ? ' page' : ' pages') + ', ' + style + ')');
      tell(sym, bars); this.setState({ apiTick: Date.now() });
    };
    const refused = (status) => {   // every query refused for this symbol
      if (status >= 400 && status < 500 && !S.histStyle) { S.histBad = (S.histBad || 0) + 1; if (S.histBad >= 3) { S.histStyle = 'none'; this.__apiDiag('history: DFN refused daily history for 3 symbols in a row (HTTP ' + status + ') · using the PRO 12 archive until the next sign-in'); } }
      fail(status);
    };
    const styles = S.histStyle ? [S.histStyle] : ['paged', 'v192'];
    const run = (i, last) => {
      if (i >= styles.length) { refused(last); return null; }
      if (styles[i] === 'v192') {
        return get(base + q + '&numOfRecords=3300&pageSize=' + PAGE + '&sortingOrder=asc').then((r) => { const p = parse(r); if (!p) { return run(i + 1, r.status); } add(p); done('v192', 1); return null; });
      }
      let pages = 0;
      const page = () => get(base + q + '&sortingOrder=desc&pageSize=' + PAGE + '&pageNo=' + pages).then((r) => {
        const p = parse(r);
        if (!p) { if (!pages) { return run(i + 1, r.status); } done('paged', pages); return null; }   // a later page failing keeps the bars already loaded
        const n = add(p); pages += 1;
        if (p.data.length >= PAGE && n > 0 && pages < MAX_PAGES) { return page(); }   // a short page, or one with nothing new, is the end
        done('paged', pages); return null;
      });
      return page();
    };
    Promise.resolve(run(0, 0)).catch((err) => {
      if (m.size) { done(S.histStyle || 'paged', 0); return; }
      if (p12()) { this.__p12Daily(sym, err.message); return; }
      S.histMsg = err.message; (S.histErr = S.histErr || {})[sym] = err.message; this.__apiHistRetry(sym); tell(sym, null); this.setState({ apiTick: Date.now() });
    });
  };
})();

