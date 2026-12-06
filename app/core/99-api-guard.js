/* Smart Ticker 2.5.2 — safer access to the DFN API (history, stock names, sign-in, and the stream after sleep / network loss).
   1. Requests for data (GET) go through a line: at most 4 at a time, the others wait their turn, so many charts / windows
      opening together cannot flood the service or the window.
   2. A request that fails (no connection, no answer within 15 s, HTTP 429 / 502 / 503 / 504) is asked again: up to 2 more times
      (after about 0.7 s and 2 s; a time-out once).
   3. HTTP 401 (the sign-in token is no longer accepted): the request is asked again with the current token when the token has
      changed meanwhile; otherwise the desktop app signs in again with the saved sign-in (never asks for a password; at most once
      every 90 s, and not again for 15 minutes when the new token is refused too), then the same request is repeated.
   4. A saved sign-in at the start that failed because the network was not ready is tried again (15 s, 45 s, 2, 5, 10 minutes).
   5. A stream that stopped after 8 tries is tried again every 5 minutes (up to 2 hours) instead of staying stopped.
   6. 2.5.2: sleep and network loss. When the computer wakes up, the network comes back (the window's online event) or the window returns, the
      real-time stream is opened again at once, and the retry count starts again; a connection that never signs on is closed after 45 s so the
      normal retry takes over. (The stream's own retry no longer stops after 8 tries: the wait grows to 60 s and stays there.)
   Every retry / new sign-in is written to the log ("api guard: …"). */
