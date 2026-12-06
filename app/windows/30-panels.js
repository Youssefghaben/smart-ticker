/* STS 1.7 — floating panels for the new screens, and detaching (G20 / C19).
 *  STS.panel({id, title, w, h, sym, link, every, render(body, ctx), tools(bar, ctx)}) -> ctx
 *    drag by the title bar, resize from the corner, click brings to front (G16), ⧉ detaches into its own window and
 *    back (G20), linked panels follow the Market Watch symbol (G13), geometry is remembered.
 *  STS.detach.screen(id): a whole screen (e.g. Pro Chart, C19) in its own app window that uses the main window's live
 *    session (no second DFN sign-in), with "Reattach" to put it back as a tab.
 */
(function () {
  'use strict';
  const STS = window.STS; if (!STS) { return; }
  STS.i18n.add({ 'Detach': 'فصل', 'Reattach': 'إعادة الإلحاق', 'Maximize': 'تكبير', 'Restore': 'استعادة', 'Close': 'إغلاق', 'Linked to Market Watch': 'مرتبط بمراقبة السوق', 'Not linked': 'غير مرتبط', 'Keep on top': 'إبقاء في المقدمة', 'Keep on top of other programs': 'إبقاء فوق البرامج الأخرى', 'Minimize': 'تصغير', 'Reset to default': 'إعادة إلى الافتراضي', 'Window settings': 'إعدادات النافذة', 'Text size': 'حجم النص', 'Row height': 'ارتفاع الصف', 'Compact': 'مضغوط', 'Standard': 'عادي', 'Comfortable': 'مريح',
    'This window is detached from Smart Ticker.': 'هذه النافذة مفصولة عن Smart Ticker.', 'The main Smart Ticker window was closed.': 'تم إغلاق نافذة Smart Ticker الرئيسية.', 'Symbol': 'الرمز' });
  const T = (s) => STS.i18n.t(s);
  const GEO = () => STS.store.get('sts.panels', {}) || {};
  const OPEN = {};
  // 1.9 item 1: one front-to-back order for every window. Panels used to live in the overlay layer (always above the
  // Market Watch floating windows), so Time & Sales / Depth / Detail Quote opened BEHIND them. Panels now sit in
  // #sts-panels (no stacking context of its own) and share STS.z with the floating windows (see 70-winmgr.js).
  STS.z = STS.z || { top: 60, next() { this.top += 1; return this.top; } };
  const PIN = 1000000;
  function host() {
    let h = document.getElementById('sts-panels');
    if (!h || !h.isConnected) { h = STS.el('div', { id: 'sts-panels' }); const L = STS.layer(); L.parentNode.insertBefore(h, L); }
    const cls = 'sx-layer ' + STS.theme.cls(); if (h.className !== cls) { h.className = cls; } h.setAttribute('dir', STS.i18n.rtl() ? 'rtl' : 'ltr');
    return h;
  }
  STS.panelHost = host;
  STS.on('theme', host); STS.on('lang', host);
  // minimized panels wait in a small dock at the bottom of the screen
  // 1.9.5: the visible area in the windows' own (zoomed) pixels: below the top bars, above the bottom of the window
  function area() {
    const h = document.getElementById('sts-panels'); const z = (h && Number(h.style.zoom)) || 1;
    const nav = document.getElementById('nav'); const nb = nav && nav.offsetParent !== null ? nav.getBoundingClientRect().bottom : 0;
    const top = Math.round(Math.max(0, nb) / z); return { top, w: Math.floor(window.innerWidth / z), h: Math.floor(window.innerHeight / z) - top, z };
  }
  STS.panelArea = area;
  STS.fitPanels = () => Object.keys(OPEN).forEach((k) => { try { if (OPEN[k].fit) { OPEN[k].fit(); } } catch (e) { /* none */ } });
  window.addEventListener('resize', () => { clearTimeout(area.t); area.t = setTimeout(STS.fitPanels, 250); });
  function dock() { let d = document.getElementById('sx-dock'); if (!d || !d.isConnected) { d = STS.el('div', { id: 'sx-dock', class: 'sx-dock' }); host().appendChild(d); } return d; }

  STS.panel = function panel(o) {
    if (OPEN[o.id]) { const p = OPEN[o.id]; p.front(); if (o.sym) { p.setSym(o.sym); } return p; }
    // 1.9.6: size, place and text size are kept per kind of window (popups and chart windows get a new id each time)
    const GK = o.geoKey || o.id;
    const g = Object.assign({ x: 80 + Object.keys(OPEN).length * 28, y: 90 + Object.keys(OPEN).length * 24, w: o.w || 640, h: o.h || 460 }, GEO()[GK] || {});
    // 1.9.6: a second window of the same kind opens a little lower and to the right of the first
    if (Object.values(OPEN).some((p) => p.gk === GK && !p.closed)) { g.x += 28; g.y += 24; }
    // 1.9.5: the window fits the screen it opens on (small / scaled screens, a saved place from a bigger screen)
    { const A = area(); g.w = Math.max(Math.min(300, A.w), Math.min(g.w, A.w - 12)); g.h = Math.max(Math.min(180, A.h), Math.min(g.h, A.h - 8)); g.x = STS.clamp(g.x, 0, Math.max(0, A.w - g.w)); g.y = STS.clamp(g.y, A.top, Math.max(A.top, A.top + A.h - g.h)); }
    const head = STS.el('div', { class: 'sx-p-head' });
    const title = STS.el('div', { class: 'sx-p-title', text: T(o.title) });
    const symIn = o.sym !== undefined ? STS.el('input', { class: 'sx-p-sym', value: o.sym || '', 'aria-label': T('Symbol'), spellcheck: 'false', maxlength: '16' }) : null;
    const linkDot = o.sym !== undefined ? STS.el('button', { type: 'button', class: 'sx-p-link', title: T('Linked to Market Watch') }) : null;
    const tools = STS.el('div', { class: 'sx-p-tools' });
    // item 33: every window has its own settings (text size, row spacing)
    const bSet = STS.el('button', { type: 'button', class: 'sx-icon-btn', title: T('Window settings'), text: '⚙' });
    const PS = () => (STS.store.get('sts.panelStyle', {}) || {})[GK] || {};
    const applyPS = () => { const s = PS(); body.style.fontSize = s.size ? s.size + 'px' : ''; body.classList.toggle('sx-roomy', s.rows === 'roomy'); body.classList.toggle('sx-tight', s.rows === 'tight'); };
    bSet.onclick = (ev) => { const r = ev.currentTarget.getBoundingClientRect(); const s = PS(); const save = (p) => { const all = STS.store.get('sts.panelStyle', {}) || {}; all[GK] = Object.assign({}, s, p); STS.store.set('sts.panelStyle', all); applyPS(); ctx.refresh(); };
      STS.menu(r.left, r.bottom + 2, [{ header: T('Text size') }].concat([[11, 'S'], [13, 'M'], [15, 'L'], [17, 'XL']].map((x) => ({ label: x[1] + ' · ' + x[0] + ' px', checked: (s.size || 13) === x[0], run: () => save({ size: x[0] }) })), ['-', { header: T('Row height') }], [['tight', 'Compact'], ['', 'Standard'], ['roomy', 'Comfortable']].map((x) => ({ label: T(x[1]), checked: (s.rows || '') === x[0], run: () => save({ rows: x[0] }) })),
        ['-', { label: T('Keep on top'), checked: !!ctx.pinned, run: () => ctx.pin(!ctx.pinned) }, { label: T('Keep on top of other programs'), icon: '⇱', hidden: !window.documentPictureInPicture, run: () => detach(true) },
          // 1.9 item 2: Reset puts text size, row height, size and position back to the defaults
          '-', { label: T('Display settings'), icon: 'Aa', run: () => STS.display && STS.display.open() }, { label: T('Reset to default'), icon: '↺', run: () => ctx.reset() }])); };
    const bPin = STS.el('button', { type: 'button', class: 'sx-icon-btn sx-p-pin', title: T('Keep on top'), text: '📌' });
    const bDet = STS.el('button', { type: 'button', class: 'sx-icon-btn', title: T('Detach'), text: '⧉' });
    const bMin = STS.el('button', { type: 'button', class: 'sx-icon-btn', title: T('Minimize'), text: '–' });
    const bMax = STS.el('button', { type: 'button', class: 'sx-icon-btn', title: T('Maximize'), text: '□' });
    const bX = STS.el('button', { type: 'button', class: 'sx-icon-btn', title: T('Close'), text: '×' });
    const body = STS.el('div', { class: 'sx-p-body' });
    [title, symIn, linkDot, tools, bSet, bPin, bDet, bMin, bMax, bX].forEach((x) => { if (x) { head.appendChild(x); } });
    const grip = STS.el('div', { class: 'sx-p-grip' });
    const el = STS.el('div', { class: 'sx-panel', role: 'dialog', 'aria-label': T(o.title), style: { left: g.x + 'px', top: g.y + 'px', width: g.w + 'px', height: g.h + 'px', zIndex: String(STS.z.next()) } }, [head, body, grip]);
    const ctx = { id: o.id, title: o.title, el, body, sym: o.sym || '', linked: o.link !== false, detached: null, closed: false, gk: GK, pinned: !!(GEO()[GK] || {}).pin, minimized: false };
    const save = () => { if (ctx.detached || ctx.minimized || maxed) { return; } const s = GEO(); s[GK] = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, pin: ctx.pinned || undefined }; STS.store.set('sts.panels', s); };
    ctx.front = () => { el.style.zIndex = String(STS.z.next() + (ctx.pinned ? PIN : 0)); if (ctx.minimized) { ctx.restore(); } if (ctx.detached) { try { ctx.detached.focus(); } catch (e) { /* closed */ } } STS.emit('winfront', { panel: o.id }); };
    ctx.pin = (on) => { ctx.pinned = !!on; bPin.classList.toggle('on', ctx.pinned); bPin.title = T(ctx.pinned ? 'Keep on top' : 'Keep on top') + (ctx.pinned ? ' ✓' : ''); save(); ctx.front(); };
    ctx.minimize = () => {
      if (ctx.minimized || ctx.detached) { return; } ctx.minimized = true; el.style.display = 'none';
      const chip = STS.el('button', { type: 'button', class: 'sx-dock-chip', title: T('Restore'), text: title.textContent }); chip.onclick = () => ctx.restore(); ctx.chip = chip; dock().appendChild(chip);
    };
    ctx.restore = () => { if (!ctx.minimized) { return; } ctx.minimized = false; el.style.display = ''; if (ctx.chip) { ctx.chip.remove(); ctx.chip = null; } ctx.front(); ctx.refresh(); };
    ctx.reset = () => {
      const all = STS.store.get('sts.panelStyle', {}) || {}; delete all[GK]; STS.store.set('sts.panelStyle', all);
      const geo = GEO(); delete geo[GK]; STS.store.set('sts.panels', geo); maxed = null; bMax.textContent = '□';
      Object.assign(el.style, { left: Math.max(0, Math.round((window.innerWidth - (o.w || 640)) / 2)) + 'px', top: '90px', width: (o.w || 640) + 'px', height: (o.h || 460) + 'px' });
      if (ctx.pinned) { ctx.pin(false); } applyPS(); ctx.refresh(); STS.toast(T('Reset to default') + ' · ' + T(o.title), 'success');
    };
    ctx.place = (x, y, w, h) => { if (ctx.detached) { return; } if (ctx.minimized) { ctx.restore(); } maxed = null; bMax.textContent = '□'; Object.assign(el.style, { left: Math.round(x) + 'px', top: Math.round(y) + 'px', width: Math.round(Math.max(300, w)) + 'px', height: Math.round(Math.max(180, h)) + 'px' }); save(); ctx.refresh(); };
    ctx.refresh = () => { if (ctx.closed) { return; } try { o.render(body, ctx); } catch (e) { console.error('[STS panel ' + o.id + ']', e); body.textContent = String(e.message || e); } if (STS.i18n.tree) { STS.i18n.tree(el); } };   // 1.9 item 6: Arabic for everything in the window
    ctx.setSym = (s, fromLink) => { const v = String(s || '').trim().toUpperCase(); if (!v || v === ctx.sym) { return; } ctx.sym = v; if (symIn) { symIn.value = v; } if (!fromLink && ctx.linked) { STS.link.set('all', v, 'panel:' + o.id); } ctx.refresh(); };
    ctx.setTitle = (t) => { title.textContent = t; };
    const paintLink = () => { if (linkDot) { linkDot.classList.toggle('on', ctx.linked); linkDot.title = T(ctx.linked ? 'Linked to Market Watch' : 'Not linked'); } };
    if (linkDot) { linkDot.onclick = () => { ctx.linked = !ctx.linked; paintLink(); if (ctx.linked) { const s = STS.link.get('all'); if (s) { ctx.setSym(s, true); } } }; paintLink(); }
    if (symIn) { symIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { ctx.setSym(symIn.value); } }); symIn.addEventListener('change', () => ctx.setSym(symIn.value)); }
    const off = STS.on('symbol', (ev) => { if (ctx.linked && o.sym !== undefined && ev.source !== 'panel:' + o.id) { ctx.setSym(ev.symbol, true); } });
    ctx.close = () => {
      if (ctx.closed) { return; } save(); ctx.closed = true; off(); clearInterval(ctx.timer); delete OPEN[o.id]; if (ctx.chip) { ctx.chip.remove(); }
      if (ctx.detached) { try { ctx.detached.close(); } catch (e) { /* gone */ } }
      if (o.onClose) { try { o.onClose(ctx); } catch (e) { /* ignore */ } }
      STS.anim.out(el, 'pop', 150).then(() => el.remove());
    };
    bX.onclick = ctx.close; bPin.onclick = () => ctx.pin(!ctx.pinned); bMin.onclick = () => ctx.minimize();
    let maxed = null;
    // 1.9.5: maximise fills the visible area at any text size (it used the window size unscaled: too big at 125 %+)
    const fillMax = () => { const A = area(); Object.assign(el.style, { left: '0px', top: A.top + 'px', width: A.w + 'px', height: A.h + 'px' }); };
    bMax.onclick = () => { if (maxed) { Object.assign(el.style, maxed); maxed = null; bMax.textContent = '□'; ctx.maxed = false; } else { maxed = { left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height }; fillMax(); bMax.textContent = '❐'; ctx.maxed = true; } ctx.refresh(); };
    ctx.fit = () => { if (ctx.closed || ctx.detached || ctx.minimized) { return; } if (maxed) { fillMax(); return; } const A = area(); const w = el.offsetWidth; const h = el.offsetHeight; let ch = false;
      if (w > A.w - 4) { el.style.width = Math.max(Math.min(300, A.w), A.w - 12) + 'px'; ch = true; } if (h > A.h - 2) { el.style.height = Math.max(Math.min(180, A.h), A.h - 8) + 'px'; ch = true; }
      const x = STS.clamp(el.offsetLeft, 0, Math.max(0, A.w - el.offsetWidth)); const y = STS.clamp(el.offsetTop, A.top, Math.max(A.top, A.top + A.h - Math.min(el.offsetHeight, A.h))); if (x !== el.offsetLeft) { el.style.left = x + 'px'; ch = true; } if (y !== el.offsetTop) { el.style.top = y + 'px'; ch = true; }
      if (ch) { ctx.refresh(); } };
    el.addEventListener('mousedown', ctx.front, true);
    head.addEventListener('mousedown', (e) => {
      if (e.button || e.target.closest('button, input, select')) { return; } e.preventDefault();
      const sx = e.clientX - el.offsetLeft; const sy = e.clientY - el.offsetTop;
      // 1.9 item 3: windows snap to the screen edges and to each other (within 10 px)
      const others = Object.values(OPEN).filter((p) => p !== ctx && !p.detached && !p.minimized).map((p) => p.el.getBoundingClientRect());
      const snap = (v, size, lines) => { let best = v; let d = 11; lines.forEach((L) => { [[L, 0], [L - size, 0]].forEach((q) => { const dd = Math.abs(v - q[0]); if (dd < d) { d = dd; best = q[0]; } }); }); return best; };
      const mv = (ev) => {
        let nx = STS.clamp(ev.clientX - sx, -el.offsetWidth + 80, window.innerWidth - 60); let ny = STS.clamp(ev.clientY - sy, 0, window.innerHeight - 30);
        if (!ev.altKey) { nx = snap(nx, el.offsetWidth, [0, window.innerWidth].concat(...others.map((r) => [r.left, r.right]))); ny = snap(ny, el.offsetHeight, [40, window.innerHeight].concat(...others.map((r) => [r.top, r.bottom]))); }
        el.style.left = nx + 'px'; el.style.top = ny + 'px';
      };
      const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); save(); };
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
    });
    head.addEventListener('dblclick', (e) => { if (!e.target.closest('button, input')) { bMax.click(); } });
    grip.addEventListener('mousedown', (e) => {
      e.preventDefault(); const sx = e.clientX; const sy = e.clientY; const w0 = el.offsetWidth; const h0 = el.offsetHeight;
      const mv = (ev) => { el.style.width = Math.max(300, w0 + ev.clientX - sx) + 'px'; el.style.height = Math.max(180, h0 + ev.clientY - sy) + 'px'; };
      const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); save(); ctx.refresh(); };
      document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
    });
    // ---- G20 detach into its own window, reattach ----
    bDet.onclick = () => { if (ctx.detached) { reattach(); } else { detach(); } };
    async function detach(onTop) {
      // 1.9 item 1: 'Keep on top of other programs' uses a picture-in-picture window (always above every other window,
      // Edge / Chrome 116+); the normal detach opens a pop-up that is brought to the front at once
      let pw = null;
      if (onTop && window.documentPictureInPicture) {
        try { pw = await window.documentPictureInPicture.requestWindow({ width: el.offsetWidth, height: el.offsetHeight }); } catch (e) { pw = null; STS.toast(String(e.message || e), 'error'); return; }
        try { pw.document.title = T(o.title) + ' · Smart Ticker'; } catch (e) { /* ignore */ }
      } else {
        pw = window.open('', 'sts-panel-' + o.id, 'popup=yes,width=' + el.offsetWidth + ',height=' + el.offsetHeight + ',left=' + Math.max(0, (window.screenX || 0) + el.offsetLeft + 20) + ',top=' + Math.max(0, (window.screenY || 0) + el.offsetTop + 40));
        if (!pw) { STS.toast('The window could not open (pop-ups blocked).', 'error'); return; }
        const d0 = pw.document; d0.open(); d0.write('<!doctype html><html><head><meta charset="utf-8"><title>' + STS.esc(T(o.title)) + ' · Smart Ticker</title></head><body></body></html>'); d0.close();
      }
      const d = pw.document; if (ctx.minimized) { ctx.restore(); }
      document.querySelectorAll('link[rel=stylesheet], style#sts-x').forEach((s) => d.head.appendChild(s.cloneNode(true)));
      d.documentElement.setAttribute('dir', STS.i18n.rtl() ? 'rtl' : 'ltr');
      const root = d.createElement('div'); root.className = 'sx-layer sx-detached ' + STS.theme.cls(); d.body.appendChild(root);
      const bar = d.createElement('div'); bar.className = 'sx-p-head'; const bt = d.createElement('div'); bt.className = 'sx-p-title'; bt.textContent = T(o.title);
      const rb = d.createElement('button'); rb.className = 'sx-btn'; rb.textContent = T('Reattach'); rb.onclick = reattach; bar.appendChild(bt); bar.appendChild(rb); root.appendChild(bar);
      root.appendChild(body); ctx.detached = pw; el.style.display = 'none';
      pw.addEventListener('beforeunload', () => { if (ctx.detached === pw && !ctx.closed) { setTimeout(reattach, 0); } });
      pw.addEventListener('pagehide', () => { if (ctx.detached === pw && !ctx.closed) { setTimeout(reattach, 0); } });
      pw.addEventListener('resize', () => ctx.refresh());
      ctx.refresh(); try { pw.focus(); } catch (e) { /* ignore */ }
    }
    function reattach() {
      const pw = ctx.detached; if (!pw) { return; } ctx.detached = null;
      el.insertBefore(body, grip); el.style.display = ''; ctx.front();
      try { pw.close(); } catch (e) { /* gone */ }
      ctx.refresh();
    }
    STS.on('theme', () => { if (ctx.detached) { try { ctx.detached.document.querySelector('.sx-detached').className = 'sx-layer sx-detached ' + STS.theme.cls(); } catch (e) { /* closed */ } } });
    if (o.tools) { o.tools(tools, ctx); }
    applyPS();
    if (ctx.pinned) { bPin.classList.add('on'); el.style.zIndex = String(STS.z.next() + PIN); }
    host().appendChild(el); STS.anim.in(el, 'pop', 180);
    OPEN[o.id] = ctx; STS.emit('winfront', { panel: o.id });
    if (ctx.linked && o.sym !== undefined && !o.sym) { const s = STS.link.get('all'); if (s) { ctx.sym = s; if (symIn) { symIn.value = s; } } }
    ctx.refresh();
    if (o.every) { ctx.timer = setInterval(() => { if (!document.hidden || ctx.detached) { ctx.refresh(); } }, o.every); }
    return ctx;
  };
  STS.panels = OPEN;

  // ---------------- whole screens in their own window (G20, C19 Pro Chart as a separate program) ----------------
  const qs = new URLSearchParams(location.search); const SOLO = qs.get('solo');
  STS.detach = {
    solo: SOLO,
    screen(id) {
      const url = location.pathname + '?solo=' + encodeURIComponent(id) + '#' + id;
      const w = window.open(url, 'sts-solo-' + id, 'popup=yes,width=' + Math.min(1600, screen.availWidth - 80) + ',height=' + Math.min(1000, screen.availHeight - 80));
      if (!w) { STS.toast('The window could not open (pop-ups blocked).', 'error'); return; }
      try { w.focus(); } catch (e) { /* ignore */ }
      if (STS.tabs && STS.tabs.close) { STS.tabs.close(id); }
      STS.toast(T('Detach') + ' · ' + id, 'info');
    },
  };
  if (SOLO) {
    // this window shows one screen and borrows the main window's live session and data
    document.documentElement.classList.add('sx-solo');
    // 1.9.3: a floating Pro Chart window (iframe, ?embed=1) borrows its parent window's session like a detached window does
    const EMBED = qs.get('embed') === '1';
    let op = null; try { op = window.opener && window.opener.STS ? window.opener : (EMBED && window.parent !== window && window.parent.STS ? window.parent : null); } catch (e) { op = null; }
    if (op) {
      try { window.__stsApi = op.__stsApi; window.__stsFeed = op.__stsFeed; window.__stsVault = op.__stsVault; window.__stsVaultAsked = true; window.__stsTickers = op.__stsTickers; window.__stsP12 = op.__stsP12; } catch (e) { /* ignore */ }
      const VW = typeof VIEWS !== 'undefined' ? VIEWS : {};
      if (VW.watch) { const P = VW.watch.cls.prototype; P.__apiLogin = function () { return Promise.resolve(!!(window.__stsApi && window.__stsApi.token)); }; P.__apiVault = function () { return Promise.resolve(null); }; }
      op.STS.on('symbol', (ev) => { if (EMBED) { return; } try { STS.link.set(ev.group, ev.symbol, 'main'); if (ev.group === 'all') { window.__stsChartSym = ev.symbol; const c = VW.chart && VW.chart.inst; if (c && c.__render) { if (window.__stsChartSeries) { window.__stsChartSeries.clear(); } c.__render(); } } } catch (e) { /* closed */ } });
      op.STS.on('theme', (ev) => { try { STS.theme.set(ev.theme); } catch (e) { /* closed */ } });
      setInterval(() => { if (EMBED) { return; } let gone = false; try { gone = !window.opener || window.opener.closed; } catch (e) { gone = true; } if (gone && !STS.__soloGone) { STS.__soloGone = true; STS.toast(T('The main Smart Ticker window was closed.'), { level: 'warning', timeout: 0 }); } }, 2000);
    }
    STS.__noGate = true;
    STS.ready(() => {
      const bar = STS.el('div', { class: 'sx-solo-bar' }, [STS.el('span', { text: T('This window is detached from Smart Ticker.') }), STS.el('button', { type: 'button', class: 'sx-btn sx-primary', text: T('Reattach'), on: { click: () => { try { if (op && !op.closed) { op.STS.tabs.reopen(SOLO, true); op.focus(); } } catch (e) { /* ignore */ } window.close(); } } })]);
      const nav = document.getElementById('nav'); if (nav) { nav.appendChild(bar); }
      if (window.PRO13 && window.PRO13.has(SOLO)) { window.PRO13.mount(SOLO); }
    });
  }
})();

