/* STS 1.7 — new market screens (Word file):
 *  G8 sector indices · G9 index details (click the TASI / NOMUC card) · G11/G12 liquidity flow by stock / market and by
 *  time interval · G14 compare stocks and indices · G17 alerts window + alert manager · G18 company information ·
 *  G19 trading monitor · G5/G15 live Excel file + Excel report · G22 every window opens from the main menus.
 * All numbers come from the live feed (DFN Client API / Excel link); nothing here is simulated. Where DFN does not send a
 * value the screen says so.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el; const f = STS.fmt;
  STS.i18n.add({
    'Sector indices': 'مؤشرات القطاعات', 'Index details': 'تفاصيل المؤشر', 'Liquidity flow': 'تدفق السيولة', 'Compare': 'مقارنة', 'Alerts': 'التنبيهات', 'Alert manager': 'إدارة التنبيهات',
    'Company information': 'معلومات الشركة', 'Trading monitor': 'مراقب التداول', 'Live Excel': 'إكسل المباشر', 'Market trades': 'صفقات السوق', 'Windows': 'النوافذ',
    'Sector': 'القطاع', 'Stocks': 'الأسهم', 'Up': 'مرتفع', 'Down': 'منخفض', 'Change %': 'التغير %', 'Turnover': 'القيمة', 'Volume': 'الكمية', 'Net cash': 'صافي السيولة', 'Cash in': 'السيولة الداخلة', 'Cash out': 'السيولة الخارجة',
    'Official': 'رسمي', 'Computed from its stocks': 'محسوب من أسهمه', 'Top gainer': 'الأكثر ارتفاعاً', 'Top loser': 'الأكثر انخفاضاً', 'Open in Market Watch': 'فتح في مراقبة السوق',
    'Interval': 'الفاصل', 'Session': 'الجلسة', 'Whole market': 'السوق كاملاً', 'This stock': 'هذا السهم', 'Buy value': 'قيمة الشراء', 'Sell value': 'قيمة البيع', 'Net': 'الصافي', 'Time': 'الوقت',
    'No live trades yet. Connect the DFN Client API to see the liquidity flow.': 'لا توجد صفقات مباشرة بعد. اتصل بـ DFN لعرض تدفق السيولة.',
    'Add': 'إضافة', 'Edit': 'تعديل', 'Delete': 'حذف', 'Enabled': 'مفعل', 'Condition': 'الشرط', 'Value': 'القيمة', 'Repeat': 'التكرار', 'Once': 'مرة واحدة', 'Every time': 'كل مرة', 'Note': 'ملاحظة',
    'Price at or above': 'السعر يساوي أو أعلى من', 'Price at or below': 'السعر يساوي أو أقل من', 'Change % at or above': 'نسبة التغير أعلى من', 'Change % at or below': 'نسبة التغير أقل من', 'Volume at or above': 'الكمية أعلى من', 'Turnover at or above': 'القيمة أعلى من', 'Price crosses above': 'السعر يخترق للأعلى', 'Price crosses below': 'السعر يخترق للأسفل',
    'Alert': 'تنبيه', 'Triggered': 'تم التنفيذ', 'History': 'السجل', 'No alerts yet.': 'لا توجد تنبيهات بعد.', 'New alert': 'تنبيه جديد', 'Alert triggered': 'تم تفعيل التنبيه',
    'Big trades': 'صفقات كبيرة', 'Price jumps': 'قفزات سعرية', 'Volume surges': 'ارتفاع الكميات', 'New highs / lows': 'قمم وقيعان جديدة', 'Limit up / down': 'الحد الأعلى / الأدنى', 'Waiting for live trades…': 'بانتظار الصفقات المباشرة…',
    'Pick a file': 'اختر ملفاً', 'Start': 'تشغيل', 'Stop': 'إيقاف', 'Every': 'كل', 'Excel report': 'تقرير إكسل',
    'Change': 'التغير', 'Open': 'الافتتاح', 'High': 'الأعلى', 'Low': 'الأدنى', 'Prev close': 'الإغلاق السابق', 'Trades': 'الصفقات', 'Advancing': 'مرتفعة', 'Declining': 'منخفضة', 'Unchanged': 'دون تغيير',
    'Most active': 'الأكثر نشاطاً', 'Gainers': 'الأكثر ارتفاعاً', 'Losers': 'الأكثر انخفاضاً', 'Return': 'العائد', 'Volatility': 'التذبذب', 'Correlation': 'الارتباط', 'Ask AI about this company': 'اسأل الذكاء الاصطناعي عن الشركة',
    'Market': 'السوق', 'Type': 'النوع', 'Last': 'آخر سعر', 'Period high': 'أعلى سعر في الفترة', 'Period low': 'أدنى سعر في الفترة',
  });

  // ---------------- data helpers ----------------
  const watch = () => VW.watch.inst || (VW.watch.inst = new VW.watch.cls());
  const rows = () => { try { return (watch().quotes() || []).filter((r) => r && r[0] && !/^(TASI|NOMUC)/i.test(String(r[0]))); } catch (e) { return []; } };
  const row = (s) => rows().find((r) => String(r[0]) === String(s)) || null;
  const feed = () => window.__stsFeed || {};
  const tape = () => (feed().tape || []);
  const live = () => !!((window.__stsApi || {}).token) || !!(feed().rows && feed().rows.length);
  const tone = (v) => (v > 0 ? 'sx-up' : v < 0 ? 'sx-dn' : '');
  const SEC = () => STS.tdwl;
  const secName = (k) => { const n = (SEC() && SEC().names()[k]) || k; return STS.i18n.lang() === 'ar' && SEC() ? SEC().nameAr(k) : n; };
  const tsec = (t) => { const p = String(t || '').split(':'); return Number(p[0]) * 3600 + Number(p[1] || 0) * 60 + Number(p[2] || 0); };
  function table(head, list, opts) {
    const o = opts || {};
    const tb = el('table', { class: 'sx-table' + (o.dense ? ' sx-dense' : '') });
    tb.appendChild(el('tr', {}, head.map((h, i) => el('th', { class: (o.right || []).indexOf(i) >= 0 ? 'r' : '', text: T(h) }))));
    list.forEach((cells, ri) => { const tr = el('tr', { class: o.click ? 'sx-click' : '' }, cells.map((c, i) => (c && c.nodeType ? el('td', {}, c) : el('td', { class: ((o.right || []).indexOf(i) >= 0 ? 'r ' : '') + (c && c.cls ? c.cls : ''), text: c && typeof c === 'object' ? c.t : (c == null ? '' : String(c)) })))); if (o.click) { tr.onclick = () => o.click(ri); } tb.appendChild(tr); });
    return tb;
  }
  const empty = (msg) => el('div', { class: 'sx-empty sx-muted', text: T(msg) });
  // simple line chart on a canvas: series [{name, color, pts:[y...]}] (all same length or not)
  function lineChart(c, series, o) {
    const dpr = window.devicePixelRatio || 1; const W = c.clientWidth || 600; const H = c.clientHeight || 220;
    c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, W, H);
    const cs = getComputedStyle(c); const ink = cs.getPropertyValue('--mute') || '#888'; const line = cs.getPropertyValue('--line') || '#ccc';
    const all = []; series.forEach((s) => s.pts.forEach((v) => { if (v != null && isFinite(v)) { all.push(v); } }));
    if (!all.length) { g.fillStyle = ink; g.font = '12px sans-serif'; g.fillText(T(o && o.empty || 'No data yet'), 12, 20); return; }
    let lo = Math.min(...all); let hi = Math.max(...all); if (hi === lo) { hi += 1; lo -= 1; } const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
    const L = 8; const R = 56; const Tp = 8; const B = 18; const n = Math.max(...series.map((s) => s.pts.length));
    const x = (i) => L + (n <= 1 ? 0 : (i / (n - 1)) * (W - L - R)); const y = (v) => Tp + ((hi - v) / (hi - lo)) * (H - Tp - B);
    g.strokeStyle = line; g.lineWidth = 1; g.fillStyle = ink; g.font = '10.5px IBM Plex Mono, monospace';
    for (let k = 0; k <= 4; k++) { const v = lo + ((hi - lo) * k) / 4; const yy = y(v); g.beginPath(); g.moveTo(L, yy); g.lineTo(W - R, yy); g.stroke(); g.fillText((o && o.pct ? (v >= 0 ? '+' : '') + v.toFixed(1) + '%' : v.toFixed(2)), W - R + 4, yy + 3); }
    if (o && o.labels) { const lb = o.labels; [0, Math.floor(lb.length / 2), lb.length - 1].forEach((i) => { if (lb[i]) { g.fillText(lb[i], Math.min(W - R - 60, Math.max(L, x(i) - 20)), H - 4); } }); }
    series.forEach((s) => { g.strokeStyle = s.color; g.lineWidth = s.w || 1.6; g.beginPath(); let pen = false; s.pts.forEach((v, i) => { if (v == null || !isFinite(v)) { pen = false; return; } if (pen) { g.lineTo(x(i), y(v)); } else { g.moveTo(x(i), y(v)); pen = true; } }); g.stroke(); });
  }
  STS.lineChart = lineChart;
  const COLORS = ['#1463FF', '#E5484D', '#12A150', '#F59E0B', '#8B5CF6', '#06B6D4'];

  // ---------------- G8 sector indices ----------------
  const SECTOR_CODES = { energy: 'TENI', mat: 'TMTI', cap: 'TCGI', comm: 'TCSI', trans: 'TTNI', cons: 'TCDI', csvc: 'TCSI2', media: 'TMDI', dret: 'TRLI', sret: 'TFSI', food: 'TFBI', hce: 'THEI', pharma: 'TPBI', banks: 'TBNI', fin: 'TDFI', ins: 'TISI', tel: 'TTSI', util: 'TUTI', reit: 'TRTI', re: 'TRMI', soft: 'TSSI', hpp: 'THPI' };
  function sectorStats() {
    const S = SEC(); if (!S) { return []; }
    const by = {};
    rows().forEach((r) => { const k = S.sector(r[0]); (by[k] = by[k] || []).push(r); });
    const IX = feed().idx || {};
    return S.sectors().map(([k]) => {
      const m = by[k] || []; const tr = m.filter((r) => r[10] > 0); const tov = tr.reduce((a, r) => a + (r[11] || 0), 0);
      const wavg = tov ? tr.reduce((a, r) => a + (r[4] || 0) * (r[11] || 0), 0) / tov : (tr.length ? tr.reduce((a, r) => a + (r[4] || 0), 0) / tr.length : 0);
      const cin = tr.reduce((a, r) => a + (r[20] || 0), 0); const ix = IX[SECTOR_CODES[k]];
      const best = tr.slice().sort((a, b) => b[4] - a[4])[0]; const worst = tr.slice().sort((a, b) => a[4] - b[4])[0];
      return { k, n: m.length, up: m.filter((r) => r[4] > 0).length, dn: m.filter((r) => r[4] < 0).length, eq: m.filter((r) => r[10] > 0 && !r[4]).length, pct: ix && Number(ix.pctChg) ? Number(ix.pctChg) : wavg, val: ix && Number(ix.ltp) ? Number(ix.ltp) : null, official: !!(ix && Number(ix.ltp)), tov, vol: tr.reduce((a, r) => a + (r[10] || 0), 0), net: tr.reduce((a, r) => a + (r[17] || 0), 0), map: tov ? (cin / tov) * 100 : null, best, worst, members: m };
    });
  }
  function openSectors() {
    // ask DFN for the official sector indices too
    const w = watch(); const S = window.__stsApi || {};
    if (S.mbeAuth && w.__mbeSend && !STS.__secSub) { STS.__secSub = true; Object.values(SECTOR_CODES).forEach((x) => { try { w.__mbeSend({ 80: '7', E: 'TDWL', S: x }); } catch (e) { /* ignore */ } }); }
    let open = (STS.tdwl && STS.link.get('all')) ? STS.tdwl.sector(STS.link.get('all')) : '';
    STS.panel({ id: 'sectors', title: 'Sector indices', w: 1080, h: 640, every: 3000, render(b) {
      const list = sectorStats(); b.textContent = '';
      if (!list.length) { b.appendChild(empty('No data yet')); return; }
      const sort = list.slice().sort((a, c) => c.tov - a.tov);
      if (!open && sort.length) { open = sort[0].k; }
      b.appendChild(table(['Sector', 'Value', 'Change %', 'Stocks', 'Up', 'Down', 'Turnover', 'Net cash', 'Cash in', 'Top gainer', 'Top loser'], sort.map((s) => [
        secName(s.k), s.val ? f.num(s.val) : { t: T('Computed from its stocks'), cls: 'sx-muted' }, { t: f.pct(s.pct), cls: tone(s.pct) }, s.n, { t: s.up, cls: 'sx-up' }, { t: s.dn, cls: 'sx-dn' }, f.big(s.tov), { t: f.big(s.net), cls: tone(s.net) }, s.map == null ? '—' : s.map.toFixed(1) + '%',
        s.best ? s.best[0] + ' ' + f.pct(s.best[4]) : '—', s.worst ? s.worst[0] + ' ' + f.pct(s.worst[4]) : '—',
      ]), { right: [1, 2, 3, 4, 5, 6, 7, 8], click: (i) => { open = open === sort[i].k ? '' : sort[i].k; } }));
      const s = sort.find((x) => x.k === open);
      if (s) {
        b.appendChild(el('div', { class: 'sx-row', style: 'margin:10px 0 6px' }, [el('b', { text: secName(s.k) }), el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Open in Market Watch'), on: { click: () => { STS.open('watch'); const ww = watch(); ww.setState({ sector: s.k, list: 'all', market: 'all' }); } } })]));
        // item 6: the sector's watch list with full market data; it can become one of your Market Watch lists
        const mem = s.members.slice().sort((a, c) => (c[11] || 0) - (a[11] || 0));
        b.lastChild.appendChild(el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Save as watch list'), on: { click: () => { const ww = watch(); const P0 = ww.__mwPrefs(); const ls = (P0.lists || []).filter((L) => L.name !== secName(s.k)); ww.__mwSet({ lists: ls.concat([{ id: 'L' + Date.now().toString(36), name: secName(s.k), syms: mem.map((r) => r[0]) }]) }); STS.toast(T('Saved as watch list') + ' · ' + secName(s.k), 'success'); } } }));
        const LN = (r) => (STS.tdwl && STS.tdwl.longName ? STS.tdwl.longName(r[0], r[1]) : r[1]);
        b.appendChild(table(['Symbol', 'Short name', 'Company', 'Last', 'Change', 'Change %', 'Bid', 'Offer', 'Volume', 'Turnover', 'Net cash', 'Cash map', 'High', 'Low'], mem.map((r) => [r[0], r[1], LN(r), f.num(r[3]), { t: f.chg(r[5]), cls: tone(r[5]) }, { t: f.pct(r[4]), cls: tone(r[4]) }, f.num(r[7]), f.num(r[8]), f.big(r[10]), f.big(r[11]), { t: f.big(r[17]), cls: tone(r[17]) }, r[12] ? Number(r[12]).toFixed(1) + '%' : '—', f.num(r[14]), f.num(r[15])]), { right: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], dense: true, click: (i) => STS.link.set('all', mem[i][0], 'sectors') }));
      }
      b.appendChild(el('div', { class: 'sx-note', text: (list.some((x) => x.official) ? T('Official') + ': DFN · ' : '') + T('Computed from its stocks') + ' = ' + 'turnover-weighted change of the sector\'s stocks.' }));
    } });
  }

  // ---------------- G9 index details ----------------
  const IXHIST = {}; // code -> [[t, v]]
  setInterval(() => { const IX = feed().idx || {}; Object.keys(IX).forEach((k) => { const v = Number(IX[k].ltp); if (v > 0) { const h = IXHIST[k] = IXHIST[k] || []; if (!h.length || h[h.length - 1][1] !== v) { h.push([Date.now(), v]); if (h.length > 4000) { h.shift(); } } } }); }, 5000);
  function openIndex(code) {
    const k = String(code || 'TASI').toUpperCase();
    STS.panel({ id: 'index-' + k, title: 'Index details', w: 900, h: 640, every: 3000, render(b, ctx) {
      ctx.setTitle(T('Index details') + ' · ' + k);
      const x = (feed().idx || {})[k] || {}; const n = (v) => Number(v) || 0;
      const isMain = k !== 'NOMUC'; const S = SEC();
      const mem = rows().filter((r) => !S || (isMain ? S.market(r) === 'main' : S.market(r) === 'nomu')).filter((r) => !S || S.type(r) === 'eq');
      const tr = mem.filter((r) => r[10] > 0); const tov = tr.reduce((a, r) => a + n(r[11]), 0); const cin = tr.reduce((a, r) => a + n(r[20]), 0);
      b.textContent = '';
      const val = n(x.ltp);
      b.appendChild(el('div', { class: 'sx-kpis' }, [
        ['Last', val ? f.num(val) : '—', ''], ['Change', val ? f.chg(n(x.chg)) + ' (' + f.pct(n(x.pctChg)) + ')' : '—', tone(n(x.chg))], ['Open', n(x.open) ? f.num(n(x.open)) : '—', ''], ['High', n(x.high) ? f.num(n(x.high)) : '—', ''], ['Low', n(x.low) ? f.num(n(x.low)) : '—', ''], ['Prev close', n(x.prvCls) ? f.num(n(x.prvCls)) : '—', ''],
        ['Turnover', f.big(n(x.tovr) || tov), ''], ['Volume', f.big(n(x.vol) || tr.reduce((a, r) => a + n(r[10]), 0)), ''], ['Trades', n(x.trades || x.noOfTrades) ? f.int(n(x.trades || x.noOfTrades)) : '—', ''],
        ['Advancing', mem.filter((r) => r[4] > 0).length, 'sx-up'], ['Declining', mem.filter((r) => r[4] < 0).length, 'sx-dn'], ['Unchanged', mem.filter((r) => r[10] > 0 && !r[4]).length, ''],
        ['Cash in', f.big(cin), 'sx-up'], ['Cash out', f.big(tov - cin), 'sx-dn'], ['Net cash', f.big(cin - (tov - cin)), tone(cin - (tov - cin))],
      ].map((q) => el('div', { class: 'sx-kpi' }, [el('span', { text: T(q[0]) }), el('b', { class: 'sx-num ' + q[2], text: String(q[1]) })]))));
      const cv = el('canvas', { class: 'sx-canvas', style: 'height:200px' }); b.appendChild(cv);
      const h = IXHIST[k] || []; let pts = h.map((p) => p[1]); let labels = h.map((p) => f.time(p[0]).slice(0, 5));
      if (pts.length < 3 && window.__stsChartSeries) { try { const L = window.__stsChartSeries(k, '1D', '3M'); if (L.live && L.bars.length) { pts = L.bars.map((q) => q[5]); labels = L.bars.map((q) => q[6]); } } catch (e) { /* none */ } }
      requestAnimationFrame(() => lineChart(cv, [{ color: COLORS[0], pts }], { labels, empty: 'The index chart fills in as DFN sends updates' }));
      const cols = el('div', { class: 'sx-cols3' });
      const top = (title, list) => el('div', {}, [el('div', { class: 'sx-h', text: T(title) }), table(['Symbol', 'Last', 'Change %', 'Turnover'], list.map((r) => [r[0], f.num(r[3]), { t: f.pct(r[4]), cls: tone(r[4]) }, f.big(r[11])]), { right: [1, 2, 3], dense: true })]);
      cols.appendChild(top('Most active', tr.slice().sort((a, c) => c[11] - a[11]).slice(0, 8)));
      cols.appendChild(top('Gainers', tr.slice().sort((a, c) => c[4] - a[4]).slice(0, 8)));
      cols.appendChild(top('Losers', tr.slice().sort((a, c) => a[4] - c[4]).slice(0, 8)));
      b.appendChild(cols);
      if (isMain) { b.appendChild(el('div', { class: 'sx-h', text: T('Sector indices') })); b.appendChild(table(['Sector', 'Change %', 'Turnover', 'Net cash'], sectorStats().filter((s) => s.n).sort((a, c) => c.tov - a.tov).map((s) => [secName(s.k), { t: f.pct(s.pct), cls: tone(s.pct) }, f.big(s.tov), { t: f.big(s.net), cls: tone(s.net) }]), { right: [1, 2, 3], dense: true })); }
      if (!val) { b.appendChild(el('div', { class: 'sx-note', text: 'DFN has not sent ' + k + ' yet (sign in to the DFN Client API). Breadth, turnover and cash flow are from the stocks on the board.' })); }
    } });
  }
  document.addEventListener('click', (e) => { const c = e.target && e.target.closest && e.target.closest('#app [title^="TASI ·"], #app [title^="NOMUC ·"]'); if (c) { openIndex(c.getAttribute('title').split(' ')[0]); } }, true);

  // ---------------- G11 / G12 liquidity flow ----------------
  function openLiquidity(sym) {
    let scope = sym ? 'stock' : 'market'; let iv = 15;
    STS.panel({ id: 'liquidity', title: 'Liquidity flow', w: 820, h: 600, sym: sym || STS.link.get('all') || '', every: 3000, tools(bar, ctx) {
      const seg = el('div', { class: 'sx-seg' }); [['market', 'Whole market'], ['stock', 'This stock']].forEach((s) => { const bt = el('button', { type: 'button', class: 'sx-seg-b' + (scope === s[0] ? ' on' : ''), text: T(s[1]) }); bt.onclick = () => { scope = s[0]; seg.querySelectorAll('button').forEach((q) => q.classList.remove('on')); bt.classList.add('on'); ctx.refresh(); }; seg.appendChild(bt); }); bar.appendChild(seg);
      const sel = el('select', { class: 'sx-select', title: T('Interval') }, [[1, '1m'], [5, '5m'], [15, '15m'], [30, '30m'], [60, '60m'], [0, T('Session')]].map((x) => el('option', { value: x[0], text: x[1] }))); sel.value = String(iv); sel.onchange = () => { iv = Number(sel.value); ctx.refresh(); }; bar.appendChild(sel);
    }, render(b, ctx) {
      b.textContent = '';
      const all = tape().filter((t) => (t.ex || 'TDWL') === 'TDWL'); const list = scope === 'stock' ? all.filter((t) => t.sym === ctx.sym) : all;
      // DFN's own cash-flow fields (whole session) next to the flow computed from the trades
      const rs = scope === 'stock' ? [row(ctx.sym)].filter(Boolean) : rows(); const tov = rs.reduce((a, r) => a + (r[11] || 0), 0); const cin = rs.reduce((a, r) => a + (r[20] || 0), 0);
      const buy = list.filter((t) => t.side === 'Buy').reduce((a, t) => a + t.val, 0); const sell = list.filter((t) => t.side === 'Sell').reduce((a, t) => a + t.val, 0);
      b.appendChild(el('div', { class: 'sx-kpis' }, [
        ['Cash in', f.big(cin), 'sx-up', 'DFN'], ['Cash out', f.big(tov - cin), 'sx-dn', 'DFN'], ['Net cash', f.big(2 * cin - tov), tone(2 * cin - tov), 'DFN'], ['Cash map', tov ? ((cin / tov) * 100).toFixed(1) + '%' : '—', '', 'DFN'],
        ['Buy value', f.big(buy), 'sx-up', T('Trades')], ['Sell value', f.big(sell), 'sx-dn', T('Trades')], ['Net', f.big(buy - sell), tone(buy - sell), T('Trades')], ['Trades', f.int(list.length), '', T('Trades')],
      ].map((q) => el('div', { class: 'sx-kpi' }, [el('span', { text: T(q[0]) + ' · ' + q[3] }), el('b', { class: 'sx-num ' + q[2], text: q[1] })]))));
      if (!list.length) { b.appendChild(empty('No live trades yet. Connect the DFN Client API to see the liquidity flow.')); return; }
      const bucket = iv ? iv * 60 : 86400; const m = new Map();
      list.forEach((t) => { const k = Math.floor(tsec(t.t) / bucket) * bucket; const o = m.get(k) || { k, b: 0, s: 0, n: 0 }; if (t.side === 'Buy') { o.b += t.val; } else if (t.side === 'Sell') { o.s += t.val; } o.n += 1; m.set(k, o); });
      const bk = Array.from(m.values()).sort((a, c) => a.k - c.k);
      let cum = 0; const cumPts = bk.map((o) => (cum += o.b - o.s));
      const hm = (s) => String(Math.floor(s / 3600)).padStart(2, '0') + ':' + String(Math.floor((s % 3600) / 60)).padStart(2, '0');
      const cv = el('canvas', { class: 'sx-canvas', style: 'height:170px' }); b.appendChild(cv);
      requestAnimationFrame(() => lineChart(cv, [{ color: COLORS[2], pts: cumPts }], { labels: bk.map((o) => hm(o.k)) }));
      b.appendChild(table(['Time', 'Buy value', 'Sell value', 'Net', 'Trades'], bk.slice().reverse().map((o) => [iv ? hm(o.k) : T('Session'), { t: f.big(o.b), cls: 'sx-up' }, { t: f.big(o.s), cls: 'sx-dn' }, { t: f.big(o.b - o.s), cls: tone(o.b - o.s) }, o.n]), { right: [1, 2, 3, 4], dense: true }));
      if (scope === 'market') {
        const by = {}; list.forEach((t) => { const o = by[t.sym] || (by[t.sym] = { s: t.sym, n: t.name, b: 0, x: 0 }); if (t.side === 'Buy') { o.b += t.val; } else if (t.side === 'Sell') { o.x += t.val; } });
        const arr = Object.values(by).sort((a, c) => (c.b - c.x) - (a.b - a.x));
        b.appendChild(el('div', { class: 'sx-cols2' }, [['Top inflow', arr.slice(0, 10)], ['Top outflow', arr.slice(-10).reverse()]].map((p) => el('div', {}, [el('div', { class: 'sx-h', text: p[0] }), table(['Symbol', 'Net'], p[1].map((o) => [o.s + ' ' + (o.n || ''), { t: f.big(o.b - o.x), cls: tone(o.b - o.x) }]), { right: [1], dense: true })]))));
      }
      b.appendChild(el('div', { class: 'sx-note', text: 'Buy = trade at the offer (buyer took the price), Sell = trade at the bid. Trades kept since ' + (all.length ? all[all.length - 1].t : '—') + (STS.market && STS.market.dupes ? ' · ' + STS.market.dupes + ' duplicate prints removed' : '') + '.' }));
    } });
  }

  // ---------------- G14 compare ----------------
  function openCompare(syms) {
    const st = { list: (syms && syms.length ? syms : [STS.link.get('all') || '1120', 'TASI']).slice(0, 6), iv: '1D', tf: '6M' };
    STS.panel({ id: 'compare', title: 'Compare', w: 900, h: 620, every: 10000, tools(bar, ctx) {
      const inp = el('input', { class: 'sx-input sx-sm', placeholder: '+ 2222, TASI…', style: 'width:130px' }); inp.onkeydown = (e) => { if (e.key === 'Enter' && inp.value.trim()) { inp.value.split(/[\s,]+/).filter(Boolean).forEach((s) => { const v = s.toUpperCase(); if (st.list.indexOf(v) < 0 && st.list.length < 6) { st.list.push(v); } }); inp.value = ''; ctx.refresh(); } }; bar.appendChild(inp);
      const tf = el('select', { class: 'sx-select' }, ['1M', '3M', '6M', 'YTD', '1Y', '5Y'].map((x) => el('option', { value: x, text: x }))); tf.value = st.tf; tf.onchange = () => { st.tf = tf.value; st.iv = tf.value === '5Y' ? '1W' : '1D'; ctx.refresh(); }; bar.appendChild(tf);
    }, render(b, ctx) {
      b.textContent = '';
      const ser = st.list.map((s, i) => { let bars = []; try { const L = window.__stsChartSeries(s, st.iv, st.tf); bars = L.live ? L.bars : []; } catch (e) { bars = []; } return { s, color: COLORS[i % COLORS.length], bars }; });
      const n = Math.max(0, ...ser.map((x) => x.bars.length));
      const series = ser.map((x) => { const c0 = x.bars.length ? x.bars[0][5] : null; const pad = n - x.bars.length; return { name: x.s, color: x.color, w: 2, pts: Array(pad).fill(null).concat(x.bars.map((q) => (c0 ? ((q[5] / c0) - 1) * 100 : null))) }; });
      const labels = (ser.find((x) => x.bars.length === n) || { bars: [] }).bars.map((q) => q[6]);
      b.appendChild(el('div', { class: 'sx-legend' }, ser.map((x, i) => el('span', { class: 'sx-chip', style: 'border-color:' + x.color }, [el('i', { style: 'background:' + x.color }), x.s, el('button', { type: 'button', class: 'sx-x', text: '×', on: { click: () => { st.list.splice(i, 1); ctx.refresh(); } } })]))));
      const cv = el('canvas', { class: 'sx-canvas', style: 'height:300px' }); b.appendChild(cv);
      requestAnimationFrame(() => lineChart(cv, series, { pct: true, labels, empty: 'History loads from DFN after sign-in' }));
      const ret = (bars) => { const c = bars.map((q) => q[5]); const r = []; for (let i = 1; i < c.length; i++) { r.push(c[i] / c[i - 1] - 1); } return r; };
      const base = ser.find((x) => /^TASI$/.test(x.s)) || ser[0];
      const corr = (a, c) => { const k = Math.min(a.length, c.length); if (k < 3) { return null; } const A = a.slice(-k); const C = c.slice(-k); const ma = A.reduce((s, v) => s + v, 0) / k; const mc = C.reduce((s, v) => s + v, 0) / k; let sab = 0; let saa = 0; let scc = 0; for (let i = 0; i < k; i++) { sab += (A[i] - ma) * (C[i] - mc); saa += (A[i] - ma) ** 2; scc += (C[i] - mc) ** 2; } return saa && scc ? sab / Math.sqrt(saa * scc) : null; };
      b.appendChild(table(['Symbol', 'Last', 'Return', 'Volatility', 'Period high', 'Period low', 'Correlation'], ser.map((x) => { const c = x.bars.map((q) => q[5]); const r = ret(x.bars); const sd = r.length ? Math.sqrt(r.reduce((s, v) => s + v * v, 0) / r.length) * Math.sqrt(250) * 100 : null; const cr = base && base !== x ? corr(r, ret(base.bars)) : null; return [x.s, c.length ? f.num(c[c.length - 1]) : '—', c.length ? { t: f.pct((c[c.length - 1] / c[0] - 1) * 100), cls: tone(c[c.length - 1] - c[0]) } : '—', sd == null ? '—' : sd.toFixed(1) + '%', c.length ? f.num(Math.max(...x.bars.map((q) => q[3]))) : '—', c.length ? f.num(Math.min(...x.bars.map((q) => q[4]))) : '—', cr == null ? '—' : cr.toFixed(2)]; }), { right: [1, 2, 3, 4, 5, 6] }));
    } });
  }

  // ---------------- G17 / items 15 + 37: alert management ----------------
  // Conditions on price, change, volume and on indicators (RSI, moving averages, MACD, Bollinger, volume surge, day
  // high / low), with expiry, repeat, sound / pop-up / desktop notification, groups, bulk actions, import and export.
  const AK = 'sts.alerts';
  const alerts = () => STS.store.get(AK, []) || [];
  const saveAlerts = (a) => { STS.store.set(AK, a); STS.emit('alerts', a); };
  const CONDS = [
    ['px>=', 'Price at or above', 'price'], ['px<=', 'Price at or below', 'price'], ['xup', 'Price crosses above', 'price'], ['xdn', 'Price crosses below', 'price'],
    ['pct>=', 'Change % at or above', 'pct'], ['pct<=', 'Change % at or below', 'pct'], ['open%>=', 'Up from the open % at or above', 'pct'], ['open%<=', 'Down from the open % at or below', 'pct'],
    ['vol>=', 'Volume at or above', 'num'], ['tov>=', 'Turnover at or above', 'num'], ['net>=', 'Net cash at or above', 'num'], ['net<=', 'Net cash at or below', 'num'],
    ['dayhi', 'New day high', 'none'], ['daylo', 'New day low', 'none'], ['volx', 'Volume surge: today ≥ N × 20-day average', 'mult'],
    ['rsi>=', 'RSI(14) at or above', 'osc'], ['rsi<=', 'RSI(14) at or below', 'osc'],
    ['xsma', 'Price crosses above SMA(N)', 'len'], ['ysma', 'Price crosses below SMA(N)', 'len'], ['xema', 'Price crosses above EMA(N)', 'len'], ['yema', 'Price crosses below EMA(N)', 'len'],
    ['macdup', 'MACD crosses above its signal', 'none'], ['macddn', 'MACD crosses below its signal', 'none'],
    ['bbup', 'Price closes above the upper Bollinger band', 'none'], ['bbdn', 'Price closes below the lower Bollinger band', 'none'],
  ];
  const condOf = (k) => CONDS.find((c) => c[0] === k) || ['', k, 'num'];
  const condTxt = (a) => T(condOf(a.cond)[1]) + (condOf(a.cond)[2] === 'none' ? '' : ' ' + a.value);
  STS.alerts = {
    list: alerts,
    add(a) { const all = alerts(); const x = Object.assign({ id: STS.uid('al'), on: true, repeat: 'once', at: Date.now(), hits: 0, sound: true, popup: true, desktop: true, group: '' }, a); all.push(x); saveAlerts(all); return x; },
    edit(sym, preset) { alertDialog(Object.assign({ sym: sym || STS.link.get('all') || '', cond: 'px>=', value: '' }, preset || {})); },
    open: () => openAlerts(),
  };
  function alertDialog(a) {
    const s = el('input', { class: 'sx-input', value: a.sym || '' });
    const c = el('select', { class: 'sx-select' }, CONDS.map((x) => el('option', { value: x[0], text: T(x[1]) }))); c.value = a.cond || 'px>=';
    const v = el('input', { class: 'sx-input', type: 'number', step: 'any', value: a.value != null ? a.value : '' });
    const r0 = row(a.sym); if ((a.value == null || a.value === '') && r0) { v.value = r0[3]; }
    const vRow = el('label', { class: 'sx-field' }, [el('span', { text: T('Value') }), v]);
    const syncV = () => { const k = condOf(c.value)[2]; vRow.style.display = k === 'none' ? 'none' : ''; if (k === 'osc' && !(Number(v.value) <= 100)) { v.value = c.value === 'rsi>=' ? 70 : 30; } if (k === 'len' && !(Number(v.value) >= 2 && Number(v.value) <= 300)) { v.value = 50; } if (k === 'mult' && !(Number(v.value) > 0 && Number(v.value) < 50)) { v.value = 2; } };
    c.onchange = syncV;
    const rep = el('select', { class: 'sx-select' }, [['once', 'Once'], ['every', 'Every time']].map((x) => el('option', { value: x[0], text: T(x[1]) }))); rep.value = a.repeat || 'once';
    const exp = el('input', { class: 'sx-input', type: 'date', value: a.until ? new Date(a.until).toISOString().slice(0, 10) : '' });
    const grp = el('input', { class: 'sx-input', value: a.group || '', placeholder: 'e.g. Banks, Swing' });
    const note = el('input', { class: 'sx-input', value: a.note || '' });
    const ck = (k, label) => { const i = el('input', { type: 'checkbox', checked: a[k] !== false }); return { i, el: el('label', { class: 'sx-check sx-sm' }, [i, el('span', { text: T(label) })]) }; };
    const snd = ck('sound', 'Sound'); const pop = ck('popup', 'Pop-up'); const dsk = ck('desktop', 'Windows notification');
    const body = el('div', { class: 'sx-form' }, [
      el('label', { class: 'sx-field' }, [el('span', { text: T('Symbol') }), s]), el('label', { class: 'sx-field' }, [el('span', { text: T('Condition') }), c]), vRow,
      el('div', { class: 'sx-row', style: 'flex-wrap:nowrap' }, [el('label', { class: 'sx-field', style: 'flex:1' }, [el('span', { text: T('Repeat') }), rep]), el('label', { class: 'sx-field', style: 'flex:1' }, [el('span', { text: T('Expires') }), exp])]),
      el('div', { class: 'sx-row', style: 'flex-wrap:nowrap' }, [el('label', { class: 'sx-field', style: 'flex:1' }, [el('span', { text: T('Group') }), grp]), el('label', { class: 'sx-field', style: 'flex:2' }, [el('span', { text: T('Note') }), note])]),
      el('div', { class: 'sx-row' }, [snd.el, pop.el, dsk.el]),
    ]);
    syncV();
    STS.dialog({ title: a.id ? T('Edit') + ' · ' + T('Alert') : T('New alert'), body, width: 520, buttons: [{ label: T('Cancel') }, { label: T('Save'), primary: true, run: () => {
      const k = condOf(c.value)[2]; const val = k === 'none' ? 0 : Number(v.value);
      if (!s.value.trim() || !isFinite(val)) { STS.toast(T('Type a symbol and a value'), 'error'); return false; }
      const all = alerts(); const x = { sym: s.value.trim().toUpperCase(), cond: c.value, value: val, repeat: rep.value, note: note.value, group: grp.value.trim(), until: exp.value ? new Date(exp.value + 'T23:59:59').getTime() : null, sound: snd.i.checked, popup: pop.i.checked, desktop: dsk.i.checked, on: true, last: null, armedOff: false };
      if (a.id) { const i = all.findIndex((q) => q.id === a.id); if (i >= 0) { all[i] = Object.assign(all[i], x); } saveAlerts(all); } else { STS.alerts.add(x); }
      STS.toast(T('Alert') + ' · ' + x.sym + ' · ' + condTxt(x), 'success');
    } }] });
  }
  const LOG = STS.store.get('sts.alerts.log', []) || [];
  function fire(a, r, msg) {
    LOG.unshift({ t: Date.now(), id: a.id, sym: a.sym, msg }); if (LOG.length > 500) { LOG.length = 500; } STS.store.set('sts.alerts.log', LOG);
    if (a.popup !== false) { STS.toast('🔔 ' + T('Alert triggered') + ' · ' + a.sym + ' · ' + msg + (a.note ? ' · ' + a.note : ''), { level: 'warning', timeout: 12000, action: { label: T('Alerts'), run: openAlerts } }); }
    if (a.sound !== false) { try { const ac = new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(); const g = ac.createGain(); o.frequency.value = 880; g.gain.value = 0.06; o.connect(g); g.connect(ac.destination); o.start(); setTimeout(() => { o.stop(); ac.close(); }, 220); } catch (e) { /* no audio */ } }
    if (a.desktop !== false) { try { if (window.Notification && Notification.permission === 'granted') { new Notification('Smart Ticker · ' + a.sym, { body: msg }); } } catch (e) { /* none */ } }
    if (STS.cloud && STS.cloud.event) { STS.cloud.event('alert', { sym: a.sym, cond: a.cond, value: a.value }); }
    STS.emit('alert', { alert: a, msg });
  }
  // indicator values from the daily history plus today's live price (refreshed at most every 30 s per symbol)
  const IND = {};
  function closesOf(sym, px) {
    const o = IND[sym]; const now = Date.now();
    if (!o || now - o.at > 30000) { let bars = []; try { const L = window.__stsChartSeries(sym, '1D', ''); bars = L && L.live ? L.bars : []; } catch (e) { bars = []; } IND[sym] = { at: now, c: bars.map((q) => q[5]), v: bars.map((q) => q[7] || 0) }; }
    const c = IND[sym].c.slice(); if (px > 0) { if (c.length) { c[c.length - 1] = px; } else { c.push(px); } }
    return { c, v: IND[sym].v };
  }
  const smaL = (c, n) => (c.length >= n ? c.slice(-n).reduce((s, x) => s + x, 0) / n : null);
  const emaS = (c, n) => { if (c.length < n) { return []; } const k = 2 / (n + 1); const out = []; let e = c.slice(0, n).reduce((s, x) => s + x, 0) / n; for (let i = n; i < c.length; i++) { e = c[i] * k + e * (1 - k); out.push(e); } return out; };
  const rsiL = (c, n) => { if (c.length <= n) { return null; } let g = 0; let l = 0; for (let i = 1; i <= n; i++) { const d = c[i] - c[i - 1]; if (d > 0) { g += d; } else { l -= d; } } g /= n; l /= n; for (let i = n + 1; i < c.length; i++) { const d = c[i] - c[i - 1]; g = (g * (n - 1) + Math.max(0, d)) / n; l = (l * (n - 1) + Math.max(0, -d)) / n; } return l === 0 ? 100 : 100 - 100 / (1 + g / l); };
  function test(a, r) {
    const px = r[3]; const prev = a.lastPx; const v = Number(a.value);
    switch (a.cond) {
      case 'px>=': return px >= v; case 'px<=': return px <= v;
      case 'xup': return prev != null && prev < v && px >= v; case 'xdn': return prev != null && prev > v && px <= v;
      case 'pct>=': return r[4] >= v; case 'pct<=': return r[4] <= v;
      case 'open%>=': return r[13] > 0 && ((px / r[13]) - 1) * 100 >= v; case 'open%<=': return r[13] > 0 && ((px / r[13]) - 1) * 100 <= -Math.abs(v);
      case 'vol>=': return r[10] >= v; case 'tov>=': return r[11] >= v; case 'net>=': return r[17] >= v; case 'net<=': return r[17] <= v;
      case 'dayhi': { const was = a.lastHi; a.lastHi = r[14]; return was != null && r[14] > was; }
      case 'daylo': { const was = a.lastLo; a.lastLo = r[15]; return was != null && r[15] > 0 && r[15] < was; }
      default: break;
    }
    const H = closesOf(a.sym, px); const c = H.c; if (c.length < 3) { return false; }
    if (a.cond === 'volx') { const vv = H.v.slice(-21, -1); const avg = vv.length ? vv.reduce((s, x) => s + x, 0) / vv.length : 0; return avg > 0 && r[10] >= avg * v; }
    if (a.cond === 'rsi>=' || a.cond === 'rsi<=') { const x = rsiL(c, 14); a.lastInd = x; return x != null && (a.cond === 'rsi>=' ? x >= v : x <= v); }
    if (/^[xy](sma|ema)$/.test(a.cond)) {
      const n = Math.max(2, Math.round(v)); const ma = a.cond.slice(1) === 'sma' ? smaL(c, n) : (emaS(c, n).slice(-1)[0]); if (ma == null) { return false; }
      const side = px > ma ? 1 : px < ma ? -1 : 0; const was = a.lastSide; a.lastSide = side; a.lastInd = ma;
      return was != null && (a.cond[0] === 'x' ? was <= 0 && side > 0 : was >= 0 && side < 0);
    }
    if (a.cond === 'macdup' || a.cond === 'macddn') {
      const f12 = emaS(c, 12); const s26 = emaS(c, 26); if (!s26.length) { return false; } const m = s26.map((x, i) => f12[i + 14] - x); const sig = emaS(m, 9); if (!sig.length) { return false; }
      const d = m[m.length - 1] - sig[sig.length - 1]; const side = d > 0 ? 1 : d < 0 ? -1 : 0; const was = a.lastSide; a.lastSide = side;
      return was != null && (a.cond === 'macdup' ? was <= 0 && side > 0 : was >= 0 && side < 0);
    }
    if (a.cond === 'bbup' || a.cond === 'bbdn') { const n = 20; if (c.length < n) { return false; } const w = c.slice(-n); const m = w.reduce((s, x) => s + x, 0) / n; const sd = Math.sqrt(w.reduce((s, x) => s + (x - m) * (x - m), 0) / n); return a.cond === 'bbup' ? px > m + 2 * sd : px < m - 2 * sd; }
    return false;
  }
  if (!STS.embedded) setInterval(() => {
    const all = alerts(); if (!all.length) { return; } let ch = false; const now = Date.now();
    all.forEach((a) => {
      if (!a.on) { return; }
      if (a.until && now > a.until) { a.on = false; a.expired = true; ch = true; return; }
      const r = row(a.sym); if (!r || !(r[3] > 0)) { return; }
      let hit = false; try { hit = test(a, r); } catch (e) { hit = false; }
      a.lastPx = r[3]; ch = true;
      if (hit && !a.armedOff) { a.hits = (a.hits || 0) + 1; a.last = now; fire(a, r, condTxt(a) + ' · ' + T('Last') + ' ' + f.num(r[3]) + (a.lastInd != null ? ' · ' + Number(a.lastInd).toFixed(2) : '')); if (a.repeat === 'once') { a.on = false; } else { a.armedOff = true; } }
      else if (!hit && a.armedOff) { a.armedOff = false; }   // "every time": fires again after the condition was false
    });
    if (ch) { STS.store.set(AK, all); }
  }, 2000);
  function openAlerts() {
    let tab = 'list'; let grpF = ''; let q = '';
    try { if (window.Notification && Notification.permission === 'default') { Notification.requestPermission(); } } catch (e) { /* none */ }
    STS.panel({ id: 'alerts', title: 'Alert manager', w: 980, h: 580, every: 4000, tools(bar, ctx) {
      bar.appendChild(el('button', { type: 'button', class: 'sx-btn sx-sm sx-primary', text: '+ ' + T('New alert'), on: { click: () => alertDialog({ sym: STS.link.get('all') || '' }) } }));
      const seg = el('div', { class: 'sx-seg' }); [['list', 'Alerts'], ['log', 'History']].forEach((s) => { const bt = el('button', { type: 'button', class: 'sx-seg-b' + (tab === s[0] ? ' on' : ''), text: T(s[1]) }); bt.onclick = () => { tab = s[0]; seg.querySelectorAll('button').forEach((x) => x.classList.remove('on')); bt.classList.add('on'); ctx.refresh(); }; seg.appendChild(bt); }); bar.appendChild(seg);
      const qi = el('input', { class: 'sx-input sx-sm', placeholder: T('Search'), style: 'width:110px' }); qi.oninput = () => { q = qi.value.trim().toUpperCase(); ctx.refresh(); }; bar.appendChild(qi);
      bar.appendChild(el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('More') + ' ▾', on: { click: (e) => { const r = e.currentTarget.getBoundingClientRect(); const groups = Array.from(new Set(alerts().map((a) => a.group || '').filter(Boolean))); STS.menu(r.left, r.bottom + 2, [
        { label: T('Enable all'), run: () => saveAlerts(alerts().map((a) => Object.assign(a, { on: true, armedOff: false }))) },
        { label: T('Disable all'), run: () => saveAlerts(alerts().map((a) => Object.assign(a, { on: false }))) },
        { label: T('Delete triggered and expired'), danger: true, run: () => saveAlerts(alerts().filter((a) => a.on || !(a.hits || a.expired))) },
        '-', { header: T('Group') }, { label: T('All groups'), checked: !grpF, run: () => { grpF = ''; ctx.refresh(); } }].concat(groups.map((g) => ({ label: g, checked: grpF === g, run: () => { grpF = g; ctx.refresh(); } }))).concat(['-',
        { label: T('Export') + ' (JSON)', run: () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ kind: 'sts-alerts', alerts: alerts() }, null, 1)], { type: 'application/json' })), download: 'STS_alerts.json' }); document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 500); } },
        { label: T('Import') + '…', run: () => { const i = el('input', { type: 'file', accept: '.json' }); i.onchange = () => { const fl = i.files[0]; if (!fl) { return; } fl.text().then((t) => { try { const o = JSON.parse(t); const list = Array.isArray(o) ? o : o.alerts || []; const all = alerts(); list.forEach((x) => { if (x && x.sym && x.cond) { all.push(Object.assign({}, x, { id: STS.uid('al'), armedOff: false })); } }); saveAlerts(all); STS.toast(T('Import') + ' · ' + list.length, 'success'); } catch (err) { STS.toast(err.message, 'error'); } }); }; i.click(); } }])); } } }));
      STS.on('alerts', () => ctx.refresh());
    }, render(b) {
      b.textContent = '';
      if (tab === 'log') { b.appendChild(LOG.length ? table(['Time', 'Symbol', 'Alert'], LOG.filter((l) => !q || l.sym.indexOf(q) >= 0).map((l) => [f.date(l.t) + ' ' + f.time(l.t), l.sym, l.msg])) : empty('No alerts yet.')); return; }
      const all = alerts().filter((a) => (!grpF || a.group === grpF) && (!q || a.sym.indexOf(q) >= 0)); const on = all.filter((a) => a.on).length;
      b.appendChild(el('div', { class: 'sx-kpis' }, [['Alerts', alerts().length], ['Active', on], ['Triggered', alerts().filter((a) => a.hits).length], ['Expired', alerts().filter((a) => a.expired).length]].map((k) => el('div', { class: 'sx-kpi' }, [el('span', { text: T(k[0]) }), el('b', { class: 'sx-num', text: String(k[1]) })]))));
      if (!all.length) { b.appendChild(empty('No alerts yet.')); return; }
      b.appendChild(table(['Enabled', 'Symbol', 'Condition', 'Last', 'Group', 'Repeat', 'Expires', 'Triggered', ''], all.map((a) => {
        const r = row(a.sym); const cb = el('input', { type: 'checkbox', checked: !!a.on }); cb.onchange = () => { const x = alerts(); const i = x.findIndex((z) => z.id === a.id); x[i].on = cb.checked; x[i].armedOff = false; x[i].expired = false; saveAlerts(x); };
        return [cb, a.sym, condTxt(a), r ? f.num(r[3]) : '—', a.group || '', T(a.repeat === 'every' ? 'Every time' : 'Once'), a.until ? f.date(a.until) + (a.expired ? ' ✕' : '') : '—', a.last ? f.time(a.last) + ' ×' + a.hits : '—',
          el('span', { class: 'sx-row' }, [el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Edit'), on: { click: () => alertDialog(a) } }), el('button', { type: 'button', class: 'sx-btn sx-sm', text: '⧉', title: T('Copy'), on: { click: () => STS.alerts.add(Object.assign({}, a, { id: undefined, hits: 0, last: null, armedOff: false })) } }), el('button', { type: 'button', class: 'sx-btn sx-sm sx-danger', text: T('Delete'), on: { click: () => saveAlerts(alerts().filter((z) => z.id !== a.id)) } })])];
      }), { right: [3] }));
    } });
  }

  // ---------------- G18 company information ----------------
  function openCompany(sym, tab) {
    STS.panel({ id: 'company', title: 'Company information', w: 760, h: 600, sym: sym || STS.link.get('all') || '1120', every: 5000, render(b, ctx) {
      b.textContent = ''; const r = row(ctx.sym); const S = SEC();
      if (!r) { b.appendChild(empty('No data yet')); return; }
      let L = { bars: [] }; try { L = window.__stsChartSeries(ctx.sym, '1D', '1Y'); } catch (e) { /* none */ }
      const bars = L.live ? L.bars : []; const hi = bars.length ? Math.max(...bars.map((q) => q[3])) : null; const lo = bars.length ? Math.min(...bars.map((q) => q[4])) : null;
      const ret = (k) => (k > 0 && bars.length > k ? ((bars[bars.length - 1][5] / bars[bars.length - 1 - k][5]) - 1) * 100 : null);
      b.appendChild(el('div', { class: 'sx-co-head' }, [el('div', {}, [el('div', { class: 'sx-co-sym', text: r[0] }), el('div', { class: 'sx-co-name', text: r[1] })]), el('div', { class: 'sx-co-px' }, [el('b', { class: 'sx-num', text: f.num(r[3]) }), el('span', { class: tone(r[4]), text: f.chg(r[5]) + ' (' + f.pct(r[4]) + ')' })])]));
      b.appendChild(el('div', { class: 'sx-kpis' }, [
        ['Sector', S ? secName(S.sector(r[0])) : '—'], ['Market', S ? ({ main: 'Main Market', nomu: 'Nomu-Parallel', sukuk: 'Sukuk & Bonds', futures: 'Futures', options: 'Options' })[S.market(r)] : '—'], ['Type', S ? S.type(r).toUpperCase() : '—'],
        ['Open', f.num(r[13])], ['High', f.num(r[14])], ['Low', f.num(r[15])], ['Prev close', f.num(r[16])], ['Volume', f.big(r[10])], ['Turnover', f.big(r[11])], ['Net cash', f.big(r[17])],
        ['52W high', hi == null ? '—' : f.num(hi)], ['52W low', lo == null ? '—' : f.num(lo)], ['1M', ret(21) == null ? '—' : f.pct(ret(21))], ['3M', ret(63) == null ? '—' : f.pct(ret(63))], ['1Y', ret(bars.length - 1) == null ? '—' : f.pct(ret(bars.length - 1))],
      ].map((q) => el('div', { class: 'sx-kpi' }, [el('span', { text: T(q[0]) }), el('b', { class: 'sx-num', text: String(q[1]) })]))));
      const cv = el('canvas', { class: 'sx-canvas', style: 'height:180px' }); b.appendChild(cv); requestAnimationFrame(() => lineChart(cv, [{ color: COLORS[0], pts: bars.map((q) => q[5]) }], { labels: bars.map((q) => q[6]), empty: 'History loads from DFN after sign-in' }));
      const peers = S ? rows().filter((x) => x[0] !== r[0] && S.sector(x[0]) === S.sector(r[0])).sort((a, c) => (c[11] || 0) - (a[11] || 0)).slice(0, 8) : [];
      if (peers.length) { b.appendChild(el('div', { class: 'sx-h', text: T('Sector') + ' · ' + secName(S.sector(r[0])) })); b.appendChild(table(['Symbol', 'Name', 'Last', 'Change %', 'Turnover'], peers.map((p) => [p[0], p[1], f.num(p[3]), { t: f.pct(p[4]), cls: tone(p[4]) }, f.big(p[11])]), { right: [2, 3, 4], dense: true, click: (i) => ctx.setSym(peers[i][0]) })); }
      b.appendChild(el('div', { class: 'sx-row', style: 'margin-top:10px' }, [
        el('button', { type: 'button', class: 'sx-btn sx-ai', text: '✦ ' + T('Ask AI about this company'), on: { click: () => { const w = watch(); STS.open('watch'); setTimeout(() => { try { w.setState({ aiSym: r[0], sel: r[0] }); w.openAI('Company profile of ' + r[1] + ' (' + r[0] + '): business, sector, recent trading, key levels, and what to watch' + (tab ? ' · ' + tab : '')); } catch (e) { /* none */ } }, 300); } } }),
        el('button', { type: 'button', class: 'sx-btn', text: T('Compare'), on: { click: () => openCompare([r[0], 'TASI']) } }),
        el('button', { type: 'button', class: 'sx-btn', text: T('Alert'), on: { click: () => STS.alerts.edit(r[0]) } }),
      ]));
      const SX = 'https://www.saudiexchange.sa/wps/portal/saudiexchange/hidden/company-profile-main/?companySymbol=' + encodeURIComponent(r[0]);
      const openX = (what) => { try { window.open(SX + (what ? '#' + what : ''), 'sts-company-' + r[0], 'popup=yes,width=1180,height=860'); } catch (e) { /* blocked */ } };
      const ai = (q2) => { const w = watch(); STS.open('watch'); setTimeout(() => { try { w.setState({ aiSym: r[0], sel: r[0] }); w.openAI(q2); } catch (e) { /* none */ } }, 300); };
      b.appendChild(el('div', { class: 'sx-h', text: T('Company') }));
      b.appendChild(el('div', { class: 'sx-cols2' }, [['Company profile', 'Business, sector, listing, contact', 'profile'], ['Board of directors', 'Chairman, members, executive management', 'board'], ['Major shareholders', 'Ownership structure and owners above 5%', 'shareholders'], ['Financial statements', 'Quarterly and annual results, ratios', 'financials'], ['Corporate actions & dividends', 'Dividends, bonus shares, rights issues', 'actions'], ['Announcements', 'Latest disclosures on Saudi Exchange', 'announcements']].map((x) => el('div', { class: 'sx-kpi', style: 'gap:6px' }, [el('b', { text: T(x[0]) }), el('span', { style: 'text-transform:none;letter-spacing:0', text: T(x[1]) }), el('span', { class: 'sx-row' }, [el('button', { type: 'button', class: 'sx-btn sx-sm sx-primary', text: T('Saudi Exchange') + ' ↗', on: { click: () => openX(x[2]) } }), el('button', { type: 'button', class: 'sx-btn sx-sm sx-ai', text: '✦ AI', on: { click: () => ai(T(x[0]) + ': ' + r[1] + ' (' + r[0] + ', Tadawul). Give the latest facts you know and say when they may be out of date.') } })])]))));
      b.appendChild(el('div', { class: 'sx-note', text: 'Saudi Exchange buttons open the official company pages (profile, board, shareholders, financials, corporate actions, announcements). The DFN live feed used by this app does not carry these details. AI answers come from the AI model, not from DFN: check them on Saudi Exchange.' }));
    } });
  }

  // ---------------- G19 trading monitor ----------------
  function openMonitor() {
    const cfg = Object.assign({ big: 1000000, jump: 1.5, mins: 5, kinds: { big: true, jump: true, hl: true, lim: true } }, STS.store.get('sts.monitor', {}) || {});
    const events = []; const seen = new Set(); const hiLo = {}; let lastN = 0;
    const scan = () => {
      const tp = tape(); if (tp.length === lastN) { return; } lastN = tp.length;
      const recent = tp.slice(0, 2000);
      recent.slice().reverse().forEach((t) => {
        const id = t.t + '|' + t.sym + '|' + t.price + '|' + t.qty; if (seen.has(id)) { return; } seen.add(id);
        const r = row(t.sym);
        if (cfg.kinds.big && t.val >= cfg.big) { events.unshift({ t: t.t, sym: t.sym, kind: 'Big trades', txt: f.int(t.qty) + ' @ ' + f.num(t.price) + ' = ' + f.big(t.val) + ' SAR · ' + t.side, cls: t.side === 'Buy' ? 'sx-up' : 'sx-dn' }); }
        if (cfg.kinds.jump) { const s0 = tsec(t.t) - cfg.mins * 60; const old = recent.find((x) => x.sym === t.sym && tsec(x.t) <= s0); if (old && old.price) { const ch = (t.price / old.price - 1) * 100; if (Math.abs(ch) >= cfg.jump) { events.unshift({ t: t.t, sym: t.sym, kind: 'Price jumps', txt: f.pct(ch) + ' in ' + cfg.mins + ' min · ' + f.num(old.price) + ' → ' + f.num(t.price), cls: tone(ch) }); } } }
        if (cfg.kinds.hl && r) { const h = hiLo[t.sym] || (hiLo[t.sym] = { h: r[14] || t.price, l: r[15] || t.price }); if (t.price > h.h) { h.h = t.price; events.unshift({ t: t.t, sym: t.sym, kind: 'New highs / lows', txt: 'New day high ' + f.num(t.price), cls: 'sx-up' }); } if (t.price < h.l) { h.l = t.price; events.unshift({ t: t.t, sym: t.sym, kind: 'New highs / lows', txt: 'New day low ' + f.num(t.price), cls: 'sx-dn' }); } }
        if (cfg.kinds.lim && r && r[16]) { const ch = (t.price / r[16] - 1) * 100; if (Math.abs(ch) >= 9.9) { events.unshift({ t: t.t, sym: t.sym, kind: 'Limit up / down', txt: (ch > 0 ? 'Limit up ' : 'Limit down ') + f.pct(ch), cls: tone(ch) }); } }
      });
      if (events.length > 1500) { events.length = 1500; } if (seen.size > 60000) { seen.clear(); }
    };
    STS.panel({ id: 'monitor', title: 'Trading monitor', w: 860, h: 560, every: 1500, tools(bar, ctx) {
      [['big', 'Big trades'], ['jump', 'Price jumps'], ['hl', 'New highs / lows'], ['lim', 'Limit up / down']].forEach((k) => { const cb = el('input', { type: 'checkbox', checked: !!cfg.kinds[k[0]] }); cb.onchange = () => { cfg.kinds[k[0]] = cb.checked; STS.store.set('sts.monitor', cfg); ctx.refresh(); }; bar.appendChild(el('label', { class: 'sx-check sx-sm' }, [cb, el('span', { text: T(k[1]) })])); });
      const big = el('select', { class: 'sx-select', title: T('Big trades') }, [[250000, '≥ 250K'], [500000, '≥ 500K'], [1000000, '≥ 1M'], [5000000, '≥ 5M']].map((x) => el('option', { value: x[0], text: x[1] }))); big.value = String(cfg.big); big.onchange = () => { cfg.big = Number(big.value); STS.store.set('sts.monitor', cfg); }; bar.appendChild(big);
    }, render(b) {
      scan(); b.textContent = '';
      const ev = events.filter((e) => cfg.kinds[{ 'Big trades': 'big', 'Price jumps': 'jump', 'New highs / lows': 'hl', 'Limit up / down': 'lim' }[e.kind]]);
      if (!ev.length) { b.appendChild(empty(live() ? 'Waiting for live trades…' : 'No live trades yet. Connect the DFN Client API to see the liquidity flow.')); return; }
      b.appendChild(table(['Time', 'Symbol', 'Type', ''], ev.slice(0, 400).map((e) => { const r = row(e.sym); return [e.t, e.sym + (r ? ' ' + r[1] : ''), T(e.kind), { t: e.txt, cls: e.cls }]; }), { dense: true, click: (i) => STS.link.set('all', ev[i].sym, 'monitor') }));
    } });
  }

  // ---------------- G5 / G15 live Excel file + Excel report ----------------
  // The app writes the live prices to a CSV file (File System Access); the "Excel live link" (STS-Excel-Bridge.ps1,
  // Windows PowerShell + Excel automation, no add-in) puts that file into the "STS Live" sheet every second.
  // The old "Link to Excel (live)" wrote RTD("DirectFN.STS.RTD") formulas for a data server that does not exist (#N/A).
  const XLP = Object.assign({ every: 1, scope: 'watch', auto: true }, STS.store.get('sts.excel', {}) || {});
  const XL = { handle: null, timer: null, every: XLP.every, scope: XLP.scope, last: '', n: 0, err: '', sig: '' };
  const xlSave = () => STS.store.set('sts.excel', { every: XL.every, scope: XL.scope, auto: XLP.auto });
  // keep the picked file between sessions (IndexedDB holds the file handle; the browser asks again with one click)
  const xdb = () => new Promise((res, rej) => { try { const r = indexedDB.open('sts-excel', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  const xlKeep = async (h) => { try { const db = await xdb(); await new Promise((res) => { const tx = db.transaction('h', 'readwrite'); if (h) { tx.objectStore('h').put(h, 'file'); } else { tx.objectStore('h').delete('file'); } tx.oncomplete = res; tx.onerror = res; }); db.close(); } catch (e) { /* none */ } };
  const xlLoad = async () => { try { const db = await xdb(); const h = await new Promise((res) => { const rq = db.transaction('h').objectStore('h').get('file'); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => res(null); }); db.close(); return h; } catch (e) { return null; } };
  // 1.9.5: a worker clock (STS.ticker, 77-excel-live.js) so a hidden / minimised window still writes every second
  const xlStop = () => { if (XL.timer && XL.timer.stop) { XL.timer.stop(); } else { clearInterval(XL.timer); } XL.timer = null; };
  function xlStart() { xlStop(); XL.timer = STS.ticker ? STS.ticker(Math.max(1, XL.every) * 1000, xlWrite) : setInterval(xlWrite, Math.max(1, XL.every) * 1000); XL.sig = ''; xlWrite(); }
  async function xlResume(ask) {
    const h = XL.handle || await xlLoad(); if (!h) { return false; }
    let p = 'denied'; try { p = await h.queryPermission({ mode: 'readwrite' }); if (p !== 'granted' && ask) { p = await h.requestPermission({ mode: 'readwrite' }); } } catch (e) { p = 'denied'; }
    if (p !== 'granted') { XL.handle = h; return false; }
    XL.handle = h; xlStart(); return true;
  }
  STS.ready(() => setTimeout(async () => {
    if (STS.embedded || !XLP.auto || !window.showSaveFilePicker) { return; }
    if (await xlResume(false)) { return; }
    if (XL.handle) { STS.toast('Excel live link: ' + XL.handle.name, { timeout: 0, action: { label: 'Resume', run: () => xlResume(true) } }); }
  }, 2500));
  async function xlWrite() {
    if (!XL.handle) { return; }
    try {
      const w = watch(); const st = w.state || {}; const all = rows(); const pins = st.pins || [];
      let shown = null; try { const v = VW.watch.inst && VW.watch.inst.__lastRows; shown = v || null; } catch (e) { shown = null; }
      const list = XL.scope === 'all' ? all : XL.scope === 'my' ? all.filter((r) => pins.indexOf(r[0]) >= 0) : XL.scope === 'watch' ? (shown && shown.length ? shown : all) : all.filter((r) => r[0] === st.sel);
      const head = ['Symbol', 'Name', 'Last', 'Change', 'Change %', 'Bid', 'Offer', 'Bid Qty', 'Offer Qty', 'Volume', 'Turnover', 'Open', 'High', 'Low', 'Prev Close', 'Net Cash', 'Cash Map %', 'Sector', 'Updated'];
      const now = new Date().toTimeString().slice(0, 8); const S = SEC();
      const clean = (v) => String(v == null ? '' : v).replace(/[\u2212\u2012\u2013\u2014]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u2605\u2606\u25CF\u25B2\u25BC]/g, '').replace(/[\r\n\t]+/g, ' ').trim();
      const q = (v) => '"' + clean(v).replace(/"/g, '""') + '"';
      const n2 = (v, d) => (v == null || !isFinite(v) ? '' : String(Math.round(Number(v) * Math.pow(10, d)) / Math.pow(10, d)));
      const lines = [head.join(',')].concat(list.map((r) => [q(r[0]), q(r[1]), n2(r[3], 2), n2(r[5], 2), n2(r[4], 2), n2(r[7], 2), n2(r[8], 2), n2(r[6], 0), n2(r[9], 0), n2(r[10], 0), n2(r[11], 2), n2(r[13], 2), n2(r[14], 2), n2(r[15], 2), n2(r[16], 2), n2(r[17], 2), n2(r[12], 2), q(S ? (STS.tdwl.names()[S.sector(r[0])] || '') : ''), now].join(',')));
      const body = lines.slice(1).map((l) => l.slice(0, l.lastIndexOf(','))).join('\n');   // same prices: no rewrite
      if (body === XL.sig && XL.n) { return; } XL.sig = body;
      const ws = await XL.handle.createWritable(); await ws.write('﻿' + lines.join('\r\n')); await ws.close();
      XL.last = now; XL.n += 1; XL.err = '';
    } catch (e) { XL.err = e.message || String(e); if (/permission|NotAllowed/i.test(XL.err)) { xlStop(); } }
  }
  function openExcel() {
    STS.panel({ id: 'excel', title: 'Live Excel', w: 640, h: 470, every: 1000, render(b, ctx) {
      if (b.__built) { b.querySelector('.sx-xl-st').textContent = XL.handle ? '● ' + (XL.timer ? 'LIVE' : 'STOPPED') + ' · ' + XL.handle.name + ' · ' + XL.n + ' updates · last ' + (XL.last || '—') + (XL.err ? ' · ' + XL.err : '') : 'No file picked yet'; return; }
      b.__built = true; b.textContent = '';
      const scope = el('select', { class: 'sx-select' }, [['watch', 'Market Watch list (as shown)'], ['my', '★ My Watch'], ['all', 'All symbols'], ['view', 'Selected symbol']].map((x) => el('option', { value: x[0], text: T(x[1]) }))); scope.value = XL.scope; scope.onchange = () => { XL.scope = scope.value; xlSave(); XL.sig = ''; xlWrite(); };
      const every = el('select', { class: 'sx-select' }, [1, 2, 5, 10, 30].map((s) => el('option', { value: s, text: s + ' s' }))); every.value = String(XL.every); every.onchange = () => { XL.every = Number(every.value); xlSave(); if (XL.timer) { xlStart(); } };
      const auto = el('input', { type: 'checkbox', checked: XLP.auto }); auto.onchange = () => { XLP.auto = auto.checked; xlSave(); };
      const start = () => { xlStart(); ctx.refresh(); };
      const pickFile = async () => {
        try {
          if (!window.showSaveFilePicker) { STS.toast('This window cannot write files (needs Microsoft Edge or Google Chrome).', 'error'); return; }
          XL.handle = await window.showSaveFilePicker({ suggestedName: 'STS_Live.csv', startIn: 'documents', types: [{ description: 'CSV for Excel', accept: { 'text/csv': ['.csv'] } }] });
          xlKeep(XL.handle); start();
        } catch (e) { if (e.name !== 'AbortError') { STS.toast(e.message, 'error'); } }
      };
      const bridgeBtn = el('button', { type: 'button', class: 'sx-btn', text: T('Save the Excel live link'), on: { click: () => { const a = el('a', { href: 'STS-Excel-Bridge.ps1', download: 'STS-Excel-Bridge.ps1' }); document.body.appendChild(a); a.click(); a.remove(); } } });
      b.appendChild(el('div', { class: 'sx-form' }, [
        el('div', { class: 'sx-f' }, [el('span', { text: T('Symbols') }), scope]), el('div', { class: 'sx-f' }, [el('span', { text: T('Every') }), every]),
        el('label', { class: 'sx-check' }, [auto, el('span', { text: T('Keep the link on when the app starts') })]),
        el('div', { class: 'sx-row' }, [el('button', { type: 'button', class: 'sx-btn sx-primary', text: T('Pick a file'), on: { click: pickFile } }), el('button', { type: 'button', class: 'sx-btn', text: T('Start'), on: { click: () => { if (XL.handle) { xlResume(true).then((ok) => { if (!ok) { pickFile(); } else { ctx.refresh(); } }); } else { pickFile(); } } } }), el('button', { type: 'button', class: 'sx-btn', text: T('Stop'), on: { click: () => { xlStop(); ctx.refresh(); } } }), el('button', { type: 'button', class: 'sx-btn', text: T('Excel report'), on: { click: excelReport } })]),
        el('div', { class: 'sx-xl-st sx-num', style: 'margin:8px 0' }),
        el('div', { class: 'sx-h', text: T('Live in Excel (every second)') }),
        el('ol', { class: 'sx-steps' }, [
          'Pick a file here (Documents\\STS_Live.csv). The app writes the live prices into it every second while it is open.',
          'Start the Excel live link: Start menu › DirectFN › Excel live link (installed with Smart Ticker), or save it with the button below and right-click it › Run with PowerShell.',
          'Excel opens (or uses the workbook you have open) and fills the "STS Live" sheet every second. Keep the small live-link window open.',
          'Point your formulas, pivots and charts at the "STS Live" sheet, for example =VLOOKUP("1120",\'STS Live\'!A:S,3,FALSE) for the last price of 1120. They update live.',
        ].map((s) => el('li', { text: s }))),
        el('div', { class: 'sx-row' }, [bridgeBtn]),
        el('div', { class: 'sx-note', text: 'Without the live link, Excel can still read the file: Data › From Text/CSV, then Query Properties › Refresh every 1 minute. The Excel live link needs no add-in and nothing to install in Excel.' }),
      ]));
      ctx.refresh();
    } });
  }
  function excelReport() {
    const w = watch(); if (!w.xlsxBlob || !w.saveBlob) { STS.toast('Excel export is not available', 'error'); return; }
    const all = rows(); const S = SEC(); const DATE = new Date().toISOString().slice(0, 10);
    const quotes = [['Symbol', 'Name', 'Sector', 'Last', 'Change', 'Change %', 'Volume', 'Turnover', 'Net cash', 'Cash map %']].concat(all.map((r) => [r[0], r[1], S ? secName(S.sector(r[0])) : '', r[3], r[5], r[4], r[10], r[11], r[17], r[12]]));
    const sect = [['Sector', 'Change %', 'Stocks', 'Up', 'Down', 'Turnover', 'Net cash']].concat(sectorStats().filter((s) => s.n).map((s) => [secName(s.k), Number(s.pct.toFixed(2)), s.n, s.up, s.dn, Math.round(s.tov), Math.round(s.net)]));
    const tp = [['Time', 'Symbol', 'Name', 'Price', 'Quantity', 'Value', 'Side']].concat(tape().slice(0, 50000).map((t) => [t.t, t.sym, t.name, t.price, t.qty, Math.round(t.val * 100) / 100, t.side]));
    const ok = w.saveBlob(w.xlsxBlob([{ name: 'Quotes', rows: quotes, widths: [10, 34, 26, 10, 10, 10, 14, 16, 16, 12] }, { name: 'Sectors', rows: sect, widths: [36, 10, 8, 8, 8, 16, 16] }, { name: 'Trades', rows: tp, widths: [10, 10, 30, 10, 12, 14, 8] }]), 'STS_Report_' + DATE + '.xlsx');
    STS.toast(ok ? 'Saved STS_Report_' + DATE + '.xlsx · Insert › Recommended Charts in Excel draws charts from any sheet' : 'Saving files is blocked here', ok ? 'success' : 'error');
  }

  // ---------------- actions: right-click menu, main menus ----------------
  const ACT = {
    ilt: (s) => openLiquidity(s), cf: null, tm: () => openMonitor(),
    cmpT: (s) => openCompare([s, 'TASI']), cmpS: (s) => openCompare([s, 'TASI']), cmpP: (s) => { const S = SEC(); const p = S ? rows().filter((r) => r[0] !== s && S.sector(r[0]) === S.sector(s)).sort((a, c) => (c[11] || 0) - (a[11] || 0)).slice(0, 3).map((r) => r[0]) : []; openCompare([s].concat(p)); }, cmpX: (s) => openCompare([s]),
    news: (s) => openCompany(s, 'news'), ann: (s) => openCompany(s, 'announcements'), expP: (s) => openCompany(s), expF: (s) => openCompany(s, 'financials'), expC: (s) => openCompany(s, 'dividends'), expO: (s) => openCompany(s, 'shareholders'), expI: (s) => openCompany(s, 'insiders'), expS: (s) => openCompany(s), expX: (s) => openCompany(s),
    alert: (s) => STS.alerts.edit(s), ord: () => { if (STS.cloud && STS.cloud.openWallet) { STS.cloud.openWallet(); return true; } return false; },
    note: (s) => { STS.prompt(T('Note') + ' · ' + s, T('Note'), (STS.store.get('sts.notes', {}) || {})[s] || '').then((v) => { if (v != null) { const n = STS.store.get('sts.notes', {}) || {}; n[s] = v; STS.store.set('sts.notes', n); } }); },
    sectors: () => openSectors(), index: (s) => openIndex(s && /^(TASI|NOMUC)$/i.test(s) ? s : 'TASI'), nomu: () => openIndex('NOMUC'), liquidity: (s) => openLiquidity(s), compare: (s) => openCompare(s ? [s, 'TASI'] : null), alerts: () => openAlerts(), company: (s) => openCompany(s), monitor: () => openMonitor(), excel: () => openExcel(), report: () => excelReport(),
    mts: () => { const w = watch(); STS.open('watch'); setTimeout(() => w.openWin('mts', (w.state || {}).sel || '1020'), 200); },
    win: (s, x) => { const w = watch(); STS.open('watch'); setTimeout(() => w.openWin(x.type, s || (w.state || {}).sel || '1020', x.extra), 200); },
    detachChart: () => STS.detach.screen('chart'), detachWatch: () => STS.detach.screen('watch'),
  };
  STS.action = function action(id, sym, ctx) { const fn = ACT[id]; if (!fn) { return false; } const r = fn(sym, ctx || {}); return r !== false; };
  STS.excel = { state: XL, write: xlWrite, start: xlStart, resume: xlResume, open: openExcel };
  STS.screens = { openSectors, openIndex, openLiquidity, openCompare, openAlerts, openCompany, openMonitor, openExcel, excelReport };

  // G22: a "Windows" menu in the top bar with every floating window and screen; items run 'sts:<action>'
  const W = VW.watch.cls.prototype;
  const MENU = () => ({ id: 'windows', label: 'Windows', ar: 'النوافذ', mn: 0, kind: 'list', hidden: false, sections: [
    { id: 'windows/quote', title: 'Floating windows', ar: 'النوافذ العائمة', hidden: false, items: [['dq', 'Detail quote', 'عرض السعر التفصيلي', 'win:dq'], ['dbp', 'Depth by price', 'العمق حسب السعر', 'win:dbp'], ['dbo', 'Depth by order', 'العمق حسب الأوامر', 'win:dbo'], ['ts', 'Time and Sales', 'سجل الصفقات', 'win:ts'], ['cf', 'Cash flow', 'التدفق النقدي', 'win:cf'], ['pc', 'Pro Chart window', 'نافذة الرسم البياني', 'win:pc'], ['mts', 'Market Time & Sales (all trades)', 'صفقات السوق (كل الصفقات)', 'win:mts']] },
    { id: 'windows/market', title: 'Market', ar: 'السوق', hidden: false, items: [['sectors', 'Sector indices', 'مؤشرات القطاعات', 'sts:sectors'], ['index', 'TASI index details', 'تفاصيل مؤشر تاسي', 'sts:index'], ['nomu', 'NOMUC index details', 'تفاصيل مؤشر نمو', 'sts:nomu'], ['liquidity', 'Liquidity flow', 'تدفق السيولة', 'sts:liquidity'], ['monitor', 'Trading monitor', 'مراقب التداول', 'sts:monitor'], ['compare', 'Compare', 'مقارنة', 'sts:compare']] },
    { id: 'windows/tools', title: 'Tools', ar: 'الأدوات', hidden: false, items: [['company', 'Company information', 'معلومات الشركة', 'sts:company'], ['alerts', 'Alert manager', 'إدارة التنبيهات', 'sts:alerts'], ['excel', 'Live Excel file', 'ملف إكسل مباشر', 'sts:excel'], ['report', 'Excel report', 'تقرير إكسل', 'sts:report'], ['detachChart', 'Pro Chart in its own window', 'الرسم البياني في نافذة مستقلة', 'sts:detachChart'], ['detachWatch', 'Market Watch in its own window', 'مراقبة السوق في نافذة مستقلة', 'sts:detachWatch']] },
  ].map((s) => Object.assign(s, { items: s.items.map((x) => ({ id: 'windows.' + x[0], label: x[1], ar: x[2], key: '', hint: '', act: x[3], hidden: false, sub: [] })) })) });
  const add17 = (tree) => { if (tree && Array.isArray(tree.menus) && !tree.menus.some((m) => m.id === 'windows')) { const i = tree.menus.findIndex((m) => m.id === 'view'); tree.menus.splice(i >= 0 ? i : tree.menus.length, 0, MENU()); } return tree; };
  if (W.__msSimple && !W.__sts17menu) {
    const s0 = W.__msSimple; W.__msSimple = function () { return add17(s0.apply(this, arguments)); };
    const m0 = W.__msMigrate; W.__msMigrate = function (tree) { m0.call(this, tree); add17(tree); };
    const r0 = W.__msRun; W.__msRun = function (it) { const act = (it && it.act) || ''; if (/^sts:/.test(act)) { this.setState({ menu: '', msFly: '' }); STS.action(act.slice(4), (this.state || {}).sel || '', { src: 'menu' }); return; } return r0.call(this, it); };
    const a0 = W.__msActions; if (a0) { W.__msActions = function () { return a0.call(this).concat(MENU().sections.reduce((acc, s) => acc.concat(s.items.filter((x) => /^sts:/.test(x.act)).map((x) => [x.act, x.label, 'Windows'])), [])); }; }
    const f0 = W.__fnOn; if (f0) { W.__fnOn = function (act) { return /^sts:/.test(act || '') ? true : f0.call(this, act); }; }
    // menus already saved in this browser get the Windows menu too
    const t0 = W.__msTree; W.__msTree = function () { const t = t0.call(this); add17(t); return t; };
    W.__sts17menu = 1;
  }
  // G5: the old "Link to Excel (live)" (RTD formulas for a server that does not exist) opens the working live link;
  // Market Watch remembers the rows it shows, for "Market Watch list (as shown)"
  if (W.openXport && !W.__stsXl) { const ox = W.openXport; W.openXport = function (o) { if (o && o.tab === 'link') { this.setState({ menu: '', ctx: '' }); openExcel(); return; } return ox.apply(this, arguments); }; W.__stsXl = 1; }
  if (W.__mwGrid && !W.__stsShown) { const g0 = W.__mwGrid; W.__mwGrid = function (shown) { this.__lastRows = shown; return g0.apply(this, arguments); }; W.__stsShown = 1; }
  STS.i18n.add({ 'Save the Excel live link': 'حفظ رابط إكسل المباشر', 'Keep the link on when the app starts': 'إبقاء الرابط فعالاً عند تشغيل التطبيق', 'Live in Excel (every second)': 'مباشر في إكسل (كل ثانية)', 'Symbols': 'الرموز', 'Market Watch list (as shown)': 'قائمة مراقبة السوق (كما تظهر)', 'All symbols': 'كل الرموز', 'Selected symbol': 'الرمز المحدد', 'Resume': 'استئناف' });
  STS.i18n.add({ 'Floating windows': 'النوافذ العائمة', 'Tools': 'الأدوات' });
})();

