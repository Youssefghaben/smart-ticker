/* STS 1.7 — item 28: custom colours for the low and high areas of an indicator channel (Bollinger, Keltner, Donchian).
 * The channel fill fades from the HIGH colour (top, upper line) to the LOW colour (bottom, lower line).
 * Settings are saved per study in localStorage 'sts.bandColors' = { bb: {high:'#hex', low:'#hex'}, ... }.
 * The chart's study list (chart/13-study-registry.js) gives each study a `key` and `bandColor`; this module swaps the
 * band colour for a gradient defined in a hidden SVG (outside the view, so the renderer never removes it).
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  const HEX = /^#[0-9a-fA-F]{6}$/;
  const BANDS = ['bb', 'kc', 'dc'];   // studies with a high and a low area (Bollinger, Keltner, Donchian)
  const NS = 'http://www.w3.org/2000/svg';
  STS.i18n.add({ 'Channel colours': 'ألوان القناة', 'High area': 'المنطقة العليا', 'Low area': 'المنطقة السفلى', 'Reset colours': 'إعادة الألوان', 'Study': 'المؤشر' });

  function defsSvg() {
    let s = document.getElementById('sts-band-defs');
    if (!s) {
      s = document.createElementNS(NS, 'svg'); s.id = 'sts-band-defs';
      s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true');
      s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      s.appendChild(document.createElementNS(NS, 'defs'));
      (document.body || document.documentElement).appendChild(s);
    }
    return s.querySelector('defs');
  }
  function paintGradient(key, c) {
    const defs = defsSvg(); const id = 'sts-band-' + key;
    let g = document.getElementById(id);
    if (!g) { g = document.createElementNS(NS, 'linearGradient'); g.id = id; g.setAttribute('x1', '0'); g.setAttribute('y1', '0'); g.setAttribute('x2', '0'); g.setAttribute('y2', '1'); defs.appendChild(g); }
    g.textContent = '';
    const s1 = document.createElementNS(NS, 'stop'); s1.setAttribute('offset', '0%'); s1.setAttribute('stop-color', c.high);
    const s2 = document.createElementNS(NS, 'stop'); s2.setAttribute('offset', '100%'); s2.setAttribute('stop-color', c.low);
    g.appendChild(s1); g.appendChild(s2);
  }
  const all = () => STS.store.get('sts.bandColors', {}) || {};
  STS.bandColors = {
    get(key) { return all()[key] || null; },
    set(key, high, low) {
      if (!HEX.test(high) || !HEX.test(low)) { return false; }
      const a = all(); a[key] = { high, low }; STS.store.set('sts.bandColors', a); paintGradient(key, a[key]); redraw(); return true;
    },
    reset(key) { const a = all(); delete a[key]; STS.store.set('sts.bandColors', a); redraw(); },
    // settings dialog: two colour pickers (high area at the top, low area at the bottom)
    dialog(key, title) {
      const cur = STS.bandColors.get(key) || { high: '#1463ff', low: '#ff5a52' };
      const hi = STS.el('input', { type: 'color', value: cur.high, class: 'sx-input', style: 'height:34px;padding:2px' });
      const lo = STS.el('input', { type: 'color', value: cur.low, class: 'sx-input', style: 'height:34px;padding:2px' });
      const body = STS.el('div', {}, [
        STS.el('label', { class: 'sx-field' }, [STS.el('span', { text: STS.i18n.t('High area') }), hi]),
        STS.el('label', { class: 'sx-field' }, [STS.el('span', { text: STS.i18n.t('Low area') }), lo]),
      ]);
      STS.dialog({ title: (title || STS.i18n.t('Channel colours')) + ' · ' + key, body, width: 360, buttons: [
        { label: STS.i18n.t('Reset colours'), run: () => { STS.bandColors.reset(key); } },
        { label: STS.i18n.t('Cancel') },
        { label: STS.i18n.t('Apply'), primary: true, run: () => { STS.bandColors.set(key, hi.value, lo.value); } },
      ] });
    },
  };
  function redraw() { const c = STS.inst('chart'); if (c && c.__render && STS.view() === 'chart') { c.__render(); } }
  // gradients for the saved studies exist from the start
  Object.keys(all()).forEach((k) => paintGradient(k, all()[k]));

  // swap bandColor for studies that have custom colours (depth-limited walk over the render values)
  function swap(o, depth, bc) {
    if (!o || typeof o !== 'object' || depth > 6) { return; }
    if (Array.isArray(o)) { o.forEach((x) => swap(x, depth + 1, bc)); return; }
    if (typeof o.key === 'string' && typeof o.bandColor === 'string' && bc[o.key] && o.bandPts) { o.bandColor = 'url(#sts-band-' + o.key + ')'; }
    Object.keys(o).forEach((k) => { const v = o[k]; if (v && typeof v === 'object') { swap(v, depth + 1, bc); } });
  }
  const P = VW.chart.cls.prototype;
  if (!P.renderVals || P.__stsBand) { return; }
  const orig = P.renderVals;
  P.renderVals = function () {
    const v = orig.apply(this, arguments);
    const bc = all();
    if (Object.keys(bc).length) { try { swap(v, 0, bc); } catch (e) { /* keep the default colours */ } }
    // item 28 entry point: a ⚙ in the legend row of each channel study opens its colour settings
    if (v && Array.isArray(v.overlayLegend)) {
      v.overlayLegend.forEach((lg) => { if (BANDS.indexOf(lg.key) >= 0) { lg.hasBand = true; lg.openColours = () => STS.bandColors.dialog(lg.key, lg.title); } });
    }
    return v;
  };
  P.__stsBand = 1;
})();

