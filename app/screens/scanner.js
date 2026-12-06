VIEWS['scanner'] = { label: "Scanner", cls: (function () {

class Component extends DCLogic {
  state = {
    theme: 'bright', toast: null, saved: null, cur: 'p_rsi', scan: null, dirty: false, listQ: '',
    sel: null, sortKey: 'score', sortDir: -1, showAll: false, exportOpen: false, picker: null,
    askText: '', askBusy: false, askVia: '', review: null, reviewBusy: false, aiReady: false, runs: 0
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

  xlsxBlob(sheets) {
    // sheets: [{ name, rows: [[cell]], widths: [n] }] cell = string | number | null | { f: formula, v: cached } ; row 0 = bold header
    const enc = new TextEncoder();
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const col = (i) => { let s = ''; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
    const sheetXml = (sh) => {
      const cols = (sh.widths || []).map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('');
      const body = sh.rows.map((row, ri) => '<row r="' + (ri + 1) + '">' + row.map((c, ci) => {
        const ref = col(ci) + (ri + 1);
        if (c == null || c === '') { return ''; }
        if (typeof c === 'object' && c.f) {
          const v = c.v == null ? '' : (typeof c.v === 'number' ? '<v>' + c.v + '</v>' : '');
          // 1.9.0: written as an Excel 365 dynamic-array formula (cm="1" + metadata.xml), so Excel shows =GetCellValue(...) and not
          // =@GetCellValue(...) (the implicit-intersection @ it adds to old-style formulas of add-in functions)
          return '<c r="' + ref + '"' + (typeof c.v === 'number' ? ' s="2"' : '') + ' cm="1"><f t="array" ref="' + ref + '">' + esc(c.f) + '</f>' + v + '</c>';
        }
        if (typeof c === 'number' && isFinite(c)) { return '<c r="' + ref + '" s="' + (ri === 0 ? 1 : (Number.isInteger(c) ? 3 : 2)) + '"><v>' + c + '</v></c>'; }
        return '<c r="' + ref + '" t="inlineStr"' + (ri === 0 ? ' s="1"' : '') + '><is><t xml:space="preserve">' + esc(c) + '</t></is></c>';
      }).join('') + '</row>').join('');
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' + (cols ? '<cols>' + cols + '</cols>' : '') + '<sheetData>' + body + '</sheetData></worksheet>';
    };
    const files = [];
    const add = (name, text) => files.push({ name: name, data: enc.encode(text) });
    add('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/metadata.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheetMetadata+xml"/>' + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>');
    add('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    add('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => '<sheet name="' + esc(s.name.replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>');
    add('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId' + (sheets.length + 2) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sheetMetadata" Target="metadata.xml"/></Relationships>');
    add('xl/metadata.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><metadata xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:xda="http://schemas.microsoft.com/office/spreadsheetml/2017/dynamicarray"><metadataTypes count="1"><metadataType name="XLDAPR" minSupportedVersion="120000" copy="1" pasteAll="1" pasteValues="1" merge="1" splitFirst="1" rowColShift="1" clearFormats="1" clearComments="1" assign="1" coerce="1" cellMeta="1"/></metadataTypes><futureMetadata name="XLDAPR" count="1"><bk><extLst><ext uri="{bdbb8cdc-fa1e-496e-a857-3c3f30c029c3}"><xda:dynamicArrayProperties fDynamic="1" fCollapsed="0"/></ext></extLst></bk></futureMetadata><cellMetadata count="1"><bk><rc t="1" v="0"/></bk></cellMetadata></metadata>');
    add('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
    sheets.forEach((s, i) => add('xl/worksheets/sheet' + (i + 1) + '.xml', sheetXml(s)));
    // zip (store, no compression)
    const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) { c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; } crcT[n] = c >>> 0; }
    const crc = (d) => { let c = 0xFFFFFFFF; for (let i = 0; i < d.length; i++) { c = crcT[(c ^ d[i]) & 255] ^ (c >>> 8); } return (c ^ 0xFFFFFFFF) >>> 0; };
    const parts = []; const central = []; let off = 0;
    const u16 = (v) => [v & 255, (v >>> 8) & 255]; const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    files.forEach((f) => {
      const nm = enc.encode(f.name); const c = crc(f.data); const sz = f.data.length;
      const head = new Uint8Array([].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x5521), u32(c), u32(sz), u32(sz), u16(nm.length), u16(0)));
      parts.push(head, nm, f.data);
      central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x5521), u32(c), u32(sz), u32(sz), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += head.length + nm.length + sz;
    });
    const cdSize = central.reduce((t, p) => t + p.length, 0);
    const end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(off), u16(0)));
    return new Blob(parts.concat(central, [end]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  saveBlob(blob, fname) {
    try {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      return true;
    } catch (err) { return false; }
  }

  sectorNames() { return { banks: 'Banks', fin: 'Financial services', mat: 'Materials', cap: 'Capital goods', cons: 'Consumer durables' }; }

  tickOf(p) { return p < 25 ? 0.01 : p < 50 ? 0.02 : p < 100 ? 0.05 : 0.1; }

  rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s % 100000) / 100000; }; }

  gauss(r) { let u = 0; for (let i = 0; i < 6; i++) { u += r(); } return u - 3; }

  sim() {
    if (this.__sim) { return this.__sim; }
    const qs = this.quotes(); const sec = this.sectorOf();
    const S = { clock: 59 * 60 + 8, sym: {} };
    qs.forEach((q) => {
      const sym = q[0]; const r = this.rnd(Number(sym) * 7919);
      if (!(q[3] > 0)) { S.sym[sym] = { q: q, name: q[1], sector: sec[sym] || 'other', prev: q[16], tk: this.tickOf(q[16] || 1), bars: [], bid: null, offer: null, bidQty: null, offerQty: null, r: r, noTrade: true }; return; }
      const open = q[13]; const high = q[14]; const low = q[15]; const last = q[3]; const tk = this.tickOf(last);
      const rnd = (x) => Math.round(x / tk) * tk;
      let hiM = open >= high ? 0 : 3 + Math.floor(r() * 40); let loM = last <= low ? 59 : 5 + Math.floor(r() * 50);
      if (hiM === loM) { loM = Math.min(58, loM + 4); }
      const anchors = [[0, open], [hiM, high], [loM, low], [59, last]].sort((a, b) => a[0] - b[0]);
      const at = (m) => { for (let i = 1; i < anchors.length; i++) { if (m <= anchors[i][0]) { const a = anchors[i - 1]; const b = anchors[i]; const f = b[0] === a[0] ? 1 : (m - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * f; } } return last; };
      const bars = []; let wsum = 0; const w = [];
      for (let m = 0; m < 60; m++) { const ww = m === 0 ? 7 : (1.6 - m / 75) * (0.6 + r() * 0.8); w.push(ww); wsum += ww; }
      let prevC = open; let tsum = 0;
      for (let m = 0; m < 60; m++) {
        let c = m === 0 ? open : rnd(Math.min(high, Math.max(low, at(m) + this.gauss(r) * tk * 0.8)));
        if (m === hiM) { c = Math.max(c, rnd(at(m))); } if (m === 59) { c = last; }
        const o = m === 0 ? open : prevC;
        let h = Math.max(o, c); let l = Math.min(o, c);
        if (m === hiM) { h = high; } if (m === loM) { l = low; }
        const v = Math.max(1, Math.round(q[10] * w[m] / wsum));
        bars.push({ o: o, h: h, l: l, c: c, v: v, t: v * (o + c) / 2, ci: 0, cv: 0, n: 0, k: Math.max(1, Math.round(v / (80 + r() * 300))) });
        tsum += v * (o + c) / 2; prevC = c;
      }
      const vfix = q[10] - bars.reduce((a, b) => a + b.v, 0); bars[0].v += vfix;
      const tScale = q[11] / tsum; let cis = 0; let cvs = 0; const sh = [];
      bars.forEach((b) => { b.t *= tScale; const s = 0.25 + r() * 0.5; sh.push(s); cis += b.t * s; cvs += b.v * s; });
      bars.forEach((b, i) => { b.ci = b.t * sh[i] * (q[20] / cis); b.cv = b.v * sh[i] * (q[21] / cvs); b.n = 2 * b.ci - b.t; });
      S.sym[sym] = { q: q, name: q[1], sector: sec[sym] || 'other', prev: q[16], tk: tk, bars: bars, bid: q[7], offer: q[8], bidQty: q[6], offerQty: q[9], r: r };
    });
    this.__sim = S;
    return S;
  }

  hist() {
    if (this.__hist) { return this.__hist; }
    const qs = this.quotes(); const H = { dates: [], sym: {} };
    const d = new Date(Date.UTC(2026, 9, 8)); const dates = [];
    while (dates.length < 280) { const wd = d.getUTCDay(); if (wd !== 5 && wd !== 6) { dates.unshift(d.toISOString().slice(0, 10)); } d.setUTCDate(d.getUTCDate() - 1); }
    H.dates = dates;
    qs.forEach((q) => {
      const r = this.rnd(Number(q[0]) * 104729 + 17); const nt = !(q[3] > 0); const tk = this.tickOf(nt ? q[16] : q[3]); const rnd = (x) => Math.max(tk, Math.round(x / tk) * tk);
      const sig = 0.009 + r() * 0.012; const drift = (r() - 0.5) * 0.0016;
      const rows = new Array(dates.length);
      rows[dates.length - 1] = nt ? { d: dates[dates.length - 1], o: q[16], h: q[16], l: q[16], c: q[16], v: 0, t: 0, n: 0 } : { d: dates[dates.length - 1], o: q[13], h: q[14], l: q[15], c: q[3], v: q[10], t: q[11], n: q[17] };
      let c = q[16];
      const baseV = nt ? 1500 : q[10] * 2.4;
      for (let i = dates.length - 2; i >= 0; i--) {
        const close = rnd(c);
        const o = rnd(close * (1 + this.gauss(r) * sig * 0.35));
        const h = rnd(Math.max(o, close) * (1 + Math.abs(this.gauss(r)) * sig * 0.4));
        const l = rnd(Math.min(o, close) * (1 - Math.abs(this.gauss(r)) * sig * 0.4));
        const v = Math.round(baseV * Math.exp(this.gauss(r) * 0.35));
        const t = v * (o + h + l + close) / 4;
        rows[i] = { d: dates[i], o: o, h: h, l: l, c: close, v: v, t: t, n: t * (this.gauss(r) * 0.12 - 0.01) };
        c = close / (1 + drift + this.gauss(r) * sig);
      }
      H.sym[q[0]] = rows;
    });
    this.__hist = H;
    return H;
  }

  hm(s) { const t = 10 * 3600 + Math.max(0, s); const h = Math.floor(t / 3600); const m = Math.floor((t % 3600) / 60); const x = Math.floor(t % 60); return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x; }

  fmtDate(iso) { const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return iso.slice(8, 10) + '-' + M[Number(iso.slice(5, 7)) - 1] + '-' + iso.slice(0, 4); }

  fmt(v, dec) {
    if (v == null || (typeof v === 'number' && !isFinite(v))) { return '—'; }
    if (typeof v !== 'number') { return String(v); }
    if (dec === 0 && Math.abs(v) >= 1e9) { return (v / 1e9).toFixed(2) + 'B'; }
    return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }

  short(v) { if (v == null) { return '—'; } const a = Math.abs(v); const s = v < 0 ? '−' : ''; if (a >= 1e9) { return s + (a / 1e9).toFixed(2) + 'B'; } if (a >= 1e6) { return s + (a / 1e6).toFixed(2) + 'M'; } if (a >= 1e3) { return s + (a / 1e3).toFixed(1) + 'K'; } return s + a.toFixed(2); }

  pal(dark) { return dark ? { bg: '#0D0D0D', ink: '#E6E6E6', mute: '#8A8A8A', line: '#262626', up: '#2BD67B', dn: '#FF5A52', acc: '#FFB020', s: ['#FFB020', '#6FB7FF', '#B58CFF', '#2BD67B', '#FF7AB6'] } : { bg: '#FFFFFF', ink: '#0B1524', mute: '#5B6676', line: '#D6DEE8', up: '#00924A', dn: '#DC1F26', acc: '#1463FF', s: ['#1463FF', '#F08A00', '#6D28D9', '#00924A', '#D6336C'] }; }

  svgUrl(w, h, body, P) { const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" font-family="IBM Plex Sans, Segoe UI, Arial, sans-serif"><rect width="' + w + '" height="' + h + '" fill="' + P.bg + '"/>' + body + '</svg>'; return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }

  esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  flash(text) {
    const id = (this.__tid || 0) + 1; this.__tid = id;
    this.setState({ toast: { text: text, id: id } });
    setTimeout(() => { const t = (this.state || {}).toast; if (t && t.id === id) { this.setState({ toast: null }); } }, 3800);
  }

  // ======================= INDICATORS =======================
  inds() {
    // key: [label, group, params [[name, default]], short label fn]
    return {
      close: ['Close', 'Price', []], open: ['Open', 'Price', []], high: ['High', 'Price', []], low: ['Low', 'Price', []],
      chg: ['Change % (n bars)', 'Price', [['n', 1]]], hhv: ['Highest high (n)', 'Price', [['n', 20]]], llv: ['Lowest low (n)', 'Price', [['n', 20]]], dist52: ['% from 52-week high', 'Price', []],
      sma: ['SMA', 'Trend', [['n', 20]]], ema: ['EMA', 'Trend', [['n', 20]]], adx: ['ADX', 'Trend', [['n', 14]]],
      macd: ['MACD line', 'Momentum', [['fast', 12], ['slow', 26]]], macdsig: ['MACD signal', 'Momentum', [['fast', 12], ['slow', 26], ['sig', 9]]], macdhist: ['MACD histogram', 'Momentum', [['fast', 12], ['slow', 26], ['sig', 9]]],
      rsi: ['RSI', 'Momentum', [['n', 14]]], stochk: ['Stochastic %K', 'Momentum', [['n', 14], ['smooth', 3]]], stochd: ['Stochastic %D', 'Momentum', [['n', 14], ['smooth', 3]]], roc: ['Rate of change %', 'Momentum', [['n', 10]]],
      bbup: ['Bollinger upper', 'Volatility', [['n', 20], ['k', 2]]], bblow: ['Bollinger lower', 'Volatility', [['n', 20], ['k', 2]]], bbpct: ['Bollinger %B', 'Volatility', [['n', 20], ['k', 2]]], bbw: ['Bollinger bandwidth %', 'Volatility', [['n', 20], ['k', 2]]],
      atr: ['ATR', 'Volatility', [['n', 14]]], atrp: ['ATR % of price', 'Volatility', [['n', 14]]],
      volume: ['Volume', 'Volume & cash', []], avgvol: ['Average volume', 'Volume & cash', [['n', 20]]], relvol: ['Relative volume', 'Volume & cash', [['n', 20]]], obv: ['On-balance volume', 'Volume & cash', []],
      netcash: ['Net cash flow', 'Volume & cash', []], netcashn: ['Net cash flow, sum n', 'Volume & cash', [['n', 5]]], cashmap: ['Cash map %', 'Volume & cash', []],
      aiscore: ['✦ AI setup score', 'AI', []]
    };
  }

  indLabel(ind, p) {
    const d = this.inds()[ind]; if (!d) { return ind; }
    const ps = d[2].map((x, i) => (p && p[i] != null ? p[i] : x[1]));
    const short = { sma: 'SMA', ema: 'EMA', rsi: 'RSI', adx: 'ADX', macd: 'MACD', macdsig: 'MACD sig', macdhist: 'MACD hist', stochk: '%K', stochd: '%D', roc: 'ROC', bbup: 'BB up', bblow: 'BB low', bbpct: '%B', bbw: 'BB width', atr: 'ATR', atrp: 'ATR %', avgvol: 'Avg vol', relvol: 'Rel vol', netcashn: 'Net cash Σ', chg: 'Chg %', hhv: 'HHV', llv: 'LLV' }[ind];
    return ps.length ? (short || d[0]) + '(' + ps.join(',') + ')' : d[0];
  }

  sma(a, n) { const o = new Array(a.length).fill(null); let s = 0; let k = 0; for (let i = 0; i < a.length; i++) { if (a[i] == null) { s = 0; k = 0; continue; } s += a[i]; k++; if (k > n) { s -= a[i - n]; k = n; } if (k === n) { o[i] = s / n; } } return o; }
  ema(a, n) { const o = new Array(a.length).fill(null); const al = 2 / (n + 1); let e = null; let k = 0; let s = 0; for (let i = 0; i < a.length; i++) { const x = a[i]; if (x == null) { continue; } if (e == null) { s += x; k++; if (k === n) { e = s / n; o[i] = e; } } else { e = x * al + e * (1 - al); o[i] = e; } } return o; }
  wilder(a, n) { const o = new Array(a.length).fill(null); let e = null; let s = 0; let k = 0; for (let i = 0; i < a.length; i++) { const x = a[i]; if (x == null) { continue; } if (e == null) { s += x; k++; if (k === n) { e = s / n; o[i] = e; } } else { e = (e * (n - 1) + x) / n; o[i] = e; } } return o; }
  std(a, n) { const m = this.sma(a, n); return a.map((x, i) => { if (m[i] == null) { return null; } let s = 0; for (let j = i - n + 1; j <= i; j++) { s += (a[j] - m[i]) * (a[j] - m[i]); } return Math.sqrt(s / n); }); }
  roll(a, n, f) { return a.map((x, i) => { if (i < n - 1) { return null; } let v = a[i]; for (let j = i - n + 1; j <= i; j++) { v = f(v, a[j]); } return v; }); }
  op2(a, b, f) { const n = Math.max(Array.isArray(a) ? a.length : 0, Array.isArray(b) ? b.length : 0); const o = new Array(n); for (let i = 0; i < n; i++) { const x = Array.isArray(a) ? a[i] : a; const y = Array.isArray(b) ? b[i] : b; o[i] = x == null || y == null ? null : f(x, y); } return o; }

  series(sym, tf) {
    this.__ser = this.__ser || {}; const key = sym + '|' + tf;
    if (this.__ser[key]) { return this.__ser[key]; }
    let S;
    if (tf === 'D') { const h = this.hist().sym[sym]; S = { t: h.map((x) => x.d), o: h.map((x) => x.o), h: h.map((x) => x.h), l: h.map((x) => x.l), c: h.map((x) => x.c), v: h.map((x) => x.v), n: h.map((x) => x.n), to: h.map((x) => x.t) }; }
    else { const z = this.sim().sym[sym]; const b = z.bars; S = { t: b.map((x, i) => this.hm(i * 60).slice(0, 5)), o: b.map((x) => x.o), h: b.map((x) => x.h), l: b.map((x) => x.l), c: b.map((x) => x.c), v: b.map((x) => x.v), n: b.map((x) => x.n), to: b.map((x) => x.t) }; }
    S.cache = {}; this.__ser[key] = S; return S;
  }

  calc(S, ind, p) {
    const d = this.inds()[ind]; if (!d) { return []; }
    const ps = d[2].map((x, i) => { const v = p && p[i] != null && p[i] !== '' ? Number(p[i]) : x[1]; return isFinite(v) && v > 0 ? v : x[1]; });
    const key = ind + ':' + ps.join(','); if (S.cache[key]) { return S.cache[key]; }
    const n = Math.round(ps[0] || 1); const c = S.c; let out;
    const tr = () => c.map((x, i) => (i ? Math.max(S.h[i] - S.l[i], Math.abs(S.h[i] - c[i - 1]), Math.abs(S.l[i] - c[i - 1])) : S.h[i] - S.l[i]));
    switch (ind) {
      case 'close': out = c; break; case 'open': out = S.o; break; case 'high': out = S.h; break; case 'low': out = S.l; break; case 'volume': out = S.v; break;
      case 'chg': out = c.map((x, i) => (i >= n ? (x - c[i - n]) / c[i - n] * 100 : null)); break;
      case 'hhv': out = this.roll(S.h, n, Math.max); break; case 'llv': out = this.roll(S.l, n, Math.min); break;
      case 'dist52': { const hh = this.roll(S.h, Math.min(250, c.length), Math.max); out = c.map((x, i) => (hh[i] == null ? null : (x - hh[i]) / hh[i] * 100)); break; }
      case 'sma': out = this.sma(c, n); break; case 'ema': out = this.ema(c, n); break;
      case 'rsi': { const up = c.map((x, i) => (i ? Math.max(0, x - c[i - 1]) : null)); const dn = c.map((x, i) => (i ? Math.max(0, c[i - 1] - x) : null)); const au = this.wilder(up, n); const ad = this.wilder(dn, n); out = au.map((u, i) => (u == null || ad[i] == null ? null : ad[i] === 0 ? 100 : 100 - 100 / (1 + u / ad[i]))); break; }
      case 'macd': case 'macdsig': case 'macdhist': { const line = this.op2(this.ema(c, ps[0]), this.ema(c, ps[1]), (a, b) => a - b); const sig = this.ema(line, ps[2] || 9); out = ind === 'macd' ? line : ind === 'macdsig' ? sig : this.op2(line, sig, (a, b) => a - b); break; }
      case 'stochk': case 'stochd': { const hh = this.roll(S.h, n, Math.max); const ll = this.roll(S.l, n, Math.min); const raw = c.map((x, i) => (hh[i] == null ? null : hh[i] === ll[i] ? 50 : (x - ll[i]) / (hh[i] - ll[i]) * 100)); const k = this.sma(raw, ps[1] || 3); out = ind === 'stochk' ? k : this.sma(k, 3); break; }
      case 'roc': out = c.map((x, i) => (i >= n ? (x - c[i - n]) / c[i - n] * 100 : null)); break;
      case 'bbup': case 'bblow': case 'bbpct': case 'bbw': { const m = this.sma(c, n); const sd = this.std(c, n); const k = ps[1] || 2; const up = this.op2(m, sd, (a, b) => a + k * b); const lo = this.op2(m, sd, (a, b) => a - k * b); out = ind === 'bbup' ? up : ind === 'bblow' ? lo : ind === 'bbpct' ? c.map((x, i) => (up[i] == null || up[i] === lo[i] ? null : (x - lo[i]) / (up[i] - lo[i]))) : m.map((x, i) => (x == null ? null : (up[i] - lo[i]) / x * 100)); break; }
      case 'atr': out = this.wilder(tr(), n); break;
      case 'atrp': { const a = this.wilder(tr(), n); out = a.map((x, i) => (x == null ? null : x / c[i] * 100)); break; }
      case 'adx': { const pdm = c.map((x, i) => { if (!i) { return null; } const u = S.h[i] - S.h[i - 1]; const d2 = S.l[i - 1] - S.l[i]; return u > d2 && u > 0 ? u : 0; }); const ndm = c.map((x, i) => { if (!i) { return null; } const u = S.h[i] - S.h[i - 1]; const d2 = S.l[i - 1] - S.l[i]; return d2 > u && d2 > 0 ? d2 : 0; }); const at = this.wilder(tr().map((x, i) => (i ? x : null)), n); const pd = this.wilder(pdm, n); const nd = this.wilder(ndm, n); const dx = at.map((a, i) => { if (a == null || pd[i] == null || !a) { return null; } const p1 = pd[i] / a * 100; const n1 = nd[i] / a * 100; return p1 + n1 ? Math.abs(p1 - n1) / (p1 + n1) * 100 : 0; }); out = this.wilder(dx, n); break; }
      case 'avgvol': out = this.sma(S.v, n); break; case 'relvol': { const a = this.sma(S.v, n); out = S.v.map((x, i) => (a[i] ? x / a[i] : null)); break; }
      case 'obv': { let o = 0; out = c.map((x, i) => { if (i) { o += x > c[i - 1] ? S.v[i] : x < c[i - 1] ? -S.v[i] : 0; } return o; }); break; }
      case 'netcash': out = S.n; break; case 'netcashn': out = this.roll(S.n, n, (a, b) => a + b).map((x, i) => (x == null ? null : S.n.slice(i - n + 1, i + 1).reduce((a, b) => a + b, 0))); break;
      case 'cashmap': out = S.to.map((t, i) => (t ? (t + S.n[i]) / 2 / t * 100 : null)); break;
      case 'aiscore': out = this.aiScoreSeries(S); break;
      default: out = c;
    }
    S.cache[key] = out; return out;
  }

  aiScoreParts(S) {
    const L = S.c.length - 1; const v = (ind, p) => { const a = this.calc(S, ind, p); return a[L]; };
    const close = S.c[L]; const s20 = v('sma', [20]); const s50 = v('sma', [50]); const rsi = v('rsi', [14]); const mh = v('macdhist', [12, 26, 9]); const a5 = v('avgvol', [5]); const a20 = v('avgvol', [20]); const rv = a5 != null && a20 ? a5 / a20 : null; const nc = v('netcashn', [5]); const atrp = v('atrp', [14]); const hh = v('hhv', [20]);
    return [
      ['Price above SMA(50)', 20, s50 != null && close > s50], ['SMA(20) above SMA(50)', 10, s20 != null && s50 != null && s20 > s50], ['RSI(14) between 50 and 70', 15, rsi != null && rsi >= 50 && rsi <= 70],
      ['MACD histogram above 0', 15, mh != null && mh > 0], ['5-bar avg volume 10% above 20-bar', 10, rv != null && rv > 1.1], ['5-bar net cash flow positive', 15, nc != null && nc > 0],
      ['ATR below 3% of price', 5, atrp != null && atrp < 3], ['Within 2% of the 20-bar high', 10, hh != null && close >= hh * 0.98]
    ];
  }
  aiScoreSeries(S) { const o = new Array(S.c.length).fill(null); o[S.c.length - 1] = this.aiScoreParts(S).reduce((a, x) => a + (x[2] ? x[1] : 0), 0); return o; }

  // ======================= FORMULA LANGUAGE (vectorised, safe) =======================
  fxCompile(src) {
    const toks = []; const re = /\s*(?:(\d+\.?\d*)|([A-Za-z_][A-Za-z0-9_]*)|(>=|<=|<>|!=|==|[-+*/(),<>=]))/y; let m; let pos = 0; const s = String(src || '');
    while (pos < s.length) { re.lastIndex = pos; m = re.exec(s); if (!m) { if (/^\s*$/.test(s.slice(pos))) { break; } throw new Error('Unexpected "' + s.slice(pos).trim().charAt(0) + '"'); } pos = re.lastIndex; toks.push(m[1] ? { t: 'n', v: Number(m[1]) } : m[2] ? { t: 'id', v: m[2].toUpperCase() } : { t: 'op', v: m[3] }); }
    let i = 0; const peek = () => toks[i]; const eat = (v) => { const k = toks[i]; if (!k || (v && k.v !== v)) { throw new Error('Expected ' + (v || 'a value') + (k ? ' near "' + k.v + '"' : ' at the end')); } i++; return k; };
    const FN = ['SMA', 'MA', 'AVG', 'EMA', 'RSI', 'MACD', 'MACDSIGNAL', 'MACDHIST', 'HHV', 'LLV', 'REF', 'ATR', 'BBUPPER', 'BBLOWER', 'STOCHK', 'ADX', 'CROSS', 'ABS', 'MAX', 'MIN', 'ROC', 'SUM', 'AISCORE'];
    const SER = { CLOSE: 'c', C: 'c', OPEN: 'o', O: 'o', HIGH: 'h', H: 'h', LOW: 'l', L: 'l', VOLUME: 'v', V: 'v', NETCASH: 'n', TURNOVER: 'to' };
    const prim = () => {
      const k = peek(); if (!k) { throw new Error('Formula ends too early'); }
      if (k.t === 'n') { i++; return { k: 'num', v: k.v }; }
      if (k.v === '(') { i++; const e = orE(); eat(')'); return e; }
      if (k.t === 'id') {
        i++;
        if (peek() && peek().v === '(') { if (FN.indexOf(k.v) < 0) { throw new Error('Unknown function ' + k.v + '()'); } i++; const args = []; if (peek() && peek().v !== ')') { args.push(orE()); while (peek() && peek().v === ',') { i++; args.push(orE()); } } eat(')'); return { k: 'fn', f: k.v, a: args }; }
        if (SER[k.v]) { return { k: 'ser', s: SER[k.v] }; }
        throw new Error('Unknown name ' + k.v);
      }
      throw new Error('Unexpected "' + k.v + '"');
    };
    const un = () => { const k = peek(); if (k && k.v === '-') { i++; return { k: 'neg', a: un() }; } if (k && k.v === 'NOT') { i++; return { k: 'not', a: un() }; } return prim(); };
    const mul = () => { let a = un(); while (peek() && (peek().v === '*' || peek().v === '/')) { const o = toks[i++].v; a = { k: 'bin', o: o, a: a, b: un() }; } return a; };
    const add = () => { let a = mul(); while (peek() && (peek().v === '+' || peek().v === '-')) { const o = toks[i++].v; a = { k: 'bin', o: o, a: a, b: mul() }; } return a; };
    const cmp = () => { let a = add(); const k = peek(); if (k && ['>', '<', '>=', '<=', '=', '==', '<>', '!='].indexOf(k.v) >= 0) { i++; a = { k: 'bin', o: k.v, a: a, b: add() }; } return a; };
    const andE = () => { let a = cmp(); while (peek() && peek().v === 'AND') { i++; a = { k: 'bin', o: 'AND', a: a, b: cmp() }; } return a; };
    const orE = () => { let a = andE(); while (peek() && peek().v === 'OR') { i++; a = { k: 'bin', o: 'OR', a: a, b: andE() }; } return a; };
    const ast = orE(); if (i < toks.length) { throw new Error('Unexpected "' + toks[i].v + '"'); }
    return ast;
  }

  fxEval(ast, S) {
    const N = S.c.length; const num = (x) => (Array.isArray(x) ? x : new Array(N).fill(x));
    const E = (n) => {
      if (n.k === 'num') { return n.v; }
      if (n.k === 'ser') { return S[n.s]; }
      if (n.k === 'neg') { return this.op2(E(n.a), -1, (a, b) => a * b); }
      if (n.k === 'not') { return num(E(n.a)).map((x) => (x == null ? null : x ? 0 : 1)); }
      if (n.k === 'bin') {
        const a = E(n.a); const b = E(n.b);
        const F = { '+': (x, y) => x + y, '-': (x, y) => x - y, '*': (x, y) => x * y, '/': (x, y) => (y === 0 ? null : x / y), '>': (x, y) => (x > y ? 1 : 0), '<': (x, y) => (x < y ? 1 : 0), '>=': (x, y) => (x >= y ? 1 : 0), '<=': (x, y) => (x <= y ? 1 : 0), '=': (x, y) => (Math.abs(x - y) < 1e-9 ? 1 : 0), '==': (x, y) => (Math.abs(x - y) < 1e-9 ? 1 : 0), '<>': (x, y) => (x !== y ? 1 : 0), '!=': (x, y) => (x !== y ? 1 : 0), AND: (x, y) => (x && y ? 1 : 0), OR: (x, y) => (x || y ? 1 : 0) }[n.o];
        return this.op2(num(a), num(b), F);
      }
      const a = n.a; const arg = (k, d) => (a[k] ? E(a[k]) : d); const sc = (k, d) => { const v = arg(k, d); return Array.isArray(v) ? v[v.length - 1] : v; };
      const ser1 = () => (a.length && Array.isArray(E(a[0])) ? E(a[0]) : S.c);
      const nArg = (k, d) => Math.max(1, Math.round(sc(k, d) || d));
      switch (n.f) {
        case 'SMA': case 'MA': case 'AVG': return this.sma(num(arg(0, S.c)), nArg(1, 20));
        case 'EMA': return this.ema(num(arg(0, S.c)), nArg(1, 20));
        case 'SUM': { const x = num(arg(0, S.c)); const k = nArg(1, 5); return x.map((v, i) => (i < k - 1 ? null : x.slice(i - k + 1, i + 1).reduce((p, q) => p + (q || 0), 0))); }
        case 'RSI': return a.length > 1 ? this.calc({ c: num(E(a[0])), h: S.h, l: S.l, o: S.o, v: S.v, n: S.n, to: S.to, cache: {} }, 'rsi', [nArg(1, 14)]) : this.calc(S, 'rsi', [nArg(0, 14)]);
        case 'MACD': return this.calc(S, 'macd', [nArg(0, 12), nArg(1, 26)]); case 'MACDSIGNAL': return this.calc(S, 'macdsig', [nArg(0, 12), nArg(1, 26), nArg(2, 9)]); case 'MACDHIST': return this.calc(S, 'macdhist', [nArg(0, 12), nArg(1, 26), nArg(2, 9)]);
        case 'HHV': return this.roll(num(ser1()), nArg(1, 20), Math.max); case 'LLV': return this.roll(num(ser1()), nArg(1, 20), Math.min);
        case 'REF': { const x = num(arg(0, S.c)); const k = nArg(1, 1); return x.map((v, i) => (i >= k ? x[i - k] : null)); }
        case 'ATR': return this.calc(S, 'atr', [nArg(0, 14)]); case 'ADX': return this.calc(S, 'adx', [nArg(0, 14)]); case 'STOCHK': return this.calc(S, 'stochk', [nArg(0, 14), 3]);
        case 'BBUPPER': return this.calc(S, 'bbup', [nArg(0, 20), sc(1, 2) || 2]); case 'BBLOWER': return this.calc(S, 'bblow', [nArg(0, 20), sc(1, 2) || 2]);
        case 'ROC': { const x = num(arg(0, S.c)); const k = nArg(1, 10); return x.map((v, i) => (i >= k && x[i - k] ? (v - x[i - k]) / x[i - k] * 100 : null)); }
        case 'ABS': return num(arg(0, 0)).map((v) => (v == null ? null : Math.abs(v)));
        case 'MAX': return this.op2(num(arg(0, 0)), num(arg(1, 0)), Math.max); case 'MIN': return this.op2(num(arg(0, 0)), num(arg(1, 0)), Math.min);
        case 'CROSS': { const x = num(arg(0, 0)); const y = num(arg(1, 0)); return x.map((v, i) => (i && v != null && y[i] != null && x[i - 1] != null && y[i - 1] != null ? (x[i - 1] <= y[i - 1] && v > y[i] ? 1 : 0) : null)); }
        case 'AISCORE': return this.calc(S, 'aiscore', []);
        default: return null;
      }
    };
    const r = E(ast); return Array.isArray(r) ? r : new Array(N).fill(r);
  }

  // ======================= SCANS =======================
  ops() { return [['>', 'is above'], ['<', 'is below'], ['>=', 'is at least'], ['<=', 'is at most'], ['xa', 'crosses above'], ['xb', 'crosses below'], ['up', 'is rising for'], ['dn', 'is falling for'], ['btw', 'is between'], ['near', 'is within % of']]; }

  presets() {
    const C = (l, op, r, extra) => Object.assign({ kind: 'ind', on: true, l: l, op: op, r: r, bars: 3, pct: 2 }, extra || {});
    const I = (ind, p) => ({ ind: ind, p: p || [] }); const V = (v, v2) => ({ kind: 'value', v: v, v2: v2 == null ? null : v2 });
    const R = (ind, p) => ({ kind: 'ind', ind: ind, p: p || [] });
    return [
      { id: 'p_rsi', name: 'RSI oversold bounce', tf: 'D', match: 'all', crit: [C(I('rsi', [14]), '<', V(45)), C(I('stochk', [14, 3]), '<', V(30)), C(I('close'), '>', R('bblow', [20, 2]))] },
      { id: 'p_trend', name: 'Uptrend: price over SMA 20 & 50', tf: 'D', match: 'all', crit: [C(I('close'), '>', R('sma', [20])), C(I('sma', [20]), '>', R('sma', [50])), C(I('adx', [14]), '>', V(20))] },
      { id: 'p_golden', name: 'Golden cross (SMA 50 / 200)', tf: 'D', match: 'all', crit: [C(I('sma', [50]), 'xa', R('sma', [200]), { bars: 60 })] },
      { id: 'p_macd', name: 'MACD bullish crossover', tf: 'D', match: 'all', crit: [C(I('macd', [12, 26]), 'xa', R('macdsig', [12, 26, 9]), { bars: 5 }), C(I('close'), '>', R('ema', [50]))] },
      { id: 'p_squeeze', name: 'Bollinger squeeze', tf: 'D', match: 'all', crit: [C(I('bbw', [20, 2]), '<', V(5)), C(I('atrp', [14]), '<', V(2.5))] },
      { id: 'p_vol', name: 'Rising volume with net inflow', tf: 'D', match: 'all', crit: [C(I('avgvol', [5]), '>', R('avgvol', [20])), C(I('netcashn', [5]), '>', V(0))] },
      { id: 'p_52w', name: 'Near 52-week high', tf: 'D', match: 'all', crit: [C(I('dist52'), '>=', V(-5)), C(I('rsi', [14]), '<', V(75))] },
      { id: 'p_ai', name: '✦ AI setup score ≥ 60', tf: 'D', match: 'all', crit: [C(I('aiscore'), '>=', V(60))] },
      { id: 'p_formula', name: 'ƒx Breakout formula', tf: 'D', match: 'all', crit: [{ kind: 'fx', on: true, expr: 'CLOSE >= HHV(HIGH, 20) * 0.97 AND SMA(VOLUME, 5) > SMA(VOLUME, 20) AND RSI(14) < 75', label: 'Breakout with volume' }] },
      { id: 'p_intra', name: 'Intraday: momentum this hour', tf: 'I', match: 'all', crit: [C(I('close'), '>', R('ema', [9])), C(I('rsi', [14]), '>', V(50)), C(I('netcashn', [15]), '>', V(0))] },
      { id: 'p_sell', name: 'Overbought & outflow (sell watch)', tf: 'D', match: 'atleast', atLeast: 2, crit: [C(I('rsi', [14]), '>', V(60)), C(I('bbpct', [20, 2]), '>', V(0.8)), C(I('netcashn', [5]), '<', V(0))] }
    ];
  }

  fill(scan) {
    const base = { tf: 'D', match: 'all', atLeast: 2, sector: 'all', list: 'all', minTov: 0, crit: [] };
    const s = Object.assign({}, base, JSON.parse(JSON.stringify(scan)));
    s.crit = s.crit.map((c, i) => Object.assign({ id: 'c' + i + Math.random().toString(36).slice(2, 6), on: true, kind: 'ind', bars: 3, pct: 2, l: { ind: 'close', p: [] }, op: '>', r: { kind: 'value', v: 0, v2: null } }, c));
    return s;
  }

  universe(scan) {
    const pins = ['1020', '1120', '1180']; const pf = ['1120', '1180', '1020', '1150', '1211', '1111', '1202', '1212']; const sec = this.sectorOf();
    return this.quotes().filter((q) => q[3] > 0).map((q) => q[0]).filter((s) => (scan.sector === 'all' || sec[s] === scan.sector) && (scan.list === 'all' || (scan.list === 'my' ? pins : pf).indexOf(s) >= 0));
  }

  critLabel(c) {
    const I18 = window.__stsI18n; const ar = !!I18 && I18.lang === 'ar';
    const T = (x) => { if (!ar) { return x; } const y = I18.tr(String(x)); return y == null ? x : y.trim(); };
    const AROP = { '>': 'أعلى من', '<': 'أدنى من', '>=': 'لا يقل عن', '<=': 'لا يزيد على', xa: 'يتقاطع صعوداً مع', xb: 'يتقاطع هبوطاً مع', up: 'يرتفع لمدة', dn: 'ينخفض لمدة', btw: 'بين', near: 'ضمن نسبة من' };
    const IL = (ind, p) => { const t = this.indLabel(ind, p); return ar && !/\(/.test(t) ? T(t) : t; };
    if (c.kind === 'fx') { return 'ƒx ' + (c.label || c.expr); }
    const op = ar ? AROP[c.op] || c.op : (this.ops().find((o) => o[0] === c.op) || ['', c.op])[1];
    const L = IL(c.l.ind, c.l.p);
    if (c.op === 'up' || c.op === 'dn') { return ar ? L + ' ' + op + ' ' + c.bars + ' شموع' : L + ' ' + op + ' ' + c.bars + ' bars'; }
    const R = c.r.kind === 'value' ? (c.op === 'btw' ? c.r.v + (ar ? ' و ' : ' and ') + c.r.v2 : String(c.r.v)) : IL(c.r.ind, c.r.p);
    if (c.op === 'near') { return ar ? L + ' ضمن ' + c.pct + '% من ' + R : L + ' is within ' + c.pct + '% of ' + R; }
    return L + ' ' + op + ' ' + R + (c.op === 'xa' || c.op === 'xb' ? (ar ? ' (آخر ' + c.bars + ' شموع)' : ' (last ' + c.bars + ' bars)') : '');
  }


  evalCrit(c, S) {
    const N = S.c.length; const L = N - 1;
    if (c.kind === 'fx') {
      try { const ast = this.__fx && this.__fx[c.expr] ? this.__fx[c.expr] : ((this.__fx = this.__fx || {})[c.expr] = this.fxCompile(c.expr)); const r = this.fxEval(ast, S); const v = r[L]; return { pass: !!v && v !== 0, val: v == null ? null : v, err: null }; } catch (err) { return { pass: false, val: null, err: err.message }; }
    }
    const a = this.calc(S, c.l.ind, c.l.p);
    const b = c.r.kind === 'ind' ? this.calc(S, c.r.ind, c.r.p) : new Array(N).fill(Number(c.r.v));
    const x = a[L]; const y = b[L];
    if (x == null) { return { pass: false, val: null, target: y, err: 'not enough bars' }; }
    let pass = false; const k = Math.max(1, Math.round(c.bars || 1));
    switch (c.op) {
      case '>': pass = y != null && x > y; break; case '<': pass = y != null && x < y; break; case '>=': pass = y != null && x >= y; break; case '<=': pass = y != null && x <= y; break;
      case 'xa': case 'xb': for (let i = Math.max(1, N - k); i < N; i++) { if (a[i] == null || b[i] == null || a[i - 1] == null || b[i - 1] == null) { continue; } if (c.op === 'xa' ? a[i - 1] <= b[i - 1] && a[i] > b[i] : a[i - 1] >= b[i - 1] && a[i] < b[i]) { pass = true; } } break;
      case 'up': case 'dn': pass = true; for (let i = N - k; i < N; i++) { if (i < 1 || a[i] == null || a[i - 1] == null || (c.op === 'up' ? a[i] <= a[i - 1] : a[i] >= a[i - 1])) { pass = false; } } break;
      case 'btw': { const lo = Math.min(Number(c.r.v), Number(c.r.v2)); const hi = Math.max(Number(c.r.v), Number(c.r.v2)); pass = x >= lo && x <= hi; break; }
      case 'near': pass = y != null && y !== 0 && Math.abs(x - y) / Math.abs(y) * 100 <= Number(c.pct || 2); break;
      default: pass = false;
    }
    return { pass: pass, val: x, target: c.op === 'btw' ? null : y, err: null };
  }

  run(scan) {
    const t0 = Date.now();
    const crit = scan.crit.filter((c) => c.on);
    const rows = this.universe(scan).map((sym) => {
      const S = this.series(sym, scan.tf); const z = this.sim().sym[sym]; const L = S.c.length - 1;
      const res = crit.map((c) => this.evalCrit(c, S));
      const passN = res.filter((r) => r.pass).length;
      const need = scan.match === 'all' ? crit.length : scan.match === 'any' ? 1 : Math.min(crit.length, Number(scan.atLeast) || 1);
      const tov = S.to[L] || 0;
      const ok = crit.length ? passN >= need && tov >= (Number(scan.minTov) || 0) * 1e6 : false;
      const prev = L > 0 ? S.c[L - 1] : z.prev;
      return { sym: sym, name: z.name, sector: this.sectorNames()[this.sectorOf()[sym]] || '—', last: S.c[L], pct: prev ? (S.c[L] - prev) / prev * 100 : 0, vol: S.v[L], tov: tov, score: this.calc(S, 'aiscore', [])[L], res: res, passN: passN, ok: ok };
    });
    const matched = rows.filter((r) => r.ok);
    return { rows: rows, matched: matched, crit: crit, ms: Math.max(1, Date.now() - t0), n: rows.length };
  }

  // ======================= AI =======================
  aiProbe() {
    if (this.__probe) { return; }
    this.__probe = true;
    try { const w = window; if (w.claude && typeof w.claude.use === 'function') { w.claude.use('sample').then((s) => { this.__s = s || null; this.setState({ aiReady: !!s }); }).catch(() => { this.__s = null; }); } } catch (err) { this.__s = null; }
  }

  parseIntent(txt) {
    const t = ' ' + String(txt || '').toLowerCase() + ' '; const crit = []; const num = (re, d) => { const m = re.exec(t); return m ? Number(m[1]) : d; };
    const C = (l, op, r, extra) => Object.assign({ kind: 'ind', on: true, l: l, op: op, r: r, bars: 3, pct: 2 }, extra || {});
    if (/oversold/.test(t)) { crit.push(C({ ind: 'rsi', p: [14] }, '<', { kind: 'value', v: num(/rsi (?:below|under|<) ?(\d+)/, 30) })); }
    else if (/overbought/.test(t)) { crit.push(C({ ind: 'rsi', p: [14] }, '>', { kind: 'value', v: num(/rsi (?:above|over|>) ?(\d+)/, 70) })); }
    else if (/rsi/.test(t)) { const m = /rsi[^0-9]*(above|over|below|under|>|<)\s*(\d+)/.exec(t); if (m) { crit.push(C({ ind: 'rsi', p: [14] }, /above|over|>/.test(m[1]) ? '>' : '<', { kind: 'value', v: Number(m[2]) })); } }
    if (/golden cross/.test(t)) { crit.push(C({ ind: 'sma', p: [50] }, 'xa', { kind: 'ind', ind: 'sma', p: [200] }, { bars: 10 })); }
    if (/death cross/.test(t)) { crit.push(C({ ind: 'sma', p: [50] }, 'xb', { kind: 'ind', ind: 'sma', p: [200] }, { bars: 10 })); }
    if (/macd/.test(t)) { crit.push(C({ ind: 'macd', p: [12, 26] }, /bear|below|sell/.test(t) ? 'xb' : 'xa', { kind: 'ind', ind: 'macdsig', p: [12, 26, 9] }, { bars: 5 })); }
    const ma = /(?:above|over) (?:the )?(\d+)[- ]?(?:day|bar)? ?(sma|ema|moving average|ma)/.exec(t); if (ma) { crit.push(C({ ind: 'close', p: [] }, '>', { kind: 'ind', ind: ma[2] === 'ema' ? 'ema' : 'sma', p: [Number(ma[1])] })); }
    const mb = /(?:below|under) (?:the )?(\d+)[- ]?(?:day|bar)? ?(sma|ema|moving average|ma)/.exec(t); if (mb) { crit.push(C({ ind: 'close', p: [] }, '<', { kind: 'ind', ind: mb[2] === 'ema' ? 'ema' : 'sma', p: [Number(mb[1])] })); }
    if (/uptrend|trending up/.test(t)) { crit.push(C({ ind: 'sma', p: [20] }, '>', { kind: 'ind', ind: 'sma', p: [50] })); }
    if (/bollinger|squeeze/.test(t)) { crit.push(C({ ind: 'bbw', p: [20, 2] }, '<', { kind: 'value', v: 8 })); }
    if (/volume (?:spike|surge)|high volume|unusual volume/.test(t)) { crit.push(C({ ind: 'relvol', p: [20] }, '>', { kind: 'value', v: 1.5 })); }
    if (/inflow|buying/.test(t)) { crit.push(C({ ind: 'netcashn', p: [5] }, '>', { kind: 'value', v: 0 })); }
    if (/outflow|selling/.test(t)) { crit.push(C({ ind: 'netcashn', p: [5] }, '<', { kind: 'value', v: 0 })); }
    if (/52[- ]?week high|new high|breakout/.test(t)) { crit.push(C({ ind: 'dist52', p: [] }, '>=', { kind: 'value', v: -3 })); }
    if (/adx|strong trend/.test(t)) { crit.push(C({ ind: 'adx', p: [14] }, '>', { kind: 'value', v: 25 })); }
    if (/\bai\b|best setup|score/.test(t)) { crit.push(C({ ind: 'aiscore', p: [] }, '>=', { kind: 'value', v: 60 })); }
    if (/gain|up today|rising today/.test(t)) { crit.push(C({ ind: 'chg', p: [1] }, '>', { kind: 'value', v: 0 })); }
    if (/los(er|ing)|down today|falling today/.test(t)) { crit.push(C({ ind: 'chg', p: [1] }, '<', { kind: 'value', v: 0 })); }
    if (!crit.length) { crit.push(C({ ind: 'aiscore', p: [] }, '>=', { kind: 'value', v: 50 })); }
    const secs = { banks: /bank/, fin: /financ/, mat: /material|petrochem|chemical|mining/, cap: /capital goods|industrial/, cons: /consumer/ }; let sector = 'all'; Object.keys(secs).forEach((k) => { if (secs[k].test(t)) { sector = k; } });
    const nm = String(txt || '').trim();
    return { name: nm.length > 44 ? nm.slice(0, 42) + '…' : nm, tf: /intraday|today|this hour|minute/.test(t) ? 'I' : 'D', match: /\bany\b|either|\bor\b/.test(t) ? 'any' : 'all', sector: sector, list: /my watch|watch ?list/.test(t) ? 'my' : /portfolio|holding/.test(t) ? 'pf' : 'all', crit: crit };
  }

  scanWithAI() {
    const txt = (this.state.askText || '').trim(); if (!txt) { this.flash('Describe the stocks you are looking for first'); return; }
    const apply = (p, via) => { const sc = this.fill(Object.assign({ id: 'new_' + Date.now().toString(36), sector: 'all', list: 'all', minTov: 0 }, p)); this.setState({ scan: sc, cur: sc.id, dirty: true, askBusy: false, askVia: via, sel: null, review: null }); this.flash('Scan built by ' + via + ' — check the criteria, then SAVE'); };
    const s = this.__s; if (!s) { apply(this.parseIntent(txt), 'the offline assistant'); return; }
    this.setState({ askBusy: true });
    const I = this.inds(); const opIds = this.ops().map((o) => o[0]);
    const prompt = ['You build stock scans in Smart Ticker (Saudi market). Turn the request into scanner criteria.', 'Request: ' + txt,
      'Indicators (key: label, params in order): ' + Object.keys(I).map((k) => k + ': ' + I[k][0] + ' [' + I[k][2].map((x) => x[0] + '=' + x[1]).join(', ') + ']').join('; '),
      'Operators: ' + this.ops().map((o) => o[0] + ' (' + o[1] + ')').join(', ') + '. "xa"/"xb" use bars = look-back; "up"/"dn" use bars = consecutive bars; "btw" uses r.v and r.v2; "near" uses pct.',
      'Formula criteria are allowed: {"kind":"fx","expr":"CLOSE > SMA(CLOSE,20) AND RSI(14) < 70","label":"..."} using CLOSE OPEN HIGH LOW VOLUME NETCASH, SMA EMA RSI MACD MACDSIGNAL MACDHIST HHV LLV REF ATR BBUPPER BBLOWER STOCHK ADX CROSS ABS MAX MIN ROC SUM AISCORE, AND OR NOT.',
      'Return JSON {"scan": {"name": "...", "tf": "D" or "I", "match": "all" or "any", "sector": "all"|"banks"|"fin"|"mat"|"cap"|"cons", "list": "all"|"my"|"pf", "crit": [{"kind":"ind","l":{"ind":"rsi","p":[14]},"op":"<","r":{"kind":"value","v":30},"bars":3,"pct":2} or {"kind":"ind","l":{...},"op":">","r":{"kind":"ind","ind":"sma","p":[50]}} or formula]}} only.'];
    s.json(this.__i18nPrompt ? this.__i18nPrompt(prompt) : prompt, { cache: false }).then((r) => {
      const c = r && r.scan; if (!c || !Array.isArray(c.crit)) { apply(this.parseIntent(txt), 'the offline assistant'); return; }
      const okInd = (x) => x && I[x.ind] ? { ind: x.ind, p: Array.isArray(x.p) ? x.p.slice(0, 3).map(Number) : [] } : null;
      const crit = c.crit.slice(0, 8).map((k) => {
        if (k && k.kind === 'fx' && typeof k.expr === 'string') { try { this.fxCompile(k.expr); return { kind: 'fx', expr: k.expr.slice(0, 300), label: String(k.label || '').slice(0, 60) }; } catch (err) { return null; } }
        const l = okInd(k && k.l); if (!l || opIds.indexOf(k.op) < 0) { return null; }
        const rr = k.r && k.r.kind === 'ind' ? okInd(k.r) : null;
        return { kind: 'ind', l: l, op: k.op, r: rr ? Object.assign({ kind: 'ind' }, rr) : { kind: 'value', v: Number(k.r && k.r.v) || 0, v2: k.r && k.r.v2 != null ? Number(k.r.v2) : null }, bars: Math.max(1, Math.min(50, Number(k.bars) || 3)), pct: Math.max(0.1, Math.min(50, Number(k.pct) || 2)) };
      }).filter(Boolean);
      if (!crit.length) { apply(this.parseIntent(txt), 'the offline assistant'); return; }
      apply({ name: String(c.name || txt).slice(0, 50), tf: c.tf === 'I' ? 'I' : 'D', match: c.match === 'any' ? 'any' : 'all', sector: ['all', 'banks', 'fin', 'mat', 'cap', 'cons'].indexOf(c.sector) >= 0 ? c.sector : 'all', list: ['all', 'my', 'pf'].indexOf(c.list) >= 0 ? c.list : 'all', crit: crit }, 'Claude');
    }).catch(() => apply(this.parseIntent(txt), 'the offline assistant'));
  }

  offlineReview(scan, R) {
    const I = window.__stsI18n; const ar = !!I && I.lang === 'ar'; const T = (x) => { if (!ar) { return x; } const y = I.tr(String(x)); return y == null ? x : y.trim(); };
    const m = R.matched.slice().sort((a, b) => (b.score || 0) - (a.score || 0));
    if (!m.length) { return ar ? 'لا توجد أسهم تحقق كل الشروط. جرّب مطابقة «أيٌّ منها» أو خفّف قيم الشروط.' : 'No symbol passes every criterion. Try matching ANY criterion or loosen the thresholds.'; }
    const top = m.slice(0, 3); const best = top[0];
    const parts = this.aiScoreParts(this.series(best.sym, scan.tf));
    const yes = parts.filter((p) => p[2]).map((p) => p[0]); const no = parts.filter((p) => !p[2]).map((p) => p[0]);
    if (ar) { return m.length + ' من ' + R.n + ' رمزاً تحقق الشروط. الأعلى في درجة الإعداد: ' + top.map((r) => T(r.name) + ' (' + Math.round(r.score) + ')').join('، ') + '. لدى ' + T(best.name) + ': ' + yes.map(T).join('، ') + (no.length ? '؛ لكن لا يتحقق: ' + no.map(T).join('، ') : '') + '. الدرجة نموذج قواعد شفاف وليست توصية استثمارية.'; }
    return m.length + ' of ' + R.n + ' symbols pass. Highest setup scores: ' + top.map((r) => r.name + ' (' + Math.round(r.score) + ')').join(', ') + '. ' + best.name + ' has: ' + yes.join(', ') + (no.length ? '; missing: ' + no.join(', ') : '') + '. The score is a transparent rule model, not a recommendation.';
  }

  aiReview(scan, R) {
    const s = this.__s;
    if (!s) { this.setState({ review: { text: this.offlineReview(scan, R), via: 'Offline assistant' } }); return; }
    this.setState({ reviewBusy: true });
    const lines = R.matched.slice(0, 15).map((r) => r.sym + ' ' + r.name + ': last ' + this.fmt(r.last, 2) + ', chg ' + r.pct.toFixed(2) + '%, AI score ' + Math.round(r.score || 0) + ', ' + r.res.map((x, i) => this.critLabel(R.crit[i]) + ' = ' + (x.val == null ? 'n/a' : this.fmt(x.val, 2))).join('; '));
    const prompt = ['You are PRO AI inside Smart Ticker (Saudi market). Review the results of a stock scan in 3-5 sentences: what the matches have in common, which look strongest on the data, and what to check next. No buy/sell advice or price predictions.',
      'Scan: ' + scan.name + ' · ' + (scan.tf === 'D' ? 'daily bars (SAMPLE history)' : 'intraday 1-minute bars (prototype feed)') + ' · criteria: ' + R.crit.map((c) => this.critLabel(c)).join(' / '), 'Matches (' + R.matched.length + ' of ' + R.n + '):', lines.join('\n') || 'none', 'Return JSON {"reply": "..."}.'];
    s.json(this.__i18nPrompt ? this.__i18nPrompt(prompt) : prompt, { cache: false }).then((r) => { const t = String((r && r.reply) || '').trim(); this.setState({ reviewBusy: false, review: { text: t || this.offlineReview(scan, R), via: t ? 'Claude' : 'Offline assistant' } }); })
      .catch(() => this.setState({ reviewBusy: false, review: { text: this.offlineReview(scan, R), via: 'Offline assistant (Claude unavailable)' } }));
  }

  // ======================= CHARTS =======================
  spark(arr, P) {
    const a = arr.filter((x) => x != null); if (a.length < 2) { return ''; }
    const W = 90; const H = 22; const lo = Math.min(...a); const hi = Math.max(...a); const sp = hi - lo || 1;
    const pts = a.map((v, i) => (i * (W - 2) / (a.length - 1) + 1).toFixed(1) + ',' + (H - 2 - (v - lo) / sp * (H - 4)).toFixed(1)).join(' ');
    const up = a[a.length - 1] >= a[0];
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><polyline fill="none" stroke="' + (up ? P.up : P.dn) + '" stroke-width="1.5" points="' + pts + '"/></svg>');
  }

  detailChart(sym, scan, P) {
    const S = this.series(sym, scan.tf); const n = Math.min(scan.tf === 'D' ? 90 : 60, S.c.length); const s0 = S.c.length - n;
    const W = 820; const H = 300; const L = 8; const Rr = 58; const T = 10; const VB = 46; const Bm = 22; const PH = H - T - Bm - VB;
    const sl = (a) => a.slice(s0);
    const o = sl(S.o); const h = sl(S.h); const l = sl(S.l); const c = sl(S.c); const v = sl(S.v); const t = sl(S.t);
    const overl = []; const add = (ind, p, col) => { const a = sl(this.calc(S, ind, p)); overl.push([a, col, this.indLabel(ind, p)]); };
    const seen = {};
    scan.crit.filter((x) => x.on && x.kind === 'ind').forEach((x) => { [x.l, x.r.kind === 'ind' ? x.r : null].forEach((z) => { if (z && ['sma', 'ema', 'bbup', 'bblow', 'hhv', 'llv'].indexOf(z.ind) >= 0) { const k = z.ind + (z.p || []).join(','); if (!seen[k]) { seen[k] = 1; add(z.ind, z.p, P.s[(overl.length + 1) % P.s.length]); } } }); });
    if (!overl.length) { add('sma', [20], P.s[1]); add('sma', [50], P.s[2]); }
    const all = h.concat(l).concat([].concat(...overl.map((x) => x[0]))).filter((x) => x != null);
    const hi = Math.max(...all); const lo = Math.min(...all); const sp = hi - lo || 1; const cw = (W - L - Rr) / n; const Y = (x) => T + PH * (hi - x) / sp;
    const vmax = Math.max(...v, 1);
    let b = '';
    for (let k = 0; k <= 4; k++) { const x = lo + sp * k / 4; b += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(x).toFixed(1) + '" y2="' + Y(x).toFixed(1) + '" stroke="' + P.line + '"/><text x="' + (W - Rr + 6) + '" y="' + (Y(x) + 4).toFixed(1) + '" font-size="10.5" fill="' + P.mute + '">' + x.toFixed(2) + '</text>'; }
    const step = Math.max(1, Math.ceil(n / 8));
    for (let i = 0; i < n; i++) {
      const cx = L + cw * (i + 0.5); const up = c[i] >= o[i]; const col = up ? P.up : P.dn;
      b += '<line x1="' + cx.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y1="' + Y(h[i]).toFixed(1) + '" y2="' + Y(l[i]).toFixed(1) + '" stroke="' + col + '"/>';
      b += '<rect x="' + (cx - cw * 0.32).toFixed(1) + '" y="' + Y(Math.max(o[i], c[i])).toFixed(1) + '" width="' + Math.max(1, cw * 0.64).toFixed(1) + '" height="' + Math.max(1, Math.abs(Y(o[i]) - Y(c[i]))).toFixed(1) + '" fill="' + col + '"/>';
      const vh = v[i] / vmax * (VB - 6); b += '<rect x="' + (cx - cw * 0.32).toFixed(1) + '" y="' + (H - Bm - vh).toFixed(1) + '" width="' + Math.max(1, cw * 0.64).toFixed(1) + '" height="' + vh.toFixed(1) + '" fill="' + col + '" opacity="0.35"/>';
      if (i % step === 0) { const lab = scan.tf === 'D' ? t[i].slice(8, 10) + '/' + t[i].slice(5, 7) : t[i]; b += '<text x="' + cx.toFixed(1) + '" y="' + (H - 6) + '" font-size="10.5" text-anchor="middle" fill="' + P.mute + '">' + lab + '</text>'; }
    }
    overl.forEach((ov, k) => { const pts = ov[0].map((x, i) => (x == null ? null : (L + cw * (i + 0.5)).toFixed(1) + ',' + Y(x).toFixed(1))).filter(Boolean); if (pts.length > 1) { b += '<polyline fill="none" stroke="' + ov[1] + '" stroke-width="1.6" points="' + pts.join(' ') + '"/>'; } b += '<text x="' + (L + 6 + k * 110) + '" y="' + (T + 12) + '" font-size="11" fill="' + ov[1] + '">' + this.esc(ov[2]) + '</text>'; });
    return this.svgUrl(W, H, b, P);
  }

  // ======================= EXPORT =======================
  matrix(scan, R, forExcel) {
    const rows = R.matched.length ? R.matched : [];
    const head = ['Symbol', 'Name', 'Sector', 'Last', '% Change', 'Volume', 'Turnover', '✦ AI score'].concat(R.crit.map((c) => this.critLabel(c)));
    const body = rows.map((r) => [r.sym, r.name, r.sector, forExcel ? Number(r.last.toFixed(2)) : this.fmt(r.last, 2), forExcel ? Number(r.pct.toFixed(2)) : this.fmt(r.pct, 2), r.vol, forExcel ? Number(r.tov.toFixed(2)) : this.fmt(r.tov, 2), r.score == null ? null : Math.round(r.score)].concat(r.res.map((x) => (x.val == null ? (forExcel ? null : '—') : forExcel ? Number(Number(x.val).toFixed(4)) : this.fmt(x.val, 2)))));
    return { head: head, body: body, rows: rows };
  }

  doExport(kind) {
    const scan = this.__scan; const R = this.__R; const base = 'STS_Scan_' + scan.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
    const m = this.matrix(scan, R, true); let ok = true; let msg = '';
    const save = (txt, type, fname, note) => { ok = this.saveBlob(new Blob([txt], { type: type }), fname); msg = note || 'Saved ' + fname; };
    try {
      if (!m.rows.length && ['def', 'mywatch'].indexOf(kind) < 0) { this.setState({ exportOpen: false }); this.flash('No matches to export — run a scan that returns symbols'); return; }
      if (kind === 'xlsx' || kind === 'xlsxLive') {
        const sheets = [];
        if (kind === 'xlsxLive') { const F = ['ltp', 'pctChg', 'vol', 'tovr']; sheets.push({ name: 'Live', rows: [['Symbol', 'Name', 'Last', '% Change', 'Volume', 'Turnover']].concat(m.rows.map((r) => [r.sym, r.name].concat(F.map((f, i) => ({ f: 'GetCellValue("DFN|45333|' + f + '|ST' + r.sym + '.TDWL")', v: [r.last, r.pct, r.vol, r.tov][i] }))))), widths: [10, 22, 12, 12, 14, 16] }); }
        sheets.push({ name: 'Matches', rows: [m.head].concat(m.body), widths: m.head.map((h, i) => (i === 1 ? 22 : i > 7 ? 24 : 12)) });
        sheets.push({ name: 'Criteria', rows: [['#', 'Criterion', 'Passing symbols']].concat(R.crit.map((c, i) => [i + 1, this.critLabel(c), R.rows.filter((r) => r.res[i].pass).length])).concat([[], ['Match', scan.match === 'all' ? 'ALL criteria' : scan.match === 'any' ? 'ANY criterion' : 'At least ' + scan.atLeast], ['Bars', scan.tf === 'D' ? 'Daily · SAMPLE history ending 08-Oct-2026' : '1-minute · prototype intraday feed, 08-Oct-2026'], ['Scanned', R.n + ' symbols, ' + R.matched.length + ' matches']]), widths: [6, 60, 16] });
        ok = this.saveBlob(this.xlsxBlob(sheets), base + (kind === 'xlsxLive' ? '_live' : '') + '.xlsx'); msg = kind === 'xlsxLive' ? 'Saved live Excel (PRO 12 GetCellValue formulas update while the desktop app runs)' : 'Saved ' + base + '.xlsx';
      } else if (kind === 'csv') {
        const txt = [m.head].concat(m.body).map((r) => r.map((v) => (v == null ? '' : typeof v === 'string' && /[",]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v)).join(',')).join('\n');
        save('﻿' + txt, 'text/csv', base + '.csv', 'Saved ' + base + '.csv — opens in Excel, Power BI, Google Sheets');
      } else if (kind === 'json') { save(JSON.stringify({ scan: scan.name, bars: scan.tf, criteria: R.crit.map((c) => this.critLabel(c)), matches: m.rows.map((r) => { const o = {}; m.head.forEach((h, i) => { o[h] = m.body[m.rows.indexOf(r)][i]; }); return o; }) }, null, 2), 'application/json', base + '.json'); }
      else if (kind === 'tv') { save('###' + scan.name.replace(/[,#]/g, ' ') + ',' + m.rows.map((r) => 'TADAWUL:' + r.sym).join(','), 'text/plain', base + '_TradingView.txt', 'Saved TradingView watchlist — in TradingView: Watchlist › Import list'); }
      else if (kind === 'ami') { save(m.rows.map((r) => r.sym + '.SR').join('\r\n'), 'text/plain', base + '_symbols.tls', 'Saved symbol list (.tls) for AmiBroker / MetaStock — adjust the suffix to your data vendor'); }
      else if (kind === 'copy') { navigator.clipboard.writeText([m.head].concat(m.body).map((r) => r.map((v) => (v == null ? '' : v)).join('\t')).join('\n')); msg = 'Copied ' + m.rows.length + ' rows — paste into Excel or any app'; }
      else if (kind === 'copysym') { navigator.clipboard.writeText(m.rows.map((r) => r.sym).join(', ')); msg = 'Copied ' + m.rows.length + ' symbols'; }
      else if (kind === 'def') { save(JSON.stringify({ format: 'sts-scan', version: 1, scan: scan }, null, 2), 'application/json', base + '.stsscan.json', 'Saved the scan definition — share it or IMPORT it on another workstation'); }
      else if (kind === 'mywatch') { let w = []; try { w = JSON.parse(window.localStorage.getItem('sts.mywatch') || '[]'); } catch (err) { w = []; } m.rows.forEach((r) => { if (w.indexOf(r.sym) < 0) { w.push(r.sym); } }); try { window.localStorage.setItem('sts.mywatch', JSON.stringify(w)); } catch (err) { /* blocked */ } msg = m.rows.length + ' symbols added to My Watch'; }
      else if (kind === 'report') {
        let arr = []; try { arr = JSON.parse(window.localStorage.getItem('sts.reports') || '[]'); } catch (err) { arr = []; }
        arr.push({ id: 'rep_' + Date.now().toString(36), name: 'Scan · ' + scan.name, mode: scan.tf === 'D' ? 'h' : 'rt', refresh: 'live', rtPreset: 'session', hPreset: '1M', interval: 'D', rows: 'symbols', sector: 'all', list: 'all', syms: m.rows.map((r) => r.sym), sortKey: 'pct', sortDir: -1, topN: 20, cols: ['sym', 'name', 'last', 'pct', 'vol', 'tov', 'netCash'], blocks: [{ kind: 'kpi' }, { kind: 'table' }, { kind: 'chart', chart: scan.tf === 'D' ? 'line' : 'bar', metric: 'pct' }, { kind: 'ai' }] });
        try { window.localStorage.setItem('sts.reports', JSON.stringify(arr)); } catch (err) { ok = false; }
        msg = 'Report “Scan · ' + scan.name + '” added to Reports › My reports';
        try { if (window.PRO13 && window.PRO13.has('reports')) { setTimeout(() => window.PRO13.mount('reports'), 600); } } catch (err) { /* canvas */ }
      } else if (kind === 'chart') { try { if (window.PRO13 && window.PRO13.has('chart')) { window.PRO13.mount('chart'); return; } } catch (err) { /* canvas */ } msg = 'Open the Pro Chart board on the canvas'; }
    } catch (err) { ok = false; }
    this.setState({ exportOpen: false });
    this.flash(ok ? msg : 'Saving files is blocked here — use COPY, or open the standalone index.html');
  }

  importDef(e) {
    const f = e.target.files && e.target.files[0]; if (!f) { return; }
    const rd = new FileReader();
    rd.onload = () => { try { const o = JSON.parse(String(rd.result)); const sc = o && o.scan ? o.scan : o; if (!sc || !Array.isArray(sc.crit)) { throw new Error('bad'); } const s = this.fill(Object.assign({}, sc, { id: 'imp_' + Date.now().toString(36) })); this.setState({ scan: s, cur: s.id, dirty: true, sel: null, review: null }); this.flash('Imported “' + s.name + '”'); } catch (err) { this.flash('That file is not a Smart Ticker scan'); } };
    rd.readAsText(f);
  }

  loadSaved() { if (this.state.saved) { return this.state.saved; } try { return JSON.parse(window.localStorage.getItem('sts.scans') || '[]') || []; } catch (err) { return []; } }
  persist(arr) { try { window.localStorage.setItem('sts.scans', JSON.stringify(arr)); } catch (err) { /* blocked */ } }

  // ======================= RENDER =======================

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


  // ---------- Scanner workspace (design system) ----------
  // ---------- Language: English / Arabic (RTL). Shared by every board; the choice is kept in localStorage 'sts.lang'. ----------
  __i18nBoot() {
    const me = this;
    const DICT = {"% Change": "نسبة التغير", "% Chg": "نسبة التغير", "ALBILAD": "البلاد", "ALERT": "تنبيه", "ALINMA": "الإنماء", "All": "الكل", "ALL": "الكل", "All sectors": "جميع القطاعات", "ALRAJHI": "الراجحي", "AMLAK": "أملاك", "ASTRA INDUSTRIAL": "أسترا الصناعية", "Auctions": "المزادات", "Banks": "البنوك", "BAWAN": "بوان", "BJAZ": "الجزيرة", "BRIGHT": "فاتح", "Change": "التغير", "Chg": "التغير", "Clear": "مسح", "Clipboard": "الحافظة", "Close": "إغلاق", "CLOSE": "الإغلاق", "Close menu": "إغلاق القائمة", "Columns…": "الأعمدة…", "Comma": "فاصلة", "Compare with": "مقارنة مع", "COPY": "نسخ", "Copy": "نسخ", "DARK": "داكن", "Day": "يوم", "Done": "تم", "EXPORT": "تصدير", "FORMULA": "معادلة", "Formula builder": "منشئ المعادلات", "High": "الأعلى", "HIGH": "الأعلى", "Index": "المؤشر", "Intraday · {0} min": "خلال اليوم · {0} دقيقة", "Language": "اللغة", "Last": "آخر سعر", "Layout": "التخطيط", "Low": "الأدنى", "LOW": "الأدنى", "MAADEN": "معادن", "Main Market": "السوق الرئيسية", "Market": "السوق", "Market Watch": "مراقبة السوق", "Materials": "المواد الأساسية", "Maximize": "تكبير", "Menu map": "خريطة القوائم", "MEPCO": "ميبكو", "MODE": "الوضع", "My Watch": "قائمتي", "My Watch · {0}": "قائمتي · {0}", "Name": "الاسم", "NEW": "جديد", "Offline AI": "ذكاء اصطناعي دون اتصال", "OPEN": "الافتتاح", "Open": "الافتتاح", "Price": "السعر", "Pro Chart": "الرسم البياني المتقدم", "PRO CHART": "الرسم البياني المتقدم", "Profile": "الملف الشخصي", "Qty": "الكمية", "Reset": "إعادة ضبط", "Reset layout": "إعادة ضبط التخطيط", "RESULTS · {0}": "النتائج · {0}", "SEND": "إرسال", "SNB": "الأهلي", "Studies library": "مكتبة المؤشرات", "Sym": "الرمز", "Symbol": "الرمز", "TADAWUL GROUP": "مجموعة تداول", "TAKWEEN": "تكوين", "Tick": "وحدة التغير", "Time": "الوقت", "Trading": "التداول", "TURNOVER": "القيمة", "Turnover": "القيمة", "VIEW": "العرض", "VOL": "الكمية", "VOLUME": "الكمية", "Volume": "الكمية", "WATCH": "المراقبة", "Workspace": "مساحة العمل", "Workspace {0}": "مساحة العمل {0}", "{0} AM": "{0} ص", "{0} days": "{0} يوم", "{0} days · {1} min": "{0} يوم · {1} دقيقة", "{0} matches": "{0} نتيجة", "{0} rows": "{0} صف", "{0} SNB · {1} ({2})": "{0} الأهلي · {1} ({2})", "{0} week": "{0} أسبوع", "★ MY WATCH": "★ قائمتي", "Banks {0}": "البنوك {0}", "CASH": "النقد", "Cash": "النقد", "Cash map %": "خريطة السيولة %", "Example": "مثال", "Formula": "معادلة", "Offline assistant": "المساعد دون اتصال", "Top {0} holdings": "أكبر {0} أسهم", "{0} of {1}": "{0} من {1}", "{0} SAR": "{0} ريال", "{0} sectors": "{0} قطاعات", "{0} sh · {1} SAR · {2}": "{0} سهم · {1} ريال · {2}", "{0} weight": "وزن {0}", "✦ Offline AI": "✦ ذكاء اصطناعي دون اتصال", "ANY": "الكل", "Buy {0}2M SAR": "شراء {0}2M ريال", "Buy {0}5M SAR": "شراء {0}5M ريال", "PRESETS": "إعدادات مسبقة", "RESET ·": "إعادة ضبط ·", "Sell {0}9M SAR": "بيع {0}9M ريال", "{0} of {1} symbols": "{0} من {1} رمز", "+ Compare": "+ مقارنة", "Add indicator…": "إضافة مؤشر فني…", "Alert": "تنبيه", "Arrow": "سهم", "Bollinger %B {0} {1}": "بولنجر %B {0} {1}", "Chart": "الرسم البياني", "EMA {0} close": "EMA {0} الإغلاق", "HIST": "المدرج", "MACD {0} {1} {2} HIST": "MACD {0} {1} {2} المدرج", "MACD {0} {1} {2} SIG": "MACD {0} {1} {2} الإشارة", "Momentum {0}": "الزخم {0}", "SIG": "الإشارة", "Stochastic %K {0} {1} {2}": "ستوكاستيك %K {0} {1} {2}", "yes": "نعم", "{0} close": "إغلاق {0}", "Compare with ▸": "مقارنة مع ▸", "Help": "المساعدة", "Search actions…": "البحث في الإجراءات…", "type": "اكتب", "bars": "شموع", "Bollinger %B": "بولينجر %B", "Columns": "الأعمدة", "Compare": "مقارنة", "daily": "يومي", "Momentum": "الزخم", "Note": "ملاحظة", "session": "الجلسة", "Stochastic": "ستوكاستيك", "Text": "نص", "Trend": "الاتجاه", "Volatility": "التذبذب", "{0} lines": "{0} خطوط", "+ Add": "+ إضافة", "+ New ▾": "+ جديد ▾", "Actions ▾": "الإجراءات ▾", "AI review": "مراجعة بالذكاء الاصطناعي", "Delete": "حذف", "Duplicate": "تكرار", "IND": "مؤشر", "Indicator": "مؤشر فني", "Indicators ▾": "المؤشرات ▾", "Logic ▾": "المنطق ▾", "Math ▾": "رياضيات ▾", "New scan": "مسح جديد", "now {0}": "الآن {0}", "Number": "رقم", "off": "متوقف", "Price ▾": "السعر ▾", "RESULTS": "النتائج", "Save": "حفظ", "Saved": "تم الحفظ", "SCAN": "مسح", "Scan": "مسح", "Search": "بحث", "Stop": "وقف", "Tip": "نصيحة", "TO": "إلى", "Value": "القيمة", "{0} bar": "{0} شمعة", "{0} bars": "{0} شموع", "— Indicators —": "— المؤشرات الفنية —", "— Price —": "— السعر —", "— Value —": "— القيمة —", "✦ AI": "✦ ذكاء اصطناعي", "✦ Format": "✦ تنسيق", "⭱ Export": "⭱ تصدير", "⭳ Import": "⭳ استيراد", "AGE": "العمر", "Broker": "الوسيط", "for": "مقابل", "Portfolio": "المحفظة", "REVIEW": "مراجعة", "SAVE {0}": "وفّر {0}", "{0}–{1} kg": "{0}–{1} كجم", "+ Chart": "+ رسم بياني", "+ Text": "+ نص", "+ ✦ AI": "+ ✦ ذكاء اصطناعي", "Apr": "أبريل", "Aug": "أغسطس", "Capital goods": "السلع الرأسمالية", "Consumer durables": "السلع الاستهلاكية المعمرة", "Custom": "مخصص", "Daily": "يومي", "Daily {0}": "يومي {0}", "Date": "التاريخ", "Dec": "ديسمبر", "Deleted “": "تم حذف “", "EXPORT ▾": "تصدير ▾", "Excel .xlsx · live RTD formulas": "Excel .xlsx · معادلات RTD مباشرة", "Feb": "فبراير", "Financial services": "الخدمات المالية", "From": "من", "Info": "معلومات", "Jan": "يناير", "Jul": "يوليو", "Jun": "يونيو", "Last {0} min": "آخر {0} دقيقة", "Last {0} min · {1} cols": "آخر {0} دقيقة · {1} أعمدة", "Live": "مباشر", "Live · {0} s": "مباشر · {0} ث", "Main Market (all)": "السوق الرئيسية (الكل)", "Mar": "مارس", "May": "مايو", "Mode": "الوضع", "Move down": "تحريك لأسفل", "Move up": "تحريك لأعلى", "Net cash flow": "صافي التدفق النقدي", "Nov": "نوفمبر", "Oct": "أكتوبر", "Oct-{0}": "أكتوبر-{0}", "Off": "إيقاف", "Offline assistant (Claude unavailable)": "المساعد دون اتصال (Claude غير متاح)", "Open the Market Watch board on the canvas": "افتح لوحة مراقبة السوق على مساحة العمل", "Portfolio holdings": "الأسهم المملوكة في المحفظة", "Report": "تقرير", "Reports": "التقارير", "Rows": "الصفوف", "Saved “": "تم حفظ “", "Sector": "القطاع", "Sep": "سبتمبر", "Sep-{0}": "سبتمبر-{0}", "Symbols": "الرموز", "To": "إلى", "Value ≥ {0}": "القيمة ≥ {0}", "Volume {0}": "الكمية {0}", "the offline assistant": "المساعد دون اتصال", "{0} selected": "{0} محدد", "{0} up · {1} down": "{0} مرتفع · {1} منخفض", "{0} · ALBILAD": "{0} · البلاد", "{0} · ALINMA": "{0} · الإنماء", "{0} · ALRAJHI": "{0} · الراجحي", "{0} · MAADEN": "{0} · معادن", "{0} · SNB": "{0} · الأهلي", "{0} · TADAWUL GROUP": "{0} · مجموعة تداول", "{0} · daily · {1} cols": "{0} · يومي · {1} أعمدة", "{0}-Apr-{1} → {2}-Oct-{3} · daily": "{0}-أبريل-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Aug-{1}": "{0}-أغسطس-{1}", "{0}-Jan-{1} → {2}-Oct-{3} · daily": "{0}-يناير-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Jul-{1}": "{0}-يوليو-{1}", "{0}-Jul-{1} → {2}-Oct-{3} · daily": "{0}-يوليو-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Oct-{1}": "{0}-أكتوبر-{1}", "{0}-Oct-{1} ·": "{0}-أكتوبر-{1} ·", "{0}-Oct-{1} · {2} – {3}": "{0}-أكتوبر-{1} · {2} – {3}", "{0}-Oct-{1} → {2}-Oct-{3} · daily": "{0}-أكتوبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Sep-{1}": "{0}-سبتمبر-{1}", "{0}-Sep-{1} → {2}-Oct-{3} · daily": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}–{1} · {2} cols": "{0}–{1} · {2} أعمدة", "● unsaved changes": "● تغييرات غير محفوظة", "✦ BUILD": "✦ إنشاء", "✦ Claude connected": "✦ Claude متصل", "% from {0}-week high": "% من أعلى {0} أسبوع", "+ INDICATOR": "+ مؤشر", "+ MY WATCH": "+ قائمتي", "+ NEW": "+ جديد", "+ ƒx FORMULA": "+ ƒx معادلة", "+ ✦ AI SCORE": "+ ✦ درجة الذكاء الاصطناعي", "ALL criteria": "كل الشروط", "ANY criterion": "أي شرط", "ATR % of price": "ATR % من السعر", "ATR below {0} of price": "ATR أقل من {0} من السعر", "Add a criterion to start scanning.": "أضف شرطاً لبدء المسح.", "Add matches to My Watch": "أضف النتائج المطابقة إلى قائمتي", "AmiBroker / MetaStock symbol list": "قائمة رموز AmiBroker / MetaStock", "At least": "على الأقل", "Average volume": "متوسط الكمية", "Avg vol": "متوسط الكمية", "BB low": "BB السفلي", "BB width": "عرض BB", "Bollinger bandwidth %": "عرض نطاق بولينجر %", "Bollinger lower": "بولينجر السفلي", "Bollinger squeeze": "انضغاط بولينجر", "Bollinger upper": "بولينجر العلوي", "CRITERIA": "الشروط", "CRITERIA CHECK": "فحص الشروط", "CSV · Power BI, Google Sheets": "CSV · Power BI و Google Sheets", "Change % (n bars)": "نسبة التغير (n شموع)", "Charting platforms": "منصات الرسوم البيانية", "Chg %": "نسبة التغير", "Close review": "إغلاق المراجعة", "Condition": "الشرط", "Copied": "تم النسخ", "Copy symbols": "نسخ الرموز", "Copy table": "نسخ الجدول", "Create a report from the matches": "إنشاء تقرير من النتائج المطابقة", "Criteria": "الشروط", "Custom formula": "معادلة مخصصة", "Daily bars": "شموع يومية", "Daily bars · SAMPLE history ending {0}-Oct-{1}": "شموع يومية · سجل تاريخي تجريبي حتى {0}-أكتوبر-{1}", "Daily · {0} criteria · ≥{1}": "يومي · {0} شروط · ≥{1}", "Delete scan": "حذف المسح", "Describe the scan": "صف المسح", "Describe the stocks you are looking for first": "صف الأسهم التي تبحث عنها أولاً", "Describe the stocks you want in plain words": "صف الأسهم التي تريدها بكلمات بسيطة", "Duplicate criterion": "تكرار الشرط", "EXPORT / SEND ▾": "تصدير / إرسال ▾", "Enable criterion": "تفعيل الشرط", "Example:": "مثال:", "Excel .xlsx · matches + criteria": "Excel .xlsx · النتائج المطابقة + الشروط", "Expected": "متوقع", "Files": "الملفات", "Formula ends too early": "المعادلة تنتهي مبكراً", "Formula name": "اسم المعادلة", "Golden cross (SMA {0} / {1})": "التقاطع الذهبي (SMA {0} / {1})", "Golden cross or MACD bullish crossover": "التقاطع الذهبي أو تقاطع MACD الصاعد", "Highest high (n)": "أعلى قمة (n)", "IMPORT": "استيراد", "Import a scan definition (.json)": "استيراد تعريف مسح (.json)", "Imported “": "تم استيراد “", "Intraday · {0} criteria · ≥{1}": "خلال اليوم · {0} شروط · ≥{1}", "Intraday: momentum this hour": "خلال اليوم: الزخم في هذه الساعة", "JSON · APIs and scripts": "JSON · الواجهات البرمجية والسكربتات", "Lowest low (n)": "أدنى قاع (n)", "MACD bullish crossover": "تقاطع MACD الصاعد", "MACD hist": "مدرج MACD", "MACD histogram": "مدرج MACD التكراري", "MACD histogram above {0}": "مدرج MACD أعلى من {0}", "MACD line": "خط MACD", "MACD sig": "إشارة MACD", "MACD signal": "خط إشارة MACD", "MY SCANS": "مسوحاتي", "Match": "مطابقة", "Matches": "نتائج مطابقة", "Min turnover (M SAR)": "أدنى قيمة تداول (مليون ريال)", "Name this formula": "سمِّ هذه المعادلة", "Near {0}-week high": "قرب أعلى {0} أسبوع", "Net cash flow, sum n": "صافي التدفق النقدي، مجموع n", "Net cash Σ": "صافي السيولة Σ", "Net cash Σ({0})": "صافي السيولة Σ({0})", "No matches to export — run a scan that returns symbols": "لا توجد نتائج مطابقة للتصدير — شغّل مسحاً يُرجع رموزاً", "No symbol passes every criterion. Try matching ANY criterion or loosen the thresholds.": "لا يوجد رمز يستوفي كل الشروط. جرّب مطابقة أي شرط أو خفّف الحدود.", "No symbol passes these criteria. Try ANY, loosen a threshold, or show non-matching rows.": "لا يوجد رمز يستوفي هذه الشروط. جرّب أي شرط، أو خفّف أحد الحدود، أو اعرض الصفوف غير المطابقة.", "Nothing saved yet — open a preset or build one, then SAVE.": "لا يوجد شيء محفوظ بعد — افتح إعداداً مسبقاً أو أنشئ مسحاً، ثم احفظ.", "On-balance volume": "حجم التوازن (OBV)", "Open Pro Chart": "فتح الرسم البياني المتقدم", "Open the Pro Chart board on the canvas": "فتح لوحة الرسم البياني المتقدم على مساحة العمل", "Overbought & outflow (sell watch)": "تشبع شرائي وتدفق خارج (مراقبة للبيع)", "Oversold stocks with a volume spike": "أسهم في تشبع بيعي مع قفزة في الكمية", "Price above SMA({0})": "السعر أعلى من SMA({0})", "RSI oversold bounce": "ارتداد RSI من التشبع البيعي", "RSI({0}) between {1} and {2}": "RSI({0}) بين {1} و {2}", "Rate of change %": "معدل التغير %", "Rel vol": "الكمية النسبية", "Relative volume": "الكمية النسبية", "Remove": "إزالة", "Remove criterion": "إزالة الشرط", "Report “Scan ·": "تقرير “مسح ·", "Request:": "الطلب:", "Rising volume with net inflow": "كمية متزايدة مع تدفق داخل صافٍ", "SAVE TO MY SCANS": "حفظ في مسوحاتي", "SCANS": "المسوحات", "SHOW MATCHES ONLY": "عرض النتائج المطابقة فقط", "SHOW NON-MATCHING TOO": "عرض غير المطابقة أيضاً", "SMA({0}) above SMA({1})": "SMA({0}) أعلى من SMA({1})", "Save scan definition (.stsscan.json)": "حفظ تعريف المسح (.stsscan.json)", "Saved TradingView watchlist — in TradingView: Watchlist › Import list": "تم حفظ قائمة مراقبة TradingView — في TradingView: Watchlist › Import list", "Saved symbol list (.tls) for AmiBroker / MetaStock — adjust the suffix to your data vendor": "تم حفظ قائمة الرموز (.tls) لـ AmiBroker / MetaStock — عدّل اللاحقة حسب مزود بياناتك", "Saved the scan definition — share it or IMPORT it on another workstation": "تم حفظ تعريف المسح — شاركه أو استورده على محطة عمل أخرى", "Scan built by": "مسح أنشأه", "Scan name": "اسم المسح", "Scan ·": "مسح ·", "Scan:": "مسح:", "Scanned": "تم مسح", "Scanned {0} symbols in {1} ms": "تم مسح {0} رمز في {1} ملي ثانية", "Scanner": "الماسح", "Search scans": "بحث في المسوحات", "Stochastic %D": "ستوكاستيك %D", "Stochastic %K": "ستوكاستيك %K", "Technical indicators · ƒx formulas · ✦ AI": "مؤشرات فنية · معادلات ƒx · ✦ ذكاء اصطناعي", "TradingView watchlist (.txt)": "قائمة مراقبة TradingView (.txt)", "Transparent rule model (weights shown). Not a recommendation.": "نموذج قواعد شفاف (الأوزان معروضة). ليس توصية.", "UNIVERSE": "نطاق الأسهم", "Unexpected \"": "غير متوقع \"", "Unexpected \">\"": "غير متوقع \">\"", "Unknown name": "اسم غير معروف", "Uptrend: price over SMA {0} & {1}": "اتجاه صاعد: السعر أعلى من SMA {0} و {1}", "Volume & cash": "الكمية والسيولة", "Within {0} of the {1}-bar high": "ضمن {0} من أعلى {1} شمعة", "a value": "قيمة", "crosses above": "يتقاطع صعوداً مع", "crosses below": "يتقاطع هبوطاً مع", "fast": "سريع", "is above": "أعلى من", "is at least": "لا يقل عن", "is at most": "لا يزيد على", "is below": "أدنى من", "is between": "بين", "is falling for": "ينخفض لمدة", "is rising for": "يرتفع لمدة", "is within % of": "ضمن نسبة من", "not enough bars": "لا توجد شموع كافية", "of {0} symbols · {1} active criteria · {2} ms": "من {0} رمز · {1} شروط فعّالة · {2} ملي ثانية", "sig": "إشارة", "slow": "بطيء", "smooth": "تنعيم", "vs {0}": "مقابل {0}", "within bars": "خلال شموع", "{0} / {1} pass": "{0} / {1} مستوفٍ", "{0} HI": "{0} الأعلى", "{0} LO": "{0} الأدنى", "{0} min": "{0} دقيقة", "{0}-bar avg volume {1} above {2}-bar": "متوسط الكمية لـ {0} شمعة {1} أعلى من {2} شمعة", "{0}-bar net cash flow positive": "صافي التدفق النقدي لـ {0} شمعة إيجابي", "{0}-minute bars · prototype intraday feed, {1}-Oct-{2} {3}–{4}": "شموع {0} دقيقة · بيانات النموذج الأولي خلال اليوم، {1}-أكتوبر-{2} {3}–{4}", "ƒx Breakout formula": "ƒx معادلة الاختراق", "ƒx formula language": "ƒx لغة المعادلات", "▶ RUN SCAN": "▶ تشغيل المسح", "✓ Formula OK": "✓ المعادلة صحيحة", "✦ AI REVIEW OF RESULTS": "✦ مراجعة النتائج بالذكاء الاصطناعي", "✦ AI REVIEW ·": "✦ مراجعة الذكاء الاصطناعي ·", "✦ AI SETUP SCORE · MODEL": "✦ درجة الإعداد بالذكاء الاصطناعي · النموذج", "✦ AI score": "✦ درجة الذكاء الاصطناعي", "✦ AI setup score": "✦ درجة الإعداد بالذكاء الاصطناعي", "✦ AI setup score ≥ {0}": "✦ درجة الإعداد بالذكاء الاصطناعي ≥ {0}", "✦ SCAN": "✦ مسح", "All sectors · {0}": "جميع القطاعات · {0}", "All · {0}": "الكل · {0}", "Banks · {0}": "البنوك · {0}", "Bright": "فاتح", "Cell": "خلية", "Columns:": "الأعمدة:", "Drag to resize": "اسحب لتغيير الحجم", "Index · {0}": "المؤشر · {0}", "Layout “": "التخطيط “", "List": "القائمة", "Materials · {0}": "المواد الأساسية · {0}", "NET": "الصافي", "None": "بدون", "SHOW": "إظهار", "Saving files is blocked here": "حفظ الملفات غير مسموح هنا", "TASI sector": "قطاع TASI", "columns ·": "أعمدة ·", "shown": "معروض", "symbols": "رموز", "{0} symbols": "{0} رمز", "⁦NET⁩": "⁦الصافي⁩", "⁦shown⁩": "⁦معروضة⁩", "⁦{0} symbols⁩": "⁦{0} رمز⁩", "#{0} %K({1}) is below {2}": "#{0} ‏%K({1}) أقل من {2}", "#{0} RSI({1}) is below {2}": "#{0} RSI({1}) أقل من {2}", "%K({0}) is below {1}": "%K({0}) أقل من {1}", "AI review of results": "مراجعة النتائج بالذكاء الاصطناعي", "AI scanning": "المسح بالذكاء الاصطناعي", "AI score · all symbols": "تقييم الذكاء الاصطناعي · جميع الرموز", "AI ≥ {0}": "ذكاء اصطناعي ≥ {0}", "AND": "و", "Add AI score criterion": "إضافة معيار تقييم الذكاء الاصطناعي", "Add indicator criterion": "إضافة معيار مؤشر", "Add them to My Watch, open them in Pro Chart or export to Excel.": "أضفها إلى قائمتي، أو افتحها في الرسم البياني المتقدم، أو صدّرها إلى Excel.", "Add ƒx formula criterion": "إضافة معيار معادلة ƒx", "Advanced": "متقدم", "Advanced mode · every tool and panel": "الوضع المتقدم · جميع الأدوات واللوحات", "Advanced · {0}-{1}-{2} {3}": "متقدم · {0}-{1}-{2} {3}", "Any score": "أي تقييم", "Avg AI score": "متوسط تقييم الذكاء الاصطناعي", "Avg change": "متوسط التغير", "Back to Market Watch": "العودة إلى مراقبة السوق", "Beginner": "مبتدئ", "Beginner mode · guided steps and the essentials": "وضع المبتدئ · خطوات موجّهة والأساسيات", "Build & test": "البناء والاختبار", "Built-in views": "طرق العرض المدمجة", "Cash {0} SAR": "النقد {0} ريال", "Chart review": "مراجعة الرسم البياني", "Chart, criteria check and AI setup score of the selected stock.": "الرسم البياني وفحص المعايير وتقييم الذكاء الاصطناعي للسهم المحدد.", "Check one stock": "افحص سهماً واحداً", "Choose and order your quick actions": "اختر إجراءاتك السريعة ورتّبها", "Clear result filters": "مسح تصفية النتائج", "Click a result to see its chart and which criteria it passes.": "انقر على نتيجة لعرض رسمها البياني والمعايير التي تحققها.", "Collapse panel": "طي اللوحة", "Command palette": "لوحة الأوامر", "Create a report": "إنشاء تقرير", "Criteria funnel": "قمع المعايير", "Customize quick actions": "تخصيص الإجراءات السريعة", "Daily bars · SAMPLE history ending {0}-Oct-{1} ·": "شموع يومية · تاريخ عينة ينتهي في {0}-أكتوبر-{1} ·", "Delete view": "حذف العرض", "Describe it, review it, refine it": "صفها، راجعها، حسّنها", "Describe the stocks you want in plain words; AI builds the criteria.": "صف الأسهم التي تريدها بكلمات بسيطة، ويبني الذكاء الاصطناعي المعايير.", "Describe the stocks you want; AI turns it into criteria you can edit.": "صف الأسهم التي تريدها، ويحوّلها الذكاء الاصطناعي إلى معايير قابلة للتعديل.", "Each row shows the price, the values behind every criterion and an AI setup score from {0} to {1}.": "يعرض كل صف السعر وقيم كل معيار وتقييم الذكاء الاصطناعي للنموذج من {0} إلى {1}.", "English": "الإنجليزية", "Every panel, column and tool": "كل لوحة وعمود وأداة", "Expand panel": "توسيع اللوحة", "Experience level": "مستوى الخبرة", "Export": "تصدير", "Export / send": "تصدير / إرسال", "Export / send →": "تصدير / إرسال ←", "Export CSV": "تصدير CSV", "Export to Excel": "تصدير إلى Excel", "Filter results": "تصفية النتائج", "Financial services · last {0} daily bars (SAMPLE history)": "الخدمات المالية · آخر {0} شمعة يومية (تاريخ عينة)", "Getting started": "البداية", "Go to": "الانتقال إلى", "Guided layout with the essentials": "تخطيط موجّه بالأساسيات", "Hide panel": "إخفاء اللوحة", "Hit rate": "نسبة الإصابة", "How many stocks pass, where they come from and how they score.": "كم سهمًا يجتاز المعايير، ومن أين تأتي، وكيف يتم تقييمها.", "Import": "استيراد", "Large results table and detail chart": "جدول نتائج كبير ورسم بياني تفصيلي", "Library, builder and results side by side": "المكتبة والمنشئ والنتائج جنبًا إلى جنب", "Matches by sector": "النتائج المطابقة حسب القطاع", "Matching stocks with indicator values, AI score and a {0}-day sparkline.": "الأسهم المطابقة مع قيم المؤشرات وتقييم الذكاء الاصطناعي ورسم مصغر لـ {0} يوم.", "Maximize panel": "تكبير اللوحة", "My view {0}": "عرضي {0}", "My views": "طرق العرض الخاصة بي", "Name this view, e.g. Morning review": "سمِّ هذا العرض، مثال: مراجعة الصباح", "New here? Follow these steps. Switch to": "جديد هنا؟ اتبع هذه الخطوات. بدّل إلى", "No matching command": "لا يوجد أمر مطابق", "No result matches these filters.": "لا توجد نتيجة تطابق عوامل التصفية هذه.", "Open Formula builder": "فتح منشئ المعادلات", "Open library →": "فتح المكتبة ←", "Open the Scan library and click a preset such as \"RSI oversold bounce\". The results update at once.": "افتح مكتبة المسح وانقر على نموذج جاهز مثل \"RSI oversold bounce\". تتحدث النتائج فورًا.", "Or describe it in words": "أو صفه بالكلمات", "Panels": "اللوحات", "Panels · drag a panel header to move it, its corner to resize": "اللوحات · اسحب عنوان اللوحة لنقلها، وزاويتها لتغيير الحجم", "Pick a ready-made scan": "اختر مسحًا جاهزًا", "Presets & saved scans": "النماذج الجاهزة وعمليات المسح المحفوظة", "Pro Scanner": "الماسح المتقدم", "QUICK": "سريع", "Quick actions": "الإجراءات السريعة", "RSI({0}) is below {1}": "RSI({0}) أقل من {1}", "Read the results": "اقرأ النتائج", "Ready-made presets and your saved scans.": "نماذج جاهزة وعمليات المسح المحفوظة لديك.", "Restore panel": "استعادة اللوحة", "Results": "النتائج", "Results focus": "إبراز النتائج", "Results overview": "نظرة عامة على النتائج", "Run scan": "تشغيل المسح", "Save current view…": "حفظ العرض الحالي…", "Save scan": "حفظ المسح", "Save the current layout, mode and filters as a view to come back to it in one click.": "احفظ التخطيط والوضع وعوامل التصفية الحالية كعرض للعودة إليه بنقرة واحدة.", "Save view": "حفظ العرض", "Save →": "حفظ ←", "Saved views": "طرق العرض المحفوظة", "Scan builder": "منشئ المسح", "Scan library": "مكتبة المسح", "Scan with AI": "المسح بالذكاء الاصطناعي", "Scan with AI →": "المسح بالذكاء الاصطناعي ←", "Search actions, panels, views…": "ابحث في الإجراءات واللوحات وطرق العرض…", "Search commands": "بحث في الأوامر", "Search every action, panel and view (Ctrl+K)": "ابحث في كل الإجراءات واللوحات وطرق العرض (Ctrl+K)", "Select a result to see its chart": "اختر نتيجة لعرض رسمها البياني", "Show detail →": "عرض التفاصيل ←", "Show non-matching too": "عرض غير المطابقة أيضًا", "Show results →": "عرض النتائج ←", "Show, hide and arrange panels": "إظهار اللوحات وإخفاؤها وترتيبها", "Start over": "ابدأ من جديد", "Step through matches on a big chart": "تصفح النتائج المطابقة على رسم بياني كبير", "Step-by-step guide for new users.": "دليل خطوة بخطوة للمستخدمين الجدد.", "Stop {0}": "وقف {0}", "Switch to Advanced mode": "التبديل إلى الوضع المتقدم", "Switch to Beginner mode": "التبديل إلى وضع المبتدئ", "Symbol detail": "تفاصيل الرمز", "TDWL · {0}-Oct-{1} {2}": "TDWL · {0}-أكتوبر-{1} {2}", "Tick the actions you use most; ▲▼ sets their order on the bar. Every action is also in Ctrl+K.": "حدد الإجراءات الأكثر استخدامًا؛ ▲▼ يضبط ترتيبها على الشريط. كل إجراء متاح أيضًا في Ctrl+K.", "Total · {0} holdings": "الإجمالي · {0} سهم مملوك", "TradingView watchlist": "قائمة مراقبة TradingView", "Type an action, panel, view or screen…": "اكتب إجراءً أو لوحة أو عرضًا أو شاشة…", "Type what you are looking for, e.g. \"banks above the {0}-day average with net inflow\", and AI builds the criteria.": "اكتب ما تبحث عنه، مثل \"البنوك فوق متوسط {0} يوم مع صافي تدفق داخل\"، ويبني الذكاء الاصطناعي المعايير.", "Universe": "نطاق الأسهم", "Universe and criteria: indicators, ƒx formulas and the AI setup score.": "النطاق والمعايير: المؤشرات ومعادلات ƒx ودرجة الإعداد بالذكاء الاصطناعي.", "Use the matches": "استخدام النتائج المطابقة", "View name": "اسم العرض", "Views": "طرق العرض", "above": "أعلى من", "and": "و", "at": "عند", "at the top any time for every tool, or press": "في الأعلى في أي وقت لكل الأدوات، أو اضغط", "below": "أدنى من", "crosses": "يتقاطع", "for every command": "لكل الأوامر", "is above (>)": "أعلى من (>)", "is below (<)": "أدنى من (<)", "of the matches": "من النتائج المطابقة", "of {0} symbols": "من {0} رمز", "then": "ثم", "to find any action.": "للعثور على أي إجراء.", "today −{0}": "اليوم −{0}", "today, matches": "اليوم، المطابقة", "{0} / {1} done": "{0} / {1} منجز", "{0} ALINMA · {1} SAR · {2} · P&L {3} · today {4}": "{0} الإنماء · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ALRAJHI · {1} SAR · {2} · P&L {3} · today {4}": "{0} الراجحي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ASTRA INDUSTRIAL · {1} SAR · {2} · P&L {3} · today {4}": "{0} أسترا الصناعية · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} BJAZ · {1} SAR · {2} · P&L {3} · today {4}": "{0} BJAZ · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MAADEN · {1} SAR · {2} · P&L {3} · today {4}": "{0} معادن · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MEPCO · {1} SAR · {2} · P&L {3} · today {4}": "{0} MEPCO · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} SNB · {1} SAR · {2} · P&L {3} · today {4}": "{0} الأهلي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} TADAWUL GROUP · {1} SAR · {2} · P&L {3} · today {4}": "{0} مجموعة تداول · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} active criteria": "{0} معايير نشطة", "{0} commands": "{0} أمر", "{0} of {1} shown": "عرض {0} من {1}", "{0} presets": "{0} إعدادات مسبقة", "{0} · cap {1}": "{0} · الحد الأقصى {1}", "▲ above {0} cap": "▲ أعلى من حد {0}", "Cash map": "خريطة السيولة", "Click": "انقر", "IN {0}": "في {0}", "Net cash": "صافي السيولة", "Vol": "الكمية", "symbols ·": "رمز ·", "{0} s": "{0} ث", "{0} tr": "{0} صفقة", "· now": "· الآن", "★ My Watch": "★ قائمتي", "File": "ملف", "Trade": "تداول", "RIBL": "الرياض", "NASEEJ": "نسيج", "SHAKER": "شاكر", "ASLAK": "أسلاك", "SHL": "دار التمليك", "BCI": "الكيميائية الأساسية", "EIC": "صناعات كهربائية", "Indicators": "المؤشرات", "Math": "رياضيات", "Logic": "منطق", "Actions": "إجراءات", "{0} cols": "{0} أعمدة", "{0} criteria": "{0} شروط", "{0} added to My Watch": "تمت إضافة {0} إلى قائمتي", "last {0} daily bars (SAMPLE history)": "آخر {0} شمعة يومية (سجل تاريخي تجريبي)", "today, {0}-minute bars (prototype feed)": "اليوم، شموع {0} دقيقة (بيانات النموذج الأولي)", "e.g. Banks above the {0}-day SMA with RSI under {1} and net inflow": "مثال: البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "Banks above the {0}-day SMA with RSI under {1} and net inflow": "البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "{0} shown": "{0} معروض", "{0} columns · {1} rules": "{0} أعمدة · {1} قواعد", "Action": "الإجراء", "BUILD": "إنشاء", "Bright / dark theme": "المظهر الفاتح / الداكن", "Default": "الافتراضي", "OK": "موافق", "Switch English / Arabic": "التبديل بين الإنجليزية والعربية", "Switch bright / dark theme": "التبديل بين المظهر الفاتح والداكن", "panel": "لوحة", "{0} hidden": "{0} مخفي", "✦ Claude": "✦ Claude", "Panel hidden": "تم إخفاء اللوحة", "Panels menu brings it back": "يمكن إعادتها من قائمة اللوحات", "View": "العرض", "View saved": "تم حفظ العرض", "Layout reset": "تمت إعادة ضبط التخطيط", "My view": "عرضي", "Focus panel": "إبراز اللوحة", "Show panel": "إظهار اللوحة", "commands": "أوامر", "move": "تنقّل", "run": "تنفيذ", "close": "إغلاق", "done": "منجز", "Technical indicators": "المؤشرات الفنية", "ƒx formulas": "معادلات ƒx", "daily bars, SAMPLE history ending {0}-Oct-{1}": "شموع يومية، بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "1-minute bars, prototype feed": "شموع دقيقة، بيانات النموذج الأولي", "SAMPLE history ending {0}-Oct-{1}": "بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "Export…": "تصدير…", "Me": "حسابي", "Net {0}": "الصافي {0}", "Show": "عرض", "Style": "النمط", "Watch": "المراقبة", "▸ TASI": "▸ تاسي", "All {0}": "الكل {0}", "Portfolio ✦ AI": "المحفظة ✦ ذكاء اصطناعي", "DirectFN · TDWL design prototype · data from {0}-Oct-{1} screenshots": "DirectFN · نموذج تصميم لتداول · بيانات من لقطات شاشة {0}-أكتوبر-{1}", "Tools": "الأدوات", "Settings": "الإعدادات", "Row menu": "قائمة الصف", "{0} holding shows strong net cash outflow": "سهم واحد ({0}) يُظهر تدفقاً نقدياً خارجاً قوياً", "{0} positions are more than {1} below cost": "{0} مراكز تقل بأكثر من {1} عن التكلفة", "Price set by rule {0}: Smallest surplus among equal volumes": "السعر محدد بالقاعدة {0}: أقل فائض بين الكميات المتساوية", "Price set by rule {0}: Market pressure (surplus all on one side)": "السعر محدد بالقاعدة {0}: ضغط السوق (الفائض كله في جانب واحد)", "Price set by rule {0}: Closest to the reference price": "السعر محدد بالقاعدة {0}: الأقرب إلى السعر المرجعي", "ALL SECTORS": "كل القطاعات", "Inputs & vars": "المدخلات والمتغيرات", "{0} order signals": "{0} إشارات أوامر", "fills at the next bar's open": "التنفيذ عند افتتاح الشمعة التالية", "{0} trade": "{0} صفقة", "{0} trades": "{0} صفقات", "HEAVY INFLOW": "دخول سيولة كبير", "CLOSE AT HIGH": "إغلاق عند الأعلى", "LAST PIVOT STILL FORMING": "آخر قمة/قاع لم يكتمل بعد", "REGULAR FLAT": "تصحيح مسطح منتظم", "FIT {0}": "التطابق {0}", "Albilad MSCI Saudi Growth ETF": "صندوق البلاد إم إس سي آي للنمو السعودي المتداول", "{0} holdings show strong net cash outflow": "{0} أسهم تظهر صافي تدفق نقدي خارج قوي", "{0} position is more than {1} below cost": "مركز {0} أقل من التكلفة بأكثر من {1}", "{0} unchanged vs prev close": "{0} دون تغيير مقابل الإغلاق السابق", "Price set by rule {0}: Highest executable volume": "تم تحديد السعر بالقاعدة {0}: أعلى كمية قابلة للتنفيذ", "Surplus buy {0}": "فائض شراء {0}", "Surplus sell {0}": "فائض بيع {0}", "Quote": "الأسعار", "Analyze": "تحليل", "Buy {0} SAR": "شراء {0} ريال", "Sell {0} SAR": "بيع {0} ريال", "Export…  XLSX · CSV · JSON · PDF": "تصدير…  XLSX · CSV · JSON · PDF", "Link to Excel (live)": "ربط مع Excel (مباشر)", "Report list": "قائمة التقارير", "Build your report": "أنشئ تقريرك", "✦ Build a report with AI": "✦ أنشئ تقريراً بالذكاء الاصطناعي", "Open the Smart Ticker · Reports board on the canvas": "افتح لوحة التقارير في Smart Ticker على مساحة التصميم", "Screener": "الماسح", "Open the Smart Ticker · Scanner board on the canvas": "افتح لوحة الماسح في Smart Ticker على مساحة التصميم", "TOTAL": "الإجمالي", "Description": "الوصف", "Flags": "العلامات", "Cash Out T/O": "قيمة السيولة الخارجة", "{0} of {1} columns shown": "{0} من {1} عمود معروض", "Filter: ALL · {0}": "تصفية: الكل · {0}", "View size": "حجم العرض", "Small view: compact rows and small text": "عرض صغير: صفوف مضغوطة ونص صغير", "Medium view: standard rows and text": "عرض متوسط: صفوف ونص قياسيان", "Large view: tall rows and large text": "عرض كبير: صفوف أطول ونص كبير", "+ ADD ITEM": "+ إضافة عنصر", "+ NEW MENU": "+ قائمة جديدة", "+ SECTION": "+ قسم", "+ SUB-ITEM": "+ عنصر فرعي", "AI market summary": "ملخص السوق بالذكاء الاصطناعي", "ALT KEY LETTER (UNDERLINED)": "حرف مفتاح Alt (المسطّر)", "APPLY {0}": "تطبيق {0}", "All markets": "كل الأسواق", "Bright theme": "المظهر الفاتح", "Dark theme": "المظهر الداكن", "Built-in trading panel: its contents are fixed.": "لوحة التداول المدمجة: محتواها ثابت.", "Buy order ticket": "تذكرة أمر شراء", "Sell order ticket": "تذكرة أمر بيع", "Cash flow detail quote window": "نافذة عرض أسعار التدفق النقدي", "Clear shortcut": "مسح الاختصار", "Click, then press the keys": "انقر ثم اضغط المفاتيح", "Clicking it opens a clear “not connected yet” notice instead of made-up data. Point it at a working action to make it useful, or hide it.": "عند النقر عليه يظهر تنبيه واضح «غير متصل بعد» بدلاً من بيانات مختلقة. اربطه بإجراء يعمل ليصبح مفيداً، أو أخفِه.", "Close (Esc)": "إغلاق (Esc)", "Close Menu Studio": "إغلاق استوديو القوائم", "Close all windows": "إغلاق كل النوافذ", "DELETE": "حذف", "DELETE MENU": "حذف القائمة", "DELETE SECTION": "حذف القسم", "DISCARD": "تجاهل", "Delete profile": "حذف الملف", "Depth by order window": "نافذة العمق حسب الأوامر", "Depth by price window": "نافذة العمق حسب السعر", "Detail quote window": "نافذة عرض السعر التفصيلي", "Time and Sales window": "نافذة سجل الصفقات", "Describe the menu you want": "صف القائمة التي تريدها", "Describe the menu you want, in English or Arabic… e.g. “Create a Research menu with News, Corporate actions and Scanner”": "صف القائمة التي تريدها بالعربية أو الإنجليزية… مثال: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات والماسح»", "Design your own main menu and sub menus · saved for you on this computer · the menu bar above updates live": "صمّم قائمتك الرئيسية وقوائمك الفرعية · تُحفظ لك على هذا الجهاز · شريط القوائم في الأعلى يتحدث مباشرة", "EXPORT .JSON": "تصدير JSON.", "IMPORT .JSON": "استيراد JSON.", "Edit this menu's name": "تعديل اسم هذه القائمة", "Empty section · drop an item here or add one": "قسم فارغ · أسقط عنصراً هنا أو أضف عنصراً", "Export your menu as a .json file to keep a backup or give it to a colleague. Importing replaces your current menu; Undo brings it back.": "صدّر قائمتك كملف ‎.json‎ للاحتفاظ بنسخة احتياطية أو مشاركتها مع زميل. الاستيراد يستبدل قائمتك الحالية، ويمكن استعادتها بالتراجع.", "Export… XLSX · CSV · JSON · PDF": "تصدير… XLSX · CSV · JSON · PDF", "Focus mode": "وضع التركيز", "Full Smart Ticker menu": "قائمة Smart Ticker الكاملة", "Go back to the Smart Ticker default menu": "العودة إلى القائمة الافتراضية", "Grid view": "عرض الجدول", "HIDE": "إخفاء", "HIDE FROM MENU BAR": "إخفاء من شريط القوائم", "HIDE FROM MY MENU": "إخفاء من قائمتي", "HIDE SECTION": "إخفاء القسم", "SHOW ON MENU BAR": "إظهار في شريط القوائم", "SHOW SECTION": "إظهار القسم", "Heat map view": "عرض الخريطة الحرارية", "Hide everything not connected yet": "إخفاء كل ما هو غير متصل بعد", "Hide from the menu": "إخفاء من القائمة", "Hide from the menu bar": "إخفاء من شريط القوائم", "Show in the menu": "إظهار في القائمة", "Show on the menu bar": "إظهار في شريط القوائم", "Hide or show this section": "إخفاء أو إظهار هذا القسم", "Highlight rules": "قواعد التمييز", "Interface": "الواجهة", "KEYBOARD SHORTCUT": "اختصار لوحة المفاتيح", "Keyboard shortcut": "اختصار لوحة المفاتيح", "Large (L)": "كبير (L)", "Medium (M)": "متوسط (M)", "Small (S)": "صغير (S)", "Live from Excel workbook…": "مباشر من ملف Excel…", "MENU": "قائمة", "MENU BAR": "شريط القوائم", "MENU ITEM": "عنصر قائمة", "MENU · BUILT-IN TRADING PANEL": "قائمة · لوحة التداول المدمجة", "MY MENU PROFILES": "ملفات قوائمي", "Market Watch columns": "أعمدة مراقبة السوق", "Market Watch layouts": "تخطيطات مراقبة السوق", "Market Watch look & space": "مظهر ومساحة مراقبة السوق", "Market, Trade, Quote, Tools and Settings with working items": "السوق والتداول والأسعار والأدوات والإعدادات مع العناصر العاملة فقط", "Menu Studio": "استوديو القوائم", "Menu Studio…": "استوديو القوائم…", "Menu Studio: design your own menus (Ctrl+Shift+M)": "استوديو القوائم: صمّم قوائمك بنفسك (Ctrl+Shift+M)", "Menu reset to the Smart Ticker default": "أُعيدت القائمة إلى الوضع الافتراضي", "Minimal": "مختصرة", "Move left": "تحريك لليسار", "Move right": "تحريك لليمين", "Move section down": "تحريك القسم لأسفل", "Move section up": "تحريك القسم لأعلى", "NAME · ARABIC": "الاسم · بالعربية", "NAME · ENGLISH": "الاسم · بالإنجليزية", "NOT CONNECTED YET": "غير متصل بعد", "Name in Arabic": "الاسم بالعربية", "Name in English": "الاسم بالإنجليزية", "New menu": "قائمة جديدة", "New section": "قسم جديد", "New item": "عنصر جديد", "New sub item": "عنصر فرعي جديد", "No saved profiles yet. Save your current menu to switch between set-ups in one click.": "لا توجد ملفات محفوظة بعد. احفظ قائمتك الحالية لتتنقل بين الإعدادات بنقرة واحدة.", "Not connected yet": "غير متصل بعد", "Open a web link": "فتح رابط ويب", "PRESS KEYS…": "اضغط المفاتيح…", "PROFILES & TEMPLATES": "الملفات والقوالب", "PROPOSAL · Offline assistant": "المقترح · المساعد دون اتصال", "PROPOSAL": "المقترح", "Profile name": "اسم الملف", "Profile name, e.g. Morning session": "اسم الملف، مثل: جلسة الصباح", "Put it in the sub-menu of the item above": "ضعه في القائمة الفرعية للعنصر الذي فوقه", "SECTION": "قسم", "SHARE OR BACK UP": "مشاركة أو نسخ احتياطي", "START FROM A TEMPLATE": "ابدأ من قالب", "Show My Watch": "عرض قائمتي", "Show all symbols": "عرض كل الرموز", "THINKING…": "جارٍ التفكير…", "Take it out of the sub-menu": "إخراجه من القائمة الفرعية", "This function is not connected to a data source in this version of Smart Ticker, so nothing is shown rather than made-up numbers. It will work once its DirectFN feed is linked. You can hide it, or point the menu item at something that works, in Menu Studio.": "هذه الوظيفة غير مربوطة بمصدر بيانات في هذا الإصدار من Smart Ticker، لذلك لا يُعرض شيء بدلاً من أرقام مختلقة. ستعمل عند ربط خدمة بيانات DirectFN الخاصة بها. يمكنك إخفاؤها، أو ربط عنصر القائمة بوظيفة تعمل، من استوديو القوائم.", "This is the built-in trading panel (BUY / SELL, account figures, live/paper mode and {0}+ order functions). You can rename it, give it an Alt letter, move it on the menu bar or hide it. Its contents stay fixed so order entry always works the same way.": "هذه لوحة التداول المدمجة (شراء / بيع، أرقام الحساب، الوضع الحقيقي/التجريبي وأكثر من {0} وظيفة للأوامر). يمكنك إعادة تسميتها أو تحديد حرف Alt لها أو نقلها في شريط القوائم أو إخفاؤها. يبقى محتواها ثابتاً لتعمل عملية إدخال الأوامر دائماً بالطريقة نفسها.", "Theoretical auctions": "المزادات النظرية", "Trading layout (restore windows)": "تخطيط التداول (استعادة النوافذ)", "Try it": "جرّبه", "View size L": "حجم العرض L", "View size M": "حجم العرض M", "View size S": "حجم العرض S", "WHAT IT DOES": "ماذا يفعل", "WORKING": "يعمل", "Working": "يعمل", "Watch lists": "قوائم المراقبة", "Working only": "العاملة فقط", "click a row to edit · drag rows between sections and onto menus at the left": "انقر على سطر لتعديله · اسحب الأسطر بين الأقسام أو إلى القوائم في الجانب", "drag to reorder": "اسحب لإعادة الترتيب", "e.g. Ctrl+Shift+S": "مثال: Ctrl+Shift+S", "{0} change applied to your menu": "تم تطبيق {0} تغيير على قائمتك", "{0} menu items are marked “not connected” · they show a ○ in the menus.": "{0} عنصراً معلّمة «غير متصل» · تظهر بعلامة ○ في القوائم.", "{0} menus · {1} items · {2} working · {3} not connected": "{0} قوائم · {1} عنصر · {2} يعمل · {3} غير متصل", "← OUT OF SUB-MENU": "← خارج القائمة الفرعية", "→ INTO SUB-MENU": "→ إلى قائمة فرعية", "↶ UNDO": "↶ تراجع", "↷ REDO": "↷ إعادة", "⌨ RECORD": "⌨ تسجيل", "▶ TRY IT": "▶ جرّبه", "○ NOT CONNECTED": "○ غير متصل", "○ NOT CONNECTED YET": "○ غير متصل بعد", "● WORKING": "● يعمل", "✎ MENU STUDIO": "✎ استوديو القوائم", "✎ OPEN MENU STUDIO": "✎ فتح استوديو القوائم", "✦ AI MENU BUILDER": "✦ منشئ القوائم بالذكاء الاصطناعي", "RESET TO DEFAULT": "إعادة الضبط إلى الافتراضي", "SAVE CURRENT": "حفظ الحالي", "APPLY": "تطبيق", "Account": "الحساب", "Orders": "الأوامر", "Order list": "قائمة الأوامر", "Executed trades": "الصفقات المنفذة", "Buying power": "القوة الشرائية", "Hidden from your menu · Menu Studio can show it again": "أُخفي من قائمتك · يمكن إظهاره من استوديو القوائم", "Right-click menu": "قائمة الزر الأيمن", "Deleted · Undo is in Menu Studio (Ctrl+Z there)": "تم الحذف · التراجع متاح في استوديو القوائم", "Menu layout imported": "تم استيراد تخطيط القوائم", "That file is not a Smart Ticker menu layout": "هذا الملف ليس تخطيط قوائم لـ Smart Ticker", "This item has no web link yet. Add one in Menu Studio.": "لا يوجد رابط لهذا العنصر بعد. أضفه من استوديو القوائم.", "WEB LINK": "رابط الويب", "Web link": "رابط ويب", "Menu Studio · design your own menus": "استوديو القوائم", "Screens": "الشاشات", "Windows": "النوافذ", "Markets": "الأسواق", "Excel & export": "Excel والتصدير", "Display": "العرض", "Not connected": "غير متصل", "Customize Market Watch": "تخصيص مراقبة السوق", "Ask PRO AI": "اسأل PRO AI", "Print": "طباعة", "The offline assistant did not understand that. Try: “Create a Research menu with News, Corporate actions and Scanner”, “Hide everything not connected”, “Move Reports to Market”, “Give Scanner the shortcut Ctrl+Shift+S”, “Put Tools first”.": "لم يفهم المساعد دون اتصال الطلب. جرّب: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات»، «Hide everything not connected»، «Move Reports to Market»، «Give Scanner the shortcut Ctrl+Shift+S»، «Put Tools first». (يفهم Claude أي صياغة عند توفره.)", "Theme": "المظهر", "Row density": "كثافة الصفوف", "Research": "الأبحاث", "Holdings exported · STS_portfolio_holdings.csv": "تم تصدير الأسهم المملوكة · STS_portfolio_holdings.csv", "Download blocked in this view": "التنزيل محظور في هذا العرض", "Values in SAR · drag panel headers to arrange ·": "القيم بالريال · اسحب عناوين اللوحات لترتيبها ·", "Write once in PRO Script or build visually": "اكتب مرة واحدة بلغة PRO Script أو ابنِ مرئياً", "live preview and backtest on {0}": "معاينة مباشرة واختبار تاريخي على {0}", "translate to {0} platforms": "ترجمة إلى {0} منصات", "Demo portfolio {0}-{1}": "محفظة تجريبية {0}-{1}", "prices TDWL {0}-Oct-{1} {2}": "أسعار تداول {0}-أكتوبر-{1} {2}", "quantities and costs are demo values": "الكميات والتكاليف قيم تجريبية", "Runs on {0}": "يعمل على {0}", "TDWL as you type": "تداول أثناء الكتابة", "Stress test ALRAJHI −{0}%": "اختبار ضغط الراجحي −{0}%", "Stress test BJAZ −{0}%": "اختبار ضغط الجزيرة −{0}%", "Stress test SNB −{0}%": "اختبار ضغط الأهلي −{0}%", "Stress test MAADEN −{0}%": "اختبار ضغط معادن −{0}%", "Stress test ALINMA −{0}%": "اختبار ضغط الإنماء −{0}%", "Stress test TADAWUL GROUP −{0}%": "اختبار ضغط مجموعة تداول −{0}%", "Stress test ASTRA INDUSTRIAL −{0}%": "اختبار ضغط أسترا الصناعية −{0}%", "Stress test MEPCO −{0}%": "اختبار ضغط ميبكو −{0}%", "✦ Ask PRO AI about": "✦ اسأل PRO AI عن", "Spread —": "الفارق —", "Spread {0} · {1}%": "الفارق {0} · {1}%", "Market Time & Sales": "سجل صفقات السوق", "US Market": "السوق الأمريكية", "{0} bought at the offer · {1} sold at the bid": "{0} شراء عند العرض · {1} بيع عند الطلب", "{0} advancing · {1} declining": "{0} مرتفعة · {1} منخفضة", "Advancing, declining and unchanged symbols": "الرموز المرتفعة والمنخفضة والثابتة", "Breadth": "اتساع السوق", "Breadth (advancing / declining)": "اتساع السوق (مرتفعة / منخفضة)", "Cards": "بطاقات", "Cards (clear, two lines)": "بطاقات (واضحة، سطران)", "Cash flow (net cash, cash map)": "التدفق النقدي (صافي السيولة، خريطة السيولة)", "Cash map = value bought at the offer as % of turnover · net cash = cash in minus cash out, as % of turnover": "خريطة السيولة = قيمة الشراء عند العرض كنسبة من القيمة · صافي السيولة = السيولة الداخلة ناقص الخارجة كنسبة من القيمة", "Charts & scans": "الرسوم والمسح", "Choose what the panel shows": "اختر ما تعرضه اللوحة", "Classic PRO 12 (full)": "PRO 12 الكلاسيكية (كاملة)", "Compact line": "سطر مختصر", "Compact line (one row)": "سطر مختصر (صف واحد)", "Customize Market Watch…": "تخصيص مراقبة السوق…", "Hide TASI panel": "إخفاء لوحة تاسي", "Hide the TASI panel (View › TASI index panel, or Alt+I, shows it again)": "إخفاء لوحة تاسي (العرض › لوحة مؤشر تاسي، أو Alt+I، لإظهارها مجدداً)", "Highlight rules…": "قواعد التمييز…", "Lists & rules": "القوائم والقواعد", "Live market": "السوق المباشر", "Main market index": "مؤشر السوق الرئيسية", "Map {0}": "الخريطة {0}", "Market analysis": "تحليل السوق", "Menu reset to the simple Smart Ticker default": "تمت إعادة القائمة إلى الوضع البسيط الافتراضي لـ Smart Ticker", "NOMUC index": "مؤشر نمو", "NOMUC · Snapshot {0}-Oct-{1} {2}": "NOMUC · لقطة {0}-أكتوبر-{1} {2}", "TASI · Snapshot {0}-Oct-{1} {2}": "TASI · لقطة {0}-أكتوبر-{1} {2}", "Nomu-Parallel index": "مؤشر نمو الموازي", "Prev close {0}": "الإغلاق السابق {0}", "Remove TASI line": "إزالة سطر تاسي", "Remove this line too (View › TASI index panel shows the panel again)": "إزالة هذا السطر أيضاً (العرض › لوحة مؤشر تاسي يعيد اللوحة)", "Saved layouts…": "التخطيطات المحفوظة…", "Screen": "الشاشة", "Show / hide TASI index panel": "إظهار / إخفاء لوحة مؤشر تاسي", "Show / hide the TASI index panel (Alt+I)": "إظهار / إخفاء لوحة مؤشر تاسي (Alt+I)", "Show the TASI index panel (Alt+I)": "إظهار لوحة مؤشر تاسي (Alt+I)", "Simple (default)": "بسيطة (افتراضية)", "Six clear menus: Market, Trade, Quote, Analyze, Tools, View · only working items": "ست قوائم واضحة: السوق، تداول، الأسعار، تحليل، الأدوات، العرض · العناصر العاملة فقط", "Slim TASI line when the panel is hidden": "سطر تاسي رفيع عند إخفاء اللوحة", "Snapshot {0}-Oct-{1} {2} · whole market": "لقطة {0}-أكتوبر-{1} {2} · السوق كاملة", "TASI index": "مؤشر تاسي", "TASI index panel": "لوحة مؤشر تاسي", "TASI line removed · View › TASI index panel shows the panel again": "تمت إزالة سطر تاسي · العرض › لوحة مؤشر تاسي لإظهار اللوحة", "TASI panel hidden · View › TASI index panel (Alt+I) shows it again": "تم إخفاء لوحة تاسي · العرض › لوحة مؤشر تاسي (Alt+I) لإظهارها", "TASI panel settings": "إعدادات لوحة تاسي", "The full PRO 12 style menu, including items not connected yet": "قائمة PRO 12 الكاملة، بما فيها العناصر غير المتصلة بعد", "Trading layout": "تخطيط التداول", "Turnover {0} SAR · volume {1} · trades {2}": "القيمة {0} ريال · الكمية {1} · الصفقات {2}", "Turnover, volume, trades": "القيمة، الكمية، الصفقات", "Watch lists…": "قوائم المراقبة…", "YTD {0}": "منذ بداية العام {0}", "Trades": "الصفقات", "✦ AI market summary": "✦ ملخص السوق بالذكاء الاصطناعي", "✦ Ask PRO AI": "✦ اسأل PRO AI", "Cash flow": "التدفق النقدي", "· Trades": "· الصفقات", "(nothing yet)": "(لا شيء بعد)", "1 · Sign in": "1 · تسجيل الدخول", "2 · Real-time data": "2 · البيانات اللحظية", "3 · Backlog (history)": "3 · البيانات التاريخية", "Authentication": "المصادقة", "Authentication path": "مسار المصادقة", "Authentication · real-time data · backlog (history) — live prices for every screen": "المصادقة · البيانات اللحظية · البيانات التاريخية — أسعار مباشرة لكل الشاشات", "Backlog data": "البيانات التاريخية", "Backlog path": "مسار البيانات التاريخية", "Backlog query": "استعلام البيانات التاريخية", "Backlog query · {symbol} {exchange} {token}": "استعلام البيانات التاريخية · {symbol} {exchange} {token}", "Basic header": "ترويسة Basic", "Close DFN API": "إغلاق واجهة DFN", "Connect": "اتصال", "Connect first": "اتصل أولاً", "Copy raw response (token masked)": "نسخ الاستجابة الخام (الرمز المميز مخفي)", "Custom list": "قائمة مخصصة", "Custom symbols": "رموز مخصصة", "DFN CLIENT API": "واجهة DFN البرمجية للعملاء", "DFN Client API": "واجهة DFN البرمجية", "DFN Client API (live data)": "واجهة DFN البرمجية (بيانات مباشرة)", "DFN Client API: connect live data": "واجهة DFN البرمجية: ربط البيانات المباشرة", "DFN Client API…": "واجهة DFN البرمجية…", "Diagnostics": "التشخيص", "Endpoints": "نقاط الاتصال", "Fields not used": "حقول غير مستخدمة", "Fields used": "الحقول المستخدمة", "Form fields": "حقول نموذج", "History is loaded per symbol and kept for Pro Chart and the scanner.": "تُحمَّل البيانات التاريخية لكل رمز وتُحفظ للرسم البياني المتقدم والماسح.", "JSON body": "محتوى JSON", "Last request": "آخر طلب", "Last update": "آخر تحديث", "Live data & export": "البيانات المباشرة والتصدير", "Load history for {0}": "تحميل البيانات التاريخية لـ {0}", "Login field name": "اسم حقل الدخول", "Login name": "اسم الدخول", "Market Watch symbols": "رموز مراقبة السوق", "Password field name": "اسم حقل كلمة المرور", "Password": "كلمة المرور", "Prices from the API replace the sample data in Market Watch, TASI panel, windows, Pro Scanner, Portfolio and Reports — the same way as the Excel link.": "تحل أسعار الواجهة البرمجية محل بيانات العينة في مراقبة السوق ولوحة تاسي والنوافذ والماسح الاحترافي والمحفظة والتقارير — بالطريقة نفسها لربط Excel.", "Real-time data": "البيانات اللحظية", "Real-time method": "طريقة الطلب اللحظي", "Real-time path": "مسار البيانات اللحظية", "Real-time query": "الاستعلام اللحظي", "Real-time query · {symbols} {exchange} {token}": "الاستعلام اللحظي · {symbols} {exchange} {token}", "Remember the login name on this computer (the password is never saved)": "تذكّر اسم الدخول على هذا الجهاز (لا تُحفظ كلمة المرور أبداً)", "Request format": "صيغة الطلب", "Requested": "المطلوبة", "Requests": "الطلبات", "Server": "الخادم", "Sign-in sends": "يرسل تسجيل الدخول", "Symbols received": "الرموز المستلمة", "Token header": "ترويسة الرمز المميز", "Token prefix": "بادئة الرمز المميز", "Update every": "التحديث كل", "The password goes only to https://dfnclient-api.directfn.sa/auth. The session token is kept in memory and is lost when the app closes.": "تُرسل كلمة المرور فقط إلى https://dfnclient-api.directfn.sa/auth. يُحفظ رمز الجلسة في الذاكرة ويُفقد عند إغلاق التطبيق.", "adjust to the DirectFN API specification": "عدّلها حسب مواصفات واجهة DirectFN", "↺ Reset to defaults": "↺ استعادة الإعدادات الافتراضية", "○ Not connected": "○ غير متصل", "○ Type the login name and password first": "○ اكتب اسم الدخول وكلمة المرور أولاً", "↻ Refresh now": "↻ تحديث الآن", "Disconnect": "قطع الاتصال", "MARKET": "السوق", "Saudi · TDWL {0}": "السعودية · TDWL {0}", "US · USD {0}": "أمريكا · دولار {0}", "Saudi market · TDWL": "السوق السعودية · TDWL", "US market · USD": "السوق الأمريكية · دولار", "Saudi + US": "السعودية + أمريكا", "○ NO LIVE FEED": "○ لا توجد بيانات مباشرة", "● DFN API": "● واجهة DFN", "● EXCEL FEED": "● بيانات Excel", "❚❚ PAUSED · DFN API": "❚❚ متوقف · واجهة DFN", "❚❚ PAUSED · EXCEL FEED": "❚❚ متوقف · بيانات Excel", "Value SAR": "القيمة ريال", "Value USD": "القيمة دولار", "Value SAR*": "القيمة ريال*", "Market Time & Sales shows real trades only. Connect the DFN Client API (Tools › DFN Client API…) or link your PRO 12 Excel workbook (Tools › Live from Excel workbook…) to start.": "يعرض سجل صفقات السوق الصفقات الحقيقية فقط. اربط واجهة DFN البرمجية (الأدوات › واجهة DFN البرمجية…) أو مصنف Excel من PRO 12 (الأدوات › بيانات مباشرة من مصنف Excel…) للبدء.", "No US trades yet — add US symbols to the DFN Client API list or to your Excel workbook. Prints appear as their volume changes.": "لا توجد صفقات أمريكية بعد — أضف رموزاً أمريكية إلى قائمة واجهة DFN أو إلى مصنف Excel. تظهر الصفقات عند تغير كمياتها.", "Waiting for the first trades — a print appears each time a symbol's volume changes between two updates.": "بانتظار أولى الصفقات — تظهر صفقة كلما تغيرت كمية الرمز بين تحديثين.", "No live feed connected · real trades only, nothing is simulated.": "لا يوجد اتصال ببيانات مباشرة · صفقات حقيقية فقط، دون أي محاكاة.", "From the DFN Client API: each print is the volume added between two updates, at the new last price.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From the DFN Client API: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Prints derived from DFN Client API updates": "صفقات مستخلصة من تحديثات واجهة DFN", "Prints derived from Excel feed updates": "صفقات مستخلصة من تحديثات بيانات Excel", "LIVE DEPTH FROM YOUR FEED · {0} LEVELS": "عمق مباشر من بياناتك · {0} مستويات", "Also request US market symbols": "طلب رموز السوق الأمريكية أيضاً", "US symbols (IBM.NYSE for another exchange)": "الرموز الأمريكية (IBM.NYSE لسوق آخر)", "US exchange code": "رمز السوق الأمريكية", "No live trades to export yet": "لا توجد صفقات مباشرة للتصدير بعد", "Save the login name and password on this computer (encrypted by Windows) and connect automatically": "حفظ اسم الدخول وكلمة المرور على هذا الجهاز (مشفرة بواسطة ويندوز) والاتصال تلقائياً", "No saved sign-in on this computer yet.": "لا يوجد تسجيل دخول محفوظ على هذا الجهاز بعد.", "Forget saved sign-in": "حذف تسجيل الدخول المحفوظ", "Time and Sales shows every trade from the DFN Client API. Connect to see live trades for {0}.": "يعرض سجل الصفقات كل صفقة من واجهة DFN البرمجية. اتصل لعرض الصفقات المباشرة للرمز {0}.", "Offline sample: {0} Saudi Investment Bank (enter {1} in the title bar).": "عينة بدون اتصال: {0} البنك السعودي للاستثمار (أدخل {1} في شريط العنوان).", "Connect DFN Client API": "الاتصال بواجهة DFN البرمجية", "Signed in to the DFN Client API. Opening the real-time stream for {0}…": "تم تسجيل الدخول إلى واجهة DFN البرمجية. جارٍ فتح البث المباشر للرمز {0}…", "Live from the DFN Client API. Waiting for the next trade in {0} — every new trade appears here as it happens.": "مباشر من واجهة DFN البرمجية. بانتظار الصفقة التالية للرمز {0} — تظهر كل صفقة جديدة هنا لحظة تنفيذها.", "Live from the DFN Client API. The Saudi market is closed now (trading Sunday to Thursday, {0} to {1} Riyadh time). Trades in {2} appear here when the market opens.": "مباشر من واجهة DFN البرمجية. السوق السعودية مغلقة الآن (التداول من الأحد إلى الخميس، {0} إلى {1} بتوقيت الرياض). تظهر صفقات الرمز {2} هنا عند افتتاح السوق.", "Connected since {0} · trades made before you connected are not sent by the live stream.": "متصل منذ {0} · الصفقات المنفذة قبل اتصالك لا يرسلها البث المباشر.", "Live trades from the DFN Client API · since {0} · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · منذ {0} · * متوسط السعر المرجح للصفقات المعروضة", "Live trades from the DFN Client API · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · * متوسط السعر المرجح للصفقات المعروضة", "LIVE BEST LEVEL · FULL DEPTH BY PRICE IS LOADING FROM THE DFN CLIENT API": "أفضل مستوى مباشر · جارٍ تحميل العمق الكامل حسب السعر من واجهة DFN البرمجية", "Waiting for depth by order for {0} from the DFN Client API.": "بانتظار العمق حسب الأوامر للرمز {0} من واجهة DFN البرمجية.", "Real trades from the DFN Client API stream.": "صفقات حقيقية من بث واجهة DFN البرمجية.", "Real trades from the DFN Client API stream · * US values converted to SAR at {0}.": "صفقات حقيقية من بث واجهة DFN البرمجية · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Waiting for the next trade from the DFN Client API stream.": "بانتظار الصفقة التالية من بث واجهة DFN البرمجية.", "{0} of {1} trades shown": "عرض {0} من {1} صفقة", "Waiting for quote data for {0} from the DFN Client API.": "بانتظار بيانات السعر للرمز {0} من واجهة DFN البرمجية.", "Waiting for data": "بانتظار البيانات"};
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
    const v = this.__rvSc();
    const st = this.state || {}; const set = (u) => this.setState(u);
    const R = this.__R || { rows: [], matched: [], crit: [], n: 0 };
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const sgn = (n, d, suf) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(n, d) + (suf || '');
    const dark = st.theme === 'dark';
    const PAL = ['#1463FF', '#00A3A3', '#F08A00', '#8B5CF6', '#E0457B', '#64748B'];

    // ---- result filters ----
    const base = st.showAll ? R.rows : R.matched;
    const rq = String(st.rq || '').trim().toLowerCase(); const rs = st.rsec || 'all'; const rmin = st.rmin || 0;
    const keep = {};
    base.forEach((r) => { if ((!rq || (r.sym + ' ' + r.name).toLowerCase().indexOf(rq) >= 0) && (rs === 'all' || r.sector === rs) && (!rmin || (r.score || 0) >= rmin)) { keep[r.sym] = true; } });
    const rows = v.rows.filter((r) => keep[r.sym]);
    const secN = {}; base.forEach((r) => { secN[r.sector] = (secN[r.sector] || 0) + 1; });
    const secKeys = Object.keys(secN).sort((a, b) => secN[b] - secN[a]);
    const secChips = [['all', 'All', base.length]].concat(secKeys.map((k) => [k, k, secN[k]])).map((c) => ({ label: c[1], n: String(c[2]), cls: 'k-fc' + (rs === c[0] ? ' on' : ''), pick: () => set({ rsec: c[0] }) }));
    const scoreChips = [[0, 'Any score'], [40, 'AI ≥ 40'], [60, 'AI ≥ 60']].map((c) => ({ label: c[1], cls: 'k-fc' + (rmin === c[0] ? ' on' : ''), pick: () => set({ rmin: c[0] }) }));
    const hasF = !!(rq || rs !== 'all' || rmin);

    // ---- results overview ----
    const M = R.matched;
    const avg = (arr, f) => (arr.length ? arr.reduce((t, x) => t + f(x), 0) / arr.length : 0);
    const avgScore = avg(M.filter((r) => r.score != null), (r) => r.score);
    const avgPct = avg(M, (r) => r.pct);
    const hit = R.n ? (M.length / R.n) * 100 : 0;
    const tiles = [
      { label: 'Matches', ic: 'target', value: String(M.length), sub: 'of ' + R.n + ' symbols', ink: M.length ? 'var(--acc)' : 'var(--mute)', bar: hit, barC: 'var(--acc)' },
      { label: 'Hit rate', ic: 'funnel', value: num(hit, 0) + '%', sub: R.crit.length + ' active criteria', ink: 'var(--ink)', bar: null },
      { label: 'Avg AI score', ic: 'ai', value: M.length ? num(avgScore, 0) : '—', sub: 'of the matches', ink: 'var(--ai)', bar: M.length ? avgScore : null, barC: 'var(--ai)' },
      { label: 'Avg change', ic: 'spark', value: M.length ? sgn(avgPct, 2, '%') : '—', sub: 'today, matches', ink: avgPct > 0 ? 'var(--up)' : avgPct < 0 ? 'var(--dn)' : 'var(--ink)', bar: null }
    ].map((t) => Object.assign({ ic: this.__kIc(t.ic), hasBar: t.bar != null, barW: Math.max(0, Math.min(100, t.bar || 0)).toFixed(1) + '%' }, t, { ic: this.__kIc(t.ic) }));
    // criteria funnel: how many symbols survive each criterion in turn
    let alive = R.rows.slice();
    const funnel = [{ label: 'Universe', n: R.n }].concat(R.crit.map((c, k) => { alive = alive.filter((r) => r.res[k] && r.res[k].pass); return { label: '#' + (k + 1) + ' ' + this.critLabel(c), n: alive.length }; }));
    const fMax = Math.max(1, R.n);
    const funnelRows = funnel.map((f, i) => ({ label: f.label, n: String(f.n), w: ((f.n / fMax) * 100).toFixed(1) + '%', c: i === 0 ? 'var(--line3)' : i === funnel.length - 1 ? 'var(--acc)' : 'rgba(20,99,255,' + (0.3 + (0.5 * i) / Math.max(1, funnel.length - 1)).toFixed(2) + ')' }));
    const sc0 = this.__scan || {};
    const funnelNote = sc0.match && sc0.match !== 'all' ? 'The funnel applies the criteria one after another (ALL logic); this scan uses ' + (sc0.match === 'any' ? 'ANY' : 'AT LEAST') + '.' : '';
    const mSec = {}; M.forEach((r) => { mSec[r.sector] = (mSec[r.sector] || 0) + 1; });
    const mKeys = Object.keys(mSec).sort((a, b) => mSec[b] - mSec[a]);
    const secBars = mKeys.map((k, i) => ({ label: k, n: String(mSec[k]), w: ((mSec[k] / Math.max(1, M.length)) * 100).toFixed(1) + '%', c: PAL[i % PAL.length], pick: () => { set({ rsec: k }); this.__kShow('res'); } }));
    const buckets = [0, 0, 0, 0, 0]; R.rows.forEach((r) => { if (r.score != null) { buckets[Math.min(4, Math.floor(r.score / 20))] += 1; } });
    const bMax = Math.max(1, ...buckets);
    const hist = buckets.map((n, i) => ({ label: i * 20 + '–' + (i * 20 + 20), n: String(n), h: Math.max(3, (n / bMax) * 100).toFixed(1) + '%', c: i >= 3 ? 'var(--up)' : i === 2 ? 'var(--acc)' : 'var(--line3)', pick: () => { set({ rmin: i * 20 >= 60 ? 60 : i * 20 >= 40 ? 40 : 0, showAll: true }); this.__kShow('res'); } }));

    const doX = (k) => () => this.doExport(k);
    const scan = this.__scan || {};
    const ws = this.__kVals({
      id: 'sc', view: 'scanner', title: 'Pro Scanner', ic: 'sc', theme: () => set({ theme: dark ? 'bright' : 'dark' }),
      sub: 'Technical indicators · ƒx formulas · ✦ AI · ' + (scan.tf === 'I' ? '1-minute bars, prototype feed' : 'daily bars, SAMPLE history ending 08-Oct-2026'),
      panels: [
        { id: 'lib', title: 'Scan library', ic: 'list', desc: 'Ready-made presets and your saved scans.', size: [2, 12] },
        { id: 'ai', title: 'Scan with AI', ic: 'ai', desc: 'Describe the stocks you want in plain words; AI builds the criteria.', size: [3, 8] },
        { id: 'build', title: 'Scan builder', ic: 'sliders', desc: 'Universe and criteria: indicators, ƒx formulas and the AI setup score.', size: [4, 20] },
        { id: 'stats', title: 'Results overview', ic: 'funnel', desc: 'How many stocks pass, where they come from and how they score.', size: [6, 5] },
        { id: 'res', title: 'Results', ic: 'table', desc: 'Matching stocks with indicator values, AI score and a 30-day sparkline.', size: [6, 8] },
        { id: 'detail', title: 'Symbol detail', ic: 'chart', desc: 'Chart, criteria check and AI setup score of the selected stock.', size: [6, 7] },
        { id: 'guide', title: 'Getting started', ic: 'book', desc: 'Step-by-step guide for new users.', size: [3, 20] }
      ],
      layouts: {
        adv: [['lib', 0, 0, 2, 13], ['ai', 0, 13, 2, 7], ['build', 2, 0, 4, 20], ['stats', 6, 0, 6, 5], ['res', 6, 5, 6, 8], ['detail', 6, 13, 6, 7]],
        beg: [['guide', 0, 0, 3, 20], ['ai', 3, 0, 3, 8], ['lib', 3, 8, 3, 12], ['stats', 6, 0, 6, 5], ['res', 6, 5, 6, 8], ['detail', 6, 13, 6, 7]]
      },
      views: [
        { name: 'Build & test', ic: 'sliders', desc: 'Library, builder and results side by side', mode: 'adv', layout: [['lib', 0, 0, 2, 13], ['ai', 0, 13, 2, 7], ['build', 2, 0, 4, 20], ['stats', 6, 0, 6, 5], ['res', 6, 5, 6, 8], ['detail', 6, 13, 6, 7]] },
        { name: 'Results focus', ic: 'table', desc: 'Large results table and detail chart', mode: 'adv', layout: [['stats', 0, 0, 12, 5], ['res', 0, 5, 7, 15], ['detail', 7, 5, 5, 15]] },
        { name: 'AI scanning', ic: 'ai', desc: 'Describe it, review it, refine it', mode: 'adv', layout: [['ai', 0, 0, 3, 9], ['lib', 0, 9, 3, 11], ['res', 3, 0, 5, 12], ['stats', 3, 12, 5, 8], ['detail', 8, 0, 4, 20]] },
        { name: 'Chart review', ic: 'chart', desc: 'Step through matches on a big chart', mode: 'adv', layout: [['res', 0, 0, 4, 20], ['detail', 4, 0, 8, 20]] }
      ],
      actions: [
        { id: 'run', label: 'Run scan', ic: 'play', kind: 'pri', key: 'Alt+R', run: () => v.rerun() },
        { id: 'save', label: 'Save scan', ic: 'save', key: 'Alt+S', run: () => v.save() },
        { id: 'new', label: 'New scan', ic: 'plus', key: 'Alt+N', run: () => { v.newScan(); this.__kShow('build'); } },
        { id: 'aiscan', label: 'Scan with AI', ic: 'ai', kind: 'ai', run: () => this.__kShow('ai') },
        { id: 'review', label: 'AI review of results', ic: 'wand', kind: 'ai', run: () => { v.doReview(); this.__kShow('res'); }, adv: true },
        { id: 'export', label: 'Export / send', ic: 'share', key: 'Alt+E', run: () => { set({ exportOpen: true }); this.__kShow('res'); } },
        { id: 'xlsx', label: 'Export to Excel', ic: 'down', run: doX('xlsx') },
        { id: 'csv', label: 'Export CSV', ic: 'down', run: doX('csv'), adv: true },
        { id: 'tv', label: 'TradingView watchlist', ic: 'share', run: doX('tv'), adv: true },
        { id: 'mywatch', label: 'Add matches to My Watch', ic: 'star', run: doX('mywatch') },
        { id: 'report', label: 'Create a report', ic: 'rep', run: doX('report') },
        { id: 'chart', label: 'Open Pro Chart', ic: 'chart', run: doX('chart') },
        { id: 'copysym', label: 'Copy symbols', ic: 'copy', run: doX('copysym') },
        { id: 'addind', label: 'Add indicator criterion', ic: 'plus', run: () => { v.addInd(); this.__kShow('build'); } },
        { id: 'addfx', label: 'Add ƒx formula criterion', ic: 'fx', run: () => { v.addFx(); this.__kShow('build'); }, adv: true },
        { id: 'addai', label: 'Add AI score criterion', ic: 'ai', run: () => { v.addAi(); this.__kShow('build'); } },
        { id: 'all', label: st.showAll ? 'Show matches only' : 'Show non-matching too', ic: 'filter', run: () => v.toggleAll() },
        { id: 'clear', label: 'Clear result filters', ic: 'x', run: () => set({ rq: '', rsec: 'all', rmin: 0 }) },
        { id: 'formula', label: 'Open Formula builder', ic: 'fx', run: () => this.__kGo('formula'), adv: true }
      ],
      pins: { adv: ['run', 'save', 'new', 'aiscan', 'review', 'export', 'mywatch'], beg: ['run', 'aiscan', 'xlsx', 'mywatch', 'chart'] },
      guide: [
        { title: 'Pick a ready-made scan', text: 'Open the Scan library and click a preset such as "RSI oversold bounce". The results update at once.', btn: 'Open library', run: () => this.__kShow('lib') },
        { title: 'Or describe it in words', text: 'Type what you are looking for, e.g. "banks above the 50-day average with net inflow", and AI builds the criteria.', btn: 'Scan with AI', run: () => this.__kShow('ai') },
        { title: 'Read the results', text: 'Each row shows the price, the values behind every criterion and an AI setup score from 0 to 100.', btn: 'Show results', run: () => this.__kShow('res') },
        { title: 'Check one stock', text: 'Click a result to see its chart and which criteria it passes.', btn: 'Show detail', run: () => this.__kShow('detail') },
        { title: 'Use the matches', text: 'Add them to My Watch, open them in Pro Chart or export to Excel.', btn: 'Export / send', run: () => { set({ exportOpen: true }); this.__kShow('res'); } }
      ],
      info: (id) => ({
        lib: { text: (v.mine.length ? v.mine.length + ' saved · ' : '') + v.presets.length + ' presets' },
        ai: { text: v.aiBadge },
        build: { text: v.dirtyTxt },
        stats: { text: v.summarySub || '' },
        res: { text: rows.length + ' shown' + (hasF ? ' · filtered' : ''), badge: String(M.length) },
        detail: { text: v.hasDetail ? v.detail.title : 'select a result' }
      }[id] || {}),
      capture: () => { const s = this.state || {}; return { rq: s.rq || '', rsec: s.rsec || 'all', rmin: s.rmin || 0, showAll: !!s.showAll, sortKey: s.sortKey, sortDir: s.sortDir }; },
      apply: (o) => this.setState(Object.assign({}, o))
    });
    return Object.assign(v, {
      themeClass: v.themeClass + ' k-root', ws: ws, rows: rows, empty: !rows.length,
      emptyTxt: hasF && base.length ? 'No result matches these filters.' : v.emptyTxt, hasF: hasF, clearF: () => set({ rq: '', rsec: 'all', rmin: 0 }),
      rq: st.rq || '', onRq: (e) => set({ rq: e.target.value }), rSecChips: secChips, scoreChips: scoreChips,
      sTiles: tiles, funnelRows: funnelRows, funnelNote: funnelNote, hasFunnelNote: !!funnelNote, secBarsM: secBars, noSecM: !secBars.length, hist: hist,
      icSearch: this.__kIc('search'), icX: this.__kIc('x'), icPlay: this.__kIc('play'), icSave: this.__kIc('save'), icShare: this.__kIc('share'), icAi: this.__kIc('wand'), icFilter: this.__kIc('filter'),
      adv: ws.adv
    });
  }

  __rvSc() {
    const st = this.state; const set = (u) => this.setState(u);
    this.aiProbe();
    const saved = this.loadSaved();
    let scan = st.scan;
    if (!scan) { scan = this.__scan0 || (this.__scan0 = this.fill(this.presets()[0])); }
    this.__scan = scan;
    const setScan = (patch) => this.setState({ scan: Object.assign({}, this.__scan, patch), dirty: true, review: null });
    const setC = (i, patch) => { const cr = this.__scan.crit.slice(); cr[i] = Object.assign({}, cr[i], patch); setScan({ crit: cr }); };
    const dark = st.theme === 'dark'; const P = this.pal(dark);
    const R = this.run(scan); this.__R = R;
    const I = this.inds(); const OPS = this.ops();
    const seg = (on) => ({ bg: on ? 'var(--acc)' : 'var(--bg)', ink: on ? 'var(--onacc)' : 'var(--ink2)', bd: on ? 'var(--acc)' : 'var(--line3)' });

    // library
    const q = (st.listQ || '').toLowerCase();
    const item = (s, own) => ({ name: s.name, meta: (s.tf === 'D' ? 'Daily' : 'Intraday') + ' · ' + s.crit.length + ' criteria · ' + (s.match === 'all' ? 'ALL' : s.match === 'any' ? 'ANY' : '≥' + s.atLeast), on: st.cur === s.id, bg: st.cur === s.id ? 'var(--sel)' : 'transparent', bar: st.cur === s.id ? 'var(--acc)' : 'transparent', own: own,
      pick: () => this.setState({ cur: s.id, scan: this.fill(s), dirty: false, sel: null, review: null, exportOpen: false }), del: () => { const arr = saved.filter((x) => x.id !== s.id); this.persist(arr); this.setState({ saved: arr }); this.flash('Deleted “' + s.name + '”'); } });
    const mine = saved.filter((s) => !q || s.name.toLowerCase().indexOf(q) >= 0).map((s) => item(s, true));
    const presets = this.presets().filter((s) => !q || s.name.toLowerCase().indexOf(q) >= 0).map((s) => item(s, false));

    // criteria editor
    const groupsOrder = ['Price', 'Trend', 'Momentum', 'Volatility', 'Volume & cash', 'AI'];
    const indOpts = (cur) => groupsOrder.map((g) => ({ g: g, opts: Object.keys(I).filter((k) => I[k][1] === g).map((k) => ({ value: k, label: I[k][0], selected: k === cur })) }));
    const params = (side, i) => (I[side.ind] ? I[side.ind][2] : []).map((pp, k) => ({ name: pp[0], value: String(side.p && side.p[k] != null ? side.p[k] : pp[1]), set: (e) => { const sd = Object.assign({}, side); const p = (sd.p || []).slice(); p[k] = Number(e.target.value); sd.p = p; return sd; } }));
    const crit = scan.crit.map((c, i) => {
      const r = R.crit.indexOf(c) >= 0 ? R.rows.filter((x) => x.res[R.crit.indexOf(c)].pass).length : null;
      const o = { n: i + 1, on: c.on, isFx: c.kind === 'fx', isInd: c.kind !== 'fx', toggle: () => setC(i, { on: !c.on }), remove: () => { const cr = scan.crit.filter((x, k) => k !== i); setScan({ crit: cr }); }, dup: () => { const cr = scan.crit.slice(); cr.splice(i + 1, 0, this.fill({ crit: [JSON.parse(JSON.stringify(c))] }).crit[0]); setScan({ crit: cr }); },
        onTxt: c.on ? '✓' : '', onBg: c.on ? 'var(--acc)' : 'var(--bg)', opacity: c.on ? '1' : '0.5', passTxt: r == null ? 'off' : r + ' / ' + R.n + ' pass', passInk: r ? 'var(--up)' : 'var(--mute)', label: this.critLabel(c) };
      if (c.kind === 'fx') {
        let err = ''; try { this.fxCompile(c.expr); } catch (e) { err = e.message; }
        Object.assign(o, { expr: c.expr, onExpr: (e) => setC(i, { expr: e.target.value }), fxLabel: c.label || '', onFxLabel: (e) => setC(i, { label: e.target.value }), err: err, hasErr: !!err, okTxt: err ? '' : '✓ Formula OK' });
        return o;
      }
      const lp = params(c.l, i).map((x) => ({ name: x.name, value: x.value, on: (e) => setC(i, { l: x.set(e) }) }));
      const rIsInd = c.r.kind === 'ind'; const needR = ['up', 'dn'].indexOf(c.op) < 0;
      const rp = rIsInd ? params(c.r, i).map((x) => ({ name: x.name, value: x.value, on: (e) => setC(i, { r: Object.assign({ kind: 'ind' }, x.set(e)) }) })) : [];
      Object.assign(o, {
        lGroups: indOpts(c.l.ind), onL: (e) => setC(i, { l: { ind: e.target.value, p: [] } }), lp: lp, hasLp: lp.length > 0,
        ops: OPS.map((x) => ({ value: x[0], label: x[1], selected: x[0] === c.op })), onOp: (e) => setC(i, { op: e.target.value }),
        needR: needR, needBars: ['up', 'dn', 'xa', 'xb'].indexOf(c.op) >= 0, bars: String(c.bars || 3), onBars: (e) => setC(i, { bars: Math.max(1, Number(e.target.value) || 1) }), barsTxt: ['xa', 'xb'].indexOf(c.op) >= 0 ? 'within bars' : 'bars',
        needPct: c.op === 'near', pct: String(c.pct || 2), onPct: (e) => setC(i, { pct: Number(e.target.value) || 1 }),
        rKinds: [['value', 'Value'], ['ind', 'Indicator']].map((x) => Object.assign({ label: x[1], pick: () => setC(i, { r: x[0] === 'value' ? { kind: 'value', v: 0, v2: null } : { kind: 'ind', ind: 'sma', p: [20] } }) }, seg(c.r.kind === x[0]))),
        rIsVal: !rIsInd && needR, rIsInd: rIsInd && needR, isBtw: c.op === 'btw' && !rIsInd, v: String(c.r.v == null ? '' : c.r.v), onV: (e) => setC(i, { r: Object.assign({}, c.r, { v: e.target.value === '' ? '' : Number(e.target.value) }) }), v2: String(c.r.v2 == null ? '' : c.r.v2), onV2: (e) => setC(i, { r: Object.assign({}, c.r, { v2: Number(e.target.value) }) }),
        rGroups: rIsInd ? indOpts(c.r.ind) : [], onR: (e) => setC(i, { r: { kind: 'ind', ind: e.target.value, p: [] } }), rp: rp, hasRp: rp.length > 0
      });
      return o;
    });
    const addInd = () => setScan({ crit: scan.crit.concat(this.fill({ crit: [{ kind: 'ind', l: { ind: 'rsi', p: [14] }, op: '<', r: { kind: 'value', v: 30 } }] }).crit) });
    const addFx = () => setScan({ crit: scan.crit.concat(this.fill({ crit: [{ kind: 'fx', expr: 'CLOSE > SMA(CLOSE, 50) AND RSI(14) > 50', label: 'Custom formula' }] }).crit) });
    const addAi = () => setScan({ crit: scan.crit.concat(this.fill({ crit: [{ kind: 'ind', l: { ind: 'aiscore', p: [] }, op: '>=', r: { kind: 'value', v: 60 } }] }).crit) });
    const SN = this.sectorNames();

    // results
    const sk = st.sortKey || 'score'; const sd = st.sortDir || -1;
    const list = (st.showAll ? R.rows : R.matched).slice().sort((a, b) => { const x = sk === 'match' ? a.passN : a[sk]; const y = sk === 'match' ? b.passN : b[sk]; if (typeof x === 'string') { return String(x).localeCompare(String(y)) * sd; } return ((x == null ? -Infinity : x) - (y == null ? -Infinity : y)) * sd; });
    const sel = st.sel && R.rows.find((r) => r.sym === st.sel) ? st.sel : (list[0] ? list[0].sym : null);
    const cols = [['sym', 'Symbol', '64px', 'start'], ['name', 'Name', 'minmax(110px, 1.4fr)', 'start'], ['last', 'Last', '70px', 'end'], ['pct', '% Chg', '64px', 'end'], ['tov', 'Turnover', '78px', 'end']];
    const critCols = R.crit.slice(0, 4).map((c, k) => ({ t: c.kind === 'fx' ? 'ƒx ' + (k + 1) : this.indLabel(c.l.ind, c.l.p), k: k }));
    const gtc = cols.map((c) => c[2]).join(' ') + ' ' + critCols.map(() => '78px').join(' ') + ' 96px 70px 92px';
    const head = cols.map((c) => ({ t: c[1], al: c[3], pick: () => set({ sortKey: c[0], sortDir: sk === c[0] ? -sd : (c[3] === 'end' ? -1 : 1) }), arrow: sk === c[0] ? (sd === 1 ? ' ▲' : ' ▼') : '' }))
      .concat(critCols.map((c) => ({ t: c.t, al: 'end', pick: () => {}, arrow: '' })))
      .concat([{ t: '✦ AI score', al: 'start', pick: () => set({ sortKey: 'score', sortDir: sk === 'score' ? -sd : -1 }), arrow: sk === 'score' ? (sd === 1 ? ' ▲' : ' ▼') : '' }, { t: 'Match', al: 'center', pick: () => set({ sortKey: 'match', sortDir: sk === 'match' ? -sd : -1 }), arrow: sk === 'match' ? (sd === 1 ? ' ▲' : ' ▼') : '' }, { t: scan.tf === 'D' ? '30 days' : '30 min', al: 'center', pick: () => {}, arrow: '' }]);
    const rows = list.map((r) => {
      const S = this.series(r.sym, scan.tf);
      return { sym: r.sym, name: r.name, last: this.fmt(r.last, 2), pct: (r.pct >= 0 ? '+' : '') + r.pct.toFixed(2) + '%', pctInk: r.pct > 0 ? 'var(--up)' : r.pct < 0 ? 'var(--dn)' : 'var(--ink)', tov: this.short(r.tov), gtc: gtc,
        vals: r.res.slice(0, 4).map((x) => ({ t: x.val == null ? '—' : this.fmt(Number(x.val), Math.abs(x.val) >= 1e5 ? 0 : 2), ink: x.pass ? 'var(--up)' : 'var(--mute)' })),
        score: r.score == null ? '—' : String(Math.round(r.score)), scoreW: Math.max(2, Math.round(r.score || 0)) + '%', scoreInk: (r.score || 0) >= 60 ? 'var(--up)' : (r.score || 0) >= 40 ? 'var(--acc)' : 'var(--mute)',
        dots: r.res.map((x) => ({ c: x.pass ? 'var(--up)' : 'var(--line3)' })), matchTxt: r.passN + '/' + r.res.length,
        spark: this.spark(S.c.slice(-30), P), bg: r.sym === sel ? 'var(--sel)' : r.ok ? 'transparent' : 'var(--zebra)', ink: r.ok ? 'var(--ink)' : 'var(--mute)',
        pick: () => set({ sel: r.sym }) };
    });
    const selRow = sel ? R.rows.find((r) => r.sym === sel) : null;
    const detail = selRow ? {
      title: selRow.sym + ' · ' + selRow.name, sub: selRow.sector + ' · ' + (scan.tf === 'D' ? 'last 90 daily bars (SAMPLE history)' : 'today, 1-minute bars (prototype feed)'),
      img: this.detailChart(selRow.sym, scan, P),
      checks: R.crit.map((c, k) => { const x = selRow.res[k]; return { label: this.critLabel(c), val: x.val == null ? (x.err || '—') : this.fmt(Number(x.val), Math.abs(x.val) >= 1e5 ? 0 : 2), tgt: x.target == null ? '' : 'vs ' + this.fmt(Number(x.target), Math.abs(x.target) >= 1e5 ? 0 : 2), mark: x.pass ? '✓' : '✗', ink: x.pass ? 'var(--up)' : 'var(--dn)' }; }),
      parts: this.aiScoreParts(this.series(selRow.sym, scan.tf)).map((p) => ({ label: p[0], pts: '+' + p[1], ink: p[2] ? 'var(--up)' : 'var(--dim)', mark: p[2] ? '✓' : '·' })),
      score: selRow.score == null ? '—' : String(Math.round(selRow.score))
    } : null;
    const exportGroups = [
      { g: 'Files', items: [['xlsx', 'Excel .xlsx · matches + criteria'], ['xlsxLive', 'Excel .xlsx · live RTD formulas'], ['csv', 'CSV · Power BI, Google Sheets'], ['json', 'JSON · APIs and scripts']] },
      { g: 'Charting platforms', items: [['tv', 'TradingView watchlist (.txt)'], ['ami', 'AmiBroker / MetaStock symbol list']] },
      { g: 'Clipboard', items: [['copy', 'Copy table'], ['copysym', 'Copy symbols']] },
      { g: 'Smart Ticker', items: [['mywatch', 'Add matches to My Watch'], ['report', 'Create a report from the matches'], ['chart', 'Open Pro Chart'], ['def', 'Save scan definition (.stsscan.json)']] }
    ].map((g) => ({ g: g.g, items: g.items.map((x) => ({ label: x[1], go: () => this.doExport(x[0]) })) }));

    return {
      themeClass: (dark ? 't-dark' : 't-bright') + ' pro',
      themes: [['bright', 'BRIGHT'], ['dark', 'DARK']].map((t) => ({ label: t[1], bg: st.theme === t[0] ? 'var(--acc)' : 'var(--bg)', ink: st.theme === t[0] ? 'var(--onacc)' : 'var(--ink2)', pick: () => set({ theme: t[0] }) })),
      aiBadge: this.__s ? '✦ Claude connected' : '✦ Offline AI',
      openWatch: () => { try { if (window.PRO13 && window.PRO13.has('watch')) { window.PRO13.mount('watch'); return; } } catch (err) { /* canvas */ } this.flash('Open the Market Watch board on the canvas'); },
      listQ: st.listQ || '', onListQ: (e) => set({ listQ: e.target.value }), mine: mine, noMine: !mine.length, presets: presets,
      newScan: () => { const s = this.fill({ id: 'new_' + Date.now().toString(36), name: 'New scan', crit: [{ kind: 'ind', l: { ind: 'close', p: [] }, op: '>', r: { kind: 'ind', ind: 'sma', p: [50] } }] }); this.setState({ scan: s, cur: s.id, dirty: true, sel: null, review: null }); },
      onImport: (e) => this.importDef(e),
      askText: st.askText || '', onAsk: (e) => set({ askText: e.target.value }), askKey: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.scanWithAI(); } }, askGo: () => this.scanWithAI(), askBtn: st.askBusy ? 'BUILDING…' : '✦ SCAN', askVia: st.askVia ? 'Last build: ' + st.askVia : 'Describe the stocks you want in plain words',
      askEx: ['Banks above the 50-day SMA with RSI under 60 and net inflow', 'Oversold stocks with a volume spike', 'Golden cross or MACD bullish crossover'].map((t) => ({ t: t, use: () => set({ askText: t }) })),
      name: scan.name, onName: (e) => setScan({ name: e.target.value }), dirtyTxt: st.dirty ? '● unsaved changes' : 'Saved', dirtyInk: st.dirty ? 'var(--dn)' : 'var(--mute)',
      tfs: [['D', 'Daily bars'], ['I', 'Intraday · 1 min']].map((x) => Object.assign({ label: x[1], pick: () => setScan({ tf: x[0] }) }, seg(scan.tf === x[0]))),
      sectors: [['all', 'All sectors']].concat(Object.keys(SN).map((k) => [k, SN[k]])).map((o) => ({ value: o[0], label: o[1], selected: scan.sector === o[0] })), onSector: (e) => setScan({ sector: e.target.value }),
      lists: [['all', 'Main Market (all)'], ['my', 'My Watch'], ['pf', 'Portfolio holdings']].map((o) => ({ value: o[0], label: o[1], selected: scan.list === o[0] })), onList: (e) => setScan({ list: e.target.value }),
      minTov: String(scan.minTov || 0), onMinTov: (e) => setScan({ minTov: Math.max(0, Number(e.target.value) || 0) }),
      matches: [['all', 'ALL criteria'], ['any', 'ANY criterion'], ['atleast', 'At least']].map((x) => Object.assign({ label: x[1], pick: () => setScan({ match: x[0] }) }, seg(scan.match === x[0]))), isAtLeast: scan.match === 'atleast', atLeast: String(scan.atLeast || 2), onAtLeast: (e) => setScan({ atLeast: Math.max(1, Number(e.target.value) || 1) }),
      crit: crit, noCrit: !crit.length, addInd: addInd, addFx: addFx, addAi: addAi,
      fxHelp: 'CLOSE OPEN HIGH LOW VOLUME NETCASH · SMA EMA RSI MACD MACDSIGNAL MACDHIST HHV LLV REF ATR BBUPPER BBLOWER STOCHK ADX ROC SUM CROSS ABS MAX MIN AISCORE · AND OR NOT',
      save: () => { const isP = this.presets().some((p) => p.id === scan.id); const s = Object.assign({}, scan, { id: isP || !scan.id ? 'scan_' + Date.now().toString(36) : scan.id }); const arr = saved.filter((x) => x.id !== s.id).concat([s]); this.persist(arr); this.setState({ saved: arr, scan: s, cur: s.id, dirty: false }); this.flash('Saved “' + s.name + '” to My scans'); },
      rerun: () => { this.__ser = {}; this.setState({ runs: (st.runs || 0) + 1 }); this.flash('Scanned ' + R.n + ' symbols in ' + R.ms + ' ms'); },
      summary: R.matched.length + ' matches', summarySub: 'of ' + R.n + ' symbols · ' + R.crit.length + ' active criteria · ' + R.ms + ' ms', barsNote: scan.tf === 'D' ? 'Daily bars · SAMPLE history ending 08-Oct-2026' : '1-minute bars · prototype intraday feed, 08-Oct-2026 10:00–10:59',
      showAllTxt: st.showAll ? 'SHOW MATCHES ONLY' : 'SHOW NON-MATCHING TOO', toggleAll: () => set({ showAll: !st.showAll }),
      head: head, gtc: gtc, rows: rows, empty: !rows.length, emptyTxt: R.crit.length ? 'No symbol passes these criteria. Try ANY, loosen a threshold, or show non-matching rows.' : 'Add a criterion to start scanning.',
      hasDetail: !!detail, detail: detail || { title: '', sub: '', img: '', checks: [], parts: [], score: '' },
      openChart: () => this.doExport('chart'), addWatch: () => this.flash((selRow ? selRow.name : '') + ' added to My Watch'), setAlert: () => this.flash('Alert created when ' + (R.crit[0] ? this.critLabel(R.crit[0]) : 'the scan matches') + ' (prototype)'),
      review: st.review ? st.review.text : '', reviewVia: st.review ? st.review.via : '', hasReview: !!st.review, reviewBtn: st.reviewBusy ? 'REVIEWING…' : '✦ AI REVIEW OF RESULTS', doReview: () => this.aiReview(scan, R), closeReview: () => set({ review: null }),
      exportOpen: !!st.exportOpen, toggleExport: () => set({ exportOpen: !st.exportOpen }), exportGroups: exportGroups,
      toast: st.toast ? st.toast.text : '', hasToast: !!st.toast
    };
  }
}


return Component;
})() };
