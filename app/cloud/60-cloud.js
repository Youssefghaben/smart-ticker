/* STS 1.7 — cloud link (X4) to the STS server (Firebase project directfn-pro) and the admin dashboard (X5).
 * Contract: server/CONTRACT.md. REST + EventSource only (no SDK), so it works inside the desktop app's Edge window.
 *  - each installation has its own server account (made on first run, kept in localStorage 'sts.cloud.dev')
 *  - heartbeat + device info + who is signed in (DFN login name) -> the dashboard sees every user live
 *  - activity events (start, sign-in, screens, orders, errors)
 *  - live commands from the dashboard: message, logout, reload, block, theme, open screen, functions, refresh
 *  - live config: maintenance screen, announcement, forced theme, features, minimum version, trading rules
 *  - money: wallet (paper trading cash) = the user's ledger on the server; Buy / Sell write orders + ledger rows
 * Never blocks the app: writes go through a persistent queue; if the server is unreachable the app works as before.
 */
(function () {
  'use strict';
  const STS = window.STS; if (!STS) { return; }
  if (STS.store.raw('sts.cloud.off') === '1' || new URLSearchParams(location.search).get('solo')) { STS.cloud = { state: 'off' }; return; }   // a detached window: the main window talks to the server
  const VER = '1.8.1';
  const PROD = { apiKey: 'AIzaSyAL7tz_ZIuFhr3uUkSMOOw8s7bwDtjCv0Y', db: 'https://directfn-pro-default-rtdb.firebaseio.com', ns: '', auth: 'https://identitytoolkit.googleapis.com', token: 'https://securetoken.googleapis.com' };
  const EP = Object.assign({}, PROD, STS.store.get('sts.cloud.endpoint', {}) || {});
  STS.i18n.add({
    'Server': 'الخادم', 'Connected to the STS server': 'متصل بخادم STS', 'Connecting to the STS server…': 'جارٍ الاتصال بخادم STS…', 'STS server unreachable — the app keeps working': 'تعذر الوصول إلى خادم STS — التطبيق يعمل كالمعتاد',
    'Message from DirectFN': 'رسالة من DirectFN', 'OK': 'حسناً', 'Close': 'إغلاق', 'Under maintenance': 'تحت الصيانة', 'Access blocked': 'تم إيقاف الوصول',
    'This installation has been blocked by DirectFN. Contact support.': 'تم إيقاف هذا التثبيت من DirectFN. تواصل مع الدعم.',
    'Your account has been blocked by DirectFN. Contact support.': 'تم إيقاف حسابك من DirectFN. تواصل مع الدعم.',
    'Update required': 'التحديث مطلوب', 'Please install the latest version of Smart Ticker.': 'يرجى تثبيت أحدث إصدار من Smart Ticker.', 'Download': 'تنزيل',
    'Wallet': 'المحفظة', 'Cash balance': 'الرصيد النقدي', 'Holdings': 'المراكز', 'Transactions': 'الحركات', 'Buy': 'شراء', 'Sell': 'بيع', 'Symbol': 'الرمز', 'Quantity': 'الكمية', 'Price': 'السعر',
    'Order type': 'نوع الأمر', 'Market': 'سوق', 'Limit': 'محدد', 'Value': 'القيمة', 'Fee': 'العمولة', 'Total': 'الإجمالي', 'Place order': 'تنفيذ الأمر', 'Cancel': 'إلغاء',
    'Paper trading — every order and every riyal is recorded on the DirectFN server.': 'تداول تجريبي — يُسجَّل كل أمر وكل ريال على خادم DirectFN.',
    'Not enough cash for this order.': 'الرصيد لا يكفي لهذا الأمر.', 'You do not hold enough shares to sell.': 'لا تملك أسهماً كافية للبيع.', 'Order filled': 'تم تنفيذ الأمر',
    'Trading is turned off by DirectFN.': 'التداول متوقف من DirectFN.', 'No price for this symbol yet.': 'لا يوجد سعر لهذا الرمز بعد.', 'Ask DirectFN to fund your account.': 'اطلب من DirectFN تمويل حسابك.',
    'Order value above the limit set by DirectFN.': 'قيمة الأمر أعلى من الحد المسموح من DirectFN.', 'No holdings yet.': 'لا توجد مراكز بعد.', 'No transactions yet.': 'لا توجد حركات بعد.',
    'Deposit': 'إيداع', 'Withdraw': 'سحب', 'Dividend': 'توزيع أرباح', 'Adjustment': 'تسوية', 'Payment': 'دفعة', 'Refund': 'استرداد', 'Credit': 'رصيد', 'Shares': 'الأسهم', 'Avg cost': 'متوسط التكلفة',
    'Market value': 'القيمة السوقية', 'Time': 'الوقت', 'Type': 'النوع', 'Amount': 'المبلغ', 'Note': 'ملاحظة', 'Trade': 'تداول', 'Waiting for the server…': 'بانتظار الخادم…',
  });

  // ---------------- tiny REST client ----------------
  const C = STS.cloud = { state: 'starting', uid: null, key: null, config: {}, userAdmin: {}, ledger: {}, orders: {}, version: VER };
  const dev = () => STS.store.get('sts.cloud.dev', null);
  const setDev = (d) => STS.store.set('sts.cloud.dev', d);
  const rnd = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''); };
  const setState = (s, why) => { if (C.state === s) { return; } C.state = s; C.why = why || ''; paintPill(); STS.emit('cloud', { state: s, why }); };

  async function post(url, body, form) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' }, body: form ? body : JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const m = (j.error && (j.error.message || j.error)) || ('HTTP ' + r.status); const e = new Error(String(m)); e.code = String(m); throw e; }
    return j;
  }
  const idUrl = (op) => EP.auth + '/v1/accounts:' + op + '?key=' + EP.apiKey;
  function keep(j, d) {
    const n = Object.assign({}, d, { uid: j.localId || j.user_id || d.uid, idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token || d.refreshToken, exp: Date.now() + (Number(j.expiresIn || j.expires_in || 3600) - 300) * 1000 });
    setDev(n); return n;
  }
  let tokenP = null;
  async function token(force) {
    let d = dev();
    if (d && d.idToken && d.exp > Date.now() && !force) { return d.idToken; }
    if (tokenP) { return tokenP; }
    tokenP = (async () => {
      if (!d || !d.email) {
        d = { email: rnd(20) + '@devices.directfn-pro.web.app', password: rnd(32), installId: rnd(12) }; setDev(d);
        try { d = keep(await post(idUrl('signUp'), { email: d.email, password: d.password, returnSecureToken: true }), d); return d.idToken; } catch (e) { if (!/EMAIL_EXISTS/.test(e.code)) { throw e; } }
      }
      if (d.refreshToken) {
        try { d = keep(await post(EP.token + '/v1/token?key=' + EP.apiKey, 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(d.refreshToken), true), d); return d.idToken; } catch (e) { /* sign in again below */ }
      }
      d = keep(await post(idUrl('signInWithPassword'), { email: d.email, password: d.password, returnSecureToken: true }), d);
      return d.idToken;
    })();
    try { return await tokenP; } finally { tokenP = null; }
  }
  const url = (path, tok, q) => EP.db + '/sts/' + path + '.json?' + (EP.ns ? 'ns=' + EP.ns + '&' : '') + 'auth=' + encodeURIComponent(tok) + (q ? '&' + q : '');
  async function api(method, path, body, q) {
    const tok = await token();
    let r = await fetch(url(path, tok, q), { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined });
    if (r.status === 401) { const t2 = await token(true); r = await fetch(url(path, t2, q), { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined }); }
    if (!r.ok) { const t = await r.text().catch(() => ''); const e = new Error('HTTP ' + r.status + ' ' + t.slice(0, 160)); e.status = r.status; throw e; }
    return r.json();
  }
  C.api = api;
  const TS = { '.sv': 'timestamp' };

  // ---------------- write queue (survives restarts; never blocks the app) ----------------
  let Q = STS.store.get('sts.cloud.queue', []) || [];
  let flushing = false; let backoff = 2000;
  function enqueue(method, path, body) { Q.push({ m: method, p: path, b: body }); if (Q.length > 500) { Q = Q.slice(-500); } STS.store.set('sts.cloud.queue', Q); flush(); }
  async function flush() {
    if (flushing || !Q.length || !C.uid) { return; }
    flushing = true;
    try {
      while (Q.length) {
        const it = Q[0];
        try { await api(it.m, it.p, it.b); backoff = 2000; if (C.state !== 'online') { setState('online'); } } catch (e) {
          if (e.status === 400 || e.status === 403) { console.warn('[STS cloud] dropped', it.p, e.message); } else { setState('offline', e.message); setTimeout(flush, backoff); backoff = Math.min(60000, backoff * 2); break; }
        }
        Q.shift(); STS.store.set('sts.cloud.queue', Q);
      }
    } finally { flushing = false; }
  }
  const pid = () => { const t = Date.now().toString(36).padStart(9, '0'); return t + rnd(8); };      // sortable push id
  C.event = (type, data) => { if (!C.uid) { return; } const e = { t: TS, type: String(type).slice(0, 32), view: String(STS.view() || '').slice(0, 40) }; if (data != null) { e.data = (typeof data === 'string' ? data : JSON.stringify(data)).slice(0, 2000); } if (C.dfnUser) { e.user = C.dfnUser.slice(0, 64); } enqueue('PUT', 'events/' + C.uid + '/' + pid(), e); };

  // ---------------- who is using the app ----------------
  const keyOf = (u) => String(u || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '_').slice(0, 64);
  function osName() { const u = navigator.userAgent; const m = /Windows NT (\d+\.\d+)/.exec(u); return m ? 'Windows ' + (m[1] === '10.0' ? '10/11' : m[1]) : (navigator.platform || 'unknown'); }
  function deviceInfo() {
    const D = window.__STS_DESKTOP || {};
    return { appVersion: VER, launcherVersion: String(D.version || ''), shell: String(D.shell || 'web'), os: osName().slice(0, 120), ua: navigator.userAgent.slice(0, 400), lang: STS.i18n.lang(), screen: (screen.width + 'x' + screen.height), tz: (Intl.DateTimeFormat().resolvedOptions().timeZone || '').slice(0, 64), host: location.host.slice(0, 120), installId: String((dev() || {}).installId || '').slice(0, 64) };
  }
  async function setUser(dfnUser, mode) {
    const demo = !dfnUser;
    const key = demo ? 'demo-' + keyOf(C.uid).slice(0, 12) : keyOf(dfnUser);
    const changed = key !== C.key;
    C.key = key; C.dfnUser = dfnUser || ''; C.mode = mode || (demo ? 'demo' : 'live');
    try {
      const name = (!demo && STS.user ? String(STS.user.info().full || dfnUser) : 'Demo user').slice(0, 80);   // the customer's name from DFN's sign-in, for the dashboard
      await api('PUT', 'devices/' + C.uid + '/user', { key, dfnUser: (dfnUser || 'Demo user').slice(0, 64), name, signedIn: !demo, at: TS, mode: C.mode });
      await api('PATCH', 'users/' + key + '/profile', { dfnUser: (dfnUser || 'Demo user').slice(0, 64), name, lastSeen: TS, lastDevice: C.uid });
      const p = await api('GET', 'users/' + key + '/profile/firstSeen'); if (p == null) { await api('PATCH', 'users/' + key + '/profile', { firstSeen: TS }); }
    } catch (e) { console.warn('[STS cloud] user', e.message); }
    if (changed) { openUserStreams(); }
  }

  // ---------------- heartbeat ----------------
  let hbT = null; const session = Date.now();
  function beat() {
    if (!C.uid) { return; }
    const s = { online: true, lastSeen: TS, sessionStart: session, view: String(STS.view() || '').slice(0, 40), theme: STS.theme.get(), lang: STS.i18n.lang(), idle: document.hidden, cloudVersion: VER };
    const sym = STS.link.get('all'); if (sym) { s.symbol = String(sym).slice(0, 24); }
    api('PATCH', 'devices/' + C.uid + '/state', s).then(() => setState('online')).catch((e) => setState('offline', e.message));
  }
  function startBeat() { if (STS.embedded) { return; } clearInterval(hbT); const sec = Math.max(15, Number(((C.config || {}).app || {}).heartbeatSec) || 60); hbT = setInterval(beat, sec * 1000); beat(); }
  window.addEventListener('pagehide', () => {
    const d = dev(); if (!C.uid || !d || !d.idToken) { return; }
    try { fetch(url('devices/' + C.uid + '/state', d.idToken), { method: 'PATCH', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ online: false, lastSeen: TS }) }); } catch (e) { /* closing */ }
  });

  // ---------------- live streams (EventSource) ----------------
  const streams = {};
  function stream(name, path, q, onData) {
    if (streams[name]) { streams[name].close(); }
    let es = null; let closed = false; let wait = 2000; let data = null;
    const apply = (p, d) => {
      if (p === '/') { data = d; } else {
        const ks = p.split('/').filter(Boolean); if (data == null || typeof data !== 'object') { data = {}; }
        let o = data; for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') { o[ks[i]] = {}; } o = o[ks[i]]; }
        if (d == null) { delete o[ks[ks.length - 1]]; } else { o[ks[ks.length - 1]] = d; }
      }
    };
    const open = async () => {
      if (closed) { return; }
      let tok; try { tok = await token(); } catch (e) { setTimeout(open, wait = Math.min(60000, wait * 2)); return; }
      es = new EventSource(url(path, tok, q));
      es.addEventListener('put', (e) => { wait = 2000; const m = JSON.parse(e.data); apply(m.path, m.data); try { onData(data); } catch (err) { console.error(err); } });
      es.addEventListener('patch', (e) => { const m = JSON.parse(e.data); Object.keys(m.data || {}).forEach((k) => apply((m.path === '/' ? '' : m.path) + '/' + k, m.data[k])); try { onData(data); } catch (err) { console.error(err); } });
      const again = (force) => { if (es) { es.close(); es = null; } if (closed) { return; } setTimeout(() => { if (force) { token(true).catch(() => { }).then(open); } else { open(); } }, wait); wait = Math.min(60000, wait * 2); };
      es.addEventListener('auth_revoked', () => again(true));
      es.addEventListener('cancel', () => again(true));
      es.onerror = () => again(false);
    };
    open();
    streams[name] = { close() { closed = true; if (es) { es.close(); } } };
  }

  // ---------------- config from the dashboard ----------------
  function onConfig(cfg) {
    C.config = cfg || {}; const a = C.config.app || {};
    STS.features.setRemote(C.config.features || {});
    applyFunctions();
    if (a.theme === 'dark' || a.theme === 'light') { if (STS.theme.get() !== a.theme) { STS.theme.set(a.theme); } }
    overlay('maint', !!(a.maintenance && a.maintenance.on && (!a.maintenance.until || a.maintenance.until > Date.now())), a.maintenance ? (a.maintenance.title || 'Under maintenance') : '', a.maintenance ? a.maintenance.message || '' : '');
    overlay('version', !!(a.minVersion && cmpVer(VER, a.minVersion) < 0), 'Update required', 'Please install the latest version of Smart Ticker.', a.downloadUrl);
    if (a.announcement && a.announcement.id && (!a.announcement.until || a.announcement.until > Date.now())) {
      const seen = STS.store.get('sts.cloud.ann', ''); if (seen !== a.announcement.id) { STS.store.set('sts.cloud.ann', a.announcement.id); showMessage(a.announcement); }
    }
    startBeat(); STS.emit('config', C.config); paintWalletBtn();
  }
  const cmpVer = (x, y) => { const a = String(x).split('.').map(Number); const b = String(y).split('.').map(Number); for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] || 0) - (b[i] || 0); if (d) { return d; } } return 0; };
  // functions switched off by the dashboard (globally or for this user) disappear from the screen tabs
  function applyFunctions() {
    const g = (C.config || {}).functions || {}; const u = (C.userAdmin || {}).functions || {};
    const off = {}; Object.keys(g).forEach((k) => { if (g[k] === false) { off[k] = 1; } }); Object.keys(u).forEach((k) => { if (u[k] === false) { off[k] = 1; } else { delete off[k]; } });
    C.off = off;
    document.querySelectorAll('#nav-tabs .nav-tab[data-view]').forEach((b) => b.classList.toggle('sx-cloud-off', !!off[b.dataset.view]));
    const cur = STS.view(); if (cur && off[cur]) { const b = document.querySelector('#nav-tabs .nav-tab[data-view]:not(.sx-cloud-off):not(.sx-closed):not(.sx-home-tab)'); if (b) { b.click(); } }
  }

  // ---------------- messages, overlays ----------------
  function showMessage(m) {
    const lvl = m.level || 'info';
    STS.dialog({ title: m.title || 'Message from DirectFN', className: 'sx-msg sx-msg-' + lvl, body: m.body || '', width: 460, buttons: [{ label: 'OK', primary: true }] });
  }
  const OV = {};
  function overlay(id, on, title, text, link) {
    if (!on) { if (OV[id]) { OV[id].remove(); delete OV[id]; } return; }
    if (OV[id]) { OV[id].querySelector('.sx-ov-t').textContent = title; OV[id].querySelector('.sx-ov-m').textContent = text; return; }
    const box = STS.el('div', { class: 'sx-ov' }, [STS.el('div', { class: 'sx-ov-card' }, [STS.el('div', { class: 'sx-ov-ic', text: id === 'maint' ? '🛠' : id === 'version' ? '⬆' : '⛔' }), STS.el('div', { class: 'sx-ov-t', text: title }), STS.el('div', { class: 'sx-ov-m', text: text }),
      link ? STS.el('a', { class: 'sx-btn sx-primary', href: link, target: '_blank', rel: 'noopener', text: 'Download' }) : null])]);
    STS.layer().appendChild(box); STS.anim.in(box, 'fade'); OV[id] = box;
  }
  function applyBlock() {
    overlay('block', !!C.blocked, 'Access blocked', 'This installation has been blocked by DirectFN. Contact support.');
    overlay('ublock', !!(C.userAdmin && C.userAdmin.status === 'blocked'), 'Access blocked', 'Your account has been blocked by DirectFN. Contact support.');
  }

  // ---------------- commands ----------------
  const seen = Object.assign({ ids: {}, max: 0 }, STS.store.get('sts.cloud.seen', {}) || {});
  function onCommands(all, scope) {
    Object.keys(all || {}).sort().forEach((id) => {
      const c = all[id]; if (!c || seen.ids[id]) { return; }
      seen.ids[id] = 1; const keys = Object.keys(seen.ids); if (keys.length > 300) { keys.slice(0, keys.length - 300).forEach((k) => delete seen.ids[k]); }
      STS.store.set('sts.cloud.seen', seen);
      const old = Date.now() - (c.at || 0) > 24 * 3600 * 1000;
      let p = {}; try { p = c.payload ? JSON.parse(c.payload) : {}; } catch (e) { p = {}; }
      try {
        if (c.type === 'message') { if (!c.until || c.until > Date.now()) { showMessage(c); } } else if (old) { /* stale one-shot command */ } else if (c.type === 'logout') { const w = STS.inst('watch'); if (w && w.__apiLogout) { w.__apiLogout(); } setUser('', 'demo'); STS.toast('Signed out by DirectFN', 'warning'); } else if (c.type === 'reload') { setTimeout(() => location.reload(), 600); } else if (c.type === 'theme') { if (p.theme) { STS.theme.set(p.theme); } } else if (c.type === 'view') { if (p.view) { STS.open(p.view); } if (p.symbol) { STS.link.set('all', String(p.symbol), 'admin'); } } else if (c.type === 'functions') { Object.keys(p).forEach((k) => { C.userAdmin.functions = C.userAdmin.functions || {}; C.userAdmin.functions[k] = !!p[k]; }); applyFunctions(); } else if (c.type === 'refresh') { openUserStreams(); } else if (c.type === 'wipe-cache') { ['sts.cloud.queue'].forEach((k) => STS.store.del(k)); } else if (c.type === 'block') { C.blocked = C.blocked || { at: Date.now() }; applyBlock(); } else if (c.type === 'unblock') { C.blocked = null; applyBlock(); }
      } catch (e) { console.error('[STS cloud] command', e); }
      enqueue('PUT', 'devices/' + C.uid + '/acks/' + id, TS);
      C.event('command', { id, type: c.type, scope });
    });
  }

  function openUserStreams() {
    if (!C.key) { return; }
    stream('userctl', 'userctl/' + C.key, '', (d) => onCommands(d, 'user'));
    stream('uadmin', 'users/' + C.key + '/admin', '', (d) => { C.userAdmin = d || {}; applyFunctions(); applyBlock(); });
    stream('ledger', 'ledger/' + C.key, '', (d) => { C.ledger = d || {}; paintWalletBtn(); STS.emit('wallet', wallet()); if (walletDlg) { walletDlg.repaint(); } });
    stream('orders', 'orders/' + C.key, '', (d) => { C.orders = d || {}; });
  }

  // ---------------- money: wallet + paper orders ----------------
  const r2 = (x) => Math.round(x * 100) / 100;
  function wallet() {
    const rows = Object.keys(C.ledger || {}).map((k) => Object.assign({ id: k }, C.ledger[k])).sort((a, b) => (b.t || 0) - (a.t || 0));
    let cash = 0; let billing = 0; const pos = {};
    rows.forEach((r) => {
      if (r.account === 'cash') { cash += Number(r.amount) || 0; } else { billing += Number(r.amount) || 0; }
      if ((r.type === 'buy' || r.type === 'sell') && r.symbol) {
        const p = pos[r.symbol] || (pos[r.symbol] = { symbol: r.symbol, qty: 0, cost: 0 });
        if (r.type === 'buy') { p.cost += Math.abs(r.amount); p.qty += Number(r.qty) || 0; } else { const q = Number(r.qty) || 0; const avg = p.qty ? p.cost / p.qty : 0; p.qty -= q; p.cost -= avg * q; }
      }
    });
    const holdings = Object.values(pos).filter((p) => p.qty > 0.0000001).map((p) => ({ symbol: p.symbol, qty: p.qty, avg: p.qty ? p.cost / p.qty : 0, last: priceOf(p.symbol) }));
    return { cash: r2(cash), billing: r2(billing), rows, holdings };
  }
  function quoteRow(sym) {
    const w = STS.inst('watch'); let rows = null;
    try { rows = w && w.quotes ? w.quotes() : null; } catch (e) { rows = null; }
    if (!rows || !rows.length) { const F = window.__stsFeed; rows = F && F.rows; }
    return (rows || []).find((r) => String(r[0]) === String(sym)) || null;
  }
  function priceOf(sym) { const r = quoteRow(sym); const v = r ? Number(r[3]) : NaN; return isFinite(v) && v > 0 ? v : null; }
  const trading = () => Object.assign({ enabled: true, paperOnly: true, maxOrderValue: 0, feePct: 0.155, minFee: 0, currency: 'SAR' }, ((C.config || {}).app || {}).trading || {});
  const feeOf = (value) => { const t = trading(); return r2(Math.max(Number(t.minFee) || 0, value * (Number(t.feePct) || 0) / 100)); };

  // place a paper order: fills at once at the market price (or the limit if it is marketable)
  C.order = async function order(o) {
    if (!C.uid || !C.key) { throw new Error('Waiting for the server…'); }
    const t = trading();
    if (t.enabled === false || STS.features.remote.trading === false) { throw new Error('Trading is turned off by DirectFN.'); }
    if (C.blocked || (C.userAdmin && C.userAdmin.status === 'blocked')) { throw new Error('Your account has been blocked by DirectFN. Contact support.'); }
    const sym = String(o.symbol || '').trim().toUpperCase(); const qty = Math.floor(Number(o.qty)); const side = o.side === 'sell' ? 'sell' : 'buy';
    if (!sym || !(qty > 0)) { throw new Error('Type a symbol and a quantity.'); }
    const mkt = priceOf(sym); const lim = Number(o.price) || 0;
    let px = o.type === 'limit' && lim > 0 ? lim : mkt;
    if (!px) { throw new Error('No price for this symbol yet.'); }
    if (o.type === 'limit' && mkt && ((side === 'buy' && lim < mkt) || (side === 'sell' && lim > mkt))) { px = null; }
    const value = px ? r2(qty * px) : r2(qty * lim); const fee = feeOf(value);
    const lim2 = Number(((C.userAdmin || {}).limits || {}).maxOrderValue) || Number(t.maxOrderValue) || 0;
    if (lim2 && value > lim2) { throw new Error('Order value above the limit set by DirectFN.'); }
    const w = wallet();
    if (side === 'buy' && value + fee > w.cash + 0.001) { throw new Error('Not enough cash for this order.' + (w.cash <= 0 ? ' ' + STS.i18n.t('Ask DirectFN to fund your account.') : '')); }
    if (side === 'sell') { const h = w.holdings.find((x) => x.symbol === sym); if (!h || h.qty < qty) { throw new Error('You do not hold enough shares to sell.'); } }
    const id = pid(); const row = quoteRow(sym);
    const ord = { t: TS, symbol: sym, side, qty, price: px || lim, type: o.type === 'limit' ? 'limit' : 'market', status: px ? 'filled' : 'open', filledQty: px ? qty : 0, avgPrice: px || 0, value, fee: px ? fee : 0, src: String(o.src || 'ticket').slice(0, 24), dev: C.uid };
    if (row && row[1]) { ord.name = String(row[1]).slice(0, 120); }
    if (o.sl) { ord.sl = Number(o.sl); } if (o.tp) { ord.tp = Number(o.tp); }
    await api('PUT', 'orders/' + C.key + '/' + id, ord);
    if (px) {
      await api('PUT', 'ledger/' + C.key + '/' + id + 'a', { t: TS, type: side, account: 'cash', amount: side === 'buy' ? -value : value, currency: t.currency || 'SAR', symbol: sym, qty, price: px, orderId: id, src: 'app', by: C.uid, dev: C.uid });
      if (fee > 0) { await api('PUT', 'ledger/' + C.key + '/' + id + 'b', { t: TS, type: 'fee', account: 'cash', amount: -fee, currency: t.currency || 'SAR', symbol: sym, orderId: id, src: 'app', by: C.uid, dev: C.uid }); }
    }
    C.event('order', { id, sym, side, qty, px: px || lim, status: ord.status });
    STS.emit(px ? 'fill' : 'order', { order: Object.assign({ id }, ord) });
    return Object.assign({ id }, ord);
  };
  C.wallet = wallet;

  // 2.4.3: order protection — one order on its way at a time (double clicks on Place order), and the same order
  // (symbol, side, quantity, type, price) is not sent twice within 5 s. Every order keeps its own unique id (pid()).
  {
    const order0 = C.order; let busy = null; const recent = [];
    const M1 = 'An order is already being sent — wait for it to finish.'; const M2 = 'The same order was sent a moment ago, so it was not sent again. Wait 5 seconds to send it again.';
    if (STS.i18n && STS.i18n.add) { const d = {}; d[M1] = 'يوجد أمر قيد الإرسال — انتظر حتى ينتهي.'; d[M2] = 'تم إرسال نفس الأمر قبل لحظات، لذلك لم يُرسل مرة أخرى. انتظر 5 ثوانٍ لإرساله مجدداً.'; STS.i18n.add(d); }
    C.order = function order(o) {
      const sig = [String((o && o.symbol) || '').trim().toUpperCase(), o && o.side === 'sell' ? 'sell' : 'buy', Math.floor(Number(o && o.qty) || 0), (o && o.type) || '', Number(o && o.price) || 0].join('|');
      if (busy) { return Promise.reject(new Error(M1)); }
      const now = Date.now(); while (recent.length && now - recent[0].at > 5000) { recent.shift(); }
      if (recent.some((r) => r.sig === sig)) { return Promise.reject(new Error(M2)); }
      const pr = Promise.resolve().then(() => order0(o));
      busy = pr; const end = () => { busy = null; };
      return pr.then((r) => { end(); recent.push({ sig, at: Date.now() }); return r; }, (e) => { end(); throw e; });
    };
  }

  // ticket + wallet window
  let walletDlg = null;
  C.ticket = function ticket(sym, side) {
    const t = trading();
    const s = STS.el('input', { class: 'sx-input', value: sym || STS.link.get('all') || '', placeholder: '1120' });
    const q = STS.el('input', { class: 'sx-input', type: 'number', min: '1', step: '1', value: '100' });
    const ty = STS.el('select', { class: 'sx-select' }, [STS.el('option', { value: 'market', text: 'Market' }), STS.el('option', { value: 'limit', text: 'Limit' })]);
    const p = STS.el('input', { class: 'sx-input', type: 'number', step: '0.01', disabled: true });
    let sd = side === 'sell' ? 'sell' : 'buy';
    const bBuy = STS.el('button', { type: 'button', class: 'sx-btn' }, 'Buy'); const bSell = STS.el('button', { type: 'button', class: 'sx-btn' }, 'Sell');
    const sum = STS.el('div', { class: 'sx-tk-sum' });
    const paintSide = () => { bBuy.className = 'sx-btn' + (sd === 'buy' ? ' sx-buy' : ''); bSell.className = 'sx-btn' + (sd === 'sell' ? ' sx-sell' : ''); calc(); };
    const calc = () => {
      const px = ty.value === 'limit' ? Number(p.value) : priceOf(s.value.trim().toUpperCase()); if (ty.value !== 'limit') { p.value = px ? px.toFixed(2) : ''; }
      const v = (Number(q.value) || 0) * (px || 0); const f = feeOf(v); const w = wallet();
      sum.textContent = ''; [['Price', px ? STS.fmt.num(px) : '—'], ['Value', STS.fmt.num(v)], ['Fee', STS.fmt.num(f)], ['Total', STS.fmt.num(sd === 'buy' ? v + f : v - f)], ['Cash balance', STS.fmt.sar(w.cash)]].forEach((x) => sum.appendChild(STS.el('div', { class: 'sx-tk-row' }, [STS.el('span', { class: 'sx-muted', text: x[0] }), STS.el('b', { class: 'sx-num', text: x[1] })])));
    };
    bBuy.onclick = () => { sd = 'buy'; paintSide(); }; bSell.onclick = () => { sd = 'sell'; paintSide(); };
    ty.onchange = () => { p.disabled = ty.value !== 'limit'; calc(); };
    [s, q, p].forEach((i) => i.addEventListener('input', calc));
    const body = STS.el('div', { class: 'sx-ticket' }, [
      STS.el('div', { class: 'sx-row sx-tk-side' }, [bBuy, bSell]),
      STS.el('label', { class: 'sx-field' }, [STS.el('span', { text: 'Symbol' }), s]),
      STS.el('div', { class: 'sx-row', style: 'flex-wrap:nowrap' }, [STS.el('label', { class: 'sx-field', style: 'flex:1' }, [STS.el('span', { text: 'Quantity' }), q]), STS.el('label', { class: 'sx-field', style: 'flex:1' }, [STS.el('span', { text: 'Order type' }), ty]), STS.el('label', { class: 'sx-field', style: 'flex:1' }, [STS.el('span', { text: 'Price' }), p])]),
      sum, STS.el('div', { class: 'sx-muted', style: 'font-size:11.5px;margin-top:8px', text: t.enabled === false ? 'Trading is turned off by DirectFN.' : 'Paper trading — every order and every riyal is recorded on the DirectFN server.' }),
    ]);
    paintSide();
    STS.dialog({ title: 'Trade', body, width: 440, buttons: [{ label: 'Cancel' }, { label: 'Place order', primary: true, run: (close) => {
      C.order({ symbol: s.value, side: sd, qty: q.value, type: ty.value, price: p.value, src: 'ticket' }).then((o) => { STS.toast(STS.i18n.t('Order filled') + ' · ' + o.side.toUpperCase() + ' ' + o.qty + ' ' + o.symbol + ' @ ' + STS.fmt.num(o.avgPrice || o.price), 'success'); close(); }).catch((e) => STS.toast(STS.i18n.t(e.message), 'error'));
      return false;
    } }] });
  };
  const TYPE = { deposit: 'Deposit', withdraw: 'Withdraw', buy: 'Buy', sell: 'Sell', fee: 'Fee', dividend: 'Dividend', adjust: 'Adjustment', payment: 'Payment', refund: 'Refund', credit: 'Credit' };
  C.openWallet = function openWallet() {
    if (walletDlg) { return; }
    const host = STS.el('div', { class: 'sx-wallet' });
    let tab = 'hold';
    const repaint = () => {
      const w = wallet(); host.textContent = '';
      host.appendChild(STS.el('div', { class: 'sx-wl-top' }, [STS.el('div', {}, [STS.el('div', { class: 'sx-muted', text: 'Cash balance' }), STS.el('div', { class: 'sx-wl-bal sx-num', text: STS.fmt.sar(w.cash) })]),
        STS.el('div', { class: 'sx-row' }, [STS.el('button', { type: 'button', class: 'sx-btn sx-buy', text: 'Buy', on: { click: () => C.ticket('', 'buy') } }), STS.el('button', { type: 'button', class: 'sx-btn sx-sell', text: 'Sell', on: { click: () => C.ticket('', 'sell') } })])]));
      const tabs = STS.el('div', { class: 'sx-tabs' }, [['hold', 'Holdings'], ['tx', 'Transactions']].map((x) => STS.el('button', { type: 'button', class: 'sx-tab', 'aria-selected': String(tab === x[0]), text: x[1], on: { click: () => { tab = x[0]; repaint(); } } })));
      host.appendChild(tabs);
      const box = STS.el('div', { class: 'sx-wl-list' }); host.appendChild(box);
      if (tab === 'hold') {
        if (!w.holdings.length) { box.appendChild(STS.el('div', { class: 'sx-muted sx-empty', text: 'No holdings yet.' })); return; }
        box.appendChild(STS.el('table', { class: 'sx-table' }, [STS.el('tr', {}, ['Symbol', 'Shares', 'Avg cost', 'Price', 'Market value', ''].map((h, i) => STS.el('th', { class: i && i < 5 ? 'r' : '', text: h }))),
          ...w.holdings.map((h) => { const mv = h.last ? h.qty * h.last : null; const pl = mv != null ? mv - h.qty * h.avg : 0; return STS.el('tr', {}, [STS.el('td', { text: h.symbol }), STS.el('td', { class: 'r', text: STS.fmt.int(h.qty) }), STS.el('td', { class: 'r', text: STS.fmt.num(h.avg) }), STS.el('td', { class: 'r', text: h.last ? STS.fmt.num(h.last) : '—' }), STS.el('td', { class: 'r ' + (pl > 0 ? 'sx-up' : pl < 0 ? 'sx-dn' : ''), text: mv != null ? STS.fmt.num(mv) : '—' }), STS.el('td', {}, STS.el('button', { type: 'button', class: 'sx-btn sx-sm', text: 'Sell', on: { click: () => C.ticket(h.symbol, 'sell') } }))]); })]));
      } else {
        if (!w.rows.length) { box.appendChild(STS.el('div', { class: 'sx-muted sx-empty', text: 'No transactions yet.' })); return; }
        box.appendChild(STS.el('table', { class: 'sx-table' }, [STS.el('tr', {}, ['Time', 'Type', 'Symbol', 'Quantity', 'Price', 'Amount', 'Note'].map((h, i) => STS.el('th', { class: i >= 3 && i <= 5 ? 'r' : '', text: h }))),
          ...w.rows.slice(0, 300).map((r) => STS.el('tr', {}, [STS.el('td', { text: r.t ? STS.fmt.date(r.t) + ' ' + STS.fmt.time(r.t) : '' }), STS.el('td', { text: TYPE[r.type] || r.type }), STS.el('td', { text: r.symbol || '' }), STS.el('td', { class: 'r', text: r.qty ? STS.fmt.int(r.qty) : '' }), STS.el('td', { class: 'r', text: r.price ? STS.fmt.num(r.price) : '' }), STS.el('td', { class: 'r sx-num ' + (r.amount > 0 ? 'sx-up' : r.amount < 0 ? 'sx-dn' : ''), text: STS.fmt.chg(r.amount) }), STS.el('td', { class: 'sx-muted', text: r.note || '' })]))]));
      }
    };
    repaint();
    const d = STS.dialog({ title: 'Wallet', body: host, width: 720, modal: false, onClose: () => { walletDlg = null; } });
    walletDlg = { repaint, close: d.close };
  };

  // ---------------- top-bar: server pill + wallet ----------------
  let pill = null; let wbtn = null;
  function paintPill() {
    if (!pill) { return; }
    const s = C.state; pill.className = 'sx-cloud-pill sx-c-' + s;
    pill.title = s === 'online' ? 'Connected to the STS server' : s === 'offline' ? 'STS server unreachable — the app keeps working' : 'Connecting to the STS server…';
  }
  function paintWalletBtn() { if (!wbtn) { return; } const w = wallet(); wbtn.querySelector('b').textContent = STS.fmt.num(w.cash); wbtn.style.display = (C.config.features || {}).wallet === false ? 'none' : ''; }
  STS.ready(() => {
    const navEl = document.getElementById('nav'); const lang = document.getElementById('nav-lang');
    pill = STS.el('span', { class: 'sx-cloud-pill', text: '●' });
    wbtn = STS.el('button', { type: 'button', class: 'sx-wallet-btn', title: 'Wallet', on: { click: () => C.openWallet() } }, [STS.el('span', { text: '💼' }), STS.el('b', { class: 'sx-num', text: '0.00' })]);
    const anchor = document.getElementById('sx-theme-btn') || lang;
    if (anchor && anchor.parentNode) { anchor.parentNode.insertBefore(wbtn, anchor); anchor.parentNode.insertBefore(pill, anchor); } else if (navEl) { navEl.appendChild(wbtn); navEl.appendChild(pill); }
    paintPill();
    STS.ctxItems.add({ id: 'cloud-buy', label: 'Buy', group: 'trade', run: (sym) => C.ticket(sym, 'buy') });
    STS.ctxItems.add({ id: 'cloud-sell', label: 'Sell', group: 'trade', run: (sym) => C.ticket(sym, 'sell') });
  });

  // ---------------- sign-in hooks (DFN Client API connector in Market Watch) ----------------
  const W = typeof VIEWS !== 'undefined' && VIEWS.watch && VIEWS.watch.cls && VIEWS.watch.cls.prototype;
  if (W && W.__apiLogin && !W.__stsCloud) {
    const li = W.__apiLogin; const lo = W.__apiLogout;
    W.__apiLogin = function (user, pass) {
      const p = li.apply(this, arguments);
      Promise.resolve(p).then((ok) => { const u = user || (window.__stsVault || {}).user || ''; if (ok) { setUser(u, 'live'); C.event('signin', { user: u }); STS.emit('signin', { user: u }); } else { C.event('signin-failed', { user: u }); } }).catch(() => { });
      return p;
    };
    W.__apiLogout = function () { const r = lo.apply(this, arguments); if (C.mode === 'live') { C.event('signout', { user: C.dfnUser }); setUser('', 'demo'); STS.emit('signout', {}); } return r; };
    W.__stsCloud = 1;
  }
  STS.on('view', (v) => { C.event('view', { id: v.id }); beat(); });
  window.addEventListener('error', (e) => { if (C.errN = (C.errN || 0) + 1, C.errN <= 20) { C.event('error', { m: String(e.message || '').slice(0, 300), s: String(e.filename || '').slice(-60), l: e.lineno }); } });

  // ---------------- start ----------------
  async function start() {
    try {
      setState('connecting');
      await token();
      C.uid = dev().uid;
      const info = deviceInfo(); const fs = await api('GET', 'devices/' + C.uid + '/info/firstSeen').catch(() => null);
      info.firstSeen = fs || Date.now();
      await api('PUT', 'devices/' + C.uid + '/info', info);
      setState('online');
      stream('config', 'config', '', onConfig);
      stream('control', 'control/' + C.uid, '', (d) => onCommands(d, 'device'));
      stream('blocked', 'blocked/' + C.uid, '', (d) => { C.blocked = d; applyBlock(); });
      stream('broadcast', 'broadcast', 'orderBy=%22at%22&limitToLast=20', (d) => {
        const shown = STS.store.get('sts.cloud.bc', {}) || {}; let ch = false;
        Object.keys(d || {}).sort().forEach((id) => { const m = d[id]; if (!m || shown[id]) { return; } shown[id] = 1; ch = true; if ((!m.until || m.until > Date.now()) && Date.now() - (m.at || 0) < 7 * 864e5) { showMessage(m); } });
        if (ch) { STS.store.set('sts.cloud.bc', shown); }
      });
      const vault = window.__stsVault || {};
      await setUser(C.dfnUser || '', C.dfnUser ? 'live' : (vault.user ? 'live' : 'demo'));
      C.event('start', { v: VER, shell: info.shell });
      startBeat(); flush();
    } catch (e) {
      console.warn('[STS cloud] start failed:', e.message); setState('offline', e.message);
      setTimeout(start, Math.min(120000, (C.retry = (C.retry || 5000) * 2)));
    }
  }
  STS.ready(() => setTimeout(start, 400));
})();

