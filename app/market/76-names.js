/* STS 1.9 (update 2026-11-19, owner's list item 7) — Short Name / Company name in English and Arabic
 * Before: English mode replaced the live names with the names of the 08-Oct sample for ~20 symbols only (every other
 * symbol kept the feed's name, Arabic when the feed was an Arabic PRO 12 workbook), and the DFN stock names were loaded
 * in English only, so Arabic mode showed English names. Now:
 *  - DFN stock definitions are loaded in English AND Arabic (lang=EN, lang=AR);
 *  - names that arrive in the live feed are sorted by script (Arabic letters → Arabic list, otherwise English list);
 *  - the Short Name column shows the short name in the screen language, then the other language, then the code;
 *  - the Company (long name) column does the same with the long descriptions.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch || !VW.watch.cls) { return; }
  const W = VW.watch.cls.prototype;
  const AR_RE = /[؀-ۿ]/;
  const N = { en: {}, ar: {}, enL: {}, arL: {} }; let ver = 0; const SAMPLE = {};
  const lang = () => (STS.i18n.lang() === 'ar' ? 'ar' : 'en');
  const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const pick = (o, keys) => { for (const k of keys) { if (o && o[k] != null && String(o[k]).trim() !== '') { return clean(o[k]); } } return ''; };
  function fromTickers(list, lg) {
    if (!Array.isArray(list)) { return; }
    list.forEach((x) => {
      if (!x || x.tickerId == null) { return; } const s = String(x.tickerId).toUpperCase();
      const sh = pick(x, ['shortDesc', 'sDes', 'shortName', 'dispName', 'displayName', 'symbolDesc']); const lo = pick(x, ['longDesc', 'lDes', 'longName', 'companyName', 'compName']);
      const put = (v, short) => { if (!v) { return; } const L = AR_RE.test(v) ? 'ar' : (lg === 'ar' && AR_RE.test(v) ? 'ar' : 'en'); (short ? N[L] : N[L + 'L'])[s] = v; };
      put(sh, true); put(lo, false);
    });
    ver++;
  }
  STS.names = {
    short(sym, fallback) { const s = String(sym || '').toUpperCase(); const L = lang(); const o = L === 'ar' ? 'en' : 'ar'; return N[L][s] || (fallback && (AR_RE.test(fallback) === (L === 'ar')) ? fallback : '') || (L === 'en' ? SAMPLE[s] : '') || N[o][s] || fallback || SAMPLE[s] || s; },
    long(sym, fallback) { const s = String(sym || '').toUpperCase(); const L = lang(); const o = L === 'ar' ? 'en' : 'ar'; return N[L + 'L'][s] || N[L][s] || N[o + 'L'][s] || fallback || s; },
    counts() { return { en: Object.keys(N.en).length, ar: Object.keys(N.ar).length }; },
    add(sym, name, lg) { const v = clean(name); if (!v) { return; } N[lg || (AR_RE.test(v) ? 'ar' : 'en')][String(sym).toUpperCase()] = v; ver++; },
  };

  // the built-in sample names are English short names (only used when nothing better is known)
  try { const q0 = W.__quotes0 ? W.__quotes0.call({}) : []; q0.forEach((q) => { if (q && q[0] && q[1] && !AR_RE.test(q[1])) { SAMPLE[String(q[0])] = q[1]; } }); } catch (e) { /* none */ }

  // DFN stock definitions: English (the app's own request) and Arabic (asked here, same service and sign-in)
  let seenT = null; let arBusy = false; let arDone = false; let arTry = 0;
  function loadAr(w) {
    if (arBusy || arDone || !w || !w.__apiFetch || !w.__apiCfg || !w.__apiUrl || !w.__apiS) { return; }
    const S = w.__apiS(); if (!S || !S.token) { return; }
    const c = w.__apiCfg(); if (!c || !c.metaPath) { return; }
    arBusy = true;
    const url = w.__apiUrl(c.back).replace(/\/+$/, '') + c.metaPath + '?src=TDWL&lang=AR&as=0';
    w.__apiFetch(url, { method: 'GET', headers: { Authorization: S.token } }).then((r) => {
      const t = r.json && (r.json.ticker || (r.json.DAT && r.json.DAT.ticker));
      if (Array.isArray(t)) { window.__stsTickersAr = t; fromTickers(t, 'ar'); arDone = true; } else { arTry++; }
    }).catch(() => { arTry++; }).then(() => { arBusy = false; });
  }
  setInterval(() => {
    const T0 = window.__stsTickers; if (T0 && T0 !== seenT) { seenT = T0; fromTickers(T0, 'en'); }
    if (T0 && !arDone && arTry < 5) { loadAr(VW.watch.inst); }
  }, 2000);

  // ---- the rows every screen uses: names in the screen language ----
  if (W.quotes && !W.__sts19names) {
    W.quotes = function () {
      if (this.__feedBoot) { this.__feedBoot(); }
      const F = window.__stsFeed;
      const rows = !F || !F.rows || !F.rows.length ? this.__quotes0() : F.rows;
      if (!F || !F.rows || !F.rows.length) { return rows; }   // sample board: its own names
      const L = lang();
      if (F.__nmFor === rows && F.__nmLang === L && F.__nmVer === ver) { return F.__nmRows; }
      // names arriving in the feed go to the list of their script
      rows.forEach((r) => { if (r && r[0] && r[1] && String(r[1]) !== String(r[0])) { const v = clean(r[1]); const lg = AR_RE.test(v) ? 'ar' : 'en'; const s = String(r[0]).toUpperCase(); if (!N[lg][s]) { N[lg][s] = v; } } });
      const out = rows.map((r) => { const nm = STS.names.short(r[0], r[1] && String(r[1]) !== String(r[0]) ? clean(r[1]) : ''); return nm === r[1] ? r : [r[0], nm].concat(r.slice(2)); });
      F.__nmFor = rows; F.__nmLang = L; F.__nmVer = ver; F.__nmRows = out;
      return out;
    };
    W.__sts19names = 1;
  }
  // the Company column
  if (STS.tdwl) {
    const l0 = STS.tdwl.longName;
    STS.tdwl.longName = (sym, fallback) => { const v = STS.names.long(sym, ''); if (v && v !== String(sym).toUpperCase()) { return v; } return l0 ? l0(sym, fallback) : (fallback || sym); };
  }
  // switching language redraws with the other names
  STS.on('lang', () => { const w = VW.watch.inst; if (w && w.__render && STS.view() === 'watch') { w.__render(); } });
})();

