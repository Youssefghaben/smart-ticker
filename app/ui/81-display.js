/* STS 1.9 (update 2026-11-19, owner's list item 8) — Display settings for the whole application, live
 * View › Display settings (and the ⚙ menu of every window): changes show at once, everywhere, and are kept.
 *   text size (all screens AND the new windows), font for text, font for numbers (aligned / proportional), number weight,
 *   row spacing, zebra rows, grid lines, up / down colours (green-red, blue-orange, teal-pink for colour-blind users),
 *   high contrast, window title-bar size, and "Reset to default". Every floating window keeps its own font and colours on
 *   top of this (its ⚙ › Window settings).
 */
(function () {
  'use strict';
  const STS = window.STS; if (!STS) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el;
  STS.i18n.add({
    'Display settings': 'إعدادات العرض', 'Text size': 'حجم النص', 'Font for text': 'خط النصوص', 'Font for numbers': 'خط الأرقام', 'Aligned (monospace)': 'محاذاة (ثابت العرض)', 'Same as text': 'مثل النص',
    'Bold numbers': 'أرقام عريضة', 'Row spacing': 'تباعد الصفوف', 'Compact': 'مضغوط', 'Standard': 'عادي', 'Comfortable': 'مريح', 'Zebra rows': 'صفوف متناوبة', 'Grid lines': 'خطوط الشبكة',
    'Up / down colours': 'ألوان الصعود / الهبوط', 'Green / red': 'أخضر / أحمر', 'Blue / orange': 'أزرق / برتقالي', 'Teal / pink': 'تركوازي / وردي', 'High contrast': 'تباين عالٍ', 'Window title bars': 'أشرطة عناوين النوافذ',
    'Small': 'صغير', 'Medium': 'متوسط', 'Large': 'كبير', 'Reset to default': 'إعادة إلى الافتراضي', 'Preview': 'معاينة', 'Changes show at once in every screen and window.': 'تظهر التغييرات فوراً في كل الشاشات والنوافذ.',
  });
  const KEY = 'sts.display';
  const DEF = { zoom: 'auto', font: '', num: 'mono', bold: false, rows: 'standard', zebra: true, grid: true, colors: 'gr', contrast: false, bars: 'm' };
  const get = () => Object.assign({}, DEF, STS.store.get(KEY, {}) || {});
  // 1.9.5: 'auto' text size from the space the window really has (Windows display scaling already shrinks it:
  // 1920×1080 at 150% = 1280×720). Small / scaled screens get 85–100 %, 4K at 100 % gets up to 150 %.
  function autoZoom() {
    // a popup / chart window inside the app uses the main window's size
    try { if (new URLSearchParams(location.search).get('embed') === '1' && window.parent !== window && window.parent.STS && window.parent.STS.zoomNow) { return window.parent.STS.zoomNow(); } } catch (e) { /* other window */ }
    const w = window.innerWidth || 1366; const h = window.innerHeight || 768;
    let z = w < 1150 ? 0.85 : w < 1300 ? 0.9 : w < 1500 ? 1 : w < 2100 ? 1.1 : w < 2700 ? 1.25 : 1.5;
    if (h < 620) { z = Math.min(z, 0.85); } else if (h < 700) { z = Math.min(z, 0.9); } else if (h < 800) { z = Math.min(z, 1); } else if (h < 1100) { z = Math.min(z, 1.1); } else if (h < 1350) { z = Math.min(z, 1.25); }
    return z;
  }
  // inside a popup / chart window the frame around it is already scaled: scaling the inside again doubled the size
  const EMB = new URLSearchParams(location.search).get('embed') === '1' && window.parent !== window;
  const zoomOf = (D) => (EMB ? 1 : D.zoom === 'auto' ? autoZoom() : (Number(D.zoom) || 1));
  const FONTS = [['', 'IBM Plex Sans (default)'], ['Segoe UI', 'Segoe UI'], ['Tahoma', 'Tahoma'], ['Arial', 'Arial'], ['Calibri', 'Calibri'], ['Verdana', 'Verdana'], ['Noto Kufi Arabic', 'Noto Kufi Arabic']];
  const COLS = { gr: null, bo: ['#1D6FE8', '#F08A00', '#5AA6FF', '#FFA940'], tp: ['#0F9D8F', '#D6336C', '#2BC3B3', '#FF6FA5'] };
  let st = null;
  function apply() {
    const D = get();
    if (!st || !st.isConnected) { st = document.head.appendChild(el('style', { id: 'sx-display' })); }
    const fam = D.font ? "'" + D.font + "','IBM Plex Sans Arabic','Segoe UI',sans-serif" : '';
    const sel = '.t-dark, .t-bright, .sx-layer, .sx-scope';
    let css = '';
    if (fam) { css += sel + ' { --sans: ' + fam + ' !important; } #shell, #sts-panels, #sts-layer { font-family: ' + fam + '; }'; }
    if (D.num === 'same') { css += sel + ' { --num: var(--sans) !important; }'; }
    if (D.bold) { css += '.sx-num, [class*="num"], td.r { font-weight: 650 !important; }'; }
    if (D.rows === 'compact') { css += '.sx-table td { padding-top: 2px !important; padding-bottom: 2px !important; } #app .td-body > * { min-height: 18px !important; }'; }
    if (D.rows === 'comfortable') { css += '.sx-table td { padding-top: 8px !important; padding-bottom: 8px !important; } #app .td-body > * { min-height: 28px !important; }'; }
    if (!D.zebra) { css += '.sx-table tr:nth-child(even) td { background: transparent !important; } #app [style*="var(--zebra)"] { background: transparent !important; }'; }
    if (!D.grid) { css += '.sx-table td { border-bottom-color: transparent !important; }'; }
    const c = COLS[D.colors]; if (c) { css += '.t-bright, .sx-layer.t-bright, .sx-scope.t-bright { --up: ' + c[0] + ' !important; --dn: ' + c[1] + ' !important; } .t-dark, .sx-layer.t-dark, .sx-scope.t-dark { --up: ' + c[2] + ' !important; --dn: ' + c[3] + ' !important; }'; }
    if (D.contrast) { css += '.t-bright, .sx-layer.t-bright { --ink: #000 !important; --ink2: #111 !important; --mute: #333 !important; --line: #8a96a8 !important; --line3: #5f6b7d !important; } .t-dark, .sx-layer.t-dark { --ink: #fff !important; --ink2: #f2f2f2 !important; --mute: #d0d8e4 !important; --line: #6b7a90 !important; --line3: #8b9ab0 !important; }'; }
    if (D.bars === 's') { css += '.sx-p-head { min-height: 28px !important; padding-top: 1px !important; padding-bottom: 1px !important; }'; } else if (D.bars === 'l') { css += '.sx-p-head { min-height: 44px !important; font-size: 14.5px !important; }'; }
    if (st.textContent !== css) { st.textContent = css; }
    // text size: the app's own zoom (50-enhance.js) plus the new windows (#sts-panels)
    const z = zoomOf(D); ['shell', 'sts-layer', 'sts-panels'].forEach((id) => { const n = document.getElementById(id); if (n) { n.style.zoom = z === 1 ? '' : String(z); } });
    document.documentElement.style.setProperty('--sx-z', String(z));
    try { const ui = STS.store.get('sts.ui', {}) || {}; if ((Number(ui.zoom) || 1) !== z) { ui.zoom = z; STS.store.set('sts.ui', ui); } } catch (e) { /* none */ }
    if (STS.fitPanels) { STS.fitPanels(); }
  }
  STS.ready(() => {
    const ui = STS.store.get('sts.ui', {}) || {}; const D = get(); const saved = STS.store.get(KEY, null);
    if (ui.zoom && !saved) { D.zoom = 'auto'; STS.store.set(KEY, D); }
    // 1.9.5: the old default (100 % / 110 %) becomes Auto once; a size the user picked in this window stays
    else if (saved && !saved.zoomPicked && !STS.store.get('sts.display.v195', false) && (saved.zoom === 1 || saved.zoom === 1.1 || saved.zoom == null)) { STS.store.set(KEY, Object.assign({}, saved, { zoom: 'auto' })); }
    STS.store.set('sts.display.v195', true); apply();
  });
  setInterval(() => { const n = document.getElementById('sts-panels'); const z = zoomOf(get()); if (n && (n.style.zoom || '1') !== (z === 1 ? '' : String(z)) && !(z === 1 && !n.style.zoom)) { apply(); } }, 2000);
  let rzT = null; window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (get().zoom === 'auto') { apply(); } else if (STS.fitPanels) { STS.fitPanels(); } }, 200); });
  const set = (p) => { STS.store.set(KEY, Object.assign(get(), p, 'zoom' in p ? { zoomPicked: true } : {})); apply(); };
  STS.zoomNow = () => zoomOf(get());
  function open() {
    STS.panel({ id: 'display', title: 'Display settings', w: 560, h: 620, render(b, ctx) {
      if (b.__built) { return; } b.__built = true; b.textContent = ''; const D = get();
      const seg = (opts, val, key) => { const box = el('div', { class: 'sx-seg' }); opts.forEach((o) => { const bt = el('button', { type: 'button', class: 'sx-seg-b' + (String(val) === String(o[0]) ? ' on' : ''), text: T(o[1]) }); bt.onclick = () => { set({ [key]: o[0] }); box.querySelectorAll('.sx-seg-b').forEach((x) => x.classList.remove('on')); bt.classList.add('on'); }; box.appendChild(bt); }); return box; };
      const sw = (key) => { const i = el('input', { type: 'checkbox', class: 'sx-switch', checked: !!D[key] }); i.onchange = () => set({ [key]: i.checked }); return i; };
      const font = el('select', { class: 'sx-select' }, FONTS.map((x) => el('option', { value: x[0], text: x[1] }))); font.value = D.font; font.onchange = () => { set({ font: font.value }); prev.style.fontFamily = font.value || ''; };
      const row = (label, ctl) => el('div', { class: 'sx-f', style: 'display:flex;align-items:center;gap:10px;margin:8px 0' }, [el('span', { style: 'flex:0 0 170px', text: T(label) }), ctl]);
      const prev = el('div', { class: 'sx-kpi', style: 'margin:12px 0' }, [el('span', { text: T('Preview') }), el('b', { class: 'sx-num', text: '1120 ALRAJHI 62.55 ' }), el('span', { class: 'sx-up', text: '+1.25%  ' }), el('span', { class: 'sx-dn', text: '−0.80%' })]);
      b.appendChild(el('div', { class: 'sx-muted', text: T('Changes show at once in every screen and window.') }));
      b.appendChild(row('Text size', seg([['auto', 'Auto (fits the screen)'], [0.9, '90%'], [1, '100%'], [1.1, '110%'], [1.25, '125%'], [1.4, '140%'], [1.6, '160%']], D.zoom, 'zoom')));
      b.appendChild(row('Font for text', font));
      b.appendChild(row('Font for numbers', seg([['mono', 'Aligned (monospace)'], ['same', 'Same as text']], D.num, 'num')));
      b.appendChild(row('Bold numbers', sw('bold')));
      b.appendChild(row('Row spacing', seg([['compact', 'Compact'], ['standard', 'Standard'], ['comfortable', 'Comfortable']], D.rows, 'rows')));
      b.appendChild(row('Zebra rows', sw('zebra'))); b.appendChild(row('Grid lines', sw('grid')));
      b.appendChild(row('Up / down colours', seg([['gr', 'Green / red'], ['bo', 'Blue / orange'], ['tp', 'Teal / pink']], D.colors, 'colors')));
      b.appendChild(row('High contrast', sw('contrast')));
      b.appendChild(row('Window title bars', seg([['s', 'Small'], ['m', 'Medium'], ['l', 'Large']], D.bars, 'bars')));
      b.appendChild(prev);
      b.appendChild(el('button', { type: 'button', class: 'sx-btn', text: '↺ ' + T('Reset to default'), on: { click: () => { STS.store.set(KEY, Object.assign({}, DEF)); apply(); b.__built = false; ctx.refresh(); } } }));
    } });
  }
  STS.display = { open, apply, get, setZoom: (z) => set({ zoom: z }) };
  STS.actions = STS.actions || {}; STS.actions.display = () => open();
  if (STS.menuAdd) { STS.menuAdd('view', { id: 'view/display', title: 'Display', ar: 'العرض', items: [['view.display', 'Display settings…', 'إعدادات العرض…', 'sts:display']] }, { at: 0 }); }
  STS.i18n.add({ 'Display settings…': 'إعدادات العرض…', 'Display': 'العرض', 'Auto (fits the screen)': 'تلقائي (حسب الشاشة)' });
})();

