/* STS 1.9.6 — floating windows (owner's list "Application Enhancements and Stability", items 1-5 and 11)
 *  1  Resize / move stops the moment the mouse button is released. A release over a Pro Chart or popup window (they
 *     are frames: the main page never heard the "mouse up") or outside the app used to leave the window stuck to
 *     the mouse. Frames ignore the mouse while a drag is on, and a release that was missed still ends it.
 *  2  Market Watch floating windows remember size, place and text size per window type (Detail quote, T&S, …);
 *     the other windows remember theirs per type too (30-panels.js, geoKey).
 *  4/5 A floating Pro Chart / popup has one set of window buttons (its own title bar). The chart screen's own
 *     − □ × inside it acted on the copy of the app inside the window: × closed the chart there and the window
 *     then showed another screen.
 *  11 Main menu: no × (closing the app is in File › Exit and Settings); □ = full screen; − (never worked) removed.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW) { return; }
  const T = (s) => STS.i18n.t(s); const root = document.documentElement;
  STS.i18n.add({ 'Exit Smart Ticker': 'الخروج من Smart Ticker', 'Close Smart Ticker?': 'إغلاق Smart Ticker؟', 'Your workspace and settings are saved.': 'تم حفظ مساحة العمل والإعدادات.',
    'Exit': 'خروج', 'Cancel': 'إلغاء', 'Full screen': 'ملء الشاشة', 'Press Alt+F4 to close the window.': 'اضغط Alt+F4 لإغلاق النافذة.', 'Application': 'التطبيق' });

  // ---------------- 1 drags always end on release ----------------
  let down = false;
  const end = () => { if (!down) { return; } down = false; root.classList.remove('sx-dragging');
    // the drag code listens for "mouseup" on the page: tell it, so a release it missed still stops the drag
    try { document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, clientX: end.x || 0, clientY: end.y || 0 })); } catch (e) { /* none */ } };
  document.addEventListener('mousedown', (e) => { if (e.button !== 0) { return; } down = true; end.x = e.clientX; end.y = e.clientY;
    const t = e.target; if (t && t.closest && t.closest('.sx-p-head, .sx-p-grip, section[data-win], [data-win] *, .sx-dialog-head, [class*="resize"], [class*="grip"], [style*="resize"]')) { root.classList.add('sx-dragging'); } }, true);
  window.addEventListener('mousemove', (e) => { if (!down) { return; } end.x = e.clientX; end.y = e.clientY; if (e.buttons === 0) { end(); } }, true);
  window.addEventListener('mouseup', () => { if (down) { down = false; root.classList.remove('sx-dragging'); } }, true);
  window.addEventListener('blur', () => { if (down) { end(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && down) { end(); } });

  // ---------------- 2 Market Watch floating windows: size, place, text size per type ----------------
  const W = VW.watch && VW.watch.cls.prototype; const GK = 'sts.winGeo';
  if (W && W.winDefaults && !W.__sts196geo) {
    const d0 = W.winDefaults; W.winDefaults = function (type, Wd) { const d = d0.apply(this, arguments); const g = (STS.store.get(GK, {}) || {})[type]; if (!d || !g) { return d; } const vw = Wd || window.innerWidth || 1366; const vh = window.innerHeight || 768;
      const o = Object.assign({}, d, g); o.w = Math.min(o.w, Math.max(280, vw - 16)); o.h = Math.min(o.h, Math.max(170, vh - 80)); o.x = Math.max(0, Math.min(o.x, vw - Math.min(o.w, 200))); o.y = Math.max(36, Math.min(o.y, vh - 60)); return o; };
    const p0 = W.patchWin; W.patchWin = function (id, patch) { const r = p0.apply(this, arguments); try { const w = this.getWins().find((x) => x.id === id); if (w && patch && ('x' in patch || 'w' in patch || 'fs' in patch) && !w.max) { const all = STS.store.get(GK, {}) || {}; const g = all[w.type] || {}; ['x', 'y', 'w', 'h', 'fs'].forEach((k) => { if (w[k] != null) { g[k] = w[k]; } }); all[w.type] = g; STS.store.set(GK, all); } } catch (e) { /* none */ } return r; };
    // a new window of a type opens with that type's remembered text size
    const o0 = W.openWin; W.openWin = function (type) { const r = o0.apply(this, arguments); try { const g = (STS.store.get(GK, {}) || {})[type]; if (g && g.fs != null) { const ws = this.getWins(); const top = ws.reduce((m, x) => ((x.z || 0) > (m ? m.z || 0 : -1) ? x : m), null); if (top && top.type === type && top.fs == null) { p0.call(this, top.id, { fs: g.fs }); } } } catch (e) { /* none */ } return r; };
    W.__sts196geo = 1;
  }

  // ---------------- 4/5 one set of window buttons in floating windows ----------------
  const WINBTN = ['Minimize', 'Maximize', 'Close'];
  const isHeadBtn = (b) => { const l = b.getAttribute('aria-label'); if (WINBTN.indexOf(l) < 0) { return false; } if (b.closest('section[data-win], .sx-panel, .sx-panebtn-g, .sx-dialog')) { return false; } const r = b.getBoundingClientRect(); return r.top < 130 && r.top > -5 && r.width > 0; };
  function tidy() {
    if (STS.embedded) {
      // inside a floating Pro Chart / popup: the frame's title bar is the only one
      document.querySelectorAll('#app button[aria-label="Minimize"], #app button[aria-label="Maximize"], #app button[aria-label="Close"]').forEach((b) => { if (!b.classList.contains('sx-hide-solo') && isHeadBtn(b)) { b.classList.add('sx-hide-solo'); } });
      return;
    }
    if (STS.solo) { return; }
    // main window: no × and no dead − in the screen headers; □ = full screen
    document.querySelectorAll('#app button[aria-label="Minimize"], #app button[aria-label="Close"]').forEach((b) => { if (!b.classList.contains('sx-hide-main') && isHeadBtn(b)) { b.classList.add('sx-hide-main'); } });
    const v = STS.view();
    document.querySelectorAll('#app button[aria-label="Maximize"]').forEach((b) => {
      if (!isHeadBtn(b) || v !== 'watch') { return; } const tt = T('Full screen') + ' (F11)'; if (b.title !== tt) { b.title = tt; } if (b.__sts196) { return; } b.__sts196 = 1;
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); toggleFull(); }, true);
    });
  }
  function toggleFull() { try { if (document.fullscreenElement) { document.exitFullscreen(); } else { document.documentElement.requestFullscreen(); } } catch (e) { /* not allowed */ } }
  STS.toggleFullScreen = toggleFull;
  STS.ready(tidy); STS.on('view', () => setTimeout(tidy, 60)); setInterval(tidy, 1200);

  // ---------------- 11 exit the application (File menu / Settings) ----------------
  async function exitApp() {
    const ok = STS.confirm ? await STS.confirm(T('Close Smart Ticker?'), T('Your workspace and settings are saved.'), T('Exit'), true) : window.confirm(T('Close Smart Ticker?'));
    if (!ok) { return; }
    try { window.dispatchEvent(new Event('pagehide')); } catch (e) { /* none */ }   // the same saving as closing the window
    try { const w = VW.watch && VW.watch.inst; if (w && w.__wsSaveCur) { w.__wsSaveCur(); } } catch (e) { /* none */ }
    setTimeout(() => { try { window.close(); } catch (e) { /* none */ } setTimeout(() => { if (!window.closed) { STS.toast(T('Press Alt+F4 to close the window.'), { level: 'info', timeout: 8000 }); } }, 400); }, 250);
  }
  STS.exitApp = exitApp;
  STS.actions = STS.actions || {}; STS.actions.exit = exitApp; STS.actions.fullscreen = toggleFull;
  if (STS.menuAdd && !STS.solo) {
    STS.menuAdd('file', { id: 'file/app', title: 'Application', ar: 'التطبيق', items: [['file.fullscreen', 'Full screen', 'ملء الشاشة', 'sts:fullscreen', 'F11'], ['file.exit', 'Exit Smart Ticker', 'الخروج من Smart Ticker', 'sts:exit', 'Alt+F4']] });
  }
  if (STS.settingsSections && STS.settingsSections.add && !STS.solo) {
    STS.settingsSections.add({ id: 'app-exit', title: 'Application', order: 999, keywords: 'exit close quit application', render(box) { box.appendChild(STS.el('button', { type: 'button', class: 'sx-btn sx-danger', text: T('Exit Smart Ticker'), on: { click: exitApp } })); } });
  }
})();

