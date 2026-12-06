
(function () {
  const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  const ONE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  const PATHS = new Map();
  function getPath(scope, path) {
    let parts = PATHS.get(path);
    if (!parts) { const p = path.trim(); parts = p === 'true' ? true : p === 'false' ? false : p.split('.'); PATHS.set(path, parts); }
    if (parts === true || parts === false) { return parts; }
    let v;
    for (let i = scope.length - 1; i >= 0; i--) { if (scope[i] && parts[0] in scope[i]) { v = scope[i][parts[0]]; break; } }
    for (let k = 1; k < parts.length; k++) { if (v == null) { return undefined; } v = v[parts[k]]; }
    return v;
  }
  const ONES = new Map();
  function interp(str, scope) {
    let m = ONES.get(str); if (m === undefined) { const x = str.match(ONE); m = x ? x[1] : null; ONES.set(str, m); }
    if (m !== null) { return getPath(scope, m); }
    return str.replace(HOLE, (_, p) => { const v = getPath(scope, p); return v == null ? '' : String(v); });
  }
  function renderNode(node, scope, out) {
    if (node.nodeType === 3) {
      const t = node.nodeValue;
      if (t.indexOf('{{') < 0) { out.appendChild(document.createTextNode(t)); return; }
      const v = interp(t, scope);
      out.appendChild(document.createTextNode(v == null ? '' : String(v)));
      return;
    }
    if (node.nodeType !== 1) { return; }
    const tag = node.localName;
    if (tag === 'sc-for') {
      const list = interp(node.getAttribute('list') || '', scope) || [];
      const as = node.getAttribute('as');
      list.forEach((item) => { const o = {}; o[as] = item; const s = scope.concat([o]); node.childNodes.forEach((c) => renderNode(c, s, out)); });
      return;
    }
    if (tag === 'sc-if') {
      if (interp(node.getAttribute('value') || '', scope)) { node.childNodes.forEach((c) => renderNode(c, scope, out)); }
      return;
    }
    const el = node.cloneNode(false);
    Array.from(node.attributes).forEach((a) => {
      const name = a.name; const val = a.value;
      if (name.indexOf('hint-') === 0) { el.removeAttribute(name); return; }
      if (/^on[a-z]+$/.test(name)) {
        el.removeAttribute(name);
        const fn = interp(val, scope);
        if (typeof fn === 'function') {
          let ev = name.slice(2);
          if (ev === 'change' && ((el.localName === 'input' && el.type !== 'checkbox' && el.type !== 'file') || el.localName === 'textarea')) { ev = 'input'; }
          (el.__h || (el.__h = {}))[ev] = fn;
        }
        return;
      }
      if (val.indexOf('{{') < 0) { return; }
      const v = interp(val, scope);
      if (name === 'checked') { el.removeAttribute(name); el.checked = !!v; return; }
      if (name === 'value') { el.setAttribute('value', v == null ? '' : v); el.value = v == null ? '' : v; return; }
      if (v == null || (v === false && name.indexOf('aria-') !== 0)) { el.removeAttribute(name); return; }
      el.setAttribute(name, String(v));
    });
    node.childNodes.forEach((c) => renderNode(c, scope, el));
    out.appendChild(el);
  }
  // ---- virtual nodes: render to plain objects, then patch the live DOM (fast; keeps focus, scroll and hover) ----
  function attrsOf(node) {
    if (!node.__A) { node.__A = Array.from(node.attributes).map((a) => ({ n: a.name, v: a.value, dyn: a.value.indexOf('{{') >= 0, on: /^on[a-z]+$/.test(a.name), hint: a.name.indexOf('hint-') === 0 })); }
    return node.__A;
  }
  function renderV(node, scope, out) {
    if (node.nodeType === 3) {
      const t = node.nodeValue;
      if (t.indexOf('{{') < 0) { out.push({ x: t }); return; }
      const v = interp(t, scope); out.push({ x: v == null ? '' : String(v) }); return;
    }
    if (node.nodeType !== 1) { return; }
    const tag = node.localName;
    if (tag === 'sc-for') {
      const list = interp(node.getAttribute('list') || '', scope) || [];
      const as = node.getAttribute('as'); const ch = node.childNodes;
      for (let k = 0; k < list.length; k++) { const o = {}; o[as] = list[k]; const sc = scope.concat([o]); for (let j = 0; j < ch.length; j++) { renderV(ch[j], sc, out); } }
      return;
    }
    if (tag === 'sc-if') {
      if (interp(node.getAttribute('value') || '', scope)) { const ch = node.childNodes; for (let j = 0; j < ch.length; j++) { renderV(ch[j], scope, out); } }
      return;
    }
    const v = { t: tag, ns: node.namespaceURI, a: {}, h: null, c: [], ty: node.localName === 'input' ? (node.getAttribute('type') || 'text') : '' };
    const A = attrsOf(node);
    for (let i = 0; i < A.length; i++) {
      const a = A[i]; if (a.hint) { continue; }
      if (a.on) {
        const fn = interp(a.v, scope);
        if (typeof fn === 'function') {
          let ev = a.n.slice(2);
          if (ev === 'change' && ((tag === 'input' && v.ty !== 'checkbox' && v.ty !== 'file') || tag === 'textarea')) { ev = 'input'; }
          (v.h || (v.h = {}))[ev] = fn;
        }
        continue;
      }
      if (!a.dyn) { v.a[a.n] = a.v; continue; }
      const val = interp(a.v, scope);
      if (a.n === 'checked') { v.ck = !!val; continue; }
      if (a.n === 'value') { v.val = val == null ? '' : String(val); v.a.value = v.val; continue; }
      if (val == null || (val === false && a.n.indexOf('aria-') !== 0)) { continue; }
      v.a[a.n] = String(val);
    }
    if (v.a.type && tag === 'input') { v.ty = v.a.type; }
    const ch = node.childNodes; for (let j = 0; j < ch.length; j++) { renderV(ch[j], scope, v.c); }
    out.push(v);
  }
  function createV(v) {
    if (v.x !== undefined) { return document.createTextNode(v.x); }
    const el = v.ns && v.ns !== 'http://www.w3.org/1999/xhtml' ? document.createElementNS(v.ns, v.t) : document.createElement(v.t);
    for (const k in v.a) { el.setAttribute(k, v.a[k]); }
    if (v.val !== undefined) { el.value = v.val; }
    if (v.ck !== undefined) { el.checked = v.ck; }
    el.__h = v.h; if (v.h) { wire(el); }
    for (let i = 0; i < v.c.length; i++) { el.appendChild(createV(v.c[i])); }
    return el;
  }
  function patchV(o, v) {
    const oa = o.attributes; for (let i = oa.length - 1; i >= 0; i--) { const a = oa[i].name; if (!(a in v.a)) { o.removeAttribute(a); } }
    for (const k in v.a) { if (o.getAttribute(k) !== v.a[k]) { o.setAttribute(k, v.a[k]); } }
    if (v.val !== undefined && o !== document.activeElement && o.value !== v.val) { o.value = v.val; }
    if (v.ck !== undefined && o.checked !== v.ck) { o.checked = v.ck; }
    o.__h = v.h; if (v.h) { wire(o); }
    kidsV(o, v.c);
  }
  function kidsV(op, list) {
    const ok = op.childNodes;
    for (let i = 0; i < list.length; i++) {
      const n = list[i]; const o = ok[i];
      if (!o) { op.appendChild(createV(n)); continue; }
      if (n.x !== undefined) { if (o.nodeType === 3) { if (o.nodeValue !== n.x) { o.nodeValue = n.x; } } else { op.replaceChild(createV(n), o); } continue; }
      if (o.nodeType !== 1 || o.localName !== n.t || (n.t === 'input' && o.type !== n.ty)) { op.replaceChild(createV(n), o); continue; }
      patchV(o, n);
    }
    while (ok.length > list.length) { op.removeChild(op.lastChild); }
  }
  function H(e) { const f = this.__h && this.__h[e.type]; if (f) { return f.call(this, e); } }
  function wire(el) { const h = el.__h; if (!h) { return; } const r = el.__hr || (el.__hr = {}); for (const t in h) { if (!r[t]) { r[t] = 1; el.addEventListener(t, H); } } }
  function wireAll(root) { if (root.__h) { wire(root); } const all = root.querySelectorAll ? root.querySelectorAll('*') : []; for (let i = 0; i < all.length; i++) { if (all[i].__h) { wire(all[i]); } } }
  function patch(o, n) {
    // o: live element, n: freshly rendered element of the same tag
    const oa = o.attributes; for (let i = oa.length - 1; i >= 0; i--) { const a = oa[i].name; if (!n.hasAttribute(a)) { o.removeAttribute(a); } }
    const na = n.attributes; for (let i = 0; i < na.length; i++) { const a = na[i]; if (o.getAttribute(a.name) !== a.value) { o.setAttribute(a.name, a.value); } }
    const tag = o.localName;
    if (tag === 'input' || tag === 'textarea' || tag === 'select') {
      if (o !== document.activeElement && o.value !== n.value) { o.value = n.value; }
      if (o.checked !== n.checked) { o.checked = n.checked; }
    }
    o.__h = n.__h; if (n.__h) { wire(o); }
    kids(o, n);
  }
  function kids(op, np) {
    const nk = Array.prototype.slice.call(np.childNodes); const ok = op.childNodes;
    for (let i = 0; i < nk.length; i++) {
      const n = nk[i]; const o = ok[i];
      if (!o) { op.appendChild(n); wireAll(n); continue; }
      if (o.nodeType !== n.nodeType || (o.nodeType === 1 && o.localName !== n.localName) || (o.nodeType === 1 && o.localName === 'input' && o.type !== n.type)) { op.replaceChild(n, o); wireAll(n); continue; }
      if (o.nodeType === 3 || o.nodeType === 8) { if (o.nodeValue !== n.nodeValue) { o.nodeValue = n.nodeValue; } continue; }
      patch(o, n);
    }
    while (ok.length > nk.length) { op.removeChild(op.lastChild); }
  }
  function pathOf(el, root) { const p = []; while (el && el !== root) { const par = el.parentNode; if (!par) { return null; } p.unshift(Array.prototype.indexOf.call(par.children, el)); el = par; } return p; }
  function byPath(root, p) { let el = root; for (const i of p) { if (!el || !el.children[i]) { return null; } el = el.children[i]; } return el; }

  let current = null;
  // Screen tabs: "US Market" is Market Watch on its US list, so Market Watch shows as pressed only on the other lists.
  function syncNav(id) {
    const cur = id || current; const w = VIEWS.watch && VIEWS.watch.inst; const usOn = cur === 'watch' && !!w && ((w.state || {}).list === 'us');
    document.querySelectorAll('.nav-tab').forEach((b) => { const v = b.dataset.view; b.setAttribute('aria-pressed', (v === 'us' ? usOn : v === cur && !(v === 'watch' && usOn)) ? 'true' : 'false'); });
  }
  function mount(id) {
    const v = VIEWS[id]; if (!v) { return; }
    document.getElementById('helmet').textContent = v.css;
    syncNav(id);
    const host = document.getElementById('app');
    const tpl = document.getElementById('tpl-' + id).content;
    if (!v.inst) { v.inst = new v.cls(); }
    const comp = v.inst;
    let rendering = false; let again = false;
    comp.__render = () => {
      if (current !== id) { return; }
      if (rendering) { again = true; return; }
      rendering = true;
      const phd = window.__stsPh ? window.__stsPh('screen render ' + id) : null;   // 2.5.1: told to the freeze watcher
      try {
      const scrolls = [];
      const act = document.activeElement; let focusPath = null; let caret = null;
      if (act && host.contains(act)) { focusPath = pathOf(act, host); if (act.localName === 'input') { try { caret = act.selectionStart; } catch (err) { caret = null; } } }
      const t0 = performance.now(); comp.__dirty = false;
      let vals;
      try { vals = comp.renderVals(); } catch (err) { console.error(err); host.textContent = 'Render error: ' + err.message; return; }
      const vl = []; const tc = tpl.childNodes; for (let j = 0; j < tc.length; j++) { renderV(tc[j], [vals], vl); }
      if (host.__mounted !== id) { host.replaceChildren(); host.__mounted = id; }
      kidsV(host, vl);
      scrolls.forEach((s) => { const e = s[0] && byPath(host, s[0]); if (e) { e.scrollTop = s[1]; e.scrollLeft = s[2]; } });
      if (focusPath && !(document.activeElement && host.contains(document.activeElement))) { const e = byPath(host, focusPath); if (e && e.focus) { e.focus({ preventScroll: true }); if (caret != null && e.setSelectionRange) { try { e.setSelectionRange(caret, caret); } catch (err) { } } } }
      const ms = Math.min(2000, performance.now() - t0); comp.__ms = comp.__ms ? comp.__ms * 0.7 + ms * 0.3 : ms;   // 2.4.6: a render that spans the PC's sleep is not a 50-second render
      } finally { rendering = false; if (phd) { phd(); } }
      if (again) { again = false; setTimeout(() => comp.__render(), 0); }
    };
    // Live data (feed, API stream) asks for a render with __renderSoon: renders are merged and paced to the
    // measured render time, and paused while the window is hidden. Clicks and typing still render at once.
    if (!comp.__renderSoon) {
      comp.__renderSoon = () => {
        comp.__dirty = true; if (comp.__soonT) { return; }
        const P = window.__stsPerf || { min: 250, pace: 2.5, max: 2000 };
        const wait = Math.min(P.max, Math.max(P.min, (comp.__ms || 50) * P.pace));
        comp.__soonT = setTimeout(function go() {
          if (document.hidden) { comp.__soonT = setTimeout(go, 1000); return; }
          comp.__soonT = null; if (comp.__dirty && comp.__render) { comp.__render(); }
        }, wait);
      };
    }
    current = id;
    try { document.getElementById('shell').style.minHeight = id === 'chart' ? '1000px' : '600px'; } catch (err) { }
    host.scrollTop = 0;
    window.scrollTo(0, 0);
    comp.__render();
    try { history.replaceState(null, '', '#' + id); } catch (err) { }
  }
  function reset(id) {
    const v = VIEWS[id]; if (!v || !v.inst || current === id) { return; }
    const F = window.__stsFeed; if (F && F.comps) { F.comps = F.comps.filter((c) => c !== v.inst); }
    v.inst = null;
  }
  // Screens switched off in Settings › Functions are hidden from the screen tabs.
  function applyNav() {
    let off = {}; try { off = (JSON.parse(window.localStorage.getItem('sts.settings') || '{}') || {}).off || {}; } catch (err) { off = {}; }
    document.querySelectorAll('.nav-tab').forEach((b) => { b.style.display = off[b.dataset.view] ? 'none' : ''; });
  }
  window.PRO13 = { mount: mount, has: (id) => !!VIEWS[id], reset: reset, ids: () => Object.keys(VIEWS), current: () => current, active: () => VIEWS[current] && VIEWS[current].inst, applyNav: applyNav, syncNav: () => syncNav() };

  // ---------- Desktop app: PRO 12's history archive on this computer. The launcher reads it (read-only) and the
  // charts use it whenever DFN's own history service is not available. ----------
  (function () {
    const D = window.__STS_DESKTOP; window.__stsP12 = { ok: false, st: null };
    if (!D || D.shell === 'web') { return; }
    fetch('/__pro12', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((s) => {
      if (!s) { return; }
      window.__stsP12 = { ok: !!s.found, st: s };
      try { window.dispatchEvent(new CustomEvent('sts-backlog', { detail: { pro12: !!s.found } })); } catch (err) { /* ignore */ }
    }).catch(() => { /* a launcher without the archive reader */ });
  })();

  // ---------- Desktop app: automatic updates. The launcher checks the update feed IT set up and downloads a newer
  // setup; this bar offers "Restart and update". Settings › About shows the status and checks on request. ----------
  (function () {
    const D = window.__STS_DESKTOP; if (!D || D.shell === 'web') { return; }
    const U = window.__stsUpd = { st: null, msg: '', hidden: false };
    let bar = null;
    const btn = (label, primary, fn) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.style.cssText = 'flex:none;height:30px;padding:0 12px;border:0;border-radius:6px;font:600 12.5px system-ui,"Segoe UI",sans-serif;cursor:pointer;' + (primary ? 'background:#F59E0B;color:#111827' : 'background:transparent;color:#D1D5DB');
      b.addEventListener('click', fn); return b;
    };
    const paint = () => {
      const s = U.st || {}; const show = !!U.msg || (!U.hidden && s.state === 'ready');
      if (!show) { if (bar) { bar.style.display = 'none'; } return; }
      if (!bar) {
        bar = document.createElement('div'); bar.setAttribute('role', 'status'); bar.setAttribute('aria-live', 'polite');
        bar.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:12px;box-sizing:border-box;max-width:calc(100vw - 32px);padding:10px 12px 10px 16px;border-radius:10px;background:#111827;color:#F9FAFB;box-shadow:0 10px 30px rgba(0,0,0,.35);font:13px/1.4 system-ui,"Segoe UI",sans-serif';
        document.body.appendChild(bar);
      }
      bar.style.display = 'flex'; bar.replaceChildren();
      const txt = document.createElement('span'); txt.style.cssText = 'min-width:0';
      if (U.msg) { txt.textContent = U.msg; bar.appendChild(txt); if (s.state !== 'installing') { bar.appendChild(btn('Close', false, () => { U.msg = ''; paint(); })); } return; }
      txt.textContent = 'Smart Ticker ' + s.latest + ' is ready to install' + (s.notes ? ': ' + String(s.notes).slice(0, 160) : '.');
      bar.appendChild(txt);
      bar.appendChild(btn('Restart and update', true, () => U.install()));
      bar.appendChild(btn('Later', false, () => { U.hidden = true; paint(); }));
    };
    const get = () => fetch('/__update', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((s) => { if (s) { U.st = s; } paint(); return U.st; }).catch(() => U.st);
    const post = (p) => fetch(p, { method: 'POST', headers: { 'X-STS': '1' } }).then((r) => (r.ok ? r.json() : r.text().then((t) => { throw new Error(t.trim() || 'HTTP ' + r.status); })));
    U.refresh = get;
    U.check = () => post('/__update/check').then((s) => { U.st = s; [1500, 5000, 15000, 45000].forEach((ms) => setTimeout(get, ms)); return s; }).catch(() => get());
    U.install = () => {
      U.msg = 'Installing Smart Ticker ' + ((U.st || {}).latest || '') + '. The app closes and starts again in a moment…'; paint();
      post('/__update/install').then((s) => { U.st = s; paint(); }).catch((e) => { U.msg = 'The update could not start: ' + e.message; paint(); });
    };
    get(); setInterval(get, 10 * 60 * 1000);
  })();
  try {
    const o = JSON.parse(window.localStorage.getItem('sts.settings') || '{}') || {};
    window.__stsPerf = ({ fast: { min: 120, pace: 1.6, max: 1200 }, saver: { min: 1000, pace: 4, max: 4000 } })[o.perf] || { min: 250, pace: 2.5, max: 2000 };
  } catch (err) { window.__stsPerf = { min: 250, pace: 2.5, max: 2000 }; }
  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.getElementById('nav-tabs');
    Object.keys(VIEWS).forEach((id) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'nav-tab'; b.dataset.view = id; b.textContent = VIEWS[id].label;
      b.addEventListener('click', () => {
        mount(id);
        // Market Watch leaves the US list for the list you had before it
        const w = VIEWS.watch && VIEWS.watch.inst; if (id === 'watch' && w && (w.state || {}).list === 'us') { w.setState({ list: w.__listPrev || 'all', qf: 'all' }); syncNav(); }
      });
      nav.appendChild(b);
      if (id === 'watch') {   // US Market: the dedicated tab for the US market watch
        const ub = document.createElement('button');
        ub.type = 'button'; ub.className = 'nav-tab'; ub.dataset.view = 'us'; ub.textContent = 'US Market';
        ub.addEventListener('click', () => {
          mount('watch'); const w = VIEWS.watch && VIEWS.watch.inst;
          if (w) { const cur = (w.state || {}).list || 'all'; if (cur !== 'us') { w.__listPrev = cur; } w.setState({ list: 'us', qf: 'all' }); }
          syncNav();
        });
        nav.appendChild(ub);
      }
    });
    const syncLang = () => { const ar = !!window.__stsI18n && window.__stsI18n.lang === 'ar'; document.querySelectorAll('#nav-lang button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.lang === 'ar') === ar ? 'true' : 'false')); };
    document.querySelectorAll('#nav-lang button').forEach((b) => b.addEventListener('click', () => { if (window.__stsI18n) { window.__stsI18n.set(b.dataset.lang); } syncLang(); }));
    window.addEventListener('sts-lang', syncLang);
    const start = (location.hash || '').slice(1);
    mount(VIEWS[start] ? start : Object.keys(VIEWS)[0]);
    applyNav();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { Object.keys(VIEWS).forEach((k) => { const c = VIEWS[k].inst; if (c && c.__dirty && c.__renderSoon) { c.__renderSoon(); } }); } });
    syncLang();
  });
})();

