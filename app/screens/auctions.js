VIEWS['auctions'] = { label: "Auctions", cls: (function () {

class Component extends DCLogic {
  state = {
    theme: 'bright', phase: 'open', step: 0, sel: '1120', q: '', sector: 'all', dir: 'all', imb: 'all', minVal: 0, minMove: 0, onlyMine: false,
    sortKey: 'value', sortDir: -1, toast: null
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

  tickSize(p) { return p < 25 ? 0.01 : p < 50 ? 0.02 : p < 100 ? 0.05 : 0.1; }

  rng(seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
    let a = h >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Synthetic auction book centred on a real 08-Oct anchor price. Orders: [side 'B'|'S', price|null(market), qty]
  book(r, phase, step) {
    const anchor = phase === 'open' ? r[13] : r[3];
    if (!anchor || !r[10]) { return []; }
    const t = this.tickSize(anchor);
    const R = this.rng(r[0] + phase);
    const share = phase === 'open' ? 0.04 : 0.11;
    const target = Math.max(200, r[10] * share);
    const thin = r[10] < 5000;
    const drift = phase === 'open' ? 0 : Math.round((R() - 0.5) * 4);
    const orders = [];
    const add = (rr, n, k) => {
      for (let i = 0; i < n; i++) {
        const side = rr() < 0.5 ? 'B' : 'S';
        const off = Math.round((rr() - 0.5) * 12);
        let px = anchor + (off + drift) * t;
        if (thin) { px = side === 'B' ? anchor - (2 + Math.floor(rr() * 5)) * t : anchor + (2 + Math.floor(rr() * 5)) * t; }
        else if (side === 'B' && off > 3) { px = anchor + (drift + Math.floor(rr() * 4)) * t; } else if (side === 'S' && off < -3) { px = anchor + (drift - Math.floor(rr() * 4)) * t; }
        const qty = Math.max(1, Math.round((target / (n * 0.5)) * (0.2 + rr() * 1.6) * k));
        const market = !thin && rr() < 0.06 && phase === 'close';
        orders.push([side, market ? null : Number(px.toFixed(2)), qty]);
      }
    };
    add(R, 34, 1);
    for (let s = 1; s <= step; s++) { add(this.rng(r[0] + phase + 's' + s), 5, 0.6); }
    return orders;
  }

  // Uncrossing: 1 max executable volume, 2 min surplus, 3 market pressure, 4 closest to reference. Static limits ±10% of reference.
  // 1.9 (item 12): the static limits come from the PREVIOUS CLOSE (±10% Main Market, ±30% Nomu), not from the reference
  // price — for the closing auction the reference is the last trade, and limits taken from it cut off valid closing prices
  uncross(orders, ref, lim) {
    const lo = lim && lim.lo > 0 ? lim.lo : ref * 0.9; const hi = lim && lim.hi > 0 ? lim.hi : ref * 1.1;
    const prices = Array.from(new Set(orders.filter((o) => o[1] != null).map((o) => o[1]))).filter((p) => p >= lo - 1e-9 && p <= hi + 1e-9).sort((a, b) => a - b);
    const mB = orders.filter((o) => o[0] === 'B' && o[1] == null).reduce((t, o) => t + o[2], 0);
    const mS = orders.filter((o) => o[0] === 'S' && o[1] == null).reduce((t, o) => t + o[2], 0);
    const lv = prices.map((p) => {
      const buy = orders.filter((o) => o[0] === 'B' && o[1] != null && Math.abs(o[1] - p) < 1e-9).reduce((t, o) => t + o[2], 0);
      const sell = orders.filter((o) => o[0] === 'S' && o[1] != null && Math.abs(o[1] - p) < 1e-9).reduce((t, o) => t + o[2], 0);
      const cb = mB + orders.filter((o) => o[0] === 'B' && o[1] != null && o[1] >= p - 1e-9).reduce((t, o) => t + o[2], 0);
      const cs = mS + orders.filter((o) => o[0] === 'S' && o[1] != null && o[1] <= p + 1e-9).reduce((t, o) => t + o[2], 0);
      return { p: p, buy: buy, sell: sell, cb: cb, cs: cs, ex: Math.min(cb, cs), sur: cb - cs };
    });
    const maxEx = lv.reduce((m, l) => Math.max(m, l.ex), 0);
    const bestBid = orders.filter((o) => o[0] === 'B' && o[1] != null).reduce((m, o) => Math.max(m, o[1]), 0);
    const bestAsk = orders.filter((o) => o[0] === 'S' && o[1] != null).reduce((m, o) => Math.min(m, o[1]), Infinity);
    if (!maxEx) { return { cross: false, levels: lv, bestBid: bestBid, bestAsk: isFinite(bestAsk) ? bestAsk : 0, rule: 0, mB: mB, mS: mS }; }
    let c = lv.filter((l) => l.ex === maxEx); let rule = 1;
    if (c.length > 1) { const ms = Math.min(...c.map((l) => Math.abs(l.sur))); c = c.filter((l) => Math.abs(l.sur) === ms); rule = 2; }
    if (c.length > 1) {
      if (c.every((l) => l.sur > 0)) { c = [c[c.length - 1]]; rule = 3; } else if (c.every((l) => l.sur < 0)) { c = [c[0]]; rule = 3; }
    }
    if (c.length > 1) { const md = Math.min(...c.map((l) => Math.abs(l.p - ref))); c = c.filter((l) => Math.abs(l.p - ref) === md); rule = 4; }
    const w = c[0];
    return { cross: true, price: w.p, vol: w.ex, sur: w.sur, levels: lv, bestBid: bestBid, bestAsk: isFinite(bestAsk) ? bestAsk : 0, rule: rule, mB: mB, mS: mS, cands: lv.filter((l) => l.ex === maxEx).length };
  }

  flash(text) {
    const id = (this.__tid || 0) + 1; this.__tid = id;
    this.setState({ toast: { text: text, id: id } });
    setTimeout(() => { const t = (this.state || {}).toast; if (t && t.id === id) { this.setState({ toast: null }); } }, 3500);
  }

  // ---------- Language: English / Arabic (RTL). Shared by every board; the choice is kept in localStorage 'sts.lang'. ----------
  __i18nBoot() {
    const me = this;
    const DICT = {"% Change": "نسبة التغير", "% CHG": "نسبة التغير", "ALBILAD": "البلاد", "ALINMA": "الإنماء", "All": "الكل", "ALL": "الكل", "All sectors": "جميع القطاعات", "ALRAJHI": "الراجحي", "AMLAK": "أملاك", "ASTRA INDUSTRIAL": "أسترا الصناعية", "Auctions": "المزادات", "Banks": "البنوك", "BAWAN": "بوان", "Bid": "الطلب", "BID": "الطلب", "BID ·": "الطلب ·", "BJAZ": "الجزيرة", "BRIGHT": "فاتح", "BUY": "شراء", "Buy": "شراء", "BUY {0}": "شراء {0}", "BUY {0} · {1} @ {2}": "شراء {0} · {1} @ {2}", "Capital Goods": "السلع الرأسمالية", "Change": "التغير", "CHG": "التغير", "Close": "إغلاق", "CLOSE": "الإغلاق", "DARK": "داكن", "Financial Services": "الخدمات المالية", "High": "الأعلى", "Language": "اللغة", "Last": "آخر سعر", "LAST": "آخر سعر", "Low": "الأدنى", "MAADEN": "معادن", "Main Market": "السوق الرئيسية", "Market": "السوق", "Market Watch": "مراقبة السوق", "Materials": "المواد الأساسية", "MEPCO": "ميبكو", "My Watch": "قائمتي", "My Watch · {0}": "قائمتي · {0}", "OFFER": "العرض", "OFFER ·": "العرض ·", "OPEN": "الافتتاح", "Open": "الافتتاح", "PREV": "السابق", "PRICE": "السعر", "Price": "السعر", "QTY": "الكمية", "Qty": "الكمية", "SELL": "بيع", "Sell": "بيع", "SELL {0}": "بيع {0}", "SELL {0} · {1} @ {2}": "بيع {0} · {1} @ {2}", "SNB": "الأهلي", "Sym": "الرمز", "Symbol": "الرمز", "SYMBOL ▲": "الرمز ▲", "TADAWUL GROUP": "مجموعة تداول", "TAKWEEN": "تكوين", "TDWL · MAIN MARKET": "TDWL · السوق الرئيسية", "Theoretical": "السعر النظري", "TIME": "الوقت", "Time": "الوقت", "Turnover": "القيمة", "VOL": "الكمية", "VOLUME": "الكمية", "Volume": "الكمية", "WATCH": "المراقبة", "{0} AM": "{0} ص", "{0} rows": "{0} صف", "{0} SNB · {1} ({2})": "{0} الأهلي · {1} ({2})", "{0} · {1} ORD · {2}": "{0} · {1} أمر · {2}", "Banks {0}": "البنوك {0}", "Best bid": "أفضل طلب", "Cash": "النقد", "LARGEST": "الأكبر", "LAST ▼": "آخر سعر ▼", "MARKET WATCH": "مراقبة السوق", "QTY ▼": "الكمية ▼", "SYMBOL": "الرمز", "SYMBOL ▼": "الرمز ▼", "{0} of {1}": "{0} من {1}", "{0} SAR": "{0} ريال", "{0} sectors": "{0} قطاعات", "{0} sh · {1} SAR · {2}": "{0} سهم · {1} ريال · {2}", "{0} weight": "وزن {0}", "% CHG ▼": "نسبة التغير ▼", "+ AUCTION ORDER": "+ أمر مزاد", "AGGREGATED AUCTION BOOK": "سجل المزاد المجمّع", "ANY": "الكل", "AUCT. BID": "طلب المزاد", "AUCT. OFFER": "عرض المزاد", "Best bid {0} · best offer {1}": "أفضل طلب {0} · أفضل عرض {1}", "Biggest gap-ups": "أكبر الفجوات الصاعدة", "BUY QTY": "كمية الشراء", "BUY SURPLUS": "فائض الشراء", "Buy {0}": "شراء {0}", "CHG ▼": "التغير ▼", "Closest to reference {0}": "الأقرب إلى المرجع {0}", "CLOSING AUCTION": "مزاد الإغلاق", "Consumer Durables": "السلع طويلة الأجل", "CONTINUOUS TRADING": "التداول المستمر", "CUM. BUY": "الشراء التراكمي", "CUM. SELL": "البيع التراكمي", "Cumulative demand and supply curves with the theoretical price": "منحنيات الطلب والعرض التراكمية مع السعر النظري", "DEMAND vs SUPPLY": "الطلب مقابل العرض", "DIRECTION": "الاتجاه", "EXECUTABLE": "قابل للتنفيذ", "GAP DOWN": "فجوة هابطة", "GAP UP": "فجوة صاعدة", "Heavy sell surplus": "فائض بيع كبير", "HOW THE PRICE IS SET": "كيف يُحدَّد السعر", "IMBALANCE": "الاختلال", "IMBALANCE ▼": "الاختلال ▼", "IN AUCTION": "في المزاد", "LARGEST SURPLUS": "أكبر فائض", "Market orders": "أوامر بسعر السوق", "Market pressure": "ضغط السوق", "MARKET TIME": "وقت السوق", "Maximise executable volume": "تعظيم الكمية القابلة للتنفيذ", "Minimise the surplus": "تقليل الفائض", "MOVE": "الحركة", "NO MATCH": "لا يوجد تطابق", "No match yet": "لا يوجد تطابق بعد", "NO ORDERS": "لا توجد أوامر", "No overlap between bids and offers": "لا يوجد تداخل بين الطلبات والعروض", "No symbols match these filters.": "لا توجد رموز تطابق عوامل التصفية هذه.", "No theoretical price: the highest bid is below the lowest offer": "لا يوجد سعر نظري: أعلى طلب أقل من أدنى عرض", "Not needed": "غير مطلوب", "OPENING AUCTION": "مزاد الافتتاح", "Orders in book": "الأوامر في السجل", "Other": "أخرى", "PRESETS": "إعدادات مسبقة", "PREV CLOSE": "الإغلاق السابق", "Price set by rule {0}: Highest executable volume": "تم تحديد السعر بالقاعدة {0}: أعلى كمية قابلة للتنفيذ", "Prototype — auction order ticket for {0} (limit orders only in the opening auction)": "نموذج أولي — تذكرة أمر مزاد لـ {0} (أوامر محددة السعر فقط في مزاد الافتتاح)", "Reference (last)": "المرجع (آخر سعر)", "Reference (prev close)": "المرجع (الإغلاق السابق)", "RESET ·": "إعادة ضبط ·", "Sample auction books (synthetic orders around the real {0}-Oct open / last) · the price engine follows the Tadawul uncrossing rules": "سجلات مزاد عينة (أوامر افتراضية حول الافتتاح / آخر سعر الفعلي في {0}-أكتوبر) · محرك السعر يتبع قواعد تداول لسعر التوازن", "SAR if uncrossed now": "ريال عند التوازن الآن", "Search symbol": "ابحث عن رمز", "SECTOR": "القطاع", "SELL QTY": "كمية البيع", "SELL SURPLUS": "فائض البيع", "Sell {0}": "بيع {0}", "Snapshot": "لقطة", "Static limits": "حدود ثابتة", "STATUS": "الحالة", "SURPLUS": "الفائض", "Surplus": "الفائض", "SURPLUS > {0}": "الفائض > {0}", "SURPLUS ▼": "الفائض ▼", "Symbol or name": "الرمز أو الاسم", "THEO. ADVANCE / DECLINE": "الارتفاع / الانخفاض النظري", "THEO. CLOSE": "الإغلاق النظري", "THEO. CLOSE ▼": "الإغلاق النظري ▼", "THEO. OPEN": "الافتتاح النظري", "THEO. VALUE": "القيمة النظرية", "Theo. value": "القيمة النظرية", "THEO. VALUE ▼": "القيمة النظرية ▼", "THEO. VOLUME": "الكمية النظرية", "Theo. volume": "الكمية النظرية", "THEO. VOLUME ▼": "الكمية النظرية ▼", "THEORETICAL AUCTIONS": "المزادات النظرية", "TOP THEO. GAINER": "الأعلى ارتفاعًا نظريًا", "TOP THEO. LOSER": "الأعلى انخفاضًا نظريًا", "TRADE AT LAST": "التداول عند سعر الإغلاق", "UNCHANGED": "دون تغيير", "Uncross at a random moment between {0} and {1}": "التوازن في لحظة عشوائية بين {0} و{1}", "Uncross at a random moment up to {0} · then Trade at Last {1}–{2}": "التوازن في لحظة عشوائية حتى {0} · ثم التداول عند سعر الإغلاق {1}–{2}", "UNCROSS IN": "التوازن خلال", "Value ≥ 1M": "القيمة ≥ 1M", "{0} of {1} symbols": "{0} من {1} رمز", "{0} shares at {1} candidate price": "{0} سهم عند السعر المرشح {1}", "{0} with a theoretical price": "{0} لها سعر نظري", "{0}0s · {1} new orders per symbol": "{0}0 ث · {1} أوامر جديدة لكل رمز", "{0}5s · {1} new orders per symbol": "{0}5 ث · {1} أوامر جديدة لكل رمز", "▶ STEP {0}5s": "▶ خطوة {0}5 ث", "★ My Watch only": "★ قائمتي فقط", "✕ CLEAR FILTERS": "✕ مسح عوامل التصفية", "EMA {0} close": "EMA {0} الإغلاق", "{0} close": "إغلاق {0}", "type": "اكتب", "Curve": "منحنى", "Text": "نص", "IND": "مؤشر", "Logic ▾": "المنطق ▾", "Math ▾": "رياضيات ▾", "now {0}": "الآن {0}", "Number": "رقم", "off": "متوقف", "Price ▾": "السعر ▾", "Search": "بحث", "TO": "إلى", "Value": "القيمة", "{0} trade · {1}": "{0} صفقة · {1}", "— Price —": "— السعر —", "— Value —": "— القيمة —", "✦ AI": "✦ ذكاء اصطناعي", "CHANGE": "تغيير", "for": "مقابل", "{0}–{1} kg": "{0}–{1} كجم", "+ Text": "+ نص", "+ ✦ AI": "+ ✦ ذكاء اصطناعي", "Best": "الأفضل", "CLEAR": "مسح", "From": "من", "Last {0} min": "آخر {0} دقيقة", "Last {0} min · {1} cols": "آخر {0} دقيقة · {1} أعمدة", "Mar": "مارس", "Oct": "أكتوبر", "Oct-{0}": "أكتوبر-{0}", "Open the Market Watch board on the canvas": "افتح لوحة مراقبة السوق على مساحة العمل", "Static": "ثابت", "To": "إلى", "Value ≥ {0}": "القيمة ≥ {0}", "Volume {0}": "الكمية {0}", "{0} up · {1} down": "{0} مرتفع · {1} منخفض", "{0} · ALBILAD": "{0} · البلاد", "{0} · ALINMA": "{0} · الإنماء", "{0} · ALRAJHI": "{0} · الراجحي", "{0} · MAADEN": "{0} · معادن", "{0} · SNB": "{0} · الأهلي", "{0} · TADAWUL GROUP": "{0} · مجموعة تداول", "{0}-Oct-{1}": "{0}-أكتوبر-{1}", "{0}-Oct-{1} ·": "{0}-أكتوبر-{1} ·", "{0}-Oct-{1} · {2} – {3}": "{0}-أكتوبر-{1} · {2} – {3}", "▶ STEP +15s": "▶ خطوة +15 ث", "RSI({0}) between {1} and {2}": "RSI({0}) بين {1} و {2}", "is below": "أدنى من", "sig": "إشارة", "vs {0}": "مقابل {0}", "{0} / {1} pass": "{0} / {1} مستوفٍ", "{0} HI": "{0} الأعلى", "{0} LO": "{0} الأدنى", "{0} min": "{0} دقيقة", "All sectors · {0}": "جميع القطاعات · {0}", "All · {0}": "الكل · {0}", "Banks · {0}": "البنوك · {0}", "Capital Goods · {0}": "السلع الرأسمالية · {0}", "Financial Services · {0}": "الخدمات المالية · {0}", "Materials · {0}": "المواد الأساسية · {0}", "TASI sector": "قطاع TASI", "columns ·": "أعمدة ·", "rules": "قواعد", "shown": "معروض", "symbols": "رموز", "{0} symbols": "{0} رمز", "⁦shown⁩": "⁦معروضة⁩", "⁦{0} symbols⁩": "⁦{0} رمز⁩", "#{0} %K({1}) is below {2}": "#{0} ‏%K({1}) أقل من {2}", "#{0} RSI({1}) is below {2}": "#{0} RSI({1}) أقل من {2}", "%K({0}) is below {1}": "%K({0}) أقل من {1}", "AI ≥ {0}": "ذكاء اصطناعي ≥ {0}", "AND": "و", "Cash {0} SAR": "النقد {0} ريال", "RSI({0}) is below {1}": "RSI({0}) أقل من {1}", "Reference": "المرجع", "TDWL · {0}-Oct-{1} {2}": "TDWL · {0}-أكتوبر-{1} {2}", "and": "و", "at": "عند", "below": "أدنى من", "is below (<)": "أدنى من (<)", "of {0} symbols": "من {0} رمز", "then": "ثم", "{0} ALINMA · {1} SAR · {2} · P&L {3} · today {4}": "{0} الإنماء · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ALRAJHI · {1} SAR · {2} · P&L {3} · today {4}": "{0} الراجحي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ASTRA INDUSTRIAL · {1} SAR · {2} · P&L {3} · today {4}": "{0} أسترا الصناعية · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MAADEN · {1} SAR · {2} · P&L {3} · today {4}": "{0} معادن · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MEPCO · {1} SAR · {2} · P&L {3} · today {4}": "{0} MEPCO · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} TADAWUL GROUP · {1} SAR · {2} · P&L {3} · today {4}": "{0} مجموعة تداول · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} of {1} shown": "عرض {0} من {1}", "{0} presets": "{0} إعدادات مسبقة", "{0} · cap {1}": "{0} · الحد الأقصى {1}", "Big ≥": "كبيرة ≥", "Click": "انقر", "Cumulative": "تراكمي", "IN {0}": "في {0}", "Vol": "الكمية", "symbols ·": "رمز ·", "{0} s": "{0} ث", "{0} tr": "{0} صفقة", "· now": "· الآن", "★ My Watch": "★ قائمتي", "Trade": "تداول", "RIBL": "الرياض", "NASEEJ": "نسيج", "SHAKER": "شاكر", "ASLAK": "أسلاك", "SHL": "دار التمليك", "BCI": "الكيميائية الأساسية", "EIC": "صناعات كهربائية", "Price set by rule {0}: Smallest surplus among equal volumes": "السعر محدد بالقاعدة {0}: أقل فائض بين الكميات المتساوية", "Price set by rule {0}: Market pressure (surplus all on one side)": "السعر محدد بالقاعدة {0}: ضغط السوق (الفائض كله في جانب واحد)", "Price set by rule {0}: Closest to the reference price": "السعر محدد بالقاعدة {0}: الأقرب إلى السعر المرجعي", "Math": "رياضيات", "Logic": "منطق", "{0} trade": "{0} صفقة", "Buy {0} SAR": "شراء {0} ريال", "Sell {0} SAR": "بيع {0} ريال", "{0} shown": "{0} معروض", "{0} columns · {1} rules": "{0} أعمدة · {1} قواعد", "OK": "موافق", "panel": "لوحة", "{0} hidden": "{0} مخفي", "Orders": "الأوامر", "move": "تنقّل", "close": "إغلاق", "Me": "حسابي", "Watch": "المراقبة", "▸ TASI": "▸ تاسي", "MARKET": "السوق", "All {0}": "الكل {0}", "Portfolio ✦ AI": "المحفظة ✦ ذكاء اصطناعي", "Pro Chart": "الرسم البياني المتقدم", "Menu map": "خريطة القوائم", "Studies library": "مكتبة المؤشرات", "Formula builder": "منشئ المعادلات", "Profile": "الملف الشخصي", "DirectFN · TDWL design prototype · data from {0}-Oct-{1} screenshots": "DirectFN · نموذج تصميم لتداول · بيانات من لقطات شاشة {0}-أكتوبر-{1}", "File": "ملف", "Tools": "الأدوات", "Settings": "الإعدادات", "Row menu": "قائمة الصف", "{0} holding shows strong net cash outflow": "سهم واحد ({0}) يُظهر تدفقاً نقدياً خارجاً قوياً", "{0} positions are more than {1} below cost": "{0} مراكز تقل بأكثر من {1} عن التكلفة", "ALL SECTORS": "كل القطاعات", "Inputs & vars": "المدخلات والمتغيرات", "Indicators": "المؤشرات", "Actions": "إجراءات", "{0} order signals": "{0} إشارات أوامر", "fills at the next bar's open": "التنفيذ عند افتتاح الشمعة التالية", "{0} trades": "{0} صفقات", "HEAVY INFLOW": "دخول سيولة كبير", "CLOSE AT HIGH": "إغلاق عند الأعلى", "LAST PIVOT STILL FORMING": "آخر قمة/قاع لم يكتمل بعد", "REGULAR FLAT": "تصحيح مسطح منتظم", "FIT {0}": "التطابق {0}", "Albilad MSCI Saudi Growth ETF": "صندوق البلاد إم إس سي آي للنمو السعودي المتداول", "{0} holdings show strong net cash outflow": "{0} أسهم تظهر صافي تدفق نقدي خارج قوي", "{0} position is more than {1} below cost": "مركز {0} أقل من التكلفة بأكثر من {1}", "{0} unchanged vs prev close": "{0} دون تغيير مقابل الإغلاق السابق", "Surplus buy {0}": "فائض شراء {0}", "Surplus sell {0}": "فائض بيع {0}", "Quote": "الأسعار", "Analyze": "تحليل", "Help": "المساعدة", "Export…  XLSX · CSV · JSON · PDF": "تصدير…  XLSX · CSV · JSON · PDF", "Link to Excel (live)": "ربط مع Excel (مباشر)", "{0} cols": "{0} أعمدة", "Reports": "التقارير", "Report list": "قائمة التقارير", "Build your report": "أنشئ تقريرك", "✦ Build a report with AI": "✦ أنشئ تقريراً بالذكاء الاصطناعي", "Open the Smart Ticker · Reports board on the canvas": "افتح لوحة التقارير في Smart Ticker على مساحة التصميم", "Scanner": "الماسح", "Screener": "الماسح", "{0} criteria": "{0} شروط", "{0} added to My Watch": "تمت إضافة {0} إلى قائمتي", "Open the Smart Ticker · Scanner board on the canvas": "افتح لوحة الماسح في Smart Ticker على مساحة التصميم", "last {0} daily bars (SAMPLE history)": "آخر {0} شمعة يومية (سجل تاريخي تجريبي)", "today, {0}-minute bars (prototype feed)": "اليوم، شموع {0} دقيقة (بيانات النموذج الأولي)", "e.g. Banks above the {0}-day SMA with RSI under {1} and net inflow": "مثال: البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "Banks above the {0}-day SMA with RSI under {1} and net inflow": "البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "TOTAL": "الإجمالي", "Sector": "القطاع", "Description": "الوصف", "Flags": "العلامات", "Cash Out T/O": "قيمة السيولة الخارجة", "{0} of {1} columns shown": "{0} من {1} عمود معروض", "Filter: ALL · {0}": "تصفية: الكل · {0}", "View size": "حجم العرض", "Small view: compact rows and small text": "عرض صغير: صفوف مضغوطة ونص صغير", "Medium view: standard rows and text": "عرض متوسط: صفوف ونص قياسيان", "Large view: tall rows and large text": "عرض كبير: صفوف أطول ونص كبير", "+ ADD ITEM": "+ إضافة عنصر", "+ NEW MENU": "+ قائمة جديدة", "+ SECTION": "+ قسم", "+ SUB-ITEM": "+ عنصر فرعي", "AI market summary": "ملخص السوق بالذكاء الاصطناعي", "ALT KEY LETTER (UNDERLINED)": "حرف مفتاح Alt (المسطّر)", "APPLY {0}": "تطبيق {0}", "Action": "الإجراء", "All markets": "كل الأسواق", "BUILD": "إنشاء", "✦ BUILD": "✦ إنشاء", "Bright / dark theme": "المظهر الفاتح / الداكن", "Bright theme": "المظهر الفاتح", "Dark theme": "المظهر الداكن", "Built-in trading panel: its contents are fixed.": "لوحة التداول المدمجة: محتواها ثابت.", "Buy order ticket": "تذكرة أمر شراء", "Sell order ticket": "تذكرة أمر بيع", "Cash flow detail quote window": "نافذة عرض أسعار التدفق النقدي", "Clear shortcut": "مسح الاختصار", "Click, then press the keys": "انقر ثم اضغط المفاتيح", "Clicking it opens a clear “not connected yet” notice instead of made-up data. Point it at a working action to make it useful, or hide it.": "عند النقر عليه يظهر تنبيه واضح «غير متصل بعد» بدلاً من بيانات مختلقة. اربطه بإجراء يعمل ليصبح مفيداً، أو أخفِه.", "Close (Esc)": "إغلاق (Esc)", "Close Menu Studio": "إغلاق استوديو القوائم", "Close all windows": "إغلاق كل النوافذ", "DELETE": "حذف", "DELETE MENU": "حذف القائمة", "DELETE SECTION": "حذف القسم", "DISCARD": "تجاهل", "Default": "الافتراضي", "Delete profile": "حذف الملف", "Depth by order window": "نافذة العمق حسب الأوامر", "Depth by price window": "نافذة العمق حسب السعر", "Detail quote window": "نافذة عرض السعر التفصيلي", "Time and Sales window": "نافذة سجل الصفقات", "Describe the menu you want": "صف القائمة التي تريدها", "Describe the menu you want, in English or Arabic… e.g. “Create a Research menu with News, Corporate actions and Scanner”": "صف القائمة التي تريدها بالعربية أو الإنجليزية… مثال: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات والماسح»", "Design your own main menu and sub menus · saved for you on this computer · the menu bar above updates live": "صمّم قائمتك الرئيسية وقوائمك الفرعية · تُحفظ لك على هذا الجهاز · شريط القوائم في الأعلى يتحدث مباشرة", "EXPORT .JSON": "تصدير JSON.", "IMPORT .JSON": "استيراد JSON.", "Edit this menu's name": "تعديل اسم هذه القائمة", "Empty section · drop an item here or add one": "قسم فارغ · أسقط عنصراً هنا أو أضف عنصراً", "Export your menu as a .json file to keep a backup or give it to a colleague. Importing replaces your current menu; Undo brings it back.": "صدّر قائمتك كملف ‎.json‎ للاحتفاظ بنسخة احتياطية أو مشاركتها مع زميل. الاستيراد يستبدل قائمتك الحالية، ويمكن استعادتها بالتراجع.", "Export… XLSX · CSV · JSON · PDF": "تصدير… XLSX · CSV · JSON · PDF", "Focus mode": "وضع التركيز", "Full Smart Ticker menu": "قائمة Smart Ticker الكاملة", "Go back to the Smart Ticker default menu": "العودة إلى القائمة الافتراضية", "Grid view": "عرض الجدول", "HIDE": "إخفاء", "HIDE FROM MENU BAR": "إخفاء من شريط القوائم", "HIDE FROM MY MENU": "إخفاء من قائمتي", "HIDE SECTION": "إخفاء القسم", "SHOW": "إظهار", "SHOW ON MENU BAR": "إظهار في شريط القوائم", "SHOW SECTION": "إظهار القسم", "Heat map view": "عرض الخريطة الحرارية", "Hide everything not connected yet": "إخفاء كل ما هو غير متصل بعد", "Hide from the menu": "إخفاء من القائمة", "Hide from the menu bar": "إخفاء من شريط القوائم", "Show in the menu": "إظهار في القائمة", "Show on the menu bar": "إظهار في شريط القوائم", "Hide or show this section": "إخفاء أو إظهار هذا القسم", "Highlight rules": "قواعد التمييز", "Interface": "الواجهة", "KEYBOARD SHORTCUT": "اختصار لوحة المفاتيح", "Keyboard shortcut": "اختصار لوحة المفاتيح", "Large (L)": "كبير (L)", "Medium (M)": "متوسط (M)", "Small (S)": "صغير (S)", "Live from Excel workbook…": "مباشر من ملف Excel…", "MENU": "قائمة", "MENU BAR": "شريط القوائم", "MENU ITEM": "عنصر قائمة", "MENU · BUILT-IN TRADING PANEL": "قائمة · لوحة التداول المدمجة", "MY MENU PROFILES": "ملفات قوائمي", "Market Watch columns": "أعمدة مراقبة السوق", "Market Watch layouts": "تخطيطات مراقبة السوق", "Market Watch look & space": "مظهر ومساحة مراقبة السوق", "Market, Trade, Quote, Tools and Settings with working items": "السوق والتداول والأسعار والأدوات والإعدادات مع العناصر العاملة فقط", "Menu Studio": "استوديو القوائم", "Menu Studio…": "استوديو القوائم…", "Menu Studio: design your own menus (Ctrl+Shift+M)": "استوديو القوائم: صمّم قوائمك بنفسك (Ctrl+Shift+M)", "Menu reset to the Smart Ticker default": "أُعيدت القائمة إلى الوضع الافتراضي", "Minimal": "مختصرة", "Move left": "تحريك لليسار", "Move right": "تحريك لليمين", "Move section down": "تحريك القسم لأسفل", "Move section up": "تحريك القسم لأعلى", "Move up": "تحريك لأعلى", "Move down": "تحريك لأسفل", "NAME · ARABIC": "الاسم · بالعربية", "NAME · ENGLISH": "الاسم · بالإنجليزية", "NOT CONNECTED YET": "غير متصل بعد", "Name in Arabic": "الاسم بالعربية", "Name in English": "الاسم بالإنجليزية", "New menu": "قائمة جديدة", "New section": "قسم جديد", "New item": "عنصر جديد", "New sub item": "عنصر فرعي جديد", "No saved profiles yet. Save your current menu to switch between set-ups in one click.": "لا توجد ملفات محفوظة بعد. احفظ قائمتك الحالية لتتنقل بين الإعدادات بنقرة واحدة.", "Not connected yet": "غير متصل بعد", "Open a web link": "فتح رابط ويب", "PRESS KEYS…": "اضغط المفاتيح…", "PROFILES & TEMPLATES": "الملفات والقوالب", "PROPOSAL · Offline assistant": "المقترح · المساعد دون اتصال", "PROPOSAL": "المقترح", "Offline assistant": "المساعد دون اتصال", "Profile name": "اسم الملف", "Profile name, e.g. Morning session": "اسم الملف، مثل: جلسة الصباح", "Put it in the sub-menu of the item above": "ضعه في القائمة الفرعية للعنصر الذي فوقه", "SECTION": "قسم", "SHARE OR BACK UP": "مشاركة أو نسخ احتياطي", "START FROM A TEMPLATE": "ابدأ من قالب", "Show My Watch": "عرض قائمتي", "Show all symbols": "عرض كل الرموز", "Switch English / Arabic": "التبديل بين الإنجليزية والعربية", "Switch bright / dark theme": "التبديل بين المظهر الفاتح والداكن", "THINKING…": "جارٍ التفكير…", "Take it out of the sub-menu": "إخراجه من القائمة الفرعية", "This function is not connected to a data source in this version of Smart Ticker, so nothing is shown rather than made-up numbers. It will work once its DirectFN feed is linked. You can hide it, or point the menu item at something that works, in Menu Studio.": "هذه الوظيفة غير مربوطة بمصدر بيانات في هذا الإصدار من Smart Ticker، لذلك لا يُعرض شيء بدلاً من أرقام مختلقة. ستعمل عند ربط خدمة بيانات DirectFN الخاصة بها. يمكنك إخفاؤها، أو ربط عنصر القائمة بوظيفة تعمل، من استوديو القوائم.", "This is the built-in trading panel (BUY / SELL, account figures, live/paper mode and {0}+ order functions). You can rename it, give it an Alt letter, move it on the menu bar or hide it. Its contents stay fixed so order entry always works the same way.": "هذه لوحة التداول المدمجة (شراء / بيع، أرقام الحساب، الوضع الحقيقي/التجريبي وأكثر من {0} وظيفة للأوامر). يمكنك إعادة تسميتها أو تحديد حرف Alt لها أو نقلها في شريط القوائم أو إخفاؤها. يبقى محتواها ثابتاً لتعمل عملية إدخال الأوامر دائماً بالطريقة نفسها.", "Theoretical auctions": "المزادات النظرية", "Trading layout (restore windows)": "تخطيط التداول (استعادة النوافذ)", "Try it": "جرّبه", "View size L": "حجم العرض L", "View size M": "حجم العرض M", "View size S": "حجم العرض S", "WHAT IT DOES": "ماذا يفعل", "WORKING": "يعمل", "Working": "يعمل", "Watch lists": "قوائم المراقبة", "Working only": "العاملة فقط", "click a row to edit · drag rows between sections and onto menus at the left": "انقر على سطر لتعديله · اسحب الأسطر بين الأقسام أو إلى القوائم في الجانب", "drag to reorder": "اسحب لإعادة الترتيب", "e.g. Ctrl+Shift+S": "مثال: Ctrl+Shift+S", "{0} change applied to your menu": "تم تطبيق {0} تغيير على قائمتك", "{0} menu items are marked “not connected” · they show a ○ in the menus.": "{0} عنصراً معلّمة «غير متصل» · تظهر بعلامة ○ في القوائم.", "{0} menus · {1} items · {2} working · {3} not connected": "{0} قوائم · {1} عنصر · {2} يعمل · {3} غير متصل", "← OUT OF SUB-MENU": "← خارج القائمة الفرعية", "→ INTO SUB-MENU": "→ إلى قائمة فرعية", "↶ UNDO": "↶ تراجع", "↷ REDO": "↷ إعادة", "⌨ RECORD": "⌨ تسجيل", "▶ TRY IT": "▶ جرّبه", "○ NOT CONNECTED": "○ غير متصل", "○ NOT CONNECTED YET": "○ غير متصل بعد", "● WORKING": "● يعمل", "✎ MENU STUDIO": "✎ استوديو القوائم", "✎ OPEN MENU STUDIO": "✎ فتح استوديو القوائم", "✦ AI MENU BUILDER": "✦ منشئ القوائم بالذكاء الاصطناعي", "RESET TO DEFAULT": "إعادة الضبط إلى الافتراضي", "SAVE CURRENT": "حفظ الحالي", "APPLY": "تطبيق", "✦ Claude": "✦ Claude", "Account": "الحساب", "Order list": "قائمة الأوامر", "Executed trades": "الصفقات المنفذة", "Buying power": "القوة الشرائية", "Workspace {0}": "مساحة العمل {0}", "Hidden from your menu · Menu Studio can show it again": "أُخفي من قائمتك · يمكن إظهاره من استوديو القوائم", "Right-click menu": "قائمة الزر الأيمن", "Deleted · Undo is in Menu Studio (Ctrl+Z there)": "تم الحذف · التراجع متاح في استوديو القوائم", "Menu layout imported": "تم استيراد تخطيط القوائم", "That file is not a Smart Ticker menu layout": "هذا الملف ليس تخطيط قوائم لـ Smart Ticker", "This item has no web link yet. Add one in Menu Studio.": "لا يوجد رابط لهذا العنصر بعد. أضفه من استوديو القوائم.", "WEB LINK": "رابط الويب", "Web link": "رابط ويب", "Menu Studio · design your own menus": "استوديو القوائم", "Screens": "الشاشات", "Windows": "النوافذ", "Markets": "الأسواق", "Excel & export": "Excel والتصدير", "Display": "العرض", "Not connected": "غير متصل", "Customize Market Watch": "تخصيص مراقبة السوق", "Ask PRO AI": "اسأل PRO AI", "Print": "طباعة", "The offline assistant did not understand that. Try: “Create a Research menu with News, Corporate actions and Scanner”, “Hide everything not connected”, “Move Reports to Market”, “Give Scanner the shortcut Ctrl+Shift+S”, “Put Tools first”.": "لم يفهم المساعد دون اتصال الطلب. جرّب: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات»، «Hide everything not connected»، «Move Reports to Market»، «Give Scanner the shortcut Ctrl+Shift+S»، «Put Tools first». (يفهم Claude أي صياغة عند توفره.)", "Theme": "المظهر", "Row density": "كثافة الصفوف", "Research": "الأبحاث", "Panel hidden": "تم إخفاء اللوحة", "Panels menu brings it back": "يمكن إعادتها من قائمة اللوحات", "View": "العرض", "View saved": "تم حفظ العرض", "Layout reset": "تمت إعادة ضبط التخطيط", "My view": "عرضي", "Focus panel": "إبراز اللوحة", "Show panel": "إظهار اللوحة", "Hide panel": "إخفاء اللوحة", "Holdings exported · STS_portfolio_holdings.csv": "تم تصدير الأسهم المملوكة · STS_portfolio_holdings.csv", "Download blocked in this view": "التنزيل محظور في هذا العرض", "commands": "أوامر", "{0} commands": "{0} أمر", "run": "تنفيذ", "done": "منجز", "{0} / {1} done": "{0} / {1} منجز", "Values in SAR · drag panel headers to arrange ·": "القيم بالريال · اسحب عناوين اللوحات لترتيبها ·", "for every command": "لكل الأوامر", "Technical indicators": "المؤشرات الفنية", "ƒx formulas": "معادلات ƒx", "daily bars, SAMPLE history ending {0}-Oct-{1}": "شموع يومية، بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "1-minute bars, prototype feed": "شموع دقيقة، بيانات النموذج الأولي", "Write once in PRO Script or build visually": "اكتب مرة واحدة بلغة PRO Script أو ابنِ مرئياً", "live preview and backtest on {0}": "معاينة مباشرة واختبار تاريخي على {0}", "translate to {0} platforms": "ترجمة إلى {0} منصات", "Demo portfolio {0}-{1}": "محفظة تجريبية {0}-{1}", "prices TDWL {0}-Oct-{1} {2}": "أسعار تداول {0}-أكتوبر-{1} {2}", "quantities and costs are demo values": "الكميات والتكاليف قيم تجريبية", "Runs on {0}": "يعمل على {0}", "TDWL as you type": "تداول أثناء الكتابة", "Daily bars": "شموع يومية", "SAMPLE history ending {0}-Oct-{1}": "بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "Stress test ALRAJHI −{0}%": "اختبار ضغط الراجحي −{0}%", "Stress test BJAZ −{0}%": "اختبار ضغط الجزيرة −{0}%", "Stress test SNB −{0}%": "اختبار ضغط الأهلي −{0}%", "Stress test MAADEN −{0}%": "اختبار ضغط معادن −{0}%", "Stress test ALINMA −{0}%": "اختبار ضغط الإنماء −{0}%", "Stress test TADAWUL GROUP −{0}%": "اختبار ضغط مجموعة تداول −{0}%", "Stress test ASTRA INDUSTRIAL −{0}%": "اختبار ضغط أسترا الصناعية −{0}%", "Stress test MEPCO −{0}%": "اختبار ضغط ميبكو −{0}%", "✦ Ask PRO AI about": "✦ اسأل PRO AI عن", "Spread —": "الفارق —", "Spread {0} · {1}%": "الفارق {0} · {1}%", "Market Time & Sales": "سجل صفقات السوق", "US Market": "السوق الأمريكية", "{0} bought at the offer · {1} sold at the bid": "{0} شراء عند العرض · {1} بيع عند الطلب", "{0} advancing · {1} declining": "{0} مرتفعة · {1} منخفضة", "Advancing, declining and unchanged symbols": "الرموز المرتفعة والمنخفضة والثابتة", "Breadth": "اتساع السوق", "Breadth (advancing / declining)": "اتساع السوق (مرتفعة / منخفضة)", "Cards": "بطاقات", "Cards (clear, two lines)": "بطاقات (واضحة، سطران)", "Cash flow (net cash, cash map)": "التدفق النقدي (صافي السيولة، خريطة السيولة)", "Cash map = value bought at the offer as % of turnover · net cash = cash in minus cash out, as % of turnover": "خريطة السيولة = قيمة الشراء عند العرض كنسبة من القيمة · صافي السيولة = السيولة الداخلة ناقص الخارجة كنسبة من القيمة", "Charts & scans": "الرسوم والمسح", "Choose what the panel shows": "اختر ما تعرضه اللوحة", "Classic PRO 12 (full)": "PRO 12 الكلاسيكية (كاملة)", "Compact line": "سطر مختصر", "Compact line (one row)": "سطر مختصر (صف واحد)", "Customize Market Watch…": "تخصيص مراقبة السوق…", "Export…": "تصدير…", "Hide TASI panel": "إخفاء لوحة تاسي", "Hide the TASI panel (View › TASI index panel, or Alt+I, shows it again)": "إخفاء لوحة تاسي (العرض › لوحة مؤشر تاسي، أو Alt+I، لإظهارها مجدداً)", "Highlight rules…": "قواعد التمييز…", "Lists & rules": "القوائم والقواعد", "Live market": "السوق المباشر", "Main market index": "مؤشر السوق الرئيسية", "Map {0}": "الخريطة {0}", "Market analysis": "تحليل السوق", "Menu reset to the simple Smart Ticker default": "تمت إعادة القائمة إلى الوضع البسيط الافتراضي لـ Smart Ticker", "NOMUC index": "مؤشر نمو", "NOMUC · Snapshot {0}-Oct-{1} {2}": "NOMUC · لقطة {0}-أكتوبر-{1} {2}", "TASI · Snapshot {0}-Oct-{1} {2}": "TASI · لقطة {0}-أكتوبر-{1} {2}", "Net {0}": "الصافي {0}", "Nomu-Parallel index": "مؤشر نمو الموازي", "Prev close {0}": "الإغلاق السابق {0}", "Remove TASI line": "إزالة سطر تاسي", "Remove this line too (View › TASI index panel shows the panel again)": "إزالة هذا السطر أيضاً (العرض › لوحة مؤشر تاسي يعيد اللوحة)", "Saved layouts…": "التخطيطات المحفوظة…", "Screen": "الشاشة", "Show": "عرض", "Show / hide TASI index panel": "إظهار / إخفاء لوحة مؤشر تاسي", "Show / hide the TASI index panel (Alt+I)": "إظهار / إخفاء لوحة مؤشر تاسي (Alt+I)", "Show the TASI index panel (Alt+I)": "إظهار لوحة مؤشر تاسي (Alt+I)", "Simple (default)": "بسيطة (افتراضية)", "Six clear menus: Market, Trade, Quote, Analyze, Tools, View · only working items": "ست قوائم واضحة: السوق، تداول، الأسعار، تحليل، الأدوات، العرض · العناصر العاملة فقط", "Slim TASI line when the panel is hidden": "سطر تاسي رفيع عند إخفاء اللوحة", "Snapshot {0}-Oct-{1} {2} · whole market": "لقطة {0}-أكتوبر-{1} {2} · السوق كاملة", "Style": "النمط", "TASI index": "مؤشر تاسي", "TASI index panel": "لوحة مؤشر تاسي", "TASI line removed · View › TASI index panel shows the panel again": "تمت إزالة سطر تاسي · العرض › لوحة مؤشر تاسي لإظهار اللوحة", "TASI panel hidden · View › TASI index panel (Alt+I) shows it again": "تم إخفاء لوحة تاسي · العرض › لوحة مؤشر تاسي (Alt+I) لإظهارها", "TASI panel settings": "إعدادات لوحة تاسي", "The full PRO 12 style menu, including items not connected yet": "قائمة PRO 12 الكاملة، بما فيها العناصر غير المتصلة بعد", "Trading layout": "تخطيط التداول", "Turnover {0} SAR · volume {1} · trades {2}": "القيمة {0} ريال · الكمية {1} · الصفقات {2}", "Turnover, volume, trades": "القيمة، الكمية، الصفقات", "Watch lists…": "قوائم المراقبة…", "YTD {0}": "منذ بداية العام {0}", "Trades": "الصفقات", "✦ AI market summary": "✦ ملخص السوق بالذكاء الاصطناعي", "✦ Ask PRO AI": "✦ اسأل PRO AI", "Pro Scanner": "الماسح المتقدم", "Cash flow": "التدفق النقدي", "· Trades": "· الصفقات", "(nothing yet)": "(لا شيء بعد)", "1 · Sign in": "1 · تسجيل الدخول", "2 · Real-time data": "2 · البيانات اللحظية", "3 · Backlog (history)": "3 · البيانات التاريخية", "Authentication": "المصادقة", "Authentication path": "مسار المصادقة", "Authentication · real-time data · backlog (history) — live prices for every screen": "المصادقة · البيانات اللحظية · البيانات التاريخية — أسعار مباشرة لكل الشاشات", "Backlog data": "البيانات التاريخية", "Backlog path": "مسار البيانات التاريخية", "Backlog query": "استعلام البيانات التاريخية", "Backlog query · {symbol} {exchange} {token}": "استعلام البيانات التاريخية · {symbol} {exchange} {token}", "Basic header": "ترويسة Basic", "Close DFN API": "إغلاق واجهة DFN", "Connect": "اتصال", "Connect first": "اتصل أولاً", "Copy raw response (token masked)": "نسخ الاستجابة الخام (الرمز المميز مخفي)", "Custom list": "قائمة مخصصة", "Custom symbols": "رموز مخصصة", "DFN CLIENT API": "واجهة DFN البرمجية للعملاء", "DFN Client API": "واجهة DFN البرمجية", "DFN Client API (live data)": "واجهة DFN البرمجية (بيانات مباشرة)", "DFN Client API: connect live data": "واجهة DFN البرمجية: ربط البيانات المباشرة", "DFN Client API…": "واجهة DFN البرمجية…", "Diagnostics": "التشخيص", "Endpoints": "نقاط الاتصال", "Fields not used": "حقول غير مستخدمة", "Fields used": "الحقول المستخدمة", "Form fields": "حقول نموذج", "History is loaded per symbol and kept for Pro Chart and the scanner.": "تُحمَّل البيانات التاريخية لكل رمز وتُحفظ للرسم البياني المتقدم والماسح.", "JSON body": "محتوى JSON", "Last request": "آخر طلب", "Last update": "آخر تحديث", "Live data & export": "البيانات المباشرة والتصدير", "Load history for {0}": "تحميل البيانات التاريخية لـ {0}", "Login field name": "اسم حقل الدخول", "Login name": "اسم الدخول", "Market Watch symbols": "رموز مراقبة السوق", "Password field name": "اسم حقل كلمة المرور", "Password": "كلمة المرور", "Prices from the API replace the sample data in Market Watch, TASI panel, windows, Pro Scanner, Portfolio and Reports — the same way as the Excel link.": "تحل أسعار الواجهة البرمجية محل بيانات العينة في مراقبة السوق ولوحة تاسي والنوافذ والماسح الاحترافي والمحفظة والتقارير — بالطريقة نفسها لربط Excel.", "Real-time data": "البيانات اللحظية", "Real-time method": "طريقة الطلب اللحظي", "Real-time path": "مسار البيانات اللحظية", "Real-time query": "الاستعلام اللحظي", "Real-time query · {symbols} {exchange} {token}": "الاستعلام اللحظي · {symbols} {exchange} {token}", "Remember the login name on this computer (the password is never saved)": "تذكّر اسم الدخول على هذا الجهاز (لا تُحفظ كلمة المرور أبداً)", "Request format": "صيغة الطلب", "Requested": "المطلوبة", "Requests": "الطلبات", "Server": "الخادم", "Sign-in sends": "يرسل تسجيل الدخول", "Symbols received": "الرموز المستلمة", "Token header": "ترويسة الرمز المميز", "Token prefix": "بادئة الرمز المميز", "Update every": "التحديث كل", "The password goes only to https://dfnclient-api.directfn.sa/auth. The session token is kept in memory and is lost when the app closes.": "تُرسل كلمة المرور فقط إلى https://dfnclient-api.directfn.sa/auth. يُحفظ رمز الجلسة في الذاكرة ويُفقد عند إغلاق التطبيق.", "adjust to the DirectFN API specification": "عدّلها حسب مواصفات واجهة DirectFN", "↺ Reset to defaults": "↺ استعادة الإعدادات الافتراضية", "○ Not connected": "○ غير متصل", "○ Type the login name and password first": "○ اكتب اسم الدخول وكلمة المرور أولاً", "↻ Refresh now": "↻ تحديث الآن", "Disconnect": "قطع الاتصال", "Saudi · TDWL {0}": "السعودية · TDWL {0}", "US · USD {0}": "أمريكا · دولار {0}", "Saudi market · TDWL": "السوق السعودية · TDWL", "US market · USD": "السوق الأمريكية · دولار", "Saudi + US": "السعودية + أمريكا", "○ NO LIVE FEED": "○ لا توجد بيانات مباشرة", "● DFN API": "● واجهة DFN", "● EXCEL FEED": "● بيانات Excel", "❚❚ PAUSED · DFN API": "❚❚ متوقف · واجهة DFN", "❚❚ PAUSED · EXCEL FEED": "❚❚ متوقف · بيانات Excel", "Value SAR": "القيمة ريال", "Value USD": "القيمة دولار", "Value SAR*": "القيمة ريال*", "Market Time & Sales shows real trades only. Connect the DFN Client API (Tools › DFN Client API…) or link your PRO 12 Excel workbook (Tools › Live from Excel workbook…) to start.": "يعرض سجل صفقات السوق الصفقات الحقيقية فقط. اربط واجهة DFN البرمجية (الأدوات › واجهة DFN البرمجية…) أو مصنف Excel من PRO 12 (الأدوات › بيانات مباشرة من مصنف Excel…) للبدء.", "No US trades yet — add US symbols to the DFN Client API list or to your Excel workbook. Prints appear as their volume changes.": "لا توجد صفقات أمريكية بعد — أضف رموزاً أمريكية إلى قائمة واجهة DFN أو إلى مصنف Excel. تظهر الصفقات عند تغير كمياتها.", "Waiting for the first trades — a print appears each time a symbol's volume changes between two updates.": "بانتظار أولى الصفقات — تظهر صفقة كلما تغيرت كمية الرمز بين تحديثين.", "No live feed connected · real trades only, nothing is simulated.": "لا يوجد اتصال ببيانات مباشرة · صفقات حقيقية فقط، دون أي محاكاة.", "From the DFN Client API: each print is the volume added between two updates, at the new last price.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From the DFN Client API: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Prints derived from DFN Client API updates": "صفقات مستخلصة من تحديثات واجهة DFN", "Prints derived from Excel feed updates": "صفقات مستخلصة من تحديثات بيانات Excel", "LIVE DEPTH FROM YOUR FEED · {0} LEVELS": "عمق مباشر من بياناتك · {0} مستويات", "Also request US market symbols": "طلب رموز السوق الأمريكية أيضاً", "US symbols (IBM.NYSE for another exchange)": "الرموز الأمريكية (IBM.NYSE لسوق آخر)", "US exchange code": "رمز السوق الأمريكية", "No live trades to export yet": "لا توجد صفقات مباشرة للتصدير بعد", "Save the login name and password on this computer (encrypted by Windows) and connect automatically": "حفظ اسم الدخول وكلمة المرور على هذا الجهاز (مشفرة بواسطة ويندوز) والاتصال تلقائياً", "No saved sign-in on this computer yet.": "لا يوجد تسجيل دخول محفوظ على هذا الجهاز بعد.", "Forget saved sign-in": "حذف تسجيل الدخول المحفوظ", "Time and Sales shows every trade from the DFN Client API. Connect to see live trades for {0}.": "يعرض سجل الصفقات كل صفقة من واجهة DFN البرمجية. اتصل لعرض الصفقات المباشرة للرمز {0}.", "Offline sample: {0} Saudi Investment Bank (enter {1} in the title bar).": "عينة بدون اتصال: {0} البنك السعودي للاستثمار (أدخل {1} في شريط العنوان).", "Connect DFN Client API": "الاتصال بواجهة DFN البرمجية", "Signed in to the DFN Client API. Opening the real-time stream for {0}…": "تم تسجيل الدخول إلى واجهة DFN البرمجية. جارٍ فتح البث المباشر للرمز {0}…", "Live from the DFN Client API. Waiting for the next trade in {0} — every new trade appears here as it happens.": "مباشر من واجهة DFN البرمجية. بانتظار الصفقة التالية للرمز {0} — تظهر كل صفقة جديدة هنا لحظة تنفيذها.", "Live from the DFN Client API. The Saudi market is closed now (trading Sunday to Thursday, {0} to {1} Riyadh time). Trades in {2} appear here when the market opens.": "مباشر من واجهة DFN البرمجية. السوق السعودية مغلقة الآن (التداول من الأحد إلى الخميس، {0} إلى {1} بتوقيت الرياض). تظهر صفقات الرمز {2} هنا عند افتتاح السوق.", "Connected since {0} · trades made before you connected are not sent by the live stream.": "متصل منذ {0} · الصفقات المنفذة قبل اتصالك لا يرسلها البث المباشر.", "Live trades from the DFN Client API · since {0} · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · منذ {0} · * متوسط السعر المرجح للصفقات المعروضة", "Live trades from the DFN Client API · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · * متوسط السعر المرجح للصفقات المعروضة", "LIVE BEST LEVEL · FULL DEPTH BY PRICE IS LOADING FROM THE DFN CLIENT API": "أفضل مستوى مباشر · جارٍ تحميل العمق الكامل حسب السعر من واجهة DFN البرمجية", "Waiting for depth by order for {0} from the DFN Client API.": "بانتظار العمق حسب الأوامر للرمز {0} من واجهة DFN البرمجية.", "Real trades from the DFN Client API stream.": "صفقات حقيقية من بث واجهة DFN البرمجية.", "Real trades from the DFN Client API stream · * US values converted to SAR at {0}.": "صفقات حقيقية من بث واجهة DFN البرمجية · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Waiting for the next trade from the DFN Client API stream.": "بانتظار الصفقة التالية من بث واجهة DFN البرمجية.", "{0} of {1} trades shown": "عرض {0} من {1} صفقة", "Waiting for quote data for {0} from the DFN Client API.": "بانتظار بيانات السعر للرمز {0} من واجهة DFN البرمجية.", "Waiting for data": "بانتظار البيانات"};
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
    const st = this.state || {};
    const theme = st.theme || 'bright';
    const phase = st.phase || 'open';
    const step = st.step || 0;
    const set = (p) => this.setState(p);
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const sgn = (n, d, s) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(n, d) + (s || '');
    const short = (n) => (n >= 1e9 ? num(n / 1e9, 2) + 'B' : n >= 1e6 ? num(n / 1e6, 2) + 'M' : n >= 1e3 ? num(n / 1e3, 1) + 'K' : num(n, 0));
    const tone = (n) => (n > 0 ? 'var(--up)' : n < 0 ? 'var(--dn)' : 'var(--ink2)');
    const SM = this.sectorOf();
    const SN = { banks: 'Banks', fin: 'Financial Services', mat: 'Materials', cap: 'Capital Goods', cons: 'Consumer Durables', other: 'Other' };
    const mine = ['1020', '1120', '1180'];

    // clock: opening auction 09:30–10:00 (uncross 10:00:00–10:00:30), closing 15:00–15:10 (uncross to 15:10:30), trade at last 15:10–15:20
    const baseSec = phase === 'open' ? 9 * 3600 + 52 * 60 + 14 : 15 * 3600 + 6 * 60 + 40;
    const nowSec = Math.min(baseSec + step * 15, phase === 'open' ? 10 * 3600 - 1 : 15 * 3600 + 10 * 60 - 1);
    const hms = (s) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((x) => String(x).padStart(2, '0')).join(':');
    const endSec = phase === 'open' ? 10 * 3600 : 15 * 3600 + 10 * 60;
    const left = endSec - nowSec;
    const dayStart = 9 * 3600 + 30 * 60; const dayEnd = 15 * 3600 + 20 * 60;
    // schematic timeline: auctions are zoomed so they stay readable
    const SEG = [[9 * 3600 + 1800, 10 * 3600, 0, 24], [10 * 3600, 15 * 3600, 24, 72], [15 * 3600, 15 * 3600 + 600, 72, 86], [15 * 3600 + 600, 15 * 3600 + 1200, 86, 100]];
    const pos = (s) => { const g = SEG.find((x) => s >= x[0] && s <= x[1]) || SEG[0]; return (g[2] + ((s - g[0]) / (g[1] - g[0])) * (g[3] - g[2])).toFixed(2) + '%'; };

    const all = this.quotes().filter((r) => r[3] > 0 || r[16] > 0);
    const rows = all.map((r) => {
      // 1.9 (item 12): reference for the tie-break = previous close (opening) / last trade (closing); the change shown is
      // always against the previous close (what the closing price will be against yesterday), limits from the previous close
      const ref = phase === 'open' ? r[16] : (r[3] || r[16]);
      const pc = r[16] || ref; const band = (window.STS && window.STS.tdwl && window.STS.tdwl.market(r) === 'nomu') ? 0.3 : 0.1;
      const lim = pc ? { lo: pc * (1 - band), hi: pc * (1 + band) } : null;
      const ob = this.book(r, phase, step);
      const u = this.uncross(ob, ref || 1, lim);
      const prevU = step > 0 ? this.uncross(this.book(r, phase, step - 1), ref || 1, lim) : null;
      const price = u.cross ? u.price : 0;
      const chg = u.cross ? price - pc : 0; const pct = u.cross && pc ? (chg / pc) * 100 : 0;
      const value = u.cross ? u.vol * price : 0;
      const imbPct = u.cross && u.vol ? (u.sur / u.vol) * 100 : 0;
      return {
        r: r, sym: r[0], name: r[1], sector: SM[r[0]] || 'other', ref: ref, u: u, price: price, chg: chg, pct: pct, vol: u.cross ? u.vol : 0, value: value, sur: u.cross ? u.sur : 0, imbPct: imbPct,
        moved: prevU && prevU.cross && u.cross ? price - prevU.price : 0, nOrders: ob.length,
        status: !ob.length ? 'none' : !u.cross ? 'nocross' : Math.abs(pct) >= 9.5 ? 'limit' : pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat'
      };
    });

    // ----- filters -----
    const q = (st.q || '').trim().toLowerCase();
    const passBase = (x) => (!q || x.sym.includes(q) || x.name.toLowerCase().includes(q)) && (st.sector === 'all' || x.sector === st.sector) && (!st.onlyMine || mine.indexOf(x.sym) >= 0);
    const dirDefs = [['all', 'ALL', () => true, 'var(--mute)'], ['up', 'GAP UP', (x) => x.status === 'up' || (x.status === 'limit' && x.pct > 0), 'var(--up)'], ['down', 'GAP DOWN', (x) => x.status === 'down' || (x.status === 'limit' && x.pct < 0), 'var(--dn)'], ['flat', 'UNCHANGED', (x) => x.status === 'flat', 'var(--ink2)'], ['nocross', 'NO MATCH', (x) => x.status === 'nocross' || x.status === 'none', 'var(--dim)']];
    const imbDefs = [['all', 'ANY', () => true], ['buy', 'BUY SURPLUS', (x) => x.sur > 0], ['sell', 'SELL SURPLUS', (x) => x.sur < 0], ['heavy', 'SURPLUS > 25%', (x) => Math.abs(x.imbPct) > 25]];
    const valDefs = [[0, 'ANY'], [100000, '≥ 100K'], [1000000, '≥ 1M'], [5000000, '≥ 5M']];
    const movDefs = [[0, 'ANY'], [0.5, '≥ 0.5%'], [1, '≥ 1%'], [3, '≥ 3%']];
    const dF = dirDefs.find((d) => d[0] === st.dir) || dirDefs[0];
    const iF = imbDefs.find((d) => d[0] === st.imb) || imbDefs[0];
    const passAll = (x, skip) => passBase(x) && (skip === 'dir' || dF[2](x)) && (skip === 'imb' || iF[2](x)) && x.value >= (st.minVal || 0) && Math.abs(x.pct) >= (st.minMove || 0);
    let shown = rows.filter((x) => passAll(x));
    const sk = st.sortKey || 'value'; const sd = st.sortDir || -1;
    const key = (x) => (sk === 'abspct' ? Math.abs(x.pct) : sk === 'absimb' ? Math.abs(x.imbPct) : x[sk]);
    shown = shown.slice().sort((a, b) => { const ka = key(a); const kb = key(b); return (ka < kb ? -1 : ka > kb ? 1 : 0) * sd; });
    const chip = (on, ink) => ({ bg: on ? 'var(--acc)' : 'var(--bg)', ink: on ? 'var(--onacc)' : ink || 'var(--ink2)', bd: on ? 'var(--acc)' : 'var(--line3)' });
    const dirs = dirDefs.map((d) => Object.assign({ label: d[1], count: String(rows.filter((x) => passAll(x, 'dir') && d[2](x)).length), dot: d[3], pick: () => set({ dir: d[0] }) }, chip(st.dir === d[0])));
    const imbs = imbDefs.map((d) => Object.assign({ label: d[1], count: String(rows.filter((x) => passAll(x, 'imb') && d[2](x)).length), pick: () => set({ imb: d[0] }) }, chip(st.imb === d[0])));
    const vals = valDefs.map((d) => Object.assign({ label: d[1], pick: () => set({ minVal: d[0] }) }, chip((st.minVal || 0) === d[0])));
    const movs = movDefs.map((d) => Object.assign({ label: d[1], pick: () => set({ minMove: d[0] }) }, chip((st.minMove || 0) === d[0])));
    const sectors = [['all', 'All sectors']].concat(Object.keys(SN).filter((k) => rows.some((x) => x.sector === k)).map((k) => [k, SN[k]])).map((s) => Object.assign({ label: s[1], pick: () => set({ sector: s[0] }) }, chip(st.sector === s[0])));
    const presets = [
      ['Biggest gap-ups', { dir: 'up', imb: 'all', minVal: 0, minMove: 0, sortKey: 'pct', sortDir: -1 }],
      ['Heavy sell surplus', { dir: 'all', imb: 'sell', minVal: 0, minMove: 0, sortKey: 'absimb', sortDir: -1 }],
      ['Value ≥ 1M', { dir: 'all', imb: 'all', minVal: 1000000, minMove: 0, sortKey: 'value', sortDir: -1 }],
      ['No match yet', { dir: 'nocross', imb: 'all', minVal: 0, minMove: 0, sortKey: 'sym', sortDir: 1 }]
    ].map((p) => ({ label: p[0], pick: () => set(p[1]) }));
    const reset = () => set({ q: '', sector: 'all', dir: 'all', imb: 'all', minVal: 0, minMove: 0, onlyMine: false, sortKey: 'value', sortDir: -1 });
    const filtersOn = !!(q || st.sector !== 'all' || st.dir !== 'all' || st.imb !== 'all' || st.minVal || st.minMove || st.onlyMine);

    const head = [['sym', 'SYMBOL', 'left'], ['ref', phase === 'open' ? 'PREV CLOSE' : 'LAST', 'right'], ['price', phase === 'open' ? 'THEO. OPEN' : 'THEO. CLOSE', 'right'], ['chg', 'CHG', 'right'], ['pct', '% CHG', 'right'], ['vol', 'THEO. VOLUME', 'right'], ['value', 'THEO. VALUE', 'right'], ['sur', 'SURPLUS', 'right'], ['absimb', 'IMBALANCE', 'center'], ['bid', 'AUCT. BID', 'right'], ['ask', 'AUCT. OFFER', 'right'], ['status', 'STATUS', 'left']]
      .map((h) => ({ label: h[1] + (sk === h[0] ? (sd > 0 ? ' ▲' : ' ▼') : ''), al: h[2], ink: sk === h[0] ? 'var(--acc)' : 'var(--mute)', pick: () => (['bid', 'ask', 'status'].indexOf(h[0]) >= 0 ? null : set({ sortKey: h[0], sortDir: sk === h[0] ? -sd : -1 })) }));
    const stMeta = { up: ['GAP UP', 'var(--up)'], down: ['GAP DOWN', 'var(--dn)'], flat: ['UNCHANGED', 'var(--ink2)'], nocross: ['NO MATCH', 'var(--dim)'], none: ['NO ORDERS', 'var(--dim)'], limit: ['AT LIMIT', '#E08A00'] };
    const maxImb = Math.max(1, ...shown.map((x) => Math.abs(x.imbPct)));
    const list = shown.map((x, i) => {
      const imbW = Math.min(50, (Math.abs(x.imbPct) / maxImb) * 50).toFixed(1) + '%';
      return {
        sym: x.sym, name: x.name, ref: x.ref ? num(x.ref, 2) : '—', price: x.u.cross ? num(x.price, 2) : '—', priceInk: x.u.cross ? tone(x.chg) : 'var(--dim)',
        flash: x.moved > 0 ? '▲' : x.moved < 0 ? '▼' : '', flashInk: x.moved > 0 ? 'var(--up)' : 'var(--dn)',
        chg: x.u.cross ? sgn(x.chg, 2) : '—', pct: x.u.cross ? sgn(x.pct, 2, '%') : '—', ink: tone(x.chg),
        vol: x.vol ? num(x.vol, 0) : '—', value: x.value ? short(x.value) : '—',
        sur: x.u.cross ? (x.sur ? (x.sur > 0 ? 'B ' : 'S ') + num(Math.abs(x.sur), 0) : '0') : '—', surInk: x.sur > 0 ? 'var(--up)' : x.sur < 0 ? 'var(--dn)' : 'var(--mute)',
        imbL: x.sur < 0 ? imbW : '0%', imbR: x.sur > 0 ? imbW : '0%', imbTxt: x.u.cross ? sgn(x.imbPct, 0, '%') : '',
        bid: x.u.bestBid ? num(x.u.bestBid, 2) : '—', ask: x.u.bestAsk ? num(x.u.bestAsk, 2) : '—',
        st: stMeta[x.status][0], stInk: stMeta[x.status][1],
        bg: x.sym === (shown.find((y) => y.sym === st.sel) ? st.sel : shown[0].sym) ? 'var(--sel)' : i % 2 ? 'var(--zebra)' : 'var(--bg)', ring: x.sym === (shown.find((y) => y.sym === st.sel) ? st.sel : shown[0].sym) ? 'inset 3px 0 0 var(--acc)' : 'none',
        pick: () => set({ sel: x.sym })
      };
    });

    // ----- KPIs -----
    const crossed = rows.filter((x) => x.u.cross);
    const ups = crossed.filter((x) => x.pct > 0).length; const downs = crossed.filter((x) => x.pct < 0).length;
    const totVal = crossed.reduce((t, x) => t + x.value, 0);
    const bigImb = crossed.slice().sort((a, b) => Math.abs(b.sur * b.price) - Math.abs(a.sur * a.price))[0];
    const bigUp = crossed.slice().sort((a, b) => b.pct - a.pct)[0]; const bigDn = crossed.slice().sort((a, b) => a.pct - b.pct)[0];
    const kpis = [
      ['IN AUCTION', String(rows.filter((x) => x.nOrders).length), crossed.length + ' with a theoretical price', 'var(--ink)'],
      ['THEO. ADVANCE / DECLINE', ups + ' / ' + downs, (crossed.length - ups - downs) + ' unchanged vs ' + (phase === 'open' ? 'prev close' : 'last'), ups >= downs ? 'var(--up)' : 'var(--dn)'],
      ['THEO. VALUE', short(totVal), 'SAR if uncrossed now', 'var(--ink)'],
      ['TOP THEO. GAINER', bigUp ? bigUp.name : '—', bigUp ? sgn(bigUp.pct, 2, '%') : '', 'var(--up)'],
      ['TOP THEO. LOSER', bigDn ? bigDn.name : '—', bigDn ? sgn(bigDn.pct, 2, '%') : '', 'var(--dn)'],
      ['LARGEST SURPLUS', bigImb ? bigImb.name : '—', bigImb ? (bigImb.sur > 0 ? 'Buy ' : 'Sell ') + short(Math.abs(bigImb.sur * bigImb.price)) + ' SAR' : '', bigImb && bigImb.sur > 0 ? 'var(--up)' : 'var(--dn)']
    ].map((k) => ({ label: k[0], value: k[1], sub: k[2], ink: k[3] }));

    // ----- detail -----
    const D = shown.find((x) => x.sym === st.sel) || shown[0] || rows.find((x) => x.sym === st.sel) || rows[0];
    const u = D.u;
    const lv = u.levels.slice().sort((a, b) => b.p - a.p);
    const maxQ = Math.max(1, ...lv.map((l) => Math.max(l.cb, l.cs)));
    const W = 470; const H = 190; const P = 28;
    const pMin = lv.length ? lv[lv.length - 1].p : 0; const pMax = lv.length ? lv[0].p : 1;
    const X = (p) => (P + ((p - pMin) / ((pMax - pMin) || 1)) * (W - P - 8)).toFixed(1);
    const Y = (qv) => (H - 18 - (qv / maxQ) * (H - 30)).toFixed(1);
    const asc = lv.slice().reverse();
    const demand = asc.map((l, i) => (i ? 'L' : 'M') + X(l.p) + ' ' + Y(l.cb) + (i < asc.length - 1 ? ' L' + X(asc[i + 1].p) + ' ' + Y(l.cb) : '')).join(' ');
    const supply = asc.map((l, i) => (i ? 'L' : 'M') + X(l.p) + ' ' + Y(l.cs) + (i < asc.length - 1 ? ' L' + X(asc[i + 1].p) + ' ' + Y(l.cs) : '')).join(' ');
    const ruleTxt = ['', 'Highest executable volume', 'Smallest surplus among equal volumes', 'Market pressure (surplus all on one side)', 'Closest to the reference price'];
    const steps = [
      ['1', 'Maximise executable volume', u.cross ? num(u.vol, 0) + ' shares at ' + (u.cands || 1) + ' candidate price' + ((u.cands || 1) > 1 ? 's' : '') : 'No overlap between bids and offers'],
      ['2', 'Minimise the surplus', u.cross ? 'Surplus ' + (u.sur > 0 ? 'buy ' : u.sur < 0 ? 'sell ' : '') + num(Math.abs(u.sur), 0) : '—'],
      ['3', 'Market pressure', u.cross && u.rule >= 3 ? 'Used: surplus on one side' : 'Not needed'],
      ['4', 'Closest to reference ' + num(D.ref, 2), u.cross && u.rule === 4 ? 'Used as tie-break' : 'Not needed']
    ].map((s, i) => ({ n: s[0], title: s[1], body: s[2], on: u.cross && u.rule === i + 1, bd: u.cross && u.rule === i + 1 ? 'var(--acc)' : 'var(--line)', ink: u.cross && u.rule === i + 1 ? 'var(--acc)' : 'var(--mute)' }));
    const book = lv.map((l) => {
      const at = u.cross && Math.abs(l.p - u.price) < 1e-9;
      return { p: num(l.p, 2), buy: l.buy ? num(l.buy, 0) : '', cb: num(l.cb, 0), cs: num(l.cs, 0), sell: l.sell ? num(l.sell, 0) : '', ex: num(l.ex, 0),
        bg: at ? 'var(--sel)' : 'transparent', wt: at ? '700' : '500', mark: at ? 'inset 3px 0 0 var(--acc)' : 'none', bw: ((l.cb / maxQ) * 100).toFixed(1) + '%', sw: ((l.cs / maxQ) * 100).toFixed(1) + '%' };
    });

    const goto = (v) => { try { if (window.PRO13 && window.PRO13.has(v)) { window.PRO13.mount(v); return; } } catch (e) { /* canvas */ } this.flash('Open the Market Watch board on the canvas'); };
    return {
      themeClass: (theme === 'dark' ? 't-dark' : 't-bright') + ' pro',
      themes: [['bright', 'BRIGHT'], ['dark', 'DARK']].map((t) => ({ label: t[1], bg: theme === t[0] ? 'var(--acc)' : 'var(--bg)', ink: theme === t[0] ? 'var(--onacc)' : 'var(--ink2)', pick: () => set({ theme: t[0] }) })),
      phases: [['open', 'OPENING AUCTION', '09:30 – 10:00'], ['close', 'CLOSING AUCTION', '15:00 – 15:10']].map((p) => ({ label: p[1], sub: p[2], bg: phase === p[0] ? 'var(--acc)' : 'var(--bg)', ink: phase === p[0] ? 'var(--onacc)' : 'var(--ink)', sub2: phase === p[0] ? 'var(--onacc)' : 'var(--mute)', pick: () => set({ phase: p[0], step: 0 }) })),
      clock: hms(nowSec), countdown: hms(left).slice(3), uncrossTxt: phase === 'open' ? 'Uncross at a random moment between 10:00:00 and 10:00:30' : 'Uncross at a random moment up to 15:10:30 · then Trade at Last 15:10–15:20',
      segs: [['OPENING AUCTION', 0, 24, phase === 'open'], ['CONTINUOUS TRADING', 24, 72, false], ['CLOSING AUCTION', 72, 86, phase === 'close'], ['TRADE AT LAST', 86, 100, false]]
        .map((s) => ({ label: s[0], left: s[1] + '%', width: (s[2] - s[1]) + '%', bg: s[3] ? 'var(--acc)' : 'var(--chip)', ink: s[3] ? 'var(--onacc)' : 'var(--mute)' })),
      marker: pos(nowSec),
      stepFwd: () => { if (left > 15) { set({ step: step + 1 }); } else { this.flash('Auction is about to uncross — reset to replay'); } }, resetStep: () => set({ step: 0 }), stepTxt: step ? '+' + step * 15 + 's · ' + step * 5 + ' new orders per symbol' : 'Snapshot',
      kpis: kpis, head: head, list: list, empty: list.length === 0, count: list.length + ' of ' + rows.length + ' symbols',
      q: st.q || '', onQ: (e) => set({ q: e.target.value }), dirs: dirs, imbs: imbs, vals: vals, movs: movs, sectors: sectors, presets: presets, reset: reset, filtersOn: filtersOn,
      mineBg: st.onlyMine ? 'var(--acc)' : 'var(--bg)', mineInk: st.onlyMine ? 'var(--onacc)' : 'var(--ink2)', toggleMine: () => set({ onlyMine: !st.onlyMine }),
      d: {
        sym: D.sym, name: D.name, sector: SN[D.sector], price: u.cross ? num(D.price, 2) : 'NO MATCH', ink: u.cross ? tone(D.chg) : 'var(--dim)',
        chg: u.cross ? sgn(D.chg, 2) + ' · ' + sgn(D.pct, 2, '%') : 'Best bid ' + (u.bestBid ? num(u.bestBid, 2) : '—') + ' · best offer ' + (u.bestAsk ? num(u.bestAsk, 2) : '—'),
        refLabel: phase === 'open' ? 'Reference (prev close)' : 'Reference (last)', ref: num(D.ref, 2),
        stats: [['Theo. volume', D.vol ? num(D.vol, 0) : '—'], ['Theo. value', D.value ? num(D.value, 0) : '—'], ['Surplus', u.cross ? (D.sur > 0 ? 'Buy ' : D.sur < 0 ? 'Sell ' : '') + num(Math.abs(D.sur), 0) : '—'], ['Orders in book', String(D.nOrders)], ['Market orders', 'B ' + num(u.mB, 0) + ' · S ' + num(u.mS, 0)], ['Static limits', num(D.ref * 0.9, 2) + ' – ' + num(D.ref * 1.1, 2)]].map((s) => ({ l: s[0], v: s[1] })),
        rule: u.cross ? 'Price set by rule ' + u.rule + ': ' + ruleTxt[u.rule] : 'No theoretical price: the highest bid is below the lowest offer',
        steps: steps, demand: demand, supply: supply, hasCurve: lv.length > 1,
        xTop: u.cross ? X(u.price) : '-10', yTop: u.cross ? Y(u.vol) : '-10', topLabel: u.cross ? num(u.price, 2) : '', pLo: lv.length ? num(pMin, 2) : '', pHi: lv.length ? num(pMax, 2) : '', qMax: short(maxQ),
        book: book
      },
      addOrder: () => this.flash('Prototype — auction order ticket for ' + D.sym + ' (limit orders only in the opening auction)'),
      openWatch: () => goto('watch'),
      toastOn: !!st.toast, toastText: st.toast ? st.toast.text : ''
    };
  }
}


return Component;
})() };
