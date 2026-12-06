/* STS 1.9 (update 2026-11-19) — Live Excel as structured tables (owner's "Enhanced Live Excel Export" requirement)
 * Instead of one GetCellValue formula per cell, the app keeps a FOLDER of live data files, one per feed, and the Excel live
 * link (STS-Excel-Bridge.ps1, Start menu › DirectFN › Excel live link) keeps each feed as a real Excel TABLE (ListObject)
 * on its own sheet, updated every second:
 *   - feeds: Market Watch as shown, all symbols, My Watch, each saved watch list, portfolio, scanner results, sectors —
 *     several at once in the same workbook (req. 1, 5);
 *   - each feed has its own columns, chosen and ordered by the user, including Short Name, Market Status and custom
 *     calculated fields such as "Last * Volume" (req. 3);
 *   - every selected column is always written; a value the feed does not have yet is written as an empty cell, never a
 *     shifted column (req. 4);
 *   - tables named STS_<feed> work with formulas (=XLOOKUP("1120", STS_Watch[Symbol], STS_Watch[Last])), PivotTables,
 *     Power Query and Power BI (req. 6); one connection for everything, no per-symbol formulas (req. 7);
 *   - feed sets are saved as named templates, reloaded with one click (req. 8);
 *   - column names in English or Arabic, UTF-8 so Arabic names are kept (req. 9).
 * Files: <folder>\STS_Feeds.json (list of feeds) + <folder>\<feed>.csv. The single-file live CSV (1.8) still works.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch) { return; }
  const T = (s) => STS.i18n.t(s); const el = STS.el;
  const watch = () => VW.watch.inst || (VW.watch.inst = new VW.watch.cls());
  const n0 = (v) => (v == null || v === '' || !isFinite(Number(v)) ? null : Number(v));
  STS.i18n.add({
    'Live Excel tables': 'جداول إكسل المباشرة', 'Feeds': 'مصادر البيانات', 'Add feed': 'إضافة مصدر', 'Feed name': 'اسم المصدر', 'Source': 'المصدر', 'Columns': 'الأعمدة', 'Custom field': 'حقل محسوب',
    'Templates': 'القوالب', 'Save as template…': 'حفظ كقالب…', 'Template name': 'اسم القالب', 'Load': 'تحميل', 'Delete': 'حذف', 'Pick a folder': 'اختر مجلداً', 'Start': 'تشغيل', 'Stop': 'إيقاف', 'Every': 'كل',
    'Column names in Arabic': 'أسماء الأعمدة بالعربية', 'Market Watch (as shown)': 'مراقبة السوق (كما تظهر)', 'All symbols': 'كل الرموز', 'My Watch': 'قائمتي', 'Portfolio': 'المحفظة', 'Scanner results': 'نتائج الماسح', 'Sectors': 'القطاعات', 'Watch list': 'قائمة مراقبة',
    'Symbol': 'الرمز', 'Short Name': 'الاسم المختصر', 'Company': 'الشركة', 'Last': 'آخر سعر', 'Bid': 'الطلب', 'Ask': 'العرض', 'Bid Qty': 'كمية الطلب', 'Ask Qty': 'كمية العرض', 'Volume': 'الكمية', 'Turnover': 'القيمة', 'Change': 'التغير', 'Change %': 'التغير %',
    'Open': 'الافتتاح', 'High': 'الأعلى', 'Low': 'الأدنى', 'Prev Close': 'الإغلاق السابق', 'VWAP': 'متوسط السعر المرجح', 'Trades': 'الصفقات', 'Net Cash': 'صافي السيولة', 'Cash In': 'السيولة الداخلة', 'Cash Out': 'السيولة الخارجة', 'Cash Map %': 'خريطة السيولة %',
    'Spread %': 'الفارق %', 'Range %': 'المدى %', 'Sector': 'القطاع', 'Market': 'السوق', 'Type': 'النوع', 'Market Status': 'حالة السوق', 'Updated': 'آخر تحديث', 'Qty': 'الكمية المملوكة', 'Avg Cost': 'متوسط التكلفة', 'Market Value': 'القيمة السوقية', 'P&L': 'الربح والخسارة', 'P&L %': 'الربح والخسارة %',
    'Stocks': 'الأسهم', 'Up': 'مرتفع', 'Down': 'منخفض', 'Pre-open': 'ما قبل الافتتاح', 'Open market': 'السوق مفتوح', 'Closing auction': 'مزاد الإغلاق', 'Trade at last': 'التداول على سعر الإغلاق', 'Closed': 'مغلق',
    'LIVE': 'مباشر', 'STOPPED': 'متوقف', 'No folder picked yet': 'لم يتم اختيار مجلد بعد', 'Name': 'الاسم', 'Formula': 'المعادلة', 'Add': 'إضافة', 'Remove': 'إزالة', 'Up ↑': 'أعلى ↑', 'Down ↓': 'أسفل ↓',
    'How to use it in Excel': 'طريقة الاستخدام في إكسل', 'Save the Excel live link': 'حفظ رابط إكسل المباشر', 'Cancel': 'إلغاء', 'Save': 'حفظ', 'Edit': 'تعديل',
  });

  // ---------------- fields ----------------
  const D = () => STS.tdwl;
  const secName = (k) => { const S = D(); if (!S) { return ''; } return STS.i18n.lang() === 'ar' ? S.nameAr(k) : (S.names()[k] || k); };
  function marketStatus() {
    const d = new Date(Date.now() + (new Date().getTimezoneOffset() + 180) * 60000); const wd = d.getUTCDay(); const s = d.getUTCHours() * 3600 + d.getUTCMinutes() * 60;
    if (wd === 5 || wd === 6) { return 'Closed'; }
    if (s >= 9.5 * 3600 && s < 10 * 3600) { return 'Pre-open'; } if (s >= 10 * 3600 && s < 15 * 3600) { return 'Open market'; }
    if (s >= 15 * 3600 && s < 15 * 3600 + 600) { return 'Closing auction'; } if (s >= 15 * 3600 + 600 && s < 15 * 3600 + 1200) { return 'Trade at last'; } return 'Closed';
  }
  let trCount = null; let trAt = 0;
  const trades = (s) => { if (!trCount || Date.now() - trAt > 1500) { trCount = {}; ((window.__stsFeed || {}).tape || []).forEach((t) => { trCount[t.sym] = (trCount[t.sym] || 0) + 1; }); trAt = Date.now(); } return trCount[s] || null; };
  const R2 = (v, d) => (v == null ? null : Math.round(v * Math.pow(10, d)) / Math.pow(10, d));
  const FIELDS = [
    ['sym', 'Symbol', (r) => r[0]], ['short', 'Short Name', (r) => (STS.names ? STS.names.short(r[0], r[1]) : r[1])], ['company', 'Company', (r) => (D() && D().longName ? D().longName(r[0], r[1]) : r[1])],
    ['last', 'Last', (r) => R2(n0(r[3]), 3)], ['bid', 'Bid', (r) => R2(n0(r[7]), 3)], ['ask', 'Ask', (r) => R2(n0(r[8]), 3)], ['bidq', 'Bid Qty', (r) => n0(r[6])], ['askq', 'Ask Qty', (r) => n0(r[9])],
    ['vol', 'Volume', (r) => n0(r[10])], ['tov', 'Turnover', (r) => R2(n0(r[11]), 2)], ['chg', 'Change', (r) => R2(n0(r[5]), 3)], ['pct', 'Change %', (r) => R2(n0(r[4]), 2)],
    ['open', 'Open', (r) => R2(n0(r[13]), 3)], ['high', 'High', (r) => R2(n0(r[14]), 3)], ['low', 'Low', (r) => R2(n0(r[15]), 3)], ['prev', 'Prev Close', (r) => R2(n0(r[16]), 3)],
    ['vwap', 'VWAP', (r) => (n0(r[10]) ? R2(r[11] / r[10], 3) : null)], ['trades', 'Trades', (r) => trades(r[0])], ['net', 'Net Cash', (r) => R2(n0(r[17]), 2)], ['cin', 'Cash In', (r) => R2(n0(r[20]), 2)],
    ['cout', 'Cash Out', (r) => (n0(r[11]) != null && n0(r[20]) != null ? R2(r[11] - r[20], 2) : null)], ['cmap', 'Cash Map %', (r) => R2(n0(r[12]), 2)], ['spread', 'Spread %', (r) => R2(n0(r[18]), 3)], ['range', 'Range %', (r) => R2(n0(r[19]), 2)],
    ['sector', 'Sector', (r) => (D() ? secName(D().sector(r[0])) : '')], ['market', 'Market', (r) => (D() ? T(({ main: 'Main Market', nomu: 'Nomu', sukuk: 'Sukuk & bonds', futures: 'Futures', options: 'Options' })[D().market(r)] || '') : '')],
    ['type', 'Type', (r) => (D() ? D().type(r).toUpperCase() : '')], ['status', 'Market Status', () => T(marketStatus())], ['updated', 'Updated', () => new Date().toTimeString().slice(0, 8)],
  ];
  const FMAP = {}; FIELDS.forEach((f) => { FMAP[f[0]] = f; });
  const DEFAULT_COLS = ['sym', 'short', 'last', 'chg', 'pct', 'bid', 'ask', 'vol', 'tov', 'net', 'cmap', 'status', 'updated'];

  // custom calculated fields: + − × ÷ ( ) numbers and field keys, e.g. "last * vol", "(high - low) / prev * 100"
  function calc(expr, get) {
    const toks = String(expr || '').match(/\d+\.?\d*|[A-Za-z_]\w*|[-+*/()]/g) || []; let i = 0;
    const prim = () => { const t = toks[i++]; if (t == null) { throw new Error('end'); } if (t === '(') { const v = add(); i++; return v; } if (t === '-') { const v = prim(); return v == null ? null : -v; } if (/^\d/.test(t)) { return Number(t); } const v = get(t.toLowerCase()); return v == null || !isFinite(Number(v)) ? null : Number(v); };
    const mul = () => { let a = prim(); while (toks[i] === '*' || toks[i] === '/') { const o = toks[i++]; const b = prim(); a = a == null || b == null ? null : o === '*' ? a * b : (b === 0 ? null : a / b); } return a; };
    const add = () => { let a = mul(); while (toks[i] === '+' || toks[i] === '-') { const o = toks[i++]; const b = mul(); a = a == null || b == null ? null : o === '+' ? a + b : a - b; } return a; };
    try { const v = add(); return v == null || !isFinite(v) ? null : Math.round(v * 10000) / 10000; } catch (e) { return null; }
  }
  STS.excelCalc = calc;

  // ---------------- sources ----------------
  const allRows = () => { try { return (watch().quotes() || []).filter((r) => r && r[0] && !/^(TASI|NOMUC)/i.test(String(r[0]))); } catch (e) { return []; } };
  function sources() {
    const w = watch(); const P = w.__mwPrefs ? w.__mwPrefs() : {}; const lists = (P.lists || []).map((L) => ['list:' + L.id, T('Watch list') + ' · ' + L.name]);
    let reps = []; try { reps = (JSON.parse(window.localStorage.getItem('sts.reports') || '[]') || []).map((c) => ['report:' + c.id, T('Report') + ' · ' + c.name]); } catch (e) { reps = []; }
    return [['shown', T('Market Watch (as shown)')], ['all', T('All symbols')], ['my', T('My Watch')]].concat(lists, [['portfolio', T('Portfolio')], ['scanner', T('Scanner results')], ['sectors', T('Sectors')], ['auctions', T('Auctions')]], reps);
  }
  function rowsOf(src) {
    const all = allRows(); const by = {}; all.forEach((r) => { by[r[0]] = r; }); const w = watch(); const st = w.state || {};
    if (src === 'all') { return all; }
    if (src === 'shown') { const s = w.__lastRows; return s && s.length ? s.map((r) => by[r[0]] || r) : all; }
    if (src === 'my') { return (st.pins || []).map((s) => by[s]).filter(Boolean); }
    if (/^list:/.test(src)) { const P = w.__mwPrefs ? w.__mwPrefs() : {}; const L = (P.lists || []).find((x) => 'list:' + x.id === src); return L ? L.syms.map((s) => by[s]).filter(Boolean) : []; }
    if (src === 'scanner') { const sc = VW.scanner && VW.scanner.inst; const R = sc && sc.__R; return R ? R.matched.map((m) => by[m.sym]).filter(Boolean) : []; }
    return all;
  }
  // 1.9.3 (PRO12 list item 1): a saved report as a live table — the whole report is worked out again on every write
  function reportTable(id) {
    const V = VW.reports; const RI = V && (V.inst || (V.inst = new V.cls())); if (!RI || !RI.dataset || !RI.tableMatrix) { return null; }
    let cfg = RI.__cfg && String(RI.__cfg.id) === String(id) ? RI.__cfg : null;
    if (!cfg) { try { cfg = (JSON.parse(window.localStorage.getItem('sts.reports') || '[]') || []).find((c) => String(c.id) === String(id)) || null; } catch (e) { cfg = null; } }
    if (!cfg) { return null; }
    const D = RI.dataset(cfg); const m = RI.tableMatrix(cfg, D, true);
    return { head: m.cols.map((c) => c[1]).concat(['Updated']), rows: m.rows.map((r) => r.concat([new Date().toTimeString().slice(0, 8)])) };
  }
  function tableOf(feed) {
    if (/^report:/.test(feed.src || '')) { const R = reportTable(feed.src.slice(7)); return R || { head: ['Report'], rows: [] }; }
    // 1.9.4: the auction (opening / closing): expected price, volume, surplus and change for every symbol
    if (feed.src === 'auctions') {
      const V = VW.auctions; const A = V && (V.inst || (V.inst = new V.cls())); if (!A || !A.book || !A.uncross) { return { head: ['Symbol'], rows: [] }; }
      const ph = (A.state && A.state.phase) || 'open'; const rows = (A.quotes() || []).filter((r) => r && r[0] && (r[3] > 0 || r[16] > 0) && !/^(TASI|NOMUC)/.test(r[0]));
      const out = rows.map((r) => { const ref = ph === 'open' ? r[16] : (r[3] || r[16]); const pc = r[16] || ref; const band = STS.tdwl && STS.tdwl.market(r) === 'nomu' ? 0.3 : 0.1; const u = A.uncross(A.book(r, ph, (A.state || {}).step || 0), ref || 1, pc ? { lo: pc * (1 - band), hi: pc * (1 + band) } : null); const src = (A.__bookSrc || {})[r[0]] || 'sample';
        return [r[0], STS.names ? STS.names.short(r[0], r[1]) : r[1], ph === 'open' ? 'Opening' : 'Closing', R2(pc, 3), u.cross ? R2(u.price, 3) : null, u.cross && pc ? R2(u.price - pc, 3) : null, u.cross && pc ? R2(((u.price - pc) / pc) * 100, 2) : null, u.cross ? u.vol : null, u.cross ? u.sur : null, u.cross ? R2(u.vol * u.price, 2) : null, src === 'dfn' ? 'DFN' : src === 'book' ? 'Order book' : 'Sample', new Date().toTimeString().slice(0, 8)]; });
      return { head: ['Symbol', 'Short Name', 'Auction', 'Prev Close', 'Expected Price', 'Change', 'Change %', 'Matched Volume', 'Surplus', 'Value', 'Source', 'Updated'], rows: out };
    }
    const lang = feed.ar ? 'ar' : 'en'; const H = (s) => (lang === 'ar' ? (STS.i18n.lang() === 'ar' ? T(s) : (window.__stsI18n && window.__stsI18n.D && window.__stsI18n.D[s]) || s) : s);
    const cust = (feed.custom || []).filter((c) => c && c.name && c.expr);
    if (feed.src === 'sectors') {
      const S = D(); const all = allRows().filter((r) => !S || S.type(r) === 'eq'); const by = {}; all.forEach((r) => { const k = S ? S.sector(r[0]) : 'other'; (by[k] = by[k] || []).push(r); });
      const head = ['Sector', 'Stocks', 'Up', 'Down', 'Turnover', 'Volume', 'Cash In', 'Cash Out', 'Net Cash', 'Cash Map %', 'Change %', 'Updated'];
      const rows = Object.keys(by).map((k) => { const m = by[k]; const tov = m.reduce((a, r) => a + (n0(r[11]) || 0), 0); const cin = m.reduce((a, r) => a + (n0(r[20]) || 0), 0); const wp = tov ? m.reduce((a, r) => a + (n0(r[4]) || 0) * (n0(r[11]) || 0), 0) / tov : null; return [secName(k), m.length, m.filter((r) => r[4] > 0).length, m.filter((r) => r[4] < 0).length, R2(tov, 2), m.reduce((a, r) => a + (n0(r[10]) || 0), 0), R2(cin, 2), R2(tov - cin, 2), R2(m.reduce((a, r) => a + (n0(r[17]) || 0), 0), 2), tov ? R2((cin / tov) * 100, 2) : null, R2(wp, 2), new Date().toTimeString().slice(0, 8)]; });
      return { head: head.map(H), rows };
    }
    if (feed.src === 'portfolio') {
      const PP = VW.portfolio && VW.portfolio.cls && VW.portfolio.cls.prototype; let hold = []; try { hold = (PP.holdingsDemo.call(VW.portfolio.inst || {}).rows) || []; } catch (e) { hold = []; }
      const by = {}; allRows().forEach((r) => { by[r[0]] = r; });
      const cols = (feed.cols || DEFAULT_COLS).filter((k) => FMAP[k]);
      const head = cols.map((k) => FMAP[k][1]).concat(['Qty', 'Avg Cost', 'Market Value', 'P&L', 'P&L %']).concat(cust.map((c) => c.name));
      const rows = hold.map((h) => { const r = by[h[0]] || [h[0], h[0]]; const last = n0(r[3]); const val = last != null ? h[1] * last : null; const cost = h[1] * h[2]; const vals = {}; cols.forEach((k) => { vals[k] = FMAP[k][2](r); }); Object.assign(vals, { qty: h[1], avgcost: h[2], value: val, pnl: val == null ? null : val - cost, pnlpct: val == null || !cost ? null : ((val - cost) / cost) * 100 }); return cols.map((k) => vals[k]).concat([h[1], h[2], R2(val, 2), R2(vals.pnl, 2), R2(vals.pnlpct, 2)]).concat(cust.map((c) => calc(c.expr, (key) => (vals[key] !== undefined ? vals[key] : FMAP[key] ? FMAP[key][2](r) : null)))); });
      return { head: head.map(H), rows };
    }
    const cols = (feed.cols || DEFAULT_COLS).filter((k) => FMAP[k]);
    const rows = rowsOf(feed.src).map((r) => { const vals = {}; const out = cols.map((k) => { const v = FMAP[k][2](r); vals[k] = v; return v; }); return out.concat(cust.map((c) => calc(c.expr, (key) => (vals[key] !== undefined ? vals[key] : FMAP[key] ? FMAP[key][2](r) : null)))); });
    return { head: cols.map((k) => FMAP[k][1]).concat(cust.map((c) => c.name)).map(H), rows };
  }
  STS.excelTable = tableOf;

  // ---------------- state, folder, writer ----------------
  const KEY = 'sts.excelFeeds'; const TPL = 'sts.excelTemplates';
  const safe = (s) => String(s || 'Feed').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Feed';
  const tableName = (s) => 'STS_' + (String(s || 'Feed').replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || 'Feed').slice(0, 40);
  const defFeeds = () => [{ id: 'f1', name: 'Watch', src: 'shown', cols: DEFAULT_COLS.slice(), custom: [], ar: false }];
  const ST = Object.assign({ feeds: defFeeds(), every: 1, auto: true }, STS.store.get(KEY, {}) || {});
  const save = () => STS.store.set(KEY, { feeds: ST.feeds, every: ST.every, auto: ST.auto });
  const X = { dir: null, timer: null, n: 0, last: '', err: '', sig: {} };
  const idb = () => new Promise((res, rej) => { try { const r = indexedDB.open('sts-excel', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } });
  const keep = async (h) => { try { const db = await idb(); await new Promise((res) => { const tx = db.transaction('h', 'readwrite'); tx.objectStore('h').put(h, 'dir'); tx.oncomplete = res; tx.onerror = res; }); db.close(); } catch (e) { /* none */ } };
  const loadDir = async () => { try { const db = await idb(); const h = await new Promise((res) => { const rq = db.transaction('h').objectStore('h').get('dir'); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => res(null); }); db.close(); return h; } catch (e) { return null; } };
  // GetCellValue("DFN|45333|<field>|ST<sym>.TDWL") field names → quote row index (same list as Export & Excel › LINK TO EXCEL)
  const GCV_FILE = 'STS_GetCellValue.csv';
  const GCV_COLS = [['ltp', 3], ['chg', 5], ['pctChg', 4], ['bbp', 7], ['bap', 8], ['bbq', 6], ['baq', 9], ['vol', 10], ['tovr', 11], ['open', 13], ['high', 14], ['low', 15], ['prvCls', 16], ['netCash', 17], ['cashMap', 12]];
  const csvCell = (v) => { if (v == null) { return ''; } if (typeof v === 'number') { return isFinite(v) ? String(v) : ''; } const s = String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/\u2212/g, '-').replace(/[\r\n]+/g, ' '); return /[",]/.test(s) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  async function writeFile(name, text) { const fh = await X.dir.getFileHandle(name, { create: true }); const ws = await fh.createWritable(); await ws.write(text); await ws.close(); }
  async function writeAll() {
    if (!X.dir) { return; }
    try {
      const manifest = { app: 'Smart Trade Station', version: STS.version, written: new Date().toISOString(), feeds: [] };
      for (const f of ST.feeds) {
        const t = tableOf(f); const file = safe(f.name) + '.csv';
        manifest.feeds.push({ id: f.id, name: safe(f.name), file, table: tableName(f.name), columns: t.head, rows: t.rows.length });
        const body = t.rows.map((r) => r.map(csvCell).join(',')).join('\r\n'); const text = '\uFEFF' + t.head.map(csvCell).join(',') + '\r\n' + body;
        const sig = body.replace(/,\d\d:\d\d:\d\d(?=\r|$)/g, '');   // the clock column alone is not a change
        if (X.sig[file] !== sig) { await writeFile(file, text); X.sig[file] = sig; }
      }
      // 1.9.7: every symbol under the PRO 12 GetCellValue field names, for the "STS Data" sheet of the Excel link workbook
      // (Export & Excel › LINK TO EXCEL): the Excel live link copies this file into that sheet, its GetCellValue cells follow
      {
        const file = GCV_FILE; let q = []; try { q = (watch().quotes() || []).filter((r) => r && r[0]); } catch (e) { q = []; }
        const body = q.map((r) => [String(r[0])].concat(GCV_COLS.map((c) => n0(r[c[1]]))).map(csvCell).join(',')).join('\r\n');
        if (q.length && X.sig[file] !== body) { await writeFile(file, '﻿' + ['Symbol'].concat(GCV_COLS.map((c) => c[0])).join(',') + '\r\n' + body); X.sig[file] = body; }
        manifest.getCellValue = file;
      }
      const ms = JSON.stringify(manifest.feeds.map((x) => [x.file, x.table, x.columns.join('|')]));
      if (X.sig.__m !== ms) { await writeFile('STS_Feeds.json', JSON.stringify(manifest, null, 1)); X.sig.__m = ms; }
      X.n += 1; X.last = new Date().toTimeString().slice(0, 8); X.err = '';
    } catch (e) { X.err = e.message || String(e); if (/permission|NotAllowed|not allowed/i.test(X.err)) { stop(); } }
  }

  // 2.2: Excel live link straight from the app. The terminal sends the GetCellValue table to the Excel live link on
  // 127.0.0.1 every second (STS-Excel-Bridge.ps1, started at Windows sign-in by the installer), which writes it into
  // the "STS Data" sheet of every open LINK TO EXCEL workbook. No live folder and no folder permission are needed, so
  // it keeps working after a restart (the folder permission of Tools > Live Excel tables is lost on every restart).
  STS.i18n.add({ 'Excel live link refused the data': 'رفض رابط إكسل المباشر البيانات', 'could not update': 'تعذّر تحديث', 'unprotect the "STS Data" sheet or save the workbook somewhere you can write': 'ألغِ حماية ورقة "STS Data" أو احفظ المصنف في مكان يمكن الكتابة فيه', 'Excel is in manual calculation, so GetCellValue cells change only after F9 (Formulas › Calculation Options › Automatic)': 'إكسل في وضع الحساب اليدوي، لذا لا تتغير خلايا GetCellValue إلا بعد F9 (الصيغ › خيارات الحساب › تلقائي)' });
  const XB = STS.excelLink = { url: 'http://127.0.0.1:47831', st: null, sig: '', sent: 0, next: 0, fails: 0, busy: false };
  async function gcvPush() {
    const now = Date.now(); if (XB.busy || now < XB.next) { return; }
    let q = []; try { q = (watch().quotes() || []).filter((r) => r && r[0]); } catch (e) { q = []; }
    if (!q.length) { return; }
    // 2.4: 12 significant digits, so Excel gets 62.55 and not 62.550000000000004 (a change worked out from two prices)
    const rn = (v) => { const x = n0(v); return x == null ? null : Number(x.toPrecision(12)); };
    const body = q.map((r) => [String(r[0])].concat(GCV_COLS.map((c) => rn(r[c[1]]))).map(csvCell).join(',')).join('\r\n');
    if (body === XB.sig && now - XB.sent < 5000) { return; }
    XB.busy = true;
    try {
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 3000);
      const r = await fetch(XB.url + '/gcv', { method: 'POST', body: ['Symbol'].concat(GCV_COLS.map((c) => c[0])).join(',') + '\r\n' + body, cache: 'no-store', signal: ctl.signal });
      clearTimeout(tm);
      const js = await r.json().catch(() => null);
      // 2.4: an answer that is not OK (data refused) is shown as such, not as a running link
      if (!r.ok) { XB.st = { refused: (js && js.error) || ('HTTP ' + r.status) }; XB.sig = ''; XB.fails += 1; XB.next = now + Math.min(15000, 2000 * XB.fails); }
      else { XB.st = js; XB.sig = body; XB.sent = now; XB.fails = 0; XB.next = 0; }
    } catch (e) { XB.st = null; XB.sig = ''; XB.fails += 1; XB.next = now + Math.min(15000, 2000 * XB.fails); }
    finally { XB.busy = false; xbBadge(); }
  }
  function xbState() {
    const st = XB.st; if (!st) { return ['off', 'XL', T('Excel live link is not running') + ' — ' + T('Start menu › DirectFN › Excel live link')]; }
    if (st.refused) { return ['wait', 'XL', T('Excel live link refused the data') + ': ' + st.refused]; }
    const pv = st.protectedView || []; const bk = st.books || []; const fl = st.failed || []; const mc = st.manualCalc || [];
    if (fl.length) { return ['wait', 'XL', T('Excel live link') + ': ' + T('could not update') + ' ' + fl.join(', ') + ' — ' + T('unprotect the "STS Data" sheet or save the workbook somewhere you can write')]; }
    if (pv.length) { return ['wait', 'XL', T('Click Enable Editing in Excel') + ': ' + pv.join(', ')]; }
    if (!st.excel) { return ['wait', 'XL', T('Excel live link is running') + ' — ' + T('open your LINK TO EXCEL workbook in desktop Excel')]; }
    if (!bk.length) { return ['wait', 'XL', T('Excel live link is running') + ' — ' + T('no open workbook has an "STS Data" sheet')]; }
    if (mc.length) { return ['wait', 'XL', T('Excel live link') + ': ' + bk.join(', ') + ' — ' + T('Excel is in manual calculation, so GetCellValue cells change only after F9 (Formulas › Calculation Options › Automatic)')]; }
    return ['on', 'XL', T('Excel live link') + ': ' + bk.join(', ') + ' · ' + (st.symbols || 0) + ' ' + T('symbols') + ' · ' + T('every second') + (st.error ? ' · ' + st.error : '')];
  }
  // 2.4: the badge used to be inserted into the screen header after the time; every redraw of the header took it out and
  // the next second put it back, so the header changed width every second (the buttons beside it shook). It is now drawn
  // in the overlay layer over a fixed gap kept after the time (CSS on [data-sts-local-clock]), so the header never moves.
  const XBB = new Map();
  function xbBadge() {
    const s = xbState(); const lay = STS.layer(); const zl = Number(lay && lay.style ? lay.style.zoom : 1) || 1; const rtl = document.documentElement.getAttribute('dir') === 'rtl' || (STS.i18n && STS.i18n.rtl && STS.i18n.rtl());
    document.querySelectorAll('#app .sts-xl-badge').forEach((x) => x.remove());   // a badge an older version put in the header
    const live = new Set();
    document.querySelectorAll('[data-sts-local-clock]').forEach((ck) => {
      const r = ck.getBoundingClientRect(); if (!r.width || !r.height) { return; }
      let b = XBB.get(ck);
      if (!b || !b.isConnected) { b = document.createElement('button'); b.type = 'button'; b.className = 'sts-xl-badge sts-xl-float'; b.setAttribute('data-noi18n', '1'); b.innerHTML = '<i></i><span>XL</span>'; b.addEventListener('click', () => STS.toast(xbState()[2], { timeout: 8000 })); lay.appendChild(b); XBB.set(ck, b); }
      live.add(ck);
      if (b.getAttribute('data-s') !== s[0] || b.title !== s[2]) { b.setAttribute('data-s', s[0]); b.title = s[2]; }
      const w = 40; const x = rtl ? r.left - 6 - w : r.right + 6; const y = r.top + (r.height - 18) / 2;
      const L = (x / zl).toFixed(1) + 'px'; const Tp = (y / zl).toFixed(1) + 'px'; if (b.style.left !== L) { b.style.left = L; } if (b.style.top !== Tp) { b.style.top = Tp; }
      // shown only where the header itself is on top (not under a floating window, a menu or a dialog)
      let open = true; try { const under = document.elementsFromPoint(x + w / 2, y + 9).find((e) => e !== b && !b.contains(e)); open = !!under && !!ck.parentNode && (ck.parentNode.contains(under) || under.contains(ck.parentNode)); } catch (e) { open = true; }
      const disp = open ? '' : 'none'; if (b.style.display !== disp) { b.style.display = disp; }
    });
    XBB.forEach((b, ck) => { if (!live.has(ck)) { if (!ck.isConnected) { b.remove(); XBB.delete(ck); } else { b.style.display = 'none'; } } });
  }
  window.addEventListener('resize', () => xbBadge()); document.addEventListener('mouseup', () => setTimeout(xbBadge, 30), true); STS.on && STS.on('view', () => setTimeout(xbBadge, 80)); STS.on && STS.on('lang', () => setTimeout(xbBadge, 80));
  STS.ready(() => setTimeout(() => { if (STS.embedded) { return; } XB.tk = ticker(1000, gcvPush); gcvPush(); }, 2500));

  // 2.2: the index panel flashes when a level changes (green up, red down): TASI / NOMUC cards and the TASI bar.
  // 2.3: only the TASI / NOMUC levels flash (the Turnover card flashed too, and red when it went from 999.9M to 1.00B),
  // the change is read as a number with its unit, and the flash restarts by swapping two animations (no forced layout).
  // Market Watch: the last price flashes for 0.8 s after every change; it used to show only until the screen redrew
  // (a blink, or a colour that stayed until the next redraw).
  (function () {
    const UNIT = { K: 1e3, M: 1e6, B: 1e9 };
    const num = (t) => { const s = String(t).replace(/[,\s]/g, '').replace(/[−–]/g, '-'); const m = s.match(/-?\d+(?:\.\d+)?/); if (!m) { return NaN; } const u = s.slice(m.index + m[0].length).charAt(0).toUpperCase(); return Number(m[0]) * (UNIT[u] || 1); };
    // the screens redraw their class attributes on every update, which cut class-based flashes short; an animation
    // started with element.animate() is not touched by a redraw, restarts cleanly and needs no forced layout
    const RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pal = null; let palAt = 0;
    const colors = () => { if (!pal || Date.now() - palAt > 3000) { const cs = getComputedStyle(document.documentElement); pal = { up: (cs.getPropertyValue('--up') || '').trim() || '#16c784', dn: (cs.getPropertyValue('--dn') || '').trim() || '#ea3943' }; palAt = Date.now(); } return pal; };
    // 2.5.3: one switch for every flash of the app (Settings › Price flash, or the tape's menu): off, soft (the default: a light tint that fades, the text keeps its
    // colour) or strong (the 2.5.2 look: a solid colour with white text). The ticker tape, the TASI / NOMUC cards, the TASI bar and Market Watch all follow it.
    let fcAt = 0; let fcV = null;
    STS.flashCfg = () => { const n = Date.now(); if (!fcV || n - fcAt > 1500) { const m = String((STS.store.get('sts.flash', null) || {}).mode || 'soft'); fcV = { mode: m === 'off' || m === 'strong' ? m : 'soft' }; fcAt = n; } return fcV; };
    STS.flashMode = (m) => { STS.store.set('sts.flash', { mode: m === 'off' || m === 'strong' ? m : 'soft' }); fcV = null; };
    const rgba = (c, a) => {
      const s = String(c || '').trim(); let m = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
      if (m) { let h = m[1]; if (h.length === 3) { h = h.replace(/./g, (x) => x + x); } const n = parseInt(h, 16); return 'rgba(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ', ' + a + ')'; }
      m = s.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i); if (m) { return 'rgba(' + m[1] + ', ' + m[2] + ', ' + m[3] + ', ' + a + ')'; }
      return 'color-mix(in srgb, ' + s + ' ' + Math.round(a * 100) + '%, transparent)';
    };
    STS.flashEl = (el2, up, kind) => {
      if (!el2 || !el2.animate) { return; }
      if (el2.__stsAnim) { try { el2.__stsAnim.cancel(); } catch (e) { /* gone */ } el2.__stsAnim = null; }
      const mode = STS.flashCfg().mode; if (mode === 'off') { return; }
      const strong = mode === 'strong'; const mw = kind === 'mw'; const tape = kind === 'tape';
      let k; let dur;
      if (mw) {
        const c = up ? 'rgba(0, 146, 74, 0.34)' : 'rgba(220, 31, 38, 0.32)'; dur = 800;
        k = [{ backgroundColor: c, offset: 0 }, { backgroundColor: c, offset: 0.3 }, { backgroundColor: 'transparent' }];
      } else if (strong && !tape) {
        const c = colors()[up ? 'up' : 'dn']; dur = 700;
        k = [{ backgroundColor: c, color: '#fff', borderRadius: '3px', offset: 0 }, { backgroundColor: c, color: '#fff', borderRadius: '3px', offset: 0.25 }, { backgroundColor: 'transparent', borderRadius: '3px' }];
      } else {
        // soft: a light tint of the colour that fades out, no change of the text colour (the tape is always dark, so it has its own colours)
        const c = tape ? (up ? 'rgba(34, 197, 139, ' : 'rgba(240, 80, 110, ') + (strong ? 0.38 : 0.2) + ')' : rgba(colors()[up ? 'up' : 'dn'], 0.28);
        dur = tape ? (strong ? 900 : 600) : 650;
        k = [{ backgroundColor: c, borderRadius: '3px', offset: 0 }, { backgroundColor: c, borderRadius: '3px', offset: 0.2 }, { backgroundColor: 'transparent', borderRadius: '3px' }];
      }
      el2.__stsAnim = el2.animate(k, { duration: RM ? 300 : dur, easing: 'ease-out' });
    };
    const last = new Map();
    const flash = (key, el2) => {
      const t = (el2.textContent || '').trim(); if (!t) { return; }
      const p = last.get(key); last.set(key, t); if (p == null || p === t) { return; }
      const a = num(p); const b = num(t); if (!isFinite(a) || !isFinite(b) || a === b) { return; }
      STS.flashEl(el2, b > a, 'ix');
    };
    const mwOn = () => { try { const V = typeof VIEWS !== 'undefined' ? VIEWS : null; const w = V && V.watch ? V.watch.inst : null; const P = w && w.__mwPrefs ? w.__mwPrefs() : null; return !P || P.flash !== false; } catch (e) { return true; } };
    setInterval(() => {
      document.querySelectorAll('.tp-card').forEach((c) => { const l = c.querySelector('.tp-l'); const v = c.querySelector('.tp-v b'); if (!l || !v) { return; } const k = (l.firstChild ? l.firstChild.textContent : l.textContent).trim(); if (k === 'TASI' || k === 'NOMUC') { flash('card:' + k, v); } });
      document.querySelectorAll('.sx-tasibar [data-ix]').forEach((c) => { const v = c.querySelector('.sx-num'); if (v) { flash('bar:' + c.getAttribute('data-ix'), v); } });
      if (!mwOn()) { return; }
      document.querySelectorAll('.cl[data-fl]').forEach((c) => {
        const sym = c.getAttribute('data-fl'); if (!sym) { c.__stsFl = null; return; }
        const v = c.lastElementChild; const t = v ? (v.textContent || '').trim() : ''; const p = c.__stsFl;
        c.__stsFl = { sym: sym, t: t };
        if (!p || p.sym !== sym || !t || p.t === t) { return; }
        const a = num(p.t); const b = num(t); if (isFinite(a) && isFinite(b) && a !== b) { STS.flashEl(c, b > a, 'mw'); }
      });
    }, 200);
  })();
  // 1.9.5: Edge slows a hidden window's timers to once a minute (minimised, or behind Excel). The writer is driven by a
  // clock in a worker thread, which is not slowed, so Excel keeps getting every second while the app is out of sight.
  let W0 = null;
  const ticker = (ms, fn) => {
    try {
      const src = 'let t=null;onmessage=(e)=>{clearInterval(t);if(e.data>0){t=setInterval(()=>postMessage(1),e.data);}};';
      const wk = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); wk.onmessage = () => fn(); wk.postMessage(ms);
      return { stop: () => { try { wk.postMessage(0); wk.terminate(); } catch (e) { /* gone */ } }, worker: true };
    } catch (e) { const t = setInterval(fn, ms); return { stop: () => clearInterval(t), worker: false }; }
  };
  STS.ticker = ticker;
  let busy = false; const tick = async () => { if (busy) { return; } busy = true; try { await writeAll(); } finally { busy = false; } };
  function start() { stop(); X.sig = {}; W0 = ticker(Math.max(1, ST.every) * 1000, tick); X.timer = W0; tick(); }
  function stop() { if (W0) { W0.stop(); } W0 = null; X.timer = null; }
  async function pick() {
    if (!window.showDirectoryPicker) { STS.toast('This window cannot write files (needs Microsoft Edge or Google Chrome).', 'error'); return false; }
    try { X.dir = await window.showDirectoryPicker({ id: 'sts-live', mode: 'readwrite', startIn: 'documents' }); keep(X.dir); start(); return true; } catch (e) { if (e.name !== 'AbortError') { STS.toast(e.message, 'error'); } return false; }
  }
  async function resume(ask) {
    const h = X.dir || await loadDir(); if (!h) { return false; }
    let p = 'denied'; try { p = await h.queryPermission({ mode: 'readwrite' }); if (p !== 'granted' && ask) { p = await h.requestPermission({ mode: 'readwrite' }); } } catch (e) { p = 'denied'; }
    X.dir = h; if (p !== 'granted') { return false; } start(); return true;
  }
  STS.ready(() => setTimeout(async () => { if (STS.embedded || !ST.auto || !window.showDirectoryPicker) { return; } if (await resume(false)) { return; } if (X.dir) { STS.toast(T('Live Excel tables') + ': ' + X.dir.name, { timeout: 0, action: { label: T('Start'), run: () => resume(true) } }); } }, 3000));

  // ---------------- window ----------------
  function feedEditor(feed, done) {
    const f = JSON.parse(JSON.stringify(feed));
    const nm = el('input', { class: 'sx-input', value: f.name });
    const src = el('select', { class: 'sx-select' }, sources().map((s) => el('option', { value: s[0], text: s[1] }))); src.value = f.src;
    const ar = el('input', { type: 'checkbox', checked: !!f.ar });
    const colBox = el('div', { class: 'sx-xl-cols' });
    const paint = () => {
      colBox.textContent = '';
      const sel = (f.cols || []).filter((k) => FMAP[k]); const rest = FIELDS.map((x) => x[0]).filter((k) => sel.indexOf(k) < 0);
      sel.concat(rest).forEach((k) => {
        const on = sel.indexOf(k) >= 0; const cb = el('input', { type: 'checkbox', checked: on });
        cb.onchange = () => { f.cols = cb.checked ? sel.concat([k]) : sel.filter((x) => x !== k); paint(); };
        const up = el('button', { type: 'button', class: 'sx-icon-btn', title: T('Up ↑'), text: '↑', disabled: !on || sel.indexOf(k) === 0 }); up.onclick = () => { const i = sel.indexOf(k); sel.splice(i, 1); sel.splice(i - 1, 0, k); f.cols = sel; paint(); };
        const dn = el('button', { type: 'button', class: 'sx-icon-btn', title: T('Down ↓'), text: '↓', disabled: !on || sel.indexOf(k) === sel.length - 1 }); dn.onclick = () => { const i = sel.indexOf(k); sel.splice(i, 1); sel.splice(i + 1, 0, k); f.cols = sel; paint(); };
        colBox.appendChild(el('div', { class: 'sx-xl-col' + (on ? ' on' : '') }, [el('label', { class: 'sx-check' }, [cb, el('span', { text: T(FMAP[k][1]) })]), el('span', { class: 'sx-muted', style: 'font-size:11px', text: k }), up, dn]));
      });
    };
    paint();
    const custBox = el('div');
    const paintC = () => {
      custBox.textContent = '';
      (f.custom || []).forEach((c, i) => {
        const a = el('input', { class: 'sx-input', value: c.name, placeholder: T('Name') }); a.oninput = () => { c.name = a.value; };
        const b = el('input', { class: 'sx-input', value: c.expr, placeholder: 'last * vol', style: 'font-family:var(--num)' }); b.oninput = () => { c.expr = b.value; };
        custBox.appendChild(el('div', { class: 'sx-row', style: 'flex-wrap:nowrap;margin-bottom:6px' }, [a, b, el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Remove'), on: { click: () => { f.custom.splice(i, 1); paintC(); } } })]));
      });
      custBox.appendChild(el('button', { type: 'button', class: 'sx-btn sx-sm', text: '+ ' + T('Custom field'), on: { click: () => { f.custom = (f.custom || []).concat([{ name: 'Value traded', expr: 'last * vol' }]); paintC(); } } }));
      custBox.appendChild(el('div', { class: 'sx-note', text: 'Use the column keys shown next to each column (last, vol, tov, bid, ask, high, low, prev, net, cin …) with + − * / and brackets. Example: (high - low) / prev * 100' }));
    };
    paintC();
    const body = el('div', { class: 'sx-form' }, [
      el('div', { class: 'sx-row', style: 'flex-wrap:nowrap' }, [el('label', { class: 'sx-field', style: 'flex:1' }, [el('span', { text: T('Feed name') }), nm]), el('label', { class: 'sx-field', style: 'flex:1' }, [el('span', { text: T('Source') }), src])]),
      el('label', { class: 'sx-check', style: 'margin-bottom:8px' }, [ar, el('span', { text: T('Column names in Arabic') })]),
      el('div', { class: 'sx-h', text: T('Columns') }), colBox, el('div', { class: 'sx-h', text: T('Custom field') }), custBox,
    ]);
    STS.dialog({ title: T('Feeds') + ' · ' + f.name, body, width: 620, buttons: [{ label: T('Cancel') }, { label: T('Save'), primary: true, run: () => { f.name = nm.value.trim() || 'Feed'; f.src = src.value; f.ar = ar.checked; done(f); } }] });
  }
  function openWin() {
    STS.panel({ id: 'excel-tables', title: 'Live Excel tables', w: 760, h: 620, every: 1000, render(b, ctx) {
      const st = X.dir ? (X.timer ? '● ' + T('LIVE') : '■ ' + T('STOPPED')) + ' · ' + X.dir.name + ' · ' + X.n + ' · ' + (X.last || '—') + (X.err ? ' · ' + X.err : '') : T('No folder picked yet');
      if (b.__built && b.__sig === JSON.stringify(ST.feeds)) { b.querySelector('.sx-xl-st').textContent = st; return; }
      b.__built = true; b.__sig = JSON.stringify(ST.feeds); b.textContent = '';
      const every = el('select', { class: 'sx-select sx-sm', style: 'width:auto' }, [1, 2, 5, 10, 30].map((s) => el('option', { value: s, text: s + ' s' }))); every.value = String(ST.every); every.onchange = () => { ST.every = Number(every.value); save(); if (X.timer) { start(); } };
      b.appendChild(el('div', { class: 'sx-row' }, [
        el('button', { type: 'button', class: 'sx-btn sx-primary', text: T('Pick a folder'), on: { click: () => pick().then(() => ctx.refresh()) } }),
        el('button', { type: 'button', class: 'sx-btn', text: T('Start'), on: { click: () => (X.dir ? resume(true) : pick()).then(() => ctx.refresh()) } }),
        el('button', { type: 'button', class: 'sx-btn', text: T('Stop'), on: { click: () => { stop(); ctx.refresh(); } } }),
        el('span', { class: 'sx-muted', text: T('Every') }), every,
        el('button', { type: 'button', class: 'sx-btn', text: T('Templates') + ' ▾', on: { click: (ev) => tplMenu(ev, ctx) } }),
      ]));
      b.appendChild(el('div', { class: 'sx-xl-st sx-num', style: 'margin:8px 0', text: st }));
      b.appendChild(el('div', { class: 'sx-h', text: T('Feeds') }));
      const tb = el('table', { class: 'sx-table sx-dense' }); tb.appendChild(el('tr', {}, ['Feed name', 'Source', 'Columns', 'Excel table', ''].map((h) => el('th', { text: T(h) }))));
      ST.feeds.forEach((f, i) => {
        const srcName = (sources().find((s) => s[0] === f.src) || [0, f.src])[1]; const t = tableOf(f);
        tb.appendChild(el('tr', {}, [el('td', { text: f.name }), el('td', { text: srcName }), el('td', { text: t.head.length + ' · ' + t.rows.length + ' ' + T('Stocks') }), el('td', { class: 'sx-num', text: tableName(f.name) }),
          el('td', {}, [el('button', { type: 'button', class: 'sx-btn sx-sm', text: T('Edit'), on: { click: () => feedEditor(f, (nf) => { ST.feeds[i] = nf; save(); X.sig = {}; ctx.refresh(); }) } }), el('button', { type: 'button', class: 'sx-btn sx-sm sx-danger', text: T('Delete'), disabled: ST.feeds.length < 2, on: { click: () => { ST.feeds.splice(i, 1); save(); X.sig = {}; ctx.refresh(); } } })])]));
      });
      b.appendChild(tb);
      b.appendChild(el('button', { type: 'button', class: 'sx-btn sx-sm', style: 'margin-top:8px', text: '+ ' + T('Add feed'), on: { click: () => feedEditor({ id: STS.uid('f'), name: 'Feed ' + (ST.feeds.length + 1), src: 'all', cols: DEFAULT_COLS.slice(), custom: [], ar: false }, (nf) => { ST.feeds.push(nf); save(); ctx.refresh(); }) } }));
      b.appendChild(el('div', { class: 'sx-h', text: T('How to use it in Excel') }));
      b.appendChild(el('ol', { class: 'sx-steps' }, [
        'Pick a folder here, for example Documents\\STS Live (make it in the picker). The app writes one file per feed into it while it is open.',
        'Start the Excel live link: Start menu › DirectFN › Excel live link (or save it below, right-click › Run with PowerShell). It asks Excel for the same folder the first time.',
        'Every feed becomes an Excel table (STS_Watch, STS_Portfolio …) on its own sheet, updated every second. Use =XLOOKUP("1120", STS_Watch[Symbol], STS_Watch[Last]), PivotTables, Power Query (From Table) or Power BI on them.',
        'Change the columns of a feed with Edit: the table changes with it. Save the feed set as a template to use it again.',
        'GetCellValue workbooks (Export & Excel › LINK TO EXCEL) update too: open the workbook, then start the Excel live link. Their "STS Data" sheet follows the app every second.',
      ].map((s) => el('li', { text: s }))));
      b.appendChild(el('button', { type: 'button', class: 'sx-btn', text: T('Save the Excel live link'), on: { click: () => { const a = el('a', { href: 'STS-Excel-Bridge.ps1', download: 'STS-Excel-Bridge.ps1' }); document.body.appendChild(a); a.click(); a.remove(); } } }));
      ctx.refresh();
    } });
  }
  function tplMenu(ev, ctx) {
    const r = ev.currentTarget.getBoundingClientRect(); const list = STS.store.get(TPL, []) || [];
    STS.menu(r.left, r.bottom + 2, [{ label: T('Save as template…'), run: () => STS.prompt(T('Templates'), T('Template name'), 'My Excel report').then((nm) => { if (!nm) { return; } const all = (STS.store.get(TPL, []) || []).filter((x) => x.name !== nm); all.push({ name: nm, feeds: JSON.parse(JSON.stringify(ST.feeds)), every: ST.every }); STS.store.set(TPL, all); STS.toast(T('Save') + ' · ' + nm, 'success'); }) }, '-']
      .concat(list.map((t) => ({ label: t.name + ' · ' + t.feeds.length, items: [{ label: T('Load'), run: () => { ST.feeds = JSON.parse(JSON.stringify(t.feeds)); ST.every = t.every || 1; save(); X.sig = {}; if (X.timer) { start(); } ctx.refresh(); } }, { label: T('Delete'), danger: true, run: () => STS.store.set(TPL, (STS.store.get(TPL, []) || []).filter((x) => x.name !== t.name)) }] }))));
  }
  // add (or replace) a feed and show the window: used by Reports and Scanner 'Live Excel'
  function addFeed(feed) {
    const i = ST.feeds.findIndex((x) => x.src === feed.src); const f = Object.assign({ id: STS.uid('f'), cols: DEFAULT_COLS.slice(), custom: [], ar: STS.i18n.lang() === 'ar' }, feed);
    if (i >= 0) { ST.feeds[i] = Object.assign(ST.feeds[i], f, { id: ST.feeds[i].id }); } else { ST.feeds.push(f); }
    save(); X.sig = {}; openWin(); if (X.timer) { writeAll(); }
    STS.toast(T('Live Excel tables') + ' · ' + f.name + (X.dir ? '' : ' · ' + T('Pick a folder')), 'success');
  }
  STS.excelTables = { open: openWin, write: writeAll, state: X, feeds: () => ST.feeds, fields: FIELDS, sources, addFeed };
  // Reports › Live Excel and Scanner › Live Excel now make a live table instead of one GetCellValue formula per cell
  [['reports', (me) => { const c = me.__cfg; return c ? { name: String(c.name || 'Report').slice(0, 28), src: 'report:' + c.id } : null; }], ['scanner', () => ({ name: 'Scanner', src: 'scanner', cols: ['sym', 'short', 'last', 'chg', 'pct', 'vol', 'tov', 'net', 'cmap', 'updated'] })]].forEach((q) => {
    const V = VW[q[0]]; if (!V || !V.cls || !V.cls.prototype.doExport) { return; } const P0 = V.cls.prototype; if (P0.__sts193xl) { return; }
    const d0 = P0.doExport; P0.doExport = function (kind) { if (kind === 'xlsxLive') { const fd = q[1](this); if (fd) { addFeed(fd); return; } } return d0.apply(this, arguments); }; P0.__sts193xl = 1;
  });
  STS.i18n.add({ 'Report': 'تقرير', 'Auctions': 'المزادات' });

  // menus: the old "Link to Excel (live)" and "Live Excel file" open this window
  STS.actions = STS.actions || {}; STS.actions.exceltables = () => openWin(); STS.actions.excel = () => openWin();
  if (STS.excel) { STS.excel.openFile = STS.excel.open; STS.excel.open = openWin; }
  const W = VW.watch.cls.prototype;
  if (W.openXport && !W.__sts19xlt) { const ox = W.openXport; W.openXport = function (o) { if (o && o.tab === 'link') { this.setState({ menu: '', ctx: '' }); openWin(); return; } return ox.apply(this, arguments); }; W.__sts19xlt = 1; }
  if (STS.menuAdd) { STS.menuAdd('tools', { id: 'tools/excel-tables', title: 'Live Excel tables', ar: 'جداول إكسل المباشرة', items: [['tools.excel-tables', 'Live Excel tables…', 'جداول إكسل المباشرة…', 'sts:exceltables']] }); }
  STS.i18n.add({ 'Live Excel tables…': 'جداول إكسل المباشرة…', 'Feed name ': 'اسم المصدر', 'Excel table': 'جدول إكسل' });
})();

