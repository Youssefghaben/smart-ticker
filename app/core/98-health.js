/* Smart Ticker 2.5.3 — the graphics driver is no longer asked for its name at the start (a one-off WebGL context; the answer is kept). 2.5.2: a sleeping computer is no longer reported as a frozen page (the watcher's own timer tells them apart). 2.5.1: a freeze watcher in a background thread that writes, while the window is stuck, what it was busy with (2.5.0: what a long freeze was doing (long frames with the script that ran), whether the background service (the launcher) still answers, and a line for every earlier
   session (how it ended) are written to the log. 2.4.9: slow steps and the way the last window ended are written to the log (see below). 2.4.8: crash guard added. 2.4.2: health log for the desktop app (launcher.log): script errors, a short "alive" line every few minutes
   (memory, stream state), the window closing, and a watcher in a background worker that notes when the page stops answering.
   Nothing here changes the app; it only writes lines that show what happened before a crash or a freeze. */
(function () {
  const D = window.__STS_DESKTOP; if (!D || !D.apiBase || window.__stsHealth) { return; } window.__stsHealth = 1;
  // 2.4.8: no canvas can be asked for more than 8192 pixels on a side or 36 million in all (a window or zoom gone wrong could ask for
  // gigabytes of graphics memory and stop the window); the larger ask is cut down and noted in the log
  try {
    const P = HTMLCanvasElement.prototype; let cut = 0;
    ['width', 'height'].forEach((k) => {
      const d = Object.getOwnPropertyDescriptor(P, k); if (!d || !d.set || !d.get) { return; }
      Object.defineProperty(P, k, { configurable: true, enumerable: d.enumerable, get: d.get, set(v) {
        let n = Math.floor(Number(v)); if (!isFinite(n) || n < 0) { n = 0; }
        const o = k === 'width' ? this.height : this.width; const lim = Math.max(1, Math.min(8192, Math.floor(36e6 / Math.max(1, o))));
        if (n > lim) { if (cut++ < 3) { try { fetch(D.apiBase + '/__log', { method: 'POST', headers: { 'Content-Type': 'text/plain', 'X-STS': '1' }, body: 'canvas ' + k + ' ' + n + ' (other side ' + o + ') cut to ' + lim }).catch(() => {}); } catch (e) { /* ignore */ } } n = lim; }
        d.set.call(this, n);
      } });
    });
  } catch (e) { /* ignore */ }
  // 2.4.8: only the main window keeps the breadcrumb: the Pro Chart and pop-up windows inside it are the same page, and each one read the main
  // window's breadcrumb as a "previous session that did not close normally" and overwrote it
  try { if (window.parent !== window || /[?&](solo|embed)=/.test(location.search)) { return; } } catch (e) { return; }
  const mask = (t) => String(t).replace(/eyJ[\w-]{4,}(?:\.[\w-]*){0,2}/g, 'eyJ•••').replace(/("(?:JWT|TOKEN|SID|USER_SESSION|password|pass|pwd)"\s*:\s*")[^"]*/gi, '$1•••');
  const CR = { ok: 0, fail: 0, failN: 0, down: 0 };   // last time the launcher answered / did not answer; failN = failures in a row; down = when it stopped answering (kept in the breadcrumb)
  const post = (t) => { try { fetch(D.apiBase + '/__log', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain', 'X-STS': '1' }, body: mask(String(t).replace(/^app: /, '')).slice(0, 600) }).then(() => { CR.ok = Date.now(); }, () => { CR.fail = Date.now(); }); } catch (e) { /* ignore */ } };
  const mb = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : '?');
  const t0 = Date.now(); const mins = () => Math.round((Date.now() - t0) / 60000);

  // ---- 2.4.8: crash guard ----
  // trail: the last things that happened (kept in the breadcrumb). A step is a piece of work that could stop the window
  // (drawing a chart, working out an indicator): while it runs its name is kept in local storage. If the window dies
  // inside it, the next start finds the name, writes it to the log and switches that feature off instead of repeating it.
  const TR = []; const trail = (w) => { try { TR.push((Math.round((Date.now() - t0) / 100) / 10) + 's ' + String(w).slice(0, 80)); if (TR.length > 30) { TR.shift(); } } catch (e) { /* ignore */ } };
  window.__stsTrail = trail;
  const KS = 'sts.step'; const KB = 'sts.bad'; const KN = 'sts.ban'; const KQ = 'sts.quick';
  const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* blocked */ } };
  const stack = []; const saveSteps = () => { try { const now = Date.now(); for (let i = stack.length - 1; i >= 0; i -= 1) { if (now - stack[i].t > 60000) { stack.splice(i, 1); } }   // a step older than a minute was left open by an error: not "running"
      if (stack.length) { localStorage.setItem(KS, JSON.stringify(stack)); } else { localStorage.removeItem(KS); } } catch (e) { /* blocked */ } };
  const NOOP = () => {}; const SL = { n: 0 };
  // 2.4.9: a step that takes longer than 1.2 s is written to the log with its time (the first 12 per session), whether or not anything stops
  const slow = (e, ms) => { if (SL.n++ < 12) { trail('slow ' + e.k + ' ' + e.d + ' ' + ms + ' ms'); post('app: slow step · ' + e.k + ' ' + e.d + ' took ' + ms + ' ms'); } };
  window.__stsStep = (k, d) => {
    try { const e = { k: String(k), d: String(d || '').slice(0, 60), t: Date.now() }; stack.push(e); saveSteps(); const pe = window.__stsPh ? window.__stsPh(e.k + ' ' + e.d) : null; return () => { if (pe) { pe(); } const i = stack.lastIndexOf(e); if (i >= 0) { stack.splice(i, 1); saveSteps(); } const ms = Date.now() - e.t; if (ms >= 1200) { slow(e, ms); } }; } catch (err) { return NOOP; }
  };
  const guard = window.__stsGuard = {
    safe: false,
    banned: (k) => !!jget(KN, {})[k],
    list: () => Object.keys(jget(KN, {})),
    ban: (k) => { const b = jget(KN, {}); if (!b[k]) { b[k] = Date.now(); jset(KN, b); } trail('switched off: ' + k); },
    reset: () => { try { localStorage.removeItem(KB); localStorage.removeItem(KN); localStorage.setItem(KQ, '0'); } catch (e) { /* blocked */ } },
    status: () => (guard.safe ? 'Safe mode is on' : 'Normal') + (guard.list().length ? ' · switched off: ' + guard.list().join(', ') : ' · nothing switched off'),
  };
  let errN = 0; const seen = {};
  window.addEventListener('error', (e) => {
    if (!e || !e.message) { return; } const k = e.message + e.lineno; if (seen[k] || ++errN > 40) { return; } seen[k] = 1;
    const st = e.error && e.error.stack ? ' · ' + String(e.error.stack).split('\n').slice(1, 3).map((x) => x.trim()).join(' ') : '';
    trail('error ' + e.message); post('app: script error ' + e.message + ' (line ' + e.lineno + ':' + e.colno + ')' + st);
  });
  window.addEventListener('unhandledrejection', (e) => { const m = String((e.reason && (e.reason.message || e.reason)) || ''); if (!m || seen[m] || ++errN > 40) { return; } seen[m] = 1; post('app: unhandled promise ' + m.slice(0, 240)); });
  const alive = () => {
    const A = window.__stsApi || {};
    post('app: alive ' + mins() + ' min · heap ' + mb() + ' · DOM ' + document.getElementsByTagName('*').length + ' nodes · charts ' + document.querySelectorAll('.ssc').length
      + ' · stream ' + (A.status || 'off') + (A.lastMsgAt ? ' · last message ' + Math.round((Date.now() - A.lastMsgAt) / 1000) + ' s ago · ' + (A.wsN || 0) + ' received' : '') + (A.safeSubs ? ' · safe mode' : '')
      + ' · refresh ' + Math.round(A.flushMs || 0) + ' ms · redraw ' + Math.round(((typeof VIEWS !== 'undefined' && VIEWS.watch && VIEWS.watch.inst) || {}).__ms || 0) + ' ms · queue peak ' + (A.mqMax || 0)
      + ' · frames over 300 ms: ' + LF.n + (LF.n ? ' (worst ' + LF.max + ' ms)' : '') + ' · longest task ' + LT.max + ' ms · service ' + (CR.failN >= 3 ? 'NOT answering since ' + new Date(CR.down || CR.fail).toTimeString().slice(0, 8) : CR.ok ? 'answering (' + Math.round((Date.now() - CR.ok) / 1000) + ' s ago)' : 'not asked yet'));
  };
  let n = 0; setInterval(() => { n += 1; if (n <= 10 || n % 5 === 0) { alive(); } }, 120000);   // every 2 minutes for the first 20 minutes, then every 10
  // 2.4.6: once per session, what the market data looks like (how many symbols have a name, DFN's market and instrument
  // codes with a few examples, the fields of the stock definitions): facts for support, nothing about the account
  let told = false;
  const tellT = setInterval(() => {
    if (told) { clearInterval(tellT); return; }
    const A = window.__stsApi || {}; const F = window.__stsFeed || {}; const rows = F.rows || [];
    if (A.status !== 'on' || !rows.length || !A.subAt || Date.now() - A.subAt < 40000) { return; }
    told = true;
    try {
      const by = (k) => { const m = {}; Object.keys(A.cache || {}).forEach((key) => { const q = A.cache[key]; if (!q || q.sym == null || !/\|TDWL$/.test(key)) { return; } const v = String(q[k] == null ? '?' : q[k]); (m[v] = m[v] || []).push(String(q.sym)); }); return Object.keys(m).sort().map((v) => v + ': ' + m[v].length + ' (' + m[v].slice(0, 5).join(' ') + (m[v].length > 5 ? ' …' : '') + ')').join(' · '); };
      const noName = rows.filter((r) => !r[1] || String(r[1]) === String(r[0])).map((r) => r[0]);
      post('app: market data · ' + rows.length + ' Saudi symbols · without a name: ' + noName.length + (noName.length ? ' (' + noName.slice(0, 24).join(' ') + (noName.length > 24 ? ' …' : '') + ')' : ''));
      post('app: market data · market codes · ' + by('mkt'));
      post('app: market data · instrument codes · ' + by('inst'));
      const fk = {}; Object.keys(A.cache || {}).filter((key) => /\|TDWL$/.test(key)).slice(0, 40).forEach((key) => Object.keys(A.cache[key] || {}).forEach((f) => { fk[f] = 1; }));
      post('app: market data · quote fields DFN sends (names only) · ' + Object.keys(fk).sort().join(' '));
      const T0 = window.__stsTickers; if (Array.isArray(T0) && T0.length) { post('app: stock definitions · ' + T0.length + ' · fields: ' + Object.keys(T0[0]).slice(0, 40).join(', ')); }
    } catch (e) { /* ignore */ }
  }, 10000);
  window.addEventListener('pagehide', () => post('app: window closing · ' + mins() + ' min after start · heap ' + mb()));
  // 2.4.4: a breadcrumb every 2 s in local storage; the next start reports a session that ended without closing normally
  const K = 'sts.crumb'; const fmtT = (ms) => new Date(ms).toTimeString().slice(0, 8);
  let prev = null; try { prev = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { prev = null; }
  let died = jget(KS, []); if (!Array.isArray(died)) { died = []; } try { localStorage.removeItem(KS); } catch (e) { /* blocked */ }
  const byHand = !!(prev && !prev.clean && prev.vis === 'hidden'); const crashed = !!(prev && !prev.clean && prev.t) && !byHand; const notes = [];
  // 2.5.0: the launcher's log starts empty at every start, so each session leaves one line in local storage and the last few are written at the start;
  // a session that ended normally is told too (it used to be silent), with whether the background service was still answering at the end
  try {
    const HK = 'sts.hist'; let Hs = jget(HK, []); if (!Array.isArray(Hs)) { Hs = []; }
    if (prev && prev.start && !Hs.some((x) => x && x.s === prev.start)) {
      Hs.push({ s: prev.start, e: prev.t || prev.start, v: prev.v || '', end: crashed ? 'unclean' : byHand ? 'out of sight' : 'clean', lt: prev.lt || 0, st: prev.st || '', n: prev.wsN || 0, down: prev.down || 0, lf: prev.lf || 0, doing: String(prev.doing || '').slice(0, 40) });
      Hs = Hs.slice(-8); jset(HK, Hs);
    }
    if (Hs.length) {
      post('app: earlier sessions · ' + Hs.slice(-5).map((x) => fmtT(x.s) + ' ran ' + Math.max(0, Math.round((x.e - x.s) / 1000)) + ' s · ' + x.end + (x.v ? ' · ' + x.v : '') + ' · stream ' + (x.st || 'off') + ' ' + x.n + ' msgs · longest task ' + x.lt + ' ms' + (x.lf ? ' · ' + x.lf + ' long frames' : '') + (x.down ? ' · SERVICE STOPPED ANSWERING ' + fmtT(x.down) : '')).join(' | '));
    }
  } catch (e) { /* ignore */ }
  if (byHand) { post('app: the previous session (started ' + new Date(prev.start).toTimeString().slice(0, 8) + ', page ' + (prev.v || '?') + ') ended while the window was out of sight (hidden since ' + (prev.visT ? new Date(prev.visT).toTimeString().slice(0, 8) : '?') + ': closed or minimised by hand), not by a crash'); }
  const INTRA = /\b(1m|5m|15m|30m|1h|4h)\b/;
  if (crashed) {
    post('app: the previous session (started ' + fmtT(prev.start) + ', page ' + (prev.v || '?') + ') did not close normally · last sign of life ' + fmtT(prev.t) + ' (' + Math.round((prev.t - prev.start) / 1000) + ' s after start)'
      + ' · heap ' + prev.heap + ' · stream ' + (prev.st || 'off') + ', ' + (prev.wsN || 0) + ' messages · longest task ' + (prev.lt || 0) + ' ms · last activity: ' + (prev.doing || '?')
      + ' · launcher last answered ' + (prev.ok ? fmtT(prev.ok) : 'never') + (prev.fail && prev.fail > (prev.ok || 0) ? ', NOT answering since ' + fmtT(prev.fail) : '') + ' · window was ' + (prev.vis || '?') + (prev.visT ? ' since ' + fmtT(prev.visT) : ''));
    if (prev.tr && prev.tr.length) { post('app: the previous session · trail: ' + prev.tr.slice(-10).join(' › ')); }
    if (died.length) { post('app: the previous session ended while this was running: ' + died.map((x) => x.k + ' ' + x.d + ' (' + Math.round((prev.t - x.t) / 100) / 10 + ' s before the last sign of life)').join(' › ')); }
  }
  // what the window died in: the same piece of work is not repeated blindly. 1st time: the chart's own settings go back
  // to the plain ones; 2nd time on a 1-minute / intraday chart: intraday smart charts are switched off; 3rd time: the smart chart.
  const plainChart = () => { const p = jget('sts.smartChart', {}) || {}; jset('sts.smartChart', { iv: p.iv || '1D', type: 'candles', draw: false, vol: true, shown: false, inds: {}, gOpen: {}, pat: { candles: false, chart: false, sr: false, trend: false, fib: false, ew: false, hm: false, hmOnly: 'all', sens: 3 } }); };
  if (crashed && died.length) {
    try {
      const x = died[died.length - 1]; const bad = jget(KB, {}); bad[x.k] = (bad[x.k] || 0) + 1; jset(KB, bad); const n = bad[x.k];
      const all = died.map((z) => z.d).join(' '); const ivm = (all.match(INTRA) || [])[1] || '';
      if (/^chart /.test(x.k)) {
        plainChart();
        const ind = x.k === 'chart indicator' ? String(x.d).split(' ')[0] : '';
        if (ind) { guard.ban('chart indicator ' + ind); }
        if (n >= 2 && ivm) { guard.ban('chart intraday'); }
        if (n >= 3) { guard.ban('chart'); }
        notes.push('The window closed unexpectedly while a chart was being drawn (' + x.k.replace(/^chart /, '') + ').' + (guard.banned('chart') ? ' The smart chart is switched off; Pro Chart still works.' : guard.banned('chart intraday') ? ' 1-minute and other intraday smart charts are switched off; daily charts still work.' : ' The chart settings were set back to the plain ones (no indicators or patterns, drawings hidden).') + ' Settings › Charts › Crash protection turns everything back on.');
      } else {
        guard.ban(x.k); notes.push('The window closed unexpectedly during “' + x.k + '”. That part is switched off for now (Settings › Charts › Crash protection).');
      }
    } catch (e) { /* ignore */ }
  }
  // sessions that ended without closing normally within 3 minutes of the start: two in a row = safe mode (lighter graphics)
  let quick = Number((function () { try { return localStorage.getItem(KQ); } catch (e) { return 0; } })() || 0) || 0;
  if (crashed && prev.t - prev.start < 180000) { quick += 1; try { localStorage.setItem(KQ, String(quick)); } catch (e) { /* blocked */ } }
  if (quick >= 2) {
    guard.safe = true; window.__stsSafe = true;
    try {
      const st = document.createElement('style'); st.id = 'sts-safe-css';
      st.textContent = 'html.sts-safe *, html.sts-safe *::before, html.sts-safe *::after { animation: none !important; transition: none !important; backdrop-filter: none !important; filter: none !important; text-shadow: none !important; will-change: auto !important; }';
      document.head.appendChild(st); document.documentElement.classList.add('sts-safe');
      Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => 1 });   // charts draw at 1 pixel per pixel
    } catch (e) { /* ignore */ }
    notes.push('Safe mode: the last ' + quick + ' sessions closed unexpectedly. Charts and animations are lighter for now; it ends by itself after 3 minutes of normal running.');
    post('app: safe mode on · ' + quick + ' short sessions that did not close normally');
  }
  setTimeout(() => { try { localStorage.setItem(KQ, '0'); } catch (e) { /* blocked */ } if (guard.safe) { post('app: 3 minutes without a problem · safe mode ends at the next start'); } }, 180000);
  if (notes.length) { setTimeout(() => notes.forEach((m, i) => setTimeout(() => { try { if (window.STS && STS.toast) { STS.toast(m, 'warning'); } } catch (e) { /* ignore */ } }, i * 1500)), 6000); post('app: crash guard · ' + notes.join(' | ')); }
  const LT = { max: 0 }; const LF = { n: 0, max: 0, told: 0 };
  // 2.5.0: long animation frames (Edge / Chrome 123+): a frame that took 300 ms or more is counted; one that took a second or more is written to the log with
  // the script that ran in it and how long the drawing (style, layout, paint) took after the scripts. That tells a slow script from slow drawing.
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => {
      const d = Math.round(e.duration); if (d < 300 || d >= 60000) { return; } LF.n += 1;   // 2.5.2: a minute or more is the computer asleep, not a slow frame
      if (d > LF.max) { LF.max = d; }
      if (d < 1000 || LF.told >= 12) { return; } LF.told += 1;
      try {
        const sc = (e.scripts || []).slice().sort((a, b) => b.duration - a.duration).slice(0, 3).map((s) => Math.round(s.duration) + ' ms ' + String(s.invokerType || '') + ' ' + String(s.invoker || s.name || '').slice(0, 50) + (s.sourceFunctionName ? ' fn ' + String(s.sourceFunctionName).slice(0, 30) : '') + ' at char ' + (s.sourceCharPosition == null ? '?' : s.sourceCharPosition) + (s.forcedStyleAndLayoutDuration > 20 ? ' (forced layout ' + Math.round(s.forcedStyleAndLayoutDuration) + ' ms)' : ''));
        const end = e.startTime + e.duration; const sum = (e.scripts || []).reduce((a, s) => a + s.duration, 0);
        post('app: long frame ' + d + ' ms at +' + (e.startTime / 1000).toFixed(1) + ' s (blocking ' + Math.round(e.blockingDuration || 0) + ' ms) · scripts ' + Math.round(sum) + ' ms · drawing after scripts ' + (e.renderStart ? Math.round(end - e.renderStart) : '?') + ' ms (style and layout ' + (e.styleAndLayoutStart ? Math.round(end - e.styleAndLayoutStart) : '?') + ' ms) · ' + (sc.length ? sc.join(' · ') : 'no script') + ' · during: ' + (window.__stsDoing || '?') + ' · ' + mins() + ' min after start');
      } catch (err) { /* ignore */ }
    })).observe({ type: 'long-animation-frame', buffered: true });
  } catch (e) { /* not supported */ }
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { const d = Math.round(e.duration); if (d >= 60000) { return; } if (d > LT.max) { LT.max = d; } if (d >= 2000) { post('app: long task ' + d + ' ms at +' + (e.startTime / 1000).toFixed(1) + ' s (the window did not respond) · during: ' + (window.__stsDoing || '?')); } })).observe({ type: 'longtask' }); } catch (e) { /* not supported */ }
  const VIS = { s: document.visibilityState || 'visible', t: Date.now() }; let CLOSED = false;
  const crumb = (clean) => { if (CLOSED && !clean) { return; } try { const A = window.__stsApi || {}; localStorage.setItem(K, JSON.stringify({ start: t0, t: Date.now(), v: (window.STS && STS.version) || '', heap: mb(), st: A.status || '', wsN: A.wsN || 0, lt: LT.max, doing: window.__stsDoing || '', ok: CR.ok, fail: CR.fail, clean: !!clean, tr: TR.slice(-14), vis: VIS.s, visT: VIS.t, down: CR.failN >= 3 ? (CR.down || CR.fail) : 0, lf: LF.n })); } catch (e) { /* storage blocked */ } };
  crumb(false); setInterval(() => crumb(false), 2000); window.addEventListener('pagehide', () => { CLOSED = true; crumb(true); }); window.addEventListener('pageshow', (e) => { if (e && e.persisted) { CLOSED = false; } });   // 2.4.9: the browser sends 'window hidden' after 'pagehide': it must not undo the clean close
  // 2.4.9: the window going out of sight (closed by hand, minimised) is noted at once, so the next start can tell a window the person
  // closed from one that stopped by itself; freeze / resume are what the browser does to a page it puts to sleep
  document.addEventListener('visibilitychange', () => { VIS.s = document.visibilityState; VIS.t = Date.now(); trail('window ' + VIS.s); crumb(false); try { navigator.sendBeacon(D.apiBase + '/__log', 'window ' + VIS.s + ' · ' + mins() + ' min after start'); } catch (e) { /* ignore */ } });
  document.addEventListener('freeze', () => { trail('page frozen by the browser'); crumb(false); });
  document.addEventListener('resume', () => { trail('page resumed'); });
  // 2.4.9: memory seen from the page: a line when the page holds more than 700 MB (the window is closed by the browser a little above 1-2 GB)
  let memN = 0; setInterval(() => { try { if (performance.memory && performance.memory.usedJSHeapSize > 700 * 1048576 && memN++ < 4) { trail('heap ' + mb()); post('app: high memory · heap ' + mb() + ' · DOM ' + document.getElementsByTagName('*').length + ' nodes · last activity: ' + (window.__stsDoing || '?')); } } catch (e) { /* ignore */ } }, 5000);
  // 2.5.0: the background service (the launcher) answers the page's check every 5 s. If it stops answering (15 s), a red bar says so: prices and history cannot load
  // and the window has to be opened again from the desktop icon. Before, the window just stayed as it was, or went blank. The time is kept for the next start.
  let bar = null; let downAt = 0;
  const downCheck = () => {
    try {
      if (CR.failN >= 3 && !bar) {
        downAt = CR.down || Date.now(); trail('service not answering');
        bar = document.createElement('div'); bar.id = 'sts-down'; bar.setAttribute('role', 'alert');
        bar.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483647;padding:10px 14px;background:#b91c1c;color:#fff;font:600 13px/1.4 system-ui,"Segoe UI",sans-serif;text-align:center;box-shadow:0 2px 10px rgba(0,0,0,.4)';
        bar.textContent = 'Smart Ticker lost its background service at ' + fmtT(downAt) + ': prices and history cannot load. Close this window and open Smart Ticker again from the desktop icon.';
        (document.body || document.documentElement).appendChild(bar); crumb(false);
      } else if (CR.failN === 0 && bar) { post('app: the background service answers again after ' + Math.round((Date.now() - downAt) / 1000) + ' s'); bar.remove(); bar = null; trail('service answering again'); }
    } catch (e) { /* ignore */ }
  };
  // freeze watch: the page tells a worker it is alive every 3 s; the worker writes a line when that stops for 8 s
  try {
    const src = 'const B=' + JSON.stringify(D.apiBase) + ';let last=Date.now(),from=0,what="",tr="",ph="",pht=0,fph="",ti=0;const TH=[2500,8000,30000,90000];'
      + 'const post=(t)=>fetch(B+"/__log",{method:"POST",headers:{"Content-Type":"text/plain","X-STS":"1"},body:String(t).replace(/^app: /,"")}).catch(()=>{});'
      // 2.5.1: the page also tells the worker which step it enters / leaves (stream flush, screen render, chart steps); a stall is reported
      // after 2.5 s, 8 s, 30 s and 90 s with the step it began in, while it is happening, so a freeze that ends with the window closing is not silent
      + 'onmessage=(e)=>{const d=e.data||{};last=Date.now();if("ph" in d){ph=d.ph;pht=last;}else{what=d.w||what;tr=d.tr||tr;}'
      + 'if(from){post("app: page answering again after "+Math.round((Date.now()-from)/1000)+" s"+(fph?" · it was busy in: "+fph:""));from=0;ti=0;fph="";}};'
      // 2.5.2: if this worker itself did not run for 15 s, the whole computer slept (or the window was suspended): that is not a frozen page
      // (the 2.4.9 log called a 20 minute sleep "PAGE NOT RESPONDING for 1233 s")
      + 'let tk=Date.now();setInterval(()=>{const n=Date.now();const gp=n-tk;tk=n;if(gp>15000){last=n;from=0;ti=0;fph="";post("app: the computer was asleep (or the window suspended) for "+Math.round(gp/1000)+" s · that is not a freeze");postMessage({slept:gp});return;}'
      + 'const q=n-last;if(q>TH[Math.min(ti,TH.length-1)]&&ti<TH.length){if(!from){from=last;fph=ph?ph+" (entered "+((last-pht)/1000).toFixed(1)+" s before it stopped answering)":"no tracked step";}'
      + 'post("app: "+(ti?"PAGE NOT RESPONDING":"page BUSY")+" for "+Math.round(q/1000)+" s · inside: "+fph+" · last activity: "+(what||"?")+(ti?" · trail: "+tr:""));ti++;}},1000);'
      // 2.4.4: the launcher closes the app when the window stops calling /__alive (its own timer runs on the page, which a long
      // task can hold up); the worker calls it too, so a busy page is not mistaken for a closed window
      // 2.4.8: the answers are told to the page, which keeps them in the breadcrumb ("launcher last answered ...")
      + 'setInterval(()=>{fetch(B+"/__alive",{cache:"no-store"}).then((r)=>postMessage(r.ok?{ok:Date.now()}:{fail:Date.now()}),()=>postMessage({fail:Date.now()}));},5000);';
    const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    w.onmessage = (e) => {
      const d = e.data || {}; if (d.slept) { try { window.dispatchEvent(new CustomEvent('sts-wake', { detail: { ms: d.slept } })); } catch (err) { /* ignore */ } return; }   // 2.5.2: the worker's own timer is not slowed down in a hidden window, so it is the one that tells a sleep from a hidden tab
      if (d.ok) { CR.ok = d.ok; CR.failN = 0; } if (d.fail) { CR.fail = d.fail; CR.failN += 1; if (CR.failN === 1) { CR.down = d.fail; } }
      downCheck();
    };
    setInterval(() => w.postMessage({ w: window.__stsDoing || '', tr: TR.slice(-5).join(' › ') }), 2000);
    // 2.5.1: window.__stsPh('name') says a step began and returns the function that says it ended (the steps may be nested)
    const PHS = []; const sendPh = () => { try { w.postMessage({ ph: PHS.length ? PHS[PHS.length - 1].n : '' }); } catch (e) { /* ignore */ } };
    window.__stsPh = (n) => { try { const e = { n: String(n).slice(0, 60) }; PHS.push(e); if (PHS.length > 30) { PHS.splice(0, PHS.length - 30); } sendPh(); return () => { const i = PHS.lastIndexOf(e); if (i >= 0) { PHS.splice(i, 1); } sendPh(); }; } catch (err) { return NOOP; } };
  } catch (e) { post('app: freeze watch not available · ' + e.message); }
  // 2.4.8: what this computer is (once, 25 s after the start, when the first market snapshot has settled): the window, the screen, the graphics card; a crash that
  // belongs to the graphics driver shows here. The graphics probe is a step of its own: if it were to stop the window it is skipped next time.
  setTimeout(() => {
    try {
      // 2.5.3: the graphics driver is no longer asked (a WebGL context is created only when sts.probe is 1): the answer of the earlier checks is kept as sts.gfx
      let gpu = 'not probed'; let known = false;
      try { const old = window.localStorage.getItem('sts.gfx'); if (old) { gpu = old; known = true; } } catch (e) { /* ignore */ }
      let wantProbe = false; try { wantProbe = window.localStorage.getItem('sts.probe') === '1'; } catch (e) { wantProbe = false; }
      if (wantProbe && !guard.banned('env graphics')) {
        const done = window.__stsStep('env graphics', 'probe');
        try { const c = document.createElement('canvas'); const g = c.getContext('webgl') || c.getContext('experimental-webgl'); if (!g) { gpu = 'no WebGL'; } else { const x = g.getExtension('WEBGL_debug_renderer_info'); gpu = String(x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); const l = g.getExtension('WEBGL_lose_context'); if (l) { l.loseContext(); } } known = true; try { window.localStorage.setItem('sts.gfx', gpu); } catch (e) { /* ignore */ } } catch (e) { gpu = 'WebGL error ' + e.message; }
        done();
      }
      // 2.5.0: facts that tell why a PC is slow: how fast scripts run (a window that runs without its script compiler is 5 to 10 times slower), whether WebAssembly
      // and graphics acceleration are on, and how long the first paint took
      let bench = ''; try { const t1 = performance.now(); let s = 0; const arr = []; for (let i = 0; i < 300000; i++) { arr.push(i * 1.5); s += arr[i] % 7; } arr.sort((a, b) => b - a); bench = ' · JS speed test ' + Math.round(performance.now() - t1) + ' ms' + (s < 0 ? '!' : ''); } catch (e) { bench = ''; }
      let paintT = ''; try { const fc = performance.getEntriesByName('first-contentful-paint')[0]; const nv = performance.getEntriesByType('navigation')[0]; paintT = ' · first paint ' + (fc ? Math.round(fc.startTime) : '?') + ' ms' + (nv ? ' · page ready ' + Math.round(nv.domContentLoadedEventEnd) + ' ms' : ''); } catch (e) { paintT = ''; }
      const soft = known && (/swiftshader|basic render|llvmpipe|software/i.test(gpu) || /^no WebGL/.test(gpu));
      const ua = (navigator.userAgent.match(/Edg\/[\d.]+/) || navigator.userAgent.match(/Chrome\/[\d.]+/) || ['?'])[0];
      post('app: this computer · ' + ua + ' · screen ' + screen.width + 'x' + screen.height + ' · window ' + window.innerWidth + 'x' + window.innerHeight + ' · pixel ratio ' + (window.devicePixelRatio || 1) + ' · ' + (navigator.hardwareConcurrency || '?') + ' cores · ' + (navigator.deviceMemory || '?') + ' GB'
        + (performance.memory ? ' · heap limit ' + Math.round(performance.memory.jsHeapSizeLimit / 1048576) + ' MB' : '') + ' · graphics: ' + gpu + (!known ? '' : soft ? ' (software drawing: graphics acceleration is off)' : ' (graphics card)') + ' · WebAssembly ' + (typeof WebAssembly === 'object' ? 'on' : 'OFF') + bench + paintT + (guard.safe ? ' · SAFE MODE' : '') + (guard.list().length ? ' · switched off: ' + guard.list().join(', ') : ''));
    } catch (e) { /* ignore */ }
  }, 25000);
  // what the user last opened (shown with a freeze)
  if (window.STS && STS.on) { STS.on('view', (v) => { window.__stsDoing = 'view ' + ((v && v.id) || ''); trail('view ' + ((v && v.id) || '')); }); STS.on('theme', (v) => { window.__stsDoing = 'theme ' + ((v && v.theme) || ''); }); }
})();
