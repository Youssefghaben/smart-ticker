/* STS 1.7 — items 33 and 18: a settings icon on every floating window, with its own font size (saved with the window).
 * The template calls w.settings (watch/04-trading-windows.js) which calls this.winSettings(id) — added here.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null;
  if (!STS || !VW || !VW.watch || !VW.watch.cls) { return; }
  STS.i18n.add({
    'Settings': 'الإعدادات', 'Font size': 'حجم الخط', 'Small': 'صغير', 'Medium': 'متوسط', 'Large': 'كبير', 'Extra large': 'كبير جداً',
    'Reset to default': 'إعادة إلى الافتراضي', 'Apply': 'تطبيق', 'Window': 'النافذة', 'Cancel': 'إلغاء',
  });
  const SIZES = [['11', 'Small'], ['12', 'Medium'], ['14', 'Large'], ['16', 'Extra large']];
  const P = VW.watch.cls.prototype;
  P.winSettings = function (id) {
    // 1.9 item 2: the ⚙ icon and the right-click menu open the same full settings (font, text size, rows, colours,
    // columns, Reset to default) — they used to open two different dialogs and Reset did not undo everything
    if (STS.winSettings) { STS.winSettings(id); return; }
    const wins = (this.getWins && this.getWins()) || [];
    const w = wins.find((x) => x.id === id);
    if (!w) { return; }
    const sel = STS.el('select', { class: 'sx-select' }, SIZES.map((s) => STS.el('option', { value: s[0], selected: String(w.fs || 12) === s[0], text: STS.i18n.t(s[1]) + ' (' + s[0] + 'px)' })));
    const body = STS.el('div', {}, [
      STS.el('div', { class: 'sx-muted', style: 'margin-bottom:10px', text: STS.i18n.t('Window') + ': ' + (w.title || w.type || id) }),
      STS.el('label', { class: 'sx-field' }, [STS.el('span', { text: STS.i18n.t('Font size') }), sel]),
    ]);
    const self = this;
    STS.dialog({
      title: STS.i18n.t('Settings'), body, width: 380,
      buttons: [
        { label: STS.i18n.t('Reset to default'), run: () => { self.patchWin(id, { fs: null }); } },
        { label: STS.i18n.t('Cancel') },
        { label: STS.i18n.t('Apply'), primary: true, run: () => { self.patchWin(id, { fs: Number(sel.value) }); } },
      ],
    });
  };
})();

