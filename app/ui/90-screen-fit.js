/* STS 1.9.5 — screen resolution / Windows scaling (owner's list item 7)
 * The top tab strip scrolls when the window is narrow (1366×768, or 1920×1080 at 150 % = 1280 px), but nothing showed
 * that more tabs were there. Now: ◀ ▶ buttons appear when tabs are hidden, the mouse wheel scrolls the strip, the open
 * tab is always brought into view, and tabs get tighter on narrow windows. Text size (Auto) is in 81-display.js and
 * windows / dialogs fitting the screen in 30-panels.js.
 */
(function () {
  'use strict';
  const STS = window.STS; if (!STS) { return; }
  if (new URLSearchParams(location.search).get('solo')) { return; }
  const el = STS.el;
  let L = null; let R = null;
  function strip() { return document.getElementById('nav-tabs'); }
  function ensure() {
    const s = strip(); if (!s) { return null; }
    if (!L || !L.isConnected) {
      L = el('button', { type: 'button', class: 'sx-tabs-arrow sx-tabs-l', title: '◀', text: '‹', 'aria-label': 'Scroll tabs left' });
      R = el('button', { type: 'button', class: 'sx-tabs-arrow sx-tabs-r', title: '▶', text: '›', 'aria-label': 'Scroll tabs right' });
      const by = (d) => { const rtl = getComputedStyle(s).direction === 'rtl'; s.scrollBy({ left: (rtl ? -d : d) * Math.max(160, s.clientWidth * 0.6), behavior: 'smooth' }); };
      L.onclick = () => by(-1); R.onclick = () => by(1);
      s.parentNode.insertBefore(L, s); s.parentNode.insertBefore(R, s.nextSibling);
      s.addEventListener('scroll', paint, { passive: true });
      s.addEventListener('wheel', (e) => { if (s.scrollWidth <= s.clientWidth + 2) { return; } const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (!d) { return; } e.preventDefault(); s.scrollLeft += (getComputedStyle(s).direction === 'rtl' ? -d : d); }, { passive: false });
    }
    return s;
  }
  function paint() {
    const s = ensure(); if (!s) { return; }
    const over = s.scrollWidth > s.clientWidth + 2; const max = s.scrollWidth - s.clientWidth; const x = Math.abs(s.scrollLeft);
    const rtl = getComputedStyle(s).direction === 'rtl';
    const startHidden = over && x > 2; const endHidden = over && x < max - 2;
    L.style.display = (rtl ? endHidden : startHidden) ? '' : 'none'; R.style.display = (rtl ? startHidden : endHidden) ? '' : 'none';
    document.documentElement.classList.toggle('sx-narrow', window.innerWidth < 1500);
  }
  function showActive() { const s = strip(); if (!s) { return; } const a = s.querySelector('.nav-tab.active, .nav-tab[aria-selected="true"], .nav-tab.on'); if (a && a.scrollIntoView) { a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } paint(); }
  STS.ready(() => { paint(); setTimeout(showActive, 300); });
  STS.on('view', () => setTimeout(showActive, 60));
  window.addEventListener('resize', () => { clearTimeout(paint.t); paint.t = setTimeout(paint, 150); });
  setInterval(paint, 1500);   // tabs open / close
})();

