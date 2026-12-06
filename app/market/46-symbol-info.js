/* STS 1.7 — item 43: symbol name and short description in the floating windows.
 * The live feed gives a symbol's code and name only. Sector and market are not in the feed, so this module takes them from a
 * list YOU provide: Settings › Market Watch › Symbol information. Paste CSV text with the columns
 *     symbol,name,description,sector,market
 * It is saved on this computer (localStorage 'sts.symInfo'). Nothing is invented: a symbol with no entry shows no description.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch) { return; }
  STS.i18n.add({ 'Symbol information': 'معلومات الرموز', 'Paste the symbol list (CSV)': 'الصق قائمة الرموز (CSV)', 'Save': 'حفظ', 'Clear list': 'مسح القائمة',
    'Columns: symbol, name, description, sector, market. One symbol per line.': 'الأعمدة: الرمز، الاسم، الوصف، القطاع، السوق. رمز واحد في كل سطر.',
    'symbols saved': 'رمز محفوظ', 'Symbol list saved': 'تم حفظ قائمة الرموز' });
  const KEY = 'sts.symInfo';
  const parseLine = (line) => { const out = []; let cur = ''; let q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"') { q = !q; } else if (c === ',' && !q) { out.push(cur.trim()); cur = ''; } else { cur += c; } } out.push(cur.trim()); return out; };
  function parse(text) {
    const map = {};
    String(text || '').split(/\r?\n/).forEach((ln) => {
      if (!ln.trim()) { return; }
      const c = parseLine(ln);
      const sym = (c[0] || '').toUpperCase(); if (!sym || sym === 'SYMBOL') { return; }
      map[sym] = { name: c[1] || '', desc: c[2] || '', sector: c[3] || '', market: c[4] || '' };
    });
    return map;
  }
  const info = () => STS.store.get(KEY, {}) || {};
  STS.symInfo = {
    get(sym) { return info()[String(sym || '').toUpperCase()] || null; },
    count() { return Object.keys(info()).length; },
    save(text) { const m = parse(text); STS.store.set(KEY, m); STS.emit('symInfo', { count: Object.keys(m).length }); return Object.keys(m).length; },
    clear() { STS.store.del(KEY); STS.emit('symInfo', { count: 0 }); },
    dialog() {
      const ta = STS.el('textarea', { class: 'sx-textarea', rows: '14', spellcheck: 'false', placeholder: 'symbol,name,description,sector,market\n1120,Al Rajhi Bank,Islamic bank,Banks,Main Market' });
      const cur = Object.keys(info()).map((s) => { const x = info()[s]; return [s, x.name, x.desc, x.sector, x.market].map((v) => (String(v).indexOf(',') >= 0 ? '"' + v + '"' : v)).join(','); }).join('\n');
      ta.value = cur;
      const hint = STS.el('div', { class: 'sx-muted', style: 'margin-bottom:6px', text: STS.i18n.t('Columns: symbol, name, description, sector, market. One symbol per line.') });
      const body = STS.el('div', {}, [hint, ta, STS.el('div', { class: 'sx-muted', style: 'margin-top:6px', text: STS.i18n.t('Symbol list saved') + ' · ' + Object.keys(parse(ta.value)).length + ' ' + STS.i18n.t('symbols saved') })]);
      STS.dialog({ title: STS.i18n.t('Symbol information'), body, width: 560, buttons: [
        { label: STS.i18n.t('Clear list'), run: () => { STS.symInfo.clear(); } },
        { label: STS.i18n.t('Cancel') },
        { label: STS.i18n.t('Save'), primary: true, run: () => { const n = STS.symInfo.save(ta.value); STS.toast(STS.i18n.t('Symbol list saved') + ' (' + n + ')', 'success'); } },
      ] });
    },
  };

  // every floating window: name + short description (from the saved list only)
  const P = VW.watch.cls.prototype;
  if (!P.windowVals || P.__stsSym) { return; }
  const orig = P.windowVals;
  P.windowVals = function () {
    const W = orig.apply(this, arguments);
    if (W && Array.isArray(W.list)) {
      const m = info();
      W.list.forEach((w) => { const x = w && w.sym ? m[String(w.sym).toUpperCase()] : null; w.desc = x && x.desc ? (x.sector ? x.desc + ' · ' + x.sector : x.desc) : ''; if (x && x.name && !w.name) { w.name = x.name; } });
    }
    return W;
  };
  P.__stsSym = 1;
})();

