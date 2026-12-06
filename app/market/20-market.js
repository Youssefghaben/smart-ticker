/* STS 1.7 — market data fixes and floating-window behaviour (Word file G1, G2, G3, G6, G10, G13, G16)
 *  G1  a trade the stream sends twice (full-market + per-symbol subscription, quote + trade message, replay after a
 *      reconnect) is kept once
 *  G10 the day's trades are kept from the first one received (up to 200 000) and survive a restart of the app on the
 *      same trading day (IndexedDB); Market Time & Sales / Time & Sales choose how many to show
 *  G2/G3 expected open / close in Auctions come from the real order book (DFN depth by price, or DFN's theoretical
 *      price fields when the stream sends them) instead of the generated sample book; the sample is labelled
 *  G16 clicking anywhere in a floating window brings it to the front
 *  G13 new windows follow the Market Watch selection; Market Watch, windows and Pro Chart share the selected symbol
 *  G6  every floating window has its own settings: text size, colours, row height, visible columns
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch) { return; }
  const W = VW.watch.cls.prototype;
  STS.i18n.add({
    'Window settings': 'إعدادات النافذة', 'Text size': 'حجم الخط', 'Row height': 'ارتفاع السطر', 'Accent colour': 'لون التمييز', 'Background': 'الخلفية', 'Text colour': 'لون النص',
    'Columns': 'الأعمدة', 'Apply to every window of this kind': 'تطبيق على كل النوافذ من هذا النوع', 'Reset': 'استعادة', 'Save': 'حفظ', 'Default': 'افتراضي',
    'Compact': 'مضغوط', 'Standard': 'قياسي', 'Comfortable': 'مريح', 'Window settings…': 'إعدادات النافذة…', 'Bring to front': 'إحضار للأمام', 'Close window': 'إغلاق النافذة',
    'Link to Market Watch': 'ربط مع مراقبة السوق', 'Detach to its own window': 'فصل في نافذة مستقلة', 'Sample order book — connect DFN for the real expected price': 'سجل أوامر تجريبي — اتصل بـ DFN للسعر المتوقع الحقيقي',
  });

  // ---------------- G1 duplicate trades ----------------
  if (W.__apiTrade && !W.__stsDedupe) {
    const orig = W.__apiTrade; const seen = new Map(); let sweep = 0;
    W.__apiTrade = function (o, ex) {
      const tid = o.trdId != null ? o.trdId : o.tid != null ? o.tid : o.trdSeq != null ? o.trdSeq : o.seq;
      if (tid == null) {
        // no trade id: the same print = same symbol, exchange, exact time, price, quantity and running volume
        const k = [o.sym, ex, o.tts != null ? o.tts : o.time, o.trp, o.trq, o.vol != null ? o.vol : o.tvol != null ? o.tvol : o.cvol != null ? o.cvol : '', o.splits != null ? o.splits : ''].join('|');
        const now = Date.now(); const at = seen.get(k);
        if (at && now - at < 10 * 60 * 1000) { STS.market.dupes += 1; return; }
        seen.set(k, now);
        if (++sweep > 5000) { sweep = 0; seen.forEach((t, kk) => { if (now - t > 10 * 60 * 1000) { seen.delete(kk); } }); }
      }
      return orig.apply(this, arguments);
    };
    W.__stsDedupe = 1;
  }
  STS.market = { dupes: 0 };

  // ---------------- G10 keep the session's trades (IndexedDB, same trading day) ----------------
  const ryDay = () => new Date(Date.now() + (new Date().getTimezoneOffset() + 180) * 60000).toISOString().slice(0, 10);
  const idb = () => new Promise((res, rej) => { try { const r = indexedDB.open('sts-tape', 1); r.onupgradeneeded = () => r.result.createObjectStore('days'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  // 1.9.6: the trades are saved in small pieces by the tick store (86-platform.js); this whole-day copy every 30 s
  // froze the app on busy days. It stays only as a fallback when the tick store is missing.
  const EMB = new URLSearchParams(location.search).get('embed') === '1';
  async function tapeSave() {
    if (EMB || STS.tickStore) { return; }
    const F = window.__stsFeed; if (!F || !F.tradesLive || !F.tape || !F.tape.length) { return; }
    if (F.tapeN === STS.market.savedN) { return; }
    try {
      const db = await idb(); const rows = F.tape.filter((t) => t.src === 'api').map((t) => [t.t, t.sym, t.name, t.ex, t.price, t.qty, t.prev, t.side, t.tick, t.splits == null ? null : t.splits]);
      await new Promise((res, rej) => { const tx = db.transaction('days', 'readwrite'); tx.objectStore('days').put({ day: ryDay(), rows }, 'tape'); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
      STS.market.savedN = F.tapeN; db.close();
    } catch (e) { /* storage blocked or full: the live tape keeps working */ }
  }
  async function tapeLoad() {
    try {
      if (EMB) { return; }
      let v = null;
      // 1.9.6: today's trades from the tick store ([t, sym, price, qty, side, tick, splits, ex, name, prev]) …
      if (STS.tickStore) { const rows = await STS.tickStore.loadDay(ryDay()); if (rows && rows.length) { v = { day: ryDay(), rows: rows.map((r) => [r[0], r[1], r[8] || r[1], r[7] || 'TDWL', r[2], r[3], r[9] == null ? null : r[9], r[4], r[5], r[6]]) }; } }
      // … or the older whole-day copy
      if (!v) { const db = await idb(); v = await new Promise((res) => { const rq = db.transaction('days').objectStore('days').get('tape'); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null); }); db.close(); }
      if (!v || v.day !== ryDay() || !v.rows || !v.rows.length) { return; }
      const w = VW.watch.inst || (VW.watch.inst = new VW.watch.cls()); const F = w.__apiFeed ? w.__apiFeed() : window.__stsFeed; if (!F) { return; }
      const have = new Set((F.tape || []).map((t) => t.t + '|' + t.sym + '|' + t.price + '|' + t.qty));
      const old = v.rows.map((a) => ({ t: a[0], sym: a[1], name: a[2], ex: a[3], price: a[4], qty: a[5], val: a[4] * a[5], prev: a[6], side: a[7], tick: a[8], splits: a[9], src: 'api', saved: true })).filter((t) => !have.has(t.t + '|' + t.sym + '|' + t.price + '|' + t.qty));
      if (!old.length) { return; }
      const keepN = window.__stsKeep || 5000; old.sort((a, b) => (a.t < b.t ? 1 : a.t > b.t ? -1 : 0)); if (old.length > keepN) { old.length = keepN; }   // 2.4.4: restore only what the trade list keeps
      F.tape = (F.tape || []).concat(old).sort((a, b) => (a.t < b.t ? 1 : a.t > b.t ? -1 : 0)); if (F.tape.length > keepN) { F.tape.length = keepN; }
      F.tapeBy = F.tapeBy || {}; old.forEach((t) => { (F.tapeBy[t.sym] = F.tapeBy[t.sym] || []).push(t); }); Object.keys(F.tapeBy).forEach((k) => F.tapeBy[k].sort((a, b) => (a.t < b.t ? 1 : a.t > b.t ? -1 : 0)));
      F.tapeN = (F.tapeN || 0) + 1; STS.market.restored = old.length; if (F.refresh) { F.refresh(); }
    } catch (e) { /* none */ }
  }
  STS.ready(() => { setTimeout(tapeLoad, 1500); setInterval(tapeSave, 30000); window.addEventListener('pagehide', tapeSave); });

  // ---------------- G2 / G3 expected open and close from the real book ----------------
  const A = VW.auctions && VW.auctions.cls && VW.auctions.cls.prototype;
  // 1.9.3 (PRO12 list item 2): the auction price shown must be DFN's own (official) value, as in PRO 12. DFN sends the
  // theoretical / indicative auction price and volume in the symbol's stream under one of these names; in the closing
  // auction the closing-auction fields win. Only when DFN sends none is the price worked out from the visible book.
  const AUC_P = { close: /^(tcp|tclp|tcpr|iecp|theoClsPrc|theoClose\w*|clsAucPrc|closeAuc\w*Pr\w*|cap|aucClsPrc)$/i, any: /^(top|tcp|iep|ieop|iecp|theo\w*(prc|price|pr)|eq(p|prc|price)|ie(p|prc|price)|tpr|ind(p|prc|price)|auc\w*(prc|price)|tep)$/i };
  const AUC_V = { close: /^(tcv|tclv|iecv|theoClsVol|theoClose\w*Vol\w*|clsAucVol|closeAuc\w*Vol\w*|cav|aucClsVol)$/i, any: /^(tov|tcv|iev|ieov|iecv|theo\w*(vol|qty)|eq(v|vol|qty)|ie(v|vol|qty)|tvol2|ind(v|vol|qty)|auc\w*(vol|qty)|tev)$/i };
  function dfnAuction(sym, phase) {
    const S = window.__stsApi || {}; const c = (S.cache || {})[sym + '|TDWL'] || {}; const keys = Object.keys(c);
    const pick = (R) => { const k = (phase === 'close' ? keys.find((x) => R.close.test(x)) : null) || keys.find((x) => R.any.test(x) && !(phase !== 'close' && R.close.test(x))) || keys.find((x) => R.any.test(x)); return k ? { k, v: Number(c[k]) } : null; };
    const p = pick(AUC_P); const v = pick(AUC_V);
    return p && p.v > 0 ? { price: p.v, vol: v && v.v > 0 ? v.v : 0, pk: p.k, vk: v ? v.k : '' } : null;
  }
  STS.dfnAuction = dfnAuction;
  STS.dfnFields = (sym) => Object.assign({}, ((window.__stsApi || {}).cache || {})[String(sym) + '|TDWL'] || {});
  function realBook(sym) {
    const A0 = VW.auctions && VW.auctions.inst; const phase = (A0 && A0.state && A0.state.phase) || 'open';
    const D = dfnAuction(sym, phase); const tp = D ? D.price : 0; const tv = D ? (D.vol || 1) : 0;
    if (tp > 0 && tv > 0) { return { src: 'dfn', orders: [['B', tp, tv], ['S', tp, tv]], dfn: D }; }
    const F = window.__stsFeed || {}; const d = F.depth && F.depth[sym] && F.depth[sym].price;
    if (d && (d.bids.length || d.asks.length)) { return { src: 'book', orders: d.bids.filter((x) => x.p > 0 && x.q > 0).map((x) => ['B', x.p, x.q]).concat(d.asks.filter((x) => x.p > 0 && x.q > 0).map((x) => ['S', x.p, x.q])) }; }
    return null;
  }
  if (A && A.book && !A.__stsReal) {
    const book0 = A.book;
    A.book = function (r, phase, step) { const rb = realBook(r[0]); this.__bookSrc = this.__bookSrc || {}; this.__bookSrc[r[0]] = rb ? rb.src : 'sample'; return rb ? rb.orders : book0.call(this, r, phase, step); };
    const rv = A.renderVals;
    A.renderVals = function () {
      const v = rv.apply(this, arguments);
      // ask DFN for the depth of the symbols on screen during the auctions, so their expected prices are real
      const S = window.__stsApi || {}; const w = VW.watch.inst;
      if (S.mbeAuth && w && w.__apiDepthSub) { const syms = ((this.quotes && this.quotes()) || []).slice().sort((a, b) => (b[11] || 0) - (a[11] || 0)).slice(0, 40).map((r) => r[0]); syms.forEach((s) => { try { w.__apiDepthSub(s, 'price'); } catch (e) { /* ignore */ } }); }
      const src = this.__bookSrc || {}; const n = Object.keys(src).length; const real = Object.keys(src).filter((k) => src[k] !== 'sample').length;
      STS.market.auctionReal = real; STS.market.auctionAll = n;
      if (n && real < n) { setTimeout(() => STS.toast && !STS.market.warned && (STS.market.warned = true, STS.toast(STS.i18n.t('Sample order book — connect DFN for the real expected price') + ' (' + real + '/' + n + ')', { level: 'warning', timeout: 6000 })), 0); }
      return v;
    };
    A.__stsReal = 1;
  }

  // ---------------- G16 bring to front, G13 linking ----------------
  const wInst = () => VW.watch.inst;
  document.addEventListener('mousedown', (e) => {
    const el = e.target && e.target.closest && e.target.closest('#app [data-win]'); const w = wInst(); if (!el || !w || !w.getWins) { return; }
    const id = el.getAttribute('data-win'); const wins = w.getWins(); const me = wins.find((x) => x.id === id); if (!me) { return; }
    const top = wins.reduce((m, x) => Math.max(m, x.z || 0), 0);
    if ((me.z || 0) < top) { el.style.zIndex = String(top + 1); w.patchWin(id, { z: top + 1 }); }
  }, true);
  if (W.openWin && !W.__stsLink) {
    const ow = W.openWin;
    W.openWin = function (type, sym, extra) {
      // 1.9 (item 3): a new window keeps ITS symbol (so Depth, Order book, Cash flow, Detail quote and Time & Sales can be
      // open for several symbols at once). It used to be linked to the selection, and the next "open" re-used that linked
      // window and moved it to the new symbol instead of opening another. Linking stays one click away (link button),
      // and Settings can turn the old behaviour back on (sts.ui.linkNew = true).
      const linkNew = (STS.store.get('sts.ui', {}) || {}).linkNew === true;
      const x = Object.assign({}, extra || {});
      if (linkNew && x.link == null && type !== 'tk' && type !== 'mts') {
        const st = this.state || {}; const sel = st.sel;
        // a linked window of this kind already follows the selection: bring it up instead of opening another
        const ex = this.getWins().find((w) => w.type === type && w.link);
        if (ex && sym === sel) { const top = this.getWins().reduce((m, w) => Math.max(m, w.z || 0), 0) + 1; this.patchWin(ex.id, Object.assign({ z: top, min: false }, x)); return; }
        if (sym === sel) { x.link = true; }
      }
      return ow.call(this, type, sym, x);
    };
    // the selection in Market Watch is the shared symbol (Pro Chart follows it while "linked")
    const ss = W.setState;
    W.setState = function (u) {
      const before = (this.state || {}).sel; const r = ss.call(this, u);
      if (u && u.sel && u.sel !== before) { STS.link.set('all', u.sel, 'watch'); window.__stsSel = u.sel; if ((STS.store.get('sts.ui', {}) || {}).chartFollows !== false) { window.__stsChartSym = u.sel; } }
      return r;
    };
    W.__stsLink = 1;
  }
  STS.on('symbol', (ev) => { const w = wInst(); if (ev.source !== 'watch' && w && ev.group === 'all' && w.state && w.state.sel !== ev.symbol) { w.state = Object.assign({}, w.state, { sel: ev.symbol }); if (STS.view() === 'watch' && w.__render) { w.__render(); } } });

  // ---------------- G6 settings for each floating window ----------------
  const WS = () => STS.store.get('sts.winStyle', {}) || {};
  const SIZES = { S: '11px', M: '', L: '13.5px', XL: '15px' }; const ROWS = { compact: 0.8, standard: 1, comfortable: 1.25 };
  let styleEl = null;
  function applyStyles() {
    if (!styleEl) { styleEl = document.getElementById('sx-winstyle') || document.head.appendChild(STS.el('style', { id: 'sx-winstyle' })); }
    const w = wInst(); const wins = w && w.getWins ? w.getWins() : []; const S = WS(); let css = '';
    wins.forEach((win) => {
      // 1.9 item 2: a window that was reset ignores the "every window of this kind" style too ({plain:true})
      const own = S[win.id] || {}; const o = own.plain ? {} : Object.assign({}, S['type:' + win.type] || {}, own); const sel = '#app [data-win="' + win.id + '"]';
      if (SIZES[o.size]) { css += sel + ' .td-body, ' + sel + ' .td-stats, ' + sel + ' .td-th { font-size: ' + SIZES[o.size] + ' !important; }'; }
      if (o.row && ROWS[o.row] && o.row !== 'standard') { css += sel + ' .td-body > * { min-height: calc(22px * ' + ROWS[o.row] + ') !important; height: auto !important; line-height: calc(22px * ' + ROWS[o.row] + ') !important; }'; }
      if (o.acc) { css += sel + ' { --acc: ' + o.acc + ' !important; }'; }
      if (o.bg) { css += sel + ' .td-body { background: ' + o.bg + ' !important; }'; }
      if (o.ink) { css += sel + ' .td-body { color: ' + o.ink + ' !important; }'; }
      if (o.cols && o.grid && o.tpl) {
        const parts = o.tpl.split('|'); const hide = o.cols;
        const tpl = parts.map((p, i) => (hide.indexOf(i) >= 0 ? '0px' : p)).join(' ');
        css += sel + ' .' + o.grid + ' { grid-template-columns: ' + tpl + ' !important; }';
        hide.forEach((i) => { css += sel + ' .' + o.grid + ' > :nth-child(' + (i + 1) + ') { visibility: hidden; overflow: hidden; padding: 0 !important; }'; });
      }
    });
    if (styleEl.textContent !== css) { styleEl.textContent = css; }
  }
  setInterval(applyStyles, 1500); STS.on('view', () => setTimeout(applyStyles, 50));
  function winSettings(id) {
    const w = wInst(); const win = w && w.getWins().find((x) => x.id === id); if (!win) { return; }
    const node = document.querySelector('#app [data-win="' + id + '"]'); const S = WS(); const cur = (S[id] && S[id].plain) ? {} : Object.assign({}, S['type:' + win.type] || {}, S[id] || {});
    const T = STS.i18n.t;
    const seg = (opts, val, set) => { const box = STS.el('div', { class: 'sx-seg' }); opts.forEach((o) => { const b = STS.el('button', { type: 'button', class: 'sx-seg-b' + (val() === o[0] ? ' on' : ''), text: T(o[1]) }); b.onclick = () => { set(o[0]); box.querySelectorAll('.sx-seg-b').forEach((x) => x.classList.remove('on')); b.classList.add('on'); }; box.appendChild(b); }); return box; };
    const color = (k) => { const i = STS.el('input', { type: 'color', value: cur[k] || (k === 'acc' ? '#1463ff' : k === 'bg' ? '#ffffff' : '#0b1524') }); const on = STS.el('input', { type: 'checkbox', checked: !!cur[k] }); i.oninput = () => { on.checked = true; }; return { el: STS.el('span', { class: 'sx-row' }, [on, i]), get: () => (on.checked ? i.value : '') }; };
    const acc = color('acc'); const bg = color('bg'); const ink = color('ink');
    // columns from the window's header row
    const head = node && node.querySelector('.td-th'); const grid = head ? Array.from(head.classList).find((c) => /^td-g/.test(c)) : '';
    let tpl = cur.tpl || '';
    if (head && !tpl) { const px = getComputedStyle(head).gridTemplateColumns.split(' ').map((v) => parseFloat(v) || 0); const sum = px.reduce((a, b) => a + b, 0) || 1; tpl = px.map((v) => Math.max(0.01, (v / sum) * 100).toFixed(2) + 'fr').join('|'); }
    const hidden = (cur.cols || []).slice();
    const colBox = STS.el('div', { class: 'sx-cols' });
    if (head) { Array.from(head.children).forEach((c, i) => { const cb = STS.el('input', { type: 'checkbox', checked: hidden.indexOf(i) < 0 }); cb.onchange = () => { const k = hidden.indexOf(i); if (cb.checked && k >= 0) { hidden.splice(k, 1); } else if (!cb.checked && k < 0) { hidden.push(i); } }; colBox.appendChild(STS.el('label', { class: 'sx-check' }, [cb, STS.el('span', { text: c.textContent.trim() || '#' + (i + 1) })])); }); }
    let size = cur.size || 'M'; let row = cur.row || 'standard'; let fs = win.fs || 12;
    const all = STS.el('input', { type: 'checkbox' });
    const body = STS.el('div', { class: 'sx-form' }, [
      STS.el('div', { class: 'sx-f' }, [STS.el('span', { text: T('Font size') }), seg([[11, '11 px'], [12, '12 px'], [14, '14 px'], [16, '16 px']], () => fs, (v) => { fs = v; })]),
      STS.el('div', { class: 'sx-f' }, [STS.el('span', { text: T('Text size') }), seg([['S', 'S'], ['M', 'M'], ['L', 'L'], ['XL', 'XL']], () => size, (v) => { size = v; })]),
      STS.el('div', { class: 'sx-f' }, [STS.el('span', { text: T('Row height') }), seg([['compact', 'Compact'], ['standard', 'Standard'], ['comfortable', 'Comfortable']], () => row, (v) => { row = v; })]),
      STS.el('div', { class: 'sx-f' }, [STS.el('span', { text: T('Accent colour') }), acc.el]),
      STS.el('div', { class: 'sx-f' }, [STS.el('span', { text: T('Background') }), bg.el]),
      STS.el('div', { class: 'sx-f' }, [STS.el('span', { text: T('Text colour') }), ink.el]),
      head ? STS.el('div', { class: 'sx-f sx-f-top' }, [STS.el('span', { text: T('Columns') }), colBox]) : null,
      STS.el('label', { class: 'sx-check', style: 'margin-top:8px' }, [all, STS.el('span', { text: T('Apply to every window of this kind') })]),
    ]);
    STS.dialog({ title: T('Window settings') + ' · ' + (node && node.querySelector('[class*="title"], b') ? '' : '') + id, body, width: 520, buttons: [
      // 1.9 item 2: Reset really goes back to the default look, size and font of this window (or of every window of this kind)
      { label: T('Reset to default'), run: () => {
        const s = WS(); const wins = w.getWins();
        const ids = all.checked ? wins.filter((x) => x.type === win.type).map((x) => x.id) : [id];
        if (all.checked) { delete s['type:' + win.type]; ids.forEach((k) => { delete s[k]; }); } else if (s['type:' + win.type]) { s[id] = { plain: true }; } else { delete s[id]; }
        STS.store.set('sts.winStyle', s);
        const d = w.winDefaults ? w.winDefaults(win.type, (w.state || {}).cmW) : null;
        w.setState({ wins: wins.map((x) => (ids.indexOf(x.id) >= 0 ? Object.assign({}, x, { fs: null, max: false, min: false }, d ? { w: d.w, h: d.h } : {}) : x)) });
        applyStyles(); STS.toast(T('Reset to default') + ' ✓', 'success');
      } },
      { label: T('Cancel') },
      { label: T('Save'), primary: true, run: () => { const s = WS(); const o = { size, row, acc: acc.get(), bg: bg.get(), ink: ink.get(), cols: hidden.slice(), grid, tpl }; if (all.checked) { s['type:' + win.type] = o; w.getWins().filter((x) => x.type === win.type).forEach((x) => { if (s[x.id] && s[x.id].plain) { delete s[x.id]; } }); delete s[id]; } else { s[id] = o; } STS.store.set('sts.winStyle', s); if (all.checked) { w.setState({ wins: w.getWins().map((x) => (x.type === win.type ? Object.assign({}, x, { fs }) : x)) }); } else { w.patchWin(id, { fs }); } applyStyles(); } },
    ] });
  }
  STS.winSettings = winSettings;
  STS.applyWinStyles = applyStyles;
  // right-click a floating window's title bar: settings, front, link, detach, close
  document.addEventListener('contextmenu', (e) => {
    const el = e.target && e.target.closest && e.target.closest('#app [data-win]'); if (!el) { return; }
    if (e.target.closest('.td-body, input, textarea')) { return; }   // the window's own menus inside the body
    const id = el.getAttribute('data-win'); const w = wInst(); const win = w && w.getWins().find((x) => x.id === id); if (!win) { return; }
    e.preventDefault(); const T = STS.i18n.t;
    STS.menu(e.clientX, e.clientY, [
      { label: T('Window settings…'), icon: '⚙', run: () => winSettings(id) },
      { label: T('Link to Market Watch'), checked: !!win.link, run: () => w.patchWin(id, { link: !win.link, sym: win.link ? (w.state.sel || win.sym) : win.sym }) },
      { label: T('Bring to front'), run: () => { const top = w.getWins().reduce((m, x) => Math.max(m, x.z || 0), 0) + 1; w.patchWin(id, { z: top }); } },
      { label: T('Detach to its own window'), icon: '⧉', hidden: !STS.detach, run: () => STS.detach && STS.detach.window(win) },
      '-', { label: T('Close window'), danger: true, run: () => w.setState({ wins: w.getWins().filter((x) => x.id !== id) }) },
    ]);
  });
})();

