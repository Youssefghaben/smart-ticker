/* STS 1.9 — Excel (owner's list 2026-11-19, items 20 and 21)
 *  20 Live Excel: when the live CSV cannot be written (most often because STS_Live.csv itself is open in Excel, which locks
 *     it) the app says so in a message with what to do, keeps trying every few seconds and carries on by itself once the
 *     file is free (it used to stop silently). The Excel live link (STS-Excel-Bridge.ps1) closes the CSV in Excel, and
 *     re-creates the "STS Live" sheet when its workbook is closed or the sheet is renamed.
 *  21 Report / Export to Excel:
 *     - Time & Sales window exports carry the live trades of the window's symbol (they used to carry only the built-in
 *       sample of 1030, so with live data the file came out empty or wrong);
 *     - exports are stamped with today's date and say "Live data" (they always said 08-Oct-2026 / "sample data");
 *     - text a live feed can carry that Excel refuses (control characters, broken Unicode) is cleaned, sheet names are
 *       made valid and unique (Excel would otherwise "repair" or refuse the file).
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch || !VW.watch.cls) { return; }
  const P = VW.watch.cls.prototype; const T = (s) => STS.i18n.t(s);
  const live = () => !!((window.__stsApi || {}).token) || !!((window.__stsFeed || {}).rows && window.__stsFeed.rows.length);
  const today = () => new Date(Date.now() + (new Date().getTimezoneOffset() + 180) * 60000).toISOString().slice(0, 10);   // Riyadh date
  STS.i18n.add({
    'The live Excel file cannot be written: it is open in Excel or another program. Close STS_Live.csv (use the "STS Live" sheet of the Excel live link instead). The app keeps trying.': 'تعذرت الكتابة في ملف إكسل المباشر: الملف مفتوح في إكسل أو برنامج آخر. أغلق STS_Live.csv (استخدم ورقة "STS Live" في رابط إكسل المباشر بدلاً منه). سيعيد التطبيق المحاولة تلقائياً.',
    'The live Excel file is updating again.': 'عاد تحديث ملف إكسل المباشر.',
  });

  // ---------------- 21: clean workbook text, valid unique sheet names ----------------
  // eslint-disable-next-line no-control-regex
  const BAD = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
  const clean = (s) => String(s).replace(BAD, (m) => (m.length > 1 ? m[0] : '')).replace(/−/g, '-');
  if (P.xlsxBlob && !P.__sts19xl) {
    const x0 = P.xlsxBlob;
    P.xlsxBlob = function (sheets) {
      const used = {};
      const fixed = (sheets || []).map((sh, i) => {
        let nm = clean(sh.name || 'Sheet' + (i + 1)).replace(/[\[\]:*?\/\\]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31) || 'Sheet' + (i + 1);
        let k = 2; const base = nm; while (used[nm.toLowerCase()]) { const suf = ' (' + k++ + ')'; nm = base.slice(0, 31 - suf.length) + suf; } used[nm.toLowerCase()] = 1;
        let rows = (sh.rows || []).map((r) => (r || []).map((c) => {
          if (c == null) { return c; }
          if (typeof c === 'number') { return isFinite(c) ? c : ''; }
          if (typeof c === 'object' && c.f) { return Object.assign({}, c, { f: clean(c.f), v: typeof c.v === 'number' && !isFinite(c.v) ? null : c.v }); }
          return clean(c);
        }));
        // the "Info" sheet of an export said "sample data" and a fixed date even with live prices
        if (/^Info$/.test(nm) && live()) {
          rows = rows.map((r) => (r[0] === 'Data date' ? ['Data date', today()] : r[0] === 'Note' ? ['Note', 'Live data · exported ' + new Date().toLocaleString('en-GB')] : r));
        }
        return Object.assign({}, sh, { name: nm, rows });
      });
      return x0.apply(this, [fixed].concat([].slice.call(arguments, 1)));   // 1.9.7: keep opt (defined names)
    };
    P.__sts19xl = 1;
  }
  if (P.saveBlob && !P.__sts19save) {
    const s0 = P.saveBlob;
    P.saveBlob = function (blob, fname) {
      let n = String(fname || 'STS_export');
      if (live()) { n = n.replace(/_2026-10-(08|14)(?=\.|$)/, '_' + today()); }
      n = n.replace(/[\\/:*?"<>|]+/g, '_');
      return s0.call(this, blob, n);
    };
    P.__sts19save = 1;
  }

  // ---------------- 21: window exports use the live trades ----------------
  if (P.xportVals && P.winSamples && !P.__sts19xp) {
    const xv = P.xportVals; const ws0 = P.winSamples;
    P.winSamples = function () {
      const S0 = ws0.apply(this, arguments);
      if (!this.__sts19xpOn) { return S0; }
      try {
        const st = this.state || {}; const sel = st.sel; const all = (this.quotes && this.quotes()) || [];
        const T0 = this.__tdTape ? this.__tdTape() : { rows: [] };
        const ts = Object.assign({}, S0.ts || {}); let any = false;
        this.getWins().filter((w) => w.type === 'ts').forEach((w) => {
          const sym = w.link ? (sel || w.sym) : w.sym;
          const apiTs = !!this.__apiTsLive && this.__apiTsLive(sym);
          const mine = apiTs ? this.__apiTsRows(sym, T0) : (T0.rows || []).filter((t) => t.sym === sym);
          if (!mine || !mine.length) { if (live()) { ts[sym] = { date: today(), prev: 0, rows: [] }; any = true; } return; }
          const r = all.find((q) => q[0] === sym);
          const prev = (r && r[16]) || mine[mine.length - 1].price;
          ts[sym] = { date: today(), prev, rows: mine.map((t) => [t.t, t.price, t.qty, t.splits == null ? null : t.splits, t.tick > 0 ? '▲' : t.tick < 0 ? '▼' : '=', t.side]) };
          any = true;
        });
        return any ? Object.assign({}, S0, { ts }) : S0;
      } catch (e) { return S0; }
    };
    P.xportVals = function () { this.__sts19xpOn = true; try { return xv.apply(this, arguments); } finally { this.__sts19xpOn = false; } };
    // the export button runs later (from the dialog): it calls the closure made above, which already holds the live rows
    P.__sts19xp = 1;
  }

  // ---------------- 20: live Excel file — say why it stopped, and resume by itself ----------------
  if (STS.excel && STS.excel.state && !STS.excel.__19) {
    const XL = STS.excel.state; let warned = false; let retry = null;
    const tick = () => {
      if (!XL.handle) { return; }
      const err = XL.err || '';
      // anything but a missing permission is the file being busy (Excel opened the CSV itself, antivirus, sync tool …)
      if (err && !/permission|NotAllowed|not allowed/i.test(err)) {
        if (!warned) { warned = true; STS.toast(T('The live Excel file cannot be written: it is open in Excel or another program. Close STS_Live.csv (use the "STS Live" sheet of the Excel live link instead). The app keeps trying.'), { level: 'warning', timeout: 12000 }); }
        if (!XL.timer && !retry) { retry = setTimeout(() => { retry = null; XL.sig = ''; STS.excel.write(); }, 3000); }
      } else if (!err && warned) { warned = false; STS.toast(T('The live Excel file is updating again.'), 'success'); }
      if (err && /permission|NotAllowed|not allowed/i.test(err) && !warned) { warned = true; STS.toast('Live Excel: ' + err, { level: 'warning', timeout: 9000, action: { label: T('Resume'), run: () => { warned = false; STS.excel.resume(true); } } }); }
    };
    if (!STS.embedded) { setInterval(tick, 2000); }
    STS.excel.__19 = 1;
  }
})();

