
/* STS 2.3 (2.5.0: the tape moves by an animation; 2.5.3: the tape is updated in place and flashes softly) — Smart Ticker: a scrolling ticker tape on every screen, a tape that floats on top of other programs, and the
 *  Tadawul session with a countdown next to the top-panel time.
 *  Tape: TASI / NOMUC levels, the Tadawul session, then the symbols of a chosen source (My Watch, a saved watch list,
 *  most active by turnover, top gainers, top losers, both, or the whole market) with last price and % change; a price
 *  that changes flashes green or red. Hover pauses it. Click a symbol = link it to every linked window (like a click in
 *  Market Watch), double-click = Detail quote, right-click = the usual symbol menu; click TASI / NOMUC = the index screen.
 *  Settings: right-click an empty part of the tape or its ⚙ button, View › Ticker tape, or Settings › Ticker tape.
 *  On top of other programs: a picture-in-picture window (Edge / Chrome 116+), like "Keep on top of other programs" of the
 *  floating windows; it keeps scrolling while the main window is minimised.
 *  Data: the same quotes as Market Watch (DFN stream, or the demo data). Nothing is sent anywhere.
 *  2.5.3: the whole tape used to be rebuilt once a second (the session countdown changes every second), which restarted the flash of every item and
 *  repainted the strip each time. Now the items are built once and only their text changes; the list is repeated enough times to fill a wide window
 *  (no empty stretch at the end of a round); the scroll keeps its place when an item gets wider; a symbol that drops out of the top list is replaced
 *  at the end of the tape instead of the whole list being re-sorted; the flash is a soft tint that fades (Settings › Price flash: off / soft / strong).
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null;
  if (!STS || !VW || !VW.watch || STS.smartTicker) { return; }
  const qs = new URLSearchParams(location.search);
  if (qs.get('embed') === '1' || STS.embedded) { return; }
  const T = (s) => (STS.i18n && STS.i18n.t ? STS.i18n.t(s) : s); const el = STS.el; const f = STS.fmt;
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const watch = () => VW.watch.inst || (VW.watch.inst = new VW.watch.cls());
  const K = 'sts.ticker';
  const DEF = { on: true, src: 'auto', speed: 'normal', idx: true, session: true, max: 40 };
  let S = Object.assign({}, DEF, STS.store.get(K, {}) || {});
  const SPEED = { slow: 35, normal: 65, fast: 110 }; // pixels a second
  const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ord = []; let ordAt = 0; let fixed = false; // the order of the symbols on the tape (see steady)
  function save(p) { S = Object.assign(S, p || {}); if (p && ('src' in p || 'max' in p)) { ord = []; } STS.store.set(K, S); paint(true); }

  STS.i18n.add({
    'Ticker tape': 'شريط الأسعار', 'Ticker tape (show / hide)': 'شريط الأسعار (إظهار / إخفاء)', 'Ticker tape on top of other programs': 'شريط الأسعار فوق البرامج الأخرى',
    'Show on the tape': 'المعروض في الشريط', 'My Watch, else most active': 'قائمتي، وإلا الأكثر نشاطاً', 'Most active (turnover)': 'الأكثر نشاطاً (القيمة)', 'Top gainers': 'الأكثر ارتفاعاً',
    'Top losers': 'الأكثر انخفاضاً', 'Top gainers and losers': 'الأكثر ارتفاعاً وانخفاضاً', 'Whole market': 'السوق كاملاً', 'Saved watch lists': 'قوائم المراقبة المحفوظة',
    'Speed': 'السرعة', 'Slow': 'بطيء', 'Normal': 'عادي', 'Fast': 'سريع', 'Index levels (TASI, NOMUC)': 'مستويات المؤشرات (تاسي، نمو حد)', 'Market session and countdown': 'جلسة السوق والعد التنازلي',
    'Keep on top of other programs': 'إبقاء فوق البرامج الأخرى', 'Hide ticker tape': 'إخفاء شريط الأسعار', 'Show ticker tape': 'إظهار شريط الأسعار', 'Ticker tape settings': 'إعدادات شريط الأسعار',
    'Tadawul': 'تداول', 'Market open': 'السوق مفتوح', 'Pre-open': 'ما قبل الافتتاح', 'Closing auction': 'مزاد الإغلاق', 'Trade at last': 'التداول بسعر الإغلاق', 'Market closed': 'السوق مغلق',
    'closes in': 'يغلق بعد', 'opens in': 'يفتح بعد', 'No symbols to show yet: add symbols to My Watch or pick another list (right-click here).': 'لا توجد رموز بعد: أضف رموزاً إلى قائمتي أو اختر قائمة أخرى (انقر بزر الفأرة الأيمن هنا).',
    'Keeping the tape on top of other programs needs Microsoft Edge or Google Chrome 116 or later.': 'إبقاء الشريط فوق البرامج الأخرى يتطلب مايكروسوفت إيدج أو جوجل كروم 116 أو أحدث.',
    'Click: link the symbol · double-click: Detail quote · right-click: menu': 'نقرة: ربط الرمز · نقرتان: عرض السعر التفصيلي · زر أيمن: القائمة',
    'Saudi Exchange main market, Riyadh time, Sunday to Thursday: opening auction 09:30–10:00, continuous trading 10:00–15:00, closing auction 15:00–15:10, trade at last 15:10–15:20. Public holidays are not included.':
      'السوق الرئيسية في تداول السعودية، بتوقيت الرياض، من الأحد إلى الخميس: مزاد الافتتاح 09:30–10:00، التداول المستمر 10:00–15:00، مزاد الإغلاق 15:00–15:10، التداول بسعر الإغلاق 15:10–15:20. العطل الرسمية غير محسوبة.',
    'Price flash': 'وميض الأسعار', 'Flash: off': 'الوميض: إيقاف', 'Flash: soft (light tint, default)': 'الوميض: هادئ (تظليل خفيف، الافتراضي)', 'Flash: strong (solid colour)': 'الوميض: قوي (لون ممتلئ)',
    'A price that changes flashes green (up) or red (down): on the ticker tape, the TASI / NOMUC cards, the TASI bar and Market Watch.': 'السعر الذي يتغير يومض بالأخضر (ارتفاع) أو بالأحمر (انخفاض): في شريط الأسعار وبطاقتي تاسي ونمو حد وشريط تاسي ومراقبة السوق.',
  });

  // ---------------- Tadawul session (Riyadh = UTC+3, no daylight saving) ----------------
  const SESS = [[570, 600, 'Pre-open', 'aux'], [600, 900, 'Market open', 'open'], [900, 910, 'Closing auction', 'aux'], [910, 920, 'Trade at last', 'aux']];
  function session() {
    const d = new Date(Date.now() + 3 * 3600000); const wd = d.getUTCDay(); const now = d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds();
    if (wd <= 4) {
      for (const s of SESS) {
        if (now >= s[0] * 60 && now < s[1] * 60) {
          if (s[3] === 'open') { return { label: s[2], cls: 'open', to: 'closes in', left: 900 * 60 - now }; }
          return { label: s[2], cls: 'aux', to: now < 600 * 60 ? 'opens in' : '', left: now < 600 * 60 ? 600 * 60 - now : 0 };
        }
      }
    }
    for (let k = 0; k < 8; k++) { if ((wd + k) % 7 <= 4) { const t = k * 86400 + 600 * 60 - now; if (t > 0) { return { label: 'Market closed', cls: 'closed', to: 'opens in', left: t }; } } }
    return { label: 'Market closed', cls: 'closed', to: '', left: 0 };
  }
  const cd = (s) => { if (s >= 86400) { return Math.floor(s / 86400) + 'd ' + Math.floor(s % 86400 / 3600) + 'h'; } const h = Math.floor(s / 3600); const m = Math.floor(s % 3600 / 60); const x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0'); };
  const sesText = (s) => T(s.label) + (s.to && s.left > 0 ? ' · ' + T(s.to) + ' ' + cd(s.left) : '');
  const SES_TIP = 'Saudi Exchange main market, Riyadh time, Sunday to Thursday: opening auction 09:30–10:00, continuous trading 10:00–15:00, closing auction 15:00–15:10, trade at last 15:10–15:20. Public holidays are not included.';

  // the session next to the top-panel time (beside the XL badge)
  // 2.5.3: the chip is part of the header's own template now (the header builds it from chipInfo). A chip added to the header by this script was taken out by every
  // redraw of the header and put back by the next second's timer, so the time, the XL badge and the buttons beside them jumped about 260 px left and right every
  // second. This only keeps its text, colour and tip current between two redraws.
  function chipInfo() { const s = session(); return { on: !!S.session, txt: T('Tadawul') + ' · ' + sesText(s), cls: s.cls, tip: T(SES_TIP) }; }
  function chip() {
    const c = chipInfo();
    document.querySelectorAll('button.sts-ses').forEach((b) => {
      if (b.textContent !== c.txt) { b.textContent = c.txt; }
      if (b.getAttribute('data-s') !== c.cls) { b.setAttribute('data-s', c.cls); }
      if (b.title !== c.tip) { b.title = c.tip; }
      const d = c.on ? 'inline-flex' : 'none'; if (b.style.display !== d) { b.style.display = d; }
    });
  }

  // ---------------- what the tape shows ----------------
  function lists() { try { const w = watch(); const P = w.__mwPrefs ? w.__mwPrefs() : {}; return Array.isArray(P.lists) ? P.lists : []; } catch (e) { return []; } }
  function quotes() { try { return (watch().quotes() || []).filter((q) => q && q[0]); } catch (e) { return []; } }
  function pick(all) {
    const w = watch(); const st = w.state || {}; const eq = all.filter((q) => !/^(TASI|NOMUC)/.test(q[0]));
    const by = {}; eq.forEach((q) => { by[q[0]] = q; }); const n = (v) => Number(v) || 0; const max = Math.max(5, Number(S.max) || 40);
    const top = (fn, k) => eq.slice().sort(fn).slice(0, k);
    let src = S.src; fixed = false;
    if (src === 'auto') { src = (st.pins || []).some((s) => by[s]) ? 'my' : 'active'; }
    if (src === 'my') { fixed = true; return (st.pins || []).map((s) => by[s]).filter(Boolean); }
    if (src === 'active') { return top((a, b) => n(b[11]) - n(a[11]), max); }
    if (src === 'gainers') { return top((a, b) => n(b[4]) - n(a[4]), 15).filter((q) => n(q[4]) > 0); }
    if (src === 'losers') { return top((a, b) => n(a[4]) - n(b[4]), 15).filter((q) => n(q[4]) < 0); }
    if (src === 'movers') { return top((a, b) => n(b[4]) - n(a[4]), 10).filter((q) => n(q[4]) > 0).concat(top((a, b) => n(a[4]) - n(b[4]), 10).filter((q) => n(q[4]) < 0)); }
    if (src === 'all') { return eq.slice(0, 400); }
    if (/^L:/.test(src)) { fixed = true; const L = lists().find((x) => 'L:' + x.id === src); return ((L && L.syms) || []).map((s) => by[s]).filter(Boolean); }
    return [];
  }
  // 2.5.3: a ranked list (most active, gainers, losers) is not re-sorted every second: the symbols already on the tape keep their place, one that drops out is
  // removed, a new one is added at the end; the full ranking is applied again every 5 minutes. (Re-sorting every second moved items about and rebuilt the strip.)
  function steady(rows) {
    if (fixed) { ord = []; return rows; }
    const now = Date.now(); if (now - ordAt > 300000) { ord = []; ordAt = now; }
    const by = new Map(); rows.forEach((q) => { by.set(q[0], q); });
    const keep = ord.filter((s) => by.has(s)); const have = new Set(keep);
    rows.forEach((q) => { if (!have.has(q[0])) { keep.push(q[0]); } });
    ord = keep; return keep.map((s) => by.get(s));
  }
  function idx(all, k) {
    const x = ((window.__stsFeed || {}).idx || {})[k] || {}; let v = Number(x.ltp); let c = Number(x.pctChg);
    if (!v) { const q = all.find((r) => r[0] === k); if (q && Number(q[3])) { v = Number(q[3]); c = Number(q[4]); } }
    return v ? { v, c: isFinite(c) ? c : 0 } : null;
  }
  function chg(c) { return c > 0 ? ['u', '▲'] : c < 0 ? ['d', '▼'] : ['z', '■']; }
  // the data of this second: a list of items {k (key), …}. The page is built from it only when the list of keys changes; otherwise the text is patched in place.
  function items() {
    const all = quotes(); const out = [];
    if (S.session) { const s = session(); out.push({ k: 'ses', cls: 'ses ' + s.cls, a: T('Tadawul'), t: sesText(s), tip: T(SES_TIP) }); }
    if (S.idx) {
      ['TASI', 'NOMUC'].forEach((k) => { const x = idx(all, k); if (!x) { return; } const c = chg(x.c); out.push({ k: 'ix:' + k, cls: 'ix', ix: k, a: k, p: f.num(x.v), v: x.v, cc: c[0], ct: c[1] + ' ' + f.pct(x.c) }); });
    }
    const rows = steady(pick(all));
    rows.forEach((q) => {
      const sym = q[0]; const name = STS.names ? STS.names.short(sym, q[1]) : q[1]; const p = Number(q[3]); const pc = Number(q[4]) || 0; const c = chg(pc);
      out.push({ k: sym, cls: '', sym, a: sym, nm: name && name !== sym ? String(name) : '', p: p ? f.num(p) : '—', v: p, cc: c[0], ct: c[1] + ' ' + f.pct(pc) });
    });
    if (!rows.length) { out.push({ k: '-', cls: 'ses', none: true, t: T('No symbols to show yet: add symbols to My Watch or pick another list (right-click here).') }); }
    return out;
  }
  const sigOf = (it) => it.k + (it.nm ? '~' + it.nm : '') + (it.k === 'ses' ? '~' + it.a : '') + (it.none ? '~' + it.t : '');
  const valOf = (it) => ({ p: it.p, v: it.v, ct: it.ct, cc: it.cc, t: it.t, cls: it.cls });
  function itemHTML(it) {
    const at = ' data-k="' + esc(it.k) + '"' + (it.ix ? ' data-ix="' + esc(it.ix) + '"' : '') + (it.sym ? ' data-sym="' + esc(it.sym) + '"' : '');
    if (it.none) { return '<span class="sts-ti ses"' + at + '><em>' + esc(it.t) + '</em></span>'; }
    if (it.k === 'ses') { return '<span class="sts-ti ' + it.cls + '"' + at + ' title="' + esc(it.tip) + '"><b>' + esc(it.a) + '</b><em>' + esc(it.t) + '</em></span>'; }
    return '<span class="sts-ti' + (it.cls ? ' ' + it.cls : '') + '"' + at + '><b>' + esc(it.a) + '</b>' + (it.nm ? '<i>' + esc(it.nm) + '</i>' : '') + '<span class="p">' + esc(it.p) + '</span><span class="' + it.cc + '">' + esc(it.ct) + '</span></span>';
  }

  // ---------------- the tape (main window and the window on top) ----------------
  // a host = the main tape or the one in the window on top: {bar, track, win, hover, sig (keys of the built items), list, rows (key → its elements), vals (key → what is shown),
  //   half (width of the first half of the track), k (copies of the list in a half), cw (width of the bar), dur / anim (the scroll), wdirty (a text got longer / shorter)}
  const newHost = (bar, track, win) => ({ bar, track, win: win || null, hover: false, sig: '', list: null, rows: new Map(), vals: new Map(), half: 0, k: 1, cw: 0, dur: 0, anim: null, wdirty: false });
  const main = newHost(null, null, null);
  let pip = null;
  const width = (h) => (h.bar && h.bar.clientWidth) || (h.win && !h.win.closed && h.win.innerWidth) || 0;
  // 2.5.0: the tape is moved by an animation run by the browser's compositor, not by a script on every frame (that kept the whole window repainting 60 times a second).
  // 2.5.3: it is a Web Animation created once; when the track gets longer or shorter the animation keeps its place (it used to jump when its length was reset).
  function motion(h) {
    if (!h || !h.track) { return; }
    const sp = SPEED[S.speed] || SPEED.normal; const d = h.half > 0 && !RM ? Math.max(4000, Math.round(h.half / sp * 100) * 10) : 0;
    if (!d) { if (h.anim) { try { h.anim.cancel(); } catch (e) { /* gone */ } h.anim = null; } h.dur = 0; return; }
    if (h.anim && h.dur === d) { return; }
    try {
      if (!h.anim) {
        h.anim = h.track.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: d, iterations: Infinity, easing: 'linear' });
        if (h.hover) { h.anim.pause(); }
      } else {
        const t = (Number(h.anim.currentTime) || 0) % (h.dur || d); h.anim.currentTime = t; h.anim.effect.updateTiming({ duration: d });
      }
      h.dur = d;
    } catch (e) { h.anim = null; h.dur = 0; }
  }
  const offset = (h) => (h.anim && h.dur ? ((Number(h.anim.currentTime) || 0) % h.dur) / h.dur * h.half : 0);
  function wire(h, inPip) {
    const b = h.bar;
    b.addEventListener('mouseenter', () => { h.hover = true; b.classList.add('hov'); if (h.anim) { try { h.anim.pause(); } catch (e) { /* gone */ } } });
    b.addEventListener('mouseleave', () => { h.hover = false; b.classList.remove('hov'); if (h.anim) { try { h.anim.play(); } catch (e) { /* gone */ } } paint(); });
    b.addEventListener('click', (e) => {
      const ix = e.target.closest('[data-ix]'); if (ix && STS.screens && STS.screens.openIndex) { STS.screens.openIndex(ix.getAttribute('data-ix')); return; }
      const it = e.target.closest('[data-sym]'); if (it && STS.link) { STS.link.set('all', it.getAttribute('data-sym'), 'ticker'); }
    });
    b.addEventListener('dblclick', (e) => {
      const it = e.target.closest('[data-sym]'); if (!it) { return; }
      if (inPip) { try { window.focus(); } catch (x) { /* ignore */ } }
      if (STS.popWin) { STS.popWin('dq', it.getAttribute('data-sym')); }
    });
    b.addEventListener('contextmenu', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (inPip) { return; }
      const it = e.target.closest('[data-sym]');
      if (it && (STS.symMenuFull || STS.symMenu)) { (STS.symMenuFull || STS.symMenu)(e.clientX, e.clientY, it.getAttribute('data-sym')); return; }
      menu(e.clientX, e.clientY);
    });
  }
  function ensureBar() {
    if (main.bar && main.bar.isConnected) { return; }
    if (main.anim) { try { main.anim.cancel(); } catch (e) { /* gone */ } }
    main.bar = el('div', { class: 'sts-tape', dir: 'ltr', role: 'marquee', 'aria-label': T('Ticker tape'), title: T('Click: link the symbol · double-click: Detail quote · right-click: menu') });
    main.track = el('div', { class: 'sts-tape-track' }); main.bar.appendChild(main.track);
    const ctl = el('div', { class: 'sts-tape-ctl' });
    if (window.documentPictureInPicture) { ctl.appendChild(el('button', { type: 'button', text: '⇱', title: T('Keep on top of other programs'), 'aria-label': T('Keep on top of other programs'), on: { click: (e) => { e.stopPropagation(); float(); } } })); }
    ctl.appendChild(el('button', { type: 'button', text: '⚙', title: T('Ticker tape settings'), 'aria-label': T('Ticker tape settings'), on: { click: (e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); menu(r.left, r.bottom + 2); } } }));
    main.bar.appendChild(ctl);
    main.anim = null; main.dur = 0; main.sig = ''; main.rows = new Map(); main.vals = new Map(); main.half = 0; main.k = 1; main.hover = false;
    STS.layer().appendChild(main.bar); wire(main, false);
  }
  function position() {
    const lay = document.getElementById('sts-layer'); const zl = Number(lay && lay.style ? lay.style.zoom : 1) || 1;
    const nav = document.getElementById('nav'); const top = nav ? nav.getBoundingClientRect().bottom : 36;
    const tb = document.documentElement.classList.contains('sx-has-tasibar') ? 24 : 0;
    const v = (top / zl + tb) + 'px'; if (main.bar.style.top !== v) { main.bar.style.top = v; }
  }
  // the elements of every item (one per copy) with their place in the track, so a flash only starts on the copies that can be seen
  function refs(h) {
    h.rows = new Map();
    h.track.querySelectorAll('.sts-ti').forEach((e) => {
      const k = e.getAttribute('data-k'); let a = h.rows.get(k); if (!a) { a = []; h.rows.set(k, a); }
      const p = e.querySelector('.p'); a.push({ e, p, c: p ? e.lastElementChild : null, m: e.querySelector('em'), l: e.offsetLeft, w: e.offsetWidth });
    });
  }
  // the items are built (once): the list is repeated until one half of the track is as wide as the bar, so no part of the bar is empty at any time of a round
  function rebuild(h, list, sig) {
    if (!h || !h.track) { return; }
    const seg = list.map(itemHTML).join('');
    h.track.innerHTML = seg + seg; h.k = 1;
    let half = h.track.scrollWidth / 2; const cw = width(h);
    if (half > 0 && cw > half) { h.k = Math.min(40, Math.ceil((cw + 4) / half)); h.track.innerHTML = seg.repeat(2 * h.k); half = h.track.scrollWidth / 2; }
    h.half = half; h.cw = cw; h.sig = sig; h.list = list; h.wdirty = false;
    h.vals = new Map(); list.forEach((it) => { h.vals.set(it.k, valOf(it)); });
    refs(h); motion(h);
  }
  // a text got longer or shorter, or the bar changed its width: measure again (and repeat the list more often if the bar is now wider than one half)
  function remeasure(h) {
    if (!h || !h.track) { return; }
    const half = h.track.scrollWidth / 2; const cw = width(h); h.wdirty = false; h.cw = cw;
    if (!(half > 0)) { h.half = 0; motion(h); return; }
    if (cw > half && h.k < 40 && h.list) { rebuild(h, h.list, h.sig); return; }
    h.half = half; refs(h); motion(h);
  }
  function setT(n, t) { const c = n.firstChild; if (c && c.nodeType === 3) { if (c.nodeValue !== t) { c.nodeValue = t; } } else { n.textContent = t; } }
  function flashRows(h, rs, up) {
    if (!STS.flashEl) { return; }
    const off = offset(h); const lo = off - 30; const hi = off + (h.cw || 3000) + 30;
    for (let i = 0; i < rs.length; i++) { const r = rs[i]; if (r.l + r.w >= lo && r.l <= hi) { STS.flashEl(r.e, up, 'tape'); } }
  }
  // 2.5.3: only the text that changed is written (price, change, countdown), in every copy of the item; a price that changed flashes, on the copies that can be seen
  function patch(h, list) {
    for (let i = 0; i < list.length; i++) {
      const it = list[i]; const rs = h.rows.get(it.k); if (!rs) { continue; }
      const pv = h.vals.get(it.k) || {};
      if (it.k === 'ses' || it.none) {
        if (pv.t !== it.t) { rs.forEach((r) => { if (r.m) { setT(r.m, it.t); } }); if (!pv.t || pv.t.length !== it.t.length) { h.wdirty = true; } }
        if (pv.cls !== it.cls) { rs.forEach((r) => { r.e.className = 'sts-ti ' + it.cls; }); }
      } else {
        if (pv.p !== it.p) { rs.forEach((r) => { if (r.p) { setT(r.p, it.p); } }); if (!pv.p || pv.p.length !== it.p.length) { h.wdirty = true; } }
        if (pv.ct !== it.ct || pv.cc !== it.cc) {
          rs.forEach((r) => { if (r.c) { setT(r.c, it.ct); if (r.c.className !== it.cc) { r.c.className = it.cc; } } });
          if (!pv.ct || pv.ct.length !== it.ct.length) { h.wdirty = true; }
        }
        if (pv.v && it.v && pv.v !== it.v) { flashRows(h, rs, it.v > pv.v); }
      }
      h.vals.set(it.k, valOf(it));
    }
  }
  function show(h, list, sig, force) {
    if (!h || !h.track) { return; }
    const cw = width(h); // read before anything is written
    if (h.sig === sig && h.rows.size) {
      patch(h, list); h.list = list;
      if (h.wdirty || force || !(h.half > 0) || cw !== h.cw) { remeasure(h); }
      return;
    }
    if (h.hover && !force && h.sig) { return; } // a new list of items waits until the pointer has left the tape
    rebuild(h, list, sig);
  }
  function paint(force) {
    const on = !!S.on && !(STS.detach && STS.detach.solo);
    document.documentElement.classList.toggle('sts-has-tape', on);
    if (on) { ensureBar(); position(); main.bar.style.display = ''; } else if (main.bar) { main.bar.style.display = 'none'; }
    if (pip && pip.win && pip.win.closed) { pip = null; }
    if (!on && !pip) { return; }
    const list = items(); const sig = list.map(sigOf).join('|');
    if (on) { show(main, list, sig, force); }
    if (pip) { show(pip, list, sig, force); }
  }

  // ---------------- on top of other programs ----------------
  async function float() {
    if (!window.documentPictureInPicture) { STS.toast(T('Keeping the tape on top of other programs needs Microsoft Edge or Google Chrome 116 or later.'), 'error'); return; }
    if (pip && pip.win && !pip.win.closed) { try { pip.win.focus(); } catch (e) { /* ignore */ } return; }
    let w = null;
    try { w = await window.documentPictureInPicture.requestWindow({ width: Math.min(1400, Math.round((screen.availWidth || 1200) * 0.7)), height: 48 }); } catch (e) { STS.toast(String(e.message || e), 'error'); return; }
    const d = w.document; d.title = T('Ticker tape') + ' · Smart Trade Station';
    document.querySelectorAll('link[rel=stylesheet]').forEach((s) => { if (/fonts\.googleapis/.test(s.href)) { d.head.appendChild(s.cloneNode(true)); } });
    const st = d.createElement('style'); st.textContent = CSS; d.head.appendChild(st);
    d.body.className = 'sts-pip';
    const bar = d.createElement('div'); bar.className = 'sts-tape sts-tape-pip'; bar.dir = 'ltr'; bar.title = T('Click: link the symbol · double-click: Detail quote · right-click: menu');
    const tr = d.createElement('div'); tr.className = 'sts-tape-track'; bar.appendChild(tr); d.body.appendChild(bar);
    const h = newHost(bar, tr, w); pip = h;
    wire(h, true);
    w.addEventListener('pagehide', () => { if (h.anim) { try { h.anim.cancel(); } catch (e) { /* gone */ } } if (pip === h) { pip = null; } });
    paint(true);
  }

  // ---------------- settings ----------------
  function srcOpts() {
    return [['auto', 'My Watch, else most active'], ['my', 'My Watch'], ['active', 'Most active (turnover)'], ['gainers', 'Top gainers'], ['losers', 'Top losers'], ['movers', 'Top gainers and losers'], ['all', 'Whole market']]
      .map((o) => [o[0], T(o[1])]).concat(lists().map((L) => ['L:' + L.id, String(L.name || L.id)]));
  }
  const SPD = [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']];
  const FLS = [['off', 'Flash: off'], ['soft', 'Flash: soft (light tint, default)'], ['strong', 'Flash: strong (solid colour)']];
  const flashNow = () => (STS.flashCfg ? STS.flashCfg().mode : 'soft');
  function menu(x, y) {
    if (!STS.menu) { return; }
    STS.menu(x, y, [{ header: T('Ticker tape') },
      { label: T('Show on the tape'), items: srcOpts().map((o) => ({ label: o[1], checked: S.src === o[0], run: () => save({ src: o[0] }) })) },
      { label: T('Speed'), items: SPD.map((o) => ({ label: T(o[1]), checked: S.speed === o[0], run: () => save({ speed: o[0] }) })) },
      { label: T('Price flash'), hidden: !STS.flashMode, items: FLS.map((o) => ({ label: T(o[1]), checked: flashNow() === o[0], run: () => { STS.flashMode(o[0]); } })) },
      { label: T('Index levels (TASI, NOMUC)'), checked: !!S.idx, run: () => save({ idx: !S.idx }) },
      { label: T('Market session and countdown'), checked: !!S.session, run: () => { save({ session: !S.session }); chip(); } },
      '-', { label: T('Keep on top of other programs'), icon: '⇱', hidden: !window.documentPictureInPicture, run: () => float() },
      { label: T('Hide ticker tape'), run: () => save({ on: false }) }]);
  }
  if (STS.settingsSections && STS.settingsSections.add) {
    STS.settingsSections.add({ id: 'ticker', title: 'Ticker tape', order: 62, keywords: 'ticker tape marquee scrolling strip session countdown on top', render(box) {
      const row = (label, ctrl) => el('label', { style: 'display:flex;align-items:center;gap:10px;margin:6px 0' }, [el('span', { style: 'min-width:220px', text: label }), ctrl]);
      const chk = (k, after) => { const c = el('input', { type: 'checkbox' }); c.checked = !!S[k]; c.onchange = () => { const p = {}; p[k] = c.checked; save(p); if (after) { after(); } }; return c; };
      const sel = (opts, k) => { const s = el('select', { class: 'sx-select' }, opts.map((o) => el('option', { value: o[0], text: o[1] }))); s.value = S[k]; s.onchange = () => { const p = {}; p[k] = s.value; save(p); }; return s; };
      box.appendChild(row(T('Show ticker tape'), chk('on')));
      box.appendChild(row(T('Show on the tape'), sel(srcOpts(), 'src')));
      box.appendChild(row(T('Speed'), sel(SPD.map((o) => [o[0], T(o[1])]), 'speed')));
      box.appendChild(row(T('Index levels (TASI, NOMUC)'), chk('idx')));
      box.appendChild(row(T('Market session and countdown'), chk('session', chip)));
      if (window.documentPictureInPicture) { box.appendChild(el('button', { type: 'button', class: 'sx-btn', text: '⇱ ' + T('Keep on top of other programs'), on: { click: () => float() } })); }
    } });
    // 2.5.3: one switch for every price flash of the app (tape, TASI / NOMUC cards, TASI bar, Market Watch)
    STS.settingsSections.add({ id: 'flash', title: 'Price flash', order: 61, keywords: 'price flash blink change colour tint green red index tape market watch off soft strong', render(box) {
      const s = el('select', { class: 'sx-select' }, FLS.map((o) => el('option', { value: o[0], text: T(o[1]) }))); s.value = flashNow(); s.onchange = () => { if (STS.flashMode) { STS.flashMode(s.value); } };
      box.appendChild(el('label', { style: 'display:flex;align-items:center;gap:10px;margin:6px 0' }, [el('span', { style: 'min-width:220px', text: T('Price flash') }), s]));
      box.appendChild(el('div', { style: 'margin:8px 0;opacity:.75;font-size:12px;max-width:520px', text: T('A price that changes flashes green (up) or red (down): on the ticker tape, the TASI / NOMUC cards, the TASI bar and Market Watch.') }));
    } });
  }
  STS.actions = STS.actions || {};
  STS.actions['ticker:toggle'] = () => { save({ on: !S.on }); };
  STS.actions['ticker:float'] = () => { float(); };
  if (STS.menuAdd) {
    STS.menuAdd('view', { id: 'view/ticker', title: 'Ticker tape', ar: 'شريط الأسعار', items: [
      ['view.ticker', 'Ticker tape (show / hide)', 'شريط الأسعار (إظهار / إخفاء)', 'sts:ticker:toggle'],
      ['view.ticker-top', 'Ticker tape on top of other programs', 'شريط الأسعار فوق البرامج الأخرى', 'sts:ticker:float']] });
  }

  // ---------------- styles ----------------
  // 2.5.3: contain:layout paint — a change inside the tape can no longer make the rest of the page lay out or repaint; the scroll is a Web Animation (see motion)
  const CSS = [
    '.sts-tape{pointer-events:auto;position:fixed;left:0;right:0;height:28px;display:flex;align-items:center;overflow:hidden;contain:layout paint;background:#0b1118;border-bottom:1px solid #1e2a38;z-index:1;font:600 13px "IBM Plex Mono",ui-monospace,Consolas,monospace;color:#d7e0ea;user-select:none;font-variant-numeric:tabular-nums}',
    '.sts-tape::before{content:"";position:absolute;inset:0;background:radial-gradient(rgba(255,255,255,.05) 1px,transparent 1.2px) 0 0/4px 4px;pointer-events:none}',
    '.sts-tape-track{display:flex;flex:none;width:max-content;will-change:transform}',
    '.sts-ti{display:inline-flex;flex:none;align-items:baseline;gap:6px;padding:3px 14px;white-space:nowrap;border-right:1px solid #1e2a38;cursor:pointer}',
    '.sts-ti:hover{background:#16212e}',
    '.sts-ti b{color:#fff;font-weight:700}.sts-ti.ix b{color:#7fb0ff}',
    '.sts-ti i{font:500 12px "IBM Plex Sans","IBM Plex Sans Arabic","Segoe UI",sans-serif;color:#8a9bb0;font-style:normal}',
    '.sts-ti .p{color:#eef2f6}.sts-ti .u{color:#22c58b}.sts-ti .d{color:#f0506e}.sts-ti .z{color:#8a9bb0}',
    '.sts-ti.ses{cursor:help;font-family:"IBM Plex Sans","IBM Plex Sans Arabic","Segoe UI",sans-serif}.sts-ti.ses em{font-style:normal;color:#8a9bb0}',
    '.sts-ti.ses.open em{color:#22c58b}.sts-ti.ses.aux em{color:#f5b301}',
    '.sts-tape-ctl{position:absolute;right:0;top:0;bottom:0;display:flex;align-items:center;gap:3px;padding:0 5px 0 22px;background:linear-gradient(90deg,rgba(11,17,24,0),#0b1118 18px);z-index:1}',
    '.sts-tape-ctl button{height:22px;min-width:26px;padding:0 6px;border:1px solid #243245;border-radius:3px;background:#111a25;color:#c9d4e0;font:600 12px "IBM Plex Sans","Segoe UI",sans-serif;cursor:pointer}',
    '.sts-tape-ctl button:hover{background:#1a2738;color:#fff}.sts-tape-ctl button:focus-visible{outline:2px solid #1463ff;outline-offset:1px}',
    'html.sts-has-tape #app{margin-top:28px}html.sx-has-tasibar.sts-has-tape #app{margin-top:52px}',
    '.sts-ses{display:inline-flex;align-items:center;gap:5px;margin-inline-start:6px;padding:0 7px;height:18px;border:1px solid var(--line3,#3b4c68);border-radius:3px;background:transparent;color:var(--mute,#94a3b8);font:600 11px var(--num,monospace);font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap}',
    '.sts-ses::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:#64748b}.sts-ses[data-s=open]::before{background:var(--up,#16c784)}.sts-ses[data-s=aux]::before{background:#f5b301}',
    'body.sts-pip{margin:0;background:#0b1118;overflow:hidden}.sts-tape.sts-tape-pip{inset:0;height:auto;border:0;font-size:clamp(13px,48vh,22px)}.sts-tape-pip .sts-ti i{font-size:.85em}',
    '@media (prefers-reduced-motion:reduce){.sts-tape{overflow-x:auto}}',
  ].join('\n');
  { const s = document.createElement('style'); s.id = 'sts-ticker-css'; s.textContent = CSS; document.head.appendChild(s); }

  STS.smartTicker = { float, toggle: () => save({ on: !S.on }), settings: () => Object.assign({}, S), session, chipInfo };
  STS.ready(() => { paint(true); chip(); setInterval(() => { paint(); chip(); }, 1000); STS.on('view', () => setTimeout(() => paint(true), 40)); window.addEventListener('resize', () => paint()); });
})();

