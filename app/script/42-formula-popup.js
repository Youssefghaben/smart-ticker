/* STS 1.7 — item 25: the Formula Builder opens as a popup from Pro Chart, so you never leave the chart.
 * Both formula buttons of Pro Chart call PRO13.mount('formula') (chart/23-data-window.js). This module intercepts that call
 * while Pro Chart is showing and opens the builder in a popup window instead. The popup is this same app loaded with
 * #formula; formulas it saves go to localStorage 'pro13.chartFormulas', which the Pro Chart already listens to.
 */
(function () {
  'use strict';
  const STS = window.STS; if (!STS || !window.PRO13) { return; }
  const P = window.PRO13;
  STS.i18n.add({ 'Formula Builder': 'منشئ المعادلات', 'Close': 'إغلاق' });
  let pop = null;

  function openPopup() {
    if (pop && pop.el && pop.el.isConnected) { pop.el.querySelector('iframe').focus && pop.el.querySelector('iframe').focus(); return; }
    // 1.9.5: embedded like the other popups - it uses the main window's session (it used to show the DFN sign-in)
    const frame = STS.el('iframe', { src: location.pathname + '?solo=formula&embed=1#formula', title: 'Formula Builder', style: 'width:100%;height:72vh;border:0;background:var(--bg);display:block', allow: 'clipboard-read; clipboard-write' });
    pop = STS.dialog({ title: STS.i18n.t('Formula Builder'), body: frame, modal: false, width: Math.min(1200, window.innerWidth - 40), className: 'sx-formula-pop',
      onClose: () => { pop = null; } });
  }

  const orig = P.mount;
  P.mount = function (id) {
    if (id === 'formula' && STS.view() === 'chart') { openPopup(); return; }   // stay on Pro Chart
    return orig.apply(this, arguments);
  };
  // the popup shows formulas it saves right away: the Pro Chart refreshes on the storage event (formula store)
  STS.formulaPopup = { open: openPopup, close: () => { if (pop) { pop.close(); } } };
})();

