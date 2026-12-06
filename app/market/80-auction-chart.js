/* STS 1.9 (update 2026-11-19, owner's list item 9) — Opening / Closing auction: right-click menu and order chart
 * Right-click a symbol on the Auctions screen: Auction order chart, Detail quote, Depth by price, Order book, Time &
 * Sales, Pro Chart, alert, My Watch.
 * Auction order chart: the buy and sell orders of the auction by price — cumulative demand (buy, from the highest price
 * down) and cumulative supply (sell, from the lowest price up) — with the MATCHING POINT where they cross: the expected
 * auction price, the volume that would trade there and the surplus left on one side; bars show the quantity at each
 * price; the table lists every level with the matching level marked. It updates with the book (DFN depth when signed in).
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.auctions || !VW.auctions.cls) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el; const f = STS.fmt;
  STS.i18n.add({
    'Auction order chart': 'مخطط أوامر المزاد', 'Matching point': 'نقطة التطابق', 'Expected price': 'السعر المتوقع', 'Matched volume': 'الكمية المتطابقة', 'Surplus': 'الفائض', 'Buy surplus': 'فائض شراء', 'Sell surplus': 'فائض بيع',
    'Cumulative buy': 'الشراء التراكمي', 'Cumulative sell': 'البيع التراكمي', 'Buy at price': 'شراء عند السعر', 'Sell at price': 'بيع عند السعر', 'Price': 'السعر', 'No crossing yet: the best buy is below the best sell.': 'لا يوجد تقاطع بعد: أفضل طلب شراء أدنى من أفضل عرض بيع.',
    'Opening auction': 'مزاد الافتتاح', 'DFN fields for this symbol': 'حقول DFN لهذا الرمز', 'Auction price from DFN field': 'سعر المزاد من حقل DFN', 'volume field': 'حقل الكمية', 'Sign in to the DFN Client API to see the fields.': 'سجّل الدخول إلى واجهة DFN لعرض الحقول.',
    'DFN has not sent an auction price field for this symbol: the price above is worked out from the order book DFN sends (top levels only), so it can differ from PRO 12.': 'لم ترسل DFN حقلاً لسعر المزاد لهذا الرمز: السعر أعلاه محسوب من دفتر الأوامر الذي ترسله DFN (أفضل المستويات فقط)، لذا قد يختلف عن PRO 12.', 'Closing auction': 'مزاد الإغلاق', 'Market orders': 'أوامر السوق', 'Book': 'الدفتر', 'Sample order book (connect DFN for the real book)': 'دفتر أوامر تجريبي (اتصل بـ DFN للدفتر الحقيقي)', 'Real DFN book': 'دفتر DFN الحقيقي',
  });
  const A = () => VW.auctions.inst || null;
  function compute(sym) {
    const a = A(); if (!a) { return null; } const st = a.state || {}; const phase = st.phase || 'open'; const step = st.step || 0;
    const r = (a.quotes() || []).find((q) => String(q[0]) === String(sym)); if (!r) { return null; }
    const ref = phase === 'open' ? r[16] : (r[3] || r[16]); const pc = r[16] || ref; const band = STS.tdwl && STS.tdwl.market(r) === 'nomu' ? 0.3 : 0.1;
    const ob = a.book(r, phase, step); const u = a.uncross(ob, ref || 1, pc ? { lo: pc * (1 - band), hi: pc * (1 + band) } : null);
    return { r, phase, ob, u, ref, pc, src: (a.__bookSrc || {})[r[0]] || 'sample' };
  }
  function draw(cv, D) {
    const dpr = window.devicePixelRatio || 1; const W = cv.clientWidth || 700; const H = cv.clientHeight || 300; cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, W, H);
    const cs = getComputedStyle(cv); const up = cs.getPropertyValue('--up').trim() || '#12A150'; const dn = cs.getPropertyValue('--dn').trim() || '#E5484D'; const mute = cs.getPropertyValue('--mute').trim() || '#888'; const line = cs.getPropertyValue('--line').trim() || '#ddd'; const acc = cs.getPropertyValue('--acc').trim() || '#1463FF'; const ink = cs.getPropertyValue('--ink').trim() || '#111';
    const L = D.u.levels || []; if (!L.length) { g.fillStyle = mute; g.font = '12px sans-serif'; g.fillText(T('No data yet'), 12, 20); return; }
    const P = L.map((l) => l.p); const lo = Math.min(...P); const hi = Math.max(...P); const span = hi - lo || 1;
    const maxQ = Math.max(1, ...L.map((l) => Math.max(l.cb, l.cs))); const maxL = Math.max(1, ...L.map((l) => Math.max(l.buy, l.sell)));
    const pl = 56; const pr = 16; const pt = 14; const pb = 30; const w = W - pl - pr; const h = H - pt - pb;
    const x = (p) => pl + ((p - lo) / span) * w; const y = (q) => pt + h - (q / maxQ) * h;
    g.strokeStyle = line; g.lineWidth = 1; g.fillStyle = mute; g.font = '10px IBM Plex Mono, monospace';
    for (let k = 0; k <= 4; k++) { const q = (maxQ * k) / 4; g.beginPath(); g.moveTo(pl, y(q)); g.lineTo(W - pr, y(q)); g.stroke(); g.fillText(f.big(q), 4, y(q) + 3); }
    const step = Math.max(1, Math.ceil(L.length / 8)); L.forEach((l, i) => { if (i % step === 0) { g.fillText(l.p.toFixed(2), x(l.p) - 14, H - 12); } });
    // quantity at each price (bars), cumulative curves (steps)
    const bw = Math.max(2, Math.min(18, (w / L.length) * 0.35));
    L.forEach((l) => { const hb = (l.buy / maxL) * h * 0.35; const hs = (l.sell / maxL) * h * 0.35; g.fillStyle = up + '55'; g.fillRect(x(l.p) - bw, pt + h - hb, bw, hb); g.fillStyle = dn + '55'; g.fillRect(x(l.p), pt + h - hs, bw, hs); });
    const curve = (key, col) => { g.strokeStyle = col; g.lineWidth = 2.2; g.beginPath(); L.forEach((l, i) => { const xx = x(l.p); const yy = y(l[key]); if (!i) { g.moveTo(xx, yy); } else { g.lineTo(xx, y(L[i - 1][key])); g.lineTo(xx, yy); } }); g.stroke(); };
    curve('cb', up); curve('cs', dn);
    if (D.u.cross) {
      const mx = x(D.u.price); const my = y(D.u.vol);
      g.strokeStyle = acc; g.setLineDash([4, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(mx, pt); g.lineTo(mx, pt + h); g.moveTo(pl, my); g.lineTo(W - pr, my); g.stroke(); g.setLineDash([]);
      g.fillStyle = acc; g.beginPath(); g.arc(mx, my, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(mx, my, 2.5, 0, Math.PI * 2); g.fill();
      const lab = T('Matching point') + ' ' + D.u.price.toFixed(2) + ' × ' + f.int(D.u.vol); g.font = '600 12px IBM Plex Sans, sans-serif'; const tw = g.measureText(lab).width;
      const lx = Math.min(W - pr - tw - 10, Math.max(pl, mx + 8)); const ly = Math.max(pt + 14, my - 10); g.fillStyle = cs.getPropertyValue('--panel').trim() || '#fff'; g.fillRect(lx - 4, ly - 13, tw + 8, 18); g.fillStyle = ink; g.fillText(lab, lx, ly);
    }
    g.font = '11px IBM Plex Sans, sans-serif'; g.fillStyle = up; g.fillText('— ' + T('Cumulative buy'), pl + 4, pt + 10); g.fillStyle = dn; g.fillText('— ' + T('Cumulative sell'), pl + 130, pt + 10);
  }
  function openChart(sym) {
    STS.panel({ id: 'auction-chart', title: 'Auction order chart', w: 860, h: 640, sym: sym || STS.link.get('all') || '1120', every: 2000, render(b, ctx) {
      b.textContent = ''; const D = compute(ctx.sym);
      if (!D) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('No data yet') })); return; }
      ctx.setTitle(T('Auction order chart') + ' · ' + T(D.phase === 'open' ? 'Opening auction' : 'Closing auction'));
      const u = D.u; const sur = u.cross ? u.sur : 0;
      b.appendChild(el('div', { class: 'sx-kpis' }, [
        ['Expected price', u.cross ? f.num(u.price) : '—', ''], ['Change', u.cross && D.pc ? f.chg(u.price - D.pc) + ' (' + f.pct(((u.price - D.pc) / D.pc) * 100) + ')' : '—', u.cross ? (u.price > D.pc ? 'sx-up' : u.price < D.pc ? 'sx-dn' : '') : ''],
        ['Matched volume', u.cross ? f.int(u.vol) : '—', ''], ['Surplus', u.cross ? (sur > 0 ? T('Buy surplus') + ' ' + f.int(sur) : sur < 0 ? T('Sell surplus') + ' ' + f.int(-sur) : '0') : '—', sur > 0 ? 'sx-up' : sur < 0 ? 'sx-dn' : ''],
        ['Market orders', f.int(u.mB || 0) + ' / ' + f.int(u.mS || 0), ''], ['Book', T(D.src === 'sample' ? 'Sample order book (connect DFN for the real book)' : 'Real DFN book'), D.src === 'sample' ? 'sx-muted' : ''],
      ].map((q) => el('div', { class: 'sx-kpi' }, [el('span', { text: T(q[0]) }), el('b', { class: 'sx-num ' + q[2], text: String(q[1]) })]))));
      const cv = el('canvas', { class: 'sx-canvas', style: 'height:300px;width:100%' }); b.appendChild(cv); requestAnimationFrame(() => draw(cv, D));
      if (!u.cross) { b.appendChild(el('div', { class: 'sx-note', text: T('No crossing yet: the best buy is below the best sell.') })); }
      const tb = el('table', { class: 'sx-table sx-dense' }); tb.appendChild(el('tr', {}, ['Price', 'Buy at price', 'Sell at price', 'Cumulative buy', 'Cumulative sell', 'Matched volume', 'Surplus'].map((h, i) => el('th', { class: i ? 'r' : '', text: T(h) }))));
      (u.levels || []).slice().reverse().forEach((l) => { const m = u.cross && Math.abs(l.p - u.price) < 1e-9; tb.appendChild(el('tr', { style: m ? 'outline:2px solid var(--acc);outline-offset:-2px;font-weight:700' : '' }, [f.num(l.p), f.int(l.buy), f.int(l.sell), f.int(l.cb), f.int(l.cs), f.int(l.ex), f.int(l.sur)].map((v, i) => el('td', { class: (i ? 'r ' : '') + (i === 6 ? (l.sur > 0 ? 'sx-up' : l.sur < 0 ? 'sx-dn' : '') : ''), text: (m && !i ? '◆ ' : '') + v })))); });
      b.appendChild(tb);
      // 1.9.3: every value DFN sent for this symbol, so the auction price can be checked against PRO 12 field by field
      const raw = STS.dfnFields ? STS.dfnFields(ctx.sym) : {}; const ks = Object.keys(raw).sort();
      const used = STS.dfnAuction ? STS.dfnAuction(ctx.sym, D.phase) : null;
      b.appendChild(el('div', { class: 'sx-h', text: T('DFN fields for this symbol') + ' · ' + ks.length }));
      b.appendChild(el('div', { class: 'sx-note', text: used ? T('Auction price from DFN field') + ' "' + used.pk + '" = ' + used.price + (used.vk ? ' · ' + T('volume field') + ' "' + used.vk + '" = ' + used.vol : '') : T('DFN has not sent an auction price field for this symbol: the price above is worked out from the order book DFN sends (top levels only), so it can differ from PRO 12.') }));
      if (ks.length) { const t2 = el('table', { class: 'sx-table sx-dense' }); ks.forEach((k) => { const hl = used && (k === used.pk || k === used.vk); t2.appendChild(el('tr', { style: hl ? 'font-weight:700;outline:2px solid var(--acc);outline-offset:-2px' : '' }, [el('td', { class: 'sx-num', text: k }), el('td', { class: 'sx-num', text: typeof raw[k] === 'object' ? JSON.stringify(raw[k]).slice(0, 80) : String(raw[k]) })])); }); b.appendChild(t2); }
      else { b.appendChild(el('div', { class: 'sx-muted', text: T('Sign in to the DFN Client API to see the fields.') })); }
    } });
  }
  STS.auctionChart = openChart;
  // right-click a symbol on the Auctions screen
  document.addEventListener('contextmenu', (e) => {
    if (STS.view() !== 'auctions' || STS.symMenuFull) { return; }   // 1.9.3: the shared symbol menu (84-pro12-list.js) handles it
    const t = e.target; if (!t || !t.closest || !t.closest('#app') || t.closest('input, textarea')) { return; }
    let n = t; let sym = '';
    for (let i = 0; n && i < 6 && !sym; i++, n = n.parentElement) { const s = n.querySelector && n.querySelector('span[style*="var(--acc)"]'); if (s && /^[0-9A-Z]{2,8}$/.test(s.textContent.trim())) { sym = s.textContent.trim(); } }
    if (!sym) { return; }
    e.preventDefault(); e.stopPropagation();
    const open = (type, x) => { STS.open('watch'); setTimeout(() => VW.watch.inst && VW.watch.inst.openWin(type, sym, x), 150); };
    STS.menu(e.clientX, e.clientY, [{ header: sym }, { label: T('Auction order chart'), icon: '◆', run: () => openChart(sym) }, '-',
      { label: T('Detail quote'), run: () => open('dq') }, { label: T('Depth by price'), run: () => open('dbp') }, { label: T('Order book'), run: () => open('dbo') }, { label: T('Time and Sales'), run: () => open('ts') },
      { label: T('Pro Chart'), run: () => { window.__stsChartSym = sym; STS.link.set('all', sym, 'auctions'); STS.open('chart'); } }, '-',
      { label: T('Set alert…'), run: () => STS.alerts && STS.alerts.edit(sym) }, { label: T('Add to My Watch'), run: () => { const w = VW.watch.inst; if (w) { const p = ((w.state || {}).pins || []).slice(); if (p.indexOf(sym) < 0) { p.push(sym); w.setState({ pins: p }); } } } }]);
  }, true);
  STS.actions = STS.actions || {}; STS.actions.auctionchart = (s) => openChart(s);
  if (STS.menuAdd) { STS.menuAdd('analyze', { id: 'analyze/auction', title: 'Auctions', ar: 'المزادات', items: [['analyze.auction-chart', 'Auction order chart', 'مخطط أوامر المزاد', 'sts:auctionchart']] }); }
})();

