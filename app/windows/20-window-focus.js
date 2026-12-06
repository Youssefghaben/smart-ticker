/* STS 1.7 — item 14: a floating window comes to the front as soon as you press on it (not only after a drag).
 * The 1.6.2 code raises a window only on mouse-up after a drag (watch/01-floating-windows.js). This module adds the
 * missing case: any press inside a window's section[data-win] raises it above the other windows.
 */
(function () {
  'use strict';
  const STS = window.STS; if (!STS) { return; }
  document.addEventListener('mousedown', function (e) {
    const sec = e.target && e.target.closest ? e.target.closest('section[data-win]') : null;
    if (!sec) { return; }
    const w = STS.inst('watch');
    if (!w || typeof w.getWins !== 'function' || typeof w.patchWin !== 'function') { return; }
    const id = sec.getAttribute('data-win');
    const wins = w.getWins() || [];
    const me = wins.find((x) => x.id === id);
    if (!me) { return; }
    const top = wins.reduce((m, x) => Math.max(m, x.z || 0), 0);
    if ((me.z || 0) !== top) { w.patchWin(id, { z: top + 1 }); }
  }, true);
})();

