/* STS 1.7 — item 42: reorder the Market Watch right-click menu. Move sections and their items up or down; the order is saved
 * per person on this computer in localStorage 'sts.menuOrder.watch' = { sections:[ids], items:{ sectionId:[itemIds] } }.
 * The menu's definitions come from watch/14-context-menu.js (menuDefs: D.secs = sections, each with items). This module
 * sorts them after the menu builds them, so the menu code itself stays as it was.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch) { return; }
  STS.i18n.add({ 'Right-click menu order': 'ترتيب القائمة بالزر الأيمن', 'Arrange…': 'ترتيب…', 'Move up': 'تحريك لأعلى', 'Move down': 'تحريك لأسفل',
    'Reset order': 'إعادة الترتيب الأصلي', 'Move items up or down in the Market Watch right-click menu': 'حرّك العناصر لأعلى أو لأسفل في قائمة مراقبة السوق بالزر الأيمن',
    'Market Watch right-click menu': 'قائمة مراقبة السوق بالزر الأيمن' });
  const KEY = 'sts.menuOrder.watch';
  const pref = () => STS.store.get(KEY, {}) || {};
  const byOrder = (list, order, key) => {
    if (!order || !order.length) { return list.slice(); }
    const pos = (x) => { const i = order.indexOf(x[key]); return i < 0 ? 1e6 : i; };
    return list.map((x, i) => ({ x, i })).sort((a, b) => (pos(a.x) - pos(b.x)) || (a.i - b.i)).map((o) => o.x);
  };

  const P = VW.watch.cls.prototype;
  if (!P.menuDefs || P.__stsMenuOrder) { return; }
  const orig = P.menuDefs;
  P.menuDefs = function () {
    const D = orig.apply(this, arguments);
    if (!D || !Array.isArray(D.secs)) { return D; }
    const p = pref();
    D.secs = byOrder(D.secs, p.sections, 'id').map((sec) => Object.assign({}, sec, { items: byOrder(sec.items || [], (p.items || {})[sec.id], 'id') }));
    return D;
  };
  P.__stsMenuOrder = 1;

  function dialog() {
    const W = STS.inst('watch');
    const D = W && W.menuDefs ? W.menuDefs() : null;
    if (!D || !D.secs) { STS.toast('Open Market Watch once, then arrange the menu', 'warning'); return; }
    // working copy of the order
    let secs = D.secs.map((s) => ({ id: s.id, label: s.en || s.id, items: (s.items || []).map((it) => ({ id: it.id, label: it.en || it.id })) }));
    const list = STS.el('div', { style: 'max-height:56vh;overflow:auto' });
    const paint = () => {
      list.textContent = '';
      secs.forEach((s, si) => {
        const head = STS.el('div', { class: 'sx-row', style: 'justify-content:space-between;margin-top:8px;font-weight:700' }, [
          STS.el('span', { text: s.label }),
          STS.el('span', {}, [
            STS.el('button', { type: 'button', class: 'sx-btn sx-sm', title: STS.i18n.t('Move up'), 'aria-label': STS.i18n.t('Move up'), text: '▲', disabled: si === 0, on: { click: () => { [secs[si - 1], secs[si]] = [secs[si], secs[si - 1]]; paint(); } } }),
            STS.el('button', { type: 'button', class: 'sx-btn sx-sm', title: STS.i18n.t('Move down'), 'aria-label': STS.i18n.t('Move down'), text: '▼', disabled: si === secs.length - 1, on: { click: () => { [secs[si + 1], secs[si]] = [secs[si], secs[si + 1]]; paint(); } } }),
          ]),
        ]);
        list.appendChild(head);
        s.items.forEach((it, ii) => {
          list.appendChild(STS.el('div', { class: 'sx-row', style: 'justify-content:space-between;padding:2px 0 2px 16px' }, [
            STS.el('span', { class: 'sx-muted', text: it.label }),
            STS.el('span', {}, [
              STS.el('button', { type: 'button', class: 'sx-btn sx-sm', title: STS.i18n.t('Move up'), 'aria-label': STS.i18n.t('Move up'), text: '▲', disabled: ii === 0, on: { click: () => { [s.items[ii - 1], s.items[ii]] = [s.items[ii], s.items[ii - 1]]; paint(); } } }),
              STS.el('button', { type: 'button', class: 'sx-btn sx-sm', title: STS.i18n.t('Move down'), 'aria-label': STS.i18n.t('Move down'), text: '▼', disabled: ii === s.items.length - 1, on: { click: () => { [s.items[ii + 1], s.items[ii]] = [s.items[ii], s.items[ii + 1]]; paint(); } } }),
            ]),
          ]));
        });
      });
    };
    paint();
    STS.dialog({ title: STS.i18n.t('Right-click menu order') + ' · ' + STS.i18n.t('Market Watch right-click menu'), body: list, width: 460, buttons: [
      { label: STS.i18n.t('Reset order'), run: () => { STS.store.del(KEY); STS.emit('menuOrder', {}); } },
      { label: STS.i18n.t('Cancel') },
      { label: STS.i18n.t('Apply'), primary: true, run: () => {
        const items = {}; secs.forEach((s) => { items[s.id] = s.items.map((x) => x.id); });
        STS.store.set(KEY, { sections: secs.map((s) => s.id), items });
        STS.emit('menuOrder', {});
        STS.toast('Menu order saved', 'success');
      } },
    ] });
  }
  STS.menuOrder = { dialog, reset: () => STS.store.del(KEY) };
})();