(function () {
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null;
  if (!STS || !VW || !VW.watch || !VW.watch.cls || window.__stsApiGuard) { return; }
  const P = VW.watch.cls.prototype; if (!P.__apiFetch1 || !P.__apiS) { return; }
  const G = window.__stsApiGuard = { run: 0, queued: 0, longest: 0, retried: 0, reauth: 0, loginAgain: 0, streamAgain: 0, said: 0 };
  // the main window only signs in again / reopens the stream; the Pro Chart and pop-up windows (the same page inside it) only use the line and the retries
  let MAIN = true; try { MAIN = window.parent === window && !/[?&](solo|embed)=/.test(location.search); } catch (e) { MAIN = false; }
  const MAXRUN = 4; const wait = [];
  const take = () => new Promise((res) => { if (G.run < MAXRUN) { G.run += 1; res(); } else { G.queued += 1; wait.push(res); if (wait.length > G.longest) { G.longest = wait.length; } } });
  const give = () => { const n = wait.shift(); if (n) { n(); } else { G.run = Math.max(0, G.run - 1); } };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const short = (u) => String(u).replace(/^https?:\/\/[^/]+/i, '').replace(/[?].*$/, '').slice(0, 70);
  const say = (self, m) => { try { if (G.said++ < 30) { self.__apiDiag('api guard: ' + m); } } catch (e) { /* ignore */ } };
  const f1 = P.__apiFetch1;
  let reauthAt = 0; let noReauthUntil = 0; let reauthPr = null;

  // the desktop app's saved sign-in only; a typed password is never kept or sent again
  const reauth = (self) => {
    const V = window.__stsVault || {}; const S = self.__apiS();
    if (!MAIN || !(window.__STS_DESKTOP && V.saved && V.user) || S.token === 'stream' || S.direct) { return Promise.resolve(false); }
    if (reauthPr) { return reauthPr; }
    if (Date.now() < noReauthUntil || Date.now() - reauthAt < 90000) { return Promise.resolve(false); }
    reauthAt = Date.now(); G.reauth += 1; say(self, 'HTTP 401 (the sign-in token is no longer accepted) · signing in again with the saved sign-in');
    reauthPr = Promise.resolve(self.__apiLogin(V.user, '')).then((ok) => ok === true, () => false).then((ok) => { reauthPr = null; if (!ok) { noReauthUntil = Date.now() + 5 * 60000; } return ok; });
    return reauthPr;
  };

  P.__apiFetch1 = function (url, opt) {
    const self = this; const m = String((opt && opt.method) || 'GET').toUpperCase();
    // sign-in, the launcher's own calls and anything that is not a plain read go straight through
    if (m !== 'GET' || /\/__[a-z0-9]+/i.test(String(url))) { return f1.call(this, url, opt); }
    const S = this.__apiS(); const sent = opt && opt.headers && opt.headers.Authorization ? String(opt.headers.Authorization) : '';
    let o2 = opt; let again401 = false;
    const withTok = (tok) => Object.assign({}, opt, { headers: Object.assign({}, opt.headers, { Authorization: tok }) });
    const back = (n) => [700, 2000][n] + Math.floor(Math.random() * 300);
    const run = (n) => f1.call(self, url, o2).then((r) => {
      if ((r.status === 429 || r.status === 502 || r.status === 503 || r.status === 504) && n < 2) { G.retried += 1; say(self, 'HTTP ' + r.status + ' for ' + short(url) + ' · asking again (' + (n + 1) + ' of 2)'); return sleep(back(n)).then(() => run(n + 1)); }
      return r;
    }, (err) => {
      const timeout = /No answer within/.test(String(err && err.message));
      if (n < (timeout ? 1 : 2)) { G.retried += 1; say(self, (timeout ? 'no answer' : 'no connection') + ' for ' + short(url) + ' · asking again (' + (n + 1) + ' of ' + (timeout ? 1 : 2) + ')'); return sleep(back(n)).then(() => run(n + 1)); }
      throw err;
    });
    const fix401 = (r) => {
      if (r.status !== 401 || !sent || again401) { return r; }
      again401 = true;
      if (S.token && S.token !== 'stream' && sent !== S.token) { o2 = withTok(S.token); return run(0); }   // the token changed while this request was on its way
      return reauth(self).then((ok) => {
        if (!ok || !S.token || S.token === 'stream') { return r; }
        o2 = withTok(S.token);
        return run(0).then((r2) => { if (r2.status === 401) { noReauthUntil = Date.now() + 15 * 60000; say(self, 'still HTTP 401 after the new sign-in · not signing in again for 15 minutes'); } return r2; });
      });
    };
    return take().then(() => run(0).then(fix401).then((r) => { give(); return r; }, (e) => { give(); throw e; }));
  };

  // a saved sign-in that failed only because the network was not ready (the computer just started, Wi-Fi not yet up)
  const lg = P.__apiLogin;
  if (lg && MAIN) {
    let tries = 0; let tmr = null;
    P.__apiLogin = function (user, pass) {
      const self = this; const p = lg.apply(this, arguments);
      return Promise.resolve(p).then((ok) => {
        const S = self.__apiS();
        if (ok) { tries = 0; if (tmr) { clearTimeout(tmr); tmr = null; } return ok; }
        if (!pass && /^Cannot reach /.test(String(S.msg || '')) && tries < 5 && !tmr) {
          const delay = [15000, 45000, 120000, 300000, 600000][tries]; tries += 1; G.loginAgain += 1;
          say(self, 'the sign-in could not reach DFN · trying again in ' + Math.round(delay / 1000) + ' s (' + tries + ' of 5)');
          S.status = 'warn'; S.msg = 'Could not reach DFN · signing in again in ' + Math.round(delay / 1000) + ' s'; try { self.setState({ apiTick: Date.now() }); } catch (e) { /* ignore */ }
          tmr = setTimeout(() => { tmr = null; const S2 = self.__apiS(); if (!S2.token && S2.status !== 'busy') { self.__apiLogin(user, ''); } }, delay);
        }
        return ok;
      });
    };
  }

  // a stream that stopped after its 8 tries: one more try every 5 minutes (the network may be back), for 2 hours
  if (MAIN) { setInterval(() => {
    try {
      const w = VW.watch.inst; const S = window.__stsApi; if (!w || !S || !S.token || S.token === 'stream' || S.ws || S.wsRetry || S.authRefused || S.status === 'busy') { return; }
      if ((S.wsTries || 0) <= 8 || !/stopped after 8 tries/.test(String(S.msg || ''))) { return; }
      const now = Date.now(); if (now - (G.lastStream || 0) < 300000 || G.streamAgain >= 24) { return; }
      G.lastStream = now; G.streamAgain += 1; say(w, 'the real-time stream was stopped · trying to open it again (' + G.streamAgain + ' of 24)');
      S.wsTries = 0; w.__apiRelogin(false);
    } catch (e) { /* ignore */ }
  }, 30000); }
  // 2.5.2: sleep and network loss. A computer that sleeps (lid closed, idle) or a Wi-Fi / phone hotspot that drops used up the stream's 8 tries (about 4 minutes) and
  // left the prices stopped. Now the stream is opened again at once when the computer wakes up, when the network comes back and when the window returns.
  // 'force' opens a new connection even if the old one looks fine: after a sleep a connection that looks open is dead more often than not.
  if (MAIN) {
    const N = G.net = { wakes: 0, online: 0, opened: 0, stuck: 0 }; let said2 = 0; let lastTick = Date.now(); let kickT = null; let kickAt = 0; let pendForce = false; let pendWhy = '';
    const nsay = (m) => { try { const w = VW.watch && VW.watch.inst; if (w && said2++ < 60) { w.__apiDiag('network: ' + m); } } catch (e) { /* ignore */ } };
    const rt = () => { try { const w = VW.watch && VW.watch.inst; const S = window.__stsApi; if (!w || !S || !S.token || S.authRefused || !w.__apiCfg || w.__apiCfg().rtMode !== 'mbe') { return null; } return { w: w, S: S }; } catch (e) { return null; } };
    const span = (ms) => { const s = Math.round(ms / 1000); return s >= 120 ? Math.floor(s / 60) + ' min ' + (s % 60) + ' s' : s + ' s'; };
    const reopen = (why, force) => {
      const x = rt(); if (!x) { return; } const S = x.S; const now = Date.now();
      if (S.loginPr && now - (S.loginAt || 0) < 20000) { return; }   // a sign-in is on its way: it opens the stream itself
      if (!force && S.ws && S.ws.readyState === 1 && S.mbeAuth) { return; }   // open and signed on: nothing to do
      if (!force && S.ws && S.ws.readyState === 0 && now - (S.connectAt || 0) < 15000) { return; }   // a connection is being made
      if (now - kickAt < 1500) { return; } kickAt = now; N.opened += 1;
      nsay(why + ' · opening the real-time stream now'); S.wsTries = 0; S.quietN = 0;
      try { x.w.__apiMbe(); } catch (e) { nsay('could not open the stream: ' + e.message); }
    };
    // several events arrive together at a wake-up (timer jump, network back, window shown): one try, forced if any of them asked for it
    const later = (ms, why, force) => { pendForce = pendForce || !!force; pendWhy = force || !pendWhy ? why : pendWhy; if (kickT) { clearTimeout(kickT); } kickT = setTimeout(() => { kickT = null; const f = pendForce; const y = pendWhy; pendForce = false; pendWhy = ''; reopen(y, f); }, ms); };
    // two witnesses: this timer (only while the window is visible: a hidden window's timers may be slowed down to one a minute, which is not a sleep)
    // and the freeze watcher's background thread (98-health.js, 'sts-wake'), whose timer is never slowed down
    let wakeAt = 0;
    const woke = (gap) => { const now = Date.now(); if (now - wakeAt < 10000) { return; } wakeAt = now; N.wakes += 1; nsay('the computer was asleep (or the window suspended) for ' + span(gap) + ' · checking the connection'); later(1500, 'after the sleep', true); };
    window.addEventListener('sts-wake', (e) => { const ms = e && e.detail && e.detail.ms; if (ms > 30000) { woke(ms); } });
    setInterval(() => {
      const now = Date.now(); const gap = now - lastTick; lastTick = now;
      if (gap > 30000 && !document.hidden) { woke(gap); return; }
      const x = rt(); if (!x) { return; } const S = x.S;
      if (S.ws && !S.mbeAuth && S.connectAt && now - S.connectAt > 45000) { N.stuck += 1; nsay('the stream has not signed on after ' + span(now - S.connectAt) + ' · opening it again'); reopen('stuck connection', true); }
    }, 2000);
    window.addEventListener('online', () => {
      N.online += 1; nsay('the network is back'); const x = rt(); const S = x && x.S;
      later(600, 'network back', !S || !(S.ws && S.ws.readyState === 1 && S.mbeAuth && Date.now() - (S.lastMsgAt || 0) < 30000));
    });
    window.addEventListener('offline', () => { nsay('the network is lost'); });
    const shown = () => { if (!document.hidden) { later(300, 'window back', false); } };
    document.addEventListener('visibilitychange', shown); window.addEventListener('focus', shown);
  }
  // a line for support: what the guard did (only when it did something)
  let tN = 0; if (MAIN) { setInterval(() => { try { tN += 1; if (G.queued || G.retried || G.reauth || G.loginAgain || G.streamAgain || (G.net && (G.net.wakes || G.net.opened || G.net.stuck))) { const w = VW.watch.inst; if (w) { w.__apiDiag('api guard · waited in line: ' + G.queued + ' (longest line ' + G.longest + ') · asked again: ' + G.retried + ' · new sign-ins after HTTP 401: ' + G.reauth + ' · sign-in retried: ' + G.loginAgain + ' · stream retried: ' + G.streamAgain + (G.net && (G.net.wakes || G.net.online || G.net.opened || G.net.stuck) ? ' · wake-ups: ' + G.net.wakes + ' · network back: ' + G.net.online + ' · stream opened by the guard: ' + G.net.opened + ' · stuck connections: ' + G.net.stuck : '')); } } } catch (e) { /* ignore */ } }, 600000); }
})();
