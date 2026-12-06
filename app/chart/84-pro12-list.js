/* STS 1.9.3 — owner's "PRO12 Enhancement Requirements" (2026-11-24), items 4–8
 *  4 Font: the default text size is 110% for every menu, widget and screen (View › Display settings to change it).
 *  5 Floating chart windows are the full Pro Chart (every indicator, drawing tool, template, formula …): each is the Pro
 *    Chart screen in its own window, with its own symbol, several at once (Windows › Pro Chart window, right-click › Pro
 *    Chart window). It uses the main window's live DFN session.
 *  6 Auctions and 8 Scanner: right-click a symbol for the same menu as the other widgets — Pro Chart, floating chart,
 *    Detail quote, Depth by price, Order book (depth by order), Time & Sales, Cash flow, Buy / Sell ticket, alert,
 *    company information, auction order chart, add to My Watch, copy the code.
 *  7 Pro Chart symbol box: type a code or a name; matches show under the box, and an exact code is selected by itself.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el;
  STS.i18n.add({
    'Pro Chart': 'الرسم البياني المتقدم', 'Pro Chart window': 'نافذة الرسم البياني', 'Open the Pro Chart screen': 'فتح شاشة الرسم البياني', 'Detail quote': 'عرض السعر التفصيلي', 'Depth by price': 'العمق حسب السعر', 'Order book (depth by order)': 'دفتر الأوامر (العمق حسب الأوامر)',
    'Time and Sales': 'سجل الصفقات', 'Cash flow': 'التدفق النقدي', 'Buy': 'شراء', 'Sell': 'بيع', 'Set alert…': 'تعيين تنبيه…', 'Company information': 'معلومات الشركة', 'Auction order chart': 'مخطط أوامر المزاد',
    'Add to My Watch': 'إضافة إلى قائمتي', 'Copy code': 'نسخ الرمز', 'Copied': 'تم النسخ', 'Liquidity flow': 'تدفق السيولة', 'Download history…': 'تنزيل السجل…', 'Trade': 'تداول', 'Windows': 'النوافذ', 'Analysis': 'التحليل',
  });
  const watch = () => VW.watch.inst || (VW.watch.inst = new VW.watch.cls());
  const known = () => { const s = new Set(); try { (watch().quotes() || []).forEach((r) => s.add(String(r[0]))); } catch (e) { /* none */ } return s; };

  // ---------------- one right-click menu for a symbol, everywhere ----------------
  // 1.9.4: windows open as popups inside the current screen (86-platform.js); on Market Watch they are its floating windows
  function openW(type, sym, extra) { if (STS.popWin) { STS.popWin(type, sym, extra); return; } STS.open('watch'); setTimeout(() => watch().openWin(type, sym, extra), 150); }
  // 1.9.5: the clipboard API can be refused (no permission) - fall back to a hidden text box + copy command
  function copyText(s) {
    const ok = () => STS.toast(T('Copied') + ' · ' + s, 'success');
    const old = () => { try { const ta = document.createElement('textarea'); ta.value = s; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(ta); ta.select(); const r = document.execCommand('copy'); ta.remove(); if (r) { ok(); } else { STS.toast(s, 'info'); } } catch (e) { STS.toast(s, 'info'); } };
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(s).then(ok, old); } else { old(); } } catch (e) { old(); }
  }
  STS.copyText = copyText;
  function symMenuFull(x, y, sym, opt) {
    const o = opt || {}; const r = (watch().quotes() || []).find((q) => String(q[0]) === String(sym));
    STS.menu(x, y, [{ header: sym + (r ? ' · ' + (STS.names ? STS.names.short(r[0], r[1]) : r[1]) : '') }]
      .concat(o.first || [])
      .concat([
        { label: T('Pro Chart'), shortcut: 'Ctrl+G', run: () => floatChart(sym) },
        { label: T('Open the Pro Chart screen'), run: () => { window.__stsChartSym = sym; STS.link.set('all', sym, 'menu'); STS.open('chart'); } },
        '-', { label: T('Detail quote'), shortcut: 'Ctrl+Q', run: () => openW('dq', sym) }, { label: T('Depth by price'), shortcut: 'Ctrl+D', run: () => openW('dbp', sym) }, { label: T('Order book (depth by order)'), run: () => openW('dbo', sym) },
        { label: T('Time and Sales'), shortcut: 'Ctrl+T', run: () => openW('ts', sym) }, { label: T('Cash flow'), run: () => openW('dq', sym, { tab: 'cash' }) },
        '-', { label: T('Buy'), icon: '▲', run: () => openW('tk', sym, { side: 'buy', price: null }) }, { label: T('Sell'), icon: '▼', run: () => openW('tk', sym, { side: 'sell', price: null }) },
        '-', { label: T('Set alert…'), run: () => STS.alerts && STS.alerts.edit(sym) }, { label: T('Company information'), run: () => STS.screens && STS.screens.openCompany(sym) },
        { label: T('Liquidity flow'), run: () => STS.screens && STS.screens.openLiquidity(sym) }, { label: T('Auction order chart'), hidden: !!(o.first || []).length || !!o.noAuction, run: () => STS.auctionChart && STS.auctionChart(sym) },
        { label: T('Download history…'), run: () => STS.download && STS.download(sym) },
        '-', { label: T('Add to My Watch'), run: () => { const w = watch(); const p = ((w.state || {}).pins || []).slice(); if (p.indexOf(sym) < 0) { p.push(sym); w.setState({ pins: p }); } STS.toast(T('Add to My Watch') + ' · ' + sym, 'success'); } },
        { label: T('Copy code'), shortcut: 'Ctrl+C', run: () => copyText(sym) },
      ]));
  }
  STS.symMenuFull = symMenuFull;
  // find the symbol of the row under the mouse (Scanner and Auctions rows show the code in their first cell)
  function symAt(t) {
    const K = known(); let n = t;
    for (let i = 0; n && i < 7; i++, n = n.parentElement) {
      if (n.id === 'app') { break; }
      const spans = n.querySelectorAll ? n.querySelectorAll(':scope > span, :scope > span > span') : [];
      for (const s of spans) { const v = (s.textContent || '').trim(); if (/^[0-9A-Z]{2,8}$/.test(v) && K.has(v)) { return v; } }
    }
    return '';
  }
  document.addEventListener('contextmenu', (e) => {
    const v = STS.view(); if (v !== 'scanner' && v !== 'auctions') { return; }
    const t = e.target; if (!t || !t.closest || !t.closest('#app') || t.closest('input, textarea')) { return; }
    const sym = symAt(t); if (!sym) { return; }
    e.preventDefault(); e.stopImmediatePropagation();
    symMenuFull(e.clientX, e.clientY, sym, v === 'auctions' ? { first: [{ label: T('Auction order chart'), icon: '◆', run: () => STS.auctionChart && STS.auctionChart(sym) }, '-'] } : null);
  }, true);
  // keyboard shortcuts on a selected Scanner / Auctions row are the same as in Market Watch (they act on the selection)
  // 1.9.5: they were only shown in the menu - now Ctrl+Q / D / T / G / C work on the selected row
  document.addEventListener('keydown', (e) => {
    const v = STS.view(); if ((v !== 'scanner' && v !== 'auctions') || !e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) { return; }
    const t = e.target; if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"], .sx-panel, .sx-dialog')) { return; }
    const I = VW[v] && VW[v].inst; const sym = I && I.state && I.state.sel; if (!sym) { return; }
    const k = String(e.key || '').toLowerCase();
    const run = { q: () => openW('dq', sym), d: () => openW('dbp', sym), t: () => openW('ts', sym), g: () => floatChart(sym), c: () => { const sel = String(window.getSelection ? window.getSelection() : ''); if (sel) { return false; } copyText(sym); return true; } }[k];
    if (!run) { return; } if (run() === false) { return; } e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  // 1.9.5: one-symbol windows (Auction order chart, Company information, Liquidity flow) get the same right-click menu
  document.addEventListener('contextmenu', (e) => {
    const t = e.target; const pe = t && t.closest && t.closest('.sx-panel'); if (!pe || t.closest('input, textarea, .sx-p-head')) { return; }
    const P = Object.values(STS.panels || {}).find((p) => p && p.el === pe); if (!P || !/^(auction-chart|company|liquidity)$/.test(P.id) || !P.sym) { return; }
    e.preventDefault(); e.stopImmediatePropagation(); symMenuFull(e.clientX, e.clientY, P.sym, P.id === 'auction-chart' ? { noAuction: true } : null);
  }, true);

  // ---------------- 5 floating Pro Chart windows = the full Pro Chart ----------------
  let fcN = 0; const IV_OK = /^(1m|5m|15m|30m|1h|4h|1D|1W|1M)$/;
  function floatChart(sym0, opt) {
    const sym = String(sym0 || STS.link.get('all') || '1120').toUpperCase(); fcN += 1; const id = 'fchart-' + Date.now().toString(36) + fcN;
    const iv = opt && IV_OK.test(String(opt.iv || '')) ? String(opt.iv) : '';   // 2.4.7: opened from the context chart: the same interval
    STS.panel({ id, geoKey: 'fchart', title: 'Pro Chart window', w: Math.min(1100, window.innerWidth - 80), h: Math.min(720, window.innerHeight - 120), render(b, ctx) {
      if (b.__fr) { return; }
      ctx.setTitle(T('Pro Chart window') + ' · ' + sym);
      const fr = el('iframe', { class: 'sx-fchart', title: T('Pro Chart window'), src: location.pathname + '?solo=chart&embed=1&sym=' + encodeURIComponent(sym) + (iv ? '&iv=' + iv : '') + '#chart' });
      b.__fr = fr; b.style.padding = '0'; b.appendChild(fr);
    } });
  }
  STS.floatChart = floatChart;
  const W = VW.watch.cls.prototype;
  if (W.openWin && !W.__sts193pc) { const o0 = W.openWin; W.openWin = function (type, sym, extra) { if (type === 'pc' && !(STS.detach && STS.detach.solo)) { floatChart(sym); this.setState({ menu: '', ctx: '' }); return; } return o0.apply(this, arguments); }; W.__sts193pc = 1; }
  // inside a floating chart window: own symbol, no app bars, the main window's live session (see 30-panels.js)
  const qs = new URLSearchParams(location.search);
  if (qs.get('embed') === '1') {
    document.documentElement.classList.add('sx-embed');
    const s = qs.get('sym'); if (s) { window.__stsChartSym = s.toUpperCase(); window.__stsSel = s.toUpperCase(); }
    // 2.4.7: the interval the window was asked for (the context chart's), as soon as the chart view exists
    const iv0 = String(qs.get('iv') || ''); if (IV_OK.test(iv0)) { let n = 0; const tm = setInterval(() => { n += 1; const c = VW.chart && VW.chart.inst; if (c && c.setState) { clearInterval(tm); if ((c.state || {}).interval !== iv0) { c.setState({ interval: iv0, sel: null }); } } else if (n > 200) { clearInterval(tm); } }, 50); }
  }
  STS.actions = STS.actions || {}; STS.actions.floatchart = (s) => floatChart(s);

  // ---------------- 7 Pro Chart symbol box: matches as you type, exact code selected by itself ----------------
  let dd = null; let ddFor = null; let hi = 0; let auto = null;
  const closeDd = () => { if (dd) { dd.remove(); dd = null; } ddFor = null; };
  function matches(q) {
    const v = String(q || '').trim().toUpperCase(); if (!v) { return []; }
    const rows = (watch().quotes() || []).filter((r) => r && r[0]);
    const nm = (r) => (STS.names ? STS.names.short(r[0], r[1]) : r[1]) + ' ' + (STS.tdwl && STS.tdwl.longName ? STS.tdwl.longName(r[0], r[1]) : '');
    const exact = rows.filter((r) => String(r[0]).toUpperCase() === v);
    const starts = rows.filter((r) => String(r[0]).toUpperCase().indexOf(v) === 0 && String(r[0]).toUpperCase() !== v);
    const named = rows.filter((r) => String(r[0]).toUpperCase().indexOf(v) !== 0 && nm(r).toUpperCase().indexOf(v) >= 0);
    return exact.concat(starts, named).slice(0, 12).map((r) => ({ sym: String(r[0]), name: nm(r).trim() }));
  }
  function pick(inp, sym) {
    closeDd(); const c = VW.chart && VW.chart.inst; inp.value = sym;
    window.__stsChartSym = sym; STS.link.set('all', sym, 'chart-search'); if (window.__stsChartSeries && window.__stsChartSeries.clear) { window.__stsChartSeries.clear(); } if (c) { c.state.sel = null; c.setState({}); }
  }
  function show(inp) {
    const list = matches(inp.value); closeDd(); if (!list.length) { return; }
    const r = inp.getBoundingClientRect(); hi = 0;
    const z = Number(STS.layer().style.zoom) || 1;   // 1.9.7: the layer is scaled by the text size; r is in screen pixels
    dd = el('div', { class: 'sx-menu sx-symdd', role: 'listbox', style: { left: (r.left / z) + 'px', top: ((r.bottom + 4) / z) + 'px', minWidth: Math.max(260, r.width / z) + 'px' } });
    list.forEach((m, i) => { const b = el('button', { type: 'button', class: 'sx-menu-item' + (i === 0 ? ' on' : ''), role: 'option' }, [el('span', { class: 'sx-menu-ic sx-num', style: 'width:52px;color:var(--acc);font-weight:700', text: m.sym }), el('span', { class: 'sx-menu-lb', text: m.name })]); b.onmousedown = (e) => { e.preventDefault(); pick(inp, m.sym); }; dd.appendChild(b); });
    STS.layer().appendChild(dd); ddFor = inp; dd.__list = list;
    // an exact code is selected by itself (after a short pause, so typing "112" does not jump to 1120)
    clearTimeout(auto); const v = String(inp.value || '').trim().toUpperCase();
    if (list[0] && list[0].sym.toUpperCase() === v) { dd.firstChild.classList.add('sx-exact'); auto = setTimeout(() => { if (ddFor === inp && String(inp.value).trim().toUpperCase() === v) { pick(inp, list[0].sym); } }, 600); }
  }
  const isBox = (t) => t && t.matches && t.matches('#app input[aria-label="Chart symbol"]');
  document.addEventListener('input', (e) => { if (isBox(e.target)) { show(e.target); } }, true);
  document.addEventListener('keydown', (e) => {
    if (!isBox(e.target) || !dd) { return; } const items = dd.querySelectorAll('.sx-menu-item');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); items[hi].classList.remove('on'); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items[hi].classList.add('on'); }
    else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); pick(e.target, dd.__list[hi].sym); }
    else if (e.key === 'Escape') { closeDd(); }
  }, true);
  document.addEventListener('focusout', (e) => { if (isBox(e.target)) { setTimeout(closeDd, 150); } }, true);

  // ---------------- 4 bigger text by default ----------------
  try { if (!STS.store.get('sts.display', null)) { const ui = STS.store.get('sts.ui', {}) || {}; STS.store.set('sts.display', { zoom: ui.zoom && Number(ui.zoom) !== 1 ? Number(ui.zoom) : 1.1 }); if (STS.display) { STS.display.apply(); } } } catch (e) { /* none */ }
})();

