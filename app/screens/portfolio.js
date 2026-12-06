VIEWS['portfolio'] = { label: "Portfolio \u2726 AI", cls: (function () {

class Component extends DCLogic {
  state = {
    theme: 'bright', tab: 'insights', sel: '1120', sortKey: 'value', sortDir: -1,
    aiReady: null, msgs: [], input: '', busy: false,
    model: 'cap20', cashT: 5, minTrade: 2000,
    mkt: -5, secId: 'banks', secShock: -8, nameSym: '1180', nameShock: -15, scen: 'market',
    cols: null, fxText: '', fxExpr: '', fxBusy: false, fxMsg: '', toast: null
  };

  // ---------- Live data from a PRO 12 "Link to Excel" workbook (.xlsm / .xlsx) or its CSV feed ----------
  // Shared by every board: the latest feed is kept in localStorage 'sts.feed' so all boards show it.
  quotes() {
    if (this.__feedBoot) { this.__feedBoot(); }
    const F = window.__stsFeed;
    if (!F || !F.rows || !F.rows.length) { return this.__quotes0(); }
    if (!this.__enNames) { this.__enNames = {}; this.__quotes0().forEach((q) => { this.__enNames[q[0]] = q[1]; }); }
    const I = window.__stsI18n; const en = !I || I.lang !== 'ar';
    if (!en) { return F.rows; }
    if (!F.__enRows || F.__enRowsFor !== F.rows) { F.__enRowsFor = F.rows; F.__enRows = F.rows.map((r) => (this.__enNames[r[0]] ? [r[0], this.__enNames[r[0]]].concat(r.slice(2)) : r)); }
    return F.__enRows;
  }

  __feedBoot() {
    const me = this;
    let F = window.__stsFeed;
    if (F) { if (F.comps.indexOf(me) < 0) { F.comps.push(me); } return; }
    F = window.__stsFeed = { rows: null, intl: null, tape: [], meta: null, comps: [me], handle: null, timer: null, every: 2, paused: false, busy: false, lastMod: 0, error: '' };
    try { const t = window.localStorage.getItem('sts.feed'); if (t) { const o = JSON.parse(t); if (o && ((Array.isArray(o.rows) && o.rows.length) || (Array.isArray(o.intl) && o.intl.length))) { F.rows = o.rows && o.rows.length ? o.rows : null; F.intl = o.intl && o.intl.length ? o.intl : null; F.meta = o.meta || null; F.depth = o.depth || null; F.depthAt = o.depthAt || ''; F.every = (o.meta && o.meta.every) || 2; } } } catch (err) { /* storage blocked */ }
    const refresh = () => { F.comps.forEach((c) => { delete c.__sim; delete c.__hist; delete c.__ser; delete c.__R; try { if (c.__renderSoon) { c.state = Object.assign({}, c.state || {}); c.__renderSoon(); } else { c.setState({}); } } catch (err) { /* ignore */ } }); };
    F.refresh = refresh;
    F.store = () => { try { if (F.rows || F.intl) { window.localStorage.setItem('sts.feed', JSON.stringify({ rows: F.rows, intl: F.intl, depth: F.depth || null, depthAt: F.depthAt || '', meta: F.meta })); } else { window.localStorage.removeItem('sts.feed'); } } catch (err) { /* storage full or blocked */ } };
    F.load = (res, src) => {
      const prev = {}; (F.rows || []).concat(F.intl || []).forEach((r) => { prev[r[0] + '|' + (r[23] || '')] = r; });
      const now = new Date(); const hh = now.toTimeString().slice(0, 8);
      const fresh = [];
      res.rows.concat(res.intl || []).forEach((r) => {
        const o = prev[r[0] + '|' + (r[23] || '')]; const p = o ? o[3] : null;
        r[2] = p == null || p === r[3] ? 0 : r[3] > p ? 1 : -1;
        // Trade tape derived from the feed: the volume added between two updates, printed at the new last price.
        if (!F.tradesLive && o && r[10] > o[10] && r[3] > 0) {
          const q = r[10] - o[10]; const val = r[11] > o[11] ? r[11] - o[11] : q * r[3];
          const side = r[8] && r[3] >= r[8] ? 'Buy' : r[7] && r[3] <= r[7] ? 'Sell' : r[2] > 0 ? 'Buy' : r[2] < 0 ? 'Sell' : '—';
          fresh.push({ t: hh, sym: r[0], name: r[1], ex: r[23] || 'TDWL', price: r[3], qty: q, val: val, prev: r[16], side: side, tick: r[2], src: 'excel' });
        }
      });
      if (fresh.length) { F.tape = fresh.concat(F.tape || []).slice(0, 600); }
      F.rows = res.rows.length ? res.rows : null; F.intl = res.intl && res.intl.length ? res.intl : null; F.error = ''; if (res.depth) { F.depth = Object.assign({}, F.depth || {}, res.depth); F.depthAt = now.toTimeString().slice(0, 8); }
      F.meta = { file: res.file, kind: res.kind, symbols: res.rows.length + (res.intl || []).length, fields: res.fields, loadedAt: now.toTimeString().slice(0, 8), loadedDate: now.toISOString().slice(0, 10), intl: (res.intl || []).length, fileTime: src && src.lastModified ? new Date(src.lastModified).toTimeString().slice(0, 8) : '', every: F.every, live: !!F.handle, updates: ((F.meta && F.meta.file === res.file && F.meta.updates) || 0) + 1 };
      if (!F.storeT) { F.storeT = setTimeout(() => { F.storeT = null; F.store(); }, 5000); } refresh();
    };
    F.fail = (msg) => { F.error = msg; refresh(); };
    F.readFile = (file) => me.__feedParseFile(file).then((res) => { F.load(res, file); return res; }).catch((err) => { F.fail(err && err.message ? err.message : String(err)); throw err; });
    F.poll = () => {
      if (!F.handle || F.paused || F.busy) { return; }
      F.busy = true;
      F.handle.getFile().then((file) => { if (file.lastModified === F.lastMod) { F.busy = false; return null; } F.lastMod = file.lastModified; return F.readFile(file).then(() => { F.busy = false; }); }).catch((err) => { F.busy = false; F.fail('Cannot read the linked file: ' + (err && err.message ? err.message : err)); });
    };
    F.start = () => { if (F.timer) { clearInterval(F.timer); } F.timer = setInterval(F.poll, Math.max(1, F.every) * 1000); };
    F.link = () => {
      const pick = window.showOpenFilePicker;
      if (typeof pick === 'function') {
        return pick.call(window, { types: [{ description: 'Excel workbook or CSV feed', accept: { 'application/vnd.ms-excel.sheet.macroEnabled.12': ['.xlsm'], 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'], 'text/csv': ['.csv'] } }], multiple: false })
          .then((hs) => { F.handle = hs[0]; F.paused = false; F.lastMod = 0; F.poll(); F.start(); return true; })
          .catch((err) => { if (err && err.name === 'AbortError') { return false; } F.handle = null; return 'fallback'; });
      }
      return Promise.resolve('fallback');
    };
    F.setEvery = (s) => { F.every = s; if (F.meta) { F.meta.every = s; F.store(); } if (F.handle) { F.start(); } refresh(); };
    F.pause = () => { F.paused = !F.paused; refresh(); };
    F.unlink = () => { if (F.timer) { clearInterval(F.timer); } F.timer = null; F.handle = null; F.rows = null; F.intl = null; F.depth = null; F.idx = null; F.tradesLive = false; F.tape = []; F.meta = null; F.error = ''; F.lastMod = 0; F.store(); refresh(); };
    try { window.addEventListener('storage', (e) => { if (e.key !== 'sts.feed') { return; } try { const o = e.newValue ? JSON.parse(e.newValue) : null; F.rows = o && o.rows && o.rows.length ? o.rows : null; F.intl = o && o.intl && o.intl.length ? o.intl : null; F.meta = o ? o.meta : null; } catch (err) { F.rows = null; F.intl = null; } refresh(); }); } catch (err) { /* ignore */ }
  }

  __feedUnzip(buf, want) {
    const dv = new DataView(buf); let eocd = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
    if (eocd < 0) { return Promise.reject(new Error('This is not an Excel workbook (.xlsx / .xlsm) or CSV file')); }
    const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const dec = new TextDecoder(); const jobs = [];
    for (let k = 0; k < n; k++) {
      const method = dv.getUint16(p + 10, true); const csize = dv.getUint32(p + 20, true); const nl = dv.getUint16(p + 28, true); const el = dv.getUint16(p + 30, true); const cl = dv.getUint16(p + 32, true); const lo = dv.getUint32(p + 42, true);
      const name = dec.decode(new Uint8Array(buf, p + 46, nl)); p += 46 + nl + el + cl;
      if (!want(name)) { continue; }
      const lnl = dv.getUint16(lo + 26, true); const lel = dv.getUint16(lo + 28, true); const data = new Uint8Array(buf, lo + 30 + lnl + lel, csize);
      if (method === 0) { jobs.push(Promise.resolve([name, data])); }
      else if (method === 8) {
        if (typeof DecompressionStream !== 'function') { return Promise.reject(new Error('This browser cannot unzip Excel files — use Chrome or Edge, or link the CSV feed')); }
        jobs.push(new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer().then((ab) => [name, new Uint8Array(ab)]));
      }
    }
    return Promise.all(jobs).then((list) => { const o = {}; list.forEach((x) => { o[x[0]] = x[1]; }); return o; });
  }

  __feedFieldOf(label) {
    const t = String(label || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const M = { 'symbol': 'dispProp1', 'الرمز': 'dispProp1', 'رمز': 'dispProp1', 'code': 'dispProp1', 'name': 'dispProp', 'description': 'dispProp', 'اسم السهم': 'dispProp', 'الاسم': 'dispProp', 'الوصف': 'dispProp',
      'last': 'ltp', 'last price': 'ltp', 'آخر تنفيذ': 'ltp', 'آخر سعر': 'ltp', '% chg': 'pctChg', '% change': 'pctChg', 'change %': 'pctChg', 'التغير%': 'pctChg', 'التغير %': 'pctChg', 'نسبة التغير': 'pctChg', 'chg': 'chg', 'change': 'chg', 'التغير': 'chg',
      'net cash': 'netCash', 'net cash flow': 'netCash', 'صافي السيولة': 'netCash', 'bid qty': 'bbq', 'كمية أفضل طلب': 'bbq', 'كمية الطلب': 'bbq', 'bid': 'bbp', 'أفضل طلب': 'bbp', 'الطلب': 'bbp', 'offer': 'bap', 'ask': 'bap', 'أفضل عرض': 'bap', 'العرض': 'bap',
      'offer qty': 'baq', 'ask qty': 'baq', 'كمية أفضل عرض': 'baq', 'كمية العرض': 'baq', 'volume': 'vol', 'حجم التداول': 'vol', 'الكمية': 'vol', 'turnover': 'tovr', 'value': 'tovr', 'قيمة التداول': 'tovr', 'القيمة': 'tovr',
      'cash map %': 'cashMap', 'cash map': 'cashMap', 'مخطط السيولة %': 'cashMap', 'خريطة السيولة %': 'cashMap', 'open': 'open', 'إفتتاح': 'open', 'افتتاح': 'open', 'الافتتاح': 'open', 'high': 'high', 'أعلى': 'high', 'الأعلى': 'high', 'low': 'low', 'أدنى': 'low', 'الأدنى': 'low',
      'prev close': 'prvCls', 'prev. close': 'prvCls', 'previous close': 'prvCls', 'إقفال سابق': 'prvCls', 'الإغلاق السابق': 'prvCls' };
    const codes = ['dispProp1', 'dispProp', 'ltp', 'pctChg', 'chg', 'netCash', 'bbq', 'bbp', 'bap', 'baq', 'vol', 'tovr', 'cashMap', 'open', 'high', 'low', 'prvCls'];
    if (M[t]) { return M[t]; }
    const c = codes.find((x) => x.toLowerCase() === t); return c || null;
  }

  __feedPut(recs, order, sym, field, v) {
    sym = String(sym || '').trim(); if (!sym) { return; }
    const dm = /^MT([^.~]+)(?:\.(\w+))?~(\d)\.R(\d+)$/i.exec(sym);
    if (dm) {
      // Depth cells of a PRO 12 Link to Excel workbook: DFN|…|bidPrc|MT4141.TDWL~1.R0  (~1 depth by price, ~2 depth by order, R = level)
      const D = recs.__depth || (recs.__depth = {}); const ex = (dm[2] || 'TDWL').toUpperCase(); const key = ex === 'TDWL' ? dm[1] : dm[1] + '.' + ex;
      const kind = dm[3] === '2' ? 'order' : 'price'; const lv = Number(dm[4]);
      const d = D[key] || (D[key] = {}); const k = d[kind] || (d[kind] = []); const row = k[lv] || (k[lv] = {});
      row[field] = v; return;
    }
    if (!recs[sym]) { recs[sym] = {}; order.push(sym); }
    recs[sym][field] = v;
  }

  __feedFromTable(rows, recs, order) {
    // rows: array of arrays (first row with >= 3 known headers is the header)
    let h = -1; let map = null;
    for (let i = 0; i < Math.min(rows.length, 15); i++) { const m = rows[i].map((x) => this.__feedFieldOf(x)); if (m.filter(Boolean).length >= 3 && m.indexOf('dispProp1') >= 0) { h = i; map = m; break; } }
    if (h < 0) { return false; }
    const si = map.indexOf('dispProp1');
    for (let i = h + 1; i < rows.length; i++) { const r = rows[i]; const sym = r[si]; if (sym == null || sym === '') { continue; } map.forEach((f, j) => { if (f && f !== 'dispProp1') { this.__feedPut(recs, order, String(sym).trim().replace(/^ST(?=\d)|\.TDWL$/gi, ''), f, r[j]); } }); }
    return true;
  }

  __feedCsv(text) {
    const out = []; let row = []; let cur = ''; let q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else { q = false; } } else { cur += ch; } continue; }
      if (ch === '"') { q = true; } else if (ch === ',' || ch === ';' || ch === '\t') { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur); out.push(row); row = []; cur = ''; } else if (ch !== '\r') { cur += ch; }
    }
    if (cur !== '' || row.length) { row.push(cur); out.push(row); }
    return out;
  }

  __feedParseFile(file) {
    const name = file.name || 'file'; const recs = {}; const order = [];
    if (/\.(csv|txt)$/i.test(name)) {
      return file.text().then((t) => {
        const rows = this.__feedCsv(t.replace(/^﻿/, ''));
        if (rows.length && /^symbol$/i.test(String(rows[0][0]).trim()) && /^field$/i.test(String(rows[0][1]).trim())) { rows.slice(1).forEach((r) => { if (r.length >= 3) { this.__feedPut(recs, order, r[0], r[1], r[2]); } }); return this.__feedRows(recs, order, name, 'CSV feed'); }
        if (!this.__feedFromTable(rows, recs, order)) { throw new Error('No symbol column found in ' + name); }
        return this.__feedRows(recs, order, name, 'CSV');
      });
    }
    return file.arrayBuffer().then((buf) => this.__feedUnzip(buf, (n) => n === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(n))).then((files) => {
      const dec = new TextDecoder(); const P = new DOMParser(); const ss = [];
      if (files['xl/sharedStrings.xml']) { const d = P.parseFromString(dec.decode(files['xl/sharedStrings.xml']), 'application/xml'); Array.from(d.getElementsByTagName('si')).forEach((si) => ss.push(Array.from(si.getElementsByTagName('t')).map((t) => t.textContent).join(''))); }
      const tables = [];
      Object.keys(files).filter((n) => n.indexOf('worksheets/') > 0).sort().forEach((n) => {
        const d = P.parseFromString(dec.decode(files[n]), 'application/xml'); const grid = [];
        Array.from(d.getElementsByTagName('c')).forEach((c) => {
          const ref = c.getAttribute('r') || ''; const t = c.getAttribute('t'); const fEl = c.getElementsByTagName('f')[0]; const vEl = c.getElementsByTagName('v')[0];
          let v = vEl ? vEl.textContent : null;
          if (t === 's' && v != null) { v = ss[Number(v)]; } else if (t === 'inlineStr') { const is = c.getElementsByTagName('t')[0]; v = is ? is.textContent : null; }
          const f = fEl ? fEl.textContent : '';
          const md = /GetCellValue\(\s*"DFN\|[^|"]*\|(\w+)\|(MT[^"|]+~\d\.R\d+)"/i.exec(f);
          if (md) { this.__feedPut(recs, order, md[2], md[1], v); return; }
          const m = /GetCellValue\(\s*"DFN\|[^|"]*\|(\w+)\|(?:ST(?=\d))?([^."|]+)(?:\.(\w+))?"/i.exec(f);
          if (m) { const ex = (m[3] || 'TDWL').toUpperCase(); this.__feedPut(recs, order, ex === 'TDWL' ? m[2] : m[2] + '.' + ex, m[1], v); return; }
          const mm = /^([A-Z]+)(\d+)$/.exec(ref); if (!mm) { return; }
          let col = 0; for (let i = 0; i < mm[1].length; i++) { col = col * 26 + mm[1].charCodeAt(i) - 64; }
          const row = Number(mm[2]) - 1; grid[row] = grid[row] || []; grid[row][col - 1] = v;
        });
        tables.push(grid.map((r) => r || []));
      });
      if (order.length || recs.__depth) { return this.__feedRows(recs, order, name, 'Linked workbook (GetCellValue)'); }
      if (!tables.some((t) => this.__feedFromTable(t, recs, order))) { throw new Error('No PRO 12 GetCellValue formulas or symbol column found in ' + name); }
      return this.__feedRows(recs, order, name, 'Workbook values');
    });
  }

  __feedRows(recs, order, file, kind) {
    const n = (x) => { if (x == null || x === '') { return null; } const v = parseFloat(String(x).replace(/,/g, '')); return isFinite(v) ? v : null; };
    const z = (x) => (x == null ? 0 : x);
    const fields = {};
    const rows = order.map((sym) => {
      const r = recs[sym]; Object.keys(r).forEach((k) => { fields[k] = 1; });
      const last = z(n(r.ltp)); const prev = z(n(r.prvCls)); const tov = z(n(r.tovr)); const vol = z(n(r.vol)); const cm = z(n(r.cashMap)); const bid = z(n(r.bbp)); const offer = z(n(r.bap)); const hi = z(n(r.high)); const lo = z(n(r.low));
      const chg = n(r.chg) != null ? n(r.chg) : (last && prev ? last - prev : 0);
      const pct = n(r.pctChg) != null ? n(r.pctChg) : (last && prev ? (last - prev) / prev * 100 : 0);
      const net = n(r.netCash) != null ? n(r.netCash) : n(r.cashMap) != null ? 2 * tov * cm / 100 - tov : 0;
      const parts = String(sym).split('.'); const isIntl = parts.length > 1 || !/^\d+$/.test(parts[0]);
      const tick = isIntl ? parts[0].toUpperCase() : String(r.dispProp1 || sym).replace(/\.\w+$/, '');
      const ex = isIntl ? (parts[1] || 'US').toUpperCase() : '';
      return [tick, String(r.dispProp || (isIntl ? tick : r.dispProp1) || tick), 0, last, pct, chg, z(n(r.bbq)), bid, offer, z(n(r.baq)), vol, tov, cm, z(n(r.open)), hi, lo, prev, net, bid ? (offer - bid) / bid * 100 : 0, prev ? (hi - lo) / prev * 100 : 0, tov * cm / 100, vol * cm / 100, '', ex];
    }).filter((r) => r[0]);
    const tdwl = rows.filter((r) => !r[23] && /^\d+$/.test(r[0])).map((r) => r.slice(0, 23));
    const intl = rows.filter((r) => r[23]);
    const depth = this.__feedDepth(recs.__depth);
    if (!tdwl.length && !intl.length && !depth) { throw new Error('No symbols found in ' + file); }
    return { rows: tdwl, intl: intl, depth: depth, file: file, kind: kind, fields: Object.keys(fields).length };
  }

  __feedDepth(D) {
    if (!D) { return null; }
    const n = (x) => { const v = parseFloat(String(x == null ? '' : x).replace(/,/g, '')); return isFinite(v) ? v : 0; };
    const out = {};
    Object.keys(D).forEach((sym) => {
      const o = {};
      ['price', 'order'].forEach((kind) => {
        const L = D[sym][kind]; if (!L) { return; }
        const bids = []; const asks = [];
        L.forEach((r) => { if (!r) { return; } if (n(r.bidPrc) > 0) { bids.push({ p: n(r.bidPrc), q: n(r.bidQty), n: r.bidSplt == null ? null : n(r.bidSplt) }); } if (n(r.askPrc) > 0) { asks.push({ p: n(r.askPrc), q: n(r.askQty), n: r.askSplt == null ? null : n(r.askSplt) }); } });
        if (bids.length || asks.length) { o[kind] = { bids: bids, asks: asks }; }
      });
      if (o.price || o.order) { out[sym] = o; }
    });
    return Object.keys(out).length ? out : null;
  }

  __feedVals() {
    const F = window.__stsFeed || {}; const m = F.meta || {}; const on = !!((F.rows && F.rows.length) || (F.intl && F.intl.length));
    const fallbackInput = (e) => { const f = e.target.files && e.target.files[0]; if (!f || !window.__stsFeed) { return; } window.__stsFeed.handle = null; window.__stsFeed.readFile(f).then((res) => this.flash && this.flash('Loaded ' + (res.rows.length + (res.intl || []).length) + ' symbols from ' + f.name + ' · one-time import (use LINK in Chrome / Edge for live updates)')).catch(() => {}); e.target.value = ''; };
    const live = on && !!F.handle && !F.paused;
    return { fd: {
      on: on, off: !on, live: live, hasErr: !!F.error, err: F.error || '',
      file: m.file || '', kind: m.kind || '', symbols: String(m.symbols || 0), fields: String(m.fields || 0), at: m.loadedAt || '', fileTime: m.fileTime || '—', updates: String(m.updates || 0),
      state: !on ? 'NOT LINKED · built-in 08-Oct sample data' : live ? 'LIVE · watching the file every ' + F.every + ' s' : F.handle ? 'PAUSED' : 'SNAPSHOT · last loaded ' + (m.loadedDate || '') + ' ' + (m.loadedAt || '') + (m.file ? ' · re-link for live updates' : ''),
      stateInk: !on ? 'var(--mute)' : live ? 'var(--up)' : 'var(--acc)',
      chip: on ? (live ? '● EXCEL LIVE ' : '◼ EXCEL ') + (m.loadedAt || '') + ' · ' + (m.symbols || 0) : '',
      chipInk: live ? 'var(--up)' : 'var(--acc)',
      link: () => { if (!window.__stsFeed) { return; } window.__stsFeed.link().then((r) => { if (r === 'fallback') { const inp = document.querySelector('input[data-feed-file]'); if (inp) { inp.click(); } else if (this.flash) { this.flash('Use CHOOSE FILE to import the workbook'); } } else if (r && this.flash) { this.flash('Linked — Smart Ticker now follows this file'); } }); },
      onFile: fallbackInput,
      reload: () => { const G = window.__stsFeed; if (!G) { return; } if (G.handle) { G.lastMod = 0; G.poll(); } else if (this.flash) { this.flash('One-time import: choose the file again to reload it'); } },
      pause: () => { if (window.__stsFeed) { window.__stsFeed.pause(); } }, pauseTxt: F.paused ? '▶ RESUME' : '❚❚ PAUSE', canPause: !!F.handle,
      unlink: () => { if (window.__stsFeed) { window.__stsFeed.unlink(); } if (this.flash) { this.flash('Unlinked — back to the built-in sample data'); } },
      everys: [1, 2, 5, 10].map((s) => ({ label: s + ' s', bg: F.every === s ? 'var(--acc)' : 'var(--bg)', ink: F.every === s ? 'var(--onacc)' : 'var(--ink2)', bd: F.every === s ? 'var(--acc)' : 'var(--line3)', pick: () => { if (window.__stsFeed) { window.__stsFeed.setEvery(s); } } })),
      preview: on ? (F.rows || []).concat(F.intl || []).slice(0, 8).map((r) => ({ sym: r[0], name: r[1], last: r[3].toFixed(2), pct: (r[4] >= 0 ? '+' : '') + r[4].toFixed(2) + '%', ink: r[4] > 0 ? 'var(--up)' : r[4] < 0 ? 'var(--dn)' : 'var(--ink)', vol: Math.round(r[10]).toLocaleString('en-US'), net: Math.round(r[17]).toLocaleString('en-US') })) : [],
      getBas: () => { const ok = this.saveBlob ? this.saveBlob(new Blob([this.__feedBas()], { type: 'text/plain' }), 'STS_LiveFeed.bas') : false; if (this.flash) { this.flash(ok ? 'Saved STS_LiveFeed.bas — import it into the workbook (Alt+F11 › File › Import File…)' : 'Saving files is blocked here'); } }
    } };
  }

  __feedBas() {
    return [
      'Attribute VB_Name = "STS_LiveFeed"',
      "' Smart Ticker - live feed from a PRO 12 Link-to-Excel workbook.",
      "' Writes every GetCellValue(...) cell to STS_live_feed.csv (next to this workbook) every few seconds.",
      "' Run StartSTSFeed (Alt+F8) to start, StopSTSFeed to stop. Link the CSV in Smart Ticker > Export & Excel > LIVE FROM EXCEL.",
      'Option Explicit',
      '',
      'Private NextRun As Date',
      'Private Const INTERVAL_SEC As Long = 2',
      '',
      'Public Sub StartSTSFeed()',
      '    StopSTSFeed',
      '    WriteSTSFeed',
      'End Sub',
      '',
      'Public Sub StopSTSFeed()',
      '    On Error Resume Next',
      '    If NextRun <> 0 Then Application.OnTime NextRun, "WriteSTSFeed", , False',
      '    NextRun = 0',
      '    Application.StatusBar = False',
      'End Sub',
      '',
      'Public Sub WriteSTSFeed()',
      '    Dim ws As Worksheet, cell As Range, f As String, p As Long, q As Long',
      '    Dim parts() As String, sym As String, lines() As String, n As Long',
      '    On Error GoTo Done',
      '    ReDim lines(0 To 1023)',
      '    lines(0) = "symbol,field,value"',
      '    n = 1',
      '    For Each ws In ThisWorkbook.Worksheets',
      '        For Each cell In ws.UsedRange',
      '            If cell.HasFormula Then',
      '                f = cell.Formula',
      '                p = InStr(1, f, "GetCellValue(""", vbTextCompare)',
      '                If p > 0 Then',
      '                    q = InStr(p + 14, f, """")',
      '                    If q > p + 14 Then',
      '                        parts = Split(Mid$(f, p + 14, q - p - 14), "|")',
      '                        If UBound(parts) >= 3 Then',
      '                            sym = parts(3)',
      '                            If Left$(sym, 2) = "ST" And IsNumeric(Mid$(sym, 3, 1)) Then sym = Mid$(sym, 3)',
      '                            If UCase$(Right$(sym, 5)) = ".TDWL" Then sym = Left$(sym, Len(sym) - 5)',
      '                            If n > UBound(lines) Then ReDim Preserve lines(0 To UBound(lines) * 2 + 1)',
      '                            lines(n) = sym & "," & parts(2) & "," & CsvValue(cell.Value)',
      '                            n = n + 1',
      '                        End If',
      '                    End If',
      '                End If',
      '            End If',
      '        Next cell',
      '    Next ws',
      '    ReDim Preserve lines(0 To n - 1)',
      '    SaveUtf8 ThisWorkbook.Path & Application.PathSeparator & "STS_live_feed.csv", Join(lines, vbCrLf)',
      '    Application.StatusBar = "Smart Ticker feed: " & (n - 1) & " cells at " & Format(Now, "hh:nn:ss")',
      'Done:',
      '    NextRun = Now + TimeSerial(0, 0, INTERVAL_SEC)',
      '    Application.OnTime NextRun, "WriteSTSFeed"',
      'End Sub',
      '',
      'Private Function CsvValue(v As Variant) As String',
      '    If IsError(v) Or IsEmpty(v) Then',
      '        CsvValue = ""',
      '    ElseIf VarType(v) = vbDouble Or VarType(v) = vbCurrency Or VarType(v) = vbLong Or VarType(v) = vbInteger Or VarType(v) = vbSingle Then',
      '        CsvValue = Replace(CStr(v), Application.International(xlDecimalSeparator), ".")',
      '    Else',
      '        CsvValue = """" & Replace(CStr(v), """", """""") & """"',
      '    End If',
      'End Function',
      '',
      'Private Sub SaveUtf8(ByVal path As String, ByVal txt As String)',
      '    Dim st As Object',
      '    Set st = CreateObject("ADODB.Stream")',
      '    st.Type = 2',
      '    st.Charset = "utf-8"',
      '    st.Open',
      '    st.WriteText txt',
      '    st.SaveToFile path, 2',
      '    st.Close',
      'End Sub',
      ''
    ].join('\r\n');
  }

  __quotes0() {
    // From the PRO 12 Market Watch, 08-Oct-2026 10:59, TDWL Main Market.
    // sym, name, tick, last, %chg, chg, bidQty, bid, offer, offerQty, volume, turnover, cash%, open, high, low, prev, netCash, spread%, range%, cashInTurnover, cashInVolume, markers
    return [
      ['1010', 'RIBL', 0, 19.67, -1.45, -0.29, 2638, 19.66, 19.67, 4780, 419068, 8266492.03, 23.50, 19.98, 19.98, 19.61, 19.96, -4380494.25, 0.05, 1.85, 1942998.89, 98453, ''],
      ['1020', 'BJAZ', 1, 11.49, -0.95, -0.11, 16490, 11.48, 11.49, 8051, 437952, 5030104.13, 33.96, 11.58, 11.58, 11.45, 11.60, -1613922.79, 0.09, 1.12, 1708090.66, 148837, 'm'],
      ['1111', 'TADAWUL GROUP', 1, 120.00, -1.15, -1.40, 438, 119.90, 120.00, 926, 37379, 4488123.10, 41.93, 121.50, 121.50, 119.70, 121.40, -724248.06, 0.08, 1.48, 1881937.53, 15692, 'm'],
      ['1120', 'ALRAJHI', -1, 62.55, -1.03, -0.65, 31093, 62.55, 62.60, 38399, 2517327, 158240211.40, 29.03, 63.20, 63.20, 62.55, 63.20, -66361696.42, 0.08, 1.03, 45939258.02, 731400, 'm'],
      ['1140', 'ALBILAD', 0, 23.05, -0.82, -0.19, 5365, 23.04, 23.05, 1318, 411910, 9510279.13, 26.01, 23.25, 23.27, 23.01, 23.24, -4563627.28, 0.04, 1.12, 2473325.98, 107187, 'mc'],
      ['1150', 'ALINMA', 0, 24.08, -1.15, -0.28, 2859, 24.08, 24.09, 9151, 1355596, 32687174.16, 24.77, 24.30, 24.32, 24.00, 24.36, -16491214.92, 0.04, 1.31, 8097979.72, 336086, 'm'],
      ['1180', 'SNB', 0, 37.98, -2.81, -1.10, 14757, 37.96, 37.98, 13201, 2337070, 89525077.20, 39.23, 39.08, 39.20, 37.92, 39.08, -19287627.67, 0.05, 3.28, 35118724.91, 916954, ''],
      ['1182', 'AMLAK', -1, 8.33, -0.48, -0.04, 2587, 8.33, 8.35, 797, 23866, 199225.24, 20.58, 8.35, 8.37, 8.33, 8.37, -117233.75, 0.24, 0.48, 40995.75, 4908, 'm'],
      ['1183', 'SHL', -1, 13.01, -1.36, -0.18, 99, 13.01, 13.04, 1131, 2797, 36654.18, 10.99, 13.19, 13.19, 13.01, 13.19, -28595.48, 0.23, 1.36, 4029.35, 308, 'm'],
      ['1201', 'TAKWEEN', 0, 3.86, -1.03, -0.04, 8911, 3.85, 3.88, 1529, 37822, 146384.12, 51.26, 3.86, 3.92, 3.84, 3.90, 3695.22, 0.78, 2.05, 75039.67, 19357, 'mf'],
      ['1202', 'MEPCO', 0, 16.46, -0.54, -0.09, 849, 16.46, 16.49, 82, 49045, 808486.82, 50.03, 16.51, 16.55, 16.43, 16.55, 496.35, 0.18, 0.73, 404491.58, 24541, 'm'],
      ['1210', 'BCI', -1, 23.71, -1.21, -0.29, 1, 23.66, 23.73, 82, 3444, 81950.34, 6.92, 23.85, 23.88, 23.65, 24.00, -70601.36, 0.30, 0.96, 5674.49, 239, 'm'],
      ['1211', 'MAADEN', -1, 62.40, -0.95, -0.60, 3161, 62.40, 62.50, 5603, 561258, 35093493.75, 38.48, 63.00, 63.40, 62.25, 63.00, -3185279.58, 0.16, 1.83, 5317041.20, 84636, 'm'],
      ['1212', 'ASTRA INDUSTRIAL', -1, 124.40, -0.48, -0.60, 383, 124.10, 124.40, 295, 3651, 455177.00, 11.74, 125.50, 125.50, 124.20, 125.00, -348260.00, 0.24, 1.04, 53458.50, 429, 'm'],
      ['1213', 'NASEEJ', -1, 12.65, -1.40, -0.18, 1000, 12.67, 12.68, 327, 235313, 2987781.58, 30.51, 12.87, 12.91, 12.60, 12.83, -1164463.50, 0.08, 2.42, 911659.04, 71832, 'mf'],
      ['12138', '12138', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4.76, 0, 0, 0, 0, 0, ''],
      ['1214', 'SHAKER', 0, 10.30, -1.44, -0.15, 767, 10.29, 10.30, 190, 143506, 1479821.17, 42.42, 10.40, 10.40, 10.25, 10.45, -224398.80, 0.10, 1.44, 627711.19, 60880, 'm'],
      ['1301', 'ASLAK', 1, 16.65, -0.60, -0.10, 10, 16.62, 16.65, 301, 7727, 128958.75, 10.04, 17.00, 17.00, 16.61, 16.75, -103055.63, 0.18, 2.33, 12951.56, 776, 'm'],
      ['1302', 'BAWAN', 0, 33.58, -1.52, -0.52, 1950, 33.56, 33.58, 1583, 31433, 1060016.56, 34.66, 34.10, 34.10, 33.58, 34.10, -325172.71, 0.06, 1.52, 367421.92, 10909, 'm'],
      ['1303', 'EIC', 1, 13.64, -0.94, -0.13, 1591, 13.63, 13.65, 3687, 544387, 7449706.37, 43.77, 13.77, 13.83, 13.58, 13.77, -928630.39, 0.15, 1.82, 3260537.98, 238135, 'm']
    ];
  }

  sectorOf() {
    // Proposed TASI sector mapping for the symbols on this board.
    return {
      '1010': 'banks', '1020': 'banks', '1120': 'banks', '1140': 'banks', '1150': 'banks', '1180': 'banks',
      '1111': 'fin', '1182': 'fin', '1183': 'fin',
      '1201': 'mat', '1202': 'mat', '1210': 'mat', '1211': 'mat', '1301': 'mat',
      '1212': 'cap', '1214': 'cap', '1302': 'cap', '1303': 'cap',
      '1213': 'cons'
    };
  }

  holdingsDemo() {
    // DEMO portfolio (invented quantities and costs). Prices are the real PRO 12 Market Watch values of 08-Oct-2026 10:59.
    return { cash: 245310.50, rows: [['1120', 6000, 58.40], ['1180', 5000, 35.20], ['1020', 20000, 12.10], ['1150', 4000, 24.90], ['1211', 3000, 55.10], ['1111', 800, 150.00], ['1202', 2500, 18.20], ['1212', 400, 118.00]] };
  }

  sectorNames() { return { banks: 'Banks', fin: 'Financial Services', mat: 'Materials', cap: 'Capital Goods', cons: 'Consumer Durables', other: 'Other' }; }

  fieldDefs() {
    return [
      ['last', 'Last price'], ['prev', 'Previous close'], ['chg_pct', "Today's % change"], ['qty', 'Quantity held'], ['avg_cost', 'Average cost'],
      ['value', 'Market value (SAR)'], ['cost', 'Cost value (SAR)'], ['weight', 'Weight % of portfolio'], ['pnl', 'Unrealised P&L (SAR)'], ['pnl_pct', 'Unrealised P&L %'],
      ['day_pnl', "Today's P&L (SAR)"], ['volume', "Today's volume"], ['turnover', "Today's turnover (SAR)"], ['net_cash', 'Net cash flow (SAR)'], ['flow_pct', 'Net cash / turnover %'],
      ['cash_map', 'Cash map %'], ['bid', 'Best bid'], ['offer', 'Best offer'], ['open', 'Open'], ['high', 'Day high'], ['low', 'Day low'], ['range_pct', 'Day range %'],
      ['spread_pct', 'Spread %'], ['dtl', 'Days to liquidate (at 20% of volume)'], ['from_high_pct', '% below day high'], ['from_low_pct', '% above day low']
    ];
  }

  // ---------- safe expression engine for AI columns ----------
  fxCompile(src) {
    const s = String(src || '').trim();
    if (!s) { return { err: 'Empty formula' }; }
    const toks = []; let i = 0;
    const fields = this.fieldDefs().map((f) => f[0]);
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (/[0-9.]/.test(c)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) { j++; } let v = parseFloat(s.slice(i, j)); if (isNaN(v)) { return { err: 'Bad number near "' + s.slice(i, j) + '"' }; } if (s[j] === '%') { j++; } toks.push({ t: 'n', v: v }); i = j; continue; }
      if (/[A-Za-z_]/.test(c)) { let j = i; while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) { j++; } const w = s.slice(i, j).toLowerCase(); toks.push(['and', 'or', 'not'].indexOf(w) >= 0 ? { t: 'op', v: w } : { t: 'id', v: w }); i = j; continue; }
      const two = s.slice(i, i + 2);
      if (['<=', '>=', '==', '!=', '&&', '||', '<>'].indexOf(two) >= 0) { toks.push({ t: 'op', v: two === '&&' ? 'and' : two === '||' ? 'or' : two === '<>' ? '!=' : two }); i += 2; continue; }
      if ('+-*/(),<>=!'.indexOf(c) >= 0) { toks.push({ t: 'op', v: c === '=' ? '==' : c === '!' ? 'not' : c }); i++; continue; }
      return { err: 'Unexpected "' + c + '"' };
    }
    let p = 0;
    const peek = () => toks[p]; const eat = (v) => { if (toks[p] && toks[p].v === v) { p++; return true; } return false; };
    const FN = { abs: 1, min: 2, max: 2, round: 2, if: 3, sqrt: 1 };
    let err = null;
    const primary = () => {
      const t = toks[p++];
      if (!t) { err = err || 'Formula ends too early'; return null; }
      if (t.t === 'n') { return { k: 'n', v: t.v }; }
      if (t.v === '(') { const e = orE(); if (!eat(')')) { err = err || 'Missing )'; } return e; }
      if (t.t === 'id') {
        if (eat('(')) {
          if (!FN[t.v]) { err = err || 'Unknown function ' + t.v + '()'; return null; }
          const args = []; if (!eat(')')) { do { args.push(orE()); } while (eat(',')); if (!eat(')')) { err = err || 'Missing ) after ' + t.v; } }
          return { k: 'f', f: t.v, a: args };
        }
        if (fields.indexOf(t.v) < 0) { err = err || 'Unknown field "' + t.v + '"'; return null; }
        return { k: 'v', v: t.v };
      }
      err = err || 'Unexpected "' + t.v + '"'; return null;
    };
    const unary = () => { if (eat('-')) { return { k: 'neg', a: unary() }; } if (eat('not')) { return { k: 'not', a: unary() }; } return primary(); };
    const mul = () => { let l = unary(); while (peek() && (peek().v === '*' || peek().v === '/')) { const o = toks[p++].v; l = { k: 'b', o: o, l: l, r: unary() }; } return l; };
    const add = () => { let l = mul(); while (peek() && (peek().v === '+' || peek().v === '-')) { const o = toks[p++].v; l = { k: 'b', o: o, l: l, r: mul() }; } return l; };
    const cmp = () => { let l = add(); while (peek() && ['<', '>', '<=', '>=', '==', '!='].indexOf(peek().v) >= 0) { const o = toks[p++].v; l = { k: 'b', o: o, l: l, r: add() }; } return l; };
    const andE = () => { let l = cmp(); while (eat('and')) { l = { k: 'b', o: 'and', l: l, r: cmp() }; } return l; };
    const orE = () => { let l = andE(); while (eat('or')) { l = { k: 'b', o: 'or', l: l, r: andE() }; } return l; };
    const ast = orE();
    if (!err && p < toks.length) { err = 'Unexpected "' + toks[p].v + '"'; }
    if (err) { return { err: err }; }
    const isBool = (n) => n && ((n.k === 'b' && ['<', '>', '<=', '>=', '==', '!=', 'and', 'or'].indexOf(n.o) >= 0) || n.k === 'not');
    return { ast: ast, bool: isBool(ast) };
  }

  fxEval(ast, f) {
    const ev = (n) => {
      if (!n) { return NaN; }
      if (n.k === 'n') { return n.v; }
      if (n.k === 'v') { return f[n.v]; }
      if (n.k === 'neg') { return -ev(n.a); }
      if (n.k === 'not') { return ev(n.a) ? 0 : 1; }
      if (n.k === 'f') {
        const a = n.a.map(ev);
        if (n.f === 'abs') { return Math.abs(a[0]); } if (n.f === 'sqrt') { return Math.sqrt(a[0]); }
        if (n.f === 'min') { return Math.min.apply(null, a); } if (n.f === 'max') { return Math.max.apply(null, a); }
        if (n.f === 'round') { const d = Math.pow(10, a[1] || 0); return Math.round(a[0] * d) / d; }
        if (n.f === 'if') { return a[0] ? a[1] : a[2]; }
        return NaN;
      }
      const l = ev(n.l); const r = ev(n.r);
      switch (n.o) {
        case '+': return l + r; case '-': return l - r; case '*': return l * r; case '/': return r === 0 ? NaN : l / r;
        case '<': return l < r ? 1 : 0; case '>': return l > r ? 1 : 0; case '<=': return l <= r ? 1 : 0; case '>=': return l >= r ? 1 : 0;
        case '==': return Math.abs(l - r) < 1e-9 ? 1 : 0; case '!=': return Math.abs(l - r) >= 1e-9 ? 1 : 0;
        case 'and': return l && r ? 1 : 0; case 'or': return l || r ? 1 : 0;
        default: return NaN;
      }
    };
    return ev(ast);
  }

  // Offline natural language -> formula (rule based). Returns { name, expr, explain } or { fail }
  fxFromText(text) {
    const t = ' ' + String(text || '').toLowerCase().replace(/[,]/g, ' ') + ' ';
    const n = (re, d) => { const m = t.match(re); return m ? parseFloat(m[1]) : d; };
    const conds = []; const why = [];
    const pct = '(\\d+(?:\\.\\d+)?)\\s*%?';
    if (/(loss|losing|down|under ?water|below cost)/.test(t) && !/today|day'?s/.test(t)) { const x = n(new RegExp('(?:more than|over|above|bigger than|greater than|>|at least)\\s*' + pct), 10); conds.push('pnl_pct < -' + x); why.push('unrealised loss worse than ' + x + '%'); }
    else if (/(gain|profit|up|winning|above cost)/.test(t) && !/today|day'?s/.test(t) && !/(value|riyal|sar)/.test(t)) { const x = n(new RegExp('(?:more than|over|above|greater than|>|at least)\\s*' + pct), 10); conds.push('pnl_pct > ' + x); why.push('unrealised gain above ' + x + '%'); }
    if (/(today|day'?s)/.test(t) && /(fell|down|drop|lost|loser|red|declin)/.test(t)) { const x = n(new RegExp('(?:more than|over|above|>|at least)\\s*' + pct), 1); conds.push('chg_pct < -' + x); why.push('down more than ' + x + '% today'); }
    if (/(today|day'?s)/.test(t) && /(rose|up|gain|green|winner|rising)/.test(t)) { const x = n(new RegExp('(?:more than|over|above|>|at least)\\s*' + pct), 1); conds.push('chg_pct > ' + x); why.push('up more than ' + x + '% today'); }
    if (/(weight|concentrat|too big|overweight|large position)/.test(t)) { const x = n(new RegExp('(?:more than|over|above|>|at least)\\s*' + pct), 15); conds.push('weight > ' + x); why.push('weight above ' + x + '%'); }
    if (/(strong|heavy|big) (net )?outflow/.test(t)) { conds.push('flow_pct < -20'); why.push('net cash outflow above 20% of turnover'); }
    else if (/(outflow|money (is )?leaving|selling pressure|net cash (is )?negative)/.test(t)) { conds.push('net_cash < 0'); why.push('net cash outflow today'); }
    if (/(inflow|money (is )?coming|buying pressure|net cash (is )?positive)/.test(t)) { conds.push('net_cash > 0'); why.push('net cash inflow today'); }
    if (/(illiquid|hard to (sell|exit)|liquidat|thin|low liquidity)/.test(t)) { const x = n(/(?:more than|over|above|>)\s*(\d+(?:\.\d+)?)\s*day/, 1); conds.push('dtl > ' + x); why.push('needs more than ' + x + ' day(s) to sell at 20% of volume'); }
    if (/(near|close to|at) (the )?(day'?s? )?low/.test(t)) { conds.push('from_low_pct < 0.5'); why.push('within 0.5% of the day low'); }
    if (/(near|close to|at) (the )?(day'?s? )?high/.test(t)) { conds.push('from_high_pct > -0.5'); why.push('within 0.5% of the day high'); }
    if (/(wide spread|spread (above|over|more than))/.test(t)) { const x = n(/spread (?:above|over|more than)\s*(\d+(?:\.\d+)?)/, 0.2); conds.push('spread_pct > ' + x); why.push('spread above ' + x + '%'); }
    if (conds.length) {
      const joiner = / or /.test(t) ? ' or ' : ' and ';
      const name = (why.length === 1 ? why[0] : why.slice(0, 2).join(joiner.trim() === 'or' ? ' / ' : ' + ')).replace(/^./, (c) => c.toUpperCase()).slice(0, 40);
      return { name: name, expr: conds.join(joiner), explain: 'Flags holdings with ' + why.join(joiner) + '.' };
    }
    // value columns
    const V = [
      [/(break.?even|back to cost|to recover|to get back)/, '% to break even', 'if(last < avg_cost, (avg_cost / last - 1) * 100, 0)', 'How much the price must rise to get back to your average cost.'],
      [/(stop|if .* (falls|drops)|risk|downside)/, 'SAR at risk (−' + n(/(\d+(?:\.\d+)?)\s*%/, 10) + '%)', 'value * ' + (n(/(\d+(?:\.\d+)?)\s*%/, 10) / 100), 'Loss in SAR if the price falls ' + n(/(\d+(?:\.\d+)?)\s*%/, 10) + '%.'],
      [/(target|take profit|sell at)/, 'Value at +' + n(/(\d+(?:\.\d+)?)\s*%/, 10) + '%', 'value * ' + (1 + n(/(\d+(?:\.\d+)?)\s*%/, 10) / 100), 'Position value if the price rises ' + n(/(\d+(?:\.\d+)?)\s*%/, 10) + '%.'],
      [/(days? to (sell|liquidate)|liquidity)/, 'Days to liquidate', 'round(dtl, 2)', 'Trading days to sell the position at 20% of today\'s volume.'],
      [/(flow|cash flow)/, 'Net cash / turnover %', 'round(flow_pct, 1)', 'Today\'s net cash flow as a share of turnover.'],
      [/(contribution|impact|drag)/, 'Today contribution %', 'round(day_pnl / (value / (weight / 100)) * 100, 3)', 'Contribution of the holding to today\'s portfolio return.'],
      [/(p&l|pnl|profit|gain|loss).*(sar|riyal|value|amount)|(sar|riyal).*(p&l|profit|loss)/, 'Unrealised P&L SAR', 'pnl', 'Unrealised profit or loss in SAR.'],
      [/(distance|from) .*high/, '% below day high', 'round(from_high_pct, 2)', 'How far the last price is below the day high.']
    ];
    for (let k = 0; k < V.length; k++) { if (V[k][0].test(t)) { return { name: V[k][1], expr: V[k][2], explain: V[k][3] }; } }
    return { fail: 'I could not turn that into a formula offline. Try e.g. "holdings down more than 5% from cost", "weight above 20%", "net cash outflow today", "% to break even", "SAR at risk if price drops 10%".' };
  }

  flash(text) {
    const id = (this.__tid || 0) + 1; this.__tid = id;
    this.setState({ toast: { text: text, id: id } });
    setTimeout(() => { const t = (this.state || {}).toast; if (t && t.id === id) { this.setState({ toast: null }); } }, 3800);
  }


  // ===================== Smart Ticker workspace kit (shared) =====================
  // Module header, quick-action bar, Ctrl+K command palette, movable / resizable panels,
  // saved views and Beginner / Advanced mode. Preferences live in localStorage 'sts.ws.<module>'.
  __kIc(n) {
    const I = {
      pf: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16', sc: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4M8 11h6M11 8v6', fx: 'M6 19c2 0 2-3 3-7s1-7 3-7M5 10h7M14 12l5 6M19 12l-5 6',
      plus: 'M12 5v14M5 12h14', play: 'M7 5l12 7-12 7z', save: 'M5 4h11l3 3v13H5zM8 4v5h7M8 20v-6h8v6', down: 'M12 4v11M7 10l5 5 5-5M5 20h14', up: 'M12 20V9M7 14l5-5 5 5M5 4h14',
      share: 'M4 12v7h16v-7M12 3v12M8 7l4-4 4 4', ai: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM19 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1z', chart: 'M4 19h16M7 16V9M12 16V5M17 16v-4',
      table: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14', pie: 'M12 3v9h9a9 9 0 1 1-9-9zM15 3.5A9 9 0 0 1 20.5 9H15z', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
      layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', filter: 'M4 5h16l-6 8v6l-4-2v-4z', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
      gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
      eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', eyeoff: 'M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a15 15 0 0 1-2.4 3M6.5 7.5C4.3 9 3 12 3 12s4 6 9 6a8.7 8.7 0 0 0 3.5-.7',
      x: 'M6 6l12 12M18 6L6 18', max: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', min: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', chev: 'M6 9l6 6 6-6', chevr: 'M9 6l6 6-6 6',
      cmd: 'M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
      refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7', cash: 'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v4M18 10v4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
      copy: 'M8 8h12v12H8zM4 16V4h12', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
      shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', scale: 'M12 4v16M5 20h14M4 8h16M7 8l-3 7h6zM17 8l-3 7h6z', book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5', sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
      bolt: 'M13 3L5 14h6l-1 7 8-11h-6z', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', layout: 'M4 4h16v16H4zM4 10h16M10 10v10', views: 'M3 6h18M3 12h18M3 18h12',
      grip: 'M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01', pin: 'M9 4h6l-1 6 4 3H6l4-3zM12 13v7', check: 'M5 12l5 5 9-10', wand: 'M4 20L16 8M14 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM19 11l.7 1.3L21 13l-1.3.7L19 15l-.7-1.3L17 13l1.3-.7z',
      code: 'M8 7l-5 5 5 5M16 7l5 5-5 5', bug: 'M8 9h8v8a4 4 0 0 1-8 0zM9 9V7a3 3 0 0 1 6 0v2M4 13h4M16 13h4M5 7l3 2M19 7l-3 2M5 19l3-2M19 19l-3-2', flask: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3',
      sort: 'M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4', home: 'M3 11l9-8 9 8M5 10v10h14V10', mw: 'M4 6h16M4 12h16M4 18h16M9 4v16', rep: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5', auc: 'M14 13l-8 8M10 5l6 6M13 2l6 6M8 7l6 6', prof: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
      sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
      spark: 'M3 17l5-5 4 3 8-9', heat: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z', donut: 'M12 3a9 9 0 1 0 9 9h-5a4 4 0 1 1-4-4z', bars: 'M5 20V10M10 20V4M15 20v-7M20 20v-4', funnel: 'M3 4h18l-7 9v6l-4 2v-8z', hist: 'M4 20h16M6 20v-5M10 20v-9M14 20v-12M18 20v-6'
    };
    return I[n] || I.grid;
  }

  __kT(x) { try { const I = window.__stsI18n; if (I && I.lang === 'ar') { const r = I.tr(String(x)); return r == null ? x : r; } } catch (err) { /* ignore */ } return x; }

  __kLoad(id) {
    if (this.__kLoaded) { return; }
    this.__kLoaded = true;
    try { const t = window.localStorage.getItem('sts.ws.' + id); if (t) { const o = JSON.parse(t); if (o && typeof o === 'object') { this.__kBoot = o; setTimeout(() => this.setState({ kw: o }), 0); } } } catch (err) { /* storage blocked */ }
  }

  __kPrefs(cfg) {
    const st = this.state || {};
    const w = st.kw || this.__kBoot || {};
    return { mode: w.mode || 'adv', layouts: w.layouts || {}, pins: w.pins || {}, views: w.views || [], coll: w.coll || {}, guideDone: w.guideDone || {}, view: w.view || '' };
  }

  __kSave(patch) {
    const id = this.__kCfg && this.__kCfg.id;
    const cur = Object.assign({}, (this.state || {}).kw || this.__kBoot || {}, patch);
    this.setState({ kw: cur });
    try { window.localStorage.setItem('sts.ws.' + id, JSON.stringify(cur)); } catch (err) { /* storage blocked */ }
    return cur;
  }

  __kLayout(cfg, P) {
    const mode = P.mode;
    const saved = P.layouts[mode];
    const def = cfg.layouts[mode] || cfg.layouts.adv;
    const ids = cfg.panels.map((p) => p.id);
    if (Array.isArray(saved) && saved.length) { return saved.filter((x) => ids.indexOf(x.id) >= 0).map((x) => Object.assign({}, x)); }
    return def.map((x) => ({ id: x[0], x: x[1], y: x[2], w: x[3], h: x[4] }));
  }

  // vertical compaction with the moved item kept where it was dropped
  __kResolve(items, movedId) {
    const L = items.map((x) => Object.assign({}, x));
    const hit = (a, b) => a.id !== b.id && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const order = L.slice().sort((a, b) => (a.id === movedId ? -1 : b.id === movedId ? 1 : a.y - b.y || a.x - b.x));
    const placed = [];
    order.forEach((it) => {
      let guard = 0;
      while (guard < 200) { const c = placed.filter((p) => hit(it, p)); if (!c.length) { break; } it.y = Math.max(...c.map((p) => p.y + p.h)); guard += 1; }
      placed.push(it);
    });
    placed.slice().sort((a, b) => a.y - b.y || a.x - b.x).forEach((it) => {
      if (it.id === movedId) { return; }
      while (it.y > 0) { const t = Object.assign({}, it, { y: it.y - 1 }); if (placed.some((p) => hit(t, p))) { break; } it.y -= 1; }
    });
    return placed;
  }

  __kGeom(gridEl) {
    const cs = getComputedStyle(gridEl);
    const cols = cs.gridTemplateColumns.split(' ').map(parseFloat).filter((n) => !isNaN(n));
    const rows = cs.gridTemplateRows.split(' ').map(parseFloat).filter((n) => !isNaN(n));
    const gap = parseFloat(cs.columnGap) || 0; const rgap = parseFloat(cs.rowGap) || 0;
    const rc = gridEl.getBoundingClientRect();
    const sc = gridEl.offsetWidth ? rc.width / gridEl.offsetWidth : 1;
    const padL = parseFloat(cs.paddingLeft) || 0; const padT = parseFloat(cs.paddingTop) || 0;
    const rtl = cs.direction === 'rtl';
    const cell = (cx, cy) => {
      let x = (cx - rc.left) / sc; const y = (cy - rc.top) / sc - padT;
      x = rtl ? gridEl.offsetWidth - x - padL : x - padL;
      let ci = 0; let acc = 0;
      for (let i = 0; i < cols.length; i += 1) { if (x < acc + cols[i] + gap / 2) { ci = i; break; } acc += cols[i] + gap; ci = i; }
      let ri = 0; acc = 0;
      const rowH = rows.length ? rows[rows.length - 1] : 30;
      for (let i = 0; i < 200; i += 1) { const h = i < rows.length ? rows[i] : rowH; if (y < acc + h + rgap / 2) { ri = i; break; } acc += h + rgap; ri = i; }
      return { x: Math.max(0, ci), y: Math.max(0, ri) };
    };
    return { cell: cell, ncol: cols.length || 12 };
  }

  __kStartDrag(e, id, kind) {
    if (!e || e.button > 0) { return; }
    const t = e.target;
    if (kind === 'move' && t && t.closest && t.closest('button, input, select, textarea, a, label')) { return; }
    const grid = e.currentTarget && e.currentTarget.closest ? e.currentTarget.closest('[data-kgrid]') : null;
    if (!grid) { return; }
    e.preventDefault();
    const cfg = this.__kCfg; const P = this.__kPrefs(cfg);
    const L = this.__kLayout(cfg, P);
    const it = L.find((x) => x.id === id); if (!it) { return; }
    const G = this.__kGeom(grid);
    const c0 = G.cell(e.clientX, e.clientY);
    const off = { x: c0.x - it.x, y: c0.y - it.y };
    const minW = 2; const minH = 2;
    let last = '';
    const move = (ev) => {
      const c = G.cell(ev.clientX, ev.clientY);
      let nx = it.x; let ny = it.y; let nw = it.w; let nh = it.h;
      if (kind === 'move') { nx = Math.max(0, Math.min(12 - it.w, c.x - off.x)); ny = Math.max(0, c.y - off.y); }
      else { nw = Math.max(minW, Math.min(12 - it.x, c.x - it.x + 1)); nh = Math.max(minH, Math.min(40, c.y - it.y + 1)); }
      const key = [nx, ny, nw, nh].join(',');
      if (key === last) { return; }
      last = key;
      this.setState({ kDrag: { id: id, x: nx, y: ny, w: nw, h: nh } });
    };
    const up = () => {
      window.removeEventListener('mousemove', move, true); window.removeEventListener('mouseup', up, true);
      const d = (this.state || {}).kDrag;
      this.setState({ kDrag: null });
      if (!d) { return; }
      const L2 = this.__kLayout(cfg, this.__kPrefs(cfg)).map((x) => (x.id === id ? Object.assign({}, x, { x: d.x, y: d.y, w: d.w, h: d.h }) : x));
      const R = this.__kResolve(L2, id);
      const lay = Object.assign({}, this.__kPrefs(cfg).layouts); lay[this.__kPrefs(cfg).mode] = R;
      this.__kSave({ layouts: lay, view: '' });
    };
    window.addEventListener('mousemove', move, true); window.addEventListener('mouseup', up, true);
  }

  __kSetLayout(L) { const cfg = this.__kCfg; const P = this.__kPrefs(cfg); const lay = Object.assign({}, P.layouts); lay[P.mode] = L; this.__kSave({ layouts: lay }); }

  __kShow(id, opts) {
    const cfg = this.__kCfg; if (!cfg) { return; }
    const P = this.__kPrefs(cfg); let L = this.__kLayout(cfg, P);
    const def = cfg.panels.find((p) => p.id === id); if (!def) { return; }
    const coll = Object.assign({}, P.coll); delete coll[id];
    if (!L.some((x) => x.id === id)) {
      const bottom = L.reduce((m, x) => Math.max(m, x.y + x.h), 0);
      const sz = def.size || [6, 8];
      L = this.__kResolve(L.concat([{ id: id, x: 0, y: bottom, w: sz[0], h: sz[1] }]), id);
      const lay = Object.assign({}, P.layouts); lay[P.mode] = L; this.__kSave({ layouts: lay, coll: coll });
    } else { this.__kSave({ coll: coll }); }
    this.setState(Object.assign({ kFlash: id, kFlashT: Date.now() }, opts && opts.max ? { kMax: id } : {}));
    setTimeout(() => { try { const el = document.querySelector('[data-kpanel="' + cfg.id + ':' + id + '"]'); if (el && el.scrollIntoView) { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } catch (err) { /* ignore */ } }, 60);
    setTimeout(() => { if ((this.state || {}).kFlash === id) { this.setState({ kFlash: '' }); } }, 1700);
  }

  __kHide(id) { const cfg = this.__kCfg; const P = this.__kPrefs(cfg); const L = this.__kLayout(cfg, P).filter((x) => x.id !== id); this.__kSetLayout(this.__kResolve(L, '')); if ((this.state || {}).kMax === id) { this.setState({ kMax: '' }); } }

  __kGo(v) {
    const names = { watch: 'Market Watch', portfolio: 'Portfolio', scanner: 'Scanner', formula: 'Formula builder', reports: 'Reports', chart: 'Pro Chart', auctions: 'Auctions', profile: 'Profile', library: 'Studies library', menus: 'Menu map' };
    try { if (window.PRO13 && window.PRO13.has(v)) { window.PRO13.mount(v); return; } } catch (err) { /* canvas */ }
    this.__kToast('Open the Smart Ticker · ' + (names[v] || v) + ' board on the canvas');
  }

  __kFocusPal() { const id = this.__kCfg && this.__kCfg.id; const f = (n) => { try { const r = document.querySelector('[data-kroot="' + id + '"]'); const root = r && r.parentElement; const el = root && root.querySelector('.k-pal-i input'); if (el) { el.focus(); } else if (n < 10) { setTimeout(() => f(n + 1), 30); } } catch (err) { /* ignore */ } }; setTimeout(() => f(0), 0); }

  __kToast(t) { const c = this.__kCfg; if (c && c.toast) { c.toast(t); } else if (typeof this.flash === 'function') { this.flash(t); } else { this.setState({ toast: { text: t } }); } }

  __kBootKeys(id) {
    if (this.__kKeys) { return; }
    this.__kKeys = true;
    const self = this;
    try {
      const k = '__kKey_' + id;
      if (window[k]) { window.removeEventListener('keydown', window[k], true); }
      window[k] = (e) => {
        const root = document.querySelector('[data-kroot="' + id + '"]');
        if (!root) { return; }
        const many = document.querySelectorAll('[data-kroot]').length > 1;
        if (many && window.__kHot && window.__kHot !== id) { return; }
        const st = self.state || {};
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); e.stopPropagation(); self.setState({ kPal: !st.kPal, kPalQ: '', kPalI: 0, kMenu: '' }); if (!st.kPal) { self.__kFocusPal(); } return; }
        if (e.key === 'Escape' && (st.kPal || st.kMenu || st.kMax)) { self.setState({ kPal: false, kMenu: '', kMax: st.kPal || st.kMenu ? st.kMax : '' }); return; }
        const tg = e.target;
        if (tg && tg.closest && tg.closest('input, textarea, select, [contenteditable="true"]')) { return; }
        if (st.kPal) { return; }
        const cfg = self.__kCfg; if (!cfg) { return; }
        const combo = (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + (e.key && e.key.length === 1 ? e.key.toUpperCase() : e.key);
        const a = cfg.actions.find((x) => x.key && x.key === combo);
        if (a) { e.preventDefault(); e.stopPropagation(); a.run(); }
      };
      window.addEventListener('keydown', window[k], true);
    } catch (err) { /* no window */ }
  }

  // Build every value the shared header, quick bar, palette and panel grid need.
  __kVals(cfg) {
    this.__kCfg = cfg;
    this.__kLoad(cfg.id);
    this.__kBootKeys(cfg.id);
    const st = this.state || {};
    const P = this.__kPrefs(cfg);
    const adv = P.mode !== 'beg';
    const T = (x) => this.__kT(x);
    const set = (p) => this.setState(p);
    const menu = st.kMenu || '';
    const panelsById = {}; cfg.panels.forEach((p) => { panelsById[p.id] = p; });
    let L = this.__kLayout(cfg, P);
    const d = st.kDrag;
    if (d) { L = this.__kResolve(L.map((x) => (x.id === d.id ? Object.assign({}, x, d) : x)), d.id); }
    // effective layout: collapsed panels take one row
    const eff = this.__kResolve(L.map((x) => Object.assign({}, x, P.coll[x.id] ? { h: 1 } : {})), d ? d.id : '');
    let narrow = false;
    try { narrow = (window.innerWidth || 1600) < 1000; } catch (err) { narrow = false; }
    let rowsN = Math.max(cfg.rows || 20, eff.reduce((m, x) => Math.max(m, x.y + x.h), 0));
    let stackY = 0;
    const visible = narrow ? eff.slice().sort((a, b) => a.y - b.y || a.x - b.x) : eff;
    const maxId = st.kMax && eff.some((x) => x.id === st.kMax) ? st.kMax : '';
    const panels = visible.filter((x) => panelsById[x.id]).map((x) => {
      const def = panelsById[x.id];
      const isColl = !!P.coll[x.id];
      const is = {}; cfg.panels.forEach((p) => { is[p.id] = p.id === x.id; });
      const g = narrow ? { c: '1 / -1', r: (stackY + 1) + ' / span ' + x.h } : { c: (x.x + 1) + ' / span ' + x.w, r: (x.y + 1) + ' / span ' + x.h };
      if (narrow) { stackY += x.h; }
      const info = cfg.info ? cfg.info(x.id) || {} : {};
      return {
        id: x.id, key: cfg.id + ':' + x.id, title: def.title, ic: this.__kIc(def.ic), is: is, col: g.c, row: g.r,
        info: info.text || '', badge: info.badge || '', hasBadge: !!info.badge, tip: def.desc || def.title,
        coll: isColl, open: !isColl, collIc: this.__kIc(isColl ? 'chevr' : 'chev'), collTip: isColl ? 'Expand panel' : 'Collapse panel',
        isMax: maxId === x.id, maxIc: this.__kIc(maxId === x.id ? 'min' : 'max'), maxTip: maxId === x.id ? 'Restore panel' : 'Maximize panel',
        cls: 'k-card' + (d && d.id === x.id ? ' drag' : '') + (st.kFlash === x.id ? ' flash' : '') + (maxId === x.id ? ' max' : ''),
        drag: (e) => this.__kStartDrag(e, x.id, 'move'), resize: (e) => this.__kStartDrag(e, x.id, 'size'),
        toggle: () => { const c = Object.assign({}, P.coll); if (c[x.id]) { delete c[x.id]; } else { c[x.id] = true; } this.__kSave({ coll: c }); },
        maximize: () => set({ kMax: maxId === x.id ? '' : x.id }),
        hide: () => { this.__kHide(x.id); this.__kToast(T('Panel hidden') + ' · ' + T(def.title) + ' — ' + T('Panels menu brings it back')); }
      };
    });
    if (narrow) { rowsN = Math.max(rowsN, stackY); }
    const ghost = d ? { on: true, col: (d.x + 1) + ' / span ' + d.w, row: (d.y + 1) + ' / span ' + d.h } : { on: false };

    // ---- quick actions ----
    const acts = cfg.actions.filter((a) => adv || !a.adv);
    const defPins = (cfg.pins && cfg.pins[P.mode]) || acts.slice(0, 6).map((a) => a.id);
    const pins = (P.pins[P.mode] || defPins).filter((idA) => acts.some((a) => a.id === idA));
    const actV = (a) => ({ id: a.id, label: a.label, ic: this.__kIc(a.ic), key: a.key || '', hasKey: !!a.key, cls: 'k-qa' + (a.kind === 'pri' ? ' pri' : a.kind === 'ai' ? ' ai' : ''), run: () => { set({ kMenu: '' }); a.run(); }, tip: (a.tip || a.label) + (a.key ? ' (' + a.key + ')' : '') });
    const quick = pins.map((idA) => actV(acts.find((a) => a.id === idA)));
    const savePins = (arr) => { const p = Object.assign({}, P.pins); p[P.mode] = arr; this.__kSave({ pins: p }); };
    const pinList = acts.map((a) => {
      const i = pins.indexOf(a.id);
      return {
        label: a.label, ic: this.__kIc(a.ic), on: i >= 0, box: i >= 0 ? '☑' : '☐', pos: i >= 0 ? String(i + 1) : '',
        toggle: () => savePins(i >= 0 ? pins.filter((x) => x !== a.id) : pins.concat([a.id])),
        up: () => { if (i > 0) { const arr = pins.slice(); arr.splice(i, 1); arr.splice(i - 1, 0, a.id); savePins(arr); } },
        down: () => { if (i >= 0 && i < pins.length - 1) { const arr = pins.slice(); arr.splice(i, 1); arr.splice(i + 1, 0, a.id); savePins(arr); } }
      };
    });

    // ---- views ----
    const curState = () => ({ mode: P.mode, layout: this.__kLayout(cfg, P), coll: P.coll, state: cfg.capture ? cfg.capture() : {} });
    const applyView = (v) => {
      const lay = Object.assign({}, P.layouts);
      const mode = v.mode || P.mode;
      if (v.layout) { lay[mode] = v.layout.map((x) => (Array.isArray(x) ? { id: x[0], x: x[1], y: x[2], w: x[3], h: x[4] } : Object.assign({}, x))); }
      this.__kSave({ layouts: lay, mode: mode, coll: v.coll || {}, view: v.name });
      if (v.state && cfg.apply) { cfg.apply(v.state); }
      set({ kMenu: '', kMax: '' });
      this.__kToast(T('View') + ' · ' + T(v.name));
    };
    const builtIn = (cfg.views || []).map((v) => ({ name: v.name, ic: this.__kIc(v.ic || 'layout'), desc: v.desc || '', on: P.view === v.name, apply: () => applyView(v) }));
    const mine = P.views.map((v, i) => ({ name: v.name, ic: this.__kIc('star'), desc: (v.mode === 'beg' ? 'Beginner' : 'Advanced') + ' · ' + (v.at || ''), on: P.view === v.name, apply: () => applyView(v), del: () => { const arr = P.views.slice(); arr.splice(i, 1); this.__kSave({ views: arr }); } }));
    const saveView = () => {
      const name = String(st.kViewName || '').trim() || T('My view') + ' ' + (P.views.length + 1);
      const v = Object.assign({ name: name, at: new Date().toISOString().slice(0, 16).replace('T', ' ') }, curState());
      this.__kSave({ views: P.views.filter((x) => x.name !== name).concat([v]), view: name });
      set({ kViewName: '', kMenu: '' });
      this.__kToast(T('View saved') + ' · ' + name);
    };

    // ---- panels menu ----
    const inLayout = {}; L.forEach((x) => { inLayout[x.id] = true; });
    const panelMenu = cfg.panels.filter((p) => adv || !p.adv || inLayout[p.id]).map((p) => ({ title: p.title, ic: this.__kIc(p.ic), on: !!inLayout[p.id], eye: this.__kIc(inLayout[p.id] ? 'eye' : 'eyeoff'), ink: inLayout[p.id] ? 'var(--ink)' : 'var(--mute)', toggle: () => (inLayout[p.id] ? this.__kHide(p.id) : this.__kShow(p.id)), desc: p.desc || '' }));
    const resetLayout = () => { const lay = Object.assign({}, P.layouts); delete lay[P.mode]; this.__kSave({ layouts: lay, coll: {}, view: '' }); set({ kMenu: '', kMax: '' }); this.__kToast(T('Layout reset')); };

    // ---- mode ----
    const setMode = (m) => { this.__kSave({ mode: m, view: '' }); set({ kMenu: '', kMax: '' }); this.__kToast(m === 'beg' ? T('Beginner mode · guided steps and the essentials') : T('Advanced mode · every tool and panel')); };

    // ---- command palette ----
    const goto = [['watch', 'Market Watch', 'mw'], ['portfolio', 'Portfolio', 'pf'], ['scanner', 'Scanner', 'sc'], ['formula', 'Formula builder', 'fx'], ['reports', 'Reports', 'rep'], ['chart', 'Pro Chart', 'chart'], ['auctions', 'Auctions', 'auc'], ['profile', 'Profile', 'prof']].filter((g) => g[0] !== cfg.view);
    const all = [];
    acts.forEach((a) => all.push({ g: 'Actions', label: a.label, ic: a.ic, key: a.key || '', run: a.run }));
    cfg.panels.filter((p) => adv || !p.adv).forEach((p) => {
      all.push({ g: 'Panels', label: (inLayout[p.id] ? T('Focus panel') : T('Show panel')) + ': ' + T(p.title), ic: p.ic, key: '', run: () => this.__kShow(p.id) });
      if (inLayout[p.id]) { all.push({ g: 'Panels', label: T('Hide panel') + ': ' + T(p.title), ic: 'eyeoff', key: '', run: () => this.__kHide(p.id) }); }
    });
    (cfg.views || []).concat(P.views).forEach((v) => all.push({ g: 'Views', label: T('View') + ': ' + T(v.name), ic: 'layout', key: '', run: () => applyView(v) }));
    all.push({ g: 'Workspace', label: adv ? T('Switch to Beginner mode') : T('Switch to Advanced mode'), ic: 'user', key: '', run: () => setMode(adv ? 'beg' : 'adv') });
    all.push({ g: 'Workspace', label: T('Reset layout'), ic: 'refresh', key: '', run: resetLayout });
    all.push({ g: 'Workspace', label: T('Customize quick actions'), ic: 'pin', key: '', run: () => set({ kMenu: 'pins' }) });
    all.push({ g: 'Workspace', label: T('Save current view…'), ic: 'save', key: '', run: () => set({ kMenu: 'views' }) });
    if (cfg.theme) { all.push({ g: 'Workspace', label: T('Switch bright / dark theme'), ic: 'sun', key: '', run: cfg.theme }); }
    all.push({ g: 'Workspace', label: T('Switch English / Arabic'), ic: 'globe', key: '', run: () => { try { const I = window.__stsI18n; if (I) { I.set(I.lang === 'ar' ? 'en' : 'ar'); } } catch (err) { /* ignore */ } } });
    goto.forEach((g) => all.push({ g: 'Go to', label: T('Go to') + ' ' + T(g[1]), ic: g[2], key: '', run: () => this.__kGo(g[0]) }));
    const q = String(st.kPalQ || '').trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    const scored = all.map((x) => {
      const lab = String(x.label); const tl = T(lab);
      const hay = (lab + ' ' + tl + ' ' + T(x.g) + ' ' + x.g).toLowerCase();
      if (words.length && !words.every((w) => hay.indexOf(w) >= 0)) { return null; }
      const sc = !words.length ? 0 : (lab.toLowerCase().indexOf(words[0]) === 0 || tl.toLowerCase().indexOf(words[0]) === 0 ? 0 : 1);
      return Object.assign({ sc: sc }, x);
    }).filter(Boolean);
    const gOrder = ['Actions', 'Panels', 'Views', 'Workspace', 'Go to'];
    scored.sort((a, b) => (words.length ? a.sc - b.sc : 0) || gOrder.indexOf(a.g) - gOrder.indexOf(b.g));
    const shown = scored.slice(0, 60);
    const palI = Math.max(0, Math.min(shown.length - 1, st.kPalI || 0));
    const runPal = (x) => { set({ kPal: false, kPalQ: '' }); setTimeout(() => x.run(), 0); };
    const palGroups = [];
    shown.forEach((x, i) => {
      let g = palGroups[palGroups.length - 1];
      if (!g || g.g !== x.g) { g = { g: x.g, rows: [] }; palGroups.push(g); }
      g.rows.push({ label: x.label, ic: this.__kIc(x.ic), key: x.key, hasKey: !!x.key, cls: 'k-pal-r' + (i === palI ? ' on' : ''), run: () => runPal(x), hover: () => { if ((this.state || {}).kPalI !== i) { set({ kPalI: i }); } } });
    });

    // ---- guide (beginner) ----
    const guide = (cfg.guide || []).map((g, i) => ({ n: String(i + 1), title: g.title, text: g.text, btn: g.btn, done: !!P.guideDone[i], nCls: 'k-stepn' + (P.guideDone[i] ? ' done' : ''), mark: P.guideDone[i] ? '✓' : String(i + 1), run: () => { const gd = Object.assign({}, P.guideDone); gd[i] = true; this.__kSave({ guideDone: gd }); g.run(); } }));
    const nDone = guide.filter((g) => g.done).length;

    return {
      id: cfg.id, title: cfg.title, sub: cfg.sub || '', ic: this.__kIc(cfg.ic), adv: adv, beg: !adv,
      hot: () => { try { window.__kHot = cfg.id; } catch (err) { /* ignore */ } },
      modes: [['beg', 'Beginner', 'user'], ['adv', 'Advanced', 'sliders']].map((m) => ({ label: m[1], ic: this.__kIc(m[2]), cls: P.mode === m[0] ? 'on' : '', pick: () => setMode(m[0]), tip: m[0] === 'beg' ? 'Guided layout with the essentials' : 'Every panel, column and tool' })),
      palOpen: () => { set({ kPal: true, kPalQ: '', kPalI: 0, kMenu: '' }); this.__kFocusPal(); }, pal: !!st.kPal, palQ: st.kPalQ || '',
      palStop: (e) => { if (e && e.stopPropagation) { e.stopPropagation(); } }, themeToggle: cfg.theme || (() => {}), openWatch: () => this.__kGo('watch'),
      onPalQ: (e) => set({ kPalQ: e.target.value, kPalI: 0 }),
      palKey: (e) => {
        if (e.key === 'ArrowDown') { e.preventDefault(); set({ kPalI: Math.min(shown.length - 1, palI + 1) }); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); set({ kPalI: Math.max(0, palI - 1) }); }
        else if (e.key === 'Enter') { e.preventDefault(); if (shown[palI]) { runPal(shown[palI]); } }
        else if (e.key === 'Escape') { e.preventDefault(); set({ kPal: false }); }
      },
      palClose: () => set({ kPal: false }), palGroups: palGroups, palNone: !shown.length, palCount: shown.length,
      quick: quick, pinList: pinList, pinsOpen: menu === 'pins', pinsToggle: () => set({ kMenu: menu === 'pins' ? '' : 'pins' }),
      pinsReset: () => { const p = Object.assign({}, P.pins); delete p[P.mode]; this.__kSave({ pins: p }); },
      viewsOpen: menu === 'views', viewsToggle: () => set({ kMenu: menu === 'views' ? '' : 'views' }), viewsCls: 'k-hb' + (menu === 'views' ? ' on' : ''),
      viewName: P.view || 'Views', builtIn: builtIn, mine: mine, noMine: !mine.length, viewInput: st.kViewName || '', onViewName: (e) => set({ kViewName: e.target.value }),
      viewKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); set({ kViewName: e.target.value }); setTimeout(saveView, 0); } }, saveView: saveView,
      panelsOpen: menu === 'panels', panelsToggle: () => set({ kMenu: menu === 'panels' ? '' : 'panels' }), panelsCls: 'k-hb' + (menu === 'panels' ? ' on' : ''),
      panelMenu: panelMenu, resetLayout: resetLayout, nPanels: String(L.length),
      menuOpen: !!menu, closeMenus: () => set({ kMenu: '' }),
      grid: { cls: narrow ? 'k-grid nar' : 'k-grid', cols: narrow ? '1fr' : 'repeat(12, minmax(0, 1fr))', rows: narrow ? 'none' : 'repeat(' + rowsN + ', minmax(' + (cfg.rowMin || 30) + 'px, 1fr))', auto: narrow ? '36px' : (cfg.rowMin || 30) + 'px' },
      panels: panels, ghost: ghost, maxOn: !!maxId,
      guide: guide, guideInfo: nDone + ' / ' + guide.length, guideReset: () => this.__kSave({ guideDone: {} }),
      icons: { search: this.__kIc('search'), views: this.__kIc('views'), grid: this.__kIc('grid'), pin: this.__kIc('pin'), gear: this.__kIc('gear'), sun: this.__kIc('sun'), x: this.__kIc('x'), up: this.__kIc('up'), down: this.__kIc('down'), trash: this.__kIc('trash'), save: this.__kIc('save'), refresh: this.__kIc('refresh'), cmd: this.__kIc('cmd'), mw: this.__kIc('mw'), grip: this.__kIc('grip'), help: this.__kIc('book'), check: this.__kIc('check'), plus: this.__kIc('plus') }
    };
  }


  // ---------- Portfolio dashboard (design system) ----------
  __pfCore() {
    const Q = {}; this.quotes().forEach((r) => { Q[r[0]] = r; });
    const SM = this.sectorOf(); const D = this.holdingsDemo();
    const base = D.rows.filter((h) => Q[h[0]]).map((h) => {
      const r = Q[h[0]]; const last = r[3]; const prev = r[16]; const value = h[1] * last; const cost = h[1] * h[2];
      return { sym: h[0], name: r[1], sector: SM[h[0]] || 'other', qty: h[1], value: value, cost: cost, pnl: value - cost, pnl_pct: cost ? ((value - cost) / cost) * 100 : 0, day_pnl: h[1] * (last - prev), chg_pct: r[4], last: last, avg: h[2], flow_pct: r[11] ? (r[17] / r[11]) * 100 : 0 };
    });
    const eq = base.reduce((t, p) => t + p.value, 0); const total = eq + D.cash;
    base.forEach((p) => { p.weight = (p.value / total) * 100; });
    return { base: base, eq: eq, total: total, cash: D.cash, cost: base.reduce((t, p) => t + p.cost, 0), day: base.reduce((t, p) => t + p.day_pnl, 0) };
  }

  __pfSquarify(items, W, H) {
    // items: [{v,...}] sorted desc; returns rects in % of W x H
    const out = []; let x = 0; let y = 0; let w = W; let h = H;
    const tot = items.reduce((t, i) => t + i.v, 0) || 1;
    let rest = items.map((i) => Object.assign({}, i, { a: (i.v / tot) * W * H }));
    const worst = (row, side) => { const s = row.reduce((t, r) => t + r.a, 0); const mx = Math.max(...row.map((r) => r.a)); const mn = Math.min(...row.map((r) => r.a)); return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn)); };
    while (rest.length) {
      const side = Math.min(w, h); let row = [rest[0]]; let i = 1;
      while (i < rest.length && worst(row.concat([rest[i]]), side) <= worst(row, side)) { row.push(rest[i]); i += 1; }
      const s = row.reduce((t, r) => t + r.a, 0);
      if (w >= h) { const cw = s / h; let cy = y; row.forEach((r) => { const rh = r.a / cw; out.push(Object.assign({}, r, { x: x, y: cy, w: cw, h: rh })); cy += rh; }); x += cw; w -= cw; }
      else { const ch = s / w; let cx = x; row.forEach((r) => { const rw = r.a / ch; out.push(Object.assign({}, r, { x: cx, y: y, w: rw, h: ch })); cx += rw; }); y += ch; h -= ch; }
      rest = rest.slice(i);
    }
    return out.map((r) => Object.assign(r, { x: (r.x / W) * 100, y: (r.y / H) * 100, w: (r.w / W) * 100, h: (r.h / H) * 100 }));
  }

  __pfDonut(segs, center, sub) {
    const R = 70; const C = 2 * Math.PI * R; let off = 0;
    const arcs = segs.map((s) => { const len = Math.max(0, (s.p / 100) * C - 2); const el = '<circle cx="90" cy="90" r="' + R + '" fill="none" stroke="' + s.c + '" stroke-width="24" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" transform="rotate(-90 90 90)"/>'; off += (s.p / 100) * C; return el; }).join('');
    const ink = this.__pfDark ? '#E6E6E6' : '#0B1524'; const mute = this.__pfDark ? '#9A9A9A' : '#5B6676';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180"><circle cx="90" cy="90" r="' + R + '" fill="none" stroke="' + (this.__pfDark ? '#1A1A1A' : '#E9EEF5') + '" stroke-width="24"/>' + arcs +
      '<text x="90" y="88" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="19" font-weight="700" fill="' + ink + '">' + center + '</text><text x="90" y="108" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="11" fill="' + mute + '">' + sub + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  __pfExportHoldings(core, SN) {
    const lines = ['Symbol,Name,Sector,Quantity,Avg cost,Last,Market value SAR,Weight %,Unrealised P&L SAR,Unrealised P&L %,Today P&L SAR'].concat(core.base.map((p) => [p.sym, '"' + p.name + '"', SN[p.sector] || p.sector, p.qty, p.avg, p.last, p.value.toFixed(2), p.weight.toFixed(2), p.pnl.toFixed(2), p.pnl_pct.toFixed(2), p.day_pnl.toFixed(2)].join(',')));
    lines.push(['CASH', '', '', '', '', '', core.cash.toFixed(2), ((core.cash / core.total) * 100).toFixed(2), '', '', ''].join(','));
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' })); a.download = 'STS_portfolio_holdings.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); this.flash('Holdings exported · STS_portfolio_holdings.csv'); } catch (err) { this.flash('Download blocked in this view'); }
  }

  // ---------- Language: English / Arabic (RTL). Shared by every board; the choice is kept in localStorage 'sts.lang'. ----------
  __i18nBoot() {
    const me = this;
    const DICT = {"% Change": "نسبة التغير", "ALBILAD": "البلاد", "ALERT": "تنبيه", "ALINMA": "الإنماء", "All": "الكل", "All columns": "جميع الأعمدة", "ALRAJHI": "الراجحي", "AMLAK": "أملاك", "Ask anything…": "اسأل أي شيء…", "Ask PRO AI": "اسأل PRO AI", "Ask PRO AI about {0}": "اسأل PRO AI عن {0}", "ASTRA INDUSTRIAL": "أسترا الصناعية", "Auctions": "المزادات", "Banks": "البنوك", "BAWAN": "بوان", "BJAZ": "الجزيرة", "BRIGHT": "فاتح", "BUY": "شراء", "BUY {0}": "شراء {0}", "BUY {0} · {1} @ {2}": "شراء {0} · {1} @ {2}", "Capital Goods": "السلع الرأسمالية", "CASH FLOW": "التدفق النقدي", "Cash flow": "التدفق النقدي", "Change": "التغير", "Clear": "مسح", "Close": "إغلاق", "Close menu": "إغلاق القائمة", "COLUMNS": "الأعمدة", "Columns…": "الأعمدة…", "Comma": "فاصلة", "DARK": "داكن", "Day": "يوم", "Done": "تم", "EXPORT": "تصدير", "Financial Services": "الخدمات المالية", "Flags": "العلامات", "FORMULA": "معادلة", "Formula builder": "منشئ المعادلات", "HIGH": "الأعلى", "Language": "اللغة", "Last": "آخر سعر", "LAST": "آخر سعر", "Layout": "التخطيط", "Low": "الأدنى", "LOW": "الأدنى", "MAADEN": "معادن", "Main Market": "السوق الرئيسية", "Market": "السوق", "Market Watch": "مراقبة السوق", "Materials": "المواد الأساسية", "Maximize": "تكبير", "Menu map": "خريطة القوائم", "MEPCO": "ميبكو", "MODE": "الوضع", "Name": "الاسم", "Offline AI": "ذكاء اصطناعي دون اتصال", "OPEN": "الافتتاح", "Open": "الافتتاح", "OPEN FOR": "مفتوح لمدة", "PORTFOLIO": "المحفظة", "PORTFOLIO VALUE": "قيمة المحفظة", "Prev": "السابق", "PRICE": "السعر", "Price": "السعر", "Pro Chart": "الرسم البياني المتقدم", "Profile": "الملف الشخصي", "QTY": "الكمية", "Qty": "الكمية", "Reset": "إعادة ضبط", "Reset layout": "إعادة ضبط التخطيط", "SELL": "بيع", "Sell": "بيع", "SELL {0}": "بيع {0}", "SELL {0} · {1} @ {2}": "بيع {0} · {1} @ {2}", "SEND": "إرسال", "SIDE": "الاتجاه", "Side": "الاتجاه", "SNB": "الأهلي", "Spread %": "% الفارق", "STOP": "وقف", "Studies library": "مكتبة المؤشرات", "Sym": "الرمز", "Symbol": "الرمز", "SYMBOL ▲": "الرمز ▲", "TADAWUL GROUP": "مجموعة تداول", "TAKWEEN": "تكوين", "Tick": "وحدة التغير", "Time": "الوقت", "TODAY'S P&L": "الربح والخسارة اليوم", "TRADES": "الصفقات", "Trades": "الصفقات", "Trading": "التداول", "Turnover": "القيمة", "Volume": "الكمية", "WATCH": "المراقبة", "Workspace": "مساحة العمل", "Workspace {0}": "مساحة العمل {0}", "{0} AM": "{0} ص", "{0} days": "{0} يوم", "{0} days · {1} min": "{0} يوم · {1} دقيقة", "{0} rows": "{0} صف", "{0} SNB · {1} ({2})": "{0} الأهلي · {1} ({2})", "{0} · {1} ORD · {2}": "{0} · {1} أمر · {2}", "✦ ASK AI": "✦ اسأل الذكاء الاصطناعي", "✦ Thinking…": "✦ جارٍ التفكير…", "% above day low": "% فوق أدنى سعر لليوم", "% below day high": "% تحت أعلى سعر لليوم", "% to break even": "% لنقطة التعادل", "A single holding above {0} means one stock drives most of your result. A {1} fall in ALRAJHI costs {2} SAR.": "سهم واحد يتجاوز {0} يعني أن سهمًا واحدًا يحرك معظم نتائجك. انخفاض الراجحي بنسبة {1} يكلّف {2} ريال.", "Add a column with SAR at risk if prices drop {0}": "أضف عمودًا بالمبلغ المعرض للخطر بالريال إذا انخفضت الأسعار {0}", "Add AI column": "إضافة عمود ذكاء اصطناعي", "ADD AS HOLDINGS COLUMN": "إضافة كعمود في الأسهم المملوكة", "ADD COLUMN": "إضافة عمود", "AFTER": "بعد", "AI ALERTS": "تنبيهات الذكاء الاصطناعي", "ALRAJHI is {0} of the portfolio": "الراجحي يمثل {0} من المحفظة", "Ask AI": "اسأل الذكاء الاصطناعي", "Ask anything about this portfolio. PRO AI sees your holdings, weights, P&L, cash flows and liquidity. Ask for a column (“flag holdings…”) and it writes the formula for you.": "اسأل أي شيء عن هذه المحفظة. يطّلع PRO AI على أسهمك المملوكة وأوزانها والربح والخسارة والتدفقات النقدية والسيولة. اطلب عمودًا («حدّد الأسهم…») وسيكتب المعادلة لك.", "Ask PRO AI about your portfolio…  (Enter to send)": "اسأل PRO AI عن محفظتك…  (Enter للإرسال)", "Assumes every holding moves with the market (β = {0}). Real betas need price history, which this prototype does not have.": "يفترض أن كل سهم يتحرك مع السوق (β = {0}). معاملات بيتا الفعلية تتطلب سجل الأسعار، وهو غير متوفر في هذا النموذج الأولي.", "ASTRA INDUSTRIAL {0} · ALINMA {1} · ALRAJHI {2} · BJAZ {3} · SNB {4} of turnover today. Selling pressure is heavier than buying pressure in these names.": "استرا الصناعية {0} · الإنماء {1} · الراجحي {2} · الجزيرة {3} · الأهلي {4} من قيمة تداول اليوم. ضغط البيع أعلى من ضغط الشراء في هذه الأسهم.", "Average cost": "متوسط التكلفة", "AVG COST": "متوسط التكلفة", "AVG COST ▼": "متوسط التكلفة ▼", "Banks are {0} of the portfolio": "البنوك تمثل {0} من المحفظة", "Banks {0}": "البنوك {0}", "Best bid": "أفضل طلب", "Best offer": "أفضل عرض", "Cap sectors at {0}": "حد القطاعات عند {0}", "Cap {0} per sector": "حد {0} لكل قطاع", "Cap {0} per stock": "حد {0} لكل سهم", "CASH": "النقد", "Cash": "النقد", "CASH BUFFER": "احتياطي النقد", "CASH FLOW ▼": "التدفق النقدي ▼", "Cash is {0} ({1} SAR)": "النقد {0} ({1} ريال)", "Cash map %": "خريطة السيولة %", "Column name": "اسم العمود", "Connecting…": "جارٍ الاتصال…", "Cost value (SAR)": "قيمة التكلفة (ريال)", "Create an AI column…": "إنشاء عمود بالذكاء الاصطناعي…", "DAY %": "اليوم %", "DAY % ▼": "اليوم % ▼", "Day high": "أعلى سعر اليوم", "Day low": "أدنى سعر اليوم", "Day range %": "نطاق اليوم %", "Days to liquidate": "أيام التسييل", "Days to liquidate (at {0} of volume)": "أيام التسييل (عند {0} من الكمية)", "DEMO PORTFOLIO · {0}-{1}": "محفظة تجريبية · {0}-{1}", "Describe a formula": "صف المعادلة", "Diversification after weighting ({0} / HHI)": "التنويع بعد الترجيح ({0} / HHI)", "Down more than {0} today or near the day low": "انخفض أكثر من {0} اليوم أو قريب من أدنى سعر اليوم", "e.g. flag holdings down more than {0} from cost with net cash outflow today": "مثال: حدّد الأسهم المنخفضة أكثر من {0} عن التكلفة مع صافي تدفق نقدي خارج اليوم", "EDIT": "تعديل", "Effective positions": "المراكز الفعلية", "Enough to add to positions or to absorb a rebalance without selling. Rebalancer keeps a cash buffer you choose.": "كافٍ للإضافة إلى المراكز أو لاستيعاب إعادة التوازن دون بيع. تحتفظ أداة إعادة التوازن باحتياطي نقدي تختاره.", "Equal weight": "أوزان متساوية", "Example": "مثال", "Explain this position": "اشرح هذا المركز", "Explain today's performance": "اشرح أداء اليوم", "EXPORT TRADES CSV": "تصدير الصفقات CSV", "Fields (click to insert):": "الحقول (انقر للإدراج):", "Flag holdings down more than {0} from cost": "حدّد الأسهم المنخفضة أكثر من {0} عن التكلفة", "Formula": "معادلة", "formula, e.g. pnl_pct < {0} and net_cash < {1}": "معادلة، مثال: pnl_pct < {0} and net_cash < {1}", "Four of eight holdings are banks. A sector-wide move (rates, credit news) would hit them together. Stress test: banks {0} = {1} SAR.": "أربعة من ثمانية أسهم مملوكة هي بنوك. أي تحرك على مستوى القطاع (الفائدة، أخبار الائتمان) سيؤثر عليها معًا. اختبار الضغط: البنوك {0} = {1} ريال.", "Hard to sell: more than {0} day to liquidate": "صعب البيع: أكثر من {0} يوم للتسييل", "Holding menu": "قائمة السهم", "HOLDINGS": "الأسهم المملوكة", "Holdings down more than {0} from cost": "الأسهم المنخفضة أكثر من {0} عن التكلفة", "How liquid is my portfolio?": "ما مدى سيولة محفظتي؟", "In net outflow": "في صافي تدفق خارج", "INFO": "معلومات", "LARGEST": "الأكبر", "Largest sector": "أكبر قطاع", "Last price": "آخر سعر", "LAST ▼": "آخر سعر ▼", "LIQ. DAYS": "أيام التسييل", "LIQ. DAYS ▼": "أيام التسييل ▼", "Loss > {0} from cost": "خسارة > {0} عن التكلفة", "Main risks: ALRAJHI is {0} of the portfolio, banks are {1}, top {2} holdings {3}. Effective number of positions is {4} out of {5}. Consider capping single names near {6} and banks near {7} (see Rebalance), and stress test in Risk & scenarios.": "المخاطر الرئيسية: الراجحي يمثل {0} من المحفظة، والبنوك {1}، وأكبر {2} أسهم {3}. العدد الفعلي للمراكز {4} من أصل {5}. يُنصح بوضع حد للسهم الواحد قرب {6} وللبنوك قرب {7} (انظر إعادة التوازن)، وإجراء اختبار الضغط في المخاطر والسيناريوهات.", "Market value (SAR)": "القيمة السوقية (ريال)", "MKT VALUE": "القيمة السوقية", "MKT VALUE ▼": "القيمة السوقية ▼", "NAME": "الاسم", "Need a chart indicator or a trading strategy instead?": "هل تحتاج إلى مؤشر فني أو استراتيجية تداول بدلًا من ذلك؟", "need attention": "تحتاج إلى انتباه", "Net cash / turnover %": "صافي النقد / القيمة %", "Net cash flow (SAR)": "صافي التدفق النقدي (ريال)", "NOW": "الآن", "Offline assistant": "المساعد دون اتصال", "One sector": "قطاع واحد", "One stock": "سهم واحد", "OPEN FORMULA BUILDER · ✦ AI": "فتح منشئ المعادلات · ✦ ذكاء اصطناعي", "Open Market Watch": "فتح مراقبة السوق", "Open rebalancer": "فتح أداة إعادة التوازن", "Portfolio today {0} SAR ({1}). {2} of {3} holdings are down; the market breadth on {4}-Oct was {5} up / {6} down.": "المحفظة اليوم {0} ريال ({1}). {2} من {3} أسهم منخفضة؛ واتساع السوق في {4}-أكتوبر كان {5} مرتفعة / {6} منخفضة.", "PREPARE ORDERS": "تجهيز الأوامر", "Previous close": "الإغلاق السابق", "PRO AI checks concentration, sector exposure, liquidity, cash flows and cost basis every time prices update.": "يفحص PRO AI التركّز والانكشاف القطاعي والسيولة والتدفقات النقدية وأساس التكلفة مع كل تحديث للأسعار.", "QTY ▼": "الكمية ▼", "Quantity held": "الكمية المملوكة", "REBALANCE": "إعادة التوازن", "Rebalance (cap {0})": "إعادة التوازن (حد {0})", "Rebalance to cap {0}": "إعادة التوازن إلى حد {0}", "REMOVE": "إزالة", "Right-click for Ask PRO AI": "انقر بزر الفأرة الأيمن لـ اسأل PRO AI", "RISK & SCENARIOS": "المخاطر والسيناريوهات", "SAR at risk if prices drop {0}": "المبلغ المعرض للمخاطر بالريال إذا انخفضت الأسعار {0}", "SAR · equities {0}": "ريال · الأسهم {0}", "SECTOR MOVE": "تحرك القطاع", "Share of the whole portfolio": "الحصة من إجمالي المحفظة", "STOCK": "السهم", "STOCK MOVE": "تحرك السهم", "Stress test banks": "اختبار الضغط للبنوك", "SYMBOL": "الرمز", "SYMBOL ▼": "الرمز ▼", "TARGET MODEL": "النموذج المستهدف", "TASI MOVE": "تحرك TASI", "TODAY P&L": "الربح والخسارة اليوم", "TODAY P&L ▼": "الربح والخسارة اليوم ▼", "Today's % change": "نسبة التغير اليوم", "Today's move & cash flow": "تحرك اليوم والتدفق النقدي", "Today's P&L (SAR)": "الربح والخسارة اليوم (ريال)", "Today's turnover (SAR)": "قيمة التداول اليوم (ريال)", "Today's volume": "كمية اليوم", "Top {0} holdings": "أكبر {0} أسهم", "UNREAL. P&L": "الربح والخسارة غير المحققة", "UNREAL. P&L ▼": "الربح والخسارة غير المحققة ▼", "Unrealised loss worse than {0}": "خسارة غير محققة أسوأ من {0}", "UNREALISED P&L": "الربح والخسارة غير المحققة", "Unrealised P&L %": "الربح والخسارة غير المحققة %", "Unrealised P&L (SAR)": "الربح والخسارة غير المحققة (ريال)", "Value column": "عمود قيمة", "VALUE SAR": "القيمة بالريال", "Value-weighted, at {0} of volume": "مرجّح بالقيمة، عند {0} من الكمية", "WEIGHT": "الوزن", "Weight % of portfolio": "الوزن % من المحفظة", "Weight above {0} + net cash outflow toda": "الوزن أعلى من {0} + صافي تدفق نقدي خارج اليوم", "Weight above {0} and net cash outflow today": "الوزن أعلى من {0} وصافي تدفق نقدي خارج اليوم", "Weight in names with net cash outflow today": "الوزن في الأسهم ذات صافي التدفق النقدي الخارج اليوم", "WEIGHT ▼": "الوزن ▼", "What are the main risks in my portfolio?": "ما المخاطر الرئيسية في محفظتي؟", "What are the risks?": "ما المخاطر؟", "What if I trim it to {0}?": "ماذا لو خفّضته إلى {0}؟", "WHAT-IF SCENARIO": "سيناريو ماذا لو", "Which holdings have selling pressure?": "ما الأسهم التي تواجه ضغط بيع؟", "Whole market": "السوق بالكامل", "Whole shares at best bid / offer of {0}-Oct; trades under {1} SAR skipped. Fees and price impact not included.": "أسهم كاملة بأفضل طلب / عرض في {0}-أكتوبر؛ تم تجاوز الصفقات الأقل من {1} ريال. الرسوم وأثر السعر غير مشمولة.", "{0} of portfolio": "{0} من المحفظة", "{0} of {1}": "{0} من {1}", "{0} of {1} holdings flagged": "تم تحديد {0} من {1} أسهم", "{0} on cost {1}": "{0} على التكلفة {1}", "{0} SAR": "{0} ريال", "{0} sectors": "{0} قطاعات", "{0} sh · {1} SAR · {2}": "{0} سهم · {1} ريال · {2}", "{0} trades · buy {1} · sell {2} SAR · cash after {3} ({4})": "{0} صفقات · شراء {1} · بيع {2} ريال · النقد بعدها {3} ({4})", "{0} vs prev close": "{0} مقابل الإغلاق السابق", "{0} weight": "وزن {0}", "{0} · CHECK THE FORMULA": "{0} · تحقق من المعادلة", "{0} · DESCRIBE IT IN PLAIN WORDS": "{0} · صِفها بكلمات بسيطة", "{0} · YOUR AI COLUMNS (UP TO {1})": "{0} · أعمدة الذكاء الاصطناعي الخاصة بك (حتى {1})", "ƒx AI FORMULAS": "ƒx معادلات الذكاء الاصطناعي", "✓ Valid · value column": "✓ صالحة · عمود قيمة", "✓ Valid · {0} of {1} holdings match": "✓ صالحة · {0} من {1} أسهم مطابقة", "✦ ASK AI TO EXPLAIN": "✦ اطلب من الذكاء الاصطناعي الشرح", "✦ ASK PRO AI": "✦ اسأل PRO AI", "✦ CREATE": "✦ إنشاء", "✦ INSIGHTS": "✦ رؤى", "✦ Offline AI": "✦ ذكاء اصطناعي دون اتصال", "✦ Writing the formula…": "✦ جارٍ كتابة المعادلة…", "Consumer Durables": "السلع طويلة الأجل", "MOVE": "الحركة", "Other": "أخرى", "SECTOR": "القطاع", "Sell {0}": "بيع {0}", "Symbol or name": "الرمز أو الاسم", "{0} of {1} symbols": "{0} من {1} رمز", "Arrow": "سهم", "Chart": "الرسم البياني", "Dot": "نقطة", "EMA {0} close": "EMA {0} الإغلاق", "Explain the {0} OCT candle": "اشرح شمعة {0} أكتوبر", "Explain the {0} SEP candle": "اشرح شمعة {0} سبتمبر", "Flag": "العلم", "SIG": "الإشارة", "yes": "نعم", "{0} close": "إغلاق {0}", "✦ Ask AI": "✦ اسأل الذكاء الاصطناعي", "Overview": "نظرة عامة", "Search actions…": "البحث في الإجراءات…", "type": "اكتب", "bars": "شموع", "Columns": "الأعمدة", "Note": "ملاحظة", "Text": "نص", "{0} lines": "{0} خطوط", "+ Add": "+ إضافة", "+ New ▾": "+ جديد ▾", "Actions ▾": "الإجراءات ▾", "Delete": "حذف", "IND": "مؤشر", "Len {0} · {1} alerts": "Len {0} · {1} تنبيهات", "Logic ▾": "المنطق ▾", "Math ▾": "رياضيات ▾", "now {0}": "الآن {0}", "Number": "رقم", "off": "متوقف", "Price ▾": "السعر ▾", "Risk": "المخاطر", "Save": "حفظ", "Saved": "تم الحفظ", "Scan": "مسح", "Search": "بحث", "Stop": "وقف", "swing {0} alerts": "تأرجح {0} تنبيهات", "Thinking…": "جارٍ التفكير…", "Tip": "نصيحة", "TO": "إلى", "Value": "القيمة", "{0} bar": "{0} شمعة", "{0} bars": "{0} شموع", "{0} trade · {1}": "{0} صفقة · {1}", "— Price —": "— السعر —", "— Value —": "— القيمة —", "● {0} error": "● {0} خطأ", "✦ AI": "✦ ذكاء اصطناعي", "⭱ Export": "⭱ تصدير", "⭳ Download": "⭳ تنزيل", "DFN-{0}-{1} (demo)": "DFN-{0}-{1} (تجريبي)", "for": "مقابل", "Portfolio": "المحفظة", "Total": "الإجمالي", "{0}–{1} kg": "{0}–{1} كجم", "+ Chart": "+ رسم بياني", "+ Text": "+ نص", "+ ✦ AI": "+ ✦ ذكاء اصطناعي", "ASK": "العرض", "Best": "الأفضل", "Custom": "مخصص", "Date": "التاريخ", "EXPORT ▾": "تصدير ▾", "Field": "الحقل", "From": "من", "Info": "معلومات", "Last {0} min": "آخر {0} دقيقة", "Last {0} min · {1} cols": "آخر {0} دقيقة · {1} أعمدة", "Mar": "مارس", "Mode": "الوضع", "Move down": "تحريك لأسفل", "Move up": "تحريك لأعلى", "Net cash flow": "صافي التدفق النقدي", "Oct": "أكتوبر", "Oct-{0}": "أكتوبر-{0}", "Off": "إيقاف", "Report": "تقرير", "Reports": "التقارير", "Rows": "الصفوف", "Saved “": "تم حفظ “", "Sector": "القطاع", "To": "إلى", "Trading days": "أيام التداول", "Value ≥ {0}": "القيمة ≥ {0}", "Volume {0}": "الكمية {0}", "{0} selected": "{0} محدد", "{0} up · {1} down": "{0} مرتفع · {1} منخفض", "{0} · ALBILAD": "{0} · البلاد", "{0} · ALINMA": "{0} · الإنماء", "{0} · ALRAJHI": "{0} · الراجحي", "{0} · COLUMNS": "{0} · الأعمدة", "{0} · MAADEN": "{0} · معادن", "{0} · SNB": "{0} · الأهلي", "{0} · TADAWUL GROUP": "{0} · مجموعة تداول", "{0}-Oct-{1}": "{0}-أكتوبر-{1}", "{0}-Oct-{1} ·": "{0}-أكتوبر-{1} ·", "{0}-Oct-{1} · {2} – {3}": "{0}-أكتوبر-{1} · {2} – {3}", "{0}–{1} · {2} cols": "{0}–{1} · {2} أعمدة", "▼ DESC": "▼ تنازلي", "✦ BUILD": "✦ إنشاء", "✦ Claude connected": "✦ Claude متصل", "Example:": "مثال:", "Formula ends too early": "المعادلة تنتهي مبكراً", "Match": "مطابقة", "Matches": "نتائج مطابقة", "Net cash Σ": "صافي السيولة Σ", "Net cash Σ({0})": "صافي السيولة Σ({0})", "Request:": "الطلب:", "Scan ·": "مسح ·", "Scan:": "مسح:", "Scanner": "الماسح", "Unexpected \"": "غير متوقع \"", "Unexpected \">\"": "غير متوقع \">\"", "a value": "قيمة", "is below": "أدنى من", "sig": "إشارة", "smooth": "تنعيم", "vs {0}": "مقابل {0}", "{0} HI": "{0} الأعلى", "{0} LO": "{0} الأدنى", "{0} min": "{0} دقيقة", "Added": "تمت الإضافة", "All · {0}": "الكل · {0}", "Banks · {0}": "البنوك · {0}", "Bright": "فاتح", "Capital Goods · {0}": "السلع الرأسمالية · {0}", "Columns:": "الأعمدة:", "Compact · {0} columns": "مضغوط · {0} أعمدة", "Dark": "داكن", "Drag to resize": "اسحب لتغيير الحجم", "Financial Services · {0}": "الخدمات المالية · {0}", "Layout “": "التخطيط “", "List": "القائمة", "Materials · {0}": "المواد الأساسية · {0}", "None": "بدون", "Saving files is blocked here": "حفظ الملفات غير مسموح هنا", "TASI sector": "قطاع TASI", "columns ·": "أعمدة ·", "shown": "معروض", "symbols": "رموز", "{0} symbols": "{0} رمز", "⁦shown⁩": "⁦معروضة⁩", "⁦{0} symbols⁩": "⁦{0} رمز⁩", "#{0} %K({1}) is below {2}": "#{0} ‏%K({1}) أقل من {2}", "#{0} RSI({1}) is below {2}": "#{0} RSI({1}) أقل من {2}", "%K({0}) is below {1}": "%K({0}) أقل من {1}", "= AI columns": "= أعمدة الذكاء الاصطناعي", "AI alerts": "تنبيهات الذكاء الاصطناعي", "AI column": "عمود الذكاء الاصطناعي", "AI desk": "مكتب الذكاء الاصطناعي", "AI insights": "رؤى الذكاء الاصطناعي", "AI insights, questions and AI formula columns.": "رؤى الذكاء الاصطناعي والأسئلة وأعمدة المعادلات بالذكاء الاصطناعي.", "AI ≥ {0}": "ذكاء اصطناعي ≥ {0}", "Advanced": "متقدم", "Advanced mode · every tool and panel": "الوضع المتقدم · جميع الأدوات واللوحات", "Advanced · {0}-{1}-{2} {3}": "متقدم · {0}-{1}-{2} {3}", "Any P&L": "أي ربح وخسارة", "Ask PRO AI →": "اسأل PRO AI ←", "Ask a question": "اطرح سؤالاً", "Ask in plain English or Arabic, for example \"What are the main risks in my portfolio?\"": "اسأل بالعربية أو الإنجليزية بصيغة بسيطة، مثال: \"ما أهم المخاطر في محفظتي؟\"", "Back to Market Watch": "العودة إلى مراقبة السوق", "Beginner": "مبتدئ", "Beginner mode · guided steps and the essentials": "وضع المبتدئ · خطوات موجّهة والأساسيات", "Box size = position size, colour = profit or loss.": "حجم المربع = حجم المركز، واللون = ربح أو خسارة.", "Bring weights back to a target model and see every trade before sending.": "أعد الأوزان إلى النموذج المستهدف واطّلع على كل صفقة قبل الإرسال.", "Built-in views": "طرق العرض المدمجة", "Cash {0} SAR": "النقد {0} ريال", "Check your mix": "افحص توزيع محفظتك", "Choose and order your quick actions": "اختر إجراءاتك السريعة ورتّبها", "Clear filters": "مسح عوامل التصفية", "Collapse panel": "طي اللوحة", "Colour: P&L since buy": "اللون: الربح والخسارة منذ الشراء", "Colour: today": "اللون: اليوم", "Command palette": "لوحة الأوامر", "Compact columns": "أعمدة مضغوطة", "Concentration, liquidity and what-if market moves.": "التركّز والسيولة وتحركات السوق الافتراضية.", "Concentration, stress tests and losers": "التركّز واختبارات الضغط والخاسرة", "Customize quick actions": "تخصيص الإجراءات السريعة", "DEMO PORTFOLIO": "محفظة تجريبية", "Delete view": "حذف العرض", "Demo portfolio {0}-{1} · prices TDWL {2}-Oct-{3} {4} · quantities and costs are demo values": "محفظة تجريبية {0}-{1} · أسعار TDWL {2}-أكتوبر-{3} {4} · الكميات والتكاليف قيم تجريبية", "Down today": "المنخفضة اليوم", "English": "الإنجليزية", "Every panel, column and tool": "كل لوحة وعمود وأداة", "Every position with price, value, weight and profit or loss. Filter, sort, right-click for AI.": "كل مركز مع السعر والقيمة والوزن والربح أو الخسارة. صفِّ ورتّب وانقر بزر الفأرة الأيمن للذكاء الاصطناعي.", "Expand panel": "توسيع اللوحة", "Experience level": "مستوى الخبرة", "Export": "تصدير", "Export holdings": "تصدير الأسهم المملوكة", "Export rebalance trades": "تصدير صفقات إعادة التوازن", "Filter holdings": "تصفية الأسهم المملوكة", "Gainers": "الرابحة", "Getting started": "البداية", "Go to": "الانتقال إلى", "Guided layout with the essentials": "تخطيط موجّه بالأساسيات", "Hide panel": "إخفاء اللوحة", "Holdings": "الأسهم المملوكة", "Holdings, charts and AI side by side": "الأسهم المملوكة والرسوم البيانية والذكاء الاصطناعي جنبًا إلى جنب", "How your money is spread across sectors and cash.": "كيف تتوزع أموالك بين القطاعات والسيولة النقدية.", "Insights": "رؤى", "Key figures for the whole portfolio. Click a figure to open its detail.": "الأرقام الرئيسية للمحفظة بالكامل. انقر على رقم لفتح تفاصيله.", "Large AI assistant next to your holdings": "مساعد ذكاء اصطناعي كبير بجانب أسهمك المملوكة", "Largest position": "أكبر مركز", "Losers": "الخاسرة", "Maximize panel": "تكبير اللوحة", "My view {0}": "عرضي {0}", "My views": "طرق العرض الخاصة بي", "Name this view, e.g. Morning review": "سمِّ هذا العرض، مثال: مراجعة الصباح", "New here? Follow these steps. Switch to": "جديد هنا؟ اتبع هذه الخطوات. بدّل إلى", "No holdings match these filters": "لا توجد أسهم مملوكة تطابق عوامل التصفية هذه", "No matching command": "لا يوجد أمر مطابق", "Open Formula builder": "فتح منشئ المعادلات", "Open Scanner": "فتح الماسح", "Open insights →": "فتح الرؤى ←", "Open stress test →": "فتح اختبار الضغط ←", "P&L %": "الربح والخسارة %", "P&L by holding": "الربح والخسارة حسب السهم", "PRO AI checks concentration, losses, liquidity and cash flow and explains what it finds.": "يفحص PRO AI التركز والخسائر والسيولة والتدفق النقدي ويشرح ما يجده.", "Panels": "اللوحات", "Panels · drag a panel header to move it, its corner to resize": "اللوحات · اسحب عنوان اللوحة لنقلها، وزاويتها لتغيير الحجم", "Portfolio Manager": "مدير المحفظة", "Portfolio value": "قيمة المحفظة", "Position map": "خريطة المراكز", "QUICK": "سريع", "Quick actions": "الإجراءات السريعة", "RSI({0}) is below {1}": "RSI({0}) أقل من {1}", "Read the AI insights": "اقرأ رؤى الذكاء الاصطناعي", "Rebalance": "إعادة التوازن", "Rebalance desk": "مكتب إعادة التوازن", "Restore panel": "استعادة اللوحة", "Right-click a holding for PRO AI ·": "انقر بزر الفأرة الأيمن على سهم لاستخدام PRO AI ·", "Risk & scenarios": "المخاطر والسيناريوهات", "Risk review": "مراجعة المخاطر", "Save current view…": "حفظ العرض الحالي…", "Save the current layout, mode and filters as a view to come back to it in one click.": "احفظ التخطيط والوضع وعوامل التصفية الحالية كعرض للعودة إليه بنقرة واحدة.", "Save view": "حفظ العرض", "Save →": "حفظ ←", "Saved views": "طرق العرض المحفوظة", "Search actions, panels, views…": "ابحث في الإجراءات واللوحات وطرق العرض…", "Search commands": "بحث في الأوامر", "Search every action, panel and view (Ctrl+K)": "ابحث في كل الإجراءات واللوحات وطرق العرض (Ctrl+K)", "Sector allocation": "التوزيع القطاعي", "See what a {0} market fall would cost you before it happens.": "اعرف كم سيكلفك هبوط السوق بنسبة {0} قبل حدوثه.", "See what you own": "اطّلع على ما تملكه", "Show allocation →": "عرض التوزيع ←", "Show fewer or more columns": "إظهار أعمدة أقل أو أكثر", "Show gainers": "عرض الرابحة", "Show holdings →": "عرض الأسهم المملوكة ←", "Show losers": "عرض الخاسرة", "Show, hide and arrange panels": "إظهار اللوحات وإخفاؤها وترتيبها", "Shown · {0} of {1}": "المعروض · {0} من {1}", "Since buy": "منذ الشراء", "Slow": "بطيء", "Start over": "ابدأ من جديد", "Step-by-step guide for new users.": "دليل خطوة بخطوة للمستخدمين الجدد.", "Stop {0}": "وقف {0}", "Stress test": "اختبار الضغط", "Summary": "الملخص", "Switch to Advanced mode": "التبديل إلى الوضع المتقدم", "Switch to Beginner mode": "التبديل إلى وضع المبتدئ", "TDWL · {0}-Oct-{1} {2}": "TDWL · {0}-أكتوبر-{1} {2}", "Target model, trades and resulting weights": "النموذج المستهدف والصفقات والأوزان الناتجة", "Test a market drop": "اختبار هبوط السوق", "The Holdings table lists every stock with its value, weight and profit or loss. Click a column title to sort.": "يعرض جدول الأسهم المملوكة كل سهم مع قيمته ووزنه وربحه أو خسارته. انقر على عنوان العمود للترتيب.", "The donut shows how much sits in each sector. More than {0} in one sector is flagged.": "يوضح الرسم الدائري حجم كل قطاع. يتم تنبيهك عند تجاوز {0} في قطاع واحد.", "Tick the actions you use most; ▲▼ sets their order on the bar. Every action is also in Ctrl+K.": "حدد الإجراءات الأكثر استخدامًا؛ ▲▼ يضبط ترتيبها على الشريط. كل إجراء متاح أيضًا في Ctrl+K.", "Today": "اليوم", "Today's P&L": "الربح والخسارة اليوم", "Total · {0} holdings": "الإجمالي · {0} سهم مملوك", "Type an action, panel, view or screen…": "اكتب إجراءً أو لوحة أو عرضًا أو شاشة…", "Unrealised": "غير محققة", "Unrealised P&L": "الربح والخسارة غير المحققة", "Values in SAR · drag panel headers to arrange ·": "القيم بالريال · اسحب عناوين اللوحات لترتيبها ·", "View name": "اسم العرض", "Views": "طرق العرض", "Weight": "الوزن", "Which positions make or lose money, since buying or today.": "المراكز الرابحة والخاسرة، منذ الشراء أو اليوم.", "above": "أعلى من", "and": "و", "at": "عند", "at the top any time for every tool, or press": "في الأعلى في أي وقت لكل الأدوات، أو اضغط", "below": "أدنى من", "colour = P&L since buy": "اللون = الربح والخسارة منذ الشراء", "colour = today": "اللون = اليوم", "for every command": "لكل الأوامر", "is below (<)": "أدنى من (<)", "of {0} symbols": "من {0} رمز", "on cost {0}": "على التكلفة {0}", "scenario {0} SAR": "السيناريو {0} ريال", "since buy {0}": "منذ الشراء {0}", "size = value": "الحجم = القيمة", "then": "ثم", "to find any action.": "للعثور على أي إجراء.", "today −{0}": "اليوم −{0}", "vs previous close": "مقابل الإغلاق السابق", "{0} / {1} done": "{0} / {1} منجز", "{0} ALINMA · {1} SAR · {2} · P&L {3} · today {4}": "{0} الإنماء · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ALRAJHI · {1} SAR · {2} · P&L {3} · today {4}": "{0} الراجحي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ASTRA INDUSTRIAL · {1} SAR · {2} · P&L {3} · today {4}": "{0} أسترا الصناعية · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} BJAZ · {1} SAR · {2} · P&L {3} · today {4}": "{0} BJAZ · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MAADEN · {1} SAR · {2} · P&L {3} · today {4}": "{0} معادن · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MEPCO · {1} SAR · {2} · P&L {3} · today {4}": "{0} MEPCO · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} SNB · {1} SAR · {2} · P&L {3} · today {4}": "{0} الأهلي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} TADAWUL GROUP · {1} SAR · {2} · P&L {3} · today {4}": "{0} مجموعة تداول · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} commands": "{0} أمر", "{0} of {1} shown": "عرض {0} من {1}", "{0} · cap {1}": "{0} · الحد الأقصى {1}", "ƒx Columns": "أعمدة ƒx", "▲ above {0} cap": "▲ أعلى من حد {0}", "Big ≥": "كبيرة ≥", "Cash map": "خريطة السيولة", "Click": "انقر", "Day range": "نطاق اليوم", "IN {0}": "في {0}", "Net cash": "صافي السيولة", "SAR at the {0} peg": "ريال بسعر الربط {0}", "Spread": "الفارق", "Spread {0} · {1}": "الفارق {0} · {1}", "Vol": "الكمية", "symbols ·": "رمز ·", "{0} s": "{0} ث", "{0} tr": "{0} صفقة", "· now": "· الآن", "Trade": "تداول", "RIBL": "الرياض", "NASEEJ": "نسيج", "SHAKER": "شاكر", "ASLAK": "أسلاك", "SHL": "دار التمليك", "BCI": "الكيميائية الأساسية", "EIC": "صناعات كهربائية", "Math": "رياضيات", "Logic": "منطق", "Actions": "إجراءات", "{0} trade": "{0} صفقة", "{0} trades": "{0} صفقات", "Sell {0} SAR": "بيع {0} ريال", "{0} cols": "{0} أعمدة", "{0} shown": "{0} معروض", "{0} columns · {1} rules": "{0} أعمدة · {1} قواعد", "Action": "الإجراء", "BUILD": "إنشاء", "Bright / dark theme": "المظهر الفاتح / الداكن", "Default": "الافتراضي", "OK": "موافق", "Switch English / Arabic": "التبديل بين الإنجليزية والعربية", "Switch bright / dark theme": "التبديل بين المظهر الفاتح والداكن", "panel": "لوحة", "{0} hidden": "{0} مخفي", "✦ Claude": "✦ Claude", "Panel hidden": "تم إخفاء اللوحة", "Panels menu brings it back": "يمكن إعادتها من قائمة اللوحات", "View": "العرض", "View saved": "تم حفظ العرض", "Layout reset": "تمت إعادة ضبط التخطيط", "My view": "عرضي", "Focus panel": "إبراز اللوحة", "Show panel": "إظهار اللوحة", "Holdings exported · STS_portfolio_holdings.csv": "تم تصدير الأسهم المملوكة · STS_portfolio_holdings.csv", "Download blocked in this view": "التنزيل محظور في هذا العرض", "commands": "أوامر", "move": "تنقّل", "run": "تنفيذ", "close": "إغلاق", "done": "منجز", "Demo portfolio {0}-{1}": "محفظة تجريبية {0}-{1}", "prices TDWL {0}-Oct-{1} {2}": "أسعار تداول {0}-أكتوبر-{1} {2}", "quantities and costs are demo values": "الكميات والتكاليف قيم تجريبية", "✦ Ask PRO AI about": "✦ اسأل PRO AI عن", "Spread —": "الفارق —", "Spread {0} · {1}%": "الفارق {0} · {1}%", "Export…": "تصدير…", "Me": "حسابي", "Net {0}": "الصافي {0}", "Show": "عرض", "Style": "النمط", "Watch": "المراقبة", "▸ TASI": "▸ تاسي", "✦ Ask PRO AI": "✦ اسأل PRO AI", "· Trades": "· الصفقات", "Connect": "اتصال", "All {0}": "الكل {0}", "Value SAR": "القيمة ريال", "Value SAR*": "القيمة ريال*", "Portfolio ✦ AI": "المحفظة ✦ ذكاء اصطناعي", "DirectFN · TDWL design prototype · data from {0}-Oct-{1} screenshots": "DirectFN · نموذج تصميم لتداول · بيانات من لقطات شاشة {0}-أكتوبر-{1}", "File": "ملف", "Tools": "الأدوات", "Settings": "الإعدادات", "Row menu": "قائمة الصف", "{0} holding shows strong net cash outflow": "سهم واحد ({0}) يُظهر تدفقاً نقدياً خارجاً قوياً", "{0} positions are more than {1} below cost": "{0} مراكز تقل بأكثر من {1} عن التكلفة", "Price set by rule {0}: Smallest surplus among equal volumes": "السعر محدد بالقاعدة {0}: أقل فائض بين الكميات المتساوية", "Price set by rule {0}: Market pressure (surplus all on one side)": "السعر محدد بالقاعدة {0}: ضغط السوق (الفائض كله في جانب واحد)", "Price set by rule {0}: Closest to the reference price": "السعر محدد بالقاعدة {0}: الأقرب إلى السعر المرجعي", "ALL SECTORS": "كل القطاعات", "Inputs & vars": "المدخلات والمتغيرات", "Indicators": "المؤشرات", "{0} order signals": "{0} إشارات أوامر", "fills at the next bar's open": "التنفيذ عند افتتاح الشمعة التالية", "HEAVY INFLOW": "دخول سيولة كبير", "CLOSE AT HIGH": "إغلاق عند الأعلى", "LAST PIVOT STILL FORMING": "آخر قمة/قاع لم يكتمل بعد", "REGULAR FLAT": "تصحيح مسطح منتظم", "FIT {0}": "التطابق {0}", "Albilad MSCI Saudi Growth ETF": "صندوق البلاد إم إس سي آي للنمو السعودي المتداول", "{0} holdings show strong net cash outflow": "{0} أسهم تظهر صافي تدفق نقدي خارج قوي", "{0} position is more than {1} below cost": "مركز {0} أقل من التكلفة بأكثر من {1}", "{0} unchanged vs prev close": "{0} دون تغيير مقابل الإغلاق السابق", "Price set by rule {0}: Highest executable volume": "تم تحديد السعر بالقاعدة {0}: أعلى كمية قابلة للتنفيذ", "Surplus buy {0}": "فائض شراء {0}", "Surplus sell {0}": "فائض بيع {0}", "Quote": "الأسعار", "Analyze": "تحليل", "Help": "المساعدة", "Buy {0} SAR": "شراء {0} ريال", "Export…  XLSX · CSV · JSON · PDF": "تصدير…  XLSX · CSV · JSON · PDF", "Link to Excel (live)": "ربط مع Excel (مباشر)", "Report list": "قائمة التقارير", "Build your report": "أنشئ تقريرك", "✦ Build a report with AI": "✦ أنشئ تقريراً بالذكاء الاصطناعي", "Open the Smart Ticker · Reports board on the canvas": "افتح لوحة التقارير في Smart Ticker على مساحة التصميم", "Screener": "الماسح", "{0} criteria": "{0} شروط", "{0} added to My Watch": "تمت إضافة {0} إلى قائمتي", "Open the Smart Ticker · Scanner board on the canvas": "افتح لوحة الماسح في Smart Ticker على مساحة التصميم", "last {0} daily bars (SAMPLE history)": "آخر {0} شمعة يومية (سجل تاريخي تجريبي)", "today, {0}-minute bars (prototype feed)": "اليوم، شموع {0} دقيقة (بيانات النموذج الأولي)", "e.g. Banks above the {0}-day SMA with RSI under {1} and net inflow": "مثال: البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "Banks above the {0}-day SMA with RSI under {1} and net inflow": "البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "TOTAL": "الإجمالي", "Description": "الوصف", "Cash Out T/O": "قيمة السيولة الخارجة", "{0} of {1} columns shown": "{0} من {1} عمود معروض", "Filter: ALL · {0}": "تصفية: الكل · {0}", "View size": "حجم العرض", "Small view: compact rows and small text": "عرض صغير: صفوف مضغوطة ونص صغير", "Medium view: standard rows and text": "عرض متوسط: صفوف ونص قياسيان", "Large view: tall rows and large text": "عرض كبير: صفوف أطول ونص كبير", "+ ADD ITEM": "+ إضافة عنصر", "+ NEW MENU": "+ قائمة جديدة", "+ SECTION": "+ قسم", "+ SUB-ITEM": "+ عنصر فرعي", "AI market summary": "ملخص السوق بالذكاء الاصطناعي", "ALT KEY LETTER (UNDERLINED)": "حرف مفتاح Alt (المسطّر)", "APPLY {0}": "تطبيق {0}", "All markets": "كل الأسواق", "Bright theme": "المظهر الفاتح", "Dark theme": "المظهر الداكن", "Built-in trading panel: its contents are fixed.": "لوحة التداول المدمجة: محتواها ثابت.", "Buy order ticket": "تذكرة أمر شراء", "Sell order ticket": "تذكرة أمر بيع", "Cash flow detail quote window": "نافذة عرض أسعار التدفق النقدي", "Clear shortcut": "مسح الاختصار", "Click, then press the keys": "انقر ثم اضغط المفاتيح", "Clicking it opens a clear “not connected yet” notice instead of made-up data. Point it at a working action to make it useful, or hide it.": "عند النقر عليه يظهر تنبيه واضح «غير متصل بعد» بدلاً من بيانات مختلقة. اربطه بإجراء يعمل ليصبح مفيداً، أو أخفِه.", "Close (Esc)": "إغلاق (Esc)", "Close Menu Studio": "إغلاق استوديو القوائم", "Close all windows": "إغلاق كل النوافذ", "DELETE": "حذف", "DELETE MENU": "حذف القائمة", "DELETE SECTION": "حذف القسم", "DISCARD": "تجاهل", "Delete profile": "حذف الملف", "Depth by order window": "نافذة العمق حسب الأوامر", "Depth by price window": "نافذة العمق حسب السعر", "Detail quote window": "نافذة عرض السعر التفصيلي", "Time and Sales window": "نافذة سجل الصفقات", "Describe the menu you want": "صف القائمة التي تريدها", "Describe the menu you want, in English or Arabic… e.g. “Create a Research menu with News, Corporate actions and Scanner”": "صف القائمة التي تريدها بالعربية أو الإنجليزية… مثال: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات والماسح»", "Design your own main menu and sub menus · saved for you on this computer · the menu bar above updates live": "صمّم قائمتك الرئيسية وقوائمك الفرعية · تُحفظ لك على هذا الجهاز · شريط القوائم في الأعلى يتحدث مباشرة", "EXPORT .JSON": "تصدير JSON.", "IMPORT .JSON": "استيراد JSON.", "Edit this menu's name": "تعديل اسم هذه القائمة", "Empty section · drop an item here or add one": "قسم فارغ · أسقط عنصراً هنا أو أضف عنصراً", "Export your menu as a .json file to keep a backup or give it to a colleague. Importing replaces your current menu; Undo brings it back.": "صدّر قائمتك كملف ‎.json‎ للاحتفاظ بنسخة احتياطية أو مشاركتها مع زميل. الاستيراد يستبدل قائمتك الحالية، ويمكن استعادتها بالتراجع.", "Export… XLSX · CSV · JSON · PDF": "تصدير… XLSX · CSV · JSON · PDF", "Focus mode": "وضع التركيز", "Full Smart Ticker menu": "قائمة Smart Ticker الكاملة", "Go back to the Smart Ticker default menu": "العودة إلى القائمة الافتراضية", "Grid view": "عرض الجدول", "HIDE": "إخفاء", "HIDE FROM MENU BAR": "إخفاء من شريط القوائم", "HIDE FROM MY MENU": "إخفاء من قائمتي", "HIDE SECTION": "إخفاء القسم", "SHOW": "إظهار", "SHOW ON MENU BAR": "إظهار في شريط القوائم", "SHOW SECTION": "إظهار القسم", "Heat map view": "عرض الخريطة الحرارية", "Hide everything not connected yet": "إخفاء كل ما هو غير متصل بعد", "Hide from the menu": "إخفاء من القائمة", "Hide from the menu bar": "إخفاء من شريط القوائم", "Show in the menu": "إظهار في القائمة", "Show on the menu bar": "إظهار في شريط القوائم", "Hide or show this section": "إخفاء أو إظهار هذا القسم", "Highlight rules": "قواعد التمييز", "Interface": "الواجهة", "KEYBOARD SHORTCUT": "اختصار لوحة المفاتيح", "Keyboard shortcut": "اختصار لوحة المفاتيح", "Large (L)": "كبير (L)", "Medium (M)": "متوسط (M)", "Small (S)": "صغير (S)", "Live from Excel workbook…": "مباشر من ملف Excel…", "MENU": "قائمة", "MENU BAR": "شريط القوائم", "MENU ITEM": "عنصر قائمة", "MENU · BUILT-IN TRADING PANEL": "قائمة · لوحة التداول المدمجة", "MY MENU PROFILES": "ملفات قوائمي", "Market Watch columns": "أعمدة مراقبة السوق", "Market Watch layouts": "تخطيطات مراقبة السوق", "Market Watch look & space": "مظهر ومساحة مراقبة السوق", "Market, Trade, Quote, Tools and Settings with working items": "السوق والتداول والأسعار والأدوات والإعدادات مع العناصر العاملة فقط", "Menu Studio": "استوديو القوائم", "Menu Studio…": "استوديو القوائم…", "Menu Studio: design your own menus (Ctrl+Shift+M)": "استوديو القوائم: صمّم قوائمك بنفسك (Ctrl+Shift+M)", "Menu reset to the Smart Ticker default": "أُعيدت القائمة إلى الوضع الافتراضي", "Minimal": "مختصرة", "Move left": "تحريك لليسار", "Move right": "تحريك لليمين", "Move section down": "تحريك القسم لأسفل", "Move section up": "تحريك القسم لأعلى", "NAME · ARABIC": "الاسم · بالعربية", "NAME · ENGLISH": "الاسم · بالإنجليزية", "NOT CONNECTED YET": "غير متصل بعد", "Name in Arabic": "الاسم بالعربية", "Name in English": "الاسم بالإنجليزية", "New menu": "قائمة جديدة", "New section": "قسم جديد", "New item": "عنصر جديد", "New sub item": "عنصر فرعي جديد", "No saved profiles yet. Save your current menu to switch between set-ups in one click.": "لا توجد ملفات محفوظة بعد. احفظ قائمتك الحالية لتتنقل بين الإعدادات بنقرة واحدة.", "Not connected yet": "غير متصل بعد", "Open a web link": "فتح رابط ويب", "PRESS KEYS…": "اضغط المفاتيح…", "PROFILES & TEMPLATES": "الملفات والقوالب", "PROPOSAL · Offline assistant": "المقترح · المساعد دون اتصال", "PROPOSAL": "المقترح", "Profile name": "اسم الملف", "Profile name, e.g. Morning session": "اسم الملف، مثل: جلسة الصباح", "Put it in the sub-menu of the item above": "ضعه في القائمة الفرعية للعنصر الذي فوقه", "SECTION": "قسم", "SHARE OR BACK UP": "مشاركة أو نسخ احتياطي", "START FROM A TEMPLATE": "ابدأ من قالب", "Show My Watch": "عرض قائمتي", "Show all symbols": "عرض كل الرموز", "THINKING…": "جارٍ التفكير…", "Take it out of the sub-menu": "إخراجه من القائمة الفرعية", "This function is not connected to a data source in this version of Smart Ticker, so nothing is shown rather than made-up numbers. It will work once its DirectFN feed is linked. You can hide it, or point the menu item at something that works, in Menu Studio.": "هذه الوظيفة غير مربوطة بمصدر بيانات في هذا الإصدار من Smart Ticker، لذلك لا يُعرض شيء بدلاً من أرقام مختلقة. ستعمل عند ربط خدمة بيانات DirectFN الخاصة بها. يمكنك إخفاؤها، أو ربط عنصر القائمة بوظيفة تعمل، من استوديو القوائم.", "This is the built-in trading panel (BUY / SELL, account figures, live/paper mode and {0}+ order functions). You can rename it, give it an Alt letter, move it on the menu bar or hide it. Its contents stay fixed so order entry always works the same way.": "هذه لوحة التداول المدمجة (شراء / بيع، أرقام الحساب، الوضع الحقيقي/التجريبي وأكثر من {0} وظيفة للأوامر). يمكنك إعادة تسميتها أو تحديد حرف Alt لها أو نقلها في شريط القوائم أو إخفاؤها. يبقى محتواها ثابتاً لتعمل عملية إدخال الأوامر دائماً بالطريقة نفسها.", "Theoretical auctions": "المزادات النظرية", "Trading layout (restore windows)": "تخطيط التداول (استعادة النوافذ)", "Try it": "جرّبه", "View size L": "حجم العرض L", "View size M": "حجم العرض M", "View size S": "حجم العرض S", "WHAT IT DOES": "ماذا يفعل", "WORKING": "يعمل", "Working": "يعمل", "Watch lists": "قوائم المراقبة", "Working only": "العاملة فقط", "click a row to edit · drag rows between sections and onto menus at the left": "انقر على سطر لتعديله · اسحب الأسطر بين الأقسام أو إلى القوائم في الجانب", "drag to reorder": "اسحب لإعادة الترتيب", "e.g. Ctrl+Shift+S": "مثال: Ctrl+Shift+S", "{0} change applied to your menu": "تم تطبيق {0} تغيير على قائمتك", "{0} menu items are marked “not connected” · they show a ○ in the menus.": "{0} عنصراً معلّمة «غير متصل» · تظهر بعلامة ○ في القوائم.", "{0} menus · {1} items · {2} working · {3} not connected": "{0} قوائم · {1} عنصر · {2} يعمل · {3} غير متصل", "← OUT OF SUB-MENU": "← خارج القائمة الفرعية", "→ INTO SUB-MENU": "→ إلى قائمة فرعية", "↶ UNDO": "↶ تراجع", "↷ REDO": "↷ إعادة", "⌨ RECORD": "⌨ تسجيل", "▶ TRY IT": "▶ جرّبه", "○ NOT CONNECTED": "○ غير متصل", "○ NOT CONNECTED YET": "○ غير متصل بعد", "● WORKING": "● يعمل", "✎ MENU STUDIO": "✎ استوديو القوائم", "✎ OPEN MENU STUDIO": "✎ فتح استوديو القوائم", "✦ AI MENU BUILDER": "✦ منشئ القوائم بالذكاء الاصطناعي", "RESET TO DEFAULT": "إعادة الضبط إلى الافتراضي", "SAVE CURRENT": "حفظ الحالي", "APPLY": "تطبيق", "Account": "الحساب", "Orders": "الأوامر", "Order list": "قائمة الأوامر", "Executed trades": "الصفقات المنفذة", "Buying power": "القوة الشرائية", "Hidden from your menu · Menu Studio can show it again": "أُخفي من قائمتك · يمكن إظهاره من استوديو القوائم", "Right-click menu": "قائمة الزر الأيمن", "Deleted · Undo is in Menu Studio (Ctrl+Z there)": "تم الحذف · التراجع متاح في استوديو القوائم", "Menu layout imported": "تم استيراد تخطيط القوائم", "That file is not a Smart Ticker menu layout": "هذا الملف ليس تخطيط قوائم لـ Smart Ticker", "This item has no web link yet. Add one in Menu Studio.": "لا يوجد رابط لهذا العنصر بعد. أضفه من استوديو القوائم.", "WEB LINK": "رابط الويب", "Web link": "رابط ويب", "Menu Studio · design your own menus": "استوديو القوائم", "Screens": "الشاشات", "Windows": "النوافذ", "Markets": "الأسواق", "Excel & export": "Excel والتصدير", "Display": "العرض", "Not connected": "غير متصل", "Customize Market Watch": "تخصيص مراقبة السوق", "Print": "طباعة", "The offline assistant did not understand that. Try: “Create a Research menu with News, Corporate actions and Scanner”, “Hide everything not connected”, “Move Reports to Market”, “Give Scanner the shortcut Ctrl+Shift+S”, “Put Tools first”.": "لم يفهم المساعد دون اتصال الطلب. جرّب: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات»، «Hide everything not connected»، «Move Reports to Market»، «Give Scanner the shortcut Ctrl+Shift+S»، «Put Tools first». (يفهم Claude أي صياغة عند توفره.)", "Theme": "المظهر", "Row density": "كثافة الصفوف", "Research": "الأبحاث", "Technical indicators": "المؤشرات الفنية", "ƒx formulas": "معادلات ƒx", "daily bars, SAMPLE history ending {0}-Oct-{1}": "شموع يومية، بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "1-minute bars, prototype feed": "شموع دقيقة، بيانات النموذج الأولي", "Write once in PRO Script or build visually": "اكتب مرة واحدة بلغة PRO Script أو ابنِ مرئياً", "live preview and backtest on {0}": "معاينة مباشرة واختبار تاريخي على {0}", "translate to {0} platforms": "ترجمة إلى {0} منصات", "Runs on {0}": "يعمل على {0}", "TDWL as you type": "تداول أثناء الكتابة", "Daily bars": "شموع يومية", "SAMPLE history ending {0}-Oct-{1}": "بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "Stress test ALRAJHI −{0}%": "اختبار ضغط الراجحي −{0}%", "Stress test BJAZ −{0}%": "اختبار ضغط الجزيرة −{0}%", "Stress test SNB −{0}%": "اختبار ضغط الأهلي −{0}%", "Stress test MAADEN −{0}%": "اختبار ضغط معادن −{0}%", "Stress test ALINMA −{0}%": "اختبار ضغط الإنماء −{0}%", "Stress test TADAWUL GROUP −{0}%": "اختبار ضغط مجموعة تداول −{0}%", "Stress test ASTRA INDUSTRIAL −{0}%": "اختبار ضغط أسترا الصناعية −{0}%", "Stress test MEPCO −{0}%": "اختبار ضغط ميبكو −{0}%", "Market Time & Sales": "سجل صفقات السوق", "US Market": "السوق الأمريكية", "{0} bought at the offer · {1} sold at the bid": "{0} شراء عند العرض · {1} بيع عند الطلب", "{0} advancing · {1} declining": "{0} مرتفعة · {1} منخفضة", "Advancing, declining and unchanged symbols": "الرموز المرتفعة والمنخفضة والثابتة", "Breadth": "اتساع السوق", "Breadth (advancing / declining)": "اتساع السوق (مرتفعة / منخفضة)", "Cards": "بطاقات", "Cards (clear, two lines)": "بطاقات (واضحة، سطران)", "Cash flow (net cash, cash map)": "التدفق النقدي (صافي السيولة، خريطة السيولة)", "Cash map = value bought at the offer as % of turnover · net cash = cash in minus cash out, as % of turnover": "خريطة السيولة = قيمة الشراء عند العرض كنسبة من القيمة · صافي السيولة = السيولة الداخلة ناقص الخارجة كنسبة من القيمة", "Charts & scans": "الرسوم والمسح", "Choose what the panel shows": "اختر ما تعرضه اللوحة", "Classic PRO 12 (full)": "PRO 12 الكلاسيكية (كاملة)", "Compact line": "سطر مختصر", "Compact line (one row)": "سطر مختصر (صف واحد)", "Customize Market Watch…": "تخصيص مراقبة السوق…", "Hide TASI panel": "إخفاء لوحة تاسي", "Hide the TASI panel (View › TASI index panel, or Alt+I, shows it again)": "إخفاء لوحة تاسي (العرض › لوحة مؤشر تاسي، أو Alt+I، لإظهارها مجدداً)", "Highlight rules…": "قواعد التمييز…", "Lists & rules": "القوائم والقواعد", "Live market": "السوق المباشر", "Main market index": "مؤشر السوق الرئيسية", "Map {0}": "الخريطة {0}", "Market analysis": "تحليل السوق", "Menu reset to the simple Smart Ticker default": "تمت إعادة القائمة إلى الوضع البسيط الافتراضي لـ Smart Ticker", "NOMUC index": "مؤشر نمو", "NOMUC · Snapshot {0}-Oct-{1} {2}": "NOMUC · لقطة {0}-أكتوبر-{1} {2}", "TASI · Snapshot {0}-Oct-{1} {2}": "TASI · لقطة {0}-أكتوبر-{1} {2}", "Nomu-Parallel index": "مؤشر نمو الموازي", "Prev close {0}": "الإغلاق السابق {0}", "Remove TASI line": "إزالة سطر تاسي", "Remove this line too (View › TASI index panel shows the panel again)": "إزالة هذا السطر أيضاً (العرض › لوحة مؤشر تاسي يعيد اللوحة)", "Saved layouts…": "التخطيطات المحفوظة…", "Screen": "الشاشة", "Show / hide TASI index panel": "إظهار / إخفاء لوحة مؤشر تاسي", "Show / hide the TASI index panel (Alt+I)": "إظهار / إخفاء لوحة مؤشر تاسي (Alt+I)", "Show the TASI index panel (Alt+I)": "إظهار لوحة مؤشر تاسي (Alt+I)", "Simple (default)": "بسيطة (افتراضية)", "Six clear menus: Market, Trade, Quote, Analyze, Tools, View · only working items": "ست قوائم واضحة: السوق، تداول، الأسعار، تحليل، الأدوات، العرض · العناصر العاملة فقط", "Slim TASI line when the panel is hidden": "سطر تاسي رفيع عند إخفاء اللوحة", "Snapshot {0}-Oct-{1} {2} · whole market": "لقطة {0}-أكتوبر-{1} {2} · السوق كاملة", "TASI index": "مؤشر تاسي", "TASI index panel": "لوحة مؤشر تاسي", "TASI line removed · View › TASI index panel shows the panel again": "تمت إزالة سطر تاسي · العرض › لوحة مؤشر تاسي لإظهار اللوحة", "TASI panel hidden · View › TASI index panel (Alt+I) shows it again": "تم إخفاء لوحة تاسي · العرض › لوحة مؤشر تاسي (Alt+I) لإظهارها", "TASI panel settings": "إعدادات لوحة تاسي", "The full PRO 12 style menu, including items not connected yet": "قائمة PRO 12 الكاملة، بما فيها العناصر غير المتصلة بعد", "Trading layout": "تخطيط التداول", "Turnover {0} SAR · volume {1} · trades {2}": "القيمة {0} ريال · الكمية {1} · الصفقات {2}", "Turnover, volume, trades": "القيمة، الكمية، الصفقات", "Watch lists…": "قوائم المراقبة…", "YTD {0}": "منذ بداية العام {0}", "✦ AI market summary": "✦ ملخص السوق بالذكاء الاصطناعي", "Pro Scanner": "الماسح المتقدم", "(nothing yet)": "(لا شيء بعد)", "1 · Sign in": "1 · تسجيل الدخول", "2 · Real-time data": "2 · البيانات اللحظية", "3 · Backlog (history)": "3 · البيانات التاريخية", "Authentication": "المصادقة", "Authentication path": "مسار المصادقة", "Authentication · real-time data · backlog (history) — live prices for every screen": "المصادقة · البيانات اللحظية · البيانات التاريخية — أسعار مباشرة لكل الشاشات", "Backlog data": "البيانات التاريخية", "Backlog path": "مسار البيانات التاريخية", "Backlog query": "استعلام البيانات التاريخية", "Backlog query · {symbol} {exchange} {token}": "استعلام البيانات التاريخية · {symbol} {exchange} {token}", "Basic header": "ترويسة Basic", "Close DFN API": "إغلاق واجهة DFN", "Connect first": "اتصل أولاً", "Copy raw response (token masked)": "نسخ الاستجابة الخام (الرمز المميز مخفي)", "Custom list": "قائمة مخصصة", "Custom symbols": "رموز مخصصة", "DFN CLIENT API": "واجهة DFN البرمجية للعملاء", "DFN Client API": "واجهة DFN البرمجية", "DFN Client API (live data)": "واجهة DFN البرمجية (بيانات مباشرة)", "DFN Client API: connect live data": "واجهة DFN البرمجية: ربط البيانات المباشرة", "DFN Client API…": "واجهة DFN البرمجية…", "Diagnostics": "التشخيص", "Endpoints": "نقاط الاتصال", "Fields not used": "حقول غير مستخدمة", "Fields used": "الحقول المستخدمة", "Form fields": "حقول نموذج", "History is loaded per symbol and kept for Pro Chart and the scanner.": "تُحمَّل البيانات التاريخية لكل رمز وتُحفظ للرسم البياني المتقدم والماسح.", "JSON body": "محتوى JSON", "Last request": "آخر طلب", "Last update": "آخر تحديث", "Live data & export": "البيانات المباشرة والتصدير", "Load history for {0}": "تحميل البيانات التاريخية لـ {0}", "Login field name": "اسم حقل الدخول", "Login name": "اسم الدخول", "Market Watch symbols": "رموز مراقبة السوق", "Password field name": "اسم حقل كلمة المرور", "Password": "كلمة المرور", "Prices from the API replace the sample data in Market Watch, TASI panel, windows, Pro Scanner, Portfolio and Reports — the same way as the Excel link.": "تحل أسعار الواجهة البرمجية محل بيانات العينة في مراقبة السوق ولوحة تاسي والنوافذ والماسح الاحترافي والمحفظة والتقارير — بالطريقة نفسها لربط Excel.", "Real-time data": "البيانات اللحظية", "Real-time method": "طريقة الطلب اللحظي", "Real-time path": "مسار البيانات اللحظية", "Real-time query": "الاستعلام اللحظي", "Real-time query · {symbols} {exchange} {token}": "الاستعلام اللحظي · {symbols} {exchange} {token}", "Remember the login name on this computer (the password is never saved)": "تذكّر اسم الدخول على هذا الجهاز (لا تُحفظ كلمة المرور أبداً)", "Request format": "صيغة الطلب", "Requested": "المطلوبة", "Requests": "الطلبات", "Server": "الخادم", "Sign-in sends": "يرسل تسجيل الدخول", "Symbols received": "الرموز المستلمة", "Token header": "ترويسة الرمز المميز", "Token prefix": "بادئة الرمز المميز", "Update every": "التحديث كل", "The password goes only to https://dfnclient-api.directfn.sa/auth. The session token is kept in memory and is lost when the app closes.": "تُرسل كلمة المرور فقط إلى https://dfnclient-api.directfn.sa/auth. يُحفظ رمز الجلسة في الذاكرة ويُفقد عند إغلاق التطبيق.", "adjust to the DirectFN API specification": "عدّلها حسب مواصفات واجهة DirectFN", "↺ Reset to defaults": "↺ استعادة الإعدادات الافتراضية", "○ Not connected": "○ غير متصل", "○ Type the login name and password first": "○ اكتب اسم الدخول وكلمة المرور أولاً", "↻ Refresh now": "↻ تحديث الآن", "Disconnect": "قطع الاتصال", "MARKET": "السوق", "Saudi · TDWL {0}": "السعودية · TDWL {0}", "US · USD {0}": "أمريكا · دولار {0}", "Saudi market · TDWL": "السوق السعودية · TDWL", "US market · USD": "السوق الأمريكية · دولار", "Saudi + US": "السعودية + أمريكا", "○ NO LIVE FEED": "○ لا توجد بيانات مباشرة", "● DFN API": "● واجهة DFN", "● EXCEL FEED": "● بيانات Excel", "❚❚ PAUSED · DFN API": "❚❚ متوقف · واجهة DFN", "❚❚ PAUSED · EXCEL FEED": "❚❚ متوقف · بيانات Excel", "Value USD": "القيمة دولار", "Market Time & Sales shows real trades only. Connect the DFN Client API (Tools › DFN Client API…) or link your PRO 12 Excel workbook (Tools › Live from Excel workbook…) to start.": "يعرض سجل صفقات السوق الصفقات الحقيقية فقط. اربط واجهة DFN البرمجية (الأدوات › واجهة DFN البرمجية…) أو مصنف Excel من PRO 12 (الأدوات › بيانات مباشرة من مصنف Excel…) للبدء.", "No US trades yet — add US symbols to the DFN Client API list or to your Excel workbook. Prints appear as their volume changes.": "لا توجد صفقات أمريكية بعد — أضف رموزاً أمريكية إلى قائمة واجهة DFN أو إلى مصنف Excel. تظهر الصفقات عند تغير كمياتها.", "Waiting for the first trades — a print appears each time a symbol's volume changes between two updates.": "بانتظار أولى الصفقات — تظهر صفقة كلما تغيرت كمية الرمز بين تحديثين.", "No live feed connected · real trades only, nothing is simulated.": "لا يوجد اتصال ببيانات مباشرة · صفقات حقيقية فقط، دون أي محاكاة.", "From the DFN Client API: each print is the volume added between two updates, at the new last price.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From the DFN Client API: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Prints derived from DFN Client API updates": "صفقات مستخلصة من تحديثات واجهة DFN", "Prints derived from Excel feed updates": "صفقات مستخلصة من تحديثات بيانات Excel", "LIVE DEPTH FROM YOUR FEED · {0} LEVELS": "عمق مباشر من بياناتك · {0} مستويات", "Also request US market symbols": "طلب رموز السوق الأمريكية أيضاً", "US symbols (IBM.NYSE for another exchange)": "الرموز الأمريكية (IBM.NYSE لسوق آخر)", "US exchange code": "رمز السوق الأمريكية", "No live trades to export yet": "لا توجد صفقات مباشرة للتصدير بعد", "Save the login name and password on this computer (encrypted by Windows) and connect automatically": "حفظ اسم الدخول وكلمة المرور على هذا الجهاز (مشفرة بواسطة ويندوز) والاتصال تلقائياً", "No saved sign-in on this computer yet.": "لا يوجد تسجيل دخول محفوظ على هذا الجهاز بعد.", "Forget saved sign-in": "حذف تسجيل الدخول المحفوظ", "Time and Sales shows every trade from the DFN Client API. Connect to see live trades for {0}.": "يعرض سجل الصفقات كل صفقة من واجهة DFN البرمجية. اتصل لعرض الصفقات المباشرة للرمز {0}.", "Offline sample: {0} Saudi Investment Bank (enter {1} in the title bar).": "عينة بدون اتصال: {0} البنك السعودي للاستثمار (أدخل {1} في شريط العنوان).", "Connect DFN Client API": "الاتصال بواجهة DFN البرمجية", "Signed in to the DFN Client API. Opening the real-time stream for {0}…": "تم تسجيل الدخول إلى واجهة DFN البرمجية. جارٍ فتح البث المباشر للرمز {0}…", "Live from the DFN Client API. Waiting for the next trade in {0} — every new trade appears here as it happens.": "مباشر من واجهة DFN البرمجية. بانتظار الصفقة التالية للرمز {0} — تظهر كل صفقة جديدة هنا لحظة تنفيذها.", "Live from the DFN Client API. The Saudi market is closed now (trading Sunday to Thursday, {0} to {1} Riyadh time). Trades in {2} appear here when the market opens.": "مباشر من واجهة DFN البرمجية. السوق السعودية مغلقة الآن (التداول من الأحد إلى الخميس، {0} إلى {1} بتوقيت الرياض). تظهر صفقات الرمز {2} هنا عند افتتاح السوق.", "Connected since {0} · trades made before you connected are not sent by the live stream.": "متصل منذ {0} · الصفقات المنفذة قبل اتصالك لا يرسلها البث المباشر.", "Live trades from the DFN Client API · since {0} · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · منذ {0} · * متوسط السعر المرجح للصفقات المعروضة", "Live trades from the DFN Client API · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · * متوسط السعر المرجح للصفقات المعروضة", "LIVE BEST LEVEL · FULL DEPTH BY PRICE IS LOADING FROM THE DFN CLIENT API": "أفضل مستوى مباشر · جارٍ تحميل العمق الكامل حسب السعر من واجهة DFN البرمجية", "Waiting for depth by order for {0} from the DFN Client API.": "بانتظار العمق حسب الأوامر للرمز {0} من واجهة DFN البرمجية.", "Real trades from the DFN Client API stream.": "صفقات حقيقية من بث واجهة DFN البرمجية.", "Real trades from the DFN Client API stream · * US values converted to SAR at {0}.": "صفقات حقيقية من بث واجهة DFN البرمجية · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Waiting for the next trade from the DFN Client API stream.": "بانتظار الصفقة التالية من بث واجهة DFN البرمجية.", "{0} of {1} trades shown": "عرض {0} من {1} صفقة", "Waiting for quote data for {0} from the DFN Client API.": "بانتظار بيانات السعر للرمز {0} من واجهة DFN البرمجية.", "Waiting for data": "بانتظار البيانات"};
    let I = window.__stsI18n;
    if (I) {
      Object.assign(I.D, DICT);
      if (I.comps.indexOf(me) < 0) { I.comps.push(me); }
      if (I.lang === 'ar') { I.later(); }
      return;
    }
    I = window.__stsI18n = { D: DICT, lang: 'en', comps: [me] };
    try { if (window.localStorage.getItem('sts.lang') === 'ar') { I.lang = 'ar'; } } catch (err) { /* storage blocked */ }
    const NUM = /(?<![A-Za-z0-9.])[-+−]?\d(?:[\d,.:\/]*\d)?(?:%|[KMB](?![A-Za-z]))?(?![A-Za-z0-9])/g;
    const AR = /[؀-ۿ]/;
    const LRI = '⁦'; const PDI = '⁩';
    const MON = { Jan: 'يناير', Feb: 'فبراير', Mar: 'مارس', Apr: 'أبريل', May: 'مايو', Jun: 'يونيو', Jul: 'يوليو', Aug: 'أغسطس', Sep: 'سبتمبر', Oct: 'أكتوبر', Nov: 'نوفمبر', Dec: 'ديسمبر' };
    const mon = (x) => x.replace(/(\d{1,2})-(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-(\d{4})/g, (q, d, mo, y) => d + '-' + MON[mo] + '-' + y).replace(/\b(daily|weekly|monthly)\b/g, (q) => ({ daily: 'يومي', weekly: 'أسبوعي', monthly: 'شهري' })[q]);
    const tr = (s) => {
      const t = s.trim();
      if (!t || !/[A-Za-z]/.test(t)) { return null; }
      let r = I.D[t];
      if (r == null) {
        const nums = [];
        const k = t.replace(NUM, (m) => { nums.push(m); return '{' + (nums.length - 1) + '}'; });
        if (nums.length) { r = I.D[k]; if (r != null) { r = r.replace(/\{(\d+)\}/g, (_, i) => nums[+i]); } }
      }
      if (r == null) {
        const am = t.match(/^(.*?)(\s*[\u25BE\u25B2\u25BC\u25B8\u203A]+)$/);
        if (am && am[1]) { const b = tr(am[1]); if (b != null) { r = b.trim() + am[2]; } }
      }
      if (r == null && t.indexOf(' \u00B7 ') > 0) {
        let hit = false;
        const parts = t.split(' \u00B7 ').map((x) => { const y = tr(x); if (y != null) { hit = true; return y.trim(); } const z = mon(x); if (z !== x) { hit = true; } return z; });
        if (hit) { r = parts.join(' \u00B7 '); }
      }
      if (r == null && t.indexOf(' \u203A ') > 0) {
        let hit = false;
        const parts = t.split(' \u203A ').map((x) => { const y = tr(x); if (y != null) { hit = true; return y.trim(); } return x; });
        if (hit) { r = parts.join(' \u203A '); }
      }
      if (r == null) { const z = mon(t); if (z !== t && !/[a-z]{3,}/.test(z)) { r = z; } }
      return r == null ? null : s.replace(t, () => r);
    };
    // Latin / numeric runs inside RTL text are wrapped in invisible LTR isolates so "-0.92%" or "10:59 AM" keep their order.
    const iso = (s) => {
      if (AR.test(s) || s.indexOf(LRI) >= 0 || !/[A-Za-z0-9<>=]/.test(s)) { return s; }
      const t = s.trim();
      return s.replace(t, () => LRI + t + PDI);
    };
    const SKIP = 'script,style,textarea,input,svg,[data-noi18n],[style*="white-space: pre;"],[style*="font-family: var(--mono)"]';
    const doText = (n) => {
      const p = n.parentElement;
      if (!p || p.closest(SKIP)) { return; }
      const v = n.nodeValue;
      if (n.__ar !== undefined && v === n.__ar) { return; }
      const t = tr(v);
      const r = iso(t == null ? v : t);
      if (r !== v) { n.__en = v; n.__ar = r; n.nodeValue = r; }
    };
    const ATTRS = ['title', 'placeholder', 'aria-label', 'label'];
    const doEl = (el) => {
      if (!el.getAttribute || el.closest('[data-noi18n]')) { return; }
      const j = el.getAttribute('data-i18n-join');
      if (j != null) { const jr = tr(j); if (jr != null) { if (el.getAttribute('data-i18n-ar') !== jr) { el.setAttribute('data-i18n-ar', jr); } } else if (el.hasAttribute('data-i18n-ar')) { el.removeAttribute('data-i18n-ar'); } }
      ATTRS.forEach((a) => {
        const v = el.getAttribute(a);
        if (v == null) { return; }
        el.__arA = el.__arA || {}; el.__enA = el.__enA || {};
        if (el.__arA[a] === v) { return; }
        const r = tr(v);
        if (r != null && r !== v) { el.__enA[a] = v; el.__arA[a] = r; el.setAttribute(a, r); }
      });
    };
    const walk = (root) => {
      if (!root) { return; }
      if (root.nodeType === 3) { doText(root); return; }
      if (root.nodeType !== 1) { return; }
      const tw = document.createTreeWalker(root, 5);
      let n = root;
      while (n) { if (n.nodeType === 3) { doText(n); } else { doEl(n); } n = tw.nextNode(); }
    };
    const restore = (root) => {
      const tw = document.createTreeWalker(root || document.body, 5);
      let n = tw.nextNode();
      while (n) {
        if (n.nodeType === 3) { if (n.__en !== undefined && n.nodeValue === n.__ar) { n.nodeValue = n.__en; } delete n.__en; delete n.__ar; }
        else if (n.__enA) { Object.keys(n.__enA).forEach((a) => { if (n.getAttribute(a) === n.__arA[a]) { n.setAttribute(a, n.__enA[a]); } }); delete n.__enA; delete n.__arA; }
        n = tw.nextNode();
      }
    };
    const css = document.createElement('style');
    css.setAttribute('data-sts-i18n', '1');
    css.textContent = [
      "html[dir=rtl] .t-bright{--sans:'IBM Plex Sans','IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif;--num:'IBM Plex Sans','IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif}",
      "html[dir=rtl] .t-dark{--sans:'IBM Plex Sans Condensed','IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif;--num:'IBM Plex Mono','IBM Plex Sans Arabic',Consolas,monospace}",
      "html[dir=rtl] body{font-family:'IBM Plex Sans','IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif}",
      'html[dir=rtl] svg,html[dir=rtl] canvas{direction:ltr}',
      'html[dir=rtl] [style*="position: absolute"][style*=" left: 0;"]{left:auto!important;right:0}',
      'html[dir=rtl] [data-ltr],html[dir=rtl] [style*="background: var(--edbg)"],html[dir=rtl] textarea[spellcheck="false"]{direction:ltr}',
      'html[dir=rtl] [data-i18n-ar]>*{display:none!important}',
      'html[dir=rtl] [data-i18n-ar]::after{content:attr(data-i18n-ar)}',
      'html[dir=rtl] [style*="letter-spacing"]{letter-spacing:0!important}'
    ].join('\n');
    const font = document.createElement('link');
    font.rel = 'stylesheet';
    font.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap';
    const applyDir = () => {
      const h = document.documentElement;
      h.setAttribute('lang', I.lang);
      h.setAttribute('dir', I.lang === 'ar' ? 'rtl' : 'ltr');
      if (I.lang === 'ar') {
        if (!css.isConnected) { (document.head || h).appendChild(css); }
        if (!font.isConnected) { (document.head || h).appendChild(font); }
      }
    };
    const mo = new MutationObserver((ms) => {
      if (I.lang !== 'ar') { return; }
      ms.forEach((m) => {
        if (m.type === 'characterData') { doText(m.target); }
        else if (m.type === 'attributes') { doEl(m.target); }
        else { m.addedNodes.forEach(walk); }
      });
    });
    I.tr = tr;
    I.later = () => { setTimeout(() => { if (I.lang === 'ar') { walk(document.body); } }, 0); };
    I.set = (lang, fromOther) => {
      lang = lang === 'ar' ? 'ar' : 'en';
      if (lang === I.lang) { return; }
      I.lang = lang;
      if (!fromOther) { try { window.localStorage.setItem('sts.lang', lang); } catch (err) { /* storage blocked */ } }
      applyDir();
      const root = document.getElementById('shell') || document.body;
      if (lang === 'ar') { walk(root); } else { restore(root); }
      const active = window.PRO13 && window.PRO13.active ? window.PRO13.active() : null;
      if (active && active.setState) { try { active.setState({}); } catch (err) { /* ignore */ } }
      try { window.dispatchEvent(new CustomEvent('sts-lang', { detail: lang })); } catch (err) { /* ignore */ }
    };
    try { window.addEventListener('storage', (e) => { if (e.key === 'sts.lang') { I.set(e.newValue, true); } }); } catch (err) { /* ignore */ }
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['data-i18n-join']) });
    applyDir();
    if (I.lang === 'ar') { I.later(); }
  }

  __i18nVals() {
    const I = window.__stsI18n;
    const ar = !!I && I.lang === 'ar';
    const mk = (code, label, tip) => {
      const on = (code === 'ar') === ar;
      return {
        label: label, tip: tip, on: on,
        bg: on ? 'var(--acc, #FFB020)' : 'transparent',
        ink: on ? 'var(--onacc, #000000)' : 'var(--ink2, #BDBDBD)',
        font: code === 'ar' ? "'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif" : 'inherit',
        pick: () => { if (window.__stsI18n) { window.__stsI18n.set(code); } }
      };
    };
    return { i18nLangs: [mk('en', 'EN', 'English'), mk('ar', 'عربي', 'العربية')], i18nAr: ar };
  }

  __i18nPrompt(p) {
    const I = window.__stsI18n;
    if (!I || I.lang !== 'ar') { return p; }
    const note = 'LANGUAGE: the user has the app in Arabic. Write every human-readable text value (replies, explanations, names of meals, labels, tips) in clear Modern Standard Arabic. Keep ticker symbols, numbers, JSON keys and any code or formula in English.';
    return Array.isArray(p) ? p.concat([note]) : String(p) + '\n\n' + note;
  }

  renderVals() {
    this.__i18nBoot();
    this.__feedBoot();
    return Object.assign(this.__rv0(), this.__i18nVals(), this.__feedVals());
  }

  __rv0() {
    const v = this.__rvPf();
    const st = this.state || {};
    const set = (p) => this.setState(p);
    this.__pfDark = (st.theme || 'bright') === 'dark';
    const core = this.__pfCore(); const SN = this.sectorNames();
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const sgn = (n, d, suf) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(n, d) + (suf || '');
    const money = (n) => (n < 0 ? '−' : '') + num(n, 0);
    const tone = (n) => (n > 0 ? 'var(--up)' : n < 0 ? 'var(--dn)' : 'var(--ink2)');
    const chipBg = (n) => (n > 0 ? 'rgba(0,160,80,0.12)' : n < 0 ? 'rgba(220,31,38,0.11)' : 'var(--chip)');
    const short = (n) => { const a = Math.abs(n); return (n < 0 ? '−' : '') + (a >= 1e6 ? num(a / 1e6, 2) + 'M' : a >= 1e3 ? num(a / 1e3, 1) + 'K' : num(a, 0)); };
    const PAL = { banks: '#1463FF', mat: '#00A3A3', fin: '#F08A00', cap: '#8B5CF6', cons: '#E0457B', other: '#64748B', cash: '#94A3B8' };

    // tabs that used to live in the right-hand panel now open their own panels
    if (st.tab === 'rebal' || st.tab === 'risk') {
      const which = st.tab;
      setTimeout(() => { this.setState({ tab: this.__pfAiTab || 'insights' }); this.__kShow(which); }, 0);
    } else { this.__pfAiTab = st.tab || 'insights'; }

    // ---- holdings filters ----
    const q = String(st.pq || '').trim().toLowerCase();
    const fs = st.psec || 'all'; const fp = st.ppl || 'all';
    const P0 = this.__kPrefs ? this.__kPrefs({}) : { mode: 'adv' };
    const full = st.pcols ? st.pcols === 'full' : P0.mode !== 'beg';
    const keep = {};
    core.base.forEach((p) => {
      const okQ = !q || (p.sym + ' ' + p.name + ' ' + (SN[p.sector] || '')).toLowerCase().indexOf(q) >= 0;
      const okS = fs === 'all' || p.sector === fs;
      const okP = fp === 'all' || (fp === 'gain' ? p.pnl > 0 : fp === 'loss' ? p.pnl < 0 : fp === 'today' ? p.day_pnl < 0 : true);
      if (okQ && okS && okP) { keep[p.sym] = true; }
    });
    const rowsF = v.rows.filter((r) => keep[r.sym]);
    const secCount = {}; core.base.forEach((p) => { secCount[p.sector] = (secCount[p.sector] || 0) + 1; });
    const secChips = [['all', 'All', core.base.length]].concat(Object.keys(secCount).map((k) => [k, SN[k] || k, secCount[k]])).map((c) => ({ label: c[1], n: String(c[2]), cls: 'k-fc' + (fs === c[0] ? ' on' : ''), dot: PAL[c[0]] || 'transparent', hasDot: c[0] !== 'all', pick: () => set({ psec: c[0] }) }));
    const plChips = [['all', 'Any P&L'], ['gain', 'Gainers'], ['loss', 'Losers'], ['today', 'Down today']].map((c) => ({ label: c[1], cls: 'k-fc' + (fp === c[0] ? ' on' : ''), pick: () => set({ ppl: c[0] }) }));
    const shownV = core.base.filter((p) => keep[p.sym]);
    const totV = shownV.reduce((t, p) => t + p.value, 0); const totP = shownV.reduce((t, p) => t + p.pnl, 0); const totD = shownV.reduce((t, p) => t + p.day_pnl, 0);
    const gridFull = v.gridCols;
    const gridCompact = '200px 76px 72px 66px 64px 96px 120px 96px 72px 90px';

    // ---- KPI tiles ----
    const big = core.base.slice().sort((a, b) => b.weight - a.weight)[0] || { name: '—', weight: 0 };
    const pnlTot = core.eq - core.cost; const prevTot = core.total - core.day;
    const alerts = Number((v.kpis[6] || {}).value || 0);
    const tile = (o) => Object.assign({ ff: /^[−+\d.,%\s]+$/.test(o.value) ? 'var(--num)' : 'var(--sans)', hasDelta: !!o.delta, hasBar: o.bar != null, barW: o.bar != null ? Math.max(0, Math.min(100, o.bar)).toFixed(1) + '%' : '0%', barC: o.barC || 'var(--acc)' }, o, { ic: this.__kIc(o.ic) });
    const tiles = [
      tile({ label: 'Portfolio value', ic: 'pf', value: money(core.total), ink: 'var(--ink)', sub: 'SAR · equities ' + short(core.eq), bar: (core.eq / core.total) * 100, go: () => this.__kShow('alloc') }),
      tile({ label: 'Unrealised P&L', ic: 'chart', value: (pnlTot >= 0 ? '+' : '−') + num(pnlTot, 0), ink: tone(pnlTot), delta: sgn((pnlTot / core.cost) * 100, 2, '%'), dInk: tone(pnlTot), dBg: chipBg(pnlTot), sub: 'on cost ' + short(core.cost), go: () => { set({ pmode: 'unreal' }); this.__kShow('pnl'); } }),
      tile({ label: "Today's P&L", ic: 'spark', value: (core.day >= 0 ? '+' : '−') + num(core.day, 0), ink: tone(core.day), delta: sgn((core.day / prevTot) * 100, 2, '%'), dInk: tone(core.day), dBg: chipBg(core.day), sub: 'vs previous close', go: () => { set({ pmode: 'today' }); this.__kShow('pnl'); } }),
      tile({ label: 'Cash', ic: 'cash', value: money(core.cash), ink: 'var(--ink)', sub: num((core.cash / core.total) * 100, 1) + '% of portfolio', bar: (core.cash / core.total) * 100, barC: '#94A3B8', go: () => this.__kShow('rebal') }),
      tile({ label: 'Holdings', ic: 'list', value: String(core.base.length), ink: 'var(--ink)', sub: Object.keys(secCount).length + ' sectors', go: () => this.__kShow('hold') }),
      tile({ label: 'Largest position', ic: 'target', value: big.name, ink: big.weight > 20 ? 'var(--dn)' : 'var(--ink)', sub: num(big.weight, 1) + '% · cap 20%', bar: (big.weight / 25) * 100, barC: big.weight > 20 ? 'var(--dn)' : 'var(--acc)', go: () => this.__kShow('map') }),
      tile({ label: 'AI alerts', ic: 'ai', value: String(alerts), ink: 'var(--ai)', sub: 'need attention', go: () => { set({ tab: 'insights' }); this.__kShow('ai'); } })
    ];

    // ---- sector donut ----
    const bySec = {}; core.base.forEach((p) => { bySec[p.sector] = (bySec[p.sector] || 0) + p.value; });
    const segs = Object.keys(bySec).map((k) => ({ k: k, v: bySec[k], p: (bySec[k] / core.total) * 100, c: PAL[k] || '#64748B', label: SN[k] || k })).sort((a, b) => b.v - a.v)
      .concat([{ k: 'cash', v: core.cash, p: (core.cash / core.total) * 100, c: PAL.cash, label: 'Cash' }]);
    const donut = this.__pfDonut(segs, short(core.total), 'SAR total');
    const legend = segs.map((s) => ({ label: s.label, c: s.c, pct: num(s.p, 1) + '%', val: short(s.v), over: s.k !== 'cash' && s.p > 40, warn: s.k !== 'cash' && s.p > 40 ? '▲ above 40% cap' : '', pick: () => { if (s.k !== 'cash') { set({ psec: s.k }); this.__kShow('hold'); } } }));

    // ---- position map (treemap) ----
    const mapItems = core.base.slice().sort((a, b) => b.value - a.value).map((p) => ({ v: p.value, p: p })).concat([{ v: core.cash, p: null }]);
    const rects = this.__pfSquarify(mapItems, 100, 60);
    const heat = (pct) => { const a = Math.min(1, Math.abs(pct) / 15); return pct >= 0 ? 'rgba(0,' + Math.round(150 + 40 * a) + ',' + Math.round(90 - 20 * a) + ',' + (0.25 + 0.65 * a).toFixed(2) + ')' : 'rgba(' + Math.round(200 + 30 * a) + ',35,45,' + (0.25 + 0.65 * a).toFixed(2) + ')'; };
    const mapMode = st.mapm || 'pnl';
    const tiles2 = rects.map((r) => {
      const p = r.p; const val = p ? (mapMode === 'pnl' ? p.pnl_pct : p.chg_pct) : 0;
      return { l: r.x.toFixed(3) + '%', t: r.y.toFixed(3) + '%', w: r.w.toFixed(3) + '%', h: r.h.toFixed(3) + '%', bg: p ? heat(val) : 'var(--chip)', name: p ? p.name : 'Cash', sym: p ? p.sym : '', wt: num(p ? p.weight : (core.cash / core.total) * 100, 1) + '%', chg: p ? sgn(val, 1, '%') : '', ink: 'var(--ink)', big: r.w * r.h > 220, tip: p ? p.sym + ' ' + p.name + ' · ' + money(p.value) + ' SAR · ' + num(p.weight, 1) + '% · P&L ' + sgn(p.pnl_pct, 1, '%') + ' · today ' + sgn(p.chg_pct, 2, '%') : 'Cash ' + money(core.cash) + ' SAR', pick: () => { if (p) { set({ sel: p.sym, pq: p.sym, psec: 'all', ppl: 'all' }); this.__kShow('hold'); } } };
    });
    const mapModes = [['pnl', 'Colour: P&L since buy'], ['day', 'Colour: today']].map((m) => ({ label: m[1], cls: 'k-fc' + (mapMode === m[0] ? ' on' : ''), pick: () => set({ mapm: m[0] }) }));

    // ---- P&L bars ----
    const pmode = st.pmode || 'unreal';
    const pv = (p) => (pmode === 'today' ? p.day_pnl : p.pnl);
    const pl = core.base.slice().sort((a, b) => pv(b) - pv(a));
    const mx = Math.max(1, ...pl.map((p) => Math.abs(pv(p))));
    const pnlRows = pl.map((p) => { const x = pv(p); const w = ((Math.abs(x) / mx) * 50).toFixed(2) + '%'; return { name: p.name, sym: p.sym, val: (x >= 0 ? '+' : '−') + num(x, 0), ink: tone(x), negW: x < 0 ? w : '0%', posW: x > 0 ? w : '0%', pct: sgn(pmode === 'today' ? p.chg_pct : p.pnl_pct, 1, '%'), pick: () => { set({ sel: p.sym }); } }; });
    const pTot = pl.reduce((t, p) => t + pv(p), 0);
    const pmodes = [['unreal', 'Since buy'], ['today', 'Today']].map((m) => ({ label: m[1], cls: 'k-fc' + (pmode === m[0] ? ' on' : ''), pick: () => set({ pmode: m[0] }) }));

    // ---- AI panel tabs ----
    const aiTab = ['insights', 'ask', 'fx'].indexOf(st.tab) >= 0 ? st.tab : 'insights';
    const aiTabs = [['insights', 'Insights', 'bell', alerts], ['ask', 'Ask AI', 'ai', 0], ['fx', 'ƒx Columns', 'fx', 0]].map((t) => ({ label: t[1], ic: this.__kIc(t[2]), cls: 'k-tab' + (aiTab === t[0] ? ' on' : ''), pick: () => set({ tab: t[0] }), n: t[3] ? String(t[3]) : '', hasN: !!t[3] }));
    const goAi = (tab) => { set({ tab: tab }); this.__kShow('ai'); };
    const theme = () => set({ theme: this.__pfDark ? 'bright' : 'dark' });

    const ws = this.__kVals({
      id: 'pf', view: 'portfolio', title: 'Portfolio Manager', ic: 'pf', theme: theme,
      sub: 'Demo portfolio 0123-4567 · prices TDWL 08-Oct-2026 10:59 · quantities and costs are demo values',
      panels: [
        { id: 'sum', title: 'Summary', ic: 'grid', desc: 'Key figures for the whole portfolio. Click a figure to open its detail.', size: [12, 3] },
        { id: 'hold', title: 'Holdings', ic: 'table', desc: 'Every position with price, value, weight and profit or loss. Filter, sort, right-click for AI.', size: [8, 9] },
        { id: 'alloc', title: 'Sector allocation', ic: 'donut', desc: 'How your money is spread across sectors and cash.', size: [3, 8] },
        { id: 'map', title: 'Position map', ic: 'heat', desc: 'Box size = position size, colour = profit or loss.', size: [4, 8] },
        { id: 'pnl', title: 'P&L by holding', ic: 'bars', desc: 'Which positions make or lose money, since buying or today.', size: [5, 8] },
        { id: 'ai', title: 'PRO AI', ic: 'ai', desc: 'AI insights, questions and AI formula columns.', size: [4, 9] },
        { id: 'rebal', title: 'Rebalance', ic: 'scale', desc: 'Bring weights back to a target model and see every trade before sending.', size: [6, 10], adv: true },
        { id: 'risk', title: 'Risk & scenarios', ic: 'shield', desc: 'Concentration, liquidity and what-if market moves.', size: [6, 10], adv: true },
        { id: 'guide', title: 'Getting started', ic: 'book', desc: 'Step-by-step guide for new users.', size: [3, 17] }
      ],
      layouts: {
        adv: [['sum', 0, 0, 12, 3], ['hold', 0, 3, 8, 10], ['ai', 8, 3, 4, 17], ['alloc', 0, 13, 3, 7], ['map', 3, 13, 3, 7], ['pnl', 6, 13, 2, 7]],
        beg: [['sum', 0, 0, 12, 3], ['guide', 0, 3, 3, 17], ['hold', 3, 3, 9, 10], ['alloc', 3, 13, 4, 7], ['ai', 7, 13, 5, 7]]
      },
      views: [
        { name: 'Overview', ic: 'grid', desc: 'Holdings, charts and AI side by side', layout: [['sum', 0, 0, 12, 3], ['hold', 0, 3, 8, 10], ['ai', 8, 3, 4, 17], ['alloc', 0, 13, 3, 7], ['map', 3, 13, 3, 7], ['pnl', 6, 13, 2, 7]], mode: 'adv', state: { psec: 'all', ppl: 'all', pq: '', tab: 'insights' } },
        { name: 'Risk review', ic: 'shield', desc: 'Concentration, stress tests and losers', layout: [['sum', 0, 0, 12, 3], ['risk', 0, 3, 5, 17], ['map', 5, 3, 7, 8], ['hold', 5, 11, 7, 9]], mode: 'adv', state: { ppl: 'loss', psec: 'all', pq: '', mapm: 'pnl' } },
        { name: 'Rebalance desk', ic: 'scale', desc: 'Target model, trades and resulting weights', layout: [['sum', 0, 0, 12, 3], ['rebal', 0, 3, 7, 17], ['alloc', 7, 3, 5, 8], ['pnl', 7, 11, 5, 9]], mode: 'adv', state: { psec: 'all', ppl: 'all', pq: '' } },
        { name: 'AI desk', ic: 'ai', desc: 'Large AI assistant next to your holdings', layout: [['sum', 0, 0, 12, 3], ['ai', 0, 3, 5, 17], ['hold', 5, 3, 7, 10], ['map', 5, 13, 7, 7]], mode: 'adv', state: { tab: 'ask' } }
      ],
      actions: [
        { id: 'ask', label: 'Ask AI', ic: 'ai', kind: 'ai', key: 'Alt+A', run: () => goAi('ask') },
        { id: 'insights', label: 'AI insights', ic: 'bell', run: () => goAi('insights') },
        { id: 'rebal', label: 'Rebalance', ic: 'scale', kind: 'pri', key: 'Alt+R', run: () => this.__kShow('rebal'), adv: true },
        { id: 'stress', label: 'Stress test', ic: 'shield', key: 'Alt+S', run: () => this.__kShow('risk'), adv: true },
        { id: 'aicol', label: 'AI column', ic: 'fx', run: () => goAi('fx'), adv: true },
        { id: 'export', label: 'Export holdings', ic: 'down', key: 'Alt+E', run: () => this.__pfExportHoldings(core, SN) },
        { id: 'gain', label: 'Show gainers', ic: 'up', run: () => { set({ ppl: 'gain' }); this.__kShow('hold'); } },
        { id: 'loss', label: 'Show losers', ic: 'down', run: () => { set({ ppl: 'loss' }); this.__kShow('hold'); } },
        { id: 'clear', label: 'Clear filters', ic: 'filter', run: () => set({ ppl: 'all', psec: 'all', pq: '' }) },
        { id: 'cols', label: full ? 'Compact columns' : 'All columns', ic: 'table', run: () => set({ pcols: full ? 'compact' : 'full' }) },
        { id: 'trades', label: 'Export rebalance trades', ic: 'share', run: () => v.exportTrades(), adv: true },
        { id: 'formula', label: 'Open Formula builder', ic: 'fx', run: () => this.__kGo('formula'), adv: true },
        { id: 'scan', label: 'Open Scanner', ic: 'sc', run: () => this.__kGo('scanner') }
      ],
      pins: { adv: ['ask', 'rebal', 'stress', 'aicol', 'export', 'loss'], beg: ['ask', 'insights', 'export', 'gain', 'loss'] },
      guide: [
        { title: 'See what you own', text: 'The Holdings table lists every stock with its value, weight and profit or loss. Click a column title to sort.', btn: 'Show holdings', run: () => this.__kShow('hold') },
        { title: 'Check your mix', text: 'The donut shows how much sits in each sector. More than 40% in one sector is flagged.', btn: 'Show allocation', run: () => this.__kShow('alloc') },
        { title: 'Read the AI insights', text: 'PRO AI checks concentration, losses, liquidity and cash flow and explains what it finds.', btn: 'Open insights', run: () => goAi('insights') },
        { title: 'Ask a question', text: 'Ask in plain English or Arabic, for example "What are the main risks in my portfolio?"', btn: 'Ask PRO AI', run: () => goAi('ask') },
        { title: 'Test a market drop', text: 'See what a 5% market fall would cost you before it happens.', btn: 'Open stress test', run: () => this.__kShow('risk') }
      ],
      info: (id) => ({
        hold: { text: shownV.length + ' of ' + core.base.length + ' shown' + (fs !== 'all' || fp !== 'all' || q ? ' · filtered' : '') },
        alloc: { text: segs[0] ? segs[0].label + ' ' + num(segs[0].p, 1) + '%' : '' },
        map: { text: mapMode === 'pnl' ? 'colour = P&L since buy' : 'colour = today' },
        pnl: { text: (pnlTot >= 0 ? '' : '') + (pmode === 'today' ? 'today ' : 'since buy ') + (pTot >= 0 ? '+' : '−') + short(pTot) },
        ai: { text: v.aiBadge, badge: alerts ? String(alerts) : '' },
        rebal: { text: v.rebalSum ? v.rebalSum.split(' · ')[0] : '' },
        risk: { text: v.impTot ? 'scenario ' + v.impTot : '' }
      }[id] || {}),
      capture: () => { const s = this.state || {}; return { pq: s.pq || '', psec: s.psec || 'all', ppl: s.ppl || 'all', pcols: s.pcols || '', tab: s.tab || 'insights', sortKey: s.sortKey, sortDir: s.sortDir, mapm: s.mapm || 'pnl', pmode: s.pmode || 'unreal' }; },
      apply: (o) => this.setState(Object.assign({}, o))
    });

    return Object.assign(v, {
      themeClass: v.themeClass + ' k-root', ws: ws,
      tiles: tiles, tilesCols: 'repeat(' + tiles.length + ', minmax(0, 1fr))',
      rows: rowsF, noRows: !rowsF.length, fullCols: full, compactCols: !full, gridCols: full ? gridFull : gridCompact,
      headB: full ? v.headB : v.headB.slice(0, 3), colHead: full ? v.colHead : [],
      pq: st.pq || '', onPq: (e) => set({ pq: e.target.value }), secChips: secChips, plChips: plChips,
      colsTxt: full ? 'Compact columns' : 'All columns', colsToggle: () => set({ pcols: full ? 'compact' : 'full' }), clearF: () => set({ pq: '', psec: 'all', ppl: 'all' }), hasF: !!(q || fs !== 'all' || fp !== 'all'),
      totLabel: shownV.length === core.base.length ? 'Total · ' + core.base.length + ' holdings' : 'Shown · ' + shownV.length + ' of ' + core.base.length,
      totV: money(totV), totP: (totP >= 0 ? '+' : '−') + num(totP, 0), totPInk: tone(totP), totD: (totD >= 0 ? '+' : '−') + num(totD, 0), totDInk: tone(totD), totW: num((totV / core.total) * 100, 1) + '%',
      donut: donut, legend: legend, mapTiles: tiles2, mapModes: mapModes,
      pnlRows: pnlRows, pmodes: pmodes, pTot: (pTot >= 0 ? '+' : '−') + num(pTot, 0) + ' SAR', pTotInk: tone(pTot),
      aiTabs: aiTabs, icSearch: this.__kIc('search'), icX: this.__kIc('x'), icFilter: this.__kIc('filter')
    });
  }

  __rvPf() {
    const st = this.state || {};
    const theme = st.theme || 'bright';
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const sgn = (n, d, suf) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(n, d) + (suf || '');
    const money = (n) => (n < 0 ? '−' : '') + num(n, 0);
    const tone = (n) => (n > 0 ? 'var(--up)' : n < 0 ? 'var(--dn)' : 'var(--ink2)');
    const Q = {}; this.quotes().forEach((r) => { Q[r[0]] = r; });
    const SM = this.sectorOf(); const SN = this.sectorNames();
    const D = this.holdingsDemo();
    const set = (p) => this.setState(p);

    // ---- AI availability (Claude via artifact sample capability, else offline) ----
    if (!this.__probe) {
      this.__probe = true;
      try {
        const w = window;
        if (w.claude && typeof w.claude.use === 'function') { w.claude.use('sample').then((s) => { this.__sample = s || null; this.setState({ aiReady: !!s }); }).catch(() => { this.__sample = null; this.setState({ aiReady: false }); }); }
        else { setTimeout(() => this.setState({ aiReady: false }), 0); }
      } catch (e) { setTimeout(() => this.setState({ aiReady: false }), 0); }
    }
    const DISABLE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];

    // ---- positions ----
    const base = D.rows.map((h) => {
      const r = Q[h[0]];
      const last = r[3]; const prev = r[16];
      const value = h[1] * last; const cost = h[1] * h[2];
      return {
        sym: h[0], name: r[1], sector: SM[h[0]] || 'other', qty: h[1], avg_cost: h[2], last: last, prev: prev, chg_pct: r[4],
        value: value, cost: cost, pnl: value - cost, pnl_pct: ((value - cost) / cost) * 100, day_pnl: h[1] * (last - prev),
        volume: r[10], turnover: r[11], net_cash: r[17], flow_pct: r[11] ? (r[17] / r[11]) * 100 : 0, cash_map: r[12],
        bid: r[7], offer: r[8], open: r[13], high: r[14], low: r[15], range_pct: r[19], spread_pct: r[18],
        dtl: r[10] ? h[1] / (0.2 * r[10]) : 99, from_high_pct: r[14] ? ((last - r[14]) / r[14]) * 100 : 0, from_low_pct: r[15] ? ((last - r[15]) / r[15]) * 100 : 0
      };
    });
    const eqVal = base.reduce((t, p) => t + p.value, 0);
    const total = eqVal + D.cash;
    base.forEach((p) => { p.weight = (p.value / total) * 100; });
    const costTot = base.reduce((t, p) => t + p.cost, 0);
    const pnlTot = eqVal - costTot;
    const dayTot = base.reduce((t, p) => t + p.day_pnl, 0);
    const prevTotal = total - dayTot;
    const bySector = {};
    base.forEach((p) => { bySector[p.sector] = (bySector[p.sector] || 0) + p.value; });
    const secRows = Object.keys(bySector).map((k) => ({ k: k, v: bySector[k], w: (bySector[k] / total) * 100 })).sort((a, b) => b.v - a.v);
    const hhi = base.reduce((t, p) => t + Math.pow(p.value / eqVal, 2), 0);
    const top3 = base.slice().sort((a, b) => b.value - a.value).slice(0, 3).reduce((t, p) => t + p.weight, 0);
    const wDtl = base.reduce((t, p) => t + p.dtl * (p.value / eqVal), 0);
    const outW = base.filter((p) => p.net_cash < 0).reduce((t, p) => t + p.weight, 0);

    // ---- AI columns ----
    const defaultCols = [
      { id: 'c1', name: 'Loss > 10% from cost', expr: 'pnl_pct < -10', explain: 'Unrealised loss worse than 10%.', via: 'example' },
      { id: 'c2', name: '% to break even', expr: 'if(last < avg_cost, (avg_cost / last - 1) * 100, 0)', explain: 'How much the price must rise to get back to your average cost.', via: 'example' }
    ];
    const cols = (st.cols || defaultCols).map((c) => Object.assign({}, c, this.fxCompile(c.expr)));
    const colVals = (p) => cols.map((c) => {
      if (c.err) { return { v: '!', ink: 'var(--dn)', bg: 'transparent', wt: '600' }; }
      const v = this.fxEval(c.ast, p);
      if (c.bool) { return { v: v ? '●' : '', ink: 'var(--ai)', bg: v ? 'var(--aibg)' : 'transparent', wt: '700' }; }
      return { v: isFinite(v) ? (Math.abs(v) >= 1000 ? money(v) : num(v, 2)) : '—', ink: isFinite(v) ? tone(v) === 'var(--ink2)' ? 'var(--ink)' : tone(v) : 'var(--dim)', bg: 'transparent', wt: '600' };
    });

    // ---- holdings table ----
    const sk = st.sortKey || 'value'; const sd = st.sortDir || -1;
    const sorted = base.slice().sort((a, b) => (a[sk] < b[sk] ? -1 : a[sk] > b[sk] ? 1 : 0) * sd);
    const maxW = Math.max(...base.map((p) => p.weight));
    const head = [['sym', 'SYMBOL', 'left'], ['qty', 'QTY', 'right'], ['avg_cost', 'AVG COST', 'right'], ['last', 'LAST', 'right'], ['chg_pct', 'DAY %', 'right'], ['value', 'MKT VALUE', 'right'], ['weight', 'WEIGHT', 'left'], ['pnl', 'UNREAL. P&L', 'right'], ['pnl_pct', 'P&L %', 'right'], ['day_pnl', 'TODAY P&L', 'right'], ['flow_pct', 'CASH FLOW', 'right'], ['dtl', 'LIQ. DAYS', 'right']]
      .map((h) => ({ label: h[1] + (sk === h[0] ? (sd > 0 ? ' ▲' : ' ▼') : ''), al: h[2], ink: sk === h[0] ? 'var(--acc)' : 'var(--mute)', pick: () => set({ sortKey: h[0], sortDir: sk === h[0] ? -sd : -1 }) }));
    const rows = sorted.map((p, i) => ({
      sym: p.sym, name: p.name, sec: SN[p.sector], qty: num(p.qty, 0), avg: num(p.avg_cost, 2), last: num(p.last, 2),
      day: sgn(p.chg_pct, 2, '%'), dayInk: tone(p.chg_pct), value: money(p.value), weight: num(p.weight, 1) + '%', wW: ((p.weight / maxW) * 100).toFixed(1) + '%',
      pnl: (p.pnl >= 0 ? '+' : '−') + num(p.pnl, 0), pnlInk: tone(p.pnl), pnlPct: sgn(p.pnl_pct, 2, '%'), dpnl: (p.day_pnl >= 0 ? '+' : '−') + num(p.day_pnl, 0), dInk: tone(p.day_pnl),
      flow: sgn(p.flow_pct, 0, '%'), flowInk: tone(p.flow_pct), dtl: p.dtl < 0.01 ? '<0.01' : num(p.dtl, 2), dtlInk: p.dtl > 1 ? 'var(--dn)' : 'var(--ink2)',
      ctx: (e) => { if (e && e.preventDefault) { e.preventDefault(); } let x = 300; let y = 300; try { const root = e.currentTarget.closest('.t-dark, .t-bright'); const rc = root.getBoundingClientRect(); const sc = root.offsetWidth ? rc.width / root.offsetWidth : 1; x = Math.min((e.clientX - rc.left) / sc, root.offsetWidth - 300); y = Math.min((e.clientY - rc.top) / sc, root.offsetHeight - 380); } catch (err) { /* defaults */ } set({ sel: p.sym, pmenu: { sym: p.sym, x: x, y: y } }); }, xs: colVals(p), bg: p.sym === st.sel ? 'var(--sel)' : i % 2 ? 'var(--zebra)' : 'var(--bg)', pick: () => set({ sel: p.sym })
    }));
    const colHead = cols.map((c) => ({ label: c.name, tip: c.expr }));
    const gridCols = '168px 76px 72px 66px 64px 96px 112px' + cols.map(() => ' 112px').join('') + ' 92px 68px 86px 76px 64px';

    // ---- insights (computed) ----
    const ins = [];
    const big = base.slice().sort((a, b) => b.weight - a.weight)[0];
    const banks = bySector.banks ? (bySector.banks / total) * 100 : 0;
    if (big.weight > 20) { ins.push({ sev: 'high', title: big.name + ' is ' + num(big.weight, 1) + '% of the portfolio', body: 'A single holding above 20% means one stock drives most of your result. A 10% fall in ' + big.name + ' costs ' + money(big.value * 0.1) + ' SAR.', acts: [['Rebalance to cap 20%', () => set({ tab: 'rebal', model: 'cap20' })], ['Ask AI', () => this.__ask('How risky is my ' + big.name + ' position and what should I consider?')]] }); }
    if (banks > 40) { ins.push({ sev: 'high', title: 'Banks are ' + num(banks, 1) + '% of the portfolio', body: 'Four of eight holdings are banks. A sector-wide move (rates, credit news) would hit them together. Stress test: banks −8% = ' + money(bySector.banks * -0.08) + ' SAR.', acts: [['Stress test banks', () => set({ tab: 'risk', scen: 'sector', secId: 'banks', secShock: -8 })], ['Cap sectors at 40%', () => set({ tab: 'rebal', model: 'sector40' })]] }); }
    const outflow = base.filter((p) => p.flow_pct < -20).sort((a, b) => a.flow_pct - b.flow_pct);
    if (outflow.length) { ins.push({ sev: 'med', title: outflow.length + ' holding' + (outflow.length > 1 ? 's show' : ' shows') + ' strong net cash outflow', body: outflow.map((p) => p.name + ' ' + sgn(p.flow_pct, 0, '%')).join(' · ') + ' of turnover today. Selling pressure is heavier than buying pressure in these names.', acts: [['Add AI column', () => this.__addCol({ name: 'Strong outflow', expr: 'flow_pct < -20', explain: 'Net cash outflow above 20% of turnover.', via: 'insight' })], ['Ask AI', () => this.__ask('Which of my holdings have the strongest selling pressure today and what does it mean?')]] }); }
    const losers = base.filter((p) => p.pnl_pct < -10).sort((a, b) => a.pnl_pct - b.pnl_pct);
    if (losers.length) { ins.push({ sev: 'med', title: losers.length + ' position' + (losers.length > 1 ? 's are' : ' is') + ' more than 10% below cost', body: losers.map((p) => p.name + ' ' + sgn(p.pnl_pct, 1, '%') + ' (' + money(p.pnl) + ' SAR)').join(' · ') + '. Review whether the original reason to hold still applies.', acts: [['Ask AI', () => this.__ask('Review my positions that are more than 10% below cost')]] }); }
    const illq = base.filter((p) => p.dtl > 1);
    if (illq.length) { ins.push({ sev: 'med', title: illq.map((p) => p.name).join(', ') + ' would take more than a day to sell', body: 'At 20% of today\'s volume: ' + illq.map((p) => p.name + ' ' + num(p.dtl, 1) + ' days').join(' · ') + '. Plan exits in steps or with limit orders.', acts: [['Add liquidity column', () => this.__addCol({ name: 'Days to liquidate', expr: 'round(dtl, 2)', explain: 'Trading days to sell at 20% of today\'s volume.', via: 'insight' })]] }); }
    const drag = base.slice().sort((a, b) => a.day_pnl - b.day_pnl)[0];
    ins.push({ sev: 'info', title: "Today's biggest drag: " + drag.name + ' (' + money(drag.day_pnl) + ' SAR)', body: 'Portfolio today ' + money(dayTot) + ' SAR (' + sgn((dayTot / prevTotal) * 100, 2, '%') + '). ' + base.filter((p) => p.chg_pct < 0).length + ' of ' + base.length + ' holdings are down; the market breadth on 08-Oct was 17 up / 245 down.', acts: [['Ask AI', () => this.__ask('Explain today\'s portfolio performance')]] });
    ins.push({ sev: 'info', title: 'Cash is ' + num((D.cash / total) * 100, 1) + '% (' + money(D.cash) + ' SAR)', body: 'Enough to add to positions or to absorb a rebalance without selling. Rebalancer keeps a cash buffer you choose.', acts: [['Open rebalancer', () => set({ tab: 'rebal' })]] });
    const sevMeta = { high: ['HIGH', 'var(--dn)'], med: ['WATCH', '#E08A00'], info: ['INFO', 'var(--acc)'] };
    const insights = ins.map((x) => ({ sev: sevMeta[x.sev][0], sevInk: sevMeta[x.sev][1], title: x.title, body: x.body, acts: x.acts.map((a) => ({ label: a[0], pick: a[1] })) }));

    // ---- AI chat ----
    const ctxText = () => ['Portfolio (DEMO quantities; prices TDWL 08-Oct-2026 10:59). Total ' + money(total) + ' SAR, equities ' + money(eqVal) + ', cash ' + money(D.cash) + ', unrealised P&L ' + money(pnlTot) + ' (' + sgn((pnlTot / costTot) * 100, 2, '%') + '), today ' + money(dayTot) + ' SAR.',
      'symbol,name,sector,qty,avg_cost,last,day_pct,value,weight_pct,pnl_pct,net_cash_pct_of_turnover,days_to_liquidate',
      base.map((p) => [p.sym, p.name, SN[p.sector], p.qty, p.avg_cost, p.last, p.chg_pct, Math.round(p.value), p.weight.toFixed(1), p.pnl_pct.toFixed(1), p.flow_pct.toFixed(0), p.dtl.toFixed(2)].join(',')).join('\n'),
      'Sector weights: ' + secRows.map((s) => SN[s.k] + ' ' + s.w.toFixed(1) + '%').join(', ') + '. HHI ' + hhi.toFixed(3) + ', effective positions ' + (1 / hhi).toFixed(1) + ', top-3 ' + top3.toFixed(1) + '%.'].join('\n');
    const offlineChat = (q) => {
      const t = q.toLowerCase();
      const h = base.find((p) => t.indexOf(p.name.toLowerCase()) >= 0 || t.indexOf(p.sym) >= 0);
      if (h && !/(column|flag|formula)/.test(t)) {
        const secW = (bySector[h.sector] / total) * 100;
        const facts = h.name + ' (' + h.sym + ', ' + SN[h.sector] + '): ' + num(h.qty, 0) + ' shares, avg cost ' + num(h.avg_cost, 2) + ', last ' + num(h.last, 2) + ', value ' + money(h.value) + ' SAR = ' + num(h.weight, 1) + '% of the portfolio. Unrealised ' + money(h.pnl) + ' SAR (' + sgn(h.pnl_pct, 2, '%') + '), today ' + money(h.day_pnl) + ' SAR (' + sgn(h.chg_pct, 2, '%') + ').';
        if (/(risk|danger|worst|drop|fall|stress)/.test(t)) { return { reply: facts + ' A 10% fall costs ' + money(h.value * 0.1) + ' SAR (' + num(h.weight / 10, 2) + '% of the portfolio); 20% costs ' + money(h.value * 0.2) + '. ' + SN[h.sector] + ' is ' + num(secW, 1) + '% of the portfolio, so sector news moves this position together with ' + (base.filter((p) => p.sector === h.sector && p.sym !== h.sym).map((p) => p.name).join(', ') || 'no other holding') + '. Selling it all would take ~' + num(h.dtl, 2) + ' day(s) at 20% of volume.' }; }
        if (/(trim|reduce|sell|cut|20%|cap)/.test(t)) { const exc = Math.max(0, h.value - total * 0.2); const q2 = Math.floor(exc / h.bid); return { reply: facts + (exc > 0 ? ' Trimming to 20% means selling about ' + num(q2, 0) + ' shares (~' + money(q2 * h.bid) + ' SAR at the bid ' + num(h.bid, 2) + '), which would realise ~' + money(q2 * (h.bid - h.avg_cost)) + ' SAR of ' + (h.bid >= h.avg_cost ? 'profit' : 'loss') + '. See the Rebalance tab for the full trade list.' : ' It is already below the 20% single-stock cap, so a cap rebalance would not sell it.') + ' This is arithmetic, not a recommendation.' }; }
        if (/(today|move|flow|pressure|cash)/.test(t)) { return { reply: facts + ' Net cash flow today ' + sgn(h.flow_pct, 0, '%') + ' of turnover (' + money(h.net_cash) + ' SAR): ' + (h.flow_pct < -20 ? 'strong selling pressure' : h.flow_pct < 0 ? 'mild selling' : 'buyers slightly stronger') + '. Price is ' + num(h.from_low_pct, 2) + '% above the day low and ' + num(-h.from_high_pct, 2) + '% below the day high.' }; }
        return { reply: facts + ' ' + (h.weight > 20 ? 'It is the largest single risk in the portfolio.' : h.pnl_pct < -10 ? 'It is more than 10% below cost: ' + num((h.avg_cost / h.last - 1) * 100, 1) + '% rise needed to break even.' : 'Size and P&L are within normal ranges.') + ' Cash flow today ' + sgn(h.flow_pct, 0, '%') + ' of turnover; ~' + num(h.dtl, 2) + ' day(s) to liquidate.' };
      }
      if (/(column|flag|formula|show me|which holdings|highlight|mark)/.test(t)) {
        const g = this.fxFromText(q);
        if (!g.fail) { return { reply: 'Here is a formula for that: ' + g.expr + ' — ' + g.explain + ' Add it as a column to see it on every holding.', col: g }; }
      }
      if (/(risk|concentrat|diversif|danger|safe)/.test(t)) { return { reply: 'Main risks: ' + big.name + ' is ' + num(big.weight, 1) + '% of the portfolio, banks are ' + num(banks, 1) + '%, top 3 holdings ' + num(top3, 1) + '%. Effective number of positions is ' + num(1 / hhi, 1) + ' out of ' + base.length + '. Consider capping single names near 20% and banks near 40% (see Rebalance), and stress test in Risk & scenarios.' }; }
      if (/(today|perform|why.*down|loss today|drag)/.test(t)) { const s = base.slice().sort((a, b) => a.day_pnl - b.day_pnl); return { reply: 'Today the portfolio is ' + money(dayTot) + ' SAR (' + sgn((dayTot / prevTotal) * 100, 2, '%') + '). Biggest drags: ' + s.slice(0, 3).map((p) => p.name + ' ' + money(p.day_pnl)).join(', ') + '. It was a broad down day (17 up / 245 down), so most of the move is market-wide rather than stock-specific.' }; }
      if (/(rebalanc|trim|reduce|equal)/.test(t)) { return { reply: 'Open the Rebalance tab: "Cap 20%" trims ' + big.name + ' and spreads the excess over smaller holdings; "Sector cap 40%" reduces banks. You see every trade with quantity, price and value before anything is sent — nothing is sent from this prototype.' }; }
      if (/(liquid|sell|exit)/.test(t)) { return { reply: 'Value-weighted days to liquidate at 20% of today\'s volume: ' + num(wDtl, 2) + '. Slowest: ' + base.slice().sort((a, b) => b.dtl - a.dtl).slice(0, 3).map((p) => p.name + ' ' + num(p.dtl, 2) + ' d').join(', ') + '.' }; }
      if (/(flow|pressure|outflow|inflow)/.test(t)) { return { reply: 'Net cash flow as % of turnover today: ' + base.slice().sort((a, b) => a.flow_pct - b.flow_pct).map((p) => p.name + ' ' + sgn(p.flow_pct, 0, '%')).join(', ') + '. ' + num(outW, 0) + '% of the portfolio sits in names with net outflow.' }; }
      if (/(cost|below|loser|underwater)/.test(t)) { return { reply: base.filter((p) => p.pnl < 0).map((p) => p.name + ' ' + sgn(p.pnl_pct, 1, '%') + ' (' + money(p.pnl) + ' SAR)').join(', ') + ' are below cost. Ask "add a % to break even column" to see the recovery each one needs.' }; }
      return { reply: 'Portfolio ' + money(total) + ' SAR: ' + base.length + ' holdings + ' + num((D.cash / total) * 100, 1) + '% cash, unrealised ' + money(pnlTot) + ' SAR, today ' + money(dayTot) + ' SAR. Ask about risk, today\'s performance, liquidity, cash flows, rebalancing — or ask for a column like "flag holdings down more than 5% from cost".' };
    };
    const ask = (txt) => {
      const q = String(txt != null ? txt : st.input || '').trim(); if (!q || this.state.busy) { return; }
      const msgs = (this.state.msgs || []).concat([{ role: 'user', text: q }]);
      this.setState({ msgs: msgs, input: '', busy: true, tab: 'ask' });
      const finish = (reply, col, via) => { const cur = (this.state && this.state.msgs) || msgs; this.setState({ busy: false, msgs: cur.concat([{ role: 'ai', text: reply, col: col || null, via: via }]) }); };
      const smp = this.__sample;
      if (!smp) { setTimeout(() => { const r = offlineChat(q); finish(r.reply, r.col, 'offline'); }, 300); return; }
      const prompt = ['You are PRO AI, the portfolio assistant inside Smart Ticker (Saudi market, Tadawul). Be concrete, use the numbers given, never promise returns, and say when data is missing (no price history, betas or fundamentals are available).',
        ctxText(), '', 'Fields available for portfolio column formulas: ' + this.fieldDefs().map((f) => f[0] + ' (' + f[1] + ')').join(', ') + '. Formula grammar: arithmetic + - * /, comparisons < > <= >= == !=, and/or/not, functions abs min max round(x,d) if(c,a,b) sqrt.',
        'Conversation:', msgs.slice(-8).map((m) => (m.role === 'user' ? 'User: ' : 'PRO AI: ') + m.text).join('\n'), '',
        'Reply with only JSON: {"reply": "plain text, at most 130 words, no markdown", "column": {"name": "short", "expr": "formula", "explain": "one sentence"} or null — give a column only when the user asks to flag, show, compute or highlight something per holding}.'].join('\n');
      this.__ctl = new AbortController();
      smp.json(this.__i18nPrompt(prompt), { signal: this.__ctl.signal, cache: false }).then((r) => {
        const c = r && r.column && r.column.expr ? { name: String(r.column.name || 'AI column').slice(0, 40), expr: String(r.column.expr), explain: String(r.column.explain || '') } : null;
        finish(String((r && r.reply) || ''), c, 'claude');
      }).catch((e) => {
        const r = offlineChat(q);
        if (e && DISABLE.indexOf(e.code) >= 0) { this.__sample = null; this.setState({ aiReady: false }); }
        finish(r.reply, r.col, 'offline');
      });
    };
    this.__ask = ask;
    const addCol = (c) => {
      const comp = this.fxCompile(c.expr);
      if (comp.err) { this.flash('Formula error: ' + comp.err); return; }
      const curCols = (this.state.cols || defaultCols).slice();
      if (curCols.length >= 5) { curCols.shift(); }
      curCols.push({ id: 'c' + Date.now(), name: c.name, expr: c.expr, explain: c.explain || '', via: c.via || 'ai' });
      this.setState({ cols: curCols });
      this.flash('Added column "' + c.name + '"');
    };
    this.__addCol = addCol;
    const msgs = (st.msgs || []).map((m) => {
      const comp = m.col ? this.fxCompile(m.col.expr) : null;
      return {
        isUser: m.role === 'user', isAi: m.role !== 'user', text: m.text, via: m.via === 'claude' ? '✦ Claude' : 'Offline assistant',
        hasCol: !!m.col, colName: m.col ? m.col.name : '', colExpr: m.col ? m.col.expr : '', colOk: comp ? (comp.err ? '✕ ' + comp.err : comp.bool ? '✓ Valid · ' + base.filter((p) => this.fxEval(comp.ast, p)).length + ' of ' + base.length + ' holdings match' : '✓ Valid · value column') : '',
        colInk: comp && comp.err ? 'var(--dn)' : 'var(--up)', addCol: () => { if (m.col) { addCol(Object.assign({ via: m.via }, m.col)); } }
      };
    });
    const suggest = ['What are the main risks in my portfolio?', "Explain today's performance", 'Which holdings have selling pressure?', 'Flag holdings down more than 5% from cost', 'Add a column with SAR at risk if prices drop 10%', 'How liquid is my portfolio?'].map((t) => ({ label: t, pick: () => ask(t) }));

    // ---- Rebalancer ----
    const model = st.model || 'cap20'; const cashT = st.cashT == null ? 5 : st.cashT; const minTrade = st.minTrade || 2000;
    const investable = total * (1 - cashT / 100);
    let target = {};
    if (model === 'equal') { base.forEach((p) => { target[p.sym] = investable / base.length; }); }
    else if (model === 'cap20' || model === 'cap15') {
      const cap = total * (model === 'cap20' ? 0.2 : 0.15);
      base.forEach((p) => { target[p.sym] = (p.value / eqVal) * investable; });
      for (let it = 0; it < 10; it++) {
        let excess = 0; const free = [];
        base.forEach((p) => { if (target[p.sym] > cap + 0.01) { excess += target[p.sym] - cap; target[p.sym] = cap; } else if (target[p.sym] < cap - 0.01) { free.push(p); } });
        if (excess < 1 || !free.length) { break; }
        const fs = free.reduce((t, p) => t + target[p.sym], 0);
        free.forEach((p) => { target[p.sym] += excess * (target[p.sym] / fs); });
      }
    } else if (model === 'sector40') {
      const cap = total * 0.4; const secT = {};
      base.forEach((p) => { target[p.sym] = (p.value / eqVal) * investable; secT[p.sector] = (secT[p.sector] || 0) + target[p.sym]; });
      let excess = 0;
      Object.keys(secT).forEach((k) => { if (secT[k] > cap) { const f = cap / secT[k]; base.filter((p) => p.sector === k).forEach((p) => { excess += target[p.sym] * (1 - f); target[p.sym] *= f; }); } });
      const others = base.filter((p) => secT[p.sector] <= cap); const os = others.reduce((t, p) => t + target[p.sym], 0);
      others.forEach((p) => { target[p.sym] += excess * (target[p.sym] / os); });
    } else { base.forEach((p) => { target[p.sym] = (p.value / eqVal) * investable; }); }
    let buyV = 0; let sellV = 0;
    const trades = base.map((p) => {
      const diff = target[p.sym] - p.value;
      const px = diff > 0 ? p.offer : p.bid;
      let q = Math.trunc(diff / px);
      if (Math.abs(q * px) < minTrade) { q = 0; }
      const v = q * px; if (v > 0) { buyV += v; } else { sellV -= v; }
      const newVal = p.value + q * p.last;
      return { p: p, q: q, px: px, v: v, newW: (newVal / total) * 100 };
    });
    const tradeRows = trades.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).map((t) => ({
      side: t.q > 0 ? 'BUY' : t.q < 0 ? 'SELL' : 'HOLD', sideBg: t.q > 0 ? 'var(--up)' : t.q < 0 ? 'var(--dn)' : 'var(--chip)', sideInk: t.q ? '#FFFFFF' : 'var(--mute)',
      name: t.p.name, sym: t.p.sym, qty: t.q ? num(Math.abs(t.q), 0) : '—', px: t.q ? num(t.px, 2) : '—', val: t.q ? num(Math.abs(t.v), 0) : '—',
      w0: num(t.p.weight, 1) + '%', w1: num(t.newW, 1) + '%', w1Ink: t.newW > 20.5 ? 'var(--dn)' : 'var(--ink)'
    }));
    const cashAfter = D.cash + sellV - buyV;
    const models = [['cap20', 'Cap 20% per stock'], ['cap15', 'Cap 15% per stock'], ['sector40', 'Cap 40% per sector'], ['equal', 'Equal weight']].map((m) => ({ label: m[1], bg: model === m[0] ? 'var(--acc)' : 'var(--bg)', ink: model === m[0] ? 'var(--onacc)' : 'var(--ink2)', bd: model === m[0] ? 'var(--acc)' : 'var(--line3)', pick: () => set({ model: m[0] }) }));
    const cashOpts = [0, 5, 10, 15].map((c) => ({ label: c + '%', bg: cashT === c ? 'var(--chip)' : 'var(--bg)', ink: cashT === c ? 'var(--acc)' : 'var(--ink2)', bd: cashT === c ? 'var(--acc)' : 'var(--line3)', pick: () => set({ cashT: c }) }));
    const nTrades = trades.filter((t) => t.q).length;
    const exportTrades = () => {
      const lines = ['Side,Symbol,Name,Quantity,Price,Value SAR,Weight before %,Weight after %'].concat(trades.filter((t) => t.q).map((t) => [t.q > 0 ? 'BUY' : 'SELL', t.p.sym, t.p.name, Math.abs(t.q), t.px, Math.abs(t.v).toFixed(2), t.p.weight.toFixed(2), t.newW.toFixed(2)].join(',')));
      try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' })); a.download = 'STS_rebalance_' + model + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); this.flash('Saved STS_rebalance_' + model + '.csv'); } catch (e) { this.flash('Saving files is blocked here'); }
    };

    // ---- Risk & scenarios ----
    const scen = st.scen || 'market';
    const shockOf = (p) => (scen === 'market' ? st.mkt : scen === 'sector' ? (p.sector === st.secId ? st.secShock : 0) : (p.sym === st.nameSym ? st.nameShock : 0));
    const imp = base.map((p) => ({ p: p, s: shockOf(p), v: p.value * (shockOf(p) / 100) })).sort((a, b) => a.v - b.v);
    const impTot = imp.reduce((t, x) => t + x.v, 0);
    const maxImp = Math.max(1, ...imp.map((x) => Math.abs(x.v)));
    const scens = [['market', 'Whole market'], ['sector', 'One sector'], ['name', 'One stock']].map((s) => ({ label: s[1], bg: scen === s[0] ? 'var(--acc)' : 'var(--bg)', ink: scen === s[0] ? 'var(--onacc)' : 'var(--ink2)', bd: scen === s[0] ? 'var(--acc)' : 'var(--line3)', pick: () => set({ scen: s[0] }) }));
    const shockBtns = (key, vals) => vals.map((v) => ({ label: (v > 0 ? '+' : '') + v + '%', bg: st[key] === v ? 'var(--chip)' : 'var(--bg)', ink: st[key] === v ? 'var(--acc)' : 'var(--ink2)', bd: st[key] === v ? 'var(--acc)' : 'var(--line3)', pick: () => set({ [key]: v }) }));
    const riskTiles = [
      ['Effective positions', num(1 / hhi, 1) + ' of ' + base.length, 'Diversification after weighting (1 / HHI)'],
      ['Top 3 holdings', num(top3, 1) + '%', 'Share of the whole portfolio'],
      ['Largest sector', SN[secRows[0].k] + ' ' + num(secRows[0].w, 1) + '%', 'Share of the whole portfolio'],
      ['Days to liquidate', num(wDtl, 2), 'Value-weighted, at 20% of volume'],
      ['In net outflow', num(outW, 0) + '%', 'Weight in names with net cash outflow today'],
      ['Cash', num((D.cash / total) * 100, 1) + '%', money(D.cash) + ' SAR']
    ].map((x) => ({ label: x[0], value: x[1], hint: x[2] }));

    // ---- AI formula tab ----
    const fxDraft = st.fxExpr || '';
    const draftComp = fxDraft ? this.fxCompile(fxDraft) : null;
    const draftMatches = draftComp && !draftComp.err ? base.filter((p) => this.fxEval(draftComp.ast, p)).map((p) => p.name) : [];
    const genFx = () => {
      const text = String(st.fxText || '').trim(); if (!text || st.fxBusy) { return; }
      const off = () => { const g = this.fxFromText(text); if (g.fail) { this.setState({ fxBusy: false, fxMsg: g.fail }); } else { this.setState({ fxBusy: false, fxExpr: g.expr, fxName: g.name, fxExplain: g.explain, fxVia: 'offline', fxMsg: '' }); } };
      this.setState({ fxBusy: true, fxMsg: '' });
      const smp = this.__sample;
      if (!smp) { setTimeout(off, 250); return; }
      const prompt = ['Turn the user\'s request into ONE portfolio column formula for Smart Ticker.', 'Fields: ' + this.fieldDefs().map((f) => f[0] + ' = ' + f[1]).join('; ') + '.', 'Grammar: numbers, fields, + - * /, < > <= >= == !=, and or not, abs() min() max() round(x,d) if(cond,a,b) sqrt(). Percent fields are in percent units (5 means 5%). A comparison makes a yes/no flag column; arithmetic makes a value column.', 'Request: ' + text, 'Reply with only JSON: {"name": "column title, max 30 chars", "expr": "formula", "explain": "one plain sentence"}'].join('\n');
      smp.json(this.__i18nPrompt(prompt), { cache: false }).then((r) => {
        const expr = String((r && r.expr) || ''); const c = this.fxCompile(expr);
        if (c.err) { off(); return; }
        this.setState({ fxBusy: false, fxExpr: expr, fxName: String(r.name || 'AI column').slice(0, 40), fxExplain: String(r.explain || ''), fxVia: 'claude', fxMsg: '' });
      }).catch((e) => { if (e && DISABLE.indexOf(e.code) >= 0) { this.__sample = null; this.setState({ aiReady: false }); } off(); });
    };
    const fxExamples = ['Holdings down more than 5% from cost', 'Weight above 15% and net cash outflow today', '% to break even', 'SAR at risk if prices drop 10%', 'Hard to sell: more than 1 day to liquidate', 'Down more than 2% today or near the day low'].map((t) => ({ label: t, pick: () => this.setState({ fxText: t }) }));
    const colList = cols.map((c) => ({
      name: c.name, expr: c.expr, explain: c.explain, via: c.via === 'claude' ? '✦ Claude' : c.via === 'example' ? 'Example' : c.via === 'insight' ? 'From insight' : c.via === 'manual' ? 'Written by you' : 'Offline AI',
      status: c.err ? '✕ ' + c.err : c.bool ? base.filter((p) => this.fxEval(c.ast, p)).length + ' of ' + base.length + ' holdings flagged' : 'Value column',
      statusInk: c.err ? 'var(--dn)' : 'var(--up)',
      remove: () => this.setState({ cols: (this.state.cols || defaultCols).filter((x) => x.id !== c.id) }),
      edit: () => this.setState({ fxExpr: c.expr, fxName: c.name, fxExplain: c.explain, fxVia: 'manual' })
    }));

    const kpis = [
      ['PORTFOLIO VALUE', money(total), 'SAR · equities ' + money(eqVal), 'var(--ink)'],
      ['UNREALISED P&L', (pnlTot >= 0 ? '+' : '−') + num(pnlTot, 0), sgn((pnlTot / costTot) * 100, 2, '%') + ' on cost ' + money(costTot), tone(pnlTot)],
      ["TODAY'S P&L", (dayTot >= 0 ? '+' : '−') + num(dayTot, 0), sgn((dayTot / prevTotal) * 100, 2, '%') + ' vs prev close', tone(dayTot)],
      ['CASH', money(D.cash), num((D.cash / total) * 100, 1) + '% of portfolio', 'var(--ink)'],
      ['HOLDINGS', String(base.length), secRows.length + ' sectors', 'var(--ink)'],
      ['LARGEST', big.name, num(big.weight, 1) + '% weight', big.weight > 20 ? 'var(--dn)' : 'var(--ink)'],
      ['AI ALERTS', String(ins.filter((x) => x.sev !== 'info').length), 'need attention', 'var(--ai)']
    ].map((k) => ({ label: k[0], value: k[1], sub: k[2], ink: k[3] }));

    const tabs = [['insights', '✦ INSIGHTS'], ['ask', '✦ ASK AI'], ['fx', 'ƒx AI FORMULAS'], ['rebal', 'REBALANCE'], ['risk', 'RISK & SCENARIOS']]
      .map((t) => ({ label: t[1], ink: st.tab === t[0] ? 'var(--acc)' : 'var(--mute)', line: st.tab === t[0] ? 'var(--acc)' : 'transparent', pick: () => set({ tab: t[0] }) }));
    const aiReady = st.aiReady;
    const goto = (v) => { try { if (window.PRO13 && window.PRO13.has(v)) { window.PRO13.mount(v); return; } } catch (e) { /* canvas */ } this.flash('Open the ' + (v === 'formula' ? 'Formula builder' : v) + ' board on the canvas'); };

    return {
      themeClass: (theme === 'dark' ? 't-dark' : 't-bright') + ' pro',
      themes: [['bright', 'BRIGHT'], ['dark', 'DARK']].map((t) => ({ label: t[1], bg: theme === t[0] ? 'var(--acc)' : 'var(--bg)', ink: theme === t[0] ? 'var(--onacc)' : 'var(--ink2)', pick: () => set({ theme: t[0] }) })),
      aiBadge: aiReady == null ? 'Connecting…' : aiReady ? '✦ Claude connected' : '✦ Offline AI', aiBadgeInk: aiReady ? 'var(--ai)' : 'var(--mute)',
      kpis: kpis, headA: head.slice(0, 7), headB: head.slice(7), rows: rows, colHead: colHead, gridCols: gridCols,
      secBars: secRows.map((s) => ({ label: SN[s.k], w: num(s.w, 1) + '%', bw: Math.min(100, s.w * 2).toFixed(1) + '%', ink: s.w > 40 ? 'var(--dn)' : 'var(--acc)', val: money(s.v) })).concat([{ label: 'Cash', w: num((D.cash / total) * 100, 1) + '%', bw: Math.min(100, (D.cash / total) * 200).toFixed(1) + '%', ink: 'var(--dim)', val: money(D.cash) }]),
      posBars: base.slice().sort((a, b) => b.weight - a.weight).map((p) => ({ label: p.name, w: num(p.weight, 1) + '%', bw: Math.min(100, p.weight * 4).toFixed(1) + '%', ink: p.weight > 20 ? 'var(--dn)' : 'var(--acc)' })),
      tabs: tabs, isIns: st.tab === 'insights', isAsk: st.tab === 'ask', isFx: st.tab === 'fx', isRebal: st.tab === 'rebal', isRisk: st.tab === 'risk',
      insights: insights,
      msgs: msgs, noMsgs: !msgs.length, suggest: suggest, input: st.input || '', onInput: (e) => set({ input: e.target.value }),
      inKey: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(e.target.value); } }, send: () => ask(), busy: !!st.busy, idle: !st.busy,
      clear: () => set({ msgs: [] }), stop: () => { try { if (this.__ctl) { this.__ctl.abort(); } } catch (e) { /* none */ } },
      models: models, cashOpts: cashOpts, tradeRows: tradeRows,
      rebalSum: nTrades + ' trades · buy ' + money(buyV) + ' · sell ' + money(sellV) + ' SAR · cash after ' + money(cashAfter) + ' (' + num((cashAfter / total) * 100, 1) + '%)',
      rebalNote: 'Whole shares at best bid / offer of 08-Oct; trades under ' + money(minTrade) + ' SAR skipped. Fees and price impact not included.',
      sendTrades: () => this.flash('Prototype — ' + nTrades + ' orders prepared, NOT sent'), exportTrades: exportTrades,
      explainRebal: () => ask('Explain the ' + (model === 'equal' ? 'equal weight' : model === 'sector40' ? 'sector cap 40%' : model === 'cap15' ? 'cap 15%' : 'cap 20%') + ' rebalance: why these trades, and what are the trade-offs?'),
      scens: scens, isMkt: scen === 'market', isSec: scen === 'sector', isName: scen === 'name',
      mktBtns: shockBtns('mkt', [-10, -5, -2, 2, 5]), secShockBtns: shockBtns('secShock', [-15, -8, -5, 5]), nameShockBtns: shockBtns('nameShock', [-25, -15, -10, 10]),
      secPick: Object.keys(bySector).map((k) => ({ label: SN[k], bg: st.secId === k ? 'var(--chip)' : 'var(--bg)', ink: st.secId === k ? 'var(--acc)' : 'var(--ink2)', bd: st.secId === k ? 'var(--acc)' : 'var(--line3)', pick: () => set({ secId: k }) })),
      namePick: base.map((p) => ({ label: p.name, bg: st.nameSym === p.sym ? 'var(--chip)' : 'var(--bg)', ink: st.nameSym === p.sym ? 'var(--acc)' : 'var(--ink2)', bd: st.nameSym === p.sym ? 'var(--acc)' : 'var(--line3)', pick: () => set({ nameSym: p.sym }) })),
      impRows: imp.map((x) => ({ name: x.p.name, shock: x.s ? sgn(x.s, 0, '%') : '—', v: x.v ? (x.v > 0 ? '+' : '−') + num(x.v, 0) : '0', ink: tone(x.v), bw: ((Math.abs(x.v) / maxImp) * 100).toFixed(1) + '%', bar: x.v < 0 ? 'var(--dn)' : 'var(--up)' })),
      impTot: (impTot >= 0 ? '+' : '−') + num(impTot, 0) + ' SAR', impPct: sgn((impTot / total) * 100, 2, '% of portfolio'), impInk: tone(impTot),
      riskNote: scen === 'market' ? 'Assumes every holding moves with the market (β = 1). Real betas need price history, which this prototype does not have.' : 'Only the selected ' + (scen === 'sector' ? 'sector' : 'stock') + ' moves; everything else is unchanged.',
      riskTiles: riskTiles,
      fxText: st.fxText || '', onFxText: (e) => set({ fxText: e.target.value }), fxKey: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.setState({ fxText: e.target.value }); setTimeout(genFx, 0); } },
      genFx: genFx, fxBusy: !!st.fxBusy, fxIdle: !st.fxBusy, fxMsg: st.fxMsg || '', hasFxMsg: !!st.fxMsg, fxExamples: fxExamples,
      hasDraft: !!fxDraft, fxExpr: fxDraft, onFxExpr: (e) => set({ fxExpr: e.target.value, fxVia: st.fxVia === 'manual' ? 'manual' : st.fxVia }),
      fxName: st.fxName || 'AI column', onFxName: (e) => set({ fxName: e.target.value }), fxExplain: st.fxExplain || '', fxVia: st.fxVia === 'claude' ? '✦ Claude' : st.fxVia === 'manual' ? 'Edited by you' : 'Offline AI',
      draftStatus: !draftComp ? '' : draftComp.err ? '✕ ' + draftComp.err : draftComp.bool ? '✓ Flag · ' + draftMatches.length + ' match' + (draftMatches.length === 1 ? '' : 'es') + (draftMatches.length ? ': ' + draftMatches.join(', ') : '') : '✓ Value column', draftInk: draftComp && draftComp.err ? 'var(--dn)' : 'var(--up)',
      addDraft: () => { if (fxDraft) { addCol({ name: st.fxName || 'AI column', expr: fxDraft, explain: st.fxExplain || '', via: st.fxVia || 'ai' }); } },
      colList: colList, fields: this.fieldDefs().map((f) => ({ k: f[0], tip: f[1], pick: () => set({ fxExpr: (fxDraft ? fxDraft + ' ' : '') + f[0] }) })),
      openBuilder: () => goto('formula'), openWatch: () => goto('watch'),
      pm: (() => {
        const pmS = st.pmenu; const h = pmS ? base.find((p) => p.sym === pmS.sym) : null;
        if (!h) { return { open: false }; }
        const close = () => set({ pmenu: null });
        const askQ = (q) => () => { set({ pmenu: null }); ask(q); };
        return {
          open: true, x: pmS.x + 'px', y: pmS.y + 'px', close: close, sym: h.sym, name: h.name,
          line: num(h.qty, 0) + ' sh · ' + money(h.value) + ' SAR · ' + num(h.weight, 1) + '%', pnl: (h.pnl >= 0 ? '+' : '−') + num(h.pnl, 0) + ' (' + sgn(h.pnl_pct, 1, '%') + ')', pnlInk: tone(h.pnl),
          ai: [['Explain this position', 'Explain my ' + h.name + ' position'], ['What are the risks?', 'What are the risks of my ' + h.name + ' position?'], ["Today's move & cash flow", "What happened to " + h.name + ' today and what does the cash flow say?'], ['What if I trim it to 20%?', 'What if I trim ' + h.name + ' to 20%?'], ['Ask anything…', '']].map((q) => ({ label: q[0], pick: q[1] ? askQ(q[1]) : () => set({ pmenu: null, tab: 'ask' }) })),
          more: [['ƒx', 'Create an AI column…', () => set({ pmenu: null, tab: 'fx', fxText: '' })], ['⚠', 'Stress test ' + h.name + ' −15%', () => set({ pmenu: null, tab: 'risk', scen: 'name', nameSym: h.sym, nameShock: -15 })], ['⚖', 'Rebalance (cap 20%)', () => set({ pmenu: null, tab: 'rebal', model: 'cap20' })], ['↗', 'Open Market Watch', () => { set({ pmenu: null }); goto('watch'); }]].map((m) => ({ ic: m[0], label: m[1], pick: m[2] }))
        };
      })(),
      toastOn: !!st.toast, toastText: st.toast ? st.toast.text : ''
    };
  }
}


return Component;
})() };
