VIEWS['reports'] = { label: "Reports", cls: (function () {

class Component extends DCLogic {
  state = {
    theme: 'bright', toast: null, saved: null, cur: 'tpl_close', cfg: null, dirty: false, listQ: '',
    blockSel: 0, exportOpen: false, colGroup: 'all', running: true, tick: 0,
    askText: '', askBusy: false, askVia: '', aiReady: false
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

  flash(text) {
    const id = (this.__tid || 0) + 1; this.__tid = id;
    this.setState({ toast: { text: text, id: id } });
    setTimeout(() => { const t = (this.state || {}).toast; if (t && t.id === id) { this.setState({ toast: null }); } }, 3800);
  }

  // ======================= DEFINITIONS =======================
  sectorNames() { return { banks: 'Banks', fin: 'Financial services', mat: 'Materials', cap: 'Capital goods', cons: 'Consumer durables' }; }

  colDefs() {
    // [id, label, group, decimals, RTD field, available in: 'rt' real-time, 'h' historical]
    return [
      ['sym', 'Symbol', 'id', -1, '', 'rt h'], ['name', 'Name', 'id', -1, '', 'rt h'], ['sector', 'Sector', 'id', -1, '', 'rt h'],
      ['last', 'Last / Close', 'price', 2, 'LAST', 'rt h'], ['chg', 'Change', 'price', 2, 'CHANGE', 'rt h'], ['pct', '% Change', 'price', 2, 'PCT_CHANGE', 'rt h'],
      ['open', 'Open', 'price', 2, 'OPEN', 'rt h'], ['high', 'High', 'price', 2, 'HIGH', 'rt h'], ['low', 'Low', 'price', 2, 'LOW', 'rt h'],
      ['prev', 'Prev. close', 'price', 2, 'PREV_CLOSE', 'rt h'], ['vwap', 'VWAP', 'price', 3, '', 'rt h'], ['rng', 'Range %', 'price', 2, 'RANGE_PCT', 'rt h'],
      ['bid', 'Bid', 'book', 2, 'BID', 'rt'], ['bidQty', 'Bid qty', 'book', 0, 'BID_QTY', 'rt'], ['offer', 'Offer', 'book', 2, 'ASK', 'rt'], ['offerQty', 'Offer qty', 'book', 0, 'ASK_QTY', 'rt'], ['spread', 'Spread %', 'book', 2, '', 'rt'],
      ['vol', 'Volume', 'act', 0, 'VOLUME', 'rt h'], ['tov', 'Turnover', 'act', 2, 'TURNOVER', 'rt h'], ['trades', 'Trades', 'act', 0, '', 'rt h'],
      ['netCash', 'Net cash flow', 'cash', 2, 'NET_CASH', 'rt h'], ['cashInT', 'Cash in turnover', 'cash', 2, '', 'rt h'], ['cashOutT', 'Cash out turnover', 'cash', 2, '', 'rt h'],
      ['cashMap', 'Cash map %', 'cash', 2, 'CASH_MAP', 'rt h'], ['cashInV', 'Cash in volume', 'cash', 0, '', 'rt h'],
      ['days', 'Trading days', 'stat', 0, '', 'h'], ['avgVol', 'Avg daily volume', 'stat', 0, '', 'h'], ['volat', 'Volatility % (daily)', 'stat', 2, '', 'h'], ['maxDd', 'Max drawdown %', 'stat', 2, '', 'h']
    ];
  }

  groupNames() { return [['all', 'All'], ['id', 'Identity'], ['price', 'Price'], ['book', 'Order book'], ['act', 'Activity'], ['cash', 'Cash flow'], ['stat', 'Statistics']]; }

  templates() {
    const B = (kind, extra) => Object.assign({ kind: kind }, extra || {});
    return [
      { id: 'tpl_close', name: 'Market session summary', mode: 'rt', refresh: 'live', rtPreset: 'session', rtFrom: '10:00', rtTo: '15:00', sector: 'all', list: 'all', sortKey: 'tov', sortDir: -1, topN: 20,
        cols: ['sym', 'name', 'last', 'pct', 'vol', 'tov', 'netCash', 'cashMap'], blocks: [B('kpi'), B('table'), B('chart', { chart: 'sector', metric: 'pct' }), B('image', { src: 'app', app: 'heatmap', caption: 'Market heat map · size = turnover, colour = % change' }), B('ai')] },
      { id: 'tpl_open1h', name: 'Opening hour cash flow', mode: 'rt', refresh: 'live', rtPreset: 'open1h', rtFrom: '10:00', rtTo: '11:00', sector: 'all', list: 'all', sortKey: 'netCash', sortDir: 1, topN: 10,
        cols: ['sym', 'name', 'pct', 'tov', 'cashInT', 'cashOutT', 'netCash', 'cashMap'], blocks: [B('kpi'), B('chart', { chart: 'bar', metric: 'netCash' }), B('table'), B('ai')] },
      { id: 'tpl_last15', name: 'Last 15 minutes movers', mode: 'rt', refresh: 'live', rtPreset: 'last15', rtFrom: '10:44', rtTo: '10:59', sector: 'all', list: 'all', sortKey: 'pct', sortDir: -1, topN: 10,
        cols: ['sym', 'name', 'last', 'pct', 'vol', 'tov', 'bid', 'offer'], blocks: [B('table'), B('chart', { chart: 'line', metric: 'pct' })] },
      { id: 'tpl_snap', name: 'Heat map snapshot', mode: 'rt', refresh: 'static', rtPreset: 'session', rtFrom: '10:00', rtTo: '15:00', sector: 'all', list: 'all', sortKey: 'pct', sortDir: -1, topN: 20,
        cols: ['sym', 'name', 'last', 'pct', 'tov'], blocks: [B('image', { src: 'app', app: 'heatmap', caption: 'Heat map at the snapshot time' }), B('image', { src: 'app', app: 'sectors', caption: 'Sector % change' }), B('text', { text: 'Static snapshot: values are frozen at the time shown in the header.' })] },
      { id: 'tpl_banks1m', name: 'Banks · 1 month performance', mode: 'h', hPreset: '1M', interval: 'D', rows: 'symbols', sector: 'banks', list: 'all', sortKey: 'pct', sortDir: -1, topN: 20,
        cols: ['sym', 'name', 'open', 'high', 'low', 'last', 'pct', 'tov', 'volat', 'maxDd'], blocks: [B('kpi'), B('chart', { chart: 'line', metric: 'pct' }), B('table'), B('ai')] },
      { id: 'tpl_watchytd', name: 'My Watch · year to date (weekly)', mode: 'h', hPreset: 'YTD', interval: 'W', rows: 'symbols', sector: 'all', list: 'my', sortKey: 'pct', sortDir: -1, topN: 20,
        cols: ['sym', 'name', 'prev', 'last', 'chg', 'pct', 'avgVol', 'netCash'], blocks: [B('chart', { chart: 'line', metric: 'pct' }), B('table'), B('ai')] },
      { id: 'tpl_hist1120', name: 'Al Rajhi daily history · 3 months', mode: 'h', hPreset: '3M', interval: 'D', rows: 'periods', periodSym: '1120', sector: 'all', list: 'all', sortKey: 'sym', sortDir: 1, topN: 20,
        cols: ['open', 'high', 'low', 'last', 'chg', 'pct', 'vol', 'tov', 'netCash'], blocks: [B('image', { src: 'app', app: 'symchart', caption: 'Daily candles' }), B('table'), B('ai')] },
      { id: 'tpl_pf', name: 'Portfolio holdings · weekly', mode: 'h', hPreset: '1W', interval: 'D', rows: 'symbols', sector: 'all', list: 'pf', sortKey: 'tov', sortDir: -1, topN: 20,
        cols: ['sym', 'name', 'last', 'pct', 'vol', 'tov', 'netCash', 'volat'], blocks: [B('kpi'), B('table'), B('chart', { chart: 'bar', metric: 'pct' }), B('ai')] }
    ];
  }

  fillCfg(c) {
    const base = { mode: 'rt', refresh: 'live', rtPreset: 'session', rtFrom: '10:00', rtTo: '15:00', hPreset: '1M', hFrom: '2026-09-08', hTo: '2026-10-08', interval: 'D', rows: 'symbols', periodSym: '1120',
      sector: 'all', list: 'all', condCol: '', condOp: '<', condVal: 0, sortKey: 'tov', sortDir: -1, topN: 20, cols: ['sym', 'name', 'last', 'pct', 'tov'], blocks: [{ kind: 'table' }], schedule: 'off', snapAt: null };
    const out = Object.assign({}, base, JSON.parse(JSON.stringify(c)));
    out.blocks = out.blocks.map((b, i) => Object.assign({ id: 'b' + i + '_' + Math.random().toString(36).slice(2, 6), chart: 'bar', metric: 'pct', src: 'app', app: 'heatmap', url: '', data: '', caption: '', text: '', via: '' }, b));
    return out;
  }

  // ======================= MARKET DATA ENGINE =======================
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

  advance(secs) {
    const S = this.sim();
    const end = 5 * 3600;
    if (S.clock >= end) { return; }
    const to = Math.min(end, S.clock + secs);
    Object.keys(S.sym).forEach((sym) => {
      const z = S.sym[sym]; const r = z.r; const tk = z.tk;
      if (z.noTrade) { return; }
      for (let t = S.clock + 1; t <= to; t++) {
        if (r() > 0.22) { continue; }
        const m = Math.floor(t / 60);
        while (z.bars.length <= m) { const lc = z.bars[z.bars.length - 1].c; z.bars.push({ o: lc, h: lc, l: lc, c: lc, v: 0, t: 0, ci: 0, cv: 0, n: 0, k: 0 }); }
        const b = z.bars[m]; const vw = z.bars.reduce((a, x) => a + x.t, 0) / Math.max(1, z.bars.reduce((a, x) => a + x.v, 0));
        let p = b.c; const u = r();
        if (u < 0.3) { p += tk * (p > vw + 3 * tk && r() < 0.6 ? -1 : 1); } else if (u < 0.6) { p -= tk * (p < vw - 3 * tk && r() < 0.6 ? -1 : 1); }
        p = Math.round(p / tk) * tk;
        const v = Math.max(1, Math.round(z.q[10] / 3600 * 9 * (0.3 + r() * 1.6)));
        const tv = v * p; const buy = p >= z.offer - tk / 2 ? 0.75 : p <= z.bid + tk / 2 ? 0.25 : 0.5;
        b.c = p; b.h = Math.max(b.h, p); b.l = Math.min(b.l, p); b.v += v; b.t += tv; b.ci += tv * buy; b.cv += v * buy; b.n = 2 * b.ci - b.t; b.k += 1;
        z.bid = Math.round((p - (r() < 0.5 ? 0 : tk)) / tk) * tk; z.offer = z.bid + tk;
        z.bidQty = Math.max(10, Math.round(z.bidQty * (0.85 + r() * 0.3))); z.offerQty = Math.max(10, Math.round(z.offerQty * (0.85 + r() * 0.3)));
      }
    });
    S.clock = to;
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

  // ----- time helpers -----
  hm(s) { const t = 10 * 3600 + Math.max(0, s); const h = Math.floor(t / 3600); const m = Math.floor((t % 3600) / 60); const x = Math.floor(t % 60); return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m + ':' + (x < 10 ? '0' : '') + x; }
  parseHM(txt) { const m = /^(\d{1,2}):(\d{2})/.exec(String(txt || '')); if (!m) { return null; } return (Number(m[1]) - 10) * 3600 + Number(m[2]) * 60; }
  fmtDate(iso) { const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return iso.slice(8, 10) + '-' + M[Number(iso.slice(5, 7)) - 1] + '-' + iso.slice(0, 4); }

  rtRange(cfg) {
    const S = this.sim(); const now = cfg.refresh === 'static' && cfg.snapAt != null ? cfg.snapAt : S.clock;
    let a = 0; let b = now;
    if (cfg.rtPreset === 'open1h') { a = 0; b = 3600; } else if (cfg.rtPreset === 'last15') { a = now - 900; b = now; } else if (cfg.rtPreset === 'last60') { a = now - 3600; b = now; } else if (cfg.rtPreset === 'auction') { a = 0; b = 59; } else if (cfg.rtPreset === 'custom') { const x = this.parseHM(cfg.rtFrom); const y = this.parseHM(cfg.rtTo); a = x == null ? 0 : x; b = y == null ? now : y; }
    a = Math.max(0, a); b = Math.min(now, b); if (b < a) { b = a; }
    return { a: a, b: b, now: now };
  }

  hRange(cfg) {
    const H = this.hist(); const last = H.dates[H.dates.length - 1];
    let from = cfg.hFrom; let to = cfg.hTo || last;
    const back = (days) => { const d = new Date(last + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - days); return d.toISOString().slice(0, 10); };
    if (cfg.hPreset === '1W') { from = back(7); to = last; } else if (cfg.hPreset === '1M') { from = back(30); to = last; } else if (cfg.hPreset === '3M') { from = back(91); to = last; } else if (cfg.hPreset === '6M') { from = back(182); to = last; } else if (cfg.hPreset === 'YTD') { from = '2026-01-01'; to = last; } else if (cfg.hPreset === '1Y') { from = back(365); to = last; }
    if (!from || from < H.dates[0]) { from = H.dates[0]; } if (to > last) { to = last; } if (to < from) { to = from; }
    return { from: from, to: to, first: H.dates[0], last: last };
  }

  universe(cfg) {
    const pins = ['1020', '1120', '1180']; const pf = ['1120', '1180', '1020', '1150', '1211', '1111', '1202', '1212'];
    const sec = this.sectorOf();
    return this.quotes().map((q) => q[0]).filter((s) => (cfg.sector === 'all' || sec[s] === cfg.sector) && (cfg.list === 'all' || (cfg.list === 'my' ? pins : pf).indexOf(s) >= 0) && (!Array.isArray(cfg.syms) || !cfg.syms.length || cfg.syms.indexOf(s) >= 0));
  }

  aggBars(bars) {
    if (!bars.length) { return null; }
    const o = bars[0].o; const c = bars[bars.length - 1].c;
    let h = -Infinity; let l = Infinity; let v = 0; let t = 0; let ci = 0; let cv = 0; let k = 0;
    bars.forEach((b) => { h = Math.max(h, b.h); l = Math.min(l, b.l); v += b.v; t += b.t; ci += b.ci || 0; cv += b.cv || 0; k += b.k || 0; });
    return { o: o, h: h, l: l, c: c, v: v, t: t, ci: ci, cv: cv, k: k };
  }

  rowVals(sym, cfg, R) {
    const sec = this.sectorOf(); const SN = this.sectorNames();
    const out = { sym: sym, sector: SN[sec[sym]] || '—' };
    if (cfg.mode === 'rt') {
      const z = this.sim().sym[sym]; out.name = z.name;
      const m0 = Math.floor(R.a / 60); const m1 = Math.floor(Math.max(R.a, R.b - 1) / 60);
      const g = this.aggBars(z.bars.slice(m0, m1 + 1));
      if (!g) { Object.assign(out, { last: null, open: null, high: null, low: null, prev: z.prev, chg: null, pct: null, vwap: null, rng: null, bid: z.bid, offer: z.offer, bidQty: z.bidQty, offerQty: z.offerQty, spread: null, vol: 0, tov: 0, trades: 0, netCash: 0, cashInT: 0, cashOutT: 0, cashMap: null, cashInV: 0 }); return out; }
      const base = R.a === 0 ? z.prev : (z.bars[m0 - 1] ? z.bars[m0 - 1].c : z.prev);
      Object.assign(out, { last: g.c, open: g.o, high: g.h, low: g.l, prev: base, chg: g.c - base, pct: base ? (g.c - base) / base * 100 : 0, vwap: g.v ? g.t / g.v : null, rng: g.l ? (g.h - g.l) / g.l * 100 : 0,
        bid: z.bid, offer: z.offer, bidQty: z.bidQty, offerQty: z.offerQty, spread: z.bid ? (z.offer - z.bid) / z.bid * 100 : null,
        vol: g.v, tov: g.t, trades: g.k, netCash: 2 * g.ci - g.t, cashInT: g.ci, cashOutT: g.t - g.ci, cashMap: g.t ? g.ci / g.t * 100 : null, cashInV: g.cv });
    } else {
      const rows = this.hist().sym[sym]; const q = this.sim().sym[sym]; out.name = q.name;
      const sel = rows.filter((x) => x.d >= R.from && x.d <= R.to);
      const iFirst = rows.indexOf(sel[0]);
      const g = this.aggBars(sel.map((x) => ({ o: x.o, h: x.h, l: x.l, c: x.c, v: x.v, t: x.t, ci: (x.t + x.n) / 2, cv: x.v * ((x.t + x.n) / 2) / (x.t || 1), k: Math.round(x.v / 260) })));
      if (!g) { return out; }
      const prev = iFirst > 0 ? rows[iFirst - 1].c : g.o;
      const rets = sel.map((x, i) => { const p = i ? sel[i - 1].c : prev; return (x.c - p) / p * 100; });
      const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
      const sd = Math.sqrt(rets.reduce((a, b) => a + (b - mean) * (b - mean), 0) / Math.max(1, rets.length - 1));
      let peak = prev; let dd = 0; sel.forEach((x) => { peak = Math.max(peak, x.c); dd = Math.min(dd, (x.c - peak) / peak * 100); });
      Object.assign(out, { last: g.c, open: g.o, high: g.h, low: g.l, prev: prev, chg: g.c - prev, pct: (g.c - prev) / prev * 100, vwap: g.v ? g.t / g.v : null, rng: (g.h - g.l) / g.l * 100,
        vol: g.v, tov: g.t, trades: g.k, netCash: 2 * g.ci - g.t, cashInT: g.ci, cashOutT: g.t - g.ci, cashMap: g.t ? g.ci / g.t * 100 : null, cashInV: g.cv,
        days: sel.length, avgVol: g.v / sel.length, volat: sd, maxDd: dd });
    }
    return out;
  }

  periodRows(cfg, R) {
    const rows = this.hist().sym[cfg.periodSym] || []; const sel = rows.filter((x) => x.d >= R.from && x.d <= R.to);
    const key = (iso) => { if (cfg.interval === 'M') { return iso.slice(0, 7); } if (cfg.interval === 'W') { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); } return iso; };
    const groups = []; const idx = {};
    sel.forEach((x) => { const k = key(x.d); if (idx[k] == null) { idx[k] = groups.length; groups.push({ k: k, items: [] }); } groups[idx[k]].items.push(x); });
    const first = rows.indexOf(sel[0]); let prev = first > 0 ? rows[first - 1].c : (sel[0] ? sel[0].o : 0);
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return groups.map((g) => {
      const a = this.aggBars(g.items.map((x) => ({ o: x.o, h: x.h, l: x.l, c: x.c, v: x.v, t: x.t, ci: (x.t + x.n) / 2, cv: 0, k: Math.round(x.v / 260) })));
      const label = cfg.interval === 'M' ? M[Number(g.k.slice(5, 7)) - 1] + '-' + g.k.slice(0, 4) : (cfg.interval === 'W' ? 'Wk ' : '') + this.fmtDate(g.k);
      const o = { sym: label, name: label, sector: '', last: a.c, open: a.o, high: a.h, low: a.l, prev: prev, chg: a.c - prev, pct: (a.c - prev) / prev * 100, vwap: a.t / a.v, rng: (a.h - a.l) / a.l * 100,
        vol: a.v, tov: a.t, trades: a.k, netCash: 2 * a.ci - a.t, cashInT: a.ci, cashOutT: a.t - a.ci, cashMap: a.ci / a.t * 100, cashInV: null, days: g.items.length, avgVol: a.v / g.items.length, volat: null, maxDd: null };
      prev = a.c; return o;
    });
  }

  dataset(cfg) {
    const R = cfg.mode === 'rt' ? this.rtRange(cfg) : this.hRange(cfg);
    let rows = this.universe(cfg).map((s) => this.rowVals(s, cfg, R));
    if (cfg.condCol) { const v = Number(cfg.condVal) || 0; rows = rows.filter((r) => { const x = r[cfg.condCol]; if (x == null) { return false; } return cfg.condOp === '<' ? x < v : cfg.condOp === '>' ? x > v : Math.abs(x - v) < 1e-9; }); }
    const k = cfg.sortKey; const dir = cfg.sortDir || -1;
    rows.sort((a, b) => { const x = a[k]; const y = b[k]; if (typeof x === 'string' || typeof y === 'string') { return String(x).localeCompare(String(y)) * dir; } return ((x == null ? -Infinity : x) - (y == null ? -Infinity : y)) * dir; });
    rows = rows.slice(0, Math.max(1, Number(cfg.topN) || 20));
    const periods = cfg.mode === 'h' && cfg.rows === 'periods' ? this.periodRows(cfg, R) : null;
    return { R: R, rows: rows, periods: periods };
  }

  rangeText(cfg, D) {
    if (cfg.mode === 'rt') { return '08-Oct-2026 · ' + this.hm(D.R.a).slice(0, 5) + ' – ' + this.hm(D.R.b) + (cfg.refresh === 'static' ? ' · static snapshot' : ''); }
    return this.fmtDate(D.R.from) + ' → ' + this.fmtDate(D.R.to) + ' · ' + ({ D: 'daily', W: 'weekly', M: 'monthly' }[cfg.interval] || 'daily');
  }

  fmt(v, dec) {
    if (v == null || (typeof v === 'number' && !isFinite(v))) { return '—'; }
    if (typeof v !== 'number') { return String(v); }
    if (dec === 0 && Math.abs(v) >= 1e9) { return (v / 1e9).toFixed(2) + 'B'; }
    return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  short(v) { if (v == null) { return '—'; } const a = Math.abs(v); const s = v < 0 ? '−' : ''; if (a >= 1e9) { return s + (a / 1e9).toFixed(2) + 'B'; } if (a >= 1e6) { return s + (a / 1e6).toFixed(2) + 'M'; } if (a >= 1e3) { return s + (a / 1e3).toFixed(1) + 'K'; } return s + a.toFixed(2); }

  // ======================= IMAGES (SVG data URLs) =======================
  pal(dark) { return dark ? { bg: '#0D0D0D', ink: '#E6E6E6', mute: '#8A8A8A', line: '#262626', up: '#2BD67B', dn: '#FF5A52', acc: '#FFB020', s: ['#FFB020', '#6FB7FF', '#B58CFF', '#2BD67B', '#FF7AB6'] } : { bg: '#FFFFFF', ink: '#0B1524', mute: '#5B6676', line: '#D6DEE8', up: '#00924A', dn: '#DC1F26', acc: '#1463FF', s: ['#1463FF', '#F08A00', '#6D28D9', '#00924A', '#D6336C'] }; }
  svgUrl(w, h, body, P) { const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" font-family="IBM Plex Sans, Segoe UI, Arial, sans-serif"><rect width="' + w + '" height="' + h + '" fill="' + P.bg + '"/>' + body + '</svg>'; return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }
  esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  barSvg(items, P, dec) {
    // items: [label, value]
    const W = 760; const rowH = 22; const H = Math.max(80, items.length * rowH + 30); const lab = 150; const mid = lab + (W - lab - 90) / 2;
    const mx = Math.max(1e-9, ...items.map((x) => Math.abs(x[1] || 0)));
    const half = (W - lab - 90) / 2;
    let b = '<line x1="' + mid + '" y1="8" x2="' + mid + '" y2="' + (H - 14) + '" stroke="' + P.line + '"/>';
    items.forEach((it, i) => {
      const v = it[1] || 0; const y = 12 + i * rowH; const len = Math.abs(v) / mx * half; const x = v >= 0 ? mid : mid - len;
      b += '<text x="8" y="' + (y + 13) + '" font-size="12" fill="' + P.ink + '">' + this.esc(it[0]) + '</text>';
      b += '<rect x="' + x.toFixed(1) + '" y="' + (y + 3) + '" width="' + Math.max(1, len).toFixed(1) + '" height="' + (rowH - 8) + '" fill="' + (v >= 0 ? P.up : P.dn) + '"/>';
      b += '<text x="' + (W - 8) + '" y="' + (y + 13) + '" font-size="11.5" text-anchor="end" fill="' + (v >= 0 ? P.up : P.dn) + '">' + this.esc(dec === 'short' ? this.short(v) : this.fmt(v, dec)) + '</text>';
    });
    return this.svgUrl(W, H, b, P);
  }

  lineSvg(series, labels, P) {
    // series: [{name, pts:[pct]}], labels: x labels (same length as pts)
    const W = 760; const H = 260; const L = 48; const Rr = 110; const T = 14; const Bm = 26;
    const all = [].concat(...series.map((s) => s.pts)).filter((x) => x != null);
    let lo = Math.min(0, ...all); let hi = Math.max(0, ...all); if (hi - lo < 0.2) { hi += 0.1; lo -= 0.1; }
    const n = Math.max(2, labels.length); const X = (i) => L + (W - L - Rr) * i / (n - 1); const Y = (v) => T + (H - T - Bm) * (hi - v) / (hi - lo);
    let b = '';
    for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4; b += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="' + P.line + '"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4).toFixed(1) + '" font-size="10.5" text-anchor="end" fill="' + P.mute + '">' + v.toFixed(1) + '%</text>'; }
    b += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(0).toFixed(1) + '" y2="' + Y(0).toFixed(1) + '" stroke="' + P.mute + '" stroke-dasharray="3 3"/>';
    const step = Math.max(1, Math.ceil(n / 7));
    labels.forEach((t, i) => { if (i % step === 0 || i === n - 1) { b += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 8) + '" font-size="10.5" text-anchor="middle" fill="' + P.mute + '">' + this.esc(t) + '</text>'; } });
    series.forEach((s, si) => {
      const pts = s.pts.map((v, i) => (v == null ? null : X(i).toFixed(1) + ',' + Y(v).toFixed(1))).filter(Boolean);
      if (!pts.length) { return; }
      const col = P.s[si % P.s.length];
      b += '<polyline fill="none" stroke="' + col + '" stroke-width="1.8" points="' + pts.join(' ') + '"/>';
      const lastV = s.pts[s.pts.length - 1];
      b += '<text x="' + (W - Rr + 6) + '" y="' + (Y(lastV == null ? 0 : lastV) + 4).toFixed(1) + '" font-size="11" fill="' + col + '">' + this.esc(s.name) + ' ' + (lastV == null ? '' : (lastV >= 0 ? '+' : '') + lastV.toFixed(2) + '%') + '</text>';
    });
    return this.svgUrl(W, H, b, P);
  }

  heatSvg(rows, P) {
    const W = 760; const H = 300; const tot = rows.reduce((a, r) => a + Math.max(1, r.tov || 0), 0) || 1;
    const items = rows.slice().sort((a, b) => (b.tov || 0) - (a.tov || 0));
    // slice-and-dice rows of ~W width
    let b = ''; let y = 0; let i = 0; const rowsN = Math.max(1, Math.round(Math.sqrt(items.length / 2)));
    const perRow = Math.ceil(items.length / rowsN);
    for (let rr = 0; rr < rowsN; rr++) {
      const part = items.slice(i, i + perRow); i += perRow; if (!part.length) { break; }
      const sum = part.reduce((a, r) => a + Math.max(1, r.tov || 0), 0); const h = (H) * sum / tot; let x = 0;
      part.forEach((r) => {
        const w = W * Math.max(1, r.tov || 0) / sum; const p = r.pct || 0; const k = Math.min(1, Math.abs(p) / 3);
        const base = p >= 0 ? [0, 146, 74] : [220, 31, 38]; const bgc = P.bg === '#FFFFFF' ? [235, 239, 245] : [30, 30, 30];
        const c = base.map((v, j) => Math.round(bgc[j] + (v - bgc[j]) * (0.25 + 0.75 * k)));
        b += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (w - 1.5).toFixed(1) + '" height="' + (h - 1.5).toFixed(1) + '" fill="rgb(' + c.join(',') + ')"/>';
        if (w > 46 && h > 26) { b += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (y + h / 2 - 2).toFixed(1) + '" font-size="' + (w > 110 ? 13 : 10.5) + '" font-weight="700" text-anchor="middle" fill="#FFFFFF">' + this.esc(r.name || r.sym) + '</text><text x="' + (x + w / 2).toFixed(1) + '" y="' + (y + h / 2 + 13).toFixed(1) + '" font-size="10.5" text-anchor="middle" fill="#FFFFFF">' + (p >= 0 ? '+' : '') + p.toFixed(2) + '%</text>'; }
        x += w;
      });
      y += h;
    }
    return this.svgUrl(W, H, b, P);
  }

  candleSvg(bars, labels, P) {
    const W = 760; const H = 260; const L = 8; const Rr = 56; const T = 10; const Bm = 24;
    if (!bars.length) { return this.svgUrl(W, H, '', P); }
    const hi = Math.max(...bars.map((x) => x.h)); const lo = Math.min(...bars.map((x) => x.l)); const sp = hi - lo || 1;
    const n = bars.length; const cw = (W - L - Rr) / n; const Y = (v) => T + (H - T - Bm) * (hi - v) / sp;
    let b = '';
    for (let k = 0; k <= 4; k++) { const v = lo + sp * k / 4; b += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="' + P.line + '"/><text x="' + (W - Rr + 6) + '" y="' + (Y(v) + 4).toFixed(1) + '" font-size="10.5" fill="' + P.mute + '">' + v.toFixed(2) + '</text>'; }
    const step = Math.max(1, Math.ceil(n / 7));
    bars.forEach((x, i) => {
      const cx = L + cw * (i + 0.5); const up = x.c >= x.o; const col = up ? P.up : P.dn;
      b += '<line x1="' + cx.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y1="' + Y(x.h).toFixed(1) + '" y2="' + Y(x.l).toFixed(1) + '" stroke="' + col + '"/>';
      b += '<rect x="' + (cx - cw * 0.32).toFixed(1) + '" y="' + Y(Math.max(x.o, x.c)).toFixed(1) + '" width="' + Math.max(1, cw * 0.64).toFixed(1) + '" height="' + Math.max(1, Math.abs(Y(x.o) - Y(x.c))).toFixed(1) + '" fill="' + col + '"/>';
      if (i % step === 0) { b += '<text x="' + cx.toFixed(1) + '" y="' + (H - 7) + '" font-size="10.5" text-anchor="middle" fill="' + P.mute + '">' + this.esc(labels[i]) + '</text>'; }
    });
    return this.svgUrl(W, H, b, P);
  }

  sectorItems(rows, metric) {
    const SN = this.sectorNames(); const sec = this.sectorOf(); const acc = {};
    rows.forEach((r) => { const k = sec[r.sym]; if (!k) { return; } acc[k] = acc[k] || { s: 0, n: 0, w: 0 }; const v = r[metric] || 0; acc[k].s += metric === 'pct' || metric === 'cashMap' || metric === 'rng' ? v * (r.tov || 1) : v; acc[k].w += r.tov || 1; acc[k].n += 1; });
    return Object.keys(acc).map((k) => [SN[k] || k, metric === 'pct' || metric === 'cashMap' || metric === 'rng' ? acc[k].s / acc[k].w : acc[k].s]).sort((a, b) => b[1] - a[1]);
  }

  chartImage(blk, cfg, D, P) {
    const cd = this.colDefs(); const def = cd.find((c) => c[0] === blk.metric) || cd[5]; const dec = ['tov', 'netCash', 'cashInT', 'cashOutT', 'vol', 'avgVol', 'cashInV'].indexOf(def[0]) >= 0 ? 'short' : def[3];
    if (blk.chart === 'sector') { return this.barSvg(this.sectorItems(D.rows, blk.metric), P, dec); }
    if (blk.chart === 'line') {
      const top = D.rows.slice(0, 5);
      if (cfg.mode === 'rt') {
        const S = this.sim(); const m0 = Math.floor(D.R.a / 60); const m1 = Math.max(m0, Math.floor(Math.max(D.R.a, D.R.b - 1) / 60));
        const labels = []; for (let m = m0; m <= m1; m++) { labels.push(this.hm(m * 60).slice(0, 5)); }
        const series = top.filter((r) => !S.sym[r.sym].noTrade).map((r) => { const z = S.sym[r.sym]; const base = m0 === 0 ? z.prev : z.bars[m0 - 1].c; const pts = []; for (let m = m0; m <= m1; m++) { pts.push(z.bars[m] ? (z.bars[m].c - base) / base * 100 : null); } return { name: r.name, pts: pts }; });
        return this.lineSvg(series, labels, P);
      }
      const H = this.hist(); const dates = H.dates.filter((d) => d >= D.R.from && d <= D.R.to);
      const pick = cfg.interval === 'D' ? dates : dates.filter((d, i) => i === dates.length - 1 || (cfg.interval === 'W' ? new Date(dates[i + 1] + 'T00:00:00Z').getUTCDay() < new Date(d + 'T00:00:00Z').getUTCDay() : dates[i + 1].slice(0, 7) !== d.slice(0, 7)));
      const series = (cfg.rows === 'periods' ? [{ sym: cfg.periodSym, name: this.sim().sym[cfg.periodSym].name }] : top).map((r) => { const rows = H.sym[r.sym]; const i0 = rows.findIndex((x) => x.d === dates[0]); const base = i0 > 0 ? rows[i0 - 1].c : rows[i0].o; const map = {}; rows.forEach((x) => { map[x.d] = x.c; }); return { name: r.name, pts: pick.map((d) => (map[d] - base) / base * 100) }; });
      return this.lineSvg(series, pick.map((d) => d.slice(8, 10) + '/' + d.slice(5, 7)), P);
    }
    const src = cfg.mode === 'h' && cfg.rows === 'periods' && D.periods ? D.periods.map((r) => [r.sym, r[blk.metric]]) : D.rows.slice(0, 15).map((r) => [r.name, r[blk.metric]]);
    return this.barSvg(src, P, dec);
  }

  appImage(blk, cfg, D, P) {
    if (blk.app === 'sectors') { return this.barSvg(this.sectorItems(D.rows, 'pct'), P, 2); }
    if (blk.app === 'symchart') {
      const sym = cfg.mode === 'h' && cfg.rows === 'periods' ? cfg.periodSym : (D.rows[0] ? D.rows[0].sym : '1120');
      if (cfg.mode === 'rt') { const z = this.sim().sym[sym]; const m0 = Math.floor(D.R.a / 60); const m1 = Math.floor(Math.max(D.R.a, D.R.b - 1) / 60); const bars = z.bars.slice(m0, m1 + 1); return this.candleSvg(bars, bars.map((x, i) => this.hm((m0 + i) * 60).slice(0, 5)), P); }
      const rows = this.hist().sym[sym].filter((x) => x.d >= D.R.from && x.d <= D.R.to).slice(-90);
      return this.candleSvg(rows, rows.map((x) => x.d.slice(8, 10) + '/' + x.d.slice(5, 7)), P);
    }
    return this.heatSvg(D.rows, P);
  }

  // ======================= AI =======================
  aiProbe() {
    if (this.__probe) { return; }
    this.__probe = true;
    try { const w = window; if (w.claude && typeof w.claude.use === 'function') { w.claude.use('sample').then((s) => { this.__s = s || null; this.setState({ aiReady: !!s }); }).catch(() => { this.__s = null; }); } } catch (err) { this.__s = null; }
  }

  offlineCommentary(cfg, D) {
    const I = window.__stsI18n; const ar = !!I && I.lang === 'ar';
    const T = (x) => { if (!ar || x == null) { return x; } const r = I.tr(String(x)); return r == null ? x : r.trim(); };
    const L = (en, a) => (ar ? a : en);
    const pc = (v) => '\u2066' + (v >= 0 ? '+' : '') + v.toFixed(2) + '%\u2069'; const sh = (v) => '\u2066' + this.short(v) + '\u2069';
    const rows = D.rows; if (!rows.length) { return L('No symbols match the filters, so there is nothing to comment on.', 'لا توجد رموز تطابق عوامل التصفية، لذا لا يوجد ما يُعلَّق عليه.'); }
    const src = cfg.mode === 'h' && cfg.rows === 'periods' && D.periods ? D.periods : rows;
    const up = src.filter((r) => r.pct > 0).length; const dn = src.filter((r) => r.pct < 0).length;
    const tov = src.reduce((a, r) => a + (r.tov || 0), 0); const net = src.reduce((a, r) => a + (r.netCash || 0), 0);
    const by = (k, d) => src.slice().filter((r) => r[k] != null).sort((a, b) => (b[k] - a[k]) * d)[0];
    const best = by('pct', 1); const worst = by('pct', -1); const outF = by('netCash', -1); const inF = by('netCash', 1);
    const out = [];
    if (cfg.mode === 'h' && cfg.rows === 'periods') {
      const z = this.sim().sym[cfg.periodSym]; const first = src[0]; const last = src[src.length - 1];
      const perf = first && last ? (last.last - first.prev) / first.prev * 100 : 0;
      out.push(L(z.name + ' moved ' + pc(perf) + ' over ' + src.length + ' periods (' + up + ' up, ' + dn + ' down).', 'تحرك سهم ' + T(z.name) + ' بنسبة ' + pc(perf) + ' خلال ' + src.length + ' فترة (' + up + ' صعوداً و' + dn + ' هبوطاً).'));
      if (best) { out.push(L('Best period: ' + best.sym + ' (' + pc(best.pct) + '); weakest: ' + worst.sym + ' (' + pc(worst.pct) + ').', 'أفضل فترة: ' + T(best.sym) + ' (' + pc(best.pct) + ')؛ والأضعف: ' + T(worst.sym) + ' (' + pc(worst.pct) + ').')); }
      out.push(L('Net cash flow over the range was ' + sh(net) + ' SAR on ' + sh(tov) + ' SAR turnover.', 'بلغ صافي التدفق النقدي خلال النطاق ' + sh(net) + ' ريال من قيمة تداول ' + sh(tov) + ' ريال.'));
    } else {
      out.push(L((cfg.mode === 'rt' ? 'In the selected time range, ' : 'Over the period, ') + up + ' of ' + src.length + ' symbols rose and ' + dn + ' fell; turnover was ' + sh(tov) + ' SAR.', (cfg.mode === 'rt' ? 'في النطاق الزمني المحدد، ' : 'خلال الفترة، ') + 'ارتفع ' + up + ' من ' + src.length + ' رمزاً وانخفض ' + dn + '؛ وبلغت قيمة التداول ' + sh(tov) + ' ريال.'));
      if (best && worst) { out.push(L('Strongest: ' + best.name + ' (' + pc(best.pct) + '). Weakest: ' + worst.name + ' (' + pc(worst.pct) + ').', 'الأقوى: ' + T(best.name) + ' (' + pc(best.pct) + '). والأضعف: ' + T(worst.name) + ' (' + pc(worst.pct) + ').')); }
      out.push(L('Net cash flow was ' + sh(net) + ' SAR — ' + (net < 0 ? 'more selling than buying at the offer' : 'more buying than selling') + '. Largest outflow: ' + (outF ? outF.name + ' (' + sh(outF.netCash) + ')' : '—') + '; largest inflow: ' + (inF && inF.netCash > 0 ? inF.name + ' (' + sh(inF.netCash) + ')' : 'none') + '.',
        'بلغ صافي التدفق النقدي ' + sh(net) + ' ريال — ' + (net < 0 ? 'البيع غلب على الشراء' : 'الشراء غلب على البيع') + '. أكبر خروج للسيولة: ' + (outF ? T(outF.name) + ' (' + sh(outF.netCash) + ')' : '—') + '؛ وأكبر دخول: ' + (inF && inF.netCash > 0 ? T(inF.name) + ' (' + sh(inF.netCash) + ')' : 'لا يوجد') + '.'));
      const sec = this.sectorItems(src, 'pct'); if (sec.length > 1) { out.push(L('By sector, ' + sec[0][0] + ' led (' + pc(sec[0][1]) + ') and ' + sec[sec.length - 1][0] + ' lagged (' + pc(sec[sec.length - 1][1]) + ').', 'على مستوى القطاعات، تصدّر قطاع ' + T(sec[0][0]) + ' (' + pc(sec[0][1]) + ') وتأخر قطاع ' + T(sec[sec.length - 1][0]) + ' (' + pc(sec[sec.length - 1][1]) + ').')); }
      if (cfg.mode === 'h') { const vol = by('volat', 1); if (vol) { out.push(L('Most volatile: ' + vol.name + ' (daily σ ' + vol.volat.toFixed(2) + '%).', 'الأكثر تذبذباً: ' + T(vol.name) + ' (الانحراف اليومي ' + vol.volat.toFixed(2) + '%).')); } }
    }
    out.push(L('Generated by the offline assistant from the numbers in this report. Not investment advice.', 'أعدّه المساعد دون اتصال من أرقام هذا التقرير. ليس نصيحة استثمارية.'));
    return out.join(' ');
  }


  csvFor(cfg, D) {
    const cd = this.colDefs(); const cols = cfg.cols.map((id) => cd.find((c) => c[0] === id)).filter((c) => c && c[5].indexOf(cfg.mode === 'rt' ? 'rt' : 'h') >= 0);
    const src = D.periods || D.rows;
    return [cols.map((c) => c[1]).join(',')].concat(src.slice(0, 25).map((r) => cols.map((c) => { const v = r[c[0]]; return typeof v === 'number' ? v.toFixed(Math.max(0, c[3])) : '"' + String(v == null ? '' : v) + '"'; }).join(','))).join('\n');
  }

  aiComment(bi) {
    const cfg = this.__cfg; const D = this.dataset(cfg); const blocks = cfg.blocks.slice();
    const setB = (patch) => { const c = this.__cfg; const bl = c.blocks.slice(); bl[bi] = Object.assign({}, bl[bi], patch); this.setState({ cfg: Object.assign({}, c, { blocks: bl }), dirty: true }); };
    const s = this.__s;
    if (!s) { setB({ text: this.offlineCommentary(cfg, D), via: 'Offline assistant' }); this.flash('Commentary written by the offline assistant'); return; }
    setB({ via: 'Claude · writing…' });
    const prompt = ['You are PRO AI inside Smart Ticker (Saudi market, Tadawul). Write a short professional market commentary (3-5 sentences) for a report titled "' + cfg.name + '".',
      'Range: ' + this.rangeText(cfg, D) + '. Data is a prototype feed built from a real 08-Oct-2026 snapshot' + (cfg.mode === 'h' ? ' plus SAMPLE (synthetic) history' : '') + '.',
      'Table (CSV):', this.csvFor(cfg, D), 'Describe what the numbers show (breadth, leaders, laggards, cash flow, sectors). No advice, no predictions.',
      'Return JSON {"reply": "<commentary>"}.'];
    s.json(this.__i18nPrompt ? this.__i18nPrompt(prompt) : prompt, { cache: false }).then((r) => { const t = String((r && r.reply) || '').trim(); setB(t ? { text: t, via: 'Claude' } : { text: this.offlineCommentary(cfg, D), via: 'Offline assistant' }); })
      .catch(() => setB({ text: this.offlineCommentary(cfg, D), via: 'Offline assistant (Claude unavailable)' }));
    void blocks;
  }

  parseIntent(txt) {
    const t = ' ' + String(txt || '').toLowerCase() + ' '; const p = {}; const cols = []; const add = (c) => { if (cols.indexOf(c) < 0) { cols.push(c); } };
    if (/histor|last (week|month|year)|past|ytd|year to date|month|weekly|monthly|daily|since|\b\d+ ?(m|months|days)\b/.test(t)) { p.mode = 'h'; } else { p.mode = 'rt'; }
    if (p.mode === 'h') {
      p.hPreset = /ytd|year to date/.test(t) ? 'YTD' : /\b1 ?y|year/.test(t) ? '1Y' : /6 ?m|six month/.test(t) ? '6M' : /3 ?m|three month|quarter/.test(t) ? '3M' : /week/.test(t) && !/weekly/.test(t) ? '1W' : '1M';
      p.interval = /monthly/.test(t) ? 'M' : /weekly/.test(t) ? 'W' : 'D';
    } else {
      const tm = /(\d{1,2}[:.]\d{2})\s*(?:-|to|–|until)\s*(\d{1,2}[:.]\d{2})/.exec(t);
      if (tm) { p.rtPreset = 'custom'; p.rtFrom = tm[1].replace('.', ':'); p.rtTo = tm[2].replace('.', ':'); } else if (/first hour|opening hour|open/.test(t)) { p.rtPreset = 'open1h'; } else if (/last 15|15 min/.test(t)) { p.rtPreset = 'last15'; } else if (/last hour|60 min/.test(t)) { p.rtPreset = 'last60'; } else { p.rtPreset = 'session'; }
      p.refresh = /snapshot|static|frozen/.test(t) ? 'static' : 'live';
    }
    const secs = { banks: /bank/, fin: /financ/, mat: /material|petrochem|chemical|mining/, cap: /capital goods|industrial/, cons: /consumer/ };
    p.sector = 'all'; Object.keys(secs).forEach((k) => { if (secs[k].test(t)) { p.sector = k; } });
    p.list = /my watch|watch ?list/.test(t) ? 'my' : /portfolio|holding/.test(t) ? 'pf' : 'all';
    add('sym'); add('name');
    const map = [[/price|\blast\b|\bclose\b/, 'last'], [/change|perform|gain|\blos/, 'pct'], [/\bopen\b/, 'open'], [/\bhigh\b/, 'high'], [/\blow\b/, 'low'], [/vwap/, 'vwap'], [/volume/, 'vol'], [/turnover|value/, 'tov'], [/trades/, 'trades'],
      [/cash|flow|inflow|outflow/, 'netCash'], [/cash in/, 'cashInT'], [/cash map/, 'cashMap'], [/bid|offer|order book|depth/, 'bid'], [/spread/, 'spread'], [/volatil|risk/, 'volat'], [/drawdown/, 'maxDd'], [/range/, 'rng']];
    map.forEach((m) => { if (m[0].test(t)) { add(m[1]); if (m[1] === 'bid') { add('offer'); } } });
    if (cols.length <= 2) { ['last', 'pct', 'vol', 'tov', 'netCash'].forEach(add); }
    if (cols.indexOf('last') < 0 && cols.indexOf('pct') < 0) { cols.splice(2, 0, 'last', 'pct'); }
    if (cols.indexOf('netCash') >= 0 && cols.indexOf('tov') < 0) { cols.splice(cols.indexOf('netCash'), 0, 'tov'); }
    p.cols = cols.filter((c) => p.mode === 'h' || ['volat', 'maxDd', 'days', 'avgVol'].indexOf(c) < 0).filter((c) => p.mode === 'rt' || ['bid', 'offer', 'bidQty', 'offerQty', 'spread'].indexOf(c) < 0);
    const top = /top (\d+)/.exec(t); p.topN = top ? Number(top[1]) : 20;
    if (/outflow|selling/.test(t)) { p.sortKey = 'netCash'; p.sortDir = 1; if (/only|with/.test(t)) { p.condCol = 'netCash'; p.condOp = '<'; p.condVal = 0; } } else if (/inflow|buying/.test(t)) { p.sortKey = 'netCash'; p.sortDir = -1; } else if (/loser|declin|worst/.test(t)) { p.sortKey = 'pct'; p.sortDir = 1; } else if (/gainer|best|top perform/.test(t)) { p.sortKey = 'pct'; p.sortDir = -1; } else if (/turnover|active/.test(t)) { p.sortKey = 'tov'; p.sortDir = -1; } else { p.sortKey = cols.indexOf('pct') >= 0 ? 'pct' : 'tov'; p.sortDir = -1; }
    const blocks = [];
    if (/summary|kpi|overview/.test(t)) { blocks.push({ kind: 'kpi' }); }
    if (/chart|graph|plot/.test(t)) { blocks.push({ kind: 'chart', chart: p.mode === 'h' || /line|trend/.test(t) ? 'line' : /sector/.test(t) ? 'sector' : 'bar', metric: p.sortKey === 'sym' ? 'pct' : p.sortKey }); }
    if (/heat ?map/.test(t)) { blocks.push({ kind: 'image', src: 'app', app: 'heatmap', caption: 'Heat map' }); }
    if (/candle/.test(t)) { blocks.push({ kind: 'image', src: 'app', app: 'symchart', caption: 'Candles' }); }
    blocks.push({ kind: 'table' });
    if (/ai|comment|insight|explain|analysis/.test(t)) { blocks.push({ kind: 'ai' }); }
    p.blocks = blocks;
    const nm = String(txt || '').trim(); p.name = nm.length > 48 ? nm.slice(0, 46) + '…' : (nm || 'New report');
    return p;
  }

  buildWithAI() {
    const txt = (this.state.askText || '').trim();
    if (!txt) { this.flash('Describe the report you want first'); return; }
    const apply = (p, via) => {
      const cfg = this.fillCfg(Object.assign({}, this.__cfg, { condCol: '', rows: 'symbols', snapAt: null }, p, { id: 'new_' + Date.now().toString(36) }));
      this.setState({ cfg: cfg, cur: cfg.id, dirty: true, askBusy: false, askVia: via, blockSel: 0 });
      this.flash('Report built by ' + via + ' — review it, then SAVE');
    };
    const s = this.__s;
    if (!s) { apply(this.parseIntent(txt), 'the offline assistant'); return; }
    this.setState({ askBusy: true });
    const cd = this.colDefs();
    const prompt = ['You configure reports in Smart Ticker (Saudi market). Turn the request into a report config.',
      'Request: ' + txt,
      'Columns (id: label, availability): ' + cd.map((c) => c[0] + ': ' + c[1] + ' [' + c[5] + ']').join('; '),
      'Fields: name (short title), mode ("rt" real-time or "h" historical), rtPreset ("session","open1h","last15","last60","custom"), rtFrom/rtTo ("HH:MM", session 10:00-15:00, only with custom), refresh ("live" or "static"), hPreset ("1W","1M","3M","6M","YTD","1Y"), interval ("D","W","M"), rows ("symbols" or "periods"), periodSym (symbol code when rows=periods, e.g. "1120"), sector ("all","banks","fin","mat","cap","cons"), list ("all","my","pf"), cols (array of ids valid for the mode), sortKey (a column id), sortDir (1 or -1), topN (1-20), condCol/condOp ("<",">")/condVal (optional filter), blocks (array of {kind:"kpi"|"table"|"chart"|"image"|"ai"|"text", chart:"bar"|"line"|"sector", metric:<col id>, app:"heatmap"|"sectors"|"symchart"}).',
      'Return JSON {"config": {...}} only.'];
    s.json(this.__i18nPrompt ? this.__i18nPrompt(prompt) : prompt, { cache: false }).then((r) => {
      const c = r && r.config; if (!c || typeof c !== 'object') { apply(this.parseIntent(txt), 'the offline assistant'); return; }
      const ids = cd.map((x) => x[0]); const p = {};
      ['name', 'rtFrom', 'rtTo', 'periodSym'].forEach((k) => { if (typeof c[k] === 'string') { p[k] = c[k].slice(0, 60); } });
      const pickE = (k, vals) => { if (vals.indexOf(c[k]) >= 0) { p[k] = c[k]; } };
      pickE('mode', ['rt', 'h']); pickE('rtPreset', ['session', 'open1h', 'last15', 'last60', 'custom']); pickE('refresh', ['live', 'static']); pickE('hPreset', ['1W', '1M', '3M', '6M', 'YTD', '1Y']); pickE('interval', ['D', 'W', 'M']); pickE('rows', ['symbols', 'periods']);
      pickE('sector', ['all', 'banks', 'fin', 'mat', 'cap', 'cons']); pickE('list', ['all', 'my', 'pf']); pickE('sortDir', [1, -1]); pickE('condOp', ['<', '>']);
      if (Array.isArray(c.cols)) { p.cols = c.cols.filter((x) => ids.indexOf(x) >= 0); }
      if (ids.indexOf(c.sortKey) >= 0) { p.sortKey = c.sortKey; } if (ids.indexOf(c.condCol) >= 0) { p.condCol = c.condCol; p.condVal = Number(c.condVal) || 0; }
      if (c.topN) { p.topN = Math.max(1, Math.min(20, Number(c.topN) || 20)); }
      if (p.periodSym && !this.sim().sym[p.periodSym]) { delete p.periodSym; }
      if (Array.isArray(c.blocks)) { p.blocks = c.blocks.filter((b) => b && ['kpi', 'table', 'chart', 'image', 'ai', 'text'].indexOf(b.kind) >= 0).slice(0, 8).map((b) => ({ kind: b.kind, chart: ['bar', 'line', 'sector'].indexOf(b.chart) >= 0 ? b.chart : 'bar', metric: ids.indexOf(b.metric) >= 0 ? b.metric : 'pct', src: 'app', app: ['heatmap', 'sectors', 'symchart'].indexOf(b.app) >= 0 ? b.app : 'heatmap', text: typeof b.text === 'string' ? b.text.slice(0, 600) : '' })); }
      if (!p.cols || !p.cols.length) { p.cols = ['sym', 'name', 'last', 'pct', 'tov']; }
      apply(p, 'Claude');
    }).catch(() => apply(this.parseIntent(txt), 'the offline assistant'));
  }

  // ======================= EXPORT =======================
  tableMatrix(cfg, D, forExcel) {
    const cd = this.colDefs(); const md = cfg.mode === 'rt' ? 'rt' : 'h';
    let cols = cfg.cols.map((id) => cd.find((c) => c[0] === id)).filter((c) => c && c[5].indexOf(md) >= 0);
    if (D.periods) { cols = [['sym', cfg.interval === 'M' ? 'Month' : cfg.interval === 'W' ? 'Week from' : 'Date', 'id', -1, '', 'h']].concat(cols.filter((c) => ['sym', 'name', 'sector'].indexOf(c[0]) < 0)); }
    const src = D.periods || D.rows;
    const rows = src.map((r) => cols.map((c) => { const v = r[c[0]]; if (typeof v === 'number') { return forExcel ? Number(v.toFixed(Math.max(0, c[3]))) : this.fmt(v, c[3]); } return v == null ? (forExcel ? null : '—') : v; }));
    return { cols: cols, rows: rows };
  }

  reportHtml(cfg, D) {
    const P = this.pal(false); const esc = (x) => this.esc(x);
    const m = this.tableMatrix(cfg, D, false);
    const parts = cfg.blocks.map((b) => {
      if (b.kind === 'table') { return '<table><thead><tr>' + m.cols.map((c) => '<th>' + esc(c[1]) + '</th>').join('') + '</tr></thead><tbody>' + m.rows.map((r) => '<tr>' + r.map((v, i) => '<td' + (m.cols[i][3] >= 0 ? ' class="n"' : '') + '>' + esc(v) + '</td>').join('') + '</tr>').join('') + '</tbody></table>'; }
      if (b.kind === 'kpi') { return '<div class="kpis">' + this.kpis(cfg, D).map((k) => '<div class="k"><div class="l">' + esc(k.label) + '</div><div class="v">' + esc(k.value) + '</div><div class="s">' + esc(k.sub) + '</div></div>').join('') + '</div>'; }
      if (b.kind === 'chart') { return '<figure><img src="' + this.chartImage(b, cfg, D, P) + '" alt=""><figcaption>' + esc(this.chartTitle(b)) + '</figcaption></figure>'; }
      if (b.kind === 'image') { const src = this.imageSrc(b, cfg, D, P); return src ? '<figure><img src="' + esc(src) + '" alt=""><figcaption>' + esc(b.caption || '') + '</figcaption></figure>' : ''; }
      if (b.kind === 'ai') { return '<div class="ai"><b>✦ AI commentary</b> <span>' + esc(b.via || 'Offline assistant') + '</span><p>' + esc(b.text || this.offlineCommentary(cfg, D)) + '</p></div>'; }
      if (b.kind === 'text') { return '<p>' + esc(b.text || '') + '</p>'; }
      return '';
    }).join('\n');
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(cfg.name) + '</title><style>body{font:13px "IBM Plex Sans","Segoe UI",Arial,sans-serif;margin:28px;color:#0B1524}h1{font-size:20px;margin:0}.meta{color:#5B6676;margin:4px 0 18px}table{border-collapse:collapse;width:100%;margin:12px 0}th,td{border:1px solid #D6DEE8;padding:4px 8px;text-align:left}th{background:#E3EAF4}td.n{text-align:right;font-variant-numeric:tabular-nums}.kpis{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.k{border:1px solid #D6DEE8;padding:8px 12px;min-width:130px}.k .l{color:#5B6676;font-size:11px}.k .v{font-size:17px;font-weight:700}.k .s{color:#5B6676;font-size:11px}figure{margin:14px 0}figure img{max-width:100%;border:1px solid #D6DEE8}figcaption{color:#5B6676;font-size:11.5px}.ai{border-left:3px solid #6D28D9;background:#F6F2FF;padding:8px 12px;margin:12px 0}.ai span{color:#6D28D9;font-size:11px}.foot{color:#98A2B3;font-size:11px;margin-top:20px}</style></head><body>'
      + '<div style="color:#1463FF;font-weight:700;letter-spacing:.06em;font-size:11px">SMART TICKER · REPORT</div><h1>' + esc(cfg.name) + '</h1><div class="meta">' + esc(this.rangeText(cfg, D)) + ' · generated ' + esc(this.hm(this.sim().clock)) + ' (prototype clock)</div>'
      + parts + '<div class="foot">' + esc(this.sourceNote(cfg)) + '</div></body></html>';
  }

  sourceNote(cfg) { return cfg.mode === 'rt' ? 'Prototype feed: replays the real TDWL Main Market snapshot of 08-Oct-2026 10:59 and simulates ticks after it.' : 'SAMPLE history: synthetic daily bars that end at the real 08-Oct-2026 values; replace with the DirectFN history service.'; }

  doExport(kind) {
    const cfg = this.__cfg; const D = this.dataset(cfg); const base = 'STS_Report_' + cfg.name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
    let ok = true; let msg = '';
    try {
      if (kind === 'pdf') {
        const html = this.reportHtml(cfg, D); let wnd = null; try { wnd = window.open('', '_blank'); } catch (err) { wnd = null; }
        if (wnd) { wnd.document.write(html.replace('</body>', '<script>setTimeout(function(){window.print()},400)<\/script></body>')); wnd.document.close(); msg = 'Print dialog opened — choose Save as PDF'; } else { ok = this.saveBlob(new Blob([html], { type: 'text/html' }), base + '.html'); msg = 'Pop-ups are blocked: saved ' + base + '.html — open it and print to PDF'; }
      } else if (kind === 'html') { ok = this.saveBlob(new Blob([this.reportHtml(cfg, D)], { type: 'text/html' }), base + '.html'); msg = 'Saved ' + base + '.html (static, images embedded)'; }
      else if (kind === 'csv' || kind === 'copy') {
        const m = this.tableMatrix(cfg, D, true); const sep = kind === 'csv' ? ',' : '\t';
        const txt = [m.cols.map((c) => c[1])].concat(m.rows).map((r) => r.map((v) => (v == null ? '' : (kind === 'csv' && typeof v === 'string' && /[",]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v))).join(sep)).join('\n');
        if (kind === 'csv') { ok = this.saveBlob(new Blob(['﻿' + txt], { type: 'text/csv' }), base + '.csv'); msg = 'Saved ' + base + '.csv'; } else { navigator.clipboard.writeText(txt); msg = 'Copied ' + m.rows.length + ' rows — paste into Excel'; }
      } else if (kind === 'json') {
        const m = this.tableMatrix(cfg, D, true);
        const obj = { report: cfg.name, mode: cfg.mode === 'rt' ? 'real-time' : 'historical', range: this.rangeText(cfg, D), source: this.sourceNote(cfg), columns: m.cols.map((c) => c[0]), rows: m.rows.map((r) => { const o = {}; m.cols.forEach((c, i) => { o[c[0]] = r[i]; }); return o; }), config: cfg };
        ok = this.saveBlob(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }), base + '.json'); msg = 'Saved ' + base + '.json (data + report definition)';
      } else if (kind === 'xlsx' || kind === 'xlsxLive') {
        const m = this.tableMatrix(cfg, D, true);
        const info = [['Report', cfg.name], ['Mode', cfg.mode === 'rt' ? 'Real-time' : 'Historical'], ['Range', this.rangeText(cfg, D)], ['Generated', this.hm(this.sim().clock) + ' (prototype clock)'], ['Source', this.sourceNote(cfg)]];
        const sheets = [];
        if (kind === 'xlsxLive') {
          const GCV = { LAST: 'ltp', CHANGE: 'chg', PCT_CHANGE: 'pctChg', BID: 'bbp', ASK: 'bap', BID_QTY: 'bbq', ASK_QTY: 'baq', VOLUME: 'vol', TURNOVER: 'tovr', OPEN: 'open', HIGH: 'high', LOW: 'low', PREV_CLOSE: 'prvCls', NET_CASH: 'netCash', CASH_MAP: 'cashMap' };
          const head = m.cols.map((c) => c[1]);
          const rows = D.rows.map((r, ri) => m.cols.map((c, ci) => (c[4] && !D.periods && GCV[c[4]] ? { f: 'GetCellValue("DFN|45333|' + GCV[c[4]] + '|ST' + r.sym + '.TDWL")', v: m.rows[ri][ci] } : m.rows[ri][ci])));
          sheets.push({ name: 'Live', rows: [head].concat(rows), widths: m.cols.map((c) => (c[0] === 'name' ? 24 : 14)) });
          info.push(['Live cells', 'PRO 12 GetCellValue formulas (same format as your Link to Excel workbooks) update while PRO 12 / Smart Ticker and its Excel add-in are running. Columns without a live field keep the snapshot value.']);
        }
        sheets.push({ name: kind === 'xlsxLive' ? 'Snapshot' : 'Report', rows: [m.cols.map((c) => c[1])].concat(m.rows), widths: m.cols.map((c) => (c[0] === 'name' ? 24 : 14)) });
        const ai = cfg.blocks.filter((b) => b.kind === 'ai'); if (ai.length) { info.push(['AI commentary', ai[0].text || this.offlineCommentary(cfg, D)]); }
        sheets.push({ name: 'Info', rows: [['Field', 'Value']].concat(info), widths: [18, 100] });
        ok = this.saveBlob(this.xlsxBlob(sheets), base + (kind === 'xlsxLive' ? '_live' : '') + '.xlsx'); msg = kind === 'xlsxLive' ? 'Saved live Excel report (RTD formulas + snapshot)' : 'Saved ' + base + '.xlsx';
      }
    } catch (err) { ok = false; }
    this.setState({ exportOpen: false });
    this.flash(ok ? msg : 'Saving files is blocked here — use COPY, or open the standalone index.html');
  }

  // ======================= PERSISTENCE =======================
  loadSaved() {
    if (this.state.saved) { return this.state.saved; }
    let arr = [];
    try { const t = window.localStorage.getItem('sts.reports'); if (t) { arr = JSON.parse(t) || []; } } catch (err) { arr = []; }
    return arr;
  }
  persist(arr) { try { window.localStorage.setItem('sts.reports', JSON.stringify(arr.map((c) => Object.assign({}, c, { blocks: c.blocks.map((b) => Object.assign({}, b, { data: b.data && b.data.length > 400000 ? '' : b.data })) })))); } catch (err) { /* storage full or blocked */ } }

  kpis(cfg, D) {
    const src = D.periods || D.rows; const sum = (k) => src.reduce((a, r) => a + (r[k] || 0), 0);
    const up = src.filter((r) => r.pct > 0).length; const dn = src.filter((r) => r.pct < 0).length;
    const pr = src.filter((r) => r.pct != null); const best = pr.slice().sort((a, b) => b.pct - a.pct)[0]; const worst = pr.slice().sort((a, b) => a.pct - b.pct)[0]; const net = sum('netCash');
    return [
      { label: D.periods ? 'Periods' : 'Symbols', value: String(src.length), sub: up + ' up · ' + dn + ' down', ink: 'var(--ink)' },
      { label: 'Turnover (SAR)', value: this.short(sum('tov')), sub: 'Volume ' + this.short(sum('vol')).replace('.00', ''), ink: 'var(--ink)' },
      { label: 'Net cash flow (SAR)', value: this.short(net), sub: net < 0 ? 'Net outflow' : 'Net inflow', ink: net < 0 ? 'var(--dn)' : 'var(--up)' },
      { label: 'Best', value: best ? (best.pct >= 0 ? '+' : '') + best.pct.toFixed(2) + '%' : '—', sub: best ? best.name : '', ink: 'var(--up)' },
      { label: 'Worst', value: worst ? worst.pct.toFixed(2) + '%' : '—', sub: worst ? worst.name : '', ink: 'var(--dn)' }
    ];
  }

  chartTitle(b) { const cd = this.colDefs(); const c = cd.find((x) => x[0] === b.metric); return (b.chart === 'line' ? '% performance over the range' : (b.chart === 'sector' ? 'By sector · ' : 'By symbol · ') + (c ? c[1] : b.metric)); }
  imageSrc(b, cfg, D, P) { if (b.src === 'app') { return this.appImage(b, cfg, D, P); } if (b.src === 'file') { return b.data || ''; } return b.url || ''; }

  // ======================= RENDER =======================
  // ---------- Language: English / Arabic (RTL). Shared by every board; the choice is kept in localStorage 'sts.lang'. ----------
  __i18nBoot() {
    const me = this;
    const DICT = {"% Change": "نسبة التغير", "% Chg": "نسبة التغير", "Activity": "النشاط", "ALBILAD": "البلاد", "ALINMA": "الإنماء", "All": "الكل", "ALL": "الكل", "All sectors": "جميع القطاعات", "ALRAJHI": "الراجحي", "AMLAK": "أملاك", "ASTRA INDUSTRIAL": "أسترا الصناعية", "Banks": "البنوك", "BAWAN": "بوان", "Bid": "الطلب", "BID": "الطلب", "BID ·": "الطلب ·", "BJAZ": "الجزيرة", "BRIGHT": "فاتح", "Cash flow": "التدفق النقدي", "Change": "التغير", "Chg": "التغير", "Close": "إغلاق", "CLOSE": "الإغلاق", "COLUMNS": "الأعمدة", "Columns…": "الأعمدة…", "COPY": "نسخ", "Copy": "نسخ", "DARK": "داكن", "DATA {0}-Oct-{1}": "البيانات {0}-أكتوبر-{1}", "DATA {0}-Oct-{1} {2}": "البيانات {0}-أكتوبر-{1} {2}", "DATA {0}-Oct-{1} · {2}": "البيانات {0}-أكتوبر-{1} · {2}", "Day": "يوم", "Excel workbook": "مصنف Excel", "EXPORT": "تصدير", "High": "الأعلى", "HIGH": "الأعلى", "Index": "المؤشر", "Language": "اللغة", "Last": "آخر سعر", "LAST": "آخر سعر", "LIVE": "مباشر", "Low": "الأدنى", "LOW": "الأدنى", "MAADEN": "معادن", "Main Market": "السوق الرئيسية", "Market": "السوق", "Market Watch": "مراقبة السوق", "Materials": "المواد الأساسية", "MEPCO": "ميبكو", "My Watch": "قائمتي", "My Watch · {0}": "قائمتي · {0}", "Name": "الاسم", "NEW": "جديد", "Offer": "العرض", "Offline AI": "ذكاء اصطناعي دون اتصال", "OPEN": "الافتتاح", "Open": "الافتتاح", "Order book": "سجل الأوامر", "Prev": "السابق", "PREV": "السابق", "Prev. close": "الإغلاق السابق", "Price": "السعر", "Print": "طباعة", "QTY": "الكمية", "Qty": "الكمية", "RANGE": "النطاق", "RANGE %": "% النطاق", "Range %": "% النطاق", "Session": "الجلسة", "SNB": "الأهلي", "Spread %": "% الفارق", "Sym": "الرمز", "Symbol": "الرمز", "TADAWUL GROUP": "مجموعة تداول", "TAKWEEN": "تكوين", "TIME": "الوقت", "Time": "الوقت", "Trades": "الصفقات", "Trading": "التداول", "TURNOVER": "القيمة", "Turnover": "القيمة", "VIEW": "العرض", "VOL": "الكمية", "VOLUME": "الكمية", "Volume": "الكمية", "WATCH": "المراقبة", "YTD": "منذ بداية العام", "YTD%": "% منذ بداية العام", "{0} AM": "{0} ص", "{0} days": "{0} يوم", "{0} days · {1} min": "{0} يوم · {1} دقيقة", "{0} month": "{0} شهر", "{0} months": "{0} أشهر", "{0} rows": "{0} صف", "{0} SNB · {1} ({2})": "{0} الأهلي · {1} ({2})", "{0} week": "{0} أسبوع", "{0} year": "{0} سنة", "{0} · PREVIEW": "{0} · معاينة", "Banks {0}": "البنوك {0}", "CASH": "النقد", "Cash": "النقد", "Cash map %": "خريطة السيولة %", "LAST ▼": "آخر سعر ▼", "MARKET WATCH": "مراقبة السوق", "Net cash flow (SAR)": "صافي التدفق النقدي (ريال)", "NOW": "الآن", "Offline assistant": "المساعد دون اتصال", "QTY ▼": "الكمية ▼", "Top {0} holdings": "أكبر {0} أسهم", "{0} of {1}": "{0} من {1}", "{0} SAR": "{0} ريال", "{0} sectors": "{0} قطاعات", "{0} sh · {1} SAR · {2}": "{0} سهم · {1} ريال · {2}", "{0} weight": "وزن {0}", "✦ Offline AI": "✦ ذكاء اصطناعي دون اتصال", "Other": "أخرى", "Snapshot": "لقطة", "{0} of {1} symbols": "{0} من {1} رمز", "+ Compare": "+ مقارنة", "Candles": "شموع", "Chart": "الرسم البياني", "DATA": "البيانات", "EMA {0} close": "EMA {0} الإغلاق", "HIST": "المدرج", "Line": "خط", "Range": "النطاق", "yes": "نعم", "{0} close": "إغلاق {0}", "Heat map": "الخريطة الحرارية", "type": "اكتب", "bars": "شموع", "Columns": "الأعمدة", "Comment": "تعليق", "Compare": "مقارنة", "daily": "يومي", "Note": "ملاحظة", "running": "قيد التشغيل", "session": "الجلسة", "Text": "نص", "Volatility": "التذبذب", "+ New ▾": "+ جديد ▾", "Delete": "حذف", "Duplicate": "تكرار", "IND": "مؤشر", "Line {0}": "الخط {0}", "Logic ▾": "المنطق ▾", "Math ▾": "رياضيات ▾", "now {0}": "الآن {0}", "Number": "رقم", "off": "متوقف", "PREVIEW": "معاينة", "Price ▾": "السعر ▾", "Save": "حفظ", "Saved": "تم الحفظ", "Search": "بحث", "TEMPLATES": "القوالب", "TO": "إلى", "Value": "القيمة", "{0} bar": "{0} شمعة", "{0} bars": "{0} شموع", "{0} trade · {1}": "{0} صفقة · {1}", "— Price —": "— السعر —", "— Value —": "— القيمة —", "✦ AI": "✦ ذكاء اصطناعي", "✦ Format": "✦ تنسيق", "⭱ Export": "⭱ تصدير", "/ month": "/ شهرياً", "/ year": "/ سنوياً", "AGE": "العمر", "CHANGE": "تغيير", "for": "مقابل", "Monthly": "شهري", "Portfolio": "المحفظة", "Real-time": "فوري", "REVIEW": "مراجعة", "SAVE {0}": "وفّر {0}", "{0}–{1} kg": "{0}–{1} كجم", "% performance over the range": "نسبة الأداء خلال النطاق", "+ Chart": "+ رسم بياني", "+ Image": "+ صورة", "+ KPI summary": "+ ملخص المؤشرات", "+ NEW REPORT": "+ تقرير جديد", "+ Table": "+ جدول", "+ Text": "+ نص", "+ ✦ AI": "+ ✦ ذكاء اصطناعي", "A report needs at least one block": "يجب أن يحتوي التقرير على عنصر واحد على الأقل", "AI commentary": "تعليق الذكاء الاصطناعي", "ALL AVAILABLE": "كل المتاح", "ASK": "العرض", "Al Rajhi daily candles for {0} months with turnover": "شموع الراجحي اليومية لمدة {0} أشهر مع القيمة", "Al Rajhi daily history · {0} months": "السجل اليومي للراجحي · {0} أشهر", "App ·": "التطبيق ·", "Apr": "أبريل", "Aug": "أغسطس", "Avg daily volume": "متوسط الكمية اليومية", "Banks with net cash outflow from {0} to {1}, top {2}, chart and AI summary": "البنوك ذات صافي تدفق نقدي خارج من {0} إلى {1}، أعلى {2}، مع رسم بياني وملخص بالذكاء الاصطناعي", "Banks with net cash outflow from {0} to {1}…": "البنوك ذات صافي تدفق نقدي خارج من {0} إلى {1}…", "Banks · {0} month performance": "البنوك · أداء {0} شهر", "Bar · by sector": "أعمدة · حسب القطاع", "Bar · by symbol": "أعمدة · حسب الرمز", "Best": "الأفضل", "Best period:": "أفضل فترة:", "Bid qty": "كمية الطلب", "By sector ·": "حسب القطاع ·", "By sector,": "حسب القطاع،", "By symbol ·": "حسب الرمز ·", "CHOOSE IMAGE…": "اختر صورة…", "CLEAR": "مسح", "Candle chart": "رسم الشموع", "Capital goods": "السلع الرأسمالية", "Caption": "تعليق الصورة", "Cash in turnover": "قيمة السيولة الداخلة", "Cash in volume": "كمية السيولة الداخلة", "Cash out turnover": "قيمة السيولة الخارجة", "Choose an image file (PNG, JPG, SVG, GIF)": "اختر ملف صورة (PNG, JPG, SVG, GIF)", "Choose an image file in the block settings": "اختر ملف صورة من إعدادات العنصر", "Claude · writing…": "Claude · جارٍ الكتابة…", "Click ✦ WRITE COMMENTARY in the block settings to generate a commentary on this report.": "انقر ✦ اكتب التعليق في إعدادات العنصر لإنشاء تعليق على هذا التقرير.", "Commentary text": "نص التعليق", "Commentary written by the offline assistant": "تعليق كتبه المساعد دون اتصال", "Consumer durables": "السلع الاستهلاكية المعمرة", "Copy table to clipboard": "نسخ الجدول إلى الحافظة", "Custom": "مخصص", "DUPLICATE": "تكرار", "Daily": "يومي", "Daily candles": "شموع يومية", "Daily {0}": "يومي {0}", "Data table": "جدول البيانات", "Date": "التاريخ", "Dec": "ديسمبر", "Delete report": "حذف التقرير", "Deleted “": "تم حذف “", "Describe a report in your own words": "صِف التقرير بكلماتك", "Describe the report": "صِف التقرير", "Describe the report you want first": "صِف التقرير الذي تريده أولاً", "SMART TICKER · REPORT": "SMART TICKER · تقرير", "Drawn from the report's own data, so it updates with the report.": "مستمد من بيانات التقرير نفسه، لذا يتحدث مع التقرير.", "Duplicated": "تم التكرار", "EXPORT ▾": "تصدير ▾", "Empty text note — type it in the block settings.": "ملاحظة نصية فارغة — اكتبها في إعدادات العنصر.", "Excel .xlsx · live RTD formulas": "Excel .xlsx · معادلات RTD مباشرة", "Excel .xlsx · values": "Excel .xlsx · قيم", "External URL": "رابط خارجي", "Feb": "فبراير", "Field": "الحقل", "Filter column": "عمود التصفية", "Filter value": "قيمة التصفية", "Financial services": "الخدمات المالية", "From": "من", "From date": "من تاريخ", "From the app": "من التطبيق", "From time": "من وقت", "Generated": "تم الإنشاء", "Generated by the offline assistant from the numbers in this report. Not investment advice.": "أنشأه المساعد دون اتصال من أرقام هذا التقرير. ليس نصيحة استثمارية.", "HISTORICAL": "تاريخي", "HISTORY": "السجل التاريخي", "HTML report · images embedded": "تقرير HTML · الصور مضمّنة", "Heat map at the snapshot time": "الخريطة الحرارية وقت اللقطة", "Heat map snapshot": "لقطة الخريطة الحرارية", "Historical": "تاريخي", "Historical reports only": "التقارير التاريخية فقط", "Hourly": "كل ساعة", "Identity": "الهوية", "Image": "صورة", "Image URL": "رابط الصورة", "Image is larger than {0} MB — choose a smaller one": "حجم الصورة أكبر من {0} ميغابايت — اختر صورة أصغر", "Image loaded ·": "تم تحميل الصورة ·", "Image loaded · {0} KB": "تم تحميل الصورة · {0} كيلوبايت", "In the selected time range,": "في النطاق الزمني المحدد،", "Info": "معلومات", "Interval": "الفاصل", "JSON · data + report definition": "JSON · البيانات + تعريف التقرير", "Jan": "يناير", "Jul": "يوليو", "Jun": "يونيو", "KPI summary": "ملخص المؤشرات", "LIVE ●": "مباشر ●", "LIVE ● {0}": "مباشر ● {0}", "Last / Close": "آخر سعر / الإغلاق", "Last {0} min": "آخر {0} دقيقة", "Last {0} min · {1} cols": "آخر {0} دقيقة · {1} أعمدة", "Last {0} minutes movers": "الأكثر تحركاً في آخر {0} دقيقة", "Line · % over time": "خطي · النسبة عبر الزمن", "Live": "مباشر", "Live cells": "خلايا مباشرة", "Live · {0} s": "مباشر · {0} ث", "MY REPORTS": "تقاريري", "Main Market (all)": "السوق الرئيسية (الكل)", "Mar": "مارس", "Market heat map": "الخريطة الحرارية للسوق", "Market heat map · size = turnover, colour = % change": "الخريطة الحرارية للسوق · الحجم = القيمة، اللون = نسبة التغير", "Market session summary": "ملخص جلسة السوق", "Max drawdown %": "أقصى تراجع %", "May": "مايو", "Metric": "المقياس", "Mode": "الوضع", "Month": "الشهر", "Move block down": "نقل العنصر للأسفل", "Move block up": "نقل العنصر للأعلى", "Move down": "تحريك لأسفل", "Move up": "تحريك لأعلى", "My Watch weekly performance year to date with volatility and a line chart": "الأداء الأسبوعي لقائمتي منذ بداية العام مع التذبذب ورسم بياني خطي", "My Watch · year to date (weekly)": "قائمتي · منذ بداية العام (أسبوعي)", "Net cash flow": "صافي التدفق النقدي", "Net cash flow over the range was": "بلغ صافي التدفق النقدي خلال النطاق", "Net cash flow was": "بلغ صافي التدفق النقدي", "Net inflow": "صافي التدفق الداخل", "Net outflow": "صافي التدفق الخارج", "New report": "تقرير جديد", "No file chosen": "لم يتم اختيار ملف", "No filter": "بدون تصفية", "No symbols match the filters, so there is nothing to comment on.": "لا توجد رموز مطابقة للتصفية، لذا لا يوجد ما يُعلَّق عليه.", "Not stored historically": "غير محفوظ تاريخياً", "Not written yet": "لم يُكتب بعد", "Nothing saved yet — open a template or build one, then SAVE.": "لا يوجد شيء محفوظ بعد — افتح قالباً أو أنشئ تقريراً، ثم احفظ.", "Nov": "نوفمبر", "Oct": "أكتوبر", "Oct-{0}": "أكتوبر-{0}", "Off": "إيقاف", "Offer qty": "كمية العرض", "Offline assistant (Claude unavailable)": "المساعد دون اتصال (Claude غير متاح)", "One row per symbol": "صف واحد لكل رمز", "One symbol · row per period": "رمز واحد · صف لكل فترة", "Only rows where": "فقط الصفوف التي", "Open the Market Watch board on the canvas": "افتح لوحة مراقبة السوق على مساحة العمل", "Opening hour cash flow": "التدفق النقدي في ساعة الافتتاح", "Over the period,": "خلال الفترة،", "PAUSED": "متوقف مؤقتاً", "PDF · print / save as PDF": "PDF · طباعة / حفظ بصيغة PDF", "Period": "الفترة", "Periods": "الفترات", "Portfolio holdings": "الأسهم المملوكة في المحفظة", "Portfolio holdings · weekly": "الأسهم المملوكة في المحفظة · أسبوعي", "Print dialog opened — choose Save as PDF": "تم فتح نافذة الطباعة — اختر الحفظ بصيغة PDF", "Prototype feed: replays the real TDWL Main Market snapshot of {0}-Oct-{1} {2} and simulates ticks after it.": "بيانات النموذج الأولي: تعيد تشغيل لقطة السوق الرئيسية الفعلية في TDWL بتاريخ {0}-أكتوبر-{1} {2} وتحاكي التحديثات بعدها.", "REAL-TIME": "لحظي", "REPORT LIST": "قائمة التقارير", "REPORTS · BUILD YOUR REPORT": "التقارير · أنشئ تقريرك", "Range:": "النطاق:", "Refresh": "تحديث", "Remove block": "إزالة العنصر", "Remove column": "إزالة العمود", "Report": "تقرير", "Report built by": "تقرير أنشأه", "Report name": "اسم التقرير", "Report refreshed": "تم تحديث التقرير", "Reports": "التقارير", "Rows": "الصفوف", "SAMPLE history: synthetic daily bars that end at the real {0}-Oct-{1} values; replace with the DirectFN history service.": "سجل تجريبي: أعمدة يومية افتراضية تنتهي عند القيم الفعلية بتاريخ {0}-أكتوبر-{1}؛ استبدلها بخدمة السجل التاريخي من DirectFN.", "SAVE TO MY REPORTS": "حفظ في تقاريري", "SNAPSHOT": "لقطة", "SNAPSHOT {0}": "لقطة {0}", "STATIC": "ثابت", "Saved live Excel report (RTD formulas + snapshot)": "تم حفظ تقرير Excel مباشر (معادلات RTD + لقطة)", "Saved “": "تم حفظ “", "Schedule saved with the report · runs need the Smart Ticker server (prototype)": "تم حفظ الجدولة مع التقرير · يتطلب التشغيل خادم Smart Ticker (نموذج أولي)", "Search reports": "بحث في التقارير", "Sector": "القطاع", "Sector % change": "نسبة تغير القطاع", "Sector performance": "أداء القطاعات", "Sep": "سبتمبر", "Sep-{0}": "سبتمبر-{0}", "Session · {0} cols": "الجلسة · {0} أعمدة", "Sort by": "ترتيب حسب", "Source": "المصدر", "Static": "ثابت", "Static snapshot": "لقطة ثابتة", "Static snapshot: values are frozen at the time shown in the header.": "لقطة ثابتة: القيم مثبتة عند الوقت الظاهر في الترويسة.", "Statistics": "الإحصاءات", "Strongest:": "الأقوى:", "Symbols": "الرموز", "Symbols, turnover, net cash flow, best and worst of the rows in the report.": "الرموز والقيمة وصافي التدفق النقدي والأفضل والأسوأ من صفوف التقرير.", "TAKE SNAPSHOT NOW": "التقط لقطة الآن", "Table": "جدول", "Text note": "ملاحظة نصية", "The commentary appears here — you can edit it": "يظهر التعليق هنا — يمكنك تعديله", "The table uses the selected columns, sort and top N.": "يستخدم الجدول الأعمدة المحددة والترتيب وأعلى N.", "Thu {0}": "الخميس {0}", "Time range · today's session ({0} – {1})": "النطاق الزمني · جلسة اليوم ({0} – {1})", "To": "إلى", "To date": "إلى تاريخ", "To time": "إلى وقت", "Top N rows": "أعلى N صفوف", "Trading days": "أيام التداول", "Turnover (SAR)": "القيمة (ريال)", "Type a note for the report": "اكتب ملاحظة للتقرير", "Untitled report": "تقرير بدون عنوان", "Upload file": "رفع ملف", "Uploaded file": "الملف المرفوع", "Value ≥ {0}": "القيمة ≥ {0}", "Volatility % (daily)": "التذبذب % (يومي)", "Volume {0}": "الكمية {0}", "Weekly": "أسبوعي", "Worst": "الأسوأ", "e.g. Banks with net outflow between {0} and {1}, top {2}, with a chart and AI summary": "مثال: البنوك ذات صافي تدفق خارج بين {0} و{1}، أعلى {2}، مع رسم بياني وملخص بالذكاء الاصطناعي", "more buying than selling": "الشراء أكثر من البيع", "more selling than buying at the offer": "البيع أكثر من الشراء عند العرض", "real-time": "لحظي", "the offline assistant": "المساعد دون اتصال", "{0} selected": "{0} محدد", "{0} up · {1} down": "{0} مرتفع · {1} منخفض", "{0} · ALBILAD": "{0} · البلاد", "{0} · ALINMA": "{0} · الإنماء", "{0} · ALRAJHI": "{0} · الراجحي", "{0} · COLUMNS": "{0} · الأعمدة", "{0} · DATA & TIME RANGE": "{0} · البيانات والنطاق الزمني", "{0} · MAADEN": "{0} · معادن", "{0} · REPORT LAYOUT": "{0} · تخطيط التقرير", "{0} · SCHEDULE": "{0} · الجدولة", "{0} · SNB": "{0} · الأهلي", "{0} · TADAWUL GROUP": "{0} · مجموعة تداول", "{0} · daily · {1} cols": "{0} · يومي · {1} أعمدة", "{0}-Apr-{1} → {2}-Oct-{3} · daily": "{0}-أبريل-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Aug-{1}": "{0}-أغسطس-{1}", "{0}-Jan-{1} → {2}-Oct-{3} · daily": "{0}-يناير-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Jan-{1} → {2}-Oct-{3} · weekly": "{0}-يناير-{1} → {2}-أكتوبر-{3} · أسبوعي", "{0}-Jul-{1}": "{0}-يوليو-{1}", "{0}-Jul-{1} → {2}-Oct-{3} · daily": "{0}-يوليو-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Oct-{1}": "{0}-أكتوبر-{1}", "{0}-Oct-{1} ·": "{0}-أكتوبر-{1} ·", "{0}-Oct-{1} · {2} – {3}": "{0}-أكتوبر-{1} · {2} – {3}", "{0}-Oct-{1} · {2} – {3} · static snapshot": "{0}-أكتوبر-{1} · {2} – {3} · لقطة ثابتة", "{0}-Oct-{1} → {2}-Oct-{3} · daily": "{0}-أكتوبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Sep-{1}": "{0}-سبتمبر-{1}", "{0}-Sep-{1} → {2}-Oct-{3} · daily": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Sep-{1} → {2}-Oct-{3} · monthly": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · شهري", "{0}-Sep-{1} → {2}-Oct-{3} · weekly": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · أسبوعي", "{0}–{1} · {2} cols": "{0}–{1} · {2} أعمدة", "↻ REFRESH": "↻ تحديث", "▲ ASC": "▲ تصاعدي", "▼ DESC": "▼ تنازلي", "● unsaved changes": "● تغييرات غير محفوظة", "✦ AI COMMENTARY": "✦ تعليق الذكاء الاصطناعي", "✦ AI commentary": "✦ تعليق الذكاء الاصطناعي", "✦ BUILD": "✦ إنشاء", "✦ BUILD A REPORT WITH AI": "✦ أنشئ تقريراً بالذكاء الاصطناعي", "✦ Claude connected": "✦ Claude متصل", "✦ WRITE COMMENTARY": "✦ اكتب التعليق", "✦ WRITE WITH CLAUDE": "✦ اكتب باستخدام Claude", "❚❚ PAUSE": "❚❚ إيقاف مؤقت", "+ NEW": "+ جديد", "Chg %": "نسبة التغير", "Copied": "تم النسخ", "Copy table": "نسخ الجدول", "Net cash Σ": "صافي السيولة Σ", "Net cash Σ({0})": "صافي السيولة Σ({0})", "RSI({0}) between {1} and {2}": "RSI({0}) بين {1} و {2}", "Remove": "إزالة", "Request:": "الطلب:", "a value": "قيمة", "sig": "إشارة", "vs {0}": "مقابل {0}", "{0} HI": "{0} الأعلى", "{0} LO": "{0} الأدنى", "{0} min": "{0} دقيقة", "All sectors · {0}": "جميع القطاعات · {0}", "All · {0}": "الكل · {0}", "Banks · {0}": "البنوك · {0}", "Cell": "خلية", "Columns:": "الأعمدة:", "Index · {0}": "المؤشر · {0}", "List": "القائمة", "Materials · {0}": "المواد الأساسية · {0}", "NET": "الصافي", "Saving files is blocked here": "حفظ الملفات غير مسموح هنا", "TASI sector": "قطاع TASI", "columns ·": "أعمدة ·", "shown": "معروض", "symbols": "رموز", "{0} symbols": "{0} رمز", "⁦NET⁩": "⁦الصافي⁩", "⁦shown⁩": "⁦معروضة⁩", "⁦{0} symbols⁩": "⁦{0} رمز⁩", "AI ≥ {0}": "ذكاء اصطناعي ≥ {0}", "Cash {0} SAR": "النقد {0} ريال", "Export": "تصدير", "Max drawdown": "أقصى تراجع", "Save →": "حفظ ←", "TDWL · {0}-Oct-{1} {2}": "TDWL · {0}-أكتوبر-{1} {2}", "Total · {0} holdings": "الإجمالي · {0} سهم مملوك", "Views": "طرق العرض", "and": "و", "at": "عند", "of {0} symbols": "من {0} رمز", "then": "ثم", "today −{0}": "اليوم −{0}", "{0} ALINMA · {1} SAR · {2} · P&L {3} · today {4}": "{0} الإنماء · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ALRAJHI · {1} SAR · {2} · P&L {3} · today {4}": "{0} الراجحي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ASTRA INDUSTRIAL · {1} SAR · {2} · P&L {3} · today {4}": "{0} أسترا الصناعية · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} BJAZ · {1} SAR · {2} · P&L {3} · today {4}": "{0} BJAZ · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MAADEN · {1} SAR · {2} · P&L {3} · today {4}": "{0} معادن · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MEPCO · {1} SAR · {2} · P&L {3} · today {4}": "{0} MEPCO · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} SNB · {1} SAR · {2} · P&L {3} · today {4}": "{0} الأهلي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} TADAWUL GROUP · {1} SAR · {2} · P&L {3} · today {4}": "{0} مجموعة تداول · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} mine · {1} templates": "{0} خاصة بي · {1} قالب", "{0} of {1} shown": "عرض {0} من {1}", "{0} · cap {1}": "{0} · الحد الأقصى {1}", "Cash in": "السيولة الداخلة", "Cash map": "خريطة السيولة", "Cash out": "السيولة الخارجة", "Click": "انقر", "IN {0}": "في {0}", "Link to Excel": "ربط مع Excel", "Net cash": "صافي السيولة", "OUT {0}": "خارج {0}", "Spread": "الفارق", "Spread {0} · {1}": "الفارق {0} · {1}", "Vol": "الكمية", "symbols ·": "رمز ·", "{0} s": "{0} ث", "{0} tr": "{0} صفقة", "· loaded": "· تم التحميل", "· now": "· الآن", "· updates": "· تحديثات", "★ My Watch": "★ قائمتي", "File": "ملف", "Trade": "تداول", "RIBL": "الرياض", "NASEEJ": "نسيج", "SHAKER": "شاكر", "ASLAK": "أسلاك", "SHL": "دار التمليك", "BCI": "الكيميائية الأساسية", "EIC": "صناعات كهربائية", "Math": "رياضيات", "Logic": "منطق", "{0} trade": "{0} صفقة", "{0} trades": "{0} صفقات", "{0} cols": "{0} أعمدة", "{0} shown": "{0} معروض", "{0} columns · {1} rules": "{0} أعمدة · {1} قواعد", "BUILD": "إنشاء", "Default": "الافتراضي", "OK": "موافق", "panel": "لوحة", "{0} hidden": "{0} مخفي", "✦ Claude": "✦ Claude", "View": "العرض", "move": "تنقّل", "run": "تنفيذ", "close": "إغلاق", "Spread —": "الفارق —", "Spread {0} · {1}%": "الفارق {0} · {1}%", "Export…": "تصدير…", "Map {0}": "الخريطة {0}", "Me": "حسابي", "Net {0}": "الصافي {0}", "Style": "النمط", "Watch": "المراقبة", "YTD {0}": "منذ بداية العام {0}", "▸ TASI": "▸ تاسي", "· Trades": "· الصفقات", "MARKET": "السوق", "All {0}": "الكل {0}", "Portfolio ✦ AI": "المحفظة ✦ ذكاء اصطناعي", "Auctions": "المزادات", "Pro Chart": "الرسم البياني المتقدم", "Menu map": "خريطة القوائم", "Studies library": "مكتبة المؤشرات", "Formula builder": "منشئ المعادلات", "Profile": "الملف الشخصي", "DirectFN · TDWL design prototype · data from {0}-Oct-{1} screenshots": "DirectFN · نموذج تصميم لتداول · بيانات من لقطات شاشة {0}-أكتوبر-{1}", "Tools": "الأدوات", "Settings": "الإعدادات", "Row menu": "قائمة الصف", "{0} holding shows strong net cash outflow": "سهم واحد ({0}) يُظهر تدفقاً نقدياً خارجاً قوياً", "{0} positions are more than {1} below cost": "{0} مراكز تقل بأكثر من {1} عن التكلفة", "Price set by rule {0}: Smallest surplus among equal volumes": "السعر محدد بالقاعدة {0}: أقل فائض بين الكميات المتساوية", "Price set by rule {0}: Market pressure (surplus all on one side)": "السعر محدد بالقاعدة {0}: ضغط السوق (الفائض كله في جانب واحد)", "Price set by rule {0}: Closest to the reference price": "السعر محدد بالقاعدة {0}: الأقرب إلى السعر المرجعي", "ALL SECTORS": "كل القطاعات", "Inputs & vars": "المدخلات والمتغيرات", "Indicators": "المؤشرات", "Actions": "إجراءات", "{0} order signals": "{0} إشارات أوامر", "fills at the next bar's open": "التنفيذ عند افتتاح الشمعة التالية", "HEAVY INFLOW": "دخول سيولة كبير", "CLOSE AT HIGH": "إغلاق عند الأعلى", "LAST PIVOT STILL FORMING": "آخر قمة/قاع لم يكتمل بعد", "REGULAR FLAT": "تصحيح مسطح منتظم", "FIT {0}": "التطابق {0}", "Albilad MSCI Saudi Growth ETF": "صندوق البلاد إم إس سي آي للنمو السعودي المتداول", "{0} holdings show strong net cash outflow": "{0} أسهم تظهر صافي تدفق نقدي خارج قوي", "{0} position is more than {1} below cost": "مركز {0} أقل من التكلفة بأكثر من {1}", "{0} unchanged vs prev close": "{0} دون تغيير مقابل الإغلاق السابق", "Price set by rule {0}: Highest executable volume": "تم تحديد السعر بالقاعدة {0}: أعلى كمية قابلة للتنفيذ", "Surplus buy {0}": "فائض شراء {0}", "Surplus sell {0}": "فائض بيع {0}", "Quote": "الأسعار", "Analyze": "تحليل", "Help": "المساعدة", "Buy {0} SAR": "شراء {0} ريال", "Sell {0} SAR": "بيع {0} ريال", "Export…  XLSX · CSV · JSON · PDF": "تصدير…  XLSX · CSV · JSON · PDF", "Link to Excel (live)": "ربط مع Excel (مباشر)", "Report list": "قائمة التقارير", "Build your report": "أنشئ تقريرك", "✦ Build a report with AI": "✦ أنشئ تقريراً بالذكاء الاصطناعي", "Open the Smart Ticker · Reports board on the canvas": "افتح لوحة التقارير في Smart Ticker على مساحة التصميم", "Scanner": "الماسح", "Screener": "الماسح", "{0} criteria": "{0} شروط", "{0} added to My Watch": "تمت إضافة {0} إلى قائمتي", "Open the Smart Ticker · Scanner board on the canvas": "افتح لوحة الماسح في Smart Ticker على مساحة التصميم", "last {0} daily bars (SAMPLE history)": "آخر {0} شمعة يومية (سجل تاريخي تجريبي)", "today, {0}-minute bars (prototype feed)": "اليوم، شموع {0} دقيقة (بيانات النموذج الأولي)", "e.g. Banks above the {0}-day SMA with RSI under {1} and net inflow": "مثال: البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "Banks above the {0}-day SMA with RSI under {1} and net inflow": "البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "TOTAL": "الإجمالي", "Description": "الوصف", "Flags": "العلامات", "Cash Out T/O": "قيمة السيولة الخارجة", "{0} of {1} columns shown": "{0} من {1} عمود معروض", "Filter: ALL · {0}": "تصفية: الكل · {0}", "View size": "حجم العرض", "Small view: compact rows and small text": "عرض صغير: صفوف مضغوطة ونص صغير", "Medium view: standard rows and text": "عرض متوسط: صفوف ونص قياسيان", "Large view: tall rows and large text": "عرض كبير: صفوف أطول ونص كبير", "+ ADD ITEM": "+ إضافة عنصر", "+ NEW MENU": "+ قائمة جديدة", "+ SECTION": "+ قسم", "+ SUB-ITEM": "+ عنصر فرعي", "AI market summary": "ملخص السوق بالذكاء الاصطناعي", "ALT KEY LETTER (UNDERLINED)": "حرف مفتاح Alt (المسطّر)", "APPLY {0}": "تطبيق {0}", "Action": "الإجراء", "All markets": "كل الأسواق", "Bright / dark theme": "المظهر الفاتح / الداكن", "Bright theme": "المظهر الفاتح", "Dark theme": "المظهر الداكن", "Built-in trading panel: its contents are fixed.": "لوحة التداول المدمجة: محتواها ثابت.", "Buy order ticket": "تذكرة أمر شراء", "Sell order ticket": "تذكرة أمر بيع", "Cash flow detail quote window": "نافذة عرض أسعار التدفق النقدي", "Clear shortcut": "مسح الاختصار", "Click, then press the keys": "انقر ثم اضغط المفاتيح", "Clicking it opens a clear “not connected yet” notice instead of made-up data. Point it at a working action to make it useful, or hide it.": "عند النقر عليه يظهر تنبيه واضح «غير متصل بعد» بدلاً من بيانات مختلقة. اربطه بإجراء يعمل ليصبح مفيداً، أو أخفِه.", "Close (Esc)": "إغلاق (Esc)", "Close Menu Studio": "إغلاق استوديو القوائم", "Close all windows": "إغلاق كل النوافذ", "DELETE": "حذف", "DELETE MENU": "حذف القائمة", "DELETE SECTION": "حذف القسم", "DISCARD": "تجاهل", "Delete profile": "حذف الملف", "Depth by order window": "نافذة العمق حسب الأوامر", "Depth by price window": "نافذة العمق حسب السعر", "Detail quote window": "نافذة عرض السعر التفصيلي", "Time and Sales window": "نافذة سجل الصفقات", "Describe the menu you want": "صف القائمة التي تريدها", "Describe the menu you want, in English or Arabic… e.g. “Create a Research menu with News, Corporate actions and Scanner”": "صف القائمة التي تريدها بالعربية أو الإنجليزية… مثال: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات والماسح»", "Design your own main menu and sub menus · saved for you on this computer · the menu bar above updates live": "صمّم قائمتك الرئيسية وقوائمك الفرعية · تُحفظ لك على هذا الجهاز · شريط القوائم في الأعلى يتحدث مباشرة", "EXPORT .JSON": "تصدير JSON.", "IMPORT .JSON": "استيراد JSON.", "Edit this menu's name": "تعديل اسم هذه القائمة", "Empty section · drop an item here or add one": "قسم فارغ · أسقط عنصراً هنا أو أضف عنصراً", "Export your menu as a .json file to keep a backup or give it to a colleague. Importing replaces your current menu; Undo brings it back.": "صدّر قائمتك كملف ‎.json‎ للاحتفاظ بنسخة احتياطية أو مشاركتها مع زميل. الاستيراد يستبدل قائمتك الحالية، ويمكن استعادتها بالتراجع.", "Export… XLSX · CSV · JSON · PDF": "تصدير… XLSX · CSV · JSON · PDF", "Focus mode": "وضع التركيز", "Full Smart Ticker menu": "قائمة Smart Ticker الكاملة", "Go back to the Smart Ticker default menu": "العودة إلى القائمة الافتراضية", "Grid view": "عرض الجدول", "HIDE": "إخفاء", "HIDE FROM MENU BAR": "إخفاء من شريط القوائم", "HIDE FROM MY MENU": "إخفاء من قائمتي", "HIDE SECTION": "إخفاء القسم", "SHOW": "إظهار", "SHOW ON MENU BAR": "إظهار في شريط القوائم", "SHOW SECTION": "إظهار القسم", "Heat map view": "عرض الخريطة الحرارية", "Hide everything not connected yet": "إخفاء كل ما هو غير متصل بعد", "Hide from the menu": "إخفاء من القائمة", "Hide from the menu bar": "إخفاء من شريط القوائم", "Show in the menu": "إظهار في القائمة", "Show on the menu bar": "إظهار في شريط القوائم", "Hide or show this section": "إخفاء أو إظهار هذا القسم", "Highlight rules": "قواعد التمييز", "Interface": "الواجهة", "KEYBOARD SHORTCUT": "اختصار لوحة المفاتيح", "Keyboard shortcut": "اختصار لوحة المفاتيح", "Large (L)": "كبير (L)", "Medium (M)": "متوسط (M)", "Small (S)": "صغير (S)", "Live from Excel workbook…": "مباشر من ملف Excel…", "MENU": "قائمة", "MENU BAR": "شريط القوائم", "MENU ITEM": "عنصر قائمة", "MENU · BUILT-IN TRADING PANEL": "قائمة · لوحة التداول المدمجة", "MY MENU PROFILES": "ملفات قوائمي", "Market Watch columns": "أعمدة مراقبة السوق", "Market Watch layouts": "تخطيطات مراقبة السوق", "Market Watch look & space": "مظهر ومساحة مراقبة السوق", "Market, Trade, Quote, Tools and Settings with working items": "السوق والتداول والأسعار والأدوات والإعدادات مع العناصر العاملة فقط", "Menu Studio": "استوديو القوائم", "Menu Studio…": "استوديو القوائم…", "Menu Studio: design your own menus (Ctrl+Shift+M)": "استوديو القوائم: صمّم قوائمك بنفسك (Ctrl+Shift+M)", "Menu reset to the Smart Ticker default": "أُعيدت القائمة إلى الوضع الافتراضي", "Minimal": "مختصرة", "Move left": "تحريك لليسار", "Move right": "تحريك لليمين", "Move section down": "تحريك القسم لأسفل", "Move section up": "تحريك القسم لأعلى", "NAME · ARABIC": "الاسم · بالعربية", "NAME · ENGLISH": "الاسم · بالإنجليزية", "NOT CONNECTED YET": "غير متصل بعد", "Name in Arabic": "الاسم بالعربية", "Name in English": "الاسم بالإنجليزية", "New menu": "قائمة جديدة", "New section": "قسم جديد", "New item": "عنصر جديد", "New sub item": "عنصر فرعي جديد", "No saved profiles yet. Save your current menu to switch between set-ups in one click.": "لا توجد ملفات محفوظة بعد. احفظ قائمتك الحالية لتتنقل بين الإعدادات بنقرة واحدة.", "Not connected yet": "غير متصل بعد", "Open a web link": "فتح رابط ويب", "PRESS KEYS…": "اضغط المفاتيح…", "PROFILES & TEMPLATES": "الملفات والقوالب", "PROPOSAL · Offline assistant": "المقترح · المساعد دون اتصال", "PROPOSAL": "المقترح", "Profile name": "اسم الملف", "Profile name, e.g. Morning session": "اسم الملف، مثل: جلسة الصباح", "Put it in the sub-menu of the item above": "ضعه في القائمة الفرعية للعنصر الذي فوقه", "SECTION": "قسم", "SHARE OR BACK UP": "مشاركة أو نسخ احتياطي", "START FROM A TEMPLATE": "ابدأ من قالب", "Show My Watch": "عرض قائمتي", "Show all symbols": "عرض كل الرموز", "Switch English / Arabic": "التبديل بين الإنجليزية والعربية", "Switch bright / dark theme": "التبديل بين المظهر الفاتح والداكن", "THINKING…": "جارٍ التفكير…", "Take it out of the sub-menu": "إخراجه من القائمة الفرعية", "This function is not connected to a data source in this version of Smart Ticker, so nothing is shown rather than made-up numbers. It will work once its DirectFN feed is linked. You can hide it, or point the menu item at something that works, in Menu Studio.": "هذه الوظيفة غير مربوطة بمصدر بيانات في هذا الإصدار من Smart Ticker، لذلك لا يُعرض شيء بدلاً من أرقام مختلقة. ستعمل عند ربط خدمة بيانات DirectFN الخاصة بها. يمكنك إخفاؤها، أو ربط عنصر القائمة بوظيفة تعمل، من استوديو القوائم.", "This is the built-in trading panel (BUY / SELL, account figures, live/paper mode and {0}+ order functions). You can rename it, give it an Alt letter, move it on the menu bar or hide it. Its contents stay fixed so order entry always works the same way.": "هذه لوحة التداول المدمجة (شراء / بيع، أرقام الحساب، الوضع الحقيقي/التجريبي وأكثر من {0} وظيفة للأوامر). يمكنك إعادة تسميتها أو تحديد حرف Alt لها أو نقلها في شريط القوائم أو إخفاؤها. يبقى محتواها ثابتاً لتعمل عملية إدخال الأوامر دائماً بالطريقة نفسها.", "Theoretical auctions": "المزادات النظرية", "Trading layout (restore windows)": "تخطيط التداول (استعادة النوافذ)", "Try it": "جرّبه", "View size L": "حجم العرض L", "View size M": "حجم العرض M", "View size S": "حجم العرض S", "WHAT IT DOES": "ماذا يفعل", "WORKING": "يعمل", "Working": "يعمل", "Watch lists": "قوائم المراقبة", "Working only": "العاملة فقط", "click a row to edit · drag rows between sections and onto menus at the left": "انقر على سطر لتعديله · اسحب الأسطر بين الأقسام أو إلى القوائم في الجانب", "drag to reorder": "اسحب لإعادة الترتيب", "e.g. Ctrl+Shift+S": "مثال: Ctrl+Shift+S", "{0} change applied to your menu": "تم تطبيق {0} تغيير على قائمتك", "{0} menu items are marked “not connected” · they show a ○ in the menus.": "{0} عنصراً معلّمة «غير متصل» · تظهر بعلامة ○ في القوائم.", "{0} menus · {1} items · {2} working · {3} not connected": "{0} قوائم · {1} عنصر · {2} يعمل · {3} غير متصل", "← OUT OF SUB-MENU": "← خارج القائمة الفرعية", "→ INTO SUB-MENU": "→ إلى قائمة فرعية", "↶ UNDO": "↶ تراجع", "↷ REDO": "↷ إعادة", "⌨ RECORD": "⌨ تسجيل", "▶ TRY IT": "▶ جرّبه", "○ NOT CONNECTED": "○ غير متصل", "○ NOT CONNECTED YET": "○ غير متصل بعد", "● WORKING": "● يعمل", "✎ MENU STUDIO": "✎ استوديو القوائم", "✎ OPEN MENU STUDIO": "✎ فتح استوديو القوائم", "✦ AI MENU BUILDER": "✦ منشئ القوائم بالذكاء الاصطناعي", "RESET TO DEFAULT": "إعادة الضبط إلى الافتراضي", "SAVE CURRENT": "حفظ الحالي", "APPLY": "تطبيق", "Account": "الحساب", "Orders": "الأوامر", "Order list": "قائمة الأوامر", "Executed trades": "الصفقات المنفذة", "Buying power": "القوة الشرائية", "Workspace {0}": "مساحة العمل {0}", "Hidden from your menu · Menu Studio can show it again": "أُخفي من قائمتك · يمكن إظهاره من استوديو القوائم", "Right-click menu": "قائمة الزر الأيمن", "Deleted · Undo is in Menu Studio (Ctrl+Z there)": "تم الحذف · التراجع متاح في استوديو القوائم", "Menu layout imported": "تم استيراد تخطيط القوائم", "That file is not a Smart Ticker menu layout": "هذا الملف ليس تخطيط قوائم لـ Smart Ticker", "This item has no web link yet. Add one in Menu Studio.": "لا يوجد رابط لهذا العنصر بعد. أضفه من استوديو القوائم.", "WEB LINK": "رابط الويب", "Web link": "رابط ويب", "Menu Studio · design your own menus": "استوديو القوائم", "Screens": "الشاشات", "Windows": "النوافذ", "Markets": "الأسواق", "Excel & export": "Excel والتصدير", "Display": "العرض", "Not connected": "غير متصل", "Customize Market Watch": "تخصيص مراقبة السوق", "Ask PRO AI": "اسأل PRO AI", "The offline assistant did not understand that. Try: “Create a Research menu with News, Corporate actions and Scanner”, “Hide everything not connected”, “Move Reports to Market”, “Give Scanner the shortcut Ctrl+Shift+S”, “Put Tools first”.": "لم يفهم المساعد دون اتصال الطلب. جرّب: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات»، «Hide everything not connected»، «Move Reports to Market»، «Give Scanner the shortcut Ctrl+Shift+S»، «Put Tools first». (يفهم Claude أي صياغة عند توفره.)", "Theme": "المظهر", "Row density": "كثافة الصفوف", "Research": "الأبحاث", "Panel hidden": "تم إخفاء اللوحة", "Panels menu brings it back": "يمكن إعادتها من قائمة اللوحات", "View saved": "تم حفظ العرض", "Layout reset": "تمت إعادة ضبط التخطيط", "My view": "عرضي", "Focus panel": "إبراز اللوحة", "Show panel": "إظهار اللوحة", "Hide panel": "إخفاء اللوحة", "Holdings exported · STS_portfolio_holdings.csv": "تم تصدير الأسهم المملوكة · STS_portfolio_holdings.csv", "Download blocked in this view": "التنزيل محظور في هذا العرض", "commands": "أوامر", "{0} commands": "{0} أمر", "done": "منجز", "{0} / {1} done": "{0} / {1} منجز", "Values in SAR · drag panel headers to arrange ·": "القيم بالريال · اسحب عناوين اللوحات لترتيبها ·", "for every command": "لكل الأوامر", "Technical indicators": "المؤشرات الفنية", "ƒx formulas": "معادلات ƒx", "daily bars, SAMPLE history ending {0}-Oct-{1}": "شموع يومية، بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "1-minute bars, prototype feed": "شموع دقيقة، بيانات النموذج الأولي", "Write once in PRO Script or build visually": "اكتب مرة واحدة بلغة PRO Script أو ابنِ مرئياً", "live preview and backtest on {0}": "معاينة مباشرة واختبار تاريخي على {0}", "translate to {0} platforms": "ترجمة إلى {0} منصات", "Demo portfolio {0}-{1}": "محفظة تجريبية {0}-{1}", "prices TDWL {0}-Oct-{1} {2}": "أسعار تداول {0}-أكتوبر-{1} {2}", "quantities and costs are demo values": "الكميات والتكاليف قيم تجريبية", "Runs on {0}": "يعمل على {0}", "TDWL as you type": "تداول أثناء الكتابة", "Daily bars": "شموع يومية", "SAMPLE history ending {0}-Oct-{1}": "بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "Stress test ALRAJHI −{0}%": "اختبار ضغط الراجحي −{0}%", "Stress test BJAZ −{0}%": "اختبار ضغط الجزيرة −{0}%", "Stress test SNB −{0}%": "اختبار ضغط الأهلي −{0}%", "Stress test MAADEN −{0}%": "اختبار ضغط معادن −{0}%", "Stress test ALINMA −{0}%": "اختبار ضغط الإنماء −{0}%", "Stress test TADAWUL GROUP −{0}%": "اختبار ضغط مجموعة تداول −{0}%", "Stress test ASTRA INDUSTRIAL −{0}%": "اختبار ضغط أسترا الصناعية −{0}%", "Stress test MEPCO −{0}%": "اختبار ضغط ميبكو −{0}%", "✦ Ask PRO AI about": "✦ اسأل PRO AI عن", "Market Time & Sales": "سجل صفقات السوق", "US Market": "السوق الأمريكية", "{0} bought at the offer · {1} sold at the bid": "{0} شراء عند العرض · {1} بيع عند الطلب", "{0} advancing · {1} declining": "{0} مرتفعة · {1} منخفضة", "Advancing, declining and unchanged symbols": "الرموز المرتفعة والمنخفضة والثابتة", "Breadth": "اتساع السوق", "Breadth (advancing / declining)": "اتساع السوق (مرتفعة / منخفضة)", "Cards": "بطاقات", "Cards (clear, two lines)": "بطاقات (واضحة، سطران)", "Cash flow (net cash, cash map)": "التدفق النقدي (صافي السيولة، خريطة السيولة)", "Cash map = value bought at the offer as % of turnover · net cash = cash in minus cash out, as % of turnover": "خريطة السيولة = قيمة الشراء عند العرض كنسبة من القيمة · صافي السيولة = السيولة الداخلة ناقص الخارجة كنسبة من القيمة", "Charts & scans": "الرسوم والمسح", "Choose what the panel shows": "اختر ما تعرضه اللوحة", "Classic PRO 12 (full)": "PRO 12 الكلاسيكية (كاملة)", "Compact line": "سطر مختصر", "Compact line (one row)": "سطر مختصر (صف واحد)", "Customize Market Watch…": "تخصيص مراقبة السوق…", "Hide TASI panel": "إخفاء لوحة تاسي", "Hide the TASI panel (View › TASI index panel, or Alt+I, shows it again)": "إخفاء لوحة تاسي (العرض › لوحة مؤشر تاسي، أو Alt+I، لإظهارها مجدداً)", "Highlight rules…": "قواعد التمييز…", "Lists & rules": "القوائم والقواعد", "Live market": "السوق المباشر", "Main market index": "مؤشر السوق الرئيسية", "Market analysis": "تحليل السوق", "Menu reset to the simple Smart Ticker default": "تمت إعادة القائمة إلى الوضع البسيط الافتراضي لـ Smart Ticker", "NOMUC index": "مؤشر نمو", "NOMUC · Snapshot {0}-Oct-{1} {2}": "NOMUC · لقطة {0}-أكتوبر-{1} {2}", "TASI · Snapshot {0}-Oct-{1} {2}": "TASI · لقطة {0}-أكتوبر-{1} {2}", "Nomu-Parallel index": "مؤشر نمو الموازي", "Prev close {0}": "الإغلاق السابق {0}", "Remove TASI line": "إزالة سطر تاسي", "Remove this line too (View › TASI index panel shows the panel again)": "إزالة هذا السطر أيضاً (العرض › لوحة مؤشر تاسي يعيد اللوحة)", "Saved layouts…": "التخطيطات المحفوظة…", "Screen": "الشاشة", "Show": "عرض", "Show / hide TASI index panel": "إظهار / إخفاء لوحة مؤشر تاسي", "Show / hide the TASI index panel (Alt+I)": "إظهار / إخفاء لوحة مؤشر تاسي (Alt+I)", "Show the TASI index panel (Alt+I)": "إظهار لوحة مؤشر تاسي (Alt+I)", "Simple (default)": "بسيطة (افتراضية)", "Six clear menus: Market, Trade, Quote, Analyze, Tools, View · only working items": "ست قوائم واضحة: السوق، تداول، الأسعار، تحليل، الأدوات، العرض · العناصر العاملة فقط", "Slim TASI line when the panel is hidden": "سطر تاسي رفيع عند إخفاء اللوحة", "Snapshot {0}-Oct-{1} {2} · whole market": "لقطة {0}-أكتوبر-{1} {2} · السوق كاملة", "TASI index": "مؤشر تاسي", "TASI index panel": "لوحة مؤشر تاسي", "TASI line removed · View › TASI index panel shows the panel again": "تمت إزالة سطر تاسي · العرض › لوحة مؤشر تاسي لإظهار اللوحة", "TASI panel hidden · View › TASI index panel (Alt+I) shows it again": "تم إخفاء لوحة تاسي · العرض › لوحة مؤشر تاسي (Alt+I) لإظهارها", "TASI panel settings": "إعدادات لوحة تاسي", "The full PRO 12 style menu, including items not connected yet": "قائمة PRO 12 الكاملة، بما فيها العناصر غير المتصلة بعد", "Trading layout": "تخطيط التداول", "Turnover {0} SAR · volume {1} · trades {2}": "القيمة {0} ريال · الكمية {1} · الصفقات {2}", "Turnover, volume, trades": "القيمة، الكمية، الصفقات", "Watch lists…": "قوائم المراقبة…", "✦ AI market summary": "✦ ملخص السوق بالذكاء الاصطناعي", "✦ Ask PRO AI": "✦ اسأل PRO AI", "Pro Scanner": "الماسح المتقدم", "(nothing yet)": "(لا شيء بعد)", "1 · Sign in": "1 · تسجيل الدخول", "2 · Real-time data": "2 · البيانات اللحظية", "3 · Backlog (history)": "3 · البيانات التاريخية", "Authentication": "المصادقة", "Authentication path": "مسار المصادقة", "Authentication · real-time data · backlog (history) — live prices for every screen": "المصادقة · البيانات اللحظية · البيانات التاريخية — أسعار مباشرة لكل الشاشات", "Backlog data": "البيانات التاريخية", "Backlog path": "مسار البيانات التاريخية", "Backlog query": "استعلام البيانات التاريخية", "Backlog query · {symbol} {exchange} {token}": "استعلام البيانات التاريخية · {symbol} {exchange} {token}", "Basic header": "ترويسة Basic", "Close DFN API": "إغلاق واجهة DFN", "Connect": "اتصال", "Connect first": "اتصل أولاً", "Copy raw response (token masked)": "نسخ الاستجابة الخام (الرمز المميز مخفي)", "Custom list": "قائمة مخصصة", "Custom symbols": "رموز مخصصة", "DFN CLIENT API": "واجهة DFN البرمجية للعملاء", "DFN Client API": "واجهة DFN البرمجية", "DFN Client API (live data)": "واجهة DFN البرمجية (بيانات مباشرة)", "DFN Client API: connect live data": "واجهة DFN البرمجية: ربط البيانات المباشرة", "DFN Client API…": "واجهة DFN البرمجية…", "Diagnostics": "التشخيص", "Endpoints": "نقاط الاتصال", "Fields not used": "حقول غير مستخدمة", "Fields used": "الحقول المستخدمة", "Form fields": "حقول نموذج", "History is loaded per symbol and kept for Pro Chart and the scanner.": "تُحمَّل البيانات التاريخية لكل رمز وتُحفظ للرسم البياني المتقدم والماسح.", "JSON body": "محتوى JSON", "Last request": "آخر طلب", "Last update": "آخر تحديث", "Live data & export": "البيانات المباشرة والتصدير", "Load history for {0}": "تحميل البيانات التاريخية لـ {0}", "Login field name": "اسم حقل الدخول", "Login name": "اسم الدخول", "Market Watch symbols": "رموز مراقبة السوق", "Password field name": "اسم حقل كلمة المرور", "Password": "كلمة المرور", "Prices from the API replace the sample data in Market Watch, TASI panel, windows, Pro Scanner, Portfolio and Reports — the same way as the Excel link.": "تحل أسعار الواجهة البرمجية محل بيانات العينة في مراقبة السوق ولوحة تاسي والنوافذ والماسح الاحترافي والمحفظة والتقارير — بالطريقة نفسها لربط Excel.", "Real-time data": "البيانات اللحظية", "Real-time method": "طريقة الطلب اللحظي", "Real-time path": "مسار البيانات اللحظية", "Real-time query": "الاستعلام اللحظي", "Real-time query · {symbols} {exchange} {token}": "الاستعلام اللحظي · {symbols} {exchange} {token}", "Remember the login name on this computer (the password is never saved)": "تذكّر اسم الدخول على هذا الجهاز (لا تُحفظ كلمة المرور أبداً)", "Request format": "صيغة الطلب", "Requested": "المطلوبة", "Requests": "الطلبات", "Server": "الخادم", "Sign-in sends": "يرسل تسجيل الدخول", "Symbols received": "الرموز المستلمة", "Token header": "ترويسة الرمز المميز", "Token prefix": "بادئة الرمز المميز", "Update every": "التحديث كل", "The password goes only to https://dfnclient-api.directfn.sa/auth. The session token is kept in memory and is lost when the app closes.": "تُرسل كلمة المرور فقط إلى https://dfnclient-api.directfn.sa/auth. يُحفظ رمز الجلسة في الذاكرة ويُفقد عند إغلاق التطبيق.", "adjust to the DirectFN API specification": "عدّلها حسب مواصفات واجهة DirectFN", "↺ Reset to defaults": "↺ استعادة الإعدادات الافتراضية", "○ Not connected": "○ غير متصل", "○ Type the login name and password first": "○ اكتب اسم الدخول وكلمة المرور أولاً", "↻ Refresh now": "↻ تحديث الآن", "Disconnect": "قطع الاتصال", "Saudi · TDWL {0}": "السعودية · TDWL {0}", "US · USD {0}": "أمريكا · دولار {0}", "Saudi market · TDWL": "السوق السعودية · TDWL", "US market · USD": "السوق الأمريكية · دولار", "Saudi + US": "السعودية + أمريكا", "○ NO LIVE FEED": "○ لا توجد بيانات مباشرة", "● DFN API": "● واجهة DFN", "● EXCEL FEED": "● بيانات Excel", "❚❚ PAUSED · DFN API": "❚❚ متوقف · واجهة DFN", "❚❚ PAUSED · EXCEL FEED": "❚❚ متوقف · بيانات Excel", "Value SAR": "القيمة ريال", "Value USD": "القيمة دولار", "Value SAR*": "القيمة ريال*", "Market Time & Sales shows real trades only. Connect the DFN Client API (Tools › DFN Client API…) or link your PRO 12 Excel workbook (Tools › Live from Excel workbook…) to start.": "يعرض سجل صفقات السوق الصفقات الحقيقية فقط. اربط واجهة DFN البرمجية (الأدوات › واجهة DFN البرمجية…) أو مصنف Excel من PRO 12 (الأدوات › بيانات مباشرة من مصنف Excel…) للبدء.", "No US trades yet — add US symbols to the DFN Client API list or to your Excel workbook. Prints appear as their volume changes.": "لا توجد صفقات أمريكية بعد — أضف رموزاً أمريكية إلى قائمة واجهة DFN أو إلى مصنف Excel. تظهر الصفقات عند تغير كمياتها.", "Waiting for the first trades — a print appears each time a symbol's volume changes between two updates.": "بانتظار أولى الصفقات — تظهر صفقة كلما تغيرت كمية الرمز بين تحديثين.", "No live feed connected · real trades only, nothing is simulated.": "لا يوجد اتصال ببيانات مباشرة · صفقات حقيقية فقط، دون أي محاكاة.", "From the DFN Client API: each print is the volume added between two updates, at the new last price.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From the DFN Client API: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Prints derived from DFN Client API updates": "صفقات مستخلصة من تحديثات واجهة DFN", "Prints derived from Excel feed updates": "صفقات مستخلصة من تحديثات بيانات Excel", "LIVE DEPTH FROM YOUR FEED · {0} LEVELS": "عمق مباشر من بياناتك · {0} مستويات", "Also request US market symbols": "طلب رموز السوق الأمريكية أيضاً", "US symbols (IBM.NYSE for another exchange)": "الرموز الأمريكية (IBM.NYSE لسوق آخر)", "US exchange code": "رمز السوق الأمريكية", "No live trades to export yet": "لا توجد صفقات مباشرة للتصدير بعد", "Save the login name and password on this computer (encrypted by Windows) and connect automatically": "حفظ اسم الدخول وكلمة المرور على هذا الجهاز (مشفرة بواسطة ويندوز) والاتصال تلقائياً", "No saved sign-in on this computer yet.": "لا يوجد تسجيل دخول محفوظ على هذا الجهاز بعد.", "Forget saved sign-in": "حذف تسجيل الدخول المحفوظ", "Time and Sales shows every trade from the DFN Client API. Connect to see live trades for {0}.": "يعرض سجل الصفقات كل صفقة من واجهة DFN البرمجية. اتصل لعرض الصفقات المباشرة للرمز {0}.", "Offline sample: {0} Saudi Investment Bank (enter {1} in the title bar).": "عينة بدون اتصال: {0} البنك السعودي للاستثمار (أدخل {1} في شريط العنوان).", "Connect DFN Client API": "الاتصال بواجهة DFN البرمجية", "Signed in to the DFN Client API. Opening the real-time stream for {0}…": "تم تسجيل الدخول إلى واجهة DFN البرمجية. جارٍ فتح البث المباشر للرمز {0}…", "Live from the DFN Client API. Waiting for the next trade in {0} — every new trade appears here as it happens.": "مباشر من واجهة DFN البرمجية. بانتظار الصفقة التالية للرمز {0} — تظهر كل صفقة جديدة هنا لحظة تنفيذها.", "Live from the DFN Client API. The Saudi market is closed now (trading Sunday to Thursday, {0} to {1} Riyadh time). Trades in {2} appear here when the market opens.": "مباشر من واجهة DFN البرمجية. السوق السعودية مغلقة الآن (التداول من الأحد إلى الخميس، {0} إلى {1} بتوقيت الرياض). تظهر صفقات الرمز {2} هنا عند افتتاح السوق.", "Connected since {0} · trades made before you connected are not sent by the live stream.": "متصل منذ {0} · الصفقات المنفذة قبل اتصالك لا يرسلها البث المباشر.", "Live trades from the DFN Client API · since {0} · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · منذ {0} · * متوسط السعر المرجح للصفقات المعروضة", "Live trades from the DFN Client API · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · * متوسط السعر المرجح للصفقات المعروضة", "LIVE BEST LEVEL · FULL DEPTH BY PRICE IS LOADING FROM THE DFN CLIENT API": "أفضل مستوى مباشر · جارٍ تحميل العمق الكامل حسب السعر من واجهة DFN البرمجية", "Waiting for depth by order for {0} from the DFN Client API.": "بانتظار العمق حسب الأوامر للرمز {0} من واجهة DFN البرمجية.", "Real trades from the DFN Client API stream.": "صفقات حقيقية من بث واجهة DFN البرمجية.", "Real trades from the DFN Client API stream · * US values converted to SAR at {0}.": "صفقات حقيقية من بث واجهة DFN البرمجية · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Waiting for the next trade from the DFN Client API stream.": "بانتظار الصفقة التالية من بث واجهة DFN البرمجية.", "{0} of {1} trades shown": "عرض {0} من {1} صفقة", "Waiting for quote data for {0} from the DFN Client API.": "بانتظار بيانات السعر للرمز {0} من واجهة DFN البرمجية.", "Waiting for data": "بانتظار البيانات"};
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
    const st = this.state; const set = (u) => this.setState(u);
    this.aiProbe();
    const saved = this.loadSaved();
    let cfg = st.cfg;
    if (!cfg) { const t = this.templates().find((x) => x.id === st.cur) || this.templates()[0]; cfg = this.__cfg0 || (this.__cfg0 = this.fillCfg(t)); }
    this.__cfg = cfg;
    const setCfg = (patch) => this.setState({ cfg: Object.assign({}, this.__cfg, patch), dirty: true });
    const dark = st.theme === 'dark'; const P = this.pal(dark);
    const S = this.sim();
    const live = cfg.mode === 'rt' && cfg.refresh === 'live' && st.running;
    if (live && !this.__timer) { this.__timer = setInterval(() => { const c = this.__cfg; if (!c || c.mode !== 'rt' || c.refresh !== 'live' || !this.state.running) { clearInterval(this.__timer); this.__timer = null; return; } this.advance(5); this.setState({ tick: (this.state.tick || 0) + 1 }); }, 5000); }
    const D = this.dataset(cfg);
    const cd = this.colDefs(); const md = cfg.mode === 'rt' ? 'rt' : 'h';

    // ----- report list -----
    const q = (st.listQ || '').toLowerCase();
    const badge = (c) => (c.mode === 'h' ? ['HISTORY', 'var(--blue)'] : c.refresh === 'static' ? ['STATIC', 'var(--mute)'] : ['LIVE', 'var(--up)']);
    const item = (c, own) => { const b = badge(c); return { name: c.name, badge: b[0], bink: b[1], meta: (c.mode === 'h' ? (c.hPreset || 'Custom') + ' · ' + ({ D: 'daily', W: 'weekly', M: 'monthly' }[c.interval || 'D']) : ({ session: 'Session', open1h: '10:00–11:00', last15: 'Last 15 min', last60: 'Last 60 min', custom: (c.rtFrom || '') + '–' + (c.rtTo || ''), auction: 'Opening auction' }[c.rtPreset || 'session'])) + ' · ' + c.cols.length + ' cols', on: st.cur === c.id, bg: st.cur === c.id ? 'var(--sel)' : 'transparent', bar: st.cur === c.id ? 'var(--acc)' : 'transparent', own: own, pick: () => this.setState({ cur: c.id, cfg: this.fillCfg(c), dirty: false, blockSel: 0, exportOpen: false }), del: () => { const arr = saved.filter((x) => x.id !== c.id); this.persist(arr); this.setState({ saved: arr }); this.flash('Deleted “' + c.name + '”'); } }; };
    const mine = saved.filter((c) => !q || c.name.toLowerCase().indexOf(q) >= 0).map((c) => item(c, true));
    const tpls = this.templates().filter((c) => !q || c.name.toLowerCase().indexOf(q) >= 0).map((c) => item(c, false));

    // ----- builder: data -----
    const seg = (on) => ({ bg: on ? 'var(--acc)' : 'var(--bg)', ink: on ? 'var(--onacc)' : 'var(--ink2)', bd: on ? 'var(--acc)' : 'var(--line3)' });
    const opt = (list, cur, key) => list.map((o) => Object.assign({ label: o[1], pick: () => { const p = {}; p[key] = o[0]; setCfg(p); } }, seg(cur === o[0])));
    const modes = [['rt', 'REAL-TIME'], ['h', 'HISTORICAL']].map((o) => Object.assign({ label: o[1], pick: () => { const p = { mode: o[0] }; if (o[0] === 'h') { p.cols = cfg.cols.filter((c) => ['bid', 'offer', 'bidQty', 'offerQty', 'spread'].indexOf(c) < 0); } else { p.rows = 'symbols'; p.cols = cfg.cols.filter((c) => ['days', 'avgVol', 'volat', 'maxDd'].indexOf(c) < 0); } setCfg(p); } }, seg(cfg.mode === o[0])));
    const rtPresets = opt([['session', 'Session'], ['open1h', '10:00–11:00'], ['last15', 'Last 15 min'], ['last60', 'Last 60 min'], ['custom', 'Custom']], cfg.rtPreset, 'rtPreset');
    const refreshOpts = [['live', 'Live · 5 s'], ['static', 'Static snapshot']].map((o) => Object.assign({ label: o[1], pick: () => setCfg(o[0] === 'static' ? { refresh: 'static', snapAt: S.clock } : { refresh: 'live', snapAt: null }) }, seg(cfg.refresh === o[0])));
    const hPresets = opt([['1W', '1W'], ['1M', '1M'], ['3M', '3M'], ['6M', '6M'], ['YTD', 'YTD'], ['1Y', '1Y'], ['custom', 'Custom']], cfg.hPreset, 'hPreset');
    const intervals = opt([['D', 'Daily'], ['W', 'Weekly'], ['M', 'Monthly']], cfg.interval, 'interval');
    const rowModes = opt([['symbols', 'One row per symbol'], ['periods', 'One symbol · row per period']], cfg.rows, 'rows');
    const SN = this.sectorNames();
    const sectors = [['all', 'All sectors']].concat(Object.keys(SN).map((k) => [k, SN[k]])).map((o) => ({ value: o[0], label: o[1], selected: cfg.sector === o[0] }));
    const lists = [['all', 'Main Market (all)'], ['my', 'My Watch'], ['pf', 'Portfolio holdings']].map((o) => ({ value: o[0], label: o[1], selected: cfg.list === o[0] }));
    const symOpts = this.quotes().map((x) => ({ value: x[0], label: x[0] + ' · ' + x[1], selected: cfg.periodSym === x[0] }));
    const numCols = cd.filter((c) => c[3] >= 0 && c[5].indexOf(md) >= 0);
    const sortOpts = cd.filter((c) => c[5].indexOf(md) >= 0).map((c) => ({ value: c[0], label: c[1], selected: cfg.sortKey === c[0] }));
    const condOpts = [{ value: '', label: 'No filter', selected: !cfg.condCol }].concat(numCols.map((c) => ({ value: c[0], label: c[1], selected: cfg.condCol === c[0] })));
    const hR = cfg.mode === 'h' ? D.R : this.hRange(Object.assign({}, cfg, { mode: 'h' }));

    // ----- builder: columns -----
    const g = st.colGroup || 'all';
    const groups = this.groupNames().map((x) => Object.assign({ label: x[1], pick: () => set({ colGroup: x[0] }) }, seg(g === x[0])));
    const colChips = cd.filter((c) => g === 'all' || c[2] === g).map((c) => { const avail = c[5].indexOf(md) >= 0; const on = cfg.cols.indexOf(c[0]) >= 0; return { label: c[1], on: on, mark: on ? '✓' : '+', bg: !avail ? 'var(--panel)' : on ? 'var(--sel)' : 'var(--bg)', ink: !avail ? 'var(--dim)' : on ? 'var(--head)' : 'var(--ink2)', bd: on ? 'var(--acc)' : 'var(--line3)', tip: avail ? (c[4] ? 'Live Excel field ' + c[4] : '') : (md === 'rt' ? 'Historical reports only' : 'Not stored historically'), toggle: () => { if (!avail) { this.flash(c[1] + ': ' + (md === 'rt' ? 'available in historical reports' : 'not stored in history')); return; } setCfg({ cols: on ? cfg.cols.filter((x) => x !== c[0]) : cfg.cols.concat([c[0]]) }); } }; });
    const selCols = cfg.cols.map((id, i) => { const c = cd.find((x) => x[0] === id) || [id, id]; return { label: c[1], up: () => { if (!i) { return; } const a = cfg.cols.slice(); a.splice(i - 1, 0, a.splice(i, 1)[0]); setCfg({ cols: a }); }, down: () => { if (i === cfg.cols.length - 1) { return; } const a = cfg.cols.slice(); a.splice(i + 1, 0, a.splice(i, 1)[0]); setCfg({ cols: a }); }, remove: () => setCfg({ cols: cfg.cols.filter((x) => x !== id) }) }; });

    // ----- builder: blocks -----
    const KIND = { kpi: 'KPI summary', table: 'Data table', chart: 'Chart', image: 'Image', ai: '✦ AI commentary', text: 'Text note' };
    const bsel = Math.min(st.blockSel || 0, cfg.blocks.length - 1);
    const setB = (i, patch) => { const bl = this.__cfg.blocks.slice(); bl[i] = Object.assign({}, bl[i], patch); setCfg({ blocks: bl }); };
    const blockList = cfg.blocks.map((b, i) => ({ label: KIND[b.kind] || b.kind, sub: b.kind === 'chart' ? b.chart + ' · ' + b.metric : b.kind === 'image' ? ({ app: 'App · ' + b.app, file: 'Uploaded file', url: 'External URL' }[b.src]) : '', on: i === bsel, bg: i === bsel ? 'var(--sel)' : 'var(--bg)', bd: i === bsel ? 'var(--acc)' : 'var(--line)', pick: () => set({ blockSel: i }),
      up: () => { if (!i) { return; } const bl = cfg.blocks.slice(); bl.splice(i - 1, 0, bl.splice(i, 1)[0]); this.setState({ cfg: Object.assign({}, cfg, { blocks: bl }), blockSel: i - 1, dirty: true }); },
      down: () => { if (i === cfg.blocks.length - 1) { return; } const bl = cfg.blocks.slice(); bl.splice(i + 1, 0, bl.splice(i, 1)[0]); this.setState({ cfg: Object.assign({}, cfg, { blocks: bl }), blockSel: i + 1, dirty: true }); },
      remove: () => { if (cfg.blocks.length <= 1) { this.flash('A report needs at least one block'); return; } const bl = cfg.blocks.filter((x, k) => k !== i); this.setState({ cfg: Object.assign({}, cfg, { blocks: bl }), blockSel: Math.max(0, i - 1), dirty: true }); } }));
    const addBlock = (kind, extra) => () => { const nb = this.fillCfg({ blocks: [Object.assign({ kind: kind }, extra || {})] }).blocks[0]; const bl = cfg.blocks.concat([nb]); this.setState({ cfg: Object.assign({}, cfg, { blocks: bl }), blockSel: bl.length - 1, dirty: true }); };
    const adds = [['kpi', 'KPI summary'], ['table', 'Table'], ['chart', 'Chart'], ['image', 'Image'], ['ai', '✦ AI'], ['text', 'Text']].map((x) => ({ label: '+ ' + x[1], add: addBlock(x[0], x[0] === 'image' ? { caption: 'Market heat map' } : null), ai: x[0] === 'ai' }));
    const B = cfg.blocks[bsel] || {};
    const blk = {
      isChart: B.kind === 'chart', isImage: B.kind === 'image', isAi: B.kind === 'ai', isText: B.kind === 'text', isOther: ['kpi', 'table'].indexOf(B.kind) >= 0,
      otherNote: B.kind === 'table' ? 'The table uses the selected columns, sort and top N.' : 'Symbols, turnover, net cash flow, best and worst of the rows in the report.',
      charts: [['bar', 'Bar · by symbol'], ['line', 'Line · % over time'], ['sector', 'Bar · by sector']].map((o) => Object.assign({ label: o[1], pick: () => setB(bsel, { chart: o[0] }) }, seg(B.chart === o[0]))),
      metrics: numCols.map((c) => ({ value: c[0], label: c[1], selected: B.metric === c[0] })), onMetric: (e) => setB(bsel, { metric: e.target.value }),
      srcs: [['app', 'From the app'], ['file', 'Upload file'], ['url', 'Image URL']].map((o) => Object.assign({ label: o[1], pick: () => setB(bsel, { src: o[0] }) }, seg(B.src === o[0]))),
      srcApp: B.src === 'app', srcFile: B.src === 'file', srcUrl: B.src === 'url',
      apps: [['heatmap', 'Market heat map'], ['sectors', 'Sector performance'], ['symchart', 'Candle chart']].map((o) => Object.assign({ label: o[1], pick: () => setB(bsel, { app: o[0] }) }, seg(B.app === o[0]))),
      fileName: B.data ? 'Image loaded · ' + Math.round(B.data.length * 0.75 / 1024) + ' KB' : 'No file chosen',
      onFile: (e) => { const f = e.target.files && e.target.files[0]; if (!f) { return; } if (!/^image\//.test(f.type)) { this.flash('Choose an image file (PNG, JPG, SVG, GIF)'); return; } if (f.size > 3 * 1024 * 1024) { this.flash('Image is larger than 3 MB — choose a smaller one'); return; } const rd = new FileReader(); rd.onload = () => setB(bsel, { data: String(rd.result), caption: B.caption || f.name }); rd.readAsDataURL(f); },
      url: B.url || '', onUrl: (e) => setB(bsel, { url: e.target.value.trim() }),
      caption: B.caption || '', onCaption: (e) => setB(bsel, { caption: e.target.value }),
      text: B.text || '', onText: (e) => setB(bsel, { text: e.target.value }),
      aiVia: B.via || 'Not written yet', aiGo: () => this.aiComment(bsel), aiBtn: this.__s ? '✦ WRITE WITH CLAUDE' : '✦ WRITE COMMENTARY'
    };

    // ----- preview -----
    const PC = this.pal(dark);
    const tm = this.tableMatrix(cfg, D, false);
    const gtc = tm.cols.map((c, ci) => { let n = 0; tm.rows.forEach((r) => { n = Math.max(n, String(r[ci]).length); }); return Math.round(Math.max(48, String(c[1]).length * 7.3 + 18, n * 7.4 + 18)) + 'px'; }).join(' ');
    const view = cfg.blocks.map((b, i) => {
      const o = { isKpi: b.kind === 'kpi', isTable: b.kind === 'table', isImg: b.kind === 'chart' || b.kind === 'image', isAi: b.kind === 'ai', isText: b.kind === 'text', ring: i === bsel ? 'var(--acc)' : 'transparent', pick: () => set({ blockSel: i }) };
      if (o.isKpi) { o.kpis = this.kpis(cfg, D); }
      if (o.isTable) { o.gtc = gtc; o.head = tm.cols.map((c) => ({ t: c[1], al: c[3] >= 0 ? 'end' : 'start' })); o.rows = tm.rows.map((r, ri) => ({ bg: ri % 2 ? 'var(--zebra)' : 'transparent', cells: r.map((v, ci) => { const id = tm.cols[ci][0]; const num = tm.cols[ci][3] >= 0; const raw = (D.periods || D.rows)[ri][id]; return { t: v, al: num ? 'end' : 'start', ink: ['chg', 'pct', 'netCash'].indexOf(id) >= 0 && typeof raw === 'number' ? (raw > 0 ? 'var(--up)' : raw < 0 ? 'var(--dn)' : 'var(--ink)') : id === 'sym' ? 'var(--head)' : 'var(--ink)', fw: id === 'sym' || id === 'last' ? '600' : '400' }; }) })); o.empty = !tm.rows.length; }
      if (o.isImg) { o.src = b.kind === 'chart' ? this.chartImage(b, cfg, D, PC) : this.imageSrc(b, cfg, D, PC); o.cap = b.kind === 'chart' ? this.chartTitle(b) : (b.caption || ''); o.has = !!o.src; o.none = !o.src; o.noneTxt = b.src === 'file' ? 'Choose an image file in the block settings' : 'Paste an image URL in the block settings'; }
      if (o.isAi) { o.text = b.text || 'Click ✦ WRITE COMMENTARY in the block settings to generate a commentary on this report.'; o.via = b.via || 'Not written yet'; o.go = () => this.aiComment(i); }
      if (o.isText) { o.text = b.text || 'Empty text note — type it in the block settings.'; }
      return o;
    });
    const exportItems = [['pdf', 'PDF · print / save as PDF', 'Static'], ['xlsx', 'Excel .xlsx · values', 'Static'], ['xlsxLive', 'Excel .xlsx · live RTD formulas', 'Live'], ['html', 'HTML report · images embedded', 'Static'], ['csv', 'CSV', 'Static'], ['json', 'JSON · data + report definition', 'Static'], ['copy', 'Copy table to clipboard', 'Static']]
      .filter((x) => x[0] !== 'xlsxLive' || (cfg.mode === 'rt' && !D.periods)).map((x) => ({ label: x[1], tag: x[2], tagInk: x[2] === 'Live' ? 'var(--up)' : 'var(--mute)', go: () => this.doExport(x[0]) }));
    const schedules = [['off', 'Off'], ['close', 'Daily 15:25'], ['hourly', 'Hourly'], ['weekly', 'Thu 15:25']].map((o) => Object.assign({ label: o[1], pick: () => { setCfg({ schedule: o[0] }); if (o[0] !== 'off') { this.flash('Schedule saved with the report · runs need the Smart Ticker server (prototype)'); } } }, seg((cfg.schedule || 'off') === o[0])));
    const save = () => {
      const isTpl = this.templates().some((t) => t.id === cfg.id);
      const c = Object.assign({}, cfg, { id: isTpl || !cfg.id ? 'rep_' + Date.now().toString(36) : cfg.id });
      const arr = saved.filter((x) => x.id !== c.id).concat([c]); this.persist(arr);
      this.setState({ saved: arr, cfg: c, cur: c.id, dirty: false }); this.flash('Saved “' + c.name + '” to My reports');
    };
    const sNow = cfg.mode === 'rt' ? (cfg.refresh === 'static' ? 'SNAPSHOT ' + this.hm(cfg.snapAt == null ? S.clock : cfg.snapAt) : (live ? 'LIVE ● ' : 'PAUSED ') + this.hm(S.clock)) : 'HISTORICAL';

    return {
      themeClass: (dark ? 't-dark' : 't-bright') + ' pro',
      themes: [['bright', 'BRIGHT'], ['dark', 'DARK']].map((t) => ({ label: t[1], bg: st.theme === t[0] ? 'var(--acc)' : 'var(--bg)', ink: st.theme === t[0] ? 'var(--onacc)' : 'var(--ink2)', pick: () => set({ theme: t[0] }) })),
      aiBadge: this.__s ? '✦ Claude connected' : '✦ Offline AI',
      openWatch: () => { try { if (window.PRO13 && window.PRO13.has('watch')) { window.PRO13.mount('watch'); return; } } catch (err) { /* canvas */ } this.flash('Open the Market Watch board on the canvas'); },
      listQ: st.listQ || '', onListQ: (e) => set({ listQ: e.target.value }), mine: mine, hasMine: mine.length > 0, noMine: !mine.length, tpls: tpls,
      newReport: () => { const c = this.fillCfg({ id: 'new_' + Date.now().toString(36), name: 'New report', cols: ['sym', 'name', 'last', 'pct', 'vol', 'tov', 'netCash'], blocks: [{ kind: 'kpi' }, { kind: 'table' }] }); this.setState({ cfg: c, cur: c.id, dirty: true, blockSel: 0 }); },
      askText: st.askText || '', onAsk: (e) => set({ askText: e.target.value }), askKey: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.buildWithAI(); } }, askGo: () => this.buildWithAI(), askBtn: st.askBusy ? 'BUILDING…' : '✦ BUILD', askVia: st.askVia ? 'Last build: ' + st.askVia : 'Describe a report in your own words',
      askEx: ['Banks with net cash outflow from 10:00 to 11:00, top 5, chart and AI summary', 'My Watch weekly performance year to date with volatility and a line chart', 'Al Rajhi daily candles for 3 months with turnover'].map((t) => ({ t: t, use: () => set({ askText: t }) })),
      cfg: cfg, name: cfg.name, onName: (e) => setCfg({ name: e.target.value }), dirtyTxt: st.dirty ? '● unsaved changes' : 'Saved', dirtyInk: st.dirty ? 'var(--dn)' : 'var(--mute)',
      modes: modes, isRt: cfg.mode === 'rt', isH: cfg.mode === 'h', rtPresets: rtPresets, rtCustom: cfg.mode === 'rt' && cfg.rtPreset === 'custom', rtFrom: cfg.rtFrom || '10:00', rtTo: cfg.rtTo || '15:00', onRtFrom: (e) => setCfg({ rtFrom: e.target.value }), onRtTo: (e) => setCfg({ rtTo: e.target.value }),
      refreshOpts: refreshOpts, isStatic: cfg.refresh === 'static', snapNow: () => setCfg({ snapAt: S.clock }),
      hPresets: hPresets, hCustom: cfg.hPreset === 'custom', hFrom: hR.from, hTo: hR.to, hMin: hR.first, hMax: hR.last, onHFrom: (e) => setCfg({ hPreset: 'custom', hFrom: e.target.value }), onHTo: (e) => setCfg({ hPreset: 'custom', hTo: e.target.value }), intervals: intervals, rowModes: rowModes, isPeriods: cfg.mode === 'h' && cfg.rows === 'periods', symOpts: symOpts, onPeriodSym: (e) => setCfg({ periodSym: e.target.value }),
      sectors: sectors, onSector: (e) => setCfg({ sector: e.target.value }), lists: lists, onList: (e) => setCfg({ list: e.target.value }),
      sortOpts: sortOpts, onSort: (e) => setCfg({ sortKey: e.target.value }), sortDirTxt: cfg.sortDir === 1 ? '▲ ASC' : '▼ DESC', flipSort: () => setCfg({ sortDir: cfg.sortDir === 1 ? -1 : 1 }),
      topN: String(cfg.topN), onTopN: (e) => setCfg({ topN: Math.max(1, Math.min(20, Number(e.target.value) || 1)) }),
      condOpts: condOpts, onCondCol: (e) => setCfg({ condCol: e.target.value }), hasCond: !!cfg.condCol, condOps: opt([['<', '<'], ['>', '>']], cfg.condOp, 'condOp'), condVal: String(cfg.condVal), onCondVal: (e) => setCfg({ condVal: e.target.value }),
      groups: groups, colChips: colChips, selCols: selCols, colCount: cfg.cols.length + ' selected',
      allCols: () => setCfg({ cols: cd.filter((c) => c[5].indexOf(md) >= 0).map((c) => c[0]) }), clearCols: () => setCfg({ cols: ['sym', 'name'] }),
      blockList: blockList, adds: adds, blk: blk, blkTitle: (KIND[B.kind] || '') + ' · settings',
      schedules: schedules, save: save, dup: () => { const c = Object.assign({}, cfg, { id: 'rep_' + Date.now().toString(36), name: cfg.name + ' (copy)' }); const arr = saved.concat([c]); this.persist(arr); this.setState({ saved: arr, cfg: c, cur: c.id, dirty: false }); this.flash('Duplicated'); },
      exportOpen: !!st.exportOpen, toggleExport: () => set({ exportOpen: !st.exportOpen }), exportItems: exportItems,
      runTxt: cfg.mode === 'rt' && cfg.refresh === 'live' ? (st.running ? '❚❚ PAUSE' : '▶ RESUME') : '↻ REFRESH', run: () => { if (cfg.mode === 'rt' && cfg.refresh === 'live') { set({ running: !st.running }); } else { this.setState({ tick: (st.tick || 0) + 1 }); this.flash('Report refreshed'); } },
      sNow: sNow, sInk: live ? 'var(--up)' : 'var(--mute)', rangeTxt: this.rangeText(cfg, D), srcNote: this.sourceNote(cfg),
      pTitle: cfg.name || 'Untitled report', view: view, toast: st.toast ? st.toast.text : '', hasToast: !!st.toast
    };
  }
}


return Component;
})() };
