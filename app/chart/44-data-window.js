/* STS 1.7 — item 44: Data Window settings on Pro Chart. Choose which lines the Data Window shows (every indicator,
 * the OHLC lines, change, range, candle pattern...). The choice is saved in localStorage 'sts.dataWindow' = {hidden:[labels]}.
 * The Data Window rows come from chart/23-data-window.js (v.dataRows); this module filters them and adds the ⚙ button.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  STS.i18n.add({
    'Data window settings': 'إعدادات نافذة البيانات', 'Show all': 'إظهار الكل', 'Choose the lines the Data Window shows. Lines appear once their study is on the chart.': 'اختر السطور التي تظهر في نافذة البيانات. تظهر السطور عند تشغيل المؤشر على الرسم.',
  });
  const KEY = 'sts.dataWindow';
  const hiddenSet = () => { const s = STS.store.get(KEY, {}) || {}; return new Set(Array.isArray(s.hidden) ? s.hidden : []); };
  const saveHidden = (set) => STS.store.set(KEY, { hidden: Array.from(set) });
  // every line label seen so far (so the dialog lists lines even while they are hidden)
  let known = STS.store.get(KEY + '.known', []) || [];
  const remember = (labels) => { const before = known.length; labels.forEach((l) => { if (known.indexOf(l) < 0) { known.push(l); } }); if (known.length !== before) { STS.store.set(KEY + '.known', known.slice(0, 400)); } };

  const P = VW.chart.cls.prototype;
  if (!P.renderVals || P.__stsDw) { return; }
  const orig = P.renderVals;
  P.renderVals = function () {
    const v = orig.apply(this, arguments);
    if (!v || !Array.isArray(v.dataRows)) { return v; }
    remember(v.dataRows.map((r) => r.label));
    const hidden = hiddenSet();
    if (hidden.size) { v.dataRows = v.dataRows.filter((r) => !hidden.has(r.label)); }
    v.dwSettings = () => openSettings();
    return v;
  };
  P.__stsDw = 1;

  function openSettings() {
    const hidden = hiddenSet();
    const labels = known.slice();
    const boxes = labels.map((l) => {
      const cb = STS.el('input', { type: 'checkbox', checked: !hidden.has(l) });
      cb.addEventListener('change', () => { if (cb.checked) { hidden.delete(l); } else { hidden.add(l); } });
      return { cb, row: STS.el('label', { class: 'sx-check', style: 'padding:3px 0' }, [cb, STS.el('span', { text: l })]) };
    });
    const body = STS.el('div', {}, [
      STS.el('div', { class: 'sx-muted', style: 'margin-bottom:8px', text: STS.i18n.t('Choose the lines the Data Window shows. Lines appear once their study is on the chart.') }),
      STS.el('div', { style: 'max-height:50vh;overflow:auto' }, boxes.length ? boxes.map((b) => b.row) : [STS.el('div', { class: 'sx-muted', text: '—' })]),
    ]);
    STS.dialog({ title: STS.i18n.t('Data window settings'), body, width: 380, buttons: [
      { label: STS.i18n.t('Show all'), run: () => { saveHidden(new Set()); redraw(); } },
      { label: STS.i18n.t('Cancel') },
      { label: STS.i18n.t('Apply'), primary: true, run: () => { saveHidden(hidden); redraw(); } },
    ] });
  }
  function redraw() { const c = STS.inst('chart'); if (c && c.__render && STS.view() === 'chart') { c.__render(); } }
  STS.dataWindow = { settings: openSettings, hidden: () => Array.from(hiddenSet()) };
})();

