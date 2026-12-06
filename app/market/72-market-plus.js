/* STS 1.9 — market windows and data (owner's list 2026-11-19, items 12–15, 17–19)
 *  12 Market › Market overview: indices, sectors and cash-flow details in one window, with a right-click menu on every row
 *  13 Market › Top stocks: gainers, losers, most active (value, volume, trades), top cash in / out — Main or Nomu
 *  14 Market › News & announcements: the official Saudi Exchange news and company announcements, today's market events
 *     worked out from the live trades, and an AI summary (the DFN feed in this app carries no news text — the window says so)
 *  15 Analyze › Volume watcher: volume now against the stock's own pace (last 5 / 15 min vs the session) and against its
 *     20-day average volume (when the history is loaded), unusual volume first
 *  17 Market Watch: filter by several instrument types at once (Equities, ETFs, REITs, Sukuk & bonds, funds, indices, futures)
 *  18 Data › Download: historical prices (any interval / range) and Time & Sales history, to Excel or CSV
 *  19 Detail quote: more fields (spread, average trade size, trades, change from open, 52-week high / low, distance to the
 *     high, turnover share of the market, cash in / out, limits, sector, market, type)
 * All numbers come from the live board (DFN Client API / Excel link); nothing is invented.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch || !VW.watch.cls) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el; const f = STS.fmt;
  const W = VW.watch.cls.prototype;
  const watch = () => VW.watch.inst || (VW.watch.inst = new VW.watch.cls());
  const rows = () => { try { return (watch().quotes() || []).filter((r) => r && r[0] && !/^(TASI|NOMUC)/i.test(String(r[0]))); } catch (e) { return []; } };
  const row = (s) => rows().find((r) => String(r[0]) === String(s)) || null;
  const feed = () => window.__stsFeed || {};
  const tape = () => (feed().tape || []);
  const S = () => STS.tdwl;
  const tone = (v) => (v > 0 ? 'sx-up' : v < 0 ? 'sx-dn' : '');
  const secName = (k) => { const D = S(); if (!D) { return k; } return STS.i18n.lang() === 'ar' ? D.nameAr(k) : (D.names()[k] || k); };
  const tsec = (t) => { const p = String(t || '').split(':'); return Number(p[0]) * 3600 + Number(p[1] || 0) * 60 + Number(p[2] || 0); };
  const n0 = (v) => Number(v) || 0;
  STS.i18n.add({
    'Market overview': 'نظرة عامة على السوق', 'Top stocks': 'الأسهم الأبرز', 'News & announcements': 'الأخبار والإعلانات', 'Volume watcher': 'مراقب الكميات', 'Download data': 'تنزيل البيانات',
    'Indices': 'المؤشرات', 'Sectors': 'القطاعات', 'Cash flow details': 'تفاصيل التدفق النقدي', 'Index': 'المؤشر', 'Breadth': 'اتساع السوق', 'Market cash flow': 'التدفق النقدي للسوق',
    'Top inflow': 'أعلى تدفق داخل', 'Top outflow': 'أعلى تدفق خارج', 'By sector': 'حسب القطاع', 'Most active by value': 'الأكثر نشاطاً بالقيمة', 'Most active by volume': 'الأكثر نشاطاً بالكمية',
    'Most trades': 'الأكثر صفقات', 'Top cash in': 'أعلى سيولة داخلة', 'Top cash out': 'أعلى سيولة خارجة', 'Show': 'عرض', 'Main Market': 'السوق الرئيسية', 'Nomu': 'نمو', 'All': 'الكل',
    'Detail quote': 'عرض السعر التفصيلي', 'Time and Sales': 'سجل الصفقات', 'Depth by price': 'العمق حسب السعر', 'Order book': 'دفتر الأوامر', 'Cash flow': 'التدفق النقدي', 'Pro Chart': 'الرسم البياني',
    'Add to My Watch': 'إضافة إلى قائمتي', 'Company information': 'معلومات الشركة', 'Liquidity flow': 'تدفق السيولة', 'Set alert…': 'تعيين تنبيه…', 'Download history…': 'تنزيل السجل…',
    'Market news (Saudi Exchange)': 'أخبار السوق (تداول السعودية)', 'Company announcements': 'إعلانات الشركة', 'Today\'s market events': 'أحداث السوق اليوم', 'AI market summary': 'ملخص السوق بالذكاء الاصطناعي',
    'Open': 'فتح', 'Events': 'الأحداث', 'Relative volume': 'الكمية النسبية', 'Last 5 min': 'آخر 5 دقائق', 'Last 15 min': 'آخر 15 دقيقة', 'Avg volume 20D': 'متوسط الكمية 20 يوماً', 'Pace': 'الوتيرة',
    'Unusual only': 'غير المعتاد فقط', 'Price history': 'تاريخ الأسعار', 'Time & Sales history': 'سجل الصفقات التاريخي', 'Format': 'الصيغة', 'Download': 'تنزيل', 'What': 'البيانات',
    'Instrument types': 'أنواع الأدوات', 'Several types…': 'عدة أنواع…', 'Equities': 'الأسهم', 'ETFs': 'صناديق المؤشرات', 'REITs': 'صناديق الريت', 'Sukuk & bonds': 'الصكوك والسندات', 'Closed funds': 'الصناديق المغلقة', 'Futures': 'العقود المستقبلية',
    'Spread': 'الفارق', 'Avg trade size': 'متوسط حجم الصفقة', 'Change from open': 'التغير من الافتتاح', '52W high': 'أعلى 52 أسبوع', '52W low': 'أدنى 52 أسبوع', 'From 52W high': 'عن أعلى 52 أسبوع',
    'Market share': 'الحصة من السوق', 'Cash in / out': 'السيولة داخل / خارج', 'Limit up / down': 'الحد الأعلى / الأدنى', 'Sector': 'القطاع', 'Market': 'السوق', 'Type': 'النوع', 'Trades today': 'صفقات اليوم',
  });

  // ---------------- shared: table with a right-click menu on every row ----------------
  function table(head, list, o) {
    const opt = o || {};
    const tb = el('table', { class: 'sx-table sx-dense' });
    tb.appendChild(el('tr', {}, head.map((h, i) => el('th', { class: (opt.right || []).indexOf(i) >= 0 ? 'r' : '', text: T(h) }))));
    list.forEach((cells, ri) => {
      const tr = el('tr', { class: 'sx-click' }, cells.map((c, i) => el('td', { class: ((opt.right || []).indexOf(i) >= 0 ? 'r ' : '') + (c && c.cls ? c.cls : ''), text: c && typeof c === 'object' ? c.t : (c == null ? '' : String(c)) })));
      const sym = opt.sym ? opt.sym(ri) : null;
      if (sym) { tr.onclick = () => STS.link.set('all', sym, 'overview'); tr.oncontextmenu = (e) => { e.preventDefault(); symMenu(e.clientX, e.clientY, sym); }; tr.ondblclick = () => openW('dq', sym); }
      tb.appendChild(tr);
    });
    return tb;
  }
  function openW(type, sym, extra) { STS.open('watch'); setTimeout(() => { const w = watch(); w.openWin(type, sym, extra); }, 150); }
  function symMenu(x, y, sym) {
    const r = row(sym);
    STS.menu(x, y, [
      { header: sym + (r ? ' · ' + r[1] : '') },
      { label: T('Detail quote'), run: () => openW('dq', sym) }, { label: T('Time and Sales'), run: () => openW('ts', sym) },
      { label: T('Depth by price'), run: () => openW('dbp', sym) }, { label: T('Order book'), run: () => openW('dbo', sym) }, { label: T('Cash flow'), run: () => openW('dq', sym, { tab: 'cash' }) },
      { label: T('Pro Chart'), run: () => { window.__stsChartSym = sym; STS.link.set('all', sym, 'overview'); STS.open('chart'); } },
      '-', { label: T('Liquidity flow'), run: () => STS.screens && STS.screens.openLiquidity(sym) }, { label: T('Company information'), run: () => STS.screens && STS.screens.openCompany(sym) },
      { label: T('Set alert…'), run: () => STS.alerts && STS.alerts.edit(sym) }, { label: T('Download history…'), run: () => openDownload(sym) },
      { label: T('Add to My Watch'), run: () => { const w = watch(); const pins = ((w.state || {}).pins || []).slice(); if (pins.indexOf(sym) < 0) { pins.push(sym); w.setState({ pins }); } STS.toast(T('Add to My Watch') + ' · ' + sym, 'success'); } },
    ]);
  }
  STS.symMenu = symMenu;
  const kpis = (list) => el('div', { class: 'sx-kpis' }, list.map((q) => el('div', { class: 'sx-kpi' }, [el('span', { text: T(q[0]) }), el('b', { class: 'sx-num ' + (q[2] || ''), text: String(q[1]) })])));
  const segBar = (opts, get, set) => { const box = el('div', { class: 'sx-seg' }); opts.forEach((o) => { const b = el('button', { type: 'button', class: 'sx-seg-b' + (get() === o[0] ? ' on' : ''), text: T(o[1]) }); b.onclick = () => { set(o[0]); box.querySelectorAll('.sx-seg-b').forEach((z) => z.classList.remove('on')); b.classList.add('on'); }; box.appendChild(b); }); return box; };
  const mkt = (r) => (S() ? S().market(r) : 'main');
  const eqOnly = (r) => !S() || S().type(r) === 'eq';

  // ---------------- 12 market overview ----------------
  const SECTOR_CODES = { energy: 'TENI', mat: 'TMTI', cap: 'TCGI', comm: 'TCSI', trans: 'TTNI', cons: 'TCDI', csvc: 'TCSI2', media: 'TMDI', dret: 'TRLI', sret: 'TFSI', food: 'TFBI', hce: 'THEI', pharma: 'TPBI', banks: 'TBNI', fin: 'TDFI', ins: 'TISI', tel: 'TTSI', util: 'TUTI', reit: 'TRTI', re: 'TRMI', soft: 'TSSI', hpp: 'THPI' };
  function sectorStats(list) {
    const D = S(); if (!D) { return []; } const by = {}; list.forEach((r) => { const k = D.sector(r[0]); (by[k] = by[k] || []).push(r); });
    const IX = feed().idx || {};
    return D.sectors().map(([k]) => {
      const m = by[k] || []; const tr = m.filter((r) => r[10] > 0); const tov = tr.reduce((a, r) => a + n0(r[11]), 0); const cin = tr.reduce((a, r) => a + n0(r[20]), 0); const ix = IX[SECTOR_CODES[k]];
      const wavg = tov ? tr.reduce((a, r) => a + n0(r[4]) * n0(r[11]), 0) / tov : 0;
      return { k, n: m.length, up: m.filter((r) => r[4] > 0).length, dn: m.filter((r) => r[4] < 0).length, pct: ix && Number(ix.pctChg) ? Number(ix.pctChg) : wavg, val: ix && Number(ix.ltp) ? Number(ix.ltp) : null, tov, cin, cout: tov - cin, net: tr.reduce((a, r) => a + n0(r[17]), 0) };
    }).filter((s) => s.n);
  }
  function openOverview(tab0) {
    let tab = tab0 || 'idx';
    STS.panel({ id: 'overview', title: 'Market overview', w: 980, h: 660, every: 3000, tools(bar, ctx) {
      bar.appendChild(segBar([['idx', 'Indices'], ['sec', 'Sectors'], ['cash', 'Cash flow details']], () => tab, (v) => { tab = v; ctx.refresh(); }));
    }, render(b) {
      b.textContent = ''; const all = rows().filter(eqOnly); const main = all.filter((r) => mkt(r) === 'main'); const nomu = all.filter((r) => mkt(r) === 'nomu');
      const IX = feed().idx || {};
      if (tab === 'idx') {
        const breadth = (L) => [L.filter((r) => r[4] > 0).length, L.filter((r) => r[4] < 0).length, L.filter((r) => r[10] > 0 && !r[4]).length];
        const ixRow = (code, L, label) => { const x = IX[code] || {}; const v = n0(x.ltp); const br = breadth(L); const tov = L.reduce((a, r) => a + n0(r[11]), 0); return [label || code, v ? f.num(v) : '—', v ? { t: f.chg(n0(x.chg)), cls: tone(n0(x.chg)) } : '—', v ? { t: f.pct(n0(x.pctChg)), cls: tone(n0(x.pctChg)) } : '—', n0(x.high) ? f.num(n0(x.high)) : '—', n0(x.low) ? f.num(n0(x.low)) : '—', f.big(n0(x.tovr) || tov), { t: br[0], cls: 'sx-up' }, { t: br[1], cls: 'sx-dn' }, br[2]]; };
        const list = [['TASI', main, 'TASI'], ['NOMUC', nomu, 'NOMUC']].concat(Object.keys(SECTOR_CODES).filter((k) => IX[SECTOR_CODES[k]]).map((k) => [SECTOR_CODES[k], main.filter((r) => S() && S().sector(r[0]) === k), secName(k)]));
        b.appendChild(table(['Index', 'Last', 'Change', 'Change %', 'High', 'Low', 'Turnover', 'Up', 'Down', 'Unchanged'], list.map((x) => ixRow(x[0], x[1], x[2])), { right: [1, 2, 3, 4, 5, 6, 7, 8, 9] }));
        b.lastChild.querySelectorAll('tr.sx-click').forEach((tr, i) => { tr.onclick = () => STS.screens && STS.screens.openIndex(list[i][0]); });
        if (!n0((IX.TASI || {}).ltp)) { b.appendChild(el('div', { class: 'sx-note', text: 'DFN has not sent the index values yet (sign in to the DFN Client API). Breadth and turnover are from the stocks on the board.' })); }
      } else if (tab === 'sec') {
        const ss = sectorStats(main).sort((a, c) => c.tov - a.tov);
        b.appendChild(table(['Sector', 'Value', 'Change %', 'Up', 'Down', 'Turnover', 'Cash in', 'Cash out', 'Net cash'], ss.map((s) => [secName(s.k), s.val ? f.num(s.val) : '—', { t: f.pct(s.pct), cls: tone(s.pct) }, { t: s.up, cls: 'sx-up' }, { t: s.dn, cls: 'sx-dn' }, f.big(s.tov), f.big(s.cin), f.big(s.cout), { t: f.big(s.net), cls: tone(s.net) }]), { right: [1, 2, 3, 4, 5, 6, 7, 8] }));
        b.lastChild.querySelectorAll('tr.sx-click').forEach((tr, i) => { tr.onclick = () => { STS.open('watch'); watch().setState({ sector: ss[i].k, list: 'all', market: 'all' }); }; });
        // stocks of the strongest and weakest sector
        const best = ss.slice().sort((a, c) => c.pct - a.pct); if (best.length) {
          const pick = (k) => main.filter((r) => S().sector(r[0]) === k).sort((a, c) => n0(c[11]) - n0(a[11])).slice(0, 8);
          b.appendChild(el('div', { class: 'sx-cols2' }, [best[0], best[best.length - 1]].map((s) => { const L = pick(s.k); return el('div', {}, [el('div', { class: 'sx-h', text: secName(s.k) + ' ' + f.pct(s.pct) }), table(['Symbol', 'Name', 'Last', 'Change %', 'Turnover'], L.map((r) => [r[0], r[1], f.num(r[3]), { t: f.pct(r[4]), cls: tone(r[4]) }, f.big(r[11])]), { right: [2, 3, 4], sym: (i) => L[i][0] })]); })));
        }
      } else {
        const tr = main.filter((r) => r[10] > 0); const tov = tr.reduce((a, r) => a + n0(r[11]), 0); const cin = tr.reduce((a, r) => a + n0(r[20]), 0); const vin = tr.reduce((a, r) => a + n0(r[21]), 0); const vol = tr.reduce((a, r) => a + n0(r[10]), 0);
        b.appendChild(kpis([['Cash in', f.big(cin), 'sx-up'], ['Cash out', f.big(tov - cin), 'sx-dn'], ['Net cash', f.big(2 * cin - tov), tone(2 * cin - tov)], ['Cash map', tov ? ((cin / tov) * 100).toFixed(1) + '%' : '—'], ['Volume in', f.big(vin), 'sx-up'], ['Volume out', f.big(vol - vin), 'sx-dn'], ['Turnover', f.big(tov)], ['Stocks', tr.length]]));
        const byNet = tr.slice().sort((a, c) => n0(c[17]) - n0(a[17]));
        const tbl = (L) => table(['Symbol', 'Name', 'Change %', 'Cash in', 'Cash out', 'Net cash', 'Cash map'], L.map((r) => [r[0], r[1], { t: f.pct(r[4]), cls: tone(r[4]) }, f.big(r[20]), f.big(n0(r[11]) - n0(r[20])), { t: f.big(r[17]), cls: tone(r[17]) }, r[12] ? Number(r[12]).toFixed(1) + '%' : '—']), { right: [2, 3, 4, 5, 6], sym: (i) => L[i][0] });
        const inL = byNet.slice(0, 10); const outL = byNet.slice(-10).reverse();
        b.appendChild(el('div', { class: 'sx-cols2' }, [el('div', {}, [el('div', { class: 'sx-h', text: T('Top inflow') }), tbl(inL)]), el('div', {}, [el('div', { class: 'sx-h', text: T('Top outflow') }), tbl(outL)])]));
        const ss = sectorStats(main).sort((a, c) => c.net - a.net);
        b.appendChild(el('div', { class: 'sx-h', text: T('By sector') }));
        b.appendChild(table(['Sector', 'Cash in', 'Cash out', 'Net cash', 'Cash map'], ss.map((s) => [secName(s.k), f.big(s.cin), f.big(s.cout), { t: f.big(s.net), cls: tone(s.net) }, s.tov ? ((s.cin / s.tov) * 100).toFixed(1) + '%' : '—']), { right: [1, 2, 3, 4] }));
        b.appendChild(el('div', { class: 'sx-note', text: 'Cash in = value traded at the offer (buyers lifting), cash out = value traded at the bid. Right-click a stock for its windows.' }));
      }
      if (!all.length) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('No data yet') })); }
    } });
  }

  // ---------------- 13 top stocks ----------------
  function tradesBy() { const m = {}; tape().forEach((t) => { m[t.sym] = (m[t.sym] || 0) + 1; }); return m; }
  function openTop() {
    let mk = 'main'; let N = 10;
    STS.panel({ id: 'topstocks', title: 'Top stocks', w: 1060, h: 680, every: 3000, tools(bar, ctx) {
      bar.appendChild(segBar([['main', 'Main Market'], ['nomu', 'Nomu'], ['all', 'All']], () => mk, (v) => { mk = v; ctx.refresh(); }));
      const s = el('select', { class: 'sx-select sx-sm', style: 'width:auto', title: T('Show') }, [5, 10, 20].map((k) => el('option', { value: k, text: 'Top ' + k }))); s.value = String(N); s.onchange = () => { N = Number(s.value); ctx.refresh(); }; bar.appendChild(s);
    }, render(b) {
      b.textContent = ''; const L = rows().filter(eqOnly).filter((r) => mk === 'all' || mkt(r) === mk).filter((r) => r[10] > 0); const TR = tradesBy();
      if (!L.length) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('No data yet') })); return; }
      const blocks = [
        ['Gainers', L.slice().sort((a, c) => c[4] - a[4]), (r) => ({ t: f.pct(r[4]), cls: tone(r[4]) }), 'Change %'], ['Losers', L.slice().sort((a, c) => a[4] - c[4]), (r) => ({ t: f.pct(r[4]), cls: tone(r[4]) }), 'Change %'],
        ['Most active by value', L.slice().sort((a, c) => n0(c[11]) - n0(a[11])), (r) => f.big(r[11]), 'Turnover'], ['Most active by volume', L.slice().sort((a, c) => n0(c[10]) - n0(a[10])), (r) => f.big(r[10]), 'Volume'],
        ['Top cash in', L.slice().sort((a, c) => n0(c[17]) - n0(a[17])), (r) => ({ t: f.big(r[17]), cls: tone(r[17]) }), 'Net cash'], ['Top cash out', L.slice().sort((a, c) => n0(a[17]) - n0(c[17])), (r) => ({ t: f.big(r[17]), cls: tone(r[17]) }), 'Net cash'],
      ];
      if (Object.keys(TR).length) { blocks.push(['Most trades', L.slice().filter((r) => TR[r[0]]).sort((a, c) => (TR[c[0]] || 0) - (TR[a[0]] || 0)), (r) => f.int(TR[r[0]] || 0), 'Trades']); }
      const grid = el('div', { class: 'sx-cols3' });
      blocks.forEach((bk) => { const top = bk[1].slice(0, N); grid.appendChild(el('div', {}, [el('div', { class: 'sx-h', text: T(bk[0]) }), table(['Symbol', 'Name', 'Last', bk[3]], top.map((r) => [r[0], r[1], f.num(r[3]), bk[2](r)]), { right: [2, 3], sym: (i) => top[i][0] })])); });
      b.appendChild(grid);
      b.appendChild(el('div', { class: 'sx-note', text: 'Click a stock to show it in every linked window, double-click for its Detail quote, right-click for more.' + (Object.keys(TR).length ? '' : ' "Most trades" appears once live trades arrive.') }));
    } });
  }

  // ---------------- 14 news & announcements ----------------
  const SX_NEWS = 'https://www.saudiexchange.sa/wps/portal/saudiexchange/newsandreports/issuer-news';
  const SX_CO = (s) => 'https://www.saudiexchange.sa/wps/portal/saudiexchange/hidden/company-profile-main/?companySymbol=' + encodeURIComponent(s) + '#announcements';
  const openUrl = (u, name) => { try { const w = window.open(u, name || 'sts-news', 'popup=yes,width=1180,height=860'); if (w) { w.focus(); } } catch (e) { /* blocked */ } };
  function marketEvents() {
    const ev = []; const R = {}; rows().forEach((r) => { R[r[0]] = r; });
    rows().filter(eqOnly).forEach((r) => {
      if (r[16] && r[3]) { const ch = (r[3] / r[16] - 1) * 100; if (Math.abs(ch) >= 9.5) { ev.push({ t: '', sym: r[0], txt: (ch > 0 ? 'At / near the upper limit ' : 'At / near the lower limit ') + f.pct(ch), cls: tone(ch), w: 3 }); } }
      if (r[14] && r[3] && r[3] >= r[14] && r[4] > 3) { ev.push({ t: '', sym: r[0], txt: 'Trading at the day high, ' + f.pct(r[4]), cls: 'sx-up', w: 1 }); }
    });
    const big = tape().filter((t) => t.val >= 5000000).slice(0, 30); big.forEach((t) => ev.push({ t: t.t, sym: t.sym, txt: 'Large trade ' + f.int(t.qty) + ' @ ' + f.num(t.price) + ' = ' + f.big(t.val) + ' SAR (' + t.side + ')', cls: t.side === 'Buy' ? 'sx-up' : 'sx-dn', w: 2 }));
    return ev.sort((a, c) => c.w - a.w || String(c.t).localeCompare(String(a.t))).slice(0, 80).map((e) => Object.assign(e, { name: R[e.sym] ? R[e.sym][1] : '' }));
  }
  function openNews(sym0) {
    STS.panel({ id: 'news', title: 'News & announcements', w: 860, h: 620, sym: sym0 || STS.link.get('all') || '1120', every: 6000, render(b, ctx) {
      b.textContent = ''; const r = row(ctx.sym);
      b.appendChild(el('div', { class: 'sx-cols2' }, [
        el('div', { class: 'sx-kpi', style: 'gap:6px' }, [el('b', { text: T('Market news (Saudi Exchange)') }), el('span', { style: 'text-transform:none;letter-spacing:0', text: 'Issuer news, disclosures and exchange notices, official source.' }), el('span', { class: 'sx-row' }, [el('button', { type: 'button', class: 'sx-btn sx-sm sx-primary', text: T('Open') + ' ↗', on: { click: () => openUrl(SX_NEWS, 'sts-news') } }), el('button', { type: 'button', class: 'sx-btn sx-sm sx-ai', text: '✦ ' + T('AI market summary'), on: { click: () => { STS.open('watch'); setTimeout(() => watch().openAI('Summarize the Saudi market today: breadth, the biggest movers, sectors and where the cash is flowing.'), 300); } } })])]),
        el('div', { class: 'sx-kpi', style: 'gap:6px' }, [el('b', { text: T('Company announcements') + ' · ' + ctx.sym + (r ? ' ' + r[1] : '') }), el('span', { style: 'text-transform:none;letter-spacing:0', text: 'Disclosures, results, dividends and board decisions of this company.' }), el('span', { class: 'sx-row' }, [el('button', { type: 'button', class: 'sx-btn sx-sm sx-primary', text: T('Open') + ' ↗', on: { click: () => openUrl(SX_CO(ctx.sym), 'sts-co-' + ctx.sym) } }), el('button', { type: 'button', class: 'sx-btn sx-sm sx-ai', text: '✦ AI', on: { click: () => { STS.open('watch'); setTimeout(() => { const w = watch(); w.setState({ aiSym: ctx.sym, sel: ctx.sym }); w.openAI('Latest announcements and news of ' + (r ? r[1] : '') + ' (' + ctx.sym + ', Tadawul). Say when the facts may be out of date.'); }, 300); } } })])]),
      ]));
      const ev = marketEvents();
      b.appendChild(el('div', { class: 'sx-h', text: T('Today\'s market events') + ' · ' + ev.length }));
      if (ev.length) { b.appendChild(table(['Time', 'Symbol', 'Name', 'Events'], ev.map((e) => [e.t || '—', e.sym, e.name, { t: e.txt, cls: e.cls }]), { sym: (i) => ev[i].sym })); } else { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('No data yet') })); }
      b.appendChild(el('div', { class: 'sx-note', text: 'The DFN live feed used by this app sends prices and trades, not news text. The buttons open the official Saudi Exchange pages; the events list is worked out from the live board and trades. AI answers come from the AI model: check them on Saudi Exchange.' }));
    } });
  }

  // ---------------- 15 volume watcher ----------------
  const AVG = {}; let avgQ = []; let avgT = null;
  function avgVol(sym) {
    if (AVG[sym] && Date.now() - AVG[sym].at < 600000) { return AVG[sym].v; }
    if (avgQ.indexOf(sym) < 0) { avgQ.push(sym); }
    if (!avgT) { avgT = setInterval(() => { const s = avgQ.shift(); if (!s) { clearInterval(avgT); avgT = null; return; } try { const L = window.__stsChartSeries(s, '1D', '3M'); if (L && L.live && L.bars && L.bars.length > 5) { const bb = L.bars.slice(-21, -1); const v = bb.reduce((a, q) => a + n0(q[7]), 0) / Math.max(1, bb.length); AVG[s] = { v: v || null, at: Date.now() }; } else { avgQ.push(s); } } catch (e) { /* none */ } }, 900); }
    return AVG[sym] ? AVG[sym].v : null;
  }
  function openVolume() {
    let unusual = false; let mk = 'main';
    STS.panel({ id: 'volwatch', title: 'Volume watcher', w: 1040, h: 640, every: 3000, tools(bar, ctx) {
      bar.appendChild(segBar([['main', 'Main Market'], ['nomu', 'Nomu'], ['all', 'All']], () => mk, (v) => { mk = v; ctx.refresh(); }));
      const cb = el('input', { type: 'checkbox', checked: unusual }); cb.onchange = () => { unusual = cb.checked; ctx.refresh(); }; bar.appendChild(el('label', { class: 'sx-check sx-sm' }, [cb, el('span', { text: T('Unusual only') })]));
    }, render(b) {
      b.textContent = '';
      const L = rows().filter(eqOnly).filter((r) => mk === 'all' || mkt(r) === mk).filter((r) => r[10] > 0);
      const tp = tape(); const now = tp.length ? tsec(tp[0].t) : 0; const first = tp.length ? tsec(tp[tp.length - 1].t) : 0; const mins = Math.max(1, (now - first) / 60);
      const per = {}; tp.forEach((t) => { const s = tsec(t.t); const o = per[t.sym] || (per[t.sym] = { v5: 0, v15: 0, n: 0 }); o.n += 1; if (now - s <= 300) { o.v5 += n0(t.qty); } if (now - s <= 900) { o.v15 += n0(t.qty); } });
      const top = L.slice().sort((a, c) => n0(c[11]) - n0(a[11])).slice(0, 60);
      const list = top.map((r) => {
        const p = per[r[0]] || { v5: 0, v15: 0, n: 0 }; const rate = n0(r[10]) / mins; const pace = rate ? (p.v15 / 15) / rate : null; const avg = avgVol(r[0]); const rvol = avg ? n0(r[10]) / avg : null;
        return { r, p, pace, avg, rvol, score: Math.max(rvol || 0, pace || 0) };
      }).filter((x) => !unusual || (x.rvol != null && x.rvol >= 1.5) || (x.pace != null && x.pace >= 2)).sort((a, c) => c.score - a.score || n0(c.r[10]) - n0(a.r[10]));
      if (!list.length) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('No data yet') })); return; }
      const hot = (v, lim) => (v == null ? '—' : { t: v.toFixed(2) + '×', cls: v >= lim ? 'sx-up' : '' });
      b.appendChild(table(['Symbol', 'Name', 'Last', 'Change %', 'Volume', 'Avg volume 20D', 'Relative volume', 'Last 5 min', 'Last 15 min', 'Pace', 'Trades', 'Turnover'],
        list.map((x) => [x.r[0], x.r[1], f.num(x.r[3]), { t: f.pct(x.r[4]), cls: tone(x.r[4]) }, f.big(x.r[10]), x.avg ? f.big(x.avg) : '…', hot(x.rvol, 1.5), f.big(x.p.v5), f.big(x.p.v15), hot(x.pace, 2), x.p.n || '—', f.big(x.r[11])]),
        { right: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], sym: (i) => list[i].r[0] }));
      b.appendChild(el('div', { class: 'sx-note', text: 'Relative volume = today\'s volume ÷ the stock\'s average daily volume of the last 20 sessions (loads from DFN history, a few stocks a second). Pace = volume per minute in the last 15 minutes ÷ its average per minute this session (from the live trades). Highlighted: relative volume ≥ 1.5× or pace ≥ 2×.' }));
    } });
  }

  // ---------------- 17 several instrument types in Market Watch ----------------
  const TYPES = [['eq', 'Equities'], ['etf', 'ETFs'], ['trust', 'REITs'], ['bond', 'Sukuk & bonds'], ['cef', 'Closed funds'], ['idx', 'Indices'], ['fut', 'Futures']];
  const multi = () => { const v = STS.store.get('sts.instTypes', null); return Array.isArray(v) && v.length ? v : null; };
  function openTypes() {
    const cur = multi() || TYPES.map((t) => t[0]); const boxes = {};
    const body = el('div', { class: 'sx-form' }, TYPES.map((t) => { const cb = el('input', { type: 'checkbox', checked: cur.indexOf(t[0]) >= 0 }); boxes[t[0]] = cb; return el('label', { class: 'sx-check', style: 'display:flex;margin:4px 0' }, [cb, el('span', { text: T(t[1]) })]); }));
    STS.dialog({ title: T('Instrument types'), body, width: 360, buttons: [
      { label: T('All'), run: () => { STS.store.del('sts.instTypes'); redraw(); } },
      { label: T('Cancel') },
      { label: T('Apply'), primary: true, run: () => { const on = TYPES.map((t) => t[0]).filter((k) => boxes[k].checked); STS.store.set('sts.instTypes', on.length && on.length < TYPES.length ? on : null); const w = watch(); w.setState({ inst: 'all' }); redraw(); } },
    ] });
  }
  const redraw = () => { const w = watch(); if (w && w.__render && STS.view() === 'watch') { w.__render(); } };
  STS.instTypes = { open: openTypes, get: multi };
  if (W.renderVals && !W.__sts19instUI) {
    const rv = W.renderVals;
    W.renderVals = function () {
      const v = rv.apply(this, arguments);
      try {
        if (v && v.cb && Array.isArray(v.cb.inst)) {
          const m = multi(); const st = this.state || {}; const many = m && (st.inst || 'all') === 'all';
          v.cb.inst = v.cb.inst.map((o) => Object.assign({}, o, { selected: many ? false : o.selected })).concat([{ value: 'multi', label: many ? '✓ ' + m.map((k) => T((TYPES.find((t) => t[0] === k) || [k, k])[1])).join(' + ') : T('Several types…'), selected: !!many }]);
          const on0 = v.cb.onInst; v.cb.onInst = (e) => { if (e && e.target && e.target.value === 'multi') { openTypes(); return; } STS.store.del('sts.instTypes'); return on0(e); };
        }
      } catch (e) { /* keep the board */ }
      return v;
    };
    W.__sts19instUI = 1;
  }

  // ---------------- 18 download price history and Time & Sales history ----------------
  async function sessionTrades(sym) {
    // today's trades kept by the app (memory + the IndexedDB copy of the session, G10)
    const mem = tape().filter((t) => t.sym === sym);
    let kept = []; try { if (STS.market && STS.market.keptTrades) { kept = (await STS.market.keptTrades()) || []; } } catch (e) { kept = []; }
    const seen = new Set(); const out = [];
    mem.concat(kept.filter((t) => t.sym === sym)).forEach((t) => { const k = t.t + '|' + t.price + '|' + t.qty + '|' + (t.side || ''); if (!seen.has(k)) { seen.add(k); out.push(t); } });
    return out.sort((a, c) => String(c.t).localeCompare(String(a.t)));
  }
  function save(name, sheets, fmt) {
    const w = watch();
    if (fmt === 'csv') {
      const q = (v) => { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      const txt = '﻿' + sheets[0].rows.map((r) => r.map(q).join(',')).join('\r\n');
      const a = el('a', { href: URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })), download: name + '.csv' }); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      STS.toast('Saved ' + name + '.csv', 'success'); return;
    }
    if (!w.xlsxBlob || !w.saveBlob) { STS.toast('Excel export is not available', 'error'); return; }
    const ok = w.saveBlob(w.xlsxBlob(sheets), name + '.xlsx'); STS.toast(ok ? 'Saved ' + name + '.xlsx' : 'Saving files is blocked here', ok ? 'success' : 'error');
  }
  function openDownload(sym0, what0) {
    const sym = el('input', { class: 'sx-input', value: sym0 || STS.link.get('all') || '1120' });
    const what = el('select', { class: 'sx-select' }, [['px', 'Price history'], ['ts', 'Time & Sales history']].map((x) => el('option', { value: x[0], text: T(x[1]) }))); what.value = what0 || 'px';
    const iv = el('select', { class: 'sx-select' }, ['1m', '5m', '15m', '30m', '1h', '1D', '1W', '1M'].map((x) => el('option', { value: x, text: x }))); iv.value = '1D';
    const tf = el('select', { class: 'sx-select' }, ['1M', '3M', '6M', 'YTD', '1Y', '5Y', 'ALL'].map((x) => el('option', { value: x, text: x }))); tf.value = '1Y';
    const fmt = el('select', { class: 'sx-select' }, [['xlsx', 'Excel (.xlsx)'], ['csv', 'CSV']].map((x) => el('option', { value: x[0], text: x[1] })));
    const pxRow = el('div', { class: 'sx-row', style: 'flex-wrap:nowrap' }, [el('label', { class: 'sx-field', style: 'flex:1' }, [el('span', { text: T('Interval') }), iv]), el('label', { class: 'sx-field', style: 'flex:1' }, [el('span', { text: T('Range') }), tf])]);
    const note = el('div', { class: 'sx-note' });
    const sync = () => { pxRow.style.display = what.value === 'px' ? '' : 'none'; note.textContent = what.value === 'px' ? 'Bars from DFN history (the same data as Pro Chart). Intraday intervals cover the days DFN keeps.' : 'Every trade of the symbol received this session (kept by the app through restarts on the same day).'; };
    what.onchange = sync; sync();
    const body = el('div', { class: 'sx-form' }, [el('label', { class: 'sx-field' }, [el('span', { text: T('Symbol') }), sym]), el('label', { class: 'sx-field' }, [el('span', { text: T('What') }), what]), pxRow, el('label', { class: 'sx-field' }, [el('span', { text: T('Format') }), fmt]), note]);
    STS.dialog({ title: T('Download data'), body, width: 440, buttons: [{ label: T('Cancel') }, { label: T('Download'), primary: true, run: (close) => {
      const s = sym.value.trim().toUpperCase(); if (!s) { return false; } const D = new Date().toISOString().slice(0, 10);
      if (what.value === 'px') {
        let tries = 0;
        const go = () => {
          let L = { bars: [] }; try { L = window.__stsChartSeries(s, iv.value, tf.value); } catch (e) { L = { bars: [] }; }
          if ((!L.live || !L.bars.length) && tries++ < 12) { setTimeout(go, 700); return; }
          if (!L.bars || !L.bars.length) { STS.toast('No history for ' + s + ' yet (sign in to the DFN Client API).', 'error'); return; }
          const rowsX = [['Date / time', 'Open', 'High', 'Low', 'Close', 'Volume', 'Change', 'Change %']].concat(L.bars.map((b, i) => { const p = i ? L.bars[i - 1][5] : null; return [b[6] || b[0], b[2], b[3], b[4], b[5], b[7] == null ? '' : b[7], p == null ? '' : Math.round((b[5] - p) * 1000) / 1000, p ? Math.round(((b[5] / p) - 1) * 10000) / 100 : '']; }));
          save('STS_' + s + '_' + iv.value + '_' + tf.value + '_' + D, [{ name: s + ' ' + iv.value, rows: rowsX, widths: [20, 10, 10, 10, 10, 14, 10, 10] }], fmt.value);
          if (!L.live) { STS.toast('These are sample bars (no DFN history in this session).', 'warning'); }
        };
        go(); close(); return false;
      }
      sessionTrades(s).then((L) => {
        if (!L.length) { STS.toast('No trades of ' + s + ' received this session yet.', 'error'); return; }
        const rowsX = [['Time', 'Price', 'Quantity', 'Value', 'Side', 'Change']].concat(L.map((t) => [t.t, t.price, t.qty, Math.round(n0(t.val) * 100) / 100, t.side || '', t.chg == null ? '' : t.chg]));
        save('STS_' + s + '_TimeSales_' + D, [{ name: s + ' trades', rows: rowsX, widths: [10, 10, 12, 14, 8, 10] }], fmt.value);
      });
    } }] });
  }
  STS.download = openDownload;

  // ---------------- 19 more fields in the Detail quote window ----------------
  const hist52 = {};
  function yearHL(sym) {
    const h = hist52[sym]; if (h && Date.now() - h.at < 900000) { return h; }
    let L = null; try { L = window.__stsChartSeries(sym, '1D', '1Y'); } catch (e) { L = null; }
    if (L && L.live && L.bars && L.bars.length > 20) { const o = { hi: Math.max(...L.bars.map((q) => q[3])), lo: Math.min(...L.bars.map((q) => q[4])), at: Date.now() }; hist52[sym] = o; return o; }
    return h || null;
  }
  if (W.windowVals && !W.__sts19dq) {
    const wv = W.windowVals;
    W.windowVals = function (all, sel) {
      const out = wv.apply(this, arguments);
      try {
        const TR = (out.list || []).some((v) => v.isDq && v.qTab) ? tradesBy() : null; let mTov = 0;
        (out.list || []).forEach((v) => {
          if (!v.isDq || !v.qTab || !Array.isArray(v.qRows)) { return; }
          const r = (all || []).find((q) => String(q[0]) === String(v.sym)); if (!r) { return; }
          if (!mTov) { mTov = (all || []).filter((q) => !/^(TASI|NOMUC)/i.test(String(q[0]))).reduce((a, q) => a + n0(q[11]), 0); }
          const spread = n0(r[8]) && n0(r[7]) ? r[8] - r[7] : null; const nTr = TR ? TR[r[0]] || 0 : 0; const yr = yearHL(r[0]);
          const lim = r[16] ? [Math.round(r[16] * 0.9 * 100) / 100, Math.round(r[16] * 1.1 * 100) / 100] : null;
          const D = S(); const type = D ? D.type(r) : ''; const mkName = D ? ({ main: 'Main Market', nomu: 'Nomu', sukuk: 'Sukuk & bonds', futures: 'Futures', options: 'Options' })[D.market(r)] || '' : '';
          const ink = (x) => (x > 0 ? 'var(--up)' : x < 0 ? 'var(--dn)' : 'var(--ink)');
          const extra = [
            [T('Spread'), spread == null ? '—' : f.num(spread) + ' (' + (r[3] ? ((spread / r[3]) * 100).toFixed(2) : '—') + '%)', T('Trades today'), nTr ? f.int(nTr) : '—'],
            [T('Avg trade size'), nTr ? f.int(n0(r[10]) / nTr) : '—', T('Change from open'), r[13] ? f.pct((r[3] / r[13] - 1) * 100) : '—', 0, r[13] ? r[3] - r[13] : 0],
            [T('52W high'), yr ? f.num(yr.hi) : '…', T('52W low'), yr ? f.num(yr.lo) : '…'],
            [T('From 52W high'), yr && yr.hi ? f.pct((r[3] / yr.hi - 1) * 100) : '…', T('Market share'), mTov ? ((n0(r[11]) / mTov) * 100).toFixed(2) + '%' : '—'],
            [T('Cash in / out'), f.big(r[20]) + ' / ' + f.big(n0(r[11]) - n0(r[20])), T('Net cash'), f.big(r[17]), 0, n0(r[17])],
            [T('Limit up / down'), lim ? f.num(lim[1]) + ' / ' + f.num(lim[0]) : '—', T('Type'), type ? type.toUpperCase() : '—'],
            [T('Sector'), D ? secName(D.sector(r[0])) : '—', T('Market'), T(mkName) || '—'],
          ];
          // the live feed has no official close until the closing auction: show "—" instead of 0.00
          // 1.9.3: the official closing price from DFN once the closing auction has run (fields cls / closePrice …)
          const rawF = STS.dfnFields ? STS.dfnFields(v.sym) : {}; const ck = Object.keys(rawF).find((k) => /^(cls|clsPrc|closePrice|todayClose|todaysClose|tdyCls|close)$/i.test(k)); const cv = ck ? Number(rawF[ck]) : 0;
          v.qRows.forEach((q) => { if (q.l2 === 'Close') { q.v2 = cv > 0 ? cv.toFixed(2) : /^0\.00$/.test(String(q.v2)) ? '—' : q.v2; } if (q.l1 === 'Close') { q.v1 = cv > 0 ? cv.toFixed(2) : /^0\.00$/.test(String(q.v1)) ? '—' : q.v1; } });
          const base = v.qRows.length;
          v.qRows = v.qRows.concat(extra.map((x, i) => ({ l1: x[0], v1: x[1], l2: x[2], v2: x[3], bg: (base + i) % 2 ? 'var(--zebra)' : 'var(--bg)', c1: x[4] ? ink(x[4]) : 'var(--ink)', c2: x[5] != null ? ink(x[5]) : 'var(--ink)' })));
        });
      } catch (e) { /* keep the window */ }
      return out;
    };
    W.__sts19dq = 1;
  }

  // ---------------- actions and menus ----------------
  STS.actions = STS.actions || {};
  Object.assign(STS.actions, { overview: () => openOverview(), topstocks: () => openTop(), news: (s) => openNews(s), volwatch: () => openVolume(), download: (s) => openDownload(s), 'download:ts': (s) => openDownload(s, 'ts'), insttypes: () => { STS.open('watch'); setTimeout(openTypes, 150); } });
  STS.screens19 = { openOverview, openTop, openNews, openVolume, openDownload, openTypes };
  if (STS.menuAdd) {
    STS.menuAdd('market', { id: 'market/overview', title: 'Market overview', ar: 'نظرة عامة على السوق', items: [
      ['market.overview', 'Market overview', 'نظرة عامة على السوق', 'sts:overview'], ['market.top-stocks', 'Top stocks', 'الأسهم الأبرز', 'sts:topstocks'], ['market.news', 'News & announcements', 'الأخبار والإعلانات', 'sts:news'],
      ['market.inst-types', 'Instrument types…', 'أنواع الأدوات…', 'sts:insttypes']] });
    STS.menuAdd('analyze', { id: 'analyze/volume', title: 'Volume', ar: 'الكميات', items: [['analyze.volume-watcher', 'Volume watcher', 'مراقب الكميات', 'sts:volwatch']] });
    STS.menuAdd('tools', { id: 'tools/download', title: 'Download data', ar: 'تنزيل البيانات', items: [['tools.dl-history', 'Historical prices…', 'الأسعار التاريخية…', 'sts:download'], ['tools.dl-ts', 'Time & Sales history…', 'سجل الصفقات التاريخي…', 'sts:download:ts']] });
  }
  STS.i18n.add({ 'Instrument types…': 'أنواع الأدوات…', 'Historical prices…': 'الأسعار التاريخية…', 'Time & Sales history…': 'سجل الصفقات التاريخي…', 'Volume in': 'الكمية الداخلة', 'Volume out': 'الكمية الخارجة', 'Cash map': 'خريطة السيولة', 'Stocks': 'الأسهم', 'Interval': 'الفاصل', 'Range': 'المدى', 'Symbol': 'الرمز' });
})();

