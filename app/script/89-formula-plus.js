/* STS 1.9.5 — custom formula engine everywhere (owner's list items 4 + 5)
 *  - Market Watch formula columns: any PRO Script formula (a saved one from the Formula builder or one written here)
 *    runs on every symbol's daily history (the live price is today's bar) and shows the last value of the chosen plot
 *    (or ✓ when a Scan / Alert condition is true on the last bar). Columns sort, colour, move and hide like the others.
 *  - Formula builder: "Add to Market Watch", "Save formulas file" / "Open formulas file" (share or back up formulas),
 *    auto-complete for functions, words, inputs and variables (Ctrl+Space shows it, Enter / Tab takes it).
 *  The same formulas were already on Pro Chart (1.9.4: every saved formula is in the chart's formula list).
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch || !VW.formula) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el;
  const qs = new URLSearchParams(location.search);
  const watch = () => VW.watch.inst || (VW.watch.inst = new VW.watch.cls());
  const fb = () => VW.formula.inst || (VW.formula.inst = new VW.formula.cls());
  const scan = () => (VW.scanner ? VW.scanner.inst || (VW.scanner.inst = new VW.scanner.cls()) : null);
  STS.i18n.add({
    'Formula columns': 'أعمدة المعادلات', 'Formula column': 'عمود معادلة', 'Add to Market Watch': 'إضافة إلى مراقبة السوق', 'Add column': 'إضافة عمود', 'Column name': 'اسم العمود',
    'Formula': 'المعادلة', 'Saved formula': 'معادلة محفوظة', 'Write a formula': 'كتابة معادلة', 'Plot': 'الرسم', 'Decimals': 'الخانات العشرية', 'Test': 'اختبار', 'Save': 'حفظ', 'Cancel': 'إلغاء',
    'Edit': 'تعديل', 'Delete': 'حذف', 'No formula columns yet.': 'لا توجد أعمدة معادلات بعد.', 'Compiled': 'تمت الترجمة', 'Line': 'السطر', 'Value': 'القيمة', 'FORMULAS': 'المعادلات',
    'Save formulas file': 'حفظ ملف المعادلات', 'Open formulas file': 'فتح ملف المعادلات', 'formulas imported': 'معادلات مستوردة', 'Fix the errors first': 'أصلح الأخطاء أولاً',
    'Shows the last value of the plot for every symbol (daily history, today = live price). Scan and Alert formulas show ✓ when true.': 'يعرض آخر قيمة للرسم لكل رمز (التاريخ اليومي، اليوم = السعر المباشر). معادلات الفحص والتنبيه تعرض ✓ عند تحققها.',
    'Did you mean': 'هل تقصد', 'Custom columns': 'أعمدة مخصصة', 'Type': 'النوع', 'Quote fields': 'حقول السعر', 'PRO Script formula (daily history)': 'معادلة PRO Script (التاريخ اليومي)', 'Calculation on live quote fields': 'حساب على حقول السعر المباشرة', 'and the fields below': 'والحقول أدناه', 'Examples': 'أمثلة', 'Formula columns…': 'أعمدة المعادلات…', 'Colour + / −': 'تلوين + / −', 'Symbol': 'الرمز',
  });

  // ---------------- the formula store (shared with Pro Chart and the Formula builder) ----------------
  const fxAll = () => { try { return window.__pro13fx || JSON.parse(window.localStorage.getItem('pro13.chartFormulas') || '{}') || {}; } catch (e) { return {}; } };
  const savedList = () => { const o = fxAll(); const seen = {}; const out = [];
    Object.keys(o).forEach((k) => { const f = o[k]; if (!f || !f.code || /^set_|^cat_/.test(k)) { return; } const sig = (f.name || '') + '|' + f.code; if (seen[sig]) { return; } seen[sig] = 1; out.push({ id: k, name: f.name || k, kind: f.kind || '', code: f.code }); });
    const mine = ((fb().state || {}).mine) || {}; Object.keys(mine).forEach((k) => { const f = mine[k]; if (!f || !f.code) { return; } const sig = (f.name || '') + '|' + f.code; if (seen[sig]) { return; } seen[sig] = 1; out.push({ id: 'fb_' + k, name: f.name || k, kind: f.kind || '', code: f.code }); });
    return out.sort((a, b) => a.name.localeCompare(b.name)); };

  // ---------------- compile + run on a symbol ----------------
  const CC = {}; const compile = (code) => { if (CC[code]) { return CC[code]; } let r; try { r = fb().parse(code); } catch (e) { r = { prog: null, errors: [{ line: e.line || 1, msg: e.message }] }; } CC[code] = r; return r; };
  const barsOf = (sym) => { const sc = scan(); if (!sc || !sc.series) { return null; } let S = null; try { S = sc.series(sym, 'D'); } catch (e) { S = null; } if (!S || !S.c || !S.c.length) { return null; } if (S.__bars) { return S.__bars; } S.__bars = S.c.map((c, i) => [i, 0, S.o[i], S.h[i], S.l[i], c, (S.t || [])[i] || String(i), S.v[i]]); return S.__bars; };
  const VC = {};
  // 1.9.6: custom columns on the live quote fields (no history needed), e.g. "ask - bid", "tov / 1000000"
  const QF = { last: (r) => r[3], bid: (r) => r[7], ask: (r) => r[8], bidq: (r) => r[6], askq: (r) => r[9], vol: (r) => r[10], tov: (r) => r[11], chg: (r) => r[5], pct: (r) => r[4], open: (r) => r[13], high: (r) => r[14], low: (r) => r[15], prev: (r) => r[16],
    vwap: (r) => (r[10] ? r[11] / r[10] : null), net: (r) => r[17], cin: (r) => r[20], cout: (r) => (r[11] != null && r[20] != null ? r[11] - r[20] : null), cmap: (r) => r[12], spread: (r) => r[18], range: (r) => r[19] };
  STS.quoteFields = Object.keys(QF);
  const rowOf = (sym) => { try { return (watch().quotes() || []).find((q) => q && q[0] === sym) || null; } catch (e) { return null; } };
  function calcCheck(expr) {
    const s = String(expr || '').trim(); if (!s) { return 'Empty'; }
    const bad = (s.match(/[A-Za-z_]\w*/g) || []).filter((w) => !QF[w.toLowerCase()]); if (bad.length) { return 'Unknown field ' + bad[0] + ' (use: ' + Object.keys(QF).join(', ') + ')'; }
    if (/[^\w\s.+\-*/()]/.test(s)) { return 'Only + − × ÷ ( ) numbers and field names'; }
    let d = 0; for (const ch of s) { if (ch === '(') { d++; } if (ch === ')') { d--; } if (d < 0) { return 'A ")" without "("'; } } if (d) { return 'A "(" is not closed'; }
    if (/[+\-*/]\s*$/.test(s) || /^\s*[*/]/.test(s)) { return 'The formula ends with an operator'; }
    return '';
  }
  function calcValue(col, raw) { if (!raw || calcCheck(col.code)) { return null; } return STS.excelCalc ? STS.excelCalc(col.code, (k) => (QF[k] ? QF[k](raw) : null)) : null; }
  function valueOf(col, sym, raw) {
    if (col.type === 'calc') { return calcValue(col, raw || rowOf(sym)); }
    const k = col.id + '|' + sym; const hit = VC[k]; const bars = barsOf(sym);
    if (hit && (hit.bars === bars || Date.now() - hit.at < 4000)) { return hit.v; }   // 2.4.6: the same bars give the same value (it was worked out again every 3 s and on every price update); moved bars at most every 4 s
    let v = null; const C = compile(col.code);
    if (C.prog && !(C.errors || []).length && bars && bars.length) {
      try {
        const r = fb().run(C.prog, bars); const pl = (r.plots || []).find((p) => p.n === (col.plot || 1)) || (r.plots || [])[0];
        if (pl && pl.v) { v = pl.v[pl.v.length - 1]; if (v != null && !isFinite(v)) { v = null; } }
        else { const last = bars.length - 1; const hitA = (r.alerts || []).some((a) => (a.i != null ? a.i : a.bar) === last); const O = r.orders || {}; const hitO = Array.isArray(O) ? O.some((o) => o && o.i === last) : Object.keys(O).some((k) => Array.isArray(O[k]) && !!O[k][last]); v = hitA || hitO ? true : false; }
      } catch (e) { v = null; }
    }
    VC[k] = { v, at: Date.now(), bars }; return v;
  }
  STS.formulaValue = (code, sym, plot) => valueOf({ id: 'adhoc' + code.length + code.slice(0, 20), code, plot: plot || 1 }, sym);

  // ---------------- Market Watch: the columns ----------------
  const KEY = 'sts.mwFxCols'; const cols = () => (STS.store.get(KEY, []) || []).filter((c) => c && c.id && c.code);
  const setCols = (list) => { STS.store.set(KEY, list); Object.keys(VC).forEach((k) => delete VC[k]); try { const w = watch(); if (w && w.setState) { w.setState({}); } } catch (e) { /* none */ } };
  const W = VW.watch.cls.prototype;
  if (W.__mwCols && !W.__sts195fx) {
    const c0 = W.__mwCols; W.__mwCols = function () { return c0.call(this).concat(cols().map((c) => [c.id, c.name, 'fx', c.w || 100, 'end', 'fx', 'ƒx ' + c.code.replace(/\s+/g, ' ').slice(0, 160)])); };
    const g0 = W.__mwGroups; W.__mwGroups = function () { return Object.assign(g0.call(this), { fx: T('FORMULAS') }); };
    const s0 = W.__mwSort; W.__mwSort = function (r, id) { if (/^fxc_/.test(String(id))) { const c = cols().find((x) => x.id === id); const v = c ? valueOf(c, r[0], r) : null; return v === true ? 1 : v === false ? 0 : v == null ? -Infinity : v; } return s0.apply(this, arguments); };
    const gr0 = W.__mwGrid; W.__mwGrid = function (shown, rows) {
      const out = gr0.apply(this, arguments); const C = cols(); if (!C.length) { return out; }
      const by = {}; C.forEach((c) => { by[c.id] = c; });
      rows.forEach((item, i) => {
        const d = Object.getOwnPropertyDescriptor(item, 'cells'); if (!d || !d.get) { return; } const g = d.get; let done = null;
        Object.defineProperty(item, 'cells', { configurable: true, enumerable: true, get: () => { if (done) { return done; } const cs = g(); const raw = shown[i];
          cs.forEach((c) => { const col = by[c.id]; if (!col || !raw) { return; } const v = valueOf(col, raw[0], raw);
            if (v === true || v === false) { c.t = v ? '✓' : ''; c.ink = v ? 'var(--up)' : 'var(--dim)'; c.fw = '700'; }
            else if (v == null) { c.t = '—'; c.ink = 'var(--dim)'; }
            else { const dd = col.dec == null ? 2 : col.dec; c.t = (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: dd, maximumFractionDigits: dd }); c.ink = col.tone ? (v > 0 ? 'var(--up)' : v < 0 ? 'var(--dn)' : 'var(--ink2)') : 'var(--ink)'; }
            c.isTxt = true; c.ff = 'var(--num, inherit)'; });
          done = cs; return cs; }, set: (x) => { done = x; } });
      });
      return out;
    };
    W.__sts195fx = 1;
  }

  // ---------------- the Formula columns window ----------------
  const EX = [['RSI 14', 'Plot1(RSI(Close, 14), "RSI");', 2], ['% from 50-day average', 'Plot1((Close / Average(Close, 50) - 1) * 100, "% vs MA50");', 2], ['Relative volume (20 days)', 'Plot1(Volume / Average(Volume, 20), "Rel vol");', 2], ['MACD histogram', 'Vars: M(0);\nM = MACD(Close, 12, 26);\nPlot1(M - XAverage(M, 9), "Hist");', 3], ['Above 200-day average', 'If Close > Average(Close, 200) then Alert("Above MA200");', 0], ['ATR % of price', 'Plot1(ATR(14) / Close * 100, "ATR %");', 2]];
  const EXC = [['Spread (ask − bid)', 'ask - bid', 2], ['Value traded (M)', 'tov / 1000000', 2], ['Bid / ask quantity', 'bidq / askq', 2], ['% below day high', '(high - last) / high * 100', 2], ['Cash out (M)', 'cout / 1000000', 2], ['Day move (last − open)', 'last - open', 2]];
  let COLS_S = null;
  function openCols(pre) {
    const open = STS.panels && STS.panels['mw-fxcols'] && !STS.panels['mw-fxcols'].closed;
    if (open && COLS_S) { if (pre) { COLS_S.edit = pre; } const p = STS.panels['mw-fxcols']; p.front(); p.refresh(); return p; }
    const S = { edit: pre || null }; COLS_S = S;
    return STS.panel({ id: 'mw-fxcols', title: 'Custom columns', w: 780, h: 640, render(b, ctx) {
      b.textContent = '';
      b.appendChild(el('div', { class: 'sx-muted', style: 'font-size:12px;margin-bottom:8px', text: T('Shows the last value of the plot for every symbol (daily history, today = live price). Scan and Alert formulas show ✓ when true.') }));
      if (!S.edit) {
        const L = cols();
        const bar = el('div', { style: 'display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap' }, [el('button', { type: 'button', class: 'sx-btn sx-primary', text: '+ ' + T('Add column'), on: { click: () => { S.edit = { id: '', name: '', code: '', plot: 1, dec: 2, src: '' }; ctx.refresh(); } } })]);
        b.appendChild(bar);
        if (!L.length) { b.appendChild(el('div', { class: 'sx-empty sx-muted', text: T('No formula columns yet.') })); }
        else {
          const tb = el('table', { class: 'sx-table sx-dense' }); tb.appendChild(el('tr', {}, ['Column name', 'Type', 'Formula', 'Plot', 'Decimals', ''].map((h) => el('th', { text: T(h) }))));
          L.forEach((c, i) => tb.appendChild(el('tr', {}, [el('td', { text: c.name, style: 'font-weight:600' }), el('td', { text: T(c.type === 'calc' ? 'Quote fields' : 'PRO Script') }), el('td', { text: c.code.replace(/\s+/g, ' ').slice(0, 70), style: 'font-family:var(--mono, monospace);font-size:11px' }), el('td', { text: c.type === 'calc' ? '—' : String(c.plot || 1) }), el('td', { text: String(c.dec == null ? 2 : c.dec) }),
            el('td', { style: 'white-space:nowrap' }, [el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Edit'), on: { click: () => { S.edit = Object.assign({}, c); ctx.refresh(); } } }), ' ', el('button', { type: 'button', class: 'sx-btn sx-sm sx-danger', text: T('Delete'), on: { click: () => { setCols(cols().filter((x) => x.id !== c.id)); ctx.refresh(); } } })])])));
          b.appendChild(tb);
        }
        b.appendChild(el('div', { class: 'sx-muted', style: 'margin-top:12px;font-size:11px;font-weight:700;letter-spacing:.06em', text: T('Examples').toUpperCase() }));
        b.appendChild(el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px' }, EX.map((x) => el('button', { type: 'button', class: 'sx-btn sx-sm', text: '+ ' + x[0], on: { click: () => { S.edit = { id: '', name: x[0], code: x[1], plot: 1, dec: x[2], src: '' }; ctx.refresh(); } } })).concat(EXC.map((x) => el('button', { type: 'button', class: 'sx-btn sx-sm', text: '+ ' + x[0], title: x[1], on: { click: () => { S.edit = { id: '', type: 'calc', name: x[0], code: x[1], dec: x[2] }; ctx.refresh(); } } })))));
        return;
      }
      // ---- editor ----
      const E = S.edit; const saved = savedList(); const isCalc = E.type === 'calc';
      const typ = el('select', { class: 'sx-select' }, [['', 'PRO Script formula (daily history)'], ['calc', 'Calculation on live quote fields']].map((o) => el('option', { value: o[0], text: T(o[1]) }))); typ.value = isCalc ? 'calc' : '';
      typ.onchange = () => { E.type = typ.value; E.name = name.value; E.code = code.value; ctx.refresh(); };
      const name = el('input', { class: 'sx-input', value: E.name || '', placeholder: T('Column name') });
      const src = el('select', { class: 'sx-select' }, [el('option', { value: '', text: T('Write a formula') })].concat(saved.map((f) => el('option', { value: f.id, text: (f.kind ? '[' + f.kind + '] ' : '') + f.name }))));
      src.value = E.src || '';
      const code = el('textarea', { class: 'sx-input sx-fx-code', spellcheck: 'false', style: 'height:150px;font-family:var(--mono, monospace);font-size:12px;line-height:18px;white-space:pre' }); code.value = E.code || '';
      const plot = el('select', { class: 'sx-select sx-sm', style: 'width:auto' }, [1, 2, 3, 4].map((n) => el('option', { value: n, text: 'Plot' + n }))); plot.value = String(E.plot || 1);
      const dec = el('select', { class: 'sx-select sx-sm', style: 'width:auto' }, [0, 1, 2, 3, 4].map((n) => el('option', { value: n, text: String(n) }))); dec.value = String(E.dec == null ? 2 : E.dec);
      const tone = el('input', { type: 'checkbox' }); tone.checked = !!E.tone;
      const msg = el('div', { style: 'min-height:20px;font-size:12px;margin:6px 0' }); const out = el('div');
      src.onchange = () => { const f = saved.find((x) => x.id === src.value); if (f) { code.value = f.code; if (!name.value.trim()) { name.value = f.name; } } check(); };
      const check = () => { if (isCalc) { msg.textContent = ''; const er = calcCheck(code.value); if (er) { msg.appendChild(el('div', { class: 'sx-dn', text: '● ' + T(er) })); return false; } msg.appendChild(el('div', { class: 'sx-up', text: '✓ ' + T('Compiled') })); return true; }
        const C = compile(code.value); const errs = (C.errors || []); msg.textContent = ''; if (!code.value.trim()) { return false; }
        if (errs.length) { errs.slice(0, 4).forEach((e) => msg.appendChild(el('div', { class: 'sx-dn', text: '● ' + T('Line') + ' ' + (e.line || 1) + ' · ' + e.msg }))); return false; }
        msg.appendChild(el('div', { class: 'sx-up', text: '✓ ' + T('Compiled') })); return true; };
      code.addEventListener('input', () => { clearTimeout(code.__t); code.__t = setTimeout(check, 250); });
      const test = () => { out.textContent = ''; if (!check()) { return; } const col = { id: 'test' + Date.now(), type: isCalc ? 'calc' : '', code: code.value, plot: Number(plot.value) }; const w = watch(); const sel = (w.state || {}).sel; const syms = [sel].concat(((w.__lastRows || []).map((r) => r[0])), ((w.quotes && w.quotes()) || []).map((r) => r[0])).filter((s, i, a) => s && a.indexOf(s) === i && !/^(TASI|NOMUC)/.test(s)).slice(0, 8);
        const tb = el('table', { class: 'sx-table sx-dense' }); tb.appendChild(el('tr', {}, [el('th', { text: T('Symbol') || 'Symbol' }), el('th', { text: '' }), el('th', { class: 'r', text: T('Value') })]));
        syms.forEach((s) => { const v = valueOf(col, s); const dd = Number(dec.value); tb.appendChild(el('tr', {}, [el('td', { text: s, style: 'color:var(--acc);font-weight:600' }), el('td', { text: STS.names ? STS.names.short(s) : '' }), el('td', { class: 'r', text: v === true ? '✓' : v === false ? '—' : v == null ? '—' : v.toFixed(dd) })])); });
        out.appendChild(tb); };
      const save = () => { if (!check()) { STS.toast(T('Fix the errors first'), 'error'); return; } const L = cols(); const id = E.id || 'fxc_' + Date.now().toString(36); const o = { id, type: isCalc ? 'calc' : '', name: name.value.trim() || 'ƒx', code: code.value, plot: Number(plot.value), dec: Number(dec.value), tone: tone.checked, src: isCalc ? '' : src.value };
        const i = L.findIndex((x) => x.id === id); if (i >= 0) { L[i] = Object.assign(L[i], o); } else { L.push(o); } setCols(L);
        // a new column shows at once (not hidden) in Market Watch
        try { const w = watch(); const P = w.__mwPrefs(); if (P.hidden && P.hidden[id]) { const h = Object.assign({}, P.hidden); delete h[id]; w.__mwSet({ hidden: h }); } } catch (e) { /* none */ }
        S.edit = null; ctx.refresh(); STS.toast(T('Formula column') + ' · ' + o.name, 'success'); };
      const row = (lab, x) => el('label', { style: 'display:flex;flex-direction:column;gap:4px;font-size:12px;flex:1;min-width:140px' }, [el('span', { class: 'sx-muted', text: T(lab) }), x]);
      b.appendChild(el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, [row('Column name', name), row('Type', typ)].concat(isCalc ? [] : [row('Saved formula', src)])));
      b.appendChild(el('div', { style: 'margin-top:8px' }, [el('span', { class: 'sx-muted', style: 'font-size:12px', text: T('Formula') + (isCalc ? ' (+ − × ÷ ( ) ' + T('and the fields below') + ')' : ' (PRO Script)') }), code]));
      if (isCalc) { code.style.height = '60px'; code.placeholder = 'ask - bid'; b.appendChild(el('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;margin-top:4px' }, Object.keys(QF).map((k) => el('button', { type: 'button', class: 'sx-btn sx-sm', text: k, on: { click: () => { const p = code.selectionStart || code.value.length; code.value = code.value.slice(0, p) + k + code.value.slice(code.selectionEnd || p); code.focus(); code.setSelectionRange(p + k.length, p + k.length); check(); } } })))); }
      b.appendChild(msg);
      b.appendChild(el('div', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' }, [el('span', { class: 'sx-muted', text: T('Plot') }), plot, el('span', { class: 'sx-muted', text: T('Decimals') }), dec, el('label', { style: 'display:flex;gap:4px;align-items:center' }, [tone, el('span', { text: T('Colour + / −') })]), el('span', { style: 'flex:1' }),
        el('button', { type: 'button', class: 'sx-btn', text: T('Test'), on: { click: test } }), el('button', { type: 'button', class: 'sx-btn', text: T('Cancel'), on: { click: () => { S.edit = null; ctx.refresh(); } } }), el('button', { type: 'button', class: 'sx-btn sx-primary', text: T('Save'), on: { click: save } })]));
      b.appendChild(el('div', { style: 'margin-top:8px' }, [out]));
      if (isCalc) { plot.style.display = 'none'; } check(); if (!isCalc) { attachAC(code); }
      if (E.autotest) { E.autotest = false; setTimeout(test, 50); }
    } });
  }
  STS.formulaColumns = openCols;
  STS.actions = STS.actions || {}; STS.actions.fxcols = () => openCols();
  if (STS.menuAdd) { STS.menuAdd('analyze', { id: 'analyze/fxcols', title: 'Formula columns', ar: 'أعمدة المعادلات', items: [['analyze.fxcols', 'Formula columns in Market Watch…', 'أعمدة المعادلات في مراقبة السوق…', 'sts:fxcols']] }); STS.menuAdd('view', { id: 'view/customcols', title: 'Custom columns', ar: 'أعمدة مخصصة', items: [['view.customcols', 'Custom columns in Market Watch…', 'أعمدة مخصصة في مراقبة السوق…', 'sts:fxcols']] }); }

  // ---------------- formulas file: save / open ----------------
  function saveFile() {
    const list = savedList(); const pack = { kind: 'sts-formulas', v: 1, app: 'Smart Trade Station', version: STS.version, saved: new Date().toISOString(), formulas: list.map((f) => ({ name: f.name, kind: f.kind, code: f.code })), columns: cols().map((c) => ({ name: c.name, code: c.code, plot: c.plot, dec: c.dec, tone: !!c.tone })) };
    const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(pack, null, 1)], { type: 'application/json' })), download: 'STS_formulas_' + new Date().toISOString().slice(0, 10) + '.json' }); document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
    STS.toast(T('Save formulas file') + ' · ' + list.length, 'success');
  }
  function importPack(pack) {
    if (!pack || pack.kind !== 'sts-formulas' || !Array.isArray(pack.formulas)) { throw new Error('Not a Smart Ticker formulas file'); }
    const fi = fb(); const mine = Object.assign({}, (fi.state || {}).mine || {}); const have = {}; Object.values(mine).forEach((m) => { have[(m.name || '') + '|' + m.code] = 1; });
    let n = 0; pack.formulas.forEach((f, i) => { if (!f || !f.code || have[(f.name || '') + '|' + f.code]) { return; } const id = 'm_' + Date.now().toString(36) + i; mine[id] = { id, name: String(f.name || 'Formula').slice(0, 80), kind: f.kind || 'Indicator', code: String(f.code) }; n++; });
    fi.setState({ mine });
    if (Array.isArray(pack.columns)) { const L = cols(); pack.columns.forEach((c, i) => { if (c && c.code && !L.some((x) => x.code === c.code && x.name === c.name)) { L.push({ id: 'fxc_' + Date.now().toString(36) + i, name: String(c.name || 'ƒx'), code: String(c.code), plot: Number(c.plot) || 1, dec: c.dec == null ? 2 : Number(c.dec), tone: !!c.tone }); } }); setCols(L); }
    return n;
  }
  STS.importFormulas = importPack;
  function openFile() {
    const inp = el('input', { type: 'file', accept: '.json,application/json', style: 'display:none' }); document.body.appendChild(inp);
    inp.onchange = () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) { return; } const rd = new FileReader(); rd.onload = () => { try { const n = importPack(JSON.parse(String(rd.result || ''))); STS.toast(n + ' ' + T('formulas imported'), 'success'); } catch (e) { STS.toast(e.message, 'error'); } }; rd.readAsText(f); };
    inp.click();
  }

  // ---------------- Formula builder: new actions ----------------
  const F = VW.formula.cls.prototype;
  if (F.__kVals && !F.__sts195fx) {
    const k0 = F.__kVals; F.__kVals = function (cfg) {
      if (cfg && Array.isArray(cfg.actions) && cfg.actions.some((a) => a.id === 'chart') && !cfg.actions.some((a) => a.id === 'mwcol')) {
        const me = this;
        cfg.actions.splice(2, 0, { id: 'mwcol', label: 'Add to Market Watch', ic: 'list', run: () => { const st = me.state || {}; const C = compile(st.code || ''); if ((C.errors || []).length) { STS.toast(T('Fix the errors first'), 'error'); return; } openCols({ id: '', name: st.name || 'ƒx', code: st.code || '', plot: 1, dec: 2, src: '', autotest: true }); } });
        cfg.actions.push({ id: 'fxsave', label: 'Save formulas file', ic: 'down', run: saveFile, adv: true }, { id: 'fxopen', label: 'Open formulas file', ic: 'up', run: openFile, adv: true });
        if (cfg.pins && cfg.pins.adv && cfg.pins.adv.indexOf('mwcol') < 0) { cfg.pins.adv.splice(3, 0, 'mwcol'); }
        if (cfg.pins && cfg.pins.beg && cfg.pins.beg.indexOf('mwcol') < 0) { cfg.pins.beg.push('mwcol'); }
      }
      return k0.call(this, cfg);
    };
    // (the PRO Script parser already says "did you mean …?" for unknown names)
    F.__sts195fx = 1;
  }

  // ---------------- 1.9.6: import from TC2000 (PCF, personal criteria formulas) ----------------
  // Pine Script (TradingView), EasyLanguage, MetaStock, AmiBroker and Python were already in the import window.
  if (F.importCode && !F.__sts196tc) {
    const FLD = { C: 'Close', O: 'Open', H: 'High', L: 'Low', V: 'Volume' };
    const lc0 = F.langCatalog; F.langCatalog = function () { const L = lc0.apply(this, arguments); if (!L.some((x) => x[0] === 'tc2000')) { const i = L.findIndex((x) => x[0] === 'pine'); L.splice(i + 1, 0, ['tc2000', 'TC2000 PCF', 'PCF', 'pcf.txt', true, false, 'TC2000 personal criteria formula']); } return L; };
    const dl0 = F.detectLang; F.detectLang = function (src) { const s = String(src || ''); if (!/[;{}:=]=?\s*$|[;{}]|:=/.test(s) && (/\b(X?AVG|MAX|MIN)[COHLV]\d+|\b[COHLV]\d{1,3}\b/i.test(s) || /(^|[-+*/<>=(\s])[COHLV](?=\s*[-+*/<>=)]|\s*$)/.test(s)) && !/\b(Close|Open|High|Low|Volume|close|open|high|low|volume)\b/.test(s) && !/\b(ta\.|plot|input)\b/.test(s)) { return 'tc2000'; } return dl0.apply(this, arguments); };
    const sc0 = F.sampleCode; F.sampleCode = function (lang) { if (lang === 'tc2000') { return 'C > AVGC50 AND AVGC50 > AVGC200 AND V > 1.5 * AVGV20 AND C > MAXH20.1'; } return sc0.apply(this, arguments); };
    const ic0 = F.importCode; F.importCode = function (src, langIn) {
      const lang = langIn === 'auto' ? this.detectLang(src) : langIn; if (lang !== 'tc2000') { return ic0.apply(this, arguments); }
      const report = []; const add = (status, text, note) => report.push({ line: 0, status, text: String(text || '').slice(0, 90), note: note || '' });
      let e = String(src || '').replace(/\r/g, '').trim();
      const off = (k) => (k && Number(k) > 0 ? '[' + Number(k) + ']' : '');
      e = e.replace(/\b(X?)AVG([COHLV])(\d+)(?:\.(\d+))?\b/gi, (m, x, f, n, k) => { add('ok', m, (x ? 'Exponential' : 'Simple') + ' average → ' + (x ? 'XAverage' : 'Average') + '(' + FLD[f.toUpperCase()] + ', ' + n + ')' + off(k)); return (x ? 'XAverage(' : 'Average(') + FLD[f.toUpperCase()] + ', ' + n + ')' + off(k); });
      e = e.replace(/\b(MAX|MIN)([COHLV])(\d+)(?:\.(\d+))?\b/gi, (m, w, f, n, k) => { const fn = /max/i.test(w) ? 'Highest' : 'Lowest'; add('ok', m, fn + '(' + FLD[f.toUpperCase()] + ', ' + n + ')' + off(k)); return fn + '(' + FLD[f.toUpperCase()] + ', ' + n + ')' + off(k); });
      e = e.replace(/\b([COHLV])(\d{1,3})?\b/gi, (m, f, k) => FLD[f.toUpperCase()] + off(k));
      e = e.replace(/\bAND\b/gi, 'and').replace(/\bOR\b/gi, 'or').replace(/\bNOT\b/gi, 'not').replace(/\bABS\s*\(/gi, 'Abs(').replace(/==/g, '=').replace(/!=/g, '<>');
      if (/\bVolume\b/.test(e)) { add('approx', 'V', 'TC2000 volume is in hundreds of shares; Smart Ticker uses shares — check fixed volume numbers'); }
      const cond = /[<>=]|\band\b|\bor\b/i.test(e);
      const code = '{ Imported from TC2000 PCF: ' + String(src).replace(/[{}]/g, '').trim().slice(0, 140) + ' }\n' + (cond ? 'If ' + e + ' then\n    Alert("TC2000 condition");\n' : 'Plot1(' + e + ', "TC2000");\n');
      const p = this.parse(code); add(p.errors.length ? 'approx' : 'ok', 'TC2000 PCF', p.errors.length ? p.errors.length + ' line(s) need attention after import' : (cond ? 'Imported as a Scan (true = alert)' : 'Imported as an Indicator (Plot1)'));
      return { lang: 'tc2000', code, report };
    };
    F.__sts196tc = 1;
  }

  // ---------------- auto-complete (Formula builder editor + the column editor) ----------------
  const WORDS = ['Inputs', 'Vars', 'If', 'Then', 'Else', 'Begin', 'End', 'And', 'Or', 'Not', 'Buy', 'Sell', 'SellShort', 'BuyToCover', 'next bar at market', 'crosses above', 'crosses below', 'Plot1', 'Plot2', 'Plot3', 'Plot4', 'Alert', 'Close', 'Open', 'High', 'Low', 'Volume', 'SetStopLossPct', 'SetProfitTargetPct', 'True', 'False'];
  function candidates(code, prefix) {
    const out = []; const p = prefix.toUpperCase(); let spec = {}; try { spec = fb().fnSpec(); } catch (e) { spec = {}; }
    Object.keys(spec).forEach((k) => { if (k.indexOf(p) === 0) { const s = spec[k]; const sig = String(s[3] || k); out.push({ ins: sig.split('(')[0] + '(', label: sig, desc: s[2] || '', kind: 'ƒ' }); } });
    WORDS.forEach((w) => { if (w.toUpperCase().indexOf(p) === 0 && !out.some((o) => o.ins.toUpperCase() === w.toUpperCase())) { out.push({ ins: w, label: w, desc: '', kind: 'k' }); } });
    // the formula's own inputs and variables
    const dec = /(?:Inputs|Vars)\s*:\s*([^;]*)/gi; let m; const own = [];
    while ((m = dec.exec(code))) { m[1].split(',').forEach((x) => { const n = (x.trim().match(/^[A-Za-z_]\w*/) || [])[0]; if (n) { own.push(n); } }); }
    own.forEach((w) => { if (w.toUpperCase().indexOf(p) === 0 && w.toUpperCase() !== p) { out.unshift({ ins: w, label: w, desc: '', kind: 'v' }); } });
    return out.filter((o) => o.ins.toUpperCase() !== p).slice(0, 12);
  }
  let AC = null;
  function closeAC() { if (AC) { AC.box.remove(); AC = null; } }
  function caretXY(ta) {
    const cs = getComputedStyle(ta); const v = ta.value.slice(0, ta.selectionStart); const lines = v.split('\n'); const line = lines.length - 1; const col = lines[line].length;
    const cv = caretXY.cv || (caretXY.cv = document.createElement('canvas')); const g = cv.getContext('2d'); g.font = cs.fontSize + ' ' + cs.fontFamily; const cw = g.measureText('M').width;
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4; const r = ta.getBoundingClientRect();
    const rtl = cs.direction === 'rtl';
    const x = r.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth || 0) + col * cw - ta.scrollLeft; const y = r.top + parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth || 0) + (line + 1) * lh - ta.scrollTop;
    return { x: rtl ? r.left + 8 : Math.min(x, r.right - 260), y: Math.min(y + 2, r.bottom - 4) };
  }
  function showAC(ta) {
    const pos = ta.selectionStart; if (pos !== ta.selectionEnd) { closeAC(); return; }
    const before = ta.value.slice(0, pos); const m = /([A-Za-z_][A-Za-z0-9_]*)$/.exec(before);
    // not inside a comment { … } or a string "…"
    const inCmt = (before.match(/\{/g) || []).length > (before.match(/\}/g) || []).length; const inStr = ((before.match(/"/g) || []).length % 2) === 1;
    if (!m || m[1].length < 2 || inCmt || inStr) { closeAC(); return; }
    const list = candidates(ta.value, m[1]); if (!list.length) { closeAC(); return; }
    closeAC(); const p = caretXY(ta);
    const box = el('div', { class: 'sx-ac', role: 'listbox', style: { left: Math.round(p.x) + 'px', top: Math.round(p.y) + 'px', zIndex: String((STS.z && STS.z.next ? STS.z.next() : 9000) + 5000) } });
    AC = { box, ta, list, i: 0, word: m[1] };
    list.forEach((o, i) => { const it = el('div', { class: 'sx-ac-it' + (i === 0 ? ' on' : ''), role: 'option' }, [el('span', { class: 'sx-ac-k', text: o.kind }), el('b', { text: o.label }), el('span', { class: 'sx-ac-d', text: o.desc })]); it.addEventListener('mousedown', (e) => { e.preventDefault(); AC.i = i; acceptAC(); }); box.appendChild(it); });
    document.body.appendChild(box);
  }
  function moveAC(d) { if (!AC) { return; } AC.i = (AC.i + d + AC.list.length) % AC.list.length; [...AC.box.children].forEach((c, i) => c.classList.toggle('on', i === AC.i)); const on = AC.box.children[AC.i]; if (on && on.scrollIntoView) { on.scrollIntoView({ block: 'nearest' }); } }
  function acceptAC() {
    if (!AC) { return; } const { ta, list, i, word } = AC; const o = list[i]; const pos = ta.selectionStart;
    const v = ta.value; const start = pos - word.length; const nv = v.slice(0, start) + o.ins + v.slice(pos); const np = start + o.ins.length;
    closeAC(); ta.focus();
    // keep the editor's own undo + state in step (the Formula builder listens to "input")
    let done = false; try { ta.setSelectionRange(start, pos); done = document.execCommand && document.execCommand('insertText', false, o.ins); } catch (e) { done = false; }
    if (!done || ta.value !== nv) { ta.value = nv; ta.setSelectionRange(np, np); ta.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  function attachAC(ta) {
    if (!ta || ta.__ac) { return; } ta.__ac = 1;
    ta.addEventListener('input', () => { clearTimeout(ta.__acT); ta.__acT = setTimeout(() => { if (document.activeElement === ta) { showAC(ta); } }, 60); });
    ta.addEventListener('keydown', (e) => {
      if (e.key === ' ' && e.ctrlKey) { e.preventDefault(); showAC(ta); return; }
      if (!AC || AC.ta !== ta) { return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); moveAC(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); moveAC(-1); }
      else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); acceptAC(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeAC(); }
    }, true);
    ta.addEventListener('blur', () => setTimeout(closeAC, 120)); ta.addEventListener('scroll', closeAC);
  }
  STS.formulaAutocomplete = attachAC;
  // the Formula builder's editor (re-made when the screen redraws)
  if (!qs.get('solo')) { setInterval(() => { if (STS.view() !== 'formula') { return; } document.querySelectorAll('#app textarea.ed').forEach(attachAC); }, 700); }
})();

