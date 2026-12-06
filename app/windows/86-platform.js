/* STS 1.9.4 — owner's "Trading Platform Enhancement Requirements" (2026-11-25)
 *  1 Right-click menus (Auctions, Scanner, market windows …) open their windows as popups INSIDE the current screen
 *    (resize, minimize, maximize, close) instead of switching to the Market Watch tab; switching English ↔ Arabic
 *    switches every open window and popup too.
 *  4 Live Excel tables: Auctions feed (expected price, volume, surplus, change) next to the others (77-excel-live.js).
 *  5 Tick data: every trade of every day is kept on this PC (IndexedDB, last 30 trading days, adjustable); Tools › Tick
 *    history: pick a day and a symbol (or the whole market), see, replay (1×–60×) and export every tick.
 *  6 Global symbol search: Ctrl+K or "/" anywhere — code or company name (English / Arabic), market filter, then open it
 *    in Pro Chart, a chart window, Detail quote, Depth, Time & Sales, order ticket, or show it everywhere.
 *  7 Font and grid: Display settings act at once on every widget, popup and chart window (cell borders option added).
 *  + A TASI / NOMUC bar fixed under the menu on every screen; a Watch list beside Pro Chart (click = chart that symbol);
 *    formulas saved in the Formula Builder appear in Pro Chart's "ƒx My formulas" list.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el; const f = STS.fmt;
  const watch = () => VW.watch.inst || (VW.watch.inst = new VW.watch.cls());
  const qs = new URLSearchParams(location.search); const EMBED = qs.get('embed') === '1';
  STS.i18n.add({
    'Detail quote': 'عرض السعر التفصيلي', 'Depth by price': 'العمق حسب السعر', 'Order book': 'دفتر الأوامر', 'Time and Sales': 'سجل الصفقات', 'Cash flow': 'التدفق النقدي', 'Order ticket': 'تذكرة أمر',
    'Symbol search': 'البحث عن رمز', 'Type a code or a company name': 'اكتب رمزاً أو اسم شركة', 'All markets': 'كل الأسواق', 'Main Market': 'السوق الرئيسية', 'Nomu': 'نمو', 'Sukuk & bonds': 'الصكوك والسندات', 'US': 'الأمريكي',
    'Show everywhere': 'عرض في كل مكان', 'Pro Chart': 'الرسم البياني المتقدم', 'Pro Chart window': 'نافذة الرسم البياني', 'Buy': 'شراء', 'Sell': 'بيع', 'No symbol matches': 'لا يوجد رمز مطابق',
    'Tick history': 'سجل التيك', 'Day': 'اليوم', 'Whole market': 'السوق كاملاً', 'Replay': 'إعادة التشغيل', 'Pause': 'إيقاف مؤقت', 'Speed': 'السرعة', 'Export': 'تصدير', 'Keep': 'الاحتفاظ', 'days': 'يوم', 'ticks': 'تيك', 'Nothing stored for this day yet.': 'لا يوجد شيء محفوظ لهذا اليوم بعد.',
    'Watch list': 'قائمة المراقبة', 'My Watch': 'قائمتي', 'Market Watch': 'مراقبة السوق', 'Cell borders': 'حدود الخلايا',
  });

  // ---------------- 1 windows as popups inside the current screen ----------------
  const TITLES = { dq: 'Detail quote', dbp: 'Depth by price', dbo: 'Order book', ts: 'Time and Sales', tk: 'Order ticket', mts: 'Market Time & Sales' };
  function popWin(type, sym, extra) {
    const x = extra || {};
    if (type === 'pc') { return STS.floatChart ? STS.floatChart(sym) : null; }
    if (STS.view() === 'watch' && !EMBED) { return watch().openWin(type, sym, x); }
    const spec = Object.assign({ type, sym }, x); const tEn = type === 'dq' && x.tab === 'cash' ? 'Cash flow' : (TITLES[type] || 'Window'); const title = T(tEn);
    const fullTitle = () => T(tEn) + ' · ' + sym + (STS.names ? ' ' + STS.names.short(sym) : '');
    const D = { dq: [440, 620], dbp: [430, 340], dbo: [430, 560], ts: [620, 560], tk: [360, 560], mts: [860, 600] }[type] || [520, 480];
    return STS.panel({ id: 'pop-' + type + '-' + Date.now().toString(36), geoKey: 'pop-' + type + (type === 'dq' && x.tab === 'cash' ? '-cash' : ''), title, w: D[0], h: D[1], render(b, ctx) {
      ctx.setTitle(fullTitle()); if (b.__fr) { return; } b.style.padding = '0';
      b.__fr = el('iframe', { class: 'sx-fchart', title, src: location.pathname + '?solo=watch&embed=1&win=' + encodeURIComponent(JSON.stringify(spec)) + '#watch' }); b.appendChild(b.__fr);
    } });
  }
  STS.popWin = popWin;
  // the shared right-click menu (84-pro12-list.js) opens these popups; the market windows use the same menu
  if (STS.symMenuFull) { STS.symMenu = STS.symMenuFull; }
  // inside a popup window: closing the window closes the popup
  // 1.9.5: only after the window inside has been shown (a slow start used to close the popup before it opened),
  // and at once when the × inside is pressed (it used to wait for the next 0.8 s check)
  if (EMBED && qs.get('win')) {
    let seen = false; let gone = false;
    const closeMe = () => { if (gone) { return; } gone = true; try { const P = window.parent.STS.panels; Object.keys(P).forEach((k) => { const fr = P[k] && P[k].body.querySelector('iframe'); if (fr && fr.contentWindow === window) { P[k].close(); } }); } catch (e) { /* none */ } };
    const check = () => { const w = VW.watch.inst; if (!w || !w.getWins) { return; } const n = w.getWins().length; if (n) { seen = true; } else if (seen) { closeMe(); } };
    const WC = VW.watch.cls.prototype; const ss0 = WC.setState; WC.setState = function (p) { const r = ss0.apply(this, arguments); if (p && 'wins' in p) { check(); } return r; };
    setInterval(check, 400);
    // one title bar: the popup's own. Hide the inner window's minimise / maximise / close / pop-out in any language.
    const HIDE = ['Close', 'Minimize', 'Maximize', 'Pop out', 'Minimize to the window bar', 'Maximize / restore'];
    const hideSet = () => { const D = (window.__stsI18n && window.__stsI18n.D) || {}; const s = new Set(); HIDE.forEach((x) => { s.add(x); if (D[x]) { s.add(D[x]); } s.add(T(x)); }); return s; };
    setInterval(() => { const S = hideSet(); document.querySelectorAll('section[data-win] button:not(.sx-hide-solo)').forEach((b) => { if (S.has(b.getAttribute('aria-label') || '') || S.has(b.title || '')) { b.classList.add('sx-hide-solo'); } }); }, 300);
  }
  // English ↔ Arabic: every open popup / chart window follows, and the panels redraw
  STS.on('lang', (ev) => {
    document.querySelectorAll('#sts-panels iframe').forEach((fr) => { try { const I = fr.contentWindow.__stsI18n; if (I && I.lang !== ev.lang) { I.set(ev.lang); } } catch (e) { /* closed */ } });
    Object.values(STS.panels || {}).forEach((p) => { try { const t = p.el.querySelector('.sx-p-title'); if (t && p.title) { const cur = t.textContent; const en = p.title; if (cur.indexOf(' · ') < 0) { t.textContent = T(en); } } p.refresh(); } catch (e) { /* none */ } });
  });
  if (EMBED) { try { window.parent.STS.on('display', () => STS.display && STS.display.apply()); } catch (e) { /* none */ } }
  // 1.9.5: a popup / chart window / popped-out window never applies the start-up workspace. It used to: that set the
  // language back to the workspace's (and every other window followed through the shared setting), removed shared
  // layout keys and reset the boards of the main window.
  if (qs.get('solo')) { const WP = VW.watch.cls.prototype; WP.__wsApply = function () { return undefined; }; }
  // 1.9.5: a popup that was still loading when the language changed (or opened right after) is put in step too
  if (!EMBED) { setInterval(() => { const L = STS.i18n.lang(); document.querySelectorAll('#sts-panels iframe').forEach((fr) => { try { const I = fr.contentWindow && fr.contentWindow.__stsI18n; if (I && I.lang && I.lang !== L) { I.set(L); } } catch (e) { /* loading */ } }); }, 700); }

  // ---------------- 5 tick data: every trade, every day ----------------
  const DB = 'sts-ticks'; const KEEP = () => Number((STS.store.get('sts.ticks', {}) || {}).keep) || 30;
  const day = () => new Date(Date.now() + (new Date().getTimezoneOffset() + 180) * 60000).toISOString().slice(0, 10);
  const idb = () => new Promise((res, rej) => { try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('days'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  // 1.9.6: saved in small pieces ("<day>|000001", …) holding only the trades that are new since the last save.
  // It used to copy the whole day's tape every minute (and 20-market.js did the same every 30 s): with a full TDWL
  // day that is hundreds of thousands of trades, so the app froze for longer and longer as the day went on.
  // A row: [time, symbol, price, qty, side, tick, splits, exchange, name, prev]. Days saved by 1.9.4/1.9.5 (key = day) still load.
  const TK = { day: '', lastT: '', atLast: new Set(), seq: 0, init: false, busy: false };
  const tkey = (t) => t.t + '|' + t.sym + '|' + t.price + '|' + t.qty;
  const keysOf = async (db) => new Promise((res) => { const rq = db.transaction('days').objectStore('days').getAllKeys(); rq.onsuccess = () => res((rq.result || []).map(String)); rq.onerror = () => res([]); });
  async function loadDay(d) {
    try {
      const db = await idb(); const keys = (await keysOf(db)).filter((k) => k === d || k.indexOf(d + '|') === 0).sort();
      const parts = await Promise.all(keys.map((k) => new Promise((res) => { const rq = db.transaction('days').objectStore('days').get(k); rq.onsuccess = () => res((rq.result && rq.result.rows) || []); rq.onerror = () => res([]); })));
      db.close(); const rows = [].concat(...parts); rows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)); return keys.length ? rows : null;
    } catch (e) { return null; }
  }
  async function days() { try { const db = await idb(); const k = await keysOf(db); db.close(); return Array.from(new Set(k.map((x) => x.split('|')[0]))).sort().reverse(); } catch (e) { return []; } }
  async function saveTicks() {
    if (EMBED || TK.busy) { return; } const F = window.__stsFeed; if (!F || !F.tape || !F.tape.length) { return; }
    TK.busy = true;
    try {
      const d = day(); const db = await idb();
      if (!TK.init || TK.day !== d) {   // first save of the day: continue after what is already stored
        const all = await keysOf(db); const keys = all.filter((k) => k.indexOf(d + '|') === 0).sort(); TK.day = d; TK.seq = keys.length; TK.lastT = ''; TK.atLast = new Set();
        const lastKey = keys.length ? keys[keys.length - 1] : (all.indexOf(d) >= 0 ? d : null);   // a 1.9.5 whole-day record counts as saved
        const last = lastKey ? await new Promise((res) => { const rq = db.transaction('days').objectStore('days').get(lastKey); rq.onsuccess = () => res((rq.result && rq.result.rows) || []); rq.onerror = () => res([]); }) : [];
        last.forEach((r) => { if (r[0] > TK.lastT) { TK.lastT = r[0]; TK.atLast = new Set(); } if (r[0] === TK.lastT) { TK.atLast.add(r[0] + '|' + r[1] + '|' + r[2] + '|' + r[3]); } });
        TK.init = true;
      }
      // the tape is newest first: walk until the last saved time
      const fresh = []; const T = F.tape;
      for (let i = 0; i < T.length; i++) { const t = T[i]; if (!t || t.t < TK.lastT) { break; } if (!(t.src === 'api' || F.tradesLive)) { continue; } if (t.t === TK.lastT && TK.atLast.has(tkey(t))) { continue; } fresh.push(t); }
      if (fresh.length) {
        const rows = fresh.map((t) => [t.t, t.sym, t.price, t.qty, t.side, t.tick, t.splits == null ? null : t.splits, t.ex || 'TDWL', t.name || '', t.prev == null ? null : t.prev]);
        TK.seq += 1; const key = d + '|' + String(TK.seq).padStart(6, '0');
        await new Promise((res) => { const tx = db.transaction('days', 'readwrite'); const s = tx.objectStore('days'); s.put({ day: d, rows }, key);
          // keep the last N days
          const rq = s.getAllKeys(); rq.onsuccess = () => { const all = (rq.result || []).map(String); const ds = Array.from(new Set(all.map((x) => x.split('|')[0]))).sort(); const drop = ds.slice(0, Math.max(0, ds.length - KEEP())); all.filter((x) => drop.indexOf(x.split('|')[0]) >= 0).forEach((x) => s.delete(x)); };
          tx.oncomplete = res; tx.onerror = res; });
        fresh.forEach((t) => { if (t.t > TK.lastT) { TK.lastT = t.t; TK.atLast = new Set(); } });
        fresh.forEach((t) => { if (t.t === TK.lastT) { TK.atLast.add(tkey(t)); } });
      }
      db.close();
    } catch (e) { /* storage blocked or full */ } finally { TK.busy = false; }
  }
  // restored trades (20-market.js reads them back at start) are already stored
  STS.tickStore = { loadDay, days, save: saveTicks, today: day, markSaved: (rows) => { rows.forEach((r) => { if (r[0] > TK.lastT) { TK.lastT = r[0]; TK.atLast = new Set(); } if (r[0] === TK.lastT) { TK.atLast.add(r[0] + '|' + r[1] + '|' + r[2] + '|' + r[3]); } }); } };
  STS.ready(() => { if (EMBED) { return; } setInterval(saveTicks, 15000); window.addEventListener('pagehide', saveTicks); });
  function openTicks() {
    const S = { d: day(), sym: '', rows: null, play: null, at: 0, speed: 10 };
    STS.panel({ id: 'ticks', title: 'Tick history', w: 900, h: 640, every: 1000, tools(bar, ctx) {
      const ds = el('select', { class: 'sx-select sx-sm', style: 'width:auto' }); const sy = el('input', { class: 'sx-input sx-sm', placeholder: T('Whole market'), style: 'width:110px' });
      days().then((list) => { const all = Array.from(new Set([day()].concat(list))); all.forEach((d) => ds.appendChild(el('option', { value: d, text: d }))); ds.value = S.d; });
      ds.onchange = () => { S.d = ds.value; S.rows = null; S.at = 0; ctx.refresh(); }; sy.onchange = () => { S.sym = sy.value.trim().toUpperCase(); S.at = 0; ctx.refresh(); };
      const sp = el('select', { class: 'sx-select sx-sm', style: 'width:auto', title: T('Speed') }, [1, 5, 10, 30, 60].map((k) => el('option', { value: k, text: k + '×' }))); sp.value = '10'; sp.onchange = () => { S.speed = Number(sp.value); };
      const pb = el('button', { type: 'button', class: 'sx-btn sx-sm', text: '▶ ' + T('Replay') }); pb.onclick = () => { if (S.play) { clearInterval(S.play); S.play = null; pb.textContent = '▶ ' + T('Replay'); return; } pb.textContent = '❚❚ ' + T('Pause'); S.play = setInterval(() => { S.at += S.speed; ctx.refresh(); }, 1000); };
      const ex = el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Export') }); ex.onclick = () => { const L = list(); const csv = '﻿Time,Symbol,Price,Quantity,Side,Tick,Splits,Exchange\r\n' + L.map((r) => r.join(',')).join('\r\n'); const a = el('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: 'STS_ticks_' + S.d + (S.sym ? '_' + S.sym : '') + '.csv' }); document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000); };
      const keep = el('select', { class: 'sx-select sx-sm', style: 'width:auto', title: T('Keep') }, [5, 10, 30, 60, 120, 250].map((k) => el('option', { value: k, text: T('Keep') + ' ' + k + ' ' + T('days') }))); keep.value = String(KEEP()); keep.onchange = () => STS.store.set('sts.ticks', { keep: Number(keep.value) });
      [ds, sy, pb, sp, ex, keep].forEach((x) => bar.appendChild(x));
    }, render(b) {
      if (!S.rows) { if (S.d === day()) { const F = window.__stsFeed || {}; S.rows = (F.tape || []).map((t) => [t.t, t.sym, t.price, t.qty, t.side, t.tick, t.splits == null ? null : t.splits, t.ex || 'TDWL']).reverse(); } else { b.textContent = '…'; loadDay(S.d).then((r) => { S.rows = r ? r.slice().reverse() : []; }); return; } }
      b.textContent = ''; const L = list(); const shown = S.play ? L.slice(0, Math.min(L.length, S.at)) : L;
      if (!L.length) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('Nothing stored for this day yet.') })); return; }
      const vol = shown.reduce((a, r) => a + (r[3] || 0), 0); const val = shown.reduce((a, r) => a + (r[2] || 0) * (r[3] || 0), 0);
      b.appendChild(el('div', { class: 'sx-kpis' }, [['ticks', f.int(shown.length) + ' / ' + f.int(L.length)], ['Volume', f.big(vol)], ['Turnover', f.big(val)], ['Time', shown.length ? shown[shown.length - 1][0] : '—']].map((q) => el('div', { class: 'sx-kpi' }, [el('span', { text: T(q[0]) }), el('b', { class: 'sx-num', text: String(q[1]) })]))));
      const tb = el('table', { class: 'sx-table sx-dense' }); tb.appendChild(el('tr', {}, ['Time', 'Symbol', 'Price', 'Quantity', 'Value', 'Side'].map((h, i) => el('th', { class: i > 1 && i < 5 ? 'r' : '', text: T(h) }))));
      shown.slice(-400).reverse().forEach((r) => tb.appendChild(el('tr', {}, [r[0], r[1], f.num(r[2]), f.int(r[3]), f.big((r[2] || 0) * (r[3] || 0)), T(r[4] || '')].map((v, i) => el('td', { class: (i > 1 && i < 5 ? 'r ' : '') + (i === 5 ? (r[4] === 'Buy' ? 'sx-up' : r[4] === 'Sell' ? 'sx-dn' : '') : ''), text: String(v) })))));
      b.appendChild(tb);
    } });
    function list() { const R = S.rows || []; return S.sym ? R.filter((r) => r[1] === S.sym) : R; }
  }
  STS.tickHistory = openTicks;

  // ---------------- 6 global symbol search (Ctrl+K or /) ----------------
  function palette() {
    if (document.getElementById('sx-palette')) { return; }
    let mk = 'all'; let hi = 0; let list = [];
    const inp = el('input', { class: 'sx-input', placeholder: T('Type a code or a company name'), autofocus: true, style: 'font-size:15px;height:38px' });
    const seg = el('div', { class: 'sx-seg', style: 'margin:8px 0' }); [['all', 'All markets'], ['main', 'Main Market'], ['nomu', 'Nomu'], ['sukuk', 'Sukuk & bonds'], ['us', 'US']].forEach((m) => { const b = el('button', { type: 'button', class: 'sx-seg-b' + (m[0] === mk ? ' on' : ''), text: T(m[1]) }); b.onclick = () => { mk = m[0]; seg.querySelectorAll('.sx-seg-b').forEach((z) => z.classList.remove('on')); b.classList.add('on'); paint(); inp.focus(); }; seg.appendChild(b); });
    const box = el('div', { class: 'sx-pal-list' });
    const acts = (s) => [['Show everywhere', () => { STS.link.set('all', s, 'search'); window.__stsSel = s; const w = watch(); w.setState({ sel: s }); }], ['Pro Chart', () => { window.__stsChartSym = s; STS.link.set('all', s, 'search'); STS.open('chart'); }], ['Pro Chart window', () => popWin('pc', s)], ['Detail quote', () => popWin('dq', s)], ['Depth by price', () => popWin('dbp', s)], ['Time and Sales', () => popWin('ts', s)], ['Buy', () => popWin('tk', s, { side: 'buy', price: null })], ['Sell', () => popWin('tk', s, { side: 'sell', price: null })]];
    const paint = () => {
      const q = inp.value.trim().toUpperCase(); box.textContent = ''; const F = window.__stsFeed || {};
      const rows = (watch().quotes() || []).concat(((F.intl || []).map((r) => Object.assign(r.slice(), { __us: 1 })))).filter((r) => r && r[0]);
      const S = STS.tdwl; const okMk = (r) => mk === 'all' || (mk === 'us' ? !!r.__us : !r.__us && S && S.market(r) === mk);
      const nm = (r) => (STS.names ? STS.names.short(r[0], r[1]) : r[1]) + ' · ' + (S && S.longName ? S.longName(r[0], r[1]) : '');
      list = !q ? rows.filter(okMk).slice(0, 12) : rows.filter(okMk).filter((r) => String(r[0]).toUpperCase().indexOf(q) === 0 || nm(r).toUpperCase().indexOf(q) >= 0).sort((a, b) => (String(a[0]).toUpperCase() === q ? -1 : String(b[0]).toUpperCase() === q ? 1 : 0)).slice(0, 14);
      hi = Math.min(hi, Math.max(0, list.length - 1));
      if (!list.length) { box.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('No symbol matches') })); return; }
      list.forEach((r, i) => { const row = el('div', { class: 'sx-pal-row' + (i === hi ? ' on' : '') }, [el('b', { class: 'sx-num', text: r[0] }), el('span', { text: nm(r) }), el('span', { class: 'sx-num ' + (r[4] > 0 ? 'sx-up' : r[4] < 0 ? 'sx-dn' : ''), text: r[3] ? f.num(r[3]) + ' ' + f.pct(r[4]) : '' })]); row.onclick = () => { hi = i; run(0); }; box.appendChild(row); });
      const s = list[hi][0]; box.appendChild(el('div', { class: 'sx-row', style: 'margin-top:8px;flex-wrap:wrap' }, acts(s).map((a, k) => el('button', { type: 'button', class: 'sx-btn sx-sm' + (k === 0 ? ' sx-primary' : ''), text: T(a[0]) + (k === 0 ? ' ↵' : ''), on: { click: () => run(k) } }))));
    };
    const run = (k) => { const r = list[hi]; if (!r) { return; } d.close(); acts(r[0])[k][1](); };
    inp.addEventListener('input', () => { hi = 0; paint(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.min(list.length - 1, hi + 1); paint(); } else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.max(0, hi - 1); paint(); } else if (e.key === 'Enter') { e.preventDefault(); run(e.ctrlKey ? 1 : 0); } });
    const d = STS.dialog({ title: T('Symbol search') + ' · Ctrl+K', body: el('div', {}, [inp, seg, box]), width: 640, className: 'sx-pal' }); d.el.id = 'sx-palette';
    paint(); setTimeout(() => inp.focus(), 50);
  }
  STS.symbolSearch = palette;
  document.addEventListener('keydown', (e) => {
    const a = document.activeElement; const typing = a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K') && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); palette(); }
    else if (e.key === '/' && !typing && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); palette(); }
  }, true);

  // ---------------- 7 font / grid everywhere, at once ----------------
  if (STS.display && !STS.display.__194) {
    const a0 = STS.display.apply;
    STS.display.apply = function () {
      a0(); const D = STS.display.get();
      let st = document.getElementById('sx-display2'); if (!st) { st = document.head.appendChild(el('style', { id: 'sx-display2' })); }
      const css = (D.cells ? '#app span.cl { box-shadow: inset -1px 0 0 var(--line) !important; } #app .td-body > * > * { box-shadow: inset -1px 0 0 var(--rule); } .sx-table td, .sx-table th { border-right: 1px solid var(--rule); }' : '') + (D.grid === false ? ' #app span.cl { box-shadow: none !important; } #app [style*="border-bottom: 1px solid var(--rule)"] { border-bottom-color: transparent !important; }' : '');
      if (st.textContent !== css) { st.textContent = css; }
      document.querySelectorAll('#sts-panels iframe').forEach((fr) => { try { if (fr.contentWindow.STS && fr.contentWindow.STS.display) { fr.contentWindow.STS.display.apply(); } } catch (e) { /* none */ } });
      STS.emit('display', D);
    };
    STS.display.__194 = 1;
    // the Display settings window gets "Cell borders"
    const o0 = STS.display.open;
    STS.display.open = function () { o0(); setTimeout(() => { const p = STS.panels.display; if (!p || p.body.__cells) { return; } p.body.__cells = 1; const D = STS.display.get(); const sw = el('input', { type: 'checkbox', class: 'sx-switch', checked: !!D.cells }); sw.onchange = () => { STS.store.set('sts.display', Object.assign(STS.display.get(), { cells: sw.checked })); STS.display.apply(); }; const row = el('div', { class: 'sx-f', style: 'display:flex;align-items:center;gap:10px;margin:8px 0' }, [el('span', { style: 'flex:0 0 170px', text: T('Cell borders') }), sw]); const ref = p.body.querySelector('.sx-kpi'); if (ref) { p.body.insertBefore(row, ref); } else { p.body.appendChild(row); } }, 50); };
    STS.ready(() => STS.display.apply());
  }

  // ---------------- TASI / NOMUC bar on every screen ----------------
  let tb = null;
  function paintBar() {
    if (EMBED || (STS.detach && STS.detach.solo)) { return; }
    const on = (STS.store.get('sts.ui', {}) || {}).tasiBar !== false && STS.view() !== 'watch';
    document.documentElement.classList.toggle('sx-has-tasibar', on);
    if (!on) { if (tb) { tb.style.display = 'none'; } return; }
    const nav = document.getElementById('nav'); const top = nav ? nav.getBoundingClientRect().bottom : 36;
    if (!tb || !tb.isConnected) { tb = el('div', { class: 'sx-tasibar' }); STS.layer().appendChild(tb); tb.addEventListener('click', (e) => { const c = e.target.closest('[data-ix]'); if (c && STS.screens) { STS.screens.openIndex(c.getAttribute('data-ix')); } }); }
    tb.style.display = ''; { const zl = Number((document.getElementById('sts-layer') || {}).style ? document.getElementById('sts-layer').style.zoom : 1) || 1; tb.style.top = (top / zl) + 'px'; }
    const IX = (window.__stsFeed || {}).idx || {}; const rows = (watch().quotes() || []).filter((r) => r && r[0] && !/^(TASI|NOMUC)/.test(r[0]));
    const up = rows.filter((r) => r[4] > 0).length; const dn = rows.filter((r) => r[4] < 0).length; const tov = rows.reduce((a, r) => a + (Number(r[11]) || 0), 0);
    const SNAP = { TASI: [10444.89, -0.92], NOMUC: [21638.03, -0.67] };
    const cell = (k) => { const x = IX[k] || {}; let v = Number(x.ltp); let c = Number(x.pctChg);
      if (!v) { const q = (watch().quotes() || []).find((r) => r && r[0] === k); if (q && Number(q[3])) { v = Number(q[3]); c = Number(q[4]); } else { v = SNAP[k][0]; c = SNAP[k][1]; } } return '<span class="sx-tb-c" data-ix="' + k + '"><b>' + k + '</b> <span class="sx-num">' + (v ? f.num(v) : '—') + '</span> <span class="sx-num ' + (c > 0 ? 'sx-up' : c < 0 ? 'sx-dn' : '') + '">' + (v ? f.pct(c) : '') + '</span></span>'; };
    tb.innerHTML = cell('TASI') + cell('NOMUC') + '<span class="sx-tb-c"><span class="sx-up">▲ ' + up + '</span> <span class="sx-dn">▼ ' + dn + '</span></span><span class="sx-tb-c">' + T('Turnover') + ' <span class="sx-num">' + f.big(tov) + '</span></span>';
  }
  setInterval(paintBar, 2000); STS.on('view', () => setTimeout(paintBar, 30)); STS.ready(paintBar);
  STS.i18n.add({ Turnover: 'القيمة' });

  // ---------------- watch list beside Pro Chart ----------------
  let wl = null; let wlOpen = !!(STS.store.get('sts.ui', {}) || {}).chartWatch; let wlSrc = 'my';
  function paintWL() {
    if (STS.view() !== 'chart') { if (wl) { wl.style.display = 'none'; } if (wlBtn) { wlBtn.style.display = 'none'; } return; }
    const h = document.querySelector('#app [data-pc-chart]'); if (!h) { return; } const r = h.getBoundingClientRect();
    if (!wlBtn || !wlBtn.isConnected) { wlBtn = el('button', { type: 'button', class: 'sx-wl-btn', title: T('Watch list') }); (STS.panelHost ? STS.panelHost() : STS.layer()).appendChild(wlBtn); wlBtn.onclick = () => { wlOpen = !wlOpen; const ui = STS.store.get('sts.ui', {}) || {}; ui.chartWatch = wlOpen; STS.store.set('sts.ui', ui); paintWL(); }; }
    wlBtn.style.display = ''; wlBtn.textContent = (wlOpen ? '▸ ' : '◂ ') + T('Watch list'); const zq = (STS.panelArea ? STS.panelArea().z : 1) || 1; wlBtn.style.left = ((r.right + 6) / zq) + 'px'; wlBtn.style.top = ((r.top + 2) / zq) + 'px';
    if (!wlOpen) { if (wl) { wl.style.display = 'none'; } return; }
    if (!wl || !wl.isConnected) { wl = el('div', { class: 'sx-wl' }); (STS.panelHost ? STS.panelHost() : STS.layer()).appendChild(wl); }
    wl.style.display = ''; Object.assign(wl.style, { left: ((r.right + 2) / zq) + 'px', top: ((r.top + 26 * zq) / zq) + 'px', height: Math.max(200, (r.height - 30 * zq) / zq) + 'px' });
    const w = watch(); const st = w.state || {}; const all = w.quotes() || []; const by = {}; all.forEach((q) => { by[q[0]] = q; });
    const P = w.__mwPrefs ? w.__mwPrefs() : {}; const lists = (P.lists || []);
    const syms = wlSrc === 'my' ? (st.pins || []) : wlSrc === 'all' ? all.filter((q) => !/^(TASI|NOMUC)/.test(q[0])).map((q) => q[0]) : ((lists.find((L) => 'L:' + L.id === wlSrc) || {}).syms || []);
    const cur = String(window.__stsChartSym || '').toUpperCase();
    const sel = el('select', { class: 'sx-select sx-sm' }, [['my', T('My Watch')], ['all', T('Market Watch')]].concat(lists.map((L) => ['L:' + L.id, L.name])).map((o) => el('option', { value: o[0], text: o[1] }))); sel.value = wlSrc; sel.onchange = () => { wlSrc = sel.value; paintWL(); };
    const box = el('div', { class: 'sx-wl-rows' });
    syms.map((s) => by[s]).filter(Boolean).forEach((q) => { const row = el('div', { class: 'sx-wl-row' + (q[0] === cur ? ' on' : '') }, [el('b', { class: 'sx-num', text: q[0] }), el('span', { text: STS.names ? STS.names.short(q[0], q[1]) : q[1] }), el('span', { class: 'sx-num r', text: f.num(q[3]) }), el('span', { class: 'sx-num r ' + (q[4] > 0 ? 'sx-up' : q[4] < 0 ? 'sx-dn' : ''), text: f.pct(q[4]) })]); row.onclick = () => { window.__stsChartSym = q[0]; STS.link.set('all', q[0], 'chart-watch'); if (window.__stsChartSeries && window.__stsChartSeries.clear) { window.__stsChartSeries.clear(); } const c = VW.chart.inst; if (c) { c.state.sel = null; c.setState({}); } paintWL(); }; row.oncontextmenu = (e) => { e.preventDefault(); STS.symMenuFull && STS.symMenuFull(e.clientX, e.clientY, q[0]); }; box.appendChild(row); });
    const keep = wl.querySelector('.sx-wl-rows'); const sc = keep ? keep.scrollTop : 0;
    wl.textContent = ''; wl.appendChild(sel); wl.appendChild(box); box.scrollTop = sc;
  }
  let wlBtn = null; setInterval(paintWL, 1500); STS.on('view', () => setTimeout(paintWL, 60)); window.addEventListener('resize', paintWL);
  STS.chartWatch = paintWL;

  // ---------------- Formula Builder formulas in Pro Chart's list ----------------
  if (VW.formula && VW.formula.cls) {
    const FP = VW.formula.cls.prototype; const ss = FP.setState;
    const sync = (mine) => {
      if (!mine || !VW.chart) { return; } const CP = VW.chart.cls.prototype; const fx = Object.assign({}, CP.fxLoad.call({})); let ch = false;
      Object.keys(mine).forEach((id) => { const m = mine[id]; if (!m || !m.code) { return; } const k = 'fb_' + id; const cur = fx[k]; if (!cur) { fx[k] = { id: k, name: m.name, kind: m.kind || 'Indicator', code: m.code, on: false, at: Date.now(), fb: id }; ch = true; } else if (cur.fb && (cur.code !== m.code || cur.name !== m.name)) { fx[k] = Object.assign({}, cur, { name: m.name, code: m.code }); ch = true; } });
      Object.keys(fx).forEach((k) => { if (fx[k] && fx[k].fb && !mine[fx[k].fb]) { delete fx[k]; ch = true; } });
      if (ch) { CP.fxSave.call({}, fx); }
    };
    FP.setState = function (u) { const r = ss.call(this, u); try { const st = this.state || {}; if (u && (u.mine || u.code != null)) { const mine = Object.assign({}, st.mine || {}); if (st.cur && mine[st.cur] && st.code != null) { mine[st.cur] = Object.assign({}, mine[st.cur], { code: st.code }); } sync(mine); } } catch (e) { /* none */ } return r; };
    STS.ready(() => setTimeout(() => { const fi = VW.formula.inst; if (fi && fi.state && fi.state.mine) { sync(fi.state.mine); } }, 1500));
  }

  STS.actions = STS.actions || {}; Object.assign(STS.actions, { ticks: () => openTicks(), search: () => palette() });
  if (STS.menuAdd) {
    STS.menuAdd('tools', { id: 'tools/ticks', title: 'Tick history', ar: 'سجل التيك', items: [['tools.ticks', 'Tick history (replay, export)…', 'سجل التيك (إعادة، تصدير)…', 'sts:ticks'], ['tools.search', 'Symbol search…', 'البحث عن رمز…', 'sts:search', 'Ctrl+K']] });
  }
  STS.i18n.add({ 'Tick history (replay, export)…': 'سجل التيك (إعادة، تصدير)…', 'Symbol search…': 'البحث عن رمز…', Time: 'الوقت', Symbol: 'الرمز', Price: 'السعر', Quantity: 'الكمية', Value: 'القيمة', Side: 'الجانب', Volume: 'الكمية' });
})();

