VIEWS['chart'] = { label: "Pro Chart", cls: (function () {

class Component extends DCLogic {
  state = {
    theme: 'bright', ctype: 'candles', menu: '', group: 'elliott', tool: 'Impulse wave (1-2-3-4-5)', tab: 'elliott', sel: 21,
    cat: 'chart', search: '', interval: '1D', range: '1M', scale: 'AUTO', scanFilter: 'all', scanOpen: true,
    zz: 1.5, ewModel: 'auto', hmModel: 'auto',
    added: { sma: true, ema: true, bb: true, rsi: true, macd: true },
    hidden: {},
    fav: { rsi: true, macd: true, bb: true, ema: true, impulse: true, fibret: true, 'tool:Trend line': true, 'tool:Fibonacci retracement': true, 'tool:Impulse wave (1-2-3-4-5)': true },
    show: { candles: true, sr: true, channel: false, harmonic: false, elliott: true, fib: false, dbl: true }
  };

  // ---------- ✦ Ask AI kit (shared by Market Watch and Pro Chart) ----------
  aiProbe() {
    if (this.__aiProbed) { return; }
    this.__aiProbed = true;
    try {
      const w = window;
      if (w.claude && typeof w.claude.use === 'function') { w.claude.use('sample').then((s) => { this.__aiS = s || null; this.setState({ aiReady: !!s }); }).catch(() => { this.__aiS = null; this.setState({ aiReady: false }); }); }
      else { setTimeout(() => this.setState({ aiReady: false }), 0); }
    } catch (e) { setTimeout(() => this.setState({ aiReady: false }), 0); }
  }

  openAI(question) {
    this.setState({ aiOpen: true, ctx: '', menu: '', cmSub: '', chartMenu: null });
    if (question) { setTimeout(() => this.aiAsk(question), 0); }
  }

  aiAsk(txt) {
    const st = this.state || {};
    const cfg = this.__aiCfg || { title: 'PRO AI', ctx: '', offline: () => 'No context.' };
    const q = String(txt != null ? txt : st.aiInput || '').trim();
    if (!q || st.aiBusy) { return; }
    const msgs = (st.aiMsgs || []).concat([{ role: 'user', text: q, topic: cfg.topic }]);
    this.setState({ aiMsgs: msgs, aiInput: '', aiBusy: true, aiOpen: true });
    const finish = (reply, via) => { const cur = (this.state && this.state.aiMsgs) || msgs; this.setState({ aiBusy: false, aiMsgs: cur.concat([{ role: 'ai', text: reply || '(no answer)', via: via, topic: cfg.topic }]) }); };
    const s = this.__aiS;
    if (!s) { setTimeout(() => finish(cfg.offline(q), 'offline'), 280); return; }
    const prompt = ['You are PRO AI inside Smart Ticker, a Saudi market (Tadawul) trading terminal. Answer the user using ONLY the data below; say clearly when something is not in the data. Be concrete with numbers, plain language, no markdown, at most 150 words. Never promise returns or give personal financial advice; describe what the data shows.',
      'Context — ' + cfg.title + ':', cfg.ctx, '', 'Conversation:', msgs.slice(-8).map((m) => (m.role === 'user' ? 'User: ' : 'PRO AI: ') + m.text).join('\n'), '', 'Reply with only JSON: {"reply": "your answer"}'].join('\n');
    this.__aiCtl = new AbortController();
    s.json(this.__i18nPrompt(prompt), { signal: this.__aiCtl.signal, cache: false }).then((r) => finish(String((r && r.reply) || ''), 'claude')).catch((e) => {
      const code = e && e.code;
      if (code === 'cancelled') { finish('Stopped.', 'claude'); return; }
      if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].indexOf(code) >= 0) { this.__aiS = null; this.setState({ aiReady: false }); }
      finish(cfg.offline(q), 'offline');
    });
  }

  aiVals(cfg) {
    this.aiProbe();
    this.__aiCfg = cfg;
    const st = this.state || {};
    const ready = st.aiReady;
    return {
      open: !!st.aiOpen, title: cfg.title, sub: cfg.sub,
      badge: ready == null ? 'Connecting…' : ready ? '✦ Claude' : 'Offline AI', badgeInk: ready ? 'var(--ai)' : 'var(--mute)',
      note: ready ? 'Answers come from Claude using the data shown here.' : 'Offline assistant: answers are built from the numbers on this screen. Open Smart Ticker inside Claude for full Claude answers.',
      msgs: (st.aiMsgs || []).map((m) => ({ isUser: m.role === 'user', isAi: m.role !== 'user', text: m.text, via: m.via === 'claude' ? '✦ Claude' : 'Offline AI', topic: m.topic || '' })),
      empty: !(st.aiMsgs || []).length,
      suggest: cfg.suggest.map((t) => ({ label: t, pick: () => this.aiAsk(t) })),
      input: st.aiInput || '', onInput: (e) => this.setState({ aiInput: e.target.value }),
      onKey: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.aiAsk(e.target.value); } else if (e.key === 'Escape') { this.setState({ aiOpen: false }); } },
      send: () => this.aiAsk(), busy: !!st.aiBusy,
      stop: () => { try { if (this.__aiCtl) { this.__aiCtl.abort(); } } catch (e) { /* none */ } },
      clear: () => this.setState({ aiMsgs: [] }), close: () => this.setState({ aiOpen: false }), toggle: () => this.setState({ aiOpen: !st.aiOpen })
    };
  }

  bars() { const L = this.__chartData(); return L.live ? L.bars : this.__bars0(); }

  // Live chart data for the chosen symbol and interval. [label, marker, open, high, low, close, full label, volume]
  __chartData() {
    const st = this.state || {};
    return window.__stsChartSeries(String(window.__stsChartSym || window.__stsSel || '1120').toUpperCase(), st.interval || '1D', st.tf || '');
  }

  // The bars behind every chart: this screen and the floating Pro Chart windows in Market Watch (window.__stsChartSeries).
  // `this` is the shared cache holder, not the component.
  // tfIn = the Pro Chart time frame (1D 5D 1M 3M 6M YTD 1Y 5Y ALL): the bars of that period, up to 600; none = the last 150 bars
  __chartSeries(symIn, ivIn, tfIn) {
    const F = window.__stsFeed || {}; const A = window.__stsApi || {};
    let off = {}; try { off = (JSON.parse(window.localStorage.getItem('sts.settings') || '{}') || {}).off || {}; } catch (err) { off = {}; }
    const p12ok = !!(window.__stsP12 && window.__stsP12.ok);   // desktop: PRO 12's history archive on this computer
    const iv = ivIn || '1D'; const api = (!!A.token || p12ok) && !off.chart;
    const TF = ['1D', '5D', '1M', '3M', '6M', 'YTD', '1Y', '5Y', 'ALL'].indexOf(tfIn) >= 0 ? tfIn : ''; const NB = TF === 'ALL' || TF === '5Y' ? 1000000 : TF ? 1500 : Math.max(150, Math.min(1000000, Number(window.__stsChartNB) || 150));   // 1.9.3: ALL / 5Y keep every bar from the first trading day; zooming out reaches the first bar   // 1.7: zooming out asks for more bars
    const MONTHS = { '1M': 1, '3M': 3, '6M': 6, '1Y': 12, '5Y': 60 };
    // daily bars inside the time frame: 1D and 5D = the last 1 or 5 trading days, YTD from 1 January, others back from the last bar
    const tfDays = (days) => {
      if (!TF || TF === 'ALL' || !days.length) { return days; }
      if (TF === '1D' || TF === '5D') { return days.slice(TF === '1D' ? -1 : -5); }
      const last = days[days.length - 1].d; let cut = last.slice(0, 4) + '-01-01';
      if (TF !== 'YTD') { const d = new Date(last + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - MONTHS[TF]); cut = d.toISOString().slice(0, 10); }
      return days.filter((x) => x.d >= cut);
    };
    // intraday buckets ({ k: Riyadh-time seconds }) inside the time frame
    const tfList = (list) => {
      if (!TF || TF === 'ALL' || !list.length) { return list; }
      const lastK = list[list.length - 1].k; let cut = -Infinity;
      if (TF === '1D' || TF === '5D') { const want = TF === '1D' ? 1 : 5; let n = 0; let prev = null; for (let i = list.length - 1; i >= 0; i -= 1) { const dd = Math.floor(list[i].k / 86400); if (dd !== prev) { n += 1; prev = dd; if (n > want) { cut = (dd + 1) * 86400; break; } } } }
      else { const d = new Date(lastK * 1000); if (TF === 'YTD') { cut = Date.UTC(d.getUTCFullYear(), 0, 1) / 1000; } else { d.setUTCMonth(d.getUTCMonth() - MONTHS[TF]); cut = d.getTime() / 1000; } }
      return list.filter((b) => b.k >= cut);
    };
    const sym = String(symIn || '1120').toUpperCase();
    const hist = (A.hist || {})[sym]; const herr = (A.histErr || {})[sym] || '';
    const mins = (A.intra || {})[sym]; const ierr = (A.intraErr || {})[sym] || '';
    const hsrc = (A.histSrc || {})[sym] || 'DFN history'; const isrc = (A.intraSrc || {})[sym] || 'DFN history';
    const key = [sym, iv, TF, NB, api ? 1 : 0, p12ok ? 1 : 0, F.tapeN || 0, hist ? hist.length : 0, herr, hsrc, mins ? mins.length : 0, ierr, isrc, A.direct ? 1 : 0, (F.meta || {}).loadedAt || ''].join('|');
    const hit = this.cache.get(key); if (hit) { return hit; }
    const stepDone = window.__stsStep ? window.__stsStep('chart series', sym + ' ' + iv + ' ' + (mins ? mins.length : 0)) : null;   // 2.4.8: crash guard
    try {
    const row = (F.rows || []).find((r) => r[0] === sym) || null;
    const en = (F.__enRows || []).find((r) => r[0] === sym);
    const name = en && en[1] && en[1] !== sym ? en[1] : row && row[1] ? row[1] : sym;
    const out = { live: false, sym: api ? sym : '9408', name: api ? name : 'Albilad MSCI Saudi Growth ETF', bars: [], src: '', ink: 'var(--mute)', tip: '', iv: iv, tf: TF };
    const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const z = (n) => String(n).padStart(2, '0');
    const thin = (bars, every) => bars.forEach((b, i) => { if (i % every && i !== bars.length - 1) { b[0] = ''; } });
    const trades = ((F.tapeBy && F.tapeBy[sym]) || []).slice().reverse();
    const intraday = (secs) => {
      const m = new Map();
      trades.forEach((t) => {
        const p = String(t.t || '').split(':'); if (p.length < 2) { return; }
        const sec = Number(p[0]) * 3600 + Number(p[1]) * 60 + Number(p[2] || 0); const k = Math.floor(sec / secs) * secs;
        let b = m.get(k); if (!b) { b = { k: k, o: t.price, h: t.price, l: t.price, c: t.price, v: 0 }; m.set(k, b); }
        b.h = Math.max(b.h, t.price); b.l = Math.min(b.l, t.price); b.c = t.price; b.v += t.qty || 0;
      });
      const list = Array.from(m.values()).sort((a, b) => a.k - b.k).slice(-NB);
      const bars = list.map((b) => { const lab = z(Math.floor(b.k / 3600)) + ':' + z(Math.floor((b.k % 3600) / 60)); return [lab, '', b.o, b.h, b.l, b.c, lab, b.v]; });
      if (bars.length) { bars[0][1] = 'TODAY'; }
      thin(bars, Math.max(1, Math.ceil(bars.length / 12)));
      return bars;
    };
    // DFN's 1-minute history (epoch seconds) plus today's live trades after its last bar, grouped from the 10:00 Riyadh open.
    const RYD = 3 * 3600;
    const intradayHist = (secs) => {
      const m = new Map();
      const slot = (ts) => { const loc = ts + RYD; const day = Math.floor(loc / 86400); return day * 86400 + 36000 + Math.floor((loc - day * 86400 - 36000) / secs) * secs; };
      const add = (ts, o, h, l, c, v) => { const k = slot(ts); let b = m.get(k); if (!b) { b = { k: k, o: o, h: h, l: l, c: c, v: 0 }; m.set(k, b); } b.h = Math.max(b.h, h); b.l = Math.min(b.l, l); b.c = c; b.v += v; };
      // only the minutes of the last 150 bars: walk back from the newest minute until a 151st bar would start
      let from = 0; for (let i = mins.length - 1, n = 0, last = null; i >= 0; i -= 1) { const k = slot(mins[i][0]); if (k !== last) { n += 1; last = k; if (n > NB) { from = i + 1; break; } } }
      for (let i = from; i < mins.length; i += 1) { const a = mins[i]; add(a[0], a[1], a[2], a[3], a[4], a[5]); }
      const lastTs = mins.length ? mins[mins.length - 1][0] : 0; const now = new Date(Date.now() + RYD * 1000);
      const day0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 1000 - RYD;
      trades.forEach((t) => { const p = String(t.t || '').split(':'); if (p.length < 2) { return; } const ts = day0 + Number(p[0]) * 3600 + Number(p[1]) * 60 + Number(p[2] || 0); if (ts >= lastTs + 60) { add(ts, t.price, t.price, t.price, t.price, t.qty || 0); } });
      let lastDay = '';
      const bars = tfList(Array.from(m.values()).sort((a, b) => a.k - b.k)).slice(-NB).map((b) => { const d = new Date(b.k * 1000); const hm = z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()); const dd = z(d.getUTCDate()) + ' ' + MON[d.getUTCMonth()]; const mk = dd !== lastDay ? dd : ''; lastDay = dd; return [hm, mk, b.o, b.h, b.l, b.c, dd + ' ' + hm, b.v]; });
      thin(bars, Math.max(1, Math.ceil(bars.length / 12)));
      return bars;
    };
    const SECS = { '1m': 60, '5m': 300, '15m': 900, '1h': 3600, '4h': 14400 };
    const MIN = 22;   // the indicators, patterns and wave counts need at least this many bars
    const FEW = 2;    // a live chart shows from this many bars; what needs more stays empty until MIN
    const ICH = { '4h': ['4h', '1h', '15m', '5m', '1m'], '1h': ['1h', '15m', '5m', '1m'], '15m': ['15m', '5m', '1m'], '5m': ['5m', '1m'], '1m': ['1m'] };
    const pickIntra = (list) => { for (let i = 0; i < list.length; i += 1) { const b = intraday(SECS[list[i]]); if (b.length >= MIN) { return { iv: list[i], bars: b }; } } const last = list[list.length - 1]; return { iv: last, bars: intraday(SECS[last]) }; };
    const daily = () => {
      out.liveD = ''; out.lastD = '';
      if (!hist || !hist.length) { return []; }
      const today = new Date(Date.now() + 10800000).toISOString().slice(0, 10);   // the date in Riyadh
      const days = hist.map((h) => ({ d: String(h.d).slice(0, 10), o: h.o, h: h.h, l: h.l, c: h.c, v: h.v || 0 }));
      // 2.4.6: the live quote belongs to the day of DFN's last trade (ltd), not to the calendar day. It used to be added as
      // "today" whenever the history ended before today: on a Friday, or before the open, that repeated the last session
      // as a new bar; and a bar the history already had for today stayed at its old values. Now the same day is one bar
      // with the live values, and only a later day is a new bar.
      if (row && row[13] > 0 && row[3] > 0) {
        const last = days[days.length - 1];
        const live = { o: row[13], h: Math.max(row[14], row[3]), l: Math.min(row[15] || row[3], row[3]), c: row[3], v: row[10] || 0 };
        let ld = window.__stsLiveDay ? window.__stsLiveDay(sym) : '';
        if (!ld) { ld = Math.abs(last.c - live.c) < 1e-9 && Math.abs((last.v || 0) - live.v) < 1 ? last.d : today; if (ld < last.d) { ld = last.d; } }   // a feed without trade dates
        if (ld === last.d) { if (!(live.v === 0 && last.v > 0)) { days[days.length - 1] = Object.assign({ d: last.d }, live); out.liveD = ld; } }   // a quote emptied before the next open (no volume yet) does not wipe the last session's bar
        else if (ld > last.d) { days.push(Object.assign({ d: ld }, live)); out.liveD = ld; }
      }
      out.lastD = days[days.length - 1].d;
      return days;
    };
    const group = (days, by) => {
      if (by === '1D') { return days; }
      const g = new Map();
      days.forEach((x) => { const dt = new Date(x.d + 'T00:00:00'); const k = by === '1M' ? x.d.slice(0, 7) : (() => { const t = new Date(dt); t.setDate(t.getDate() - ((t.getDay() + 1) % 7)); return t.toISOString().slice(0, 10); })(); let b = g.get(k); if (!b) { b = { d: x.d, o: x.o, h: x.h, l: x.l, c: x.c, v: 0 }; g.set(k, b); } b.h = Math.max(b.h, x.h); b.l = Math.min(b.l, x.l); b.c = x.c; b.v += x.v; });
      return Array.from(g.values());
    };
    const dbars = (days) => {
      let lastM = '';
      const bars = tfDays(days).slice(-NB).map((x) => { const p = x.d.split('-'); const mo = MON[Number(p[1]) - 1] || ''; const mk = mo !== lastM ? mo : ''; lastM = mo; return [p[2], mk, x.o, x.h, x.l, x.c, p[2] + '-' + mo.charAt(0) + mo.slice(1).toLowerCase() + '-' + p[0], x.v]; });
      thin(bars, Math.max(1, Math.ceil(bars.length / 24)));
      return bars;
    };
    const NAMES = { '1D': 'daily', '1W': 'weekly', '1M': 'monthly' };
    // stream-only sign-on (/auth failing): history is tried with the stream's session ID; no ID yet, or DFN refusing it, means it needs /auth
    const noTok = !p12ok && !!A.direct && (!A.token || A.token === 'stream');
    const needAuth = (err) => noTok || (!!A.direct && /HTTP 40[13]/.test(err));
    const AUTH_NOTE = 'history needs DFN\'s sign-in service (/auth), which is failing';
    if (!api) {
      out.src = 'SAMPLE · connect the DFN Client API for live charts'; out.ink = '#E08A00'; out.tip = 'Recorded 9408 daily bars from PRO 12 (08 Sep – 08 Oct 2026)';
    } else {
      let pick = null; let note = ''; let hn = '';   // hn: the intraday history part of the note, shown on the sample chart too
      if (SECS[iv]) {
        // Always the interval asked for: DFN's 1-minute history once it has loaded, plus every new trade.
        const it0 = (A.intraErrAt || {})[sym]; const iretry = !!ierr && !!it0 && Date.now() - it0 >= 120000;
        if (iretry) { delete A.intraErr[sym]; if (A.intraReq) { delete A.intraReq[sym]; } }
        // past minutes that fill 150 bars of this interval (a Tadawul day has about 300); 1h and 4h load more pages when picked
        const need = { '1m': 5000, '5m': 5000, '15m': 5000, '1h': 10000, '4h': 24000 }[iv]; const info = (A.intraInfo || {})[sym];
        const more = !!mins && !!info && info.more && info.past < need;
        if ((!mins || more) && (!ierr || iretry) && !noTok && window.__stsApiIntra) { setTimeout(() => window.__stsApiIntra(sym, need), 0); }
        pick = { iv: iv, bars: mins ? intradayHist(SECS[iv]) : intraday(SECS[iv]), hist: !!mins };
        if (pick.bars.length < MIN) { note = ' · ' + pick.bars.length + ' of ' + MIN + ' bars for the indicators'; }
        // 1.9.7: no intraday bars yet for this symbol: show its daily bars (with a note) instead of another stock's sample.
        // The sample made a search after an intraday interval look broken: every symbol showed 9408.
        if (pick.bars.length < FEW) {
          if (!hist && !herr && !noTok && window.__stsApiOhlc) { setTimeout(() => window.__stsApiOhlc(sym), 0); }
          const db = dbars(daily()); if (db.length >= FEW) { pick = { iv: '1D', bars: db, daily: true, intraFallback: true }; note = ' · no ' + iv + ' bars yet for ' + sym + ', showing daily bars'; }
        }
        if (more) { hn = Date.now() - (info.errAt || 0) < 120000 ? ' · more history failed (' + info.err + ') · trying again in 2 minutes' : ' · loading more history from ' + (info.p12 ? 'the PRO 12 archive' : 'DFN') + '…'; }
        if (!mins) { hn = needAuth(ierr) ? ' · ' + AUTH_NOTE : ierr ? ' · intraday history not available from DFN (' + ierr + ')' + (it0 ? ' · trying again every 2 minutes' : '') : ' · loading intraday history from DFN…'; }
        if (!pick.intraFallback) { note += hn; } else { note += hn.replace(/^ · /, ' · ' + iv + ': '); }
        out.tip = mins ? 'Intraday bars: DFN\'s 1-minute history for the past trading days and today, plus every new trade.' : 'Intraday bars are built from the trades the DFN stream sends since you connected.';
      } else {
        // a failed history request (server error) is made again after 2 minutes while the chart still shows this symbol
        const t0 = (A.histErrAt || {})[sym]; const retry = !!herr && !!t0 && Date.now() - t0 >= 120000;
        if (retry) { delete A.histErr[sym]; if (A.histReq) { delete A.histReq[sym]; } }
        if (!hist && (!herr || retry) && !noTok && window.__stsApiOhlc) { setTimeout(() => window.__stsApiOhlc(sym), 0); }
        // 2.4.6: an app left open over several days. The history is read once per symbol; the days after that were only
        // ever the live quote, so the first day after the reading was lost when the next session began. History read on
        // an earlier day is now read again (once a day, when the symbol is charted or scanned).
        const hday = (A.histDay || {})[sym]; const ryDay = new Date(Date.now() + 10800000).toISOString().slice(0, 10);
        if (hist && hday && hday < ryDay && !noTok && window.__stsApiOhlc) { A.histDay[sym] = ryDay; if (A.histReq) { delete A.histReq[sym]; } setTimeout(() => window.__stsApiOhlc(sym), 0); }
        const days = daily(); const chain = iv === '1M' ? ['1M', '1W', '1D'] : iv === '1W' ? ['1W', '1D'] : ['1D'];
        for (let i = 0; i < chain.length && !pick; i += 1) { const b = dbars(group(days, chain[i])); if (b.length >= (TF ? FEW : MIN)) { pick = { iv: chain[i], bars: b, daily: true }; } }   // a chosen time frame shows its period even when short
        if (pick) {
          note = pick.iv !== iv ? ' · ' + iv + ' needs ' + MIN + ' bars, showing ' + NAMES[pick.iv] : '';
          if (TF) { const full = tfDays(group(days, pick.iv)).length; if (full > NB) { note += ' · the last ' + NB + ' of ' + full + ' bars · a longer interval shows the whole period'; } }
        }
        else {
          pick = pickIntra(ICH['1h']);
          note = ' · ' + (needAuth(herr) ? AUTH_NOTE : herr ? 'daily history is not available from DFN (' + herr + ')' + (t0 ? ' · trying again every 2 minutes' : '') : hist ? 'not enough daily history (' + days.length + ' days)' : 'loading daily history from DFN…') + (pick.bars.length >= FEW ? ', showing today\'s ' + pick.iv + ' bars' : '');
        }
        out.tip = 'Daily, weekly and monthly bars come from the DFN backlog service; today\'s bar from the live stream.';
      }
      if (pick && pick.bars.length >= (pick.daily && !TF ? MIN : FEW)) {
        out.live = true; out.bars = pick.bars; out.iv = pick.iv; out.ink = note && /not available|loading|not enough|needs DFN|failed/.test(note) ? '#E08A00' : 'var(--up)';
        out.src = (A.token ? 'LIVE · ' : 'HISTORY · ') + pick.bars.length + ' ' + (pick.daily ? NAMES[pick.iv] + ' bars (' + hsrc + (A.token ? ' + today' : '') + ')' : pick.hist ? '× ' + pick.iv + ' bars (' + isrc + (A.token ? ' + live trades' : '') + ')' : '× ' + pick.iv + ' bars from ' + trades.length + ' trades since ' + (trades[0] ? trades[0].t.slice(0, 5) : '')) + note;
      } else {
        out.src = 'SAMPLE CHART · collecting live bars for ' + sym + ': ' + (pick ? pick.bars.length : 0) + ' of ' + FEW + ' (' + (pick ? pick.iv : iv) + ')' + (SECS[iv] ? hn : note);
        out.ink = '#E08A00'; out.sym = '9408'; out.name = 'Albilad MSCI Saudi Growth ETF · sample until ' + sym + ' has ' + FEW + ' bars';
        out.want = sym;   // 1.9.7: the search box keeps the symbol that was asked for
      }
    }
    if (this.cache.size > 40) { this.cache.clear(); }
    this.cache.set(key, out);
    return out;
    } finally { if (stepDone) { stepDone(); } }
  }

  __chartLiveVals() {
    const F = window.__stsFeed; if (F && F.comps && F.comps.indexOf(this) < 0) { F.comps.push(this); }
    if (!this.__chartEv) { this.__chartEv = true; window.addEventListener('sts-backlog', () => { window.__stsChartSeries.clear(); if (this.__renderSoon) { this.__renderSoon(); } else { this.setState({}); } }); }
    const L = this.__chartData(); const st = this.state || {};
    const k = L.sym + '|' + L.iv + '|' + (L.tf || '') + '|' + (L.live ? 1 : 0);
    if (this.__lvK !== k) { this.__lvK = k; if (this.state) { this.state.sel = null; } }
    else if (L.live && this.state && this.state.sel != null && this.__lvN && this.state.sel >= this.__lvN - 1) { this.state.sel = null; }
    this.__lvN = L.live ? L.bars.length : 0;
    return {
      ...this.__chartQuote(L),
      sym: L.sym, symBox: L.want || (L.live ? L.sym : String(window.__stsChartSym || L.sym).toUpperCase()), name: L.name, tag: L.live || L.sym !== '9408' ? 'TDWL · SAR' : 'TDWL · ETF · SAR', iv: L.iv, src: L.src, srcInk: L.ink, srcTip: L.tip,
      symKey: (e) => {
        if (e.key !== 'Enter') { return; }
        const v = String(e.target.value || '').trim().toUpperCase(); if (!v) { return; }
        window.__stsChartSym = v; window.__stsChartSeries.clear(); this.state.sel = null; this.setState({});
      }
    };
  }

  // Header quote: live symbol from the stream (last, change, open/high/low today), otherwise the sample's last bar.
  __chartQuote(L) {
    const F = window.__stsFeed || {}; const f2 = (v) => (v == null || isNaN(v) ? '—' : Number(v).toFixed(2));
    const minus = '−'; const row = L.live ? (F.rows || []).find((r) => r[0] === L.sym) : null;
    if (row && row[3] > 0) {
      const ch = row[5]; const pc = row[4];
      return { last: f2(row[3]), chg: (ch > 0 ? '▲ +' : ch < 0 ? '▼ ' + minus : '= ') + f2(Math.abs(ch)), pct: (pc > 0 ? '+' : pc < 0 ? minus : '') + f2(Math.abs(pc)) + '%', chgInk: ch > 0 ? 'var(--up)' : ch < 0 ? 'var(--dn)' : 'var(--mute)',
        lastLbl: 'LAST', lastWhen: 'LIVE ' + (((F.meta || {}).loadedAt) || ''), open: f2(row[13]), high: f2(row[14]), low: f2(row[15]),
        span: L.bars.length + ' ' + ({ '1m': '1-MINUTE', '5m': '5-MINUTE', '15m': '15-MINUTE', '1h': 'HOURLY', '4h': '4-HOUR', '1D': 'DAILY', '1W': 'WEEKLY', '1M': 'MONTHLY' }[L.iv] || '') + ' BARS · ' + (L.bars[0] ? L.bars[0][6] : '') + ' – ' + (L.bars.length ? L.bars[L.bars.length - 1][6] : '') };
    }
    const b = L.live && L.bars.length ? L.bars[L.bars.length - 1] : null; const p = L.live && L.bars.length > 1 ? L.bars[L.bars.length - 2] : null;
    if (b) { const ch = p ? b[5] - p[5] : 0; return { last: f2(b[5]), chg: (ch >= 0 ? '▲ +' : '▼ ' + minus) + f2(Math.abs(ch)), pct: p ? (ch >= 0 ? '+' : minus) + f2(Math.abs(ch / p[5] * 100)) + '%' : '', chgInk: ch >= 0 ? 'var(--up)' : 'var(--dn)', lastLbl: 'LAST', lastWhen: b[6], open: f2(b[2]), high: f2(b[3]), low: f2(b[4]), span: L.bars.length + ' BARS · ' + L.bars[0][6] + ' – ' + b[6] }; }
    return { last: '7.58', chg: '▼ ' + minus + '0.15', pct: minus + '1.94%', chgInk: 'var(--dn)', lastLbl: 'CLOSE', lastWhen: '08 OCT 2026', open: '7.73', high: '7.73', low: '7.58', span: '08 SEP – 08 OCT 2026 · 22 DAILY BARS' };
  }

  __bars0() {
    // 9408 ALBILAD SAUDI GROWTH ETF, daily. Read off the PRO 12 Pro Chart screenshot, so approximate,
    // except 08 Oct (O 7.73 H 7.73 L 7.58 C 7.58 from the chart header). [day, month, open, high, low, close]
    return [
      ['08', 'SEP', 7.99, 8.09, 7.99, 8.09], ['09', '', 8.10, 8.11, 8.09, 8.09], ['10', '', 8.11, 8.17, 8.10, 8.16],
      ['13', '', 8.13, 8.13, 8.08, 8.09], ['14', '', 8.09, 8.09, 8.07, 8.08], ['15', '', 8.07, 8.07, 7.93, 7.94],
      ['16', '', 7.91, 7.98, 7.91, 7.94], ['17', '', 7.92, 7.96, 7.92, 7.96], ['20', '', 8.04, 8.04, 7.91, 7.95],
      ['21', '', 8.06, 8.06, 7.91, 7.91], ['22', '', 8.06, 8.06, 7.84, 7.87], ['24', '', 7.95, 7.95, 7.81, 7.81],
      ['27', '', 8.20, 8.20, 7.79, 7.80], ['28', '', 7.99, 7.99, 7.75, 7.77], ['29', '', 8.08, 8.08, 7.62, 7.65],
      ['30', '', 7.63, 7.67, 7.63, 7.64], ['01', 'OCT', 7.70, 7.70, 7.52, 7.55], ['04', '', 7.55, 8.20, 7.55, 7.69],
      ['05', '', 7.78, 8.14, 7.58, 7.69], ['06', '', 7.68, 7.77, 7.68, 7.77], ['07', '', 8.20, 8.20, 7.70, 7.73],
      ['08', '', 7.73, 7.73, 7.58, 7.58]
    ];
  }

  market() {
    // TDWL Main Market snapshot, 08-Oct-2026 10:59 (PRO 12 Market Watch). [sym, name, open, high, low, last, prev, %chg, netCash]
    return [
      ['1010', 'RIBL', 19.98, 19.98, 19.61, 19.67, 19.96, -1.45, -4380494.25], ['1020', 'BJAZ', 11.58, 11.58, 11.45, 11.49, 11.60, -0.95, -1613922.79],
      ['1111', 'TADAWUL GROUP', 121.50, 121.50, 119.70, 120.00, 121.40, -1.15, -724248.06], ['1120', 'ALRAJHI', 63.20, 63.20, 62.55, 62.55, 63.20, -1.03, -66361696.42],
      ['1140', 'ALBILAD', 23.25, 23.27, 23.01, 23.05, 23.24, -0.82, -4563627.28], ['1150', 'ALINMA', 24.30, 24.32, 24.00, 24.08, 24.36, -1.15, -16491214.92],
      ['1180', 'SNB', 39.08, 39.20, 37.92, 37.98, 39.08, -2.81, -19287627.67], ['1182', 'AMLAK', 8.35, 8.37, 8.33, 8.33, 8.37, -0.48, -117233.75],
      ['1183', 'SHL', 13.19, 13.19, 13.01, 13.01, 13.19, -1.36, -28595.48], ['1201', 'TAKWEEN', 3.86, 3.92, 3.84, 3.86, 3.90, -1.03, 3695.22],
      ['1202', 'MEPCO', 16.51, 16.55, 16.43, 16.46, 16.55, -0.54, 496.35], ['1210', 'BCI', 23.85, 23.88, 23.65, 23.71, 24.00, -1.21, -70601.36],
      ['1211', 'MAADEN', 63.00, 63.40, 62.25, 62.40, 63.00, -0.95, -3185279.58], ['1212', 'ASTRA INDUSTRIAL', 125.50, 125.50, 124.20, 124.40, 125.00, -0.48, -348260.00],
      ['1213', 'NASEEJ', 12.87, 12.91, 12.60, 12.65, 12.83, -1.40, -1164463.50], ['1214', 'SHAKER', 10.40, 10.40, 10.25, 10.30, 10.45, -1.44, -224398.80],
      ['1301', 'ASLAK', 17.00, 17.00, 16.61, 16.65, 16.75, -0.60, -103055.63], ['1302', 'BAWAN', 34.10, 34.10, 33.58, 33.58, 34.10, -1.52, -325172.71],
      ['1303', 'EIC', 13.77, 13.83, 13.58, 13.64, 13.77, -0.94, -928630.39]
    ];
  }

  toolData() {
    return [
      ['cursor', 'Cursors', 'M12 3v18M3 12h18', [['Cross', ''], ['Dot', ''], ['Arrow', ''], ['Eraser', '']]],
      ['lines', 'Trend lines & channels', 'M4 20L20 4M3 21h2M19 3h2', [['Trend line', 'Alt+T'], ['Ray', ''], ['Extended line', ''], ['Trend angle', ''], ['Horizontal line', 'Alt+H'], ['Horizontal ray', ''], ['Vertical line', 'Alt+V'], ['Parallel channel', ''], ['Regression channel', ''], ['Standard deviation channel', ''], ['Flat top / bottom', ''], ['Disjoint channel', '']]],
      ['fork', 'Pitchforks', 'M12 21V9M12 9L5 3M12 9l7-6M5 3v6M19 3v6', [['Andrews pitchfork', ''], ['Schiff pitchfork', ''], ['Modified Schiff pitchfork', ''], ['Inside pitchfork', '']]],
      ['fib', 'Fibonacci', 'M3 5h18M3 10h18M3 15h18M3 20h18M4 20L20 5', [['Fibonacci retracement', 'Alt+F'], ['Trend-based Fibonacci extension', ''], ['Fibonacci channel', ''], ['Fibonacci time zones', ''], ['Fibonacci speed resistance fan', ''], ['Trend-based Fibonacci time', ''], ['Fibonacci circles', ''], ['Fibonacci spiral', ''], ['Fibonacci speed resistance arcs', ''], ['Fibonacci wedge', '']]],
      ['gann', 'Gann', 'M4 4h16v16H4zM4 20L20 4M4 20l16-8M4 20l8-16', [['Gann box', ''], ['Gann square fixed', ''], ['Gann square', ''], ['Gann fan', '']]],
      ['harmonic', 'Harmonic patterns', 'M3 18L8 6l4 8 5-10 4 12', [['XABCD pattern', ''], ['Cypher pattern', ''], ['ABCD pattern', ''], ['Three drives pattern', ''], ['Head and shoulders', '']]],
      ['chartpat', 'Chart patterns', 'M3 18l5-8 4 4 4-8 5 12', [['Triangle', ''], ['Wedge', ''], ['Flag', ''], ['Double top / bottom', ''], ['Cup and handle', ''], ['Rectangle', '']]],
      ['elliott', 'Elliott waves', 'M2 17l4-7 3 4 6-10 3 5 4-3', [['Impulse wave (1-2-3-4-5)', ''], ['Leading / ending diagonal', ''], ['Correction wave (A-B-C)', ''], ['Triangle wave (A-B-C-D-E)', ''], ['Double combo (W-X-Y)', ''], ['Triple combo (W-X-Y-X-Z)', '']]],
      ['cycles', 'Cycles', 'M3 16a4 4 0 0 1 9 0a4 4 0 0 1 9 0M3 20h18', [['Cyclic lines', ''], ['Time cycles', ''], ['Sine line', '']]],
      ['projection', 'Forecast & position', 'M4 5h16v7H4zM4 12h16v7H4z', [['Long position', ''], ['Short position', ''], ['Forecast', ''], ['Price range', ''], ['Date range', ''], ['Date and price range', '']]],
      ['volume', 'Volume tools', 'M4 6h9M4 10h16M4 14h12M4 18h6', [['Anchored VWAP', ''], ['Fixed range volume profile', ''], ['Anchored volume profile', '']]],
      ['shapes', 'Shapes & text', 'M5 5h14M12 5v14M9 19h6', [['Brush', ''], ['Rectangle', ''], ['Ellipse', ''], ['Path', ''], ['Text', ''], ['Callout', ''], ['Price label', ''], ['Arrow marks', '']]],
      ['measure', 'Measure & zoom', 'M3 17L17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2', [['Measure', 'Shift+click'], ['Zoom in', ''], ['Zoom out', '']]]
    ];
  }

  library() {
    // [id, name, params, kind]. kind: 'live' = drawn from the bars on this chart; 'layer' = auto-detected layer;
    // 'model' = Elliott model analysis; 'vol' = needs a volume feed; 'long' = needs more history than the 22 bars here; 'cash' = TDWL cash-flow feed.
    return [
      { id: 'ma', name: 'Moving averages & trend', items: [
        ['sma', 'Simple moving average (SMA)', '5', 'live'], ['ema', 'Exponential moving average (EMA)', '9', 'live'], ['wma', 'Weighted moving average (WMA)', '10', 'live'],
        ['dema', 'Double EMA (DEMA)', '20', 'long'], ['tema', 'Triple EMA (TEMA)', '20', 'long'], ['hma', 'Hull moving average', '9', 'long'], ['kama', 'Kaufman adaptive MA', '10 2 30', 'long'],
        ['alma', 'Arnaud Legoux MA', '9 0.85 6', 'long'], ['vwma', 'Volume-weighted MA', '20', 'vol'], ['vwap', 'VWAP', 'session', 'vol'], ['ichimoku', 'Ichimoku cloud', '9 26 52', 'long'],
        ['psar', 'Parabolic SAR', '0.02 0.2', 'live'], ['supertrend', 'Supertrend', '10 3', 'long'], ['adx', 'ADX / DMI', '14', 'long'], ['aroon', 'Aroon', '10', 'live'],
        ['vortex', 'Vortex indicator', '14', 'long'], ['zigzag', 'ZigZag', 'pivots', 'live'], ['linreg', 'Linear regression curve', '14', 'long'], ['maribbon', 'MA ribbon', '5–50', 'long'], ['mcginley', 'McGinley dynamic', '14', 'long']
      ] },
      { id: 'mom', name: 'Momentum & oscillators', items: [
        ['rsi', 'Relative strength index (RSI)', '14', 'live'], ['stoch', 'Stochastic', '9 3 3', 'live'], ['macd', 'MACD', '5 13 4', 'live'], ['wr', 'Williams %R', '14', 'live'],
        ['cci', 'Commodity channel index (CCI)', '14', 'live'], ['roc', 'Rate of change (ROC)', '9', 'live'], ['mom', 'Momentum', '10', 'live'], ['stochrsi', 'Stochastic RSI', '14 14 3 3', 'long'],
        ['uo', 'Ultimate oscillator', '7 14 28', 'long'], ['ao', 'Awesome oscillator', '5 34', 'long'], ['trix', 'TRIX', '18', 'long'], ['kst', 'Know sure thing', '10 15 20 30', 'long'],
        ['crsi', 'Connors RSI', '3 2 100', 'long'], ['fisher', 'Fisher transform', '9', 'live-lib'], ['tsi', 'True strength index', '25 13', 'long'], ['dpo', 'Detrended price oscillator', '20', 'long'],
        ['ppo', 'Percentage price oscillator', '12 26 9', 'long'], ['bop', 'Balance of power', '14', 'live-lib'], ['coppock', 'Coppock curve', '10 14 11', 'long'], ['smi', 'SMI ergodic', '5 20 5', 'long']
      ] },
      { id: 'vol', name: 'Volatility & bands', items: [
        ['bb', 'Bollinger bands', '10 2', 'live'], ['bbp', 'Bollinger %B', '10 2', 'live'], ['bbw', 'Bollinger bandwidth', '10 2', 'live-lib'], ['kc', 'Keltner channels', '10 1.5', 'live'],
        ['dc', 'Donchian channels', '10', 'live'], ['env', 'Envelopes', '10 2%', 'live'], ['atr', 'Average true range (ATR)', '14', 'live'], ['stdev', 'Standard deviation', '20', 'long'],
        ['hv', 'Historical volatility', '20', 'long'], ['chop', 'Choppiness index', '14', 'long'], ['chandelier', 'Chandelier exit', '22 3', 'long'], ['ulcer', 'Ulcer index', '14', 'long']
      ] },
      { id: 'volume', name: 'Volume', items: [
        ['volume', 'Volume', 'bars', 'vol'], ['obv', 'On balance volume', '', 'vol'], ['ad', 'Accumulation / distribution', '', 'vol'], ['cmf', 'Chaikin money flow', '20', 'vol'],
        ['mfi', 'Money flow index', '14', 'vol'], ['fi', 'Force index', '13', 'vol'], ['klinger', 'Klinger oscillator', '34 55 13', 'vol'], ['eom', 'Ease of movement', '14', 'vol'],
        ['pvt', 'Price volume trend', '', 'vol'], ['vprofile', 'Volume profile, visible range', '24 rows', 'vol'], ['vosc', 'Volume oscillator', '5 10', 'vol'], ['nvi', 'Negative volume index', '', 'vol']
      ] },
      { id: 'cash', name: 'Cash flow · TDWL', items: [
        ['netcash', 'Net cash flow', 'daily', 'cash'], ['cashinout', 'Cash in / cash out', 'daily', 'cash'], ['cashmap', 'Cash map %', 'daily', 'cash'], ['cumcash', 'Cumulative net cash', 'running', 'cash']
      ] },
      { id: 'rel', name: 'Relative & statistics', items: [
        ['rstasi', 'Relative strength vs TASI', '', 'long'], ['rssector', 'Relative strength vs sector', '', 'long'], ['beta', 'Beta vs TASI', '60', 'long'], ['corr', 'Correlation coefficient', '20', 'long'], ['spread', 'Spread / ratio chart', '', 'long']
      ] },
      { id: 'fibpiv', name: 'Fibonacci & pivots', items: [
        ['fibret', 'Auto Fibonacci retracement', 'last swing', 'layer:fib'], ['pivots', 'Pivot points, classic', 'daily', 'live'], ['fibext', 'Auto Fibonacci extension', 'last 3 pivots', 'long'],
        ['pivfib', 'Pivot points, Fibonacci', 'daily', 'long'], ['pivcam', 'Pivot points, Camarilla', 'daily', 'long'], ['pivwoodie', 'Pivot points, Woodie', 'daily', 'long']
      ] },
      { id: 'candle', name: 'Candlestick patterns', items: [
        ['c_all', 'All candlestick patterns (auto)', '40 patterns', 'layer:candles'], ['c_doji', 'Doji · dragonfly · gravestone', 'auto', 'layer:candles'], ['c_hammer', 'Hammer · inverted hammer', 'auto', 'layer:candles'],
        ['c_star', 'Shooting star · hanging man', 'auto', 'layer:candles'], ['c_engulf', 'Bullish / bearish engulfing', 'auto', 'layer:candles'], ['c_harami', 'Harami · harami cross', 'auto', 'layer:candles'],
        ['c_pierce', 'Piercing line · dark cloud cover', 'auto', 'layer:candles'], ['c_mstar', 'Morning star · evening star', 'auto', 'layer:candles'], ['c_soldiers', 'Three white soldiers · three black crows', 'auto', 'layer:candles'],
        ['c_maru', 'Marubozu', 'auto', 'layer:candles'], ['c_spin', 'Spinning top', 'auto', 'layer:candles'], ['c_tweezer', 'Tweezer top / bottom', 'auto', 'layer:candles'],
        ['c_kicker', 'Kicker · abandoned baby', 'auto', 'layer:candles'], ['c_tasuki', 'Tasuki gap · three methods', 'auto', 'layer:candles']
      ] },
      { id: 'chart', name: 'Chart patterns & channels', items: [
        ['sr', 'Support & resistance zones', 'auto', 'layer:sr'], ['channel', 'Regression channel', 'auto', 'layer:channel'], ['dbl', 'Double top / bottom', 'auto', 'layer:dbl'],
        ['hs', 'Head & shoulders · inverse', 'auto', 'long'], ['tri', 'Triangles (sym. / asc. / desc.)', 'auto', 'long'], ['wedge', 'Rising / falling wedge', 'auto', 'long'],
        ['flag', 'Flags & pennants', 'auto', 'long'], ['rect', 'Rectangle range', 'auto', 'long'], ['cup', 'Cup & handle', 'auto', 'long'], ['triple', 'Triple top / bottom', 'auto', 'long'],
        ['broad', 'Broadening formation', 'auto', 'long'], ['diamond', 'Diamond top / bottom', 'auto', 'long']
      ] },
      { id: 'harm', name: 'Harmonic patterns', items: [
        ['hm_auto', 'Harmonic model matcher (best fit)', 'zigzag pivots', 'layer:harmonic'], ['hm_gartley', 'Gartley', 'XABCD', 'layer:harmonic'], ['hm_bat', 'Bat', 'XABCD', 'layer:harmonic'],
        ['hm_altbat', 'Alternate bat', 'XABCD', 'layer:harmonic'], ['hm_butterfly', 'Butterfly', 'XABCD', 'layer:harmonic'], ['hm_crab', 'Crab', 'XABCD', 'layer:harmonic'],
        ['hm_deepcrab', 'Deep crab', 'XABCD', 'layer:harmonic'], ['hm_cypher', 'Cypher', 'XABCD', 'layer:harmonic'], ['hm_abcd', 'AB=CD', 'ABCD', 'layer:harmonic'],
        ['hm_shark', 'Shark', '0XABC', 'long'], ['hm_50', '5-0', 'XABCD', 'long'], ['hm_3d', 'Three drives', '7 pivots', 'long']
      ] },
      { id: 'elliott', name: 'Elliott wave models', items: [
        ['impulse', 'Impulse 1-2-3-4-5', 'motive', 'model'], ['leading', 'Leading diagonal', 'motive', 'model'], ['ending', 'Ending diagonal', 'motive', 'model'],
        ['zigzag', 'Zigzag A-B-C', 'corrective', 'model'], ['flat', 'Regular flat A-B-C', 'corrective', 'model'], ['expflat', 'Expanded flat A-B-C', 'corrective', 'model'],
        ['runflat', 'Running flat A-B-C', 'corrective', 'model'], ['ctri', 'Contracting triangle A-B-C-D-E', 'corrective', 'model'], ['etri', 'Expanding triangle A-B-C-D-E', 'corrective', 'model'],
        ['wxy', 'Double three W-X-Y', 'combination', 'model'], ['wxyxz', 'Triple three W-X-Y-X-Z', 'combination', 'model']
      ] }
    ];
  }

  // ===================== shared store: formulas sent from the Formula Builder to the Pro Chart =====================
  fxLoad() {
    let w = null; try { w = typeof window !== 'undefined' ? window : null; } catch (e) { w = null; }
    if (!w) { return {}; }
    if (!w.__pro13fx) { let s = {}; try { s = JSON.parse(w.localStorage.getItem('pro13.chartFormulas') || '{}') || {}; } catch (e) { s = {}; } w.__pro13fx = s; }
    return w.__pro13fx;
  }

  fxSave(store) {
    let w = null; try { w = typeof window !== 'undefined' ? window : null; } catch (e) { w = null; }
    if (!w) { return; }
    w.__pro13fx = store;
    try { w.localStorage.setItem('pro13.chartFormulas', JSON.stringify(store)); } catch (e) { }
    try { w.dispatchEvent(new Event('pro13-formulas')); } catch (e) { }
  }

  fxListen() {
    if (this.__fxl) { return; }
    this.__fxl = true;
    try {
      window.addEventListener('storage', (ev) => { if (ev && ev.key && ev.key !== 'pro13.chartFormulas') { return; } try { window.__pro13fx = JSON.parse(window.localStorage.getItem('pro13.chartFormulas') || '{}') || {}; } catch (e) { } this.setState({ fxTick: Date.now() }); });
      window.addEventListener('pro13-formulas', () => this.setState({ fxTick: Date.now() }));
    } catch (e) { }
  }

  // ===================== PRO Script engine: tokenizer, parser, evaluator, translators =====================
  fnSpec() {
    // name: [min args, max args, description, signature, kind]
    return {
      AVERAGE: [2, 2, 'Simple moving average', 'Average(Price, Length)', 'series'],
      XAVERAGE: [2, 2, 'Exponential moving average', 'XAverage(Price, Length)', 'series'],
      WAVERAGE: [2, 2, 'Weighted moving average', 'WAverage(Price, Length)', 'series'],
      RSI: [2, 2, 'Relative strength index, 0–100', 'RSI(Price, Length)', 'osc'],
      MACD: [3, 3, 'MACD line: fast EMA − slow EMA', 'MACD(Price, Fast, Slow)', 'osc'],
      STOCHK: [1, 1, 'Fast stochastic %K, 0–100', 'StochK(Length)', 'osc'],
      CCI: [1, 1, 'Commodity channel index', 'CCI(Length)', 'osc'],
      ROC: [2, 2, 'Rate of change, %', 'ROC(Price, Length)', 'osc'],
      MOMENTUM: [2, 2, 'Price − price N bars ago', 'Momentum(Price, Length)', 'osc'],
      ATR: [1, 1, 'Average true range', 'ATR(Length)', 'osc'],
      STDDEV: [2, 2, 'Standard deviation', 'StdDev(Price, Length)', 'osc'],
      BOLLINGERBAND: [3, 3, 'Bollinger band: +Dev upper, −Dev lower', 'BollingerBand(Price, Length, NumDevs)', 'series'],
      HIGHEST: [2, 2, 'Highest value over N bars', 'Highest(Price, Length)', 'series'],
      LOWEST: [2, 2, 'Lowest value over N bars', 'Lowest(Price, Length)', 'series'],
      ABS: [1, 1, 'Absolute value', 'Abs(Value)', 'math'],
      MAX: [2, 2, 'Larger of two values', 'Max(A, B)', 'math'],
      MIN: [2, 2, 'Smaller of two values', 'Min(A, B)', 'math']
    };
  }

  fnName(u) {
    return { AVERAGE: 'Average', XAVERAGE: 'XAverage', WAVERAGE: 'WAverage', RSI: 'RSI', MACD: 'MACD', STOCHK: 'StochK', CCI: 'CCI', ROC: 'ROC', MOMENTUM: 'Momentum', ATR: 'ATR', STDDEV: 'StdDev', BOLLINGERBAND: 'BollingerBand', HIGHEST: 'Highest', LOWEST: 'Lowest', ABS: 'Abs', MAX: 'Max', MIN: 'Min' }[u] || u;
  }

  fieldName(u) {
    return { OPEN: 'Open', O: 'Open', HIGH: 'High', H: 'High', LOW: 'Low', L: 'Low', CLOSE: 'Close', C: 'Close', VOLUME: 'Volume', V: 'Volume' }[u];
  }

  keywords() {
    return ['INPUTS', 'INPUT', 'VARS', 'VARIABLES', 'VAR', 'IF', 'THEN', 'ELSE', 'BEGIN', 'END', 'AND', 'OR', 'NOT', 'CROSSES', 'CROSS', 'ABOVE', 'OVER', 'BELOW', 'UNDER', 'BUY', 'SELL', 'SELLSHORT', 'BUYTOCOVER', 'NEXT', 'THIS', 'BAR', 'AT', 'MARKET', 'ON', 'TRUE', 'FALSE', 'ALERT', 'SETSTOPLOSSPCT', 'SETPROFITTARGETPCT'];
  }

  tokenize(src) {
    const toks = []; const errs = []; let i = 0; let line = 1; const n = src.length;
    while (i < n) {
      const ch = src[i];
      if (ch === '\n') { line++; i++; continue; }
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') { i++; } continue; }
      if (ch === '{') { const start = line; i++; while (i < n && src[i] !== '}') { if (src[i] === '\n') { line++; } i++; } if (i >= n) { errs.push({ line: start, msg: 'Comment opened with { is never closed with }' }); } i++; continue; }
      if (ch === '"') { let j = i + 1; while (j < n && src[j] !== '"' && src[j] !== '\n') { j++; } if (src[j] !== '"') { errs.push({ line: line, msg: 'Text is missing its closing quote "' }); } toks.push({ t: 'str', v: src.slice(i + 1, j), line: line }); i = j + 1; continue; }
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] || ''))) { let j = i; while (j < n && /[0-9.]/.test(src[j])) { j++; } toks.push({ t: 'num', v: parseFloat(src.slice(i, j)), line: line }); i = j; continue; }
      if (/[A-Za-z_]/.test(ch)) { let j = i; while (j < n && /[A-Za-z0-9_]/.test(src[j])) { j++; } const w = src.slice(i, j); toks.push({ t: 'id', v: w, u: w.toUpperCase(), line: line }); i = j; continue; }
      const two = src.slice(i, i + 2);
      if (['>=', '<=', '<>', '!=', '=='].indexOf(two) >= 0) { toks.push({ t: 'op', v: two === '!=' ? '<>' : two === '==' ? '=' : two, line: line }); i += 2; continue; }
      if ('+-*/()[],;:<>='.indexOf(ch) >= 0) { toks.push({ t: 'op', v: ch, line: line }); i++; continue; }
      errs.push({ line: line, msg: 'Unexpected character "' + ch + '"' }); i++;
    }
    toks.push({ t: 'eof', v: '', line: line });
    return { toks: toks, errs: errs };
  }

  parse(src) {
    const lex = this.tokenize(src);
    const T = lex.toks; let p = 0; const errors = lex.errs.slice(); const warnings = [];
    const spec = this.fnSpec();
    const prog = { inputs: [], vars: [], stmts: [] };
    const peek = () => T[p]; const next = () => T[p++];
    const isW = (u) => T[p].t === 'id' && T[p].u === u;
    const isOp = (v) => T[p].t === 'op' && T[p].v === v;
    const fail = (msg, tok) => { const e = new Error(msg); e.line = (tok || T[p]).line; throw e; };
    const expectOp = (v, what) => { if (!isOp(v)) { fail('Expected "' + v + '"' + (what ? ' ' + what : '') + ' but found ' + (T[p].t === 'eof' ? 'the end of the formula' : '"' + T[p].v + '"')); } return next(); };
    const skipTo = () => { while (T[p].t !== 'eof' && !isOp(';')) { p++; } if (isOp(';')) { p++; } };

    const primary = () => {
      const tk = peek();
      if (tk.t === 'num') { next(); return { t: 'num', v: tk.v }; }
      if (tk.t === 'str') { next(); return { t: 'str', v: tk.v }; }
      if (isOp('(')) { next(); const e = expr(); expectOp(')', 'to close the bracket'); return { t: 'paren', e: e }; }
      if (tk.t === 'id') {
        next();
        if (tk.u === 'TRUE' || tk.u === 'FALSE') { return { t: 'num', v: tk.u === 'TRUE' ? 1 : 0, bool: true }; }
        if (isOp('(')) {
          next(); const args = [];
          if (!isOp(')')) { args.push(expr()); while (isOp(',')) { next(); args.push(expr()); } }
          expectOp(')', 'after the function arguments');
          return { t: 'call', name: tk.u, raw: tk.v, args: args, line: tk.line };
        }
        if (this.fieldName(tk.u)) { return { t: 'field', name: this.fieldName(tk.u), line: tk.line }; }
        return { t: 'id', name: tk.v, u: tk.u, line: tk.line };
      }
      fail(tk.t === 'eof' ? 'The formula ends in the middle of an expression' : 'Unexpected "' + tk.v + '"');
      return null;
    };
    const postfix = () => { let e = primary(); while (isOp('[')) { next(); const k = peek(); if (k.t !== 'num') { fail('Bars-ago offset must be a whole number, e.g. Close[1]'); } next(); expectOp(']'); e = { t: 'idx', e: e, n: k.v }; } return e; };
    const unary = () => { if (isOp('-')) { next(); return { t: 'neg', e: unary() }; } if (isOp('+')) { next(); return unary(); } return postfix(); };
    const mul = () => { let a = unary(); while (isOp('*') || isOp('/')) { const op = next().v; a = { t: 'bin', op: op, a: a, b: unary() }; } return a; };
    const add = () => { let a = mul(); while (isOp('+') || isOp('-')) { const op = next().v; a = { t: 'bin', op: op, a: a, b: mul() }; } return a; };
    const cmp = () => {
      const a = add();
      if (isW('CROSSES') || isW('CROSS')) {
        next(); let dir = null;
        if (isW('ABOVE') || isW('OVER')) { dir = 'above'; } else if (isW('BELOW') || isW('UNDER')) { dir = 'below'; } else { fail('After "crosses" write "above" or "below"'); }
        next(); return { t: 'cross', dir: dir, a: a, b: add() };
      }
      if (['>', '<', '>=', '<=', '=', '<>'].some((o) => isOp(o))) { const op = next().v; return { t: 'bin', op: op, a: a, b: add() }; }
      return a;
    };
    const notE = () => { if (isW('NOT')) { next(); return { t: 'not', e: notE() }; } return cmp(); };
    const andE = () => { let a = notE(); while (isW('AND')) { next(); a = { t: 'bin', op: 'and', a: a, b: notE() }; } return a; };
    const expr = () => { let a = andE(); while (isW('OR')) { next(); a = { t: 'bin', op: 'or', a: a, b: andE() }; } return a; };

    const action = () => {
      const tk = peek(); const line = tk.line;
      if (tk.t === 'id' && ['BUY', 'SELL', 'SELLSHORT', 'BUYTOCOVER'].indexOf(tk.u) >= 0) {
        next(); let label = '';
        if (isOp('(')) { next(); if (peek().t === 'str') { label = next().v; } expectOp(')'); }
        while (peek().t === 'id' && ['NEXT', 'THIS', 'BAR', 'AT', 'MARKET', 'ON', 'CLOSE'].indexOf(peek().u) >= 0) { next(); }
        return { t: 'order', kind: tk.u, label: label, line: line };
      }
      if (tk.t === 'id' && tk.u === 'ALERT') { next(); let text = ''; if (isOp('(')) { next(); if (peek().t === 'str') { text = next().v; } expectOp(')'); } return { t: 'alert', text: text, line: line }; }
      if (tk.t === 'id' && peek().t === 'id' && T[p + 1].t === 'op' && T[p + 1].v === '=') { next(); next(); return { t: 'assign', name: tk.v, u: tk.u, e: expr(), line: line }; }
      fail('After "then" write an action: Buy, Sell, SellShort, BuyToCover, Alert("…"), a variable assignment, or Begin … End');
      return null;
    };
    const block = () => {
      if (isW('BEGIN')) {
        next(); const list = [];
        while (!isW('END')) { if (peek().t === 'eof') { fail('"Begin" has no matching "End"'); } list.push(action()); expectOp(';', 'after each line inside Begin … End'); }
        next(); return list;
      }
      return [action()];
    };
    const declList = (target, kind) => {
      next(); expectOp(':', 'after ' + kind);
      do {
        const nm = peek(); if (nm.t !== 'id') { fail('Write a name, e.g. Length(14)'); } next();
        let def = 0;
        if (isOp('(')) { next(); const neg = isOp('-') ? (next(), -1) : 1; const v = peek(); if (v.t === 'num') { def = neg * v.v; next(); } else if (v.t === 'id' && (v.u === 'TRUE' || v.u === 'FALSE')) { def = v.u === 'TRUE' ? 1 : 0; next(); } else { fail('Default value of ' + nm.v + ' must be a number'); } expectOp(')'); }
        target.push({ name: nm.v, u: nm.u, def: def, line: nm.line });
        if (isOp(',')) { next(); } else { break; }
      } while (true);
      expectOp(';', 'at the end of the ' + kind + ' line');
    };

    while (peek().t !== 'eof') {
      const start = p; const tk = peek();
      try {
        if (tk.t === 'id' && (tk.u === 'INPUTS' || tk.u === 'INPUT')) { declList(prog.inputs, 'Inputs'); continue; }
        if (tk.t === 'id' && (tk.u === 'VARS' || tk.u === 'VARIABLES' || tk.u === 'VAR')) { declList(prog.vars, 'Vars'); continue; }
        if (tk.t === 'id' && tk.u === 'IF') {
          next(); const cond = expr();
          if (!isW('THEN')) { fail('Add "then" after the If condition'); }
          next(); const then = block(); let els = null;
          if (isW('ELSE')) { next(); els = block(); }
          expectOp(';', 'at the end of the If statement');
          prog.stmts.push({ t: 'if', cond: cond, then: then, els: els, line: tk.line }); continue;
        }
        if (tk.t === 'id' && /^PLOT[1-9]$/.test(tk.u)) {
          next(); expectOp('('); const e = expr(); let label = tk.v;
          if (isOp(',')) { next(); if (peek().t === 'str') { label = next().v; } else { fail('Plot name must be text in quotes'); } }
          expectOp(')'); expectOp(';', 'at the end of the Plot line');
          prog.stmts.push({ t: 'plot', n: parseInt(tk.u.slice(4), 10), e: e, label: label, line: tk.line }); continue;
        }
        if (tk.t === 'id' && (tk.u === 'SETSTOPLOSSPCT' || tk.u === 'SETPROFITTARGETPCT')) {
          next(); expectOp('('); const e = expr(); expectOp(')'); expectOp(';');
          prog.stmts.push({ t: 'risk', kind: tk.u === 'SETSTOPLOSSPCT' ? 'stop' : 'target', e: e, line: tk.line }); continue;
        }
        const a = action(); expectOp(';', 'at the end of the line');
        prog.stmts.push(a.t === 'assign' ? a : { t: 'if', cond: { t: 'num', v: 1, bool: true }, then: [a], els: null, line: a.line, always: true });
      } catch (e) {
        errors.push({ line: e.line || tk.line, msg: e.message });
        if (p === start) { p++; }
        skipTo();
      }
    }

    // ---- semantic checks ----
    const known = {};
    prog.inputs.forEach((d) => { if (known[d.u]) { errors.push({ line: d.line, msg: d.name + ' is declared twice' }); } known[d.u] = 'input'; });
    prog.vars.forEach((d) => { if (known[d.u]) { errors.push({ line: d.line, msg: d.name + ' is declared twice' }); } known[d.u] = 'var'; });
    const names = Object.keys(spec).concat(Object.keys(known)).concat(['OPEN', 'HIGH', 'LOW', 'CLOSE']);
    const suggest = (u) => { let best = null; let bd = 3; names.forEach((nm) => { const d = this.lev(u, nm); if (d < bd) { bd = d; best = nm; } }); return best ? ' — did you mean ' + (spec[best] ? this.fnName(best) : (prog.inputs.concat(prog.vars).find((x) => x.u === best) || { name: this.fieldName(best) || best }).name) + '?' : ''; };
    const walk = (e, line) => {
      if (!e) { return; }
      if (e.t === 'id') { if (!known[e.u]) { errors.push({ line: e.line || line, msg: 'Unknown name "' + e.name + '"' + suggest(e.u) }); } return; }
      // 1.9: Volume is a normal field now (the engine reads it from the bars; bars without volume give empty values)
      if (e.t === 'call') {
        const s = spec[e.name];
        if (!s) { errors.push({ line: e.line || line, msg: 'Unknown function "' + e.raw + '"' + suggest(e.name) }); }
        else if (e.args.length < s[0] || e.args.length > s[1]) { errors.push({ line: e.line || line, msg: this.fnName(e.name) + ' needs ' + s[0] + (s[1] !== s[0] ? '–' + s[1] : '') + ' value' + (s[1] > 1 ? 's' : '') + ': ' + s[3] }); }
        e.args.forEach((a) => walk(a, line)); return;
      }
      ['e', 'a', 'b'].forEach((k) => { if (e[k]) { walk(e[k], line); } });
    };
    const walkStmt = (s) => {
      if (s.t === 'assign') { if (!known[s.u]) { warnings.push({ line: s.line, msg: s.name + ' was not in Vars: — added automatically' }); known[s.u] = 'var'; prog.vars.push({ name: s.name, u: s.u, def: 0, line: s.line, auto: true }); } else if (known[s.u] === 'input') { errors.push({ line: s.line, msg: s.name + ' is an input; inputs cannot be changed in the formula' }); } walk(s.e, s.line); return; }
      if (s.t === 'if') { walk(s.cond, s.line); s.then.forEach(walkStmt); if (s.els) { s.els.forEach(walkStmt); } return; }
      if (s.t === 'plot' || s.t === 'risk') { walk(s.e, s.line); }
    };
    prog.stmts.forEach(walkStmt);
    errors.sort((a, b) => a.line - b.line);
    return { prog: prog, errors: errors, warnings: warnings };
  }

  lev(a, b) {
    if (Math.abs(a.length - b.length) > 3) { return 9; }
    const d = []; for (let i = 0; i <= a.length; i++) { d.push([i]); } for (let j = 1; j <= b.length; j++) { d[0][j] = j; }
    for (let i = 1; i <= a.length; i++) { for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); } }
    return d[a.length][b.length];
  }

  // ---- vectorised evaluation over the bars ----
  run(prog, bars) {
    const n = bars.length;
    // 1.9: Volume was missing here, so every formula using Volume (MFI, VWAP, money flow …) drew nothing
    const F = { Open: bars.map((b) => b[2]), High: bars.map((b) => b[3]), Low: bars.map((b) => b[4]), Close: bars.map((b) => b[5]), Volume: bars.map((b) => (b[7] == null || b[7] === '' ? null : Number(b[7]))), Time: bars.map((b) => String(b[6] || b[0])) };   // 1.9.2: bar dates, to line up TASI / sector series
    const env = {}; const consts = {};
    prog.inputs.forEach((d) => { env[d.u] = new Array(n).fill(d.def); consts[d.u] = d.def; });
    prog.vars.forEach((d) => { env[d.u] = new Array(n).fill(d.def); });
    const nul = () => new Array(n).fill(null);
    const k = (v) => new Array(n).fill(v);
    const map2 = (a, b, f) => a.map((x, i) => (x == null || b[i] == null ? null : f(x, b[i])));
    const lenOf = (arr) => { const v = arr.find((q) => q != null); return Math.max(1, Math.round(v || 1)); };
    // 1.9 item 16: running sums (one pass) instead of re-adding the whole window on every bar; same results
    const sma = (s, L) => { const o = nul(); let sum = 0; let bad = 0; for (let i = 0; i < s.length; i++) { const v = s[i]; if (v == null) { bad++; } else { sum += v; } if (i >= L) { const u = s[i - L]; if (u == null) { bad--; } else { sum -= u; } } if (i >= L - 1 && !bad) { o[i] = sum / L; } } return o; };
    // 1.9 item 16: a missing value no longer turns the rest of the average into garbage (it used to multiply by null)
    const ema = (s, L) => { const o = nul(); const st = s.findIndex((v) => v != null); if (st < 0 || st + L > n) { return o; } const kk = 2 / (L + 1); let e = s.slice(st, st + L).reduce((a, b) => a + (b == null ? 0 : b), 0) / L; o[st + L - 1] = e; for (let i = st + L; i < n; i++) { if (s[i] == null) { o[i] = null; continue; } e = s[i] * kk + e * (1 - kk); o[i] = e; } return o; };
    const wma = (s, L) => s.map((_, i) => { if (i < L - 1) { return null; } const w = s.slice(i - L + 1, i + 1); if (w.some((v) => v == null)) { return null; } let a = 0; let d = 0; w.forEach((v, j) => { a += v * (j + 1); d += j + 1; }); return a / d; });
    const sd = (s, L) => { const o = nul(); let s1 = 0; let s2 = 0; let bad = 0; for (let i = 0; i < s.length; i++) { const v = s[i]; if (v == null) { bad++; } else { s1 += v; s2 += v * v; } if (i >= L) { const u = s[i - L]; if (u == null) { bad--; } else { s1 -= u; s2 -= u * u; } } if (i >= L - 1 && !bad) { const m = s1 / L; o[i] = Math.sqrt(Math.max(0, s2 / L - m * m)); } } return o; };
    // 1.9 item 16: highest / lowest with a sliding window (one pass)
    const slide = (s, L, better) => { const o = nul(); const q = []; for (let i = 0; i < s.length; i++) { while (q.length && !better(s[q[q.length - 1]], s[i])) { q.pop(); } q.push(i); if (q[0] <= i - L) { q.shift(); } if (i >= L - 1) { o[i] = s[q[0]]; } } return o; };
    const hh = (s, L) => slide(s, L, (a, b) => a > b);
    const ll = (s, L) => slide(s, L, (a, b) => a < b);
    const rsi = (s, L) => { const o = nul(); let ag = 0; let al = 0; for (let i = 1; i < n; i++) { if (s[i] == null || s[i - 1] == null) { continue; } const ch = s[i] - s[i - 1]; const g = Math.max(0, ch); const l = Math.max(0, -ch); if (i <= L) { ag += g / L; al += l / L; if (i === L) { o[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); } } else { ag = (ag * (L - 1) + g) / L; al = (al * (L - 1) + l) / L; o[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); } } return o; };
    const TR = F.Close.map((_, i) => (i === 0 ? F.High[0] - F.Low[0] : Math.max(F.High[i] - F.Low[i], Math.abs(F.High[i] - F.Close[i - 1]), Math.abs(F.Low[i] - F.Close[i - 1]))));
    const fns = {
      AVERAGE: (a) => sma(a[0], lenOf(a[1])), XAVERAGE: (a) => ema(a[0], lenOf(a[1])), WAVERAGE: (a) => wma(a[0], lenOf(a[1])),
      RSI: (a) => rsi(a[0], lenOf(a[1])),
      MACD: (a) => map2(ema(a[0], lenOf(a[1])), ema(a[0], lenOf(a[2])), (x, y) => x - y),
      STOCHK: (a) => { const L = lenOf(a[0]); return F.Close.map((c, i) => { if (i < L - 1) { return null; } const h = Math.max(...F.High.slice(i - L + 1, i + 1)); const l = Math.min(...F.Low.slice(i - L + 1, i + 1)); return h - l > 0 ? ((c - l) / (h - l)) * 100 : 50; }); },
      CCI: (a) => { const L = lenOf(a[0]); const tp = F.Close.map((c, i) => (F.High[i] + F.Low[i] + c) / 3); return tp.map((t, i) => { if (i < L - 1) { return null; } const w = tp.slice(i - L + 1, i + 1); const m = w.reduce((x, y) => x + y, 0) / L; const md = w.reduce((x, y) => x + Math.abs(y - m), 0) / L; return md > 0 ? (t - m) / (0.015 * md) : 0; }); },
      ROC: (a) => { const L = lenOf(a[1]); return a[0].map((v, i) => (i < L || v == null || a[0][i - L] == null ? null : ((v - a[0][i - L]) / a[0][i - L]) * 100)); },
      MOMENTUM: (a) => { const L = lenOf(a[1]); return a[0].map((v, i) => (i < L || v == null || a[0][i - L] == null ? null : v - a[0][i - L])); },
      // 1.9 item 16: ATR is Wilder's average of the true range (the standard ATR); it was a simple average
      ATR: (a) => { const L = lenOf(a[0]); const o = nul(); if (TR.length <= L) { return o; } let e = TR.slice(1, L + 1).reduce((x, y) => x + y, 0) / L; o[L] = e; for (let i = L + 1; i < TR.length; i++) { e = (e * (L - 1) + TR[i]) / L; o[i] = e; } return o; },
      STDDEV: (a) => sd(a[0], lenOf(a[1])),
      BOLLINGERBAND: (a) => { const L = lenOf(a[1]); const m = sma(a[0], L); const s = sd(a[0], L); return m.map((v, i) => (v == null || s[i] == null || a[2][i] == null ? null : v + a[2][i] * s[i])); },
      HIGHEST: (a) => hh(a[0].map((v) => (v == null ? -Infinity : v)), lenOf(a[1])).map((v) => (v === -Infinity ? null : v)),
      LOWEST: (a) => ll(a[0].map((v) => (v == null ? Infinity : v)), lenOf(a[1])).map((v) => (v === Infinity ? null : v)),
      ABS: (a) => a[0].map((v) => (v == null ? null : Math.abs(v))), MAX: (a) => map2(a[0], a[1], Math.max), MIN: (a) => map2(a[0], a[1], Math.min)
    };
    const ev = (e) => {
      switch (e.t) {
        case 'num': return k(e.v);
        case 'str': return k(0);
        case 'paren': return ev(e.e);
        case 'field': return (F[e.name] || nul()).slice();
        case 'id': return (env[e.u] || nul()).slice();
        case 'idx': { const a = ev(e.e); return a.map((_, i) => (i - e.n >= 0 ? a[i - e.n] : null)); }
        case 'neg': return ev(e.e).map((v) => (v == null ? null : -v));
        case 'not': return ev(e.e).map((v) => (v == null ? null : v ? 0 : 1));
        case 'call': { if (fns[e.name]) { return fns[e.name](e.args.map(ev)); } const X = window.STS && window.STS.proFns && window.STS.proFns[e.name]; return X ? X(e.args.map(ev), F, n) : nul(); }   // 1.9: more built-in functions from 78-chart-catalog.js
        case 'cross': { const a = ev(e.a); const b = ev(e.b); return a.map((v, i) => { if (i === 0 || v == null || b[i] == null || a[i - 1] == null || b[i - 1] == null) { return 0; } return e.dir === 'above' ? (v > b[i] && a[i - 1] <= b[i - 1] ? 1 : 0) : (v < b[i] && a[i - 1] >= b[i - 1] ? 1 : 0); }); }
        case 'bin': {
          const a = ev(e.a); const b = ev(e.b);
          const f = { '+': (x, y) => x + y, '-': (x, y) => x - y, '*': (x, y) => x * y, '/': (x, y) => (y === 0 ? null : x / y), '>': (x, y) => (x > y ? 1 : 0), '<': (x, y) => (x < y ? 1 : 0), '>=': (x, y) => (x >= y ? 1 : 0), '<=': (x, y) => (x <= y ? 1 : 0), '=': (x, y) => (Math.abs(x - y) < 1e-9 ? 1 : 0), '<>': (x, y) => (Math.abs(x - y) >= 1e-9 ? 1 : 0), and: (x, y) => (x && y ? 1 : 0), or: (x, y) => (x || y ? 1 : 0) }[e.op];
          if (e.op === 'and' || e.op === 'or') { return a.map((x, i) => f(x || 0, b[i] || 0)); }
          return map2(a, b, f);
        }
        default: return nul();
      }
    };
    const orders = { BUY: new Array(n).fill(0), SELL: new Array(n).fill(0), SELLSHORT: new Array(n).fill(0), BUYTOCOVER: new Array(n).fill(0) };
    const labels = {}; const alerts = []; const plots = []; const risk = {};
    const exec = (s, mask) => {
      if (s.t === 'assign') { const v = ev(s.e); const cur = env[s.u] || nul(); env[s.u] = cur.map((old, i) => (mask[i] ? v[i] : old)); return; }
      if (s.t === 'order') { for (let i = 0; i < n; i++) { if (mask[i]) { orders[s.kind][i] = 1; if (s.label) { labels[s.kind + i] = s.label; } } } return; }
      if (s.t === 'alert') { for (let i = 0; i < n; i++) { if (mask[i]) { alerts.push({ i: i, text: s.text || 'Alert' }); } } return; }
      if (s.t === 'if') {
        const c = ev(s.cond);
        const yes = mask.map((m, i) => (m && c[i] ? 1 : 0)); const no = mask.map((m, i) => (m && !c[i] ? 1 : 0));
        s.then.forEach((q) => exec(q, yes)); if (s.els) { s.els.forEach((q) => exec(q, no)); } return;
      }
      if (s.t === 'plot') { plots.push({ n: s.n, label: s.label, v: ev(s.e) }); return; }
      if (s.t === 'risk') { const v = ev(s.e).find((q) => q != null); risk[s.kind] = v; }
    };
    const all = new Array(n).fill(1);
    prog.stmts.forEach((s) => exec(s, all));
    return { orders: orders, labels: labels, alerts: alerts, plots: plots, risk: risk, F: F };
  }

  backtest(res, bars) {
    const n = bars.length; const O = res.F.Open; const H = res.F.High; const L = res.F.Low; const C = res.F.Close;
    const trades = []; let pos = 0; let entry = null; let entryI = -1; let entryLabel = '';
    const stop = res.risk.stop; const target = res.risk.target;
    const open = (dir, i, lab) => { pos = dir; entry = O[i]; entryI = i; entryLabel = lab; };
    const close = (i, price, why) => { trades.push({ dir: pos, inI: entryI, outI: i, inP: entry, outP: price, pct: ((price - entry) / entry) * 100 * pos, why: why, label: entryLabel, bars: i - entryI + 1 }); pos = 0; entry = null; };
    for (let i = 0; i < n; i++) {
      if (pos !== 0 && i > entryI) {
        if (stop) { const sp = entry * (1 - (pos * stop) / 100); if ((pos > 0 && L[i] <= sp) || (pos < 0 && H[i] >= sp)) { close(i, pos > 0 ? Math.min(O[i], sp) : Math.max(O[i], sp), 'Stop ' + stop + '%'); } }
        if (pos !== 0 && target) { const tp = entry * (1 + (pos * target) / 100); if ((pos > 0 && H[i] >= tp) || (pos < 0 && L[i] <= tp)) { close(i, pos > 0 ? Math.max(O[i], tp) : Math.min(O[i], tp), 'Target ' + target + '%'); } }
      }
      if (i + 1 >= n) { break; }
      const o = res.orders;
      if (pos > 0 && o.SELL[i]) { close(i + 1, O[i + 1], res.labels['SELL' + i] || 'Sell'); }
      if (pos < 0 && o.BUYTOCOVER[i]) { close(i + 1, O[i + 1], res.labels['BUYTOCOVER' + i] || 'Cover'); }
      if (pos <= 0 && o.BUY[i]) { if (pos < 0) { close(i + 1, O[i + 1], 'Reverse'); } open(1, i + 1, res.labels['BUY' + i] || 'Long'); }
      else if (pos >= 0 && o.SELLSHORT[i]) { if (pos > 0) { close(i + 1, O[i + 1], 'Reverse'); } open(-1, i + 1, res.labels['SELLSHORT' + i] || 'Short'); }
    }
    let openTrade = null;
    if (pos !== 0) { openTrade = { dir: pos, inI: entryI, outI: n - 1, inP: entry, outP: C[n - 1], pct: ((C[n - 1] - entry) / entry) * 100 * pos, why: 'Open at last close', label: entryLabel, bars: n - entryI, open: true }; }
    const all = trades.concat(openTrade ? [openTrade] : []);
    let eq = 100; let peak = 100; let mdd = 0; const curve = [];
    const inMkt = new Array(n).fill(0);
    all.forEach((t) => { for (let i = t.inI; i <= t.outI; i++) { inMkt[i] = 1; } });
    // equity marked to market bar by bar
    for (let i = 0; i < n; i++) {
      const t = all.find((q) => i >= q.inI && i <= q.outI);
      let val = eq;
      if (t) { const px = i === t.outI ? t.outP : C[i]; val = eq * (1 + (((px - t.inP) / t.inP) * t.dir)); if (i === t.outI) { eq = val; } }
      peak = Math.max(peak, val); mdd = Math.max(mdd, ((peak - val) / peak) * 100); curve.push(val);
    }
    const wins = all.filter((t) => t.pct > 0); const losses = all.filter((t) => t.pct <= 0);
    const gp = wins.reduce((a, t) => a + t.pct, 0); const gl = -losses.reduce((a, t) => a + t.pct, 0);
    return {
      trades: all, net: curve[n - 1] - 100, count: all.length, winRate: all.length ? (wins.length / all.length) * 100 : 0,
      pf: gl > 0 ? gp / gl : (gp > 0 ? Infinity : 0), mdd: mdd, avg: all.length ? all.reduce((a, t) => a + t.pct, 0) / all.length : 0,
      exposure: (inMkt.reduce((a, b) => a + b, 0) / n) * 100, bh: ((C[n - 1] - C[0]) / C[0]) * 100, curve: curve
    };
  }

  // ---- translators ----
  translate(prog, lang, meta) {
    const fx = (v) => String(Math.round(v * 10000) / 10000);
    const inputU = {}; prog.inputs.forEach((d) => { inputU[d.u] = d; });
    const varU = {}; prog.vars.forEach((d) => { varU[d.u] = d; });
    const camel = (s) => s.charAt(0).toLowerCase() + s.slice(1);
    const snake = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
    const lines = [];
    const P = { 1: 'and', 2: 'or' };
    const prec = (e) => (e.t === 'bin' ? ({ or: 1, and: 2, '>': 3, '<': 3, '>=': 3, '<=': 3, '=': 3, '<>': 3, '+': 4, '-': 4, '*': 5, '/': 5 }[e.op]) : e.t === 'cross' ? 3 : e.t === 'not' ? 2.5 : 9);
    void P;
    const name = (e) => (lang === 'pine' ? camel(e.name) : lang === 'python' ? snake(e.name) : e.name);
    const mk = {
      es: {
        field: (f) => f, num: fx, call: (e, a) => this.fnName(e.name) + '(' + a.join(', ') + ')', idx: (s, k) => s + '[' + k + ']',
        cross: (e, a, b) => a + ' crosses ' + e.dir + ' ' + b, op: { and: 'and', or: 'or', '=': '=', '<>': '<>' }, not: (s) => 'not ' + s
      },
      pine: {
        field: (f) => f.toLowerCase(), num: fx, idx: (s, k) => s + '[' + k + ']',
        call: (e, a) => ({ AVERAGE: () => 'ta.sma(' + a[0] + ', ' + a[1] + ')', XAVERAGE: () => 'ta.ema(' + a[0] + ', ' + a[1] + ')', WAVERAGE: () => 'ta.wma(' + a[0] + ', ' + a[1] + ')', RSI: () => 'ta.rsi(' + a[0] + ', ' + a[1] + ')', MACD: () => '(ta.ema(' + a[0] + ', ' + a[1] + ') - ta.ema(' + a[0] + ', ' + a[2] + '))', STOCHK: () => 'ta.stoch(close, high, low, ' + a[0] + ')', CCI: () => 'ta.cci(hlc3, ' + a[0] + ')', ROC: () => 'ta.roc(' + a[0] + ', ' + a[1] + ')', MOMENTUM: () => 'ta.mom(' + a[0] + ', ' + a[1] + ')', ATR: () => 'ta.sma(ta.tr(true), ' + a[0] + ')', STDDEV: () => 'ta.stdev(' + a[0] + ', ' + a[1] + ')', BOLLINGERBAND: () => '(ta.sma(' + a[0] + ', ' + a[1] + ') + ' + a[2] + ' * ta.stdev(' + a[0] + ', ' + a[1] + '))', HIGHEST: () => 'ta.highest(' + a[0] + ', ' + a[1] + ')', LOWEST: () => 'ta.lowest(' + a[0] + ', ' + a[1] + ')', ABS: () => 'math.abs(' + a[0] + ')', MAX: () => 'math.max(' + a[0] + ', ' + a[1] + ')', MIN: () => 'math.min(' + a[0] + ', ' + a[1] + ')' }[e.name] || (() => e.raw + '(' + a.join(', ') + ')'))(),
        cross: (e, a, b) => (e.dir === 'above' ? 'ta.crossover(' : 'ta.crossunder(') + a + ', ' + b + ')', op: { and: 'and', or: 'or', '=': '==', '<>': '!=' }, not: (s) => 'not ' + s
      },
      ms: {
        field: (f) => f.charAt(0), num: fx, idx: (s, k) => 'Ref(' + s + ', -' + k + ')',
        call: (e, a) => ({ AVERAGE: () => 'Mov(' + a[0] + ', ' + a[1] + ', S)', XAVERAGE: () => 'Mov(' + a[0] + ', ' + a[1] + ', E)', WAVERAGE: () => 'Mov(' + a[0] + ', ' + a[1] + ', W)', RSI: () => 'RSI(' + a[0] + ', ' + a[1] + ')', MACD: () => '(Mov(' + a[0] + ', ' + a[1] + ', E) - Mov(' + a[0] + ', ' + a[2] + ', E))', STOCHK: () => 'Stoch(' + a[0] + ', 1)', CCI: () => 'CCI(' + a[0] + ')', ROC: () => 'ROC(' + a[0] + ', ' + a[1] + ', %)', MOMENTUM: () => '(' + a[0] + ' - Ref(' + a[0] + ', -' + a[1] + '))', ATR: () => 'Mov(ATR(1), ' + a[0] + ', S)', STDDEV: () => 'Stdev(' + a[0] + ', ' + a[1] + ')', BOLLINGERBAND: () => '(Mov(' + a[0] + ', ' + a[1] + ', S) + ' + a[2] + ' * Stdev(' + a[0] + ', ' + a[1] + '))', HIGHEST: () => 'HHV(' + a[0] + ', ' + a[1] + ')', LOWEST: () => 'LLV(' + a[0] + ', ' + a[1] + ')', ABS: () => 'Abs(' + a[0] + ')', MAX: () => 'Max(' + a[0] + ', ' + a[1] + ')', MIN: () => 'Min(' + a[0] + ', ' + a[1] + ')' }[e.name] || (() => e.raw + '(' + a.join(', ') + ')'))(),
        cross: (e, a, b) => (e.dir === 'above' ? 'Cross(' + a + ', ' + b + ')' : 'Cross(' + b + ', ' + a + ')'), op: { and: 'AND', or: 'OR', '=': '=', '<>': '<>' }, not: (s) => 'NOT(' + s + ')'
      },
      python: {
        field: (f) => 'df["' + f.toLowerCase() + '"]', num: fx, idx: (s, k) => s + '.shift(' + k + ')',
        call: (e, a) => ({ AVERAGE: () => 'ta.sma(' + a[0] + ', ' + a[1] + ')', XAVERAGE: () => 'ta.ema(' + a[0] + ', ' + a[1] + ')', WAVERAGE: () => 'ta.wma(' + a[0] + ', ' + a[1] + ')', RSI: () => 'ta.rsi(' + a[0] + ', ' + a[1] + ')', MACD: () => '(ta.ema(' + a[0] + ', ' + a[1] + ') - ta.ema(' + a[0] + ', ' + a[2] + '))', STOCHK: () => 'stoch_k(df, ' + a[0] + ')', CCI: () => 'ta.cci(df["high"], df["low"], df["close"], ' + a[0] + ')', ROC: () => 'ta.roc(' + a[0] + ', ' + a[1] + ')', MOMENTUM: () => 'ta.mom(' + a[0] + ', ' + a[1] + ')', ATR: () => 'ta.atr(df["high"], df["low"], df["close"], ' + a[0] + ', mamode="sma")', STDDEV: () => 'ta.stdev(' + a[0] + ', ' + a[1] + ')', BOLLINGERBAND: () => '(ta.sma(' + a[0] + ', ' + a[1] + ') + ' + a[2] + ' * ta.stdev(' + a[0] + ', ' + a[1] + '))', HIGHEST: () => a[0] + '.rolling(' + a[1] + ').max()', LOWEST: () => a[0] + '.rolling(' + a[1] + ').min()', ABS: () => '(' + a[0] + ').abs()', MAX: () => 'np.maximum(' + a[0] + ', ' + a[1] + ')', MIN: () => 'np.minimum(' + a[0] + ', ' + a[1] + ')' }[e.name] || (() => e.raw + '(' + a.join(', ') + ')'))(),
        cross: (e, a, b) => (e.dir === 'above' ? 'cross_above(' : 'cross_below(') + a + ', ' + b + ')', op: { and: '&', or: '|', '=': '==', '<>': '!=' }, not: (s) => '~' + s
      }
    }[lang];
    const ex = (e, parentPrec) => {
      let s; const pp = parentPrec || 0;
      switch (e.t) {
        case 'num': s = mk.num(e.v); if (e.bool) { s = lang === 'pine' ? (e.v ? 'true' : 'false') : lang === 'python' ? (e.v ? 'True' : 'False') : (e.v ? 'true' : 'false'); } break;
        case 'str': s = '"' + e.v + '"'; break;
        case 'paren': return ex(e.e, pp);
        case 'field': s = mk.field(e.name); break;
        case 'id': s = inputU[e.u] ? (lang === 'pine' ? camel(inputU[e.u].name) : lang === 'python' ? snake(inputU[e.u].name) : inputU[e.u].name) : varU[e.u] ? (lang === 'pine' ? camel(varU[e.u].name) : lang === 'python' ? snake(varU[e.u].name) : varU[e.u].name) : name(e); break;
        case 'idx': s = mk.idx(ex(e.e, 9), e.n); break;
        case 'neg': s = '-' + ex(e.e, 6); break;
        case 'not': s = mk.not(ex(e.e, lang === 'ms' ? 0 : 6)); break;
        case 'call': s = mk.call(e, e.args.map((a) => ex(a, 0))); break;
        case 'cross': s = mk.cross(e, ex(e.a, lang === 'es' ? 4 : 0), ex(e.b, lang === 'es' ? 4 : 0)); if (lang !== 'es') { return s; } break;
        case 'bin': {
          const pr = prec(e); const opS = mk.op[e.op] || e.op;
          const tight = lang === 'python' && (e.op === 'and' || e.op === 'or');
          const kid = (x) => (tight && x.t === 'bin' && ['>', '<', '>=', '<=', '=', '<>'].indexOf(x.op) >= 0 ? '(' + ex(x, 0) + ')' : ex(x, pr + (x === e.b ? 0.5 : 0)));
          s = kid(e.a) + ' ' + opS + ' ' + kid(e.b);
          return pr < pp ? '(' + s + ')' : s;
        }
        default: s = '?';
      }
      return s;
    };
    const kind = meta.kind; const title = meta.name || 'My formula';
    const ordersOf = (stmts) => { let has = false; const w = (s) => { if (s.t === 'order') { has = true; } if (s.t === 'if') { s.then.forEach(w); if (s.els) { s.els.forEach(w); } } }; stmts.forEach(w); return has; };
    const isStrategy = ordersOf(prog.stmts);
    const risk = {}; prog.stmts.forEach((s) => { if (s.t === 'risk') { risk[s.kind] = ex(s.e, 0); } });

    if (lang === 'es') {
      const out = [];
      if (prog.inputs.length) { out.push('Inputs: ' + prog.inputs.map((d) => d.name + '(' + fx(d.def) + ')').join(', ') + ';'); }
      const vv = prog.vars; if (vv.length) { out.push('Vars: ' + vv.map((d) => d.name + '(' + fx(d.def) + ')').join(', ') + ';'); }
      if (out.length) { out.push(''); }
      const act = (s, ind) => {
        if (s.t === 'order') { return ind + ({ BUY: 'Buy', SELL: 'Sell', SELLSHORT: 'SellShort', BUYTOCOVER: 'BuyToCover' }[s.kind]) + (s.label ? ' ("' + s.label + '")' : '') + ' next bar at market;'; }
        if (s.t === 'alert') { return ind + 'Alert("' + s.text + '");'; }
        if (s.t === 'assign') { return ind + s.name + ' = ' + ex(s.e, 0) + ';'; }
        return '';
      };
      const blk = (list, ind) => (list.length === 1 && list[0].t !== 'assign' ? [act(list[0], ind + '    ').replace(/;$/, '')] : ['begin'].concat(list.map((q) => act(q, ind + '    '))).concat([ind + 'end']));
      prog.stmts.forEach((s) => {
        if (s.t === 'assign') { out.push(act(s, '')); }
        else if (s.t === 'if' && s.always) { out.push(act(s.then[0], '')); }
        else if (s.t === 'if') {
          const th = blk(s.then, '');
          if (th[0] === 'begin') { out.push('If ' + ex(s.cond, 0) + ' then begin'); th.slice(1, -1).forEach((l) => out.push(l)); out.push('end' + (s.els ? '' : ';')); }
          else { out.push('If ' + ex(s.cond, 0) + ' then'); out.push(th[0] + (s.els ? '' : ';')); }
          if (s.els) { const el = blk(s.els, ''); if (el[0] === 'begin') { out.push('else begin'); el.slice(1, -1).forEach((l) => out.push(l)); out.push('end;'); } else { out.push('else'); out.push(el[0] + ';'); } }
        }
        else if (s.t === 'plot') { out.push('Plot' + s.n + '(' + ex(s.e, 0) + ', "' + s.label + '");'); }
        else if (s.t === 'risk') { out.push((s.kind === 'stop' ? 'SetStopLossPct(' : 'SetProfitTargetPct(') + ex(s.e, 0) + ');'); }
      });
      return out.join('\n');
    }

    if (lang === 'pine') {
      lines.push('//@version=5');
      lines.push(isStrategy ? 'strategy("' + title + '", overlay = true)' : 'indicator("' + title + '", overlay = ' + (meta.overlay ? 'true' : 'false') + ')');
      prog.inputs.forEach((d) => lines.push(camel(d.name) + ' = input.' + (Math.round(d.def) === d.def ? 'int' : 'float') + '(' + fx(d.def) + ', "' + d.name + '")'));
      const declared = {};
      const act = (s, ind) => {
        if (s.t === 'order') { return ind + ({ BUY: 'strategy.entry("' + (s.label || 'Long') + '", strategy.long)', SELL: 'strategy.close_all()', SELLSHORT: 'strategy.entry("' + (s.label || 'Short') + '", strategy.short)', BUYTOCOVER: 'strategy.close_all()' }[s.kind]); }
        if (s.t === 'alert') { return ind + 'alert("' + s.text + '")'; }
        if (s.t === 'assign') { const nm = camel(s.name); const op = declared[s.u] ? ' := ' : ' = '; declared[s.u] = true; return ind + nm + op + ex(s.e, 0); }
        return '';
      };
      prog.vars.forEach((d) => { if (!d.auto) { lines.push('var float ' + camel(d.name) + ' = ' + fx(d.def)); declared[d.u] = true; } });
      prog.stmts.forEach((s) => {
        if (s.t === 'assign') { lines.push(act(s, '')); }
        else if (s.t === 'if' && s.always) { lines.push(act(s.then[0], '')); }
        else if (s.t === 'if') { lines.push('if ' + ex(s.cond, 0)); s.then.forEach((q) => lines.push(act(q, '    '))); if (s.els) { lines.push('else'); s.els.forEach((q) => lines.push(act(q, '    '))); } }
        else if (s.t === 'plot') { lines.push('plot(' + ex(s.e, 0) + ', "' + s.label + '")'); }
      });
      if (risk.stop || risk.target) { lines.push('if strategy.position_size > 0'); lines.push('    strategy.exit("Risk", stop = ' + (risk.stop ? 'strategy.position_avg_price * (1 - ' + risk.stop + ' / 100)' : 'na') + ', limit = ' + (risk.target ? 'strategy.position_avg_price * (1 + ' + risk.target + ' / 100)' : 'na') + ')'); }
      return lines.join('\n');
    }

    if (lang === 'ms') {
      lines.push('{ ' + title + ' · MetaStock formula language }');
      prog.inputs.forEach((d) => lines.push(d.name + ' := Input("' + d.name + '", -1000, 1000, ' + fx(d.def) + ');'));
      const sections = { BUY: [], SELL: [], SELLSHORT: [], BUYTOCOVER: [] }; const alertsL = []; const plotsL = [];
      prog.stmts.forEach((s) => {
        if (s.t === 'assign') { lines.push(s.name + ' := ' + ex(s.e, 0) + ';'); }
        else if (s.t === 'if') { const c = s.always ? '1' : ex(s.cond, 0); s.then.forEach((q) => { if (q.t === 'order') { sections[q.kind].push(c); } else if (q.t === 'alert') { alertsL.push(c + ' {' + q.text + '}'); } else if (q.t === 'assign') { lines.push(q.name + ' := If(' + c + ', ' + ex(q.e, 0) + ', PREV);'); } }); }
        else if (s.t === 'plot') { plotsL.push(ex(s.e, 0) + ' {' + s.label.replace(/[{}]/g, '') + '}'); }
      });
      const names = { BUY: 'Buy order', SELL: 'Sell order', SELLSHORT: 'Sell short order', BUYTOCOVER: 'Buy to cover order' };
      Object.keys(sections).forEach((k) => { if (sections[k].length) { lines.push(''); lines.push('{ System Tester · ' + names[k] + ' }'); lines.push(sections[k].join(' OR ') + ';'); } });
      if (alertsL.length) { lines.push(''); lines.push('{ Expert Advisor · alert }'); alertsL.forEach((a) => lines.push(a + ';')); }
      if (plotsL.length) { lines.push(''); lines.push('{ Indicator plots }'); lines.push(plotsL.join('; ') + ';'); }
      if (risk.stop) { lines.push(''); lines.push('{ Stops tab: maximum loss ' + risk.stop + '% }'); }
      if (risk.target) { lines.push('{ Stops tab: profit target ' + risk.target + '% }'); }
      return lines.join('\n');
    }

    if (lang === 'python') {
      lines.push('# ' + title + ' · Python (pandas + pandas_ta)');
      lines.push('import numpy as np');
      lines.push('import pandas as pd');
      lines.push('import pandas_ta as ta');
      lines.push('');
      lines.push('def cross_above(a, b):');
      lines.push('    return (a > b) & (a.shift(1) <= b.shift(1))');
      lines.push('');
      lines.push('def cross_below(a, b):');
      lines.push('    return (a < b) & (a.shift(1) >= b.shift(1))');
      lines.push('');
      lines.push('def stoch_k(df, n):');
      lines.push('    lo, hi = df["low"].rolling(n).min(), df["high"].rolling(n).max()');
      lines.push('    return 100 * (df["close"] - lo) / (hi - lo)');
      lines.push('');
      lines.push('def run(df' + prog.inputs.map((d) => ', ' + snake(d.name) + '=' + fx(d.def)).join('') + '):');
      lines.push('    out = pd.DataFrame(index=df.index)');
      prog.vars.forEach((d) => lines.push('    ' + snake(d.name) + ' = pd.Series(' + fx(d.def) + ', index=df.index)'));
      prog.stmts.forEach((s) => {
        if (s.t === 'assign') { lines.push('    ' + snake(s.name) + ' = ' + ex(s.e, 0)); }
        else if (s.t === 'if') {
          const c = s.always ? 'pd.Series(True, index=df.index)' : ex(s.cond, 0);
          s.then.forEach((q) => {
            if (q.t === 'order') { lines.push('    out["' + ({ BUY: 'buy', SELL: 'sell', SELLSHORT: 'sell_short', BUYTOCOVER: 'buy_to_cover' }[q.kind]) + '"] = ' + c + '  # filled next bar at open'); }
            else if (q.t === 'alert') { lines.push('    out["alert"] = ' + c + '  # "' + q.text + '"'); }
            else if (q.t === 'assign') { lines.push('    ' + snake(q.name) + ' = ' + snake(q.name) + '.where(~(' + c + '), ' + ex(q.e, 0) + ')'); }
          });
        }
        else if (s.t === 'plot') { lines.push('    out["' + s.label + '"] = ' + ex(s.e, 0)); }
        else if (s.t === 'risk') { lines.push('    out.attrs["' + (s.kind === 'stop' ? 'stop_loss_pct' : 'profit_target_pct') + '"] = ' + ex(s.e, 0)); }
      });
      lines.push('    return out');
      return lines.join('\n');
    }
    return '';
  }

  english(prog, meta) {
    const fx = (v) => String(Math.round(v * 10000) / 10000);
    const inputU = {}; prog.inputs.forEach((d) => { inputU[d.u] = d; });
    const varU = {}; prog.vars.forEach((d) => { varU[d.u] = d; });
    const fld = (f) => 'the ' + f.toLowerCase();
    const val = (e) => (e.t === 'num' ? fx(e.v) : e.t === 'id' && inputU[e.u] ? inputU[e.u].name + ' (' + fx(inputU[e.u].def) + ')' : ex(e));
    const ex = (e) => {
      switch (e.t) {
        case 'num': return e.bool ? (e.v ? 'true' : 'false') : fx(e.v);
        case 'paren': return ex(e.e);
        case 'field': return fld(e.name);
        case 'id': return inputU[e.u] ? inputU[e.u].name + ' (' + fx(inputU[e.u].def) + ')' : varU[e.u] ? varU[e.u].name : e.name;
        case 'idx': return ex(e.e) + ' ' + e.n + ' bar' + (e.n > 1 ? 's' : '') + ' ago';
        case 'neg': return 'minus ' + ex(e.e);
        case 'not': return 'not (' + ex(e.e) + ')';
        case 'call': {
          const a = e.args;
          const m = {
            AVERAGE: () => 'the ' + val(a[1]) + '-bar simple average of ' + ex(a[0]), XAVERAGE: () => 'the ' + val(a[1]) + '-bar exponential average of ' + ex(a[0]), WAVERAGE: () => 'the ' + val(a[1]) + '-bar weighted average of ' + ex(a[0]),
            RSI: () => 'RSI ' + val(a[1]) + ' of ' + ex(a[0]), MACD: () => 'MACD ' + val(a[1]) + '/' + val(a[2]) + ' of ' + ex(a[0]), STOCHK: () => 'stochastic %K ' + val(a[0]), CCI: () => 'CCI ' + val(a[0]),
            ROC: () => 'the ' + val(a[1]) + '-bar rate of change of ' + ex(a[0]), MOMENTUM: () => 'the ' + val(a[1]) + '-bar momentum of ' + ex(a[0]), ATR: () => 'ATR ' + val(a[0]), STDDEV: () => 'the ' + val(a[1]) + '-bar standard deviation of ' + ex(a[0]),
            BOLLINGERBAND: () => 'the Bollinger band ' + val(a[1]) + ', ' + val(a[2]) + ' deviations, of ' + ex(a[0]), HIGHEST: () => 'the highest ' + ex(a[0]).replace(/^the /, '') + ' of the last ' + val(a[1]) + ' bars', LOWEST: () => 'the lowest ' + ex(a[0]).replace(/^the /, '') + ' of the last ' + val(a[1]) + ' bars',
            ABS: () => 'the absolute value of ' + ex(a[0]), MAX: () => 'the larger of ' + ex(a[0]) + ' and ' + ex(a[1]), MIN: () => 'the smaller of ' + ex(a[0]) + ' and ' + ex(a[1])
          }[e.name];
          return m ? m() : e.raw;
        }
        case 'cross': return ex(e.a) + ' crosses ' + e.dir + ' ' + ex(e.b);
        case 'bin': {
          const w = { '>': 'is above', '<': 'is below', '>=': 'is at or above', '<=': 'is at or below', '=': 'equals', '<>': 'is not equal to', '+': 'plus', '-': 'minus', '*': 'times', '/': 'divided by', and: 'and', or: 'or' }[e.op];
          return ex(e.a) + ' ' + w + ' ' + ex(e.b);
        }
        default: return '';
      }
    };
    const out = [];
    out.push(meta.name + ' is ' + (/^[aeiou]/i.test(meta.kind) ? 'an ' : 'a ') + meta.kind.toLowerCase() + ' for daily bars.');
    if (prog.inputs.length) { out.push('Settings you can change: ' + prog.inputs.map((d) => d.name + ' = ' + fx(d.def)).join(', ') + '.'); }
    prog.stmts.forEach((s) => {
      if (s.t === 'assign') { out.push('Calculate ' + s.name + ' as ' + ex(s.e) + '.'); }
      else if (s.t === 'if') {
        const acts = s.then.map((q) => (q.t === 'order' ? { BUY: 'buy at the next bar\'s open', SELL: 'sell the long position at the next bar\'s open', SELLSHORT: 'sell short at the next bar\'s open', BUYTOCOVER: 'buy back the short at the next bar\'s open' }[q.kind] + (q.label ? ' (signal "' + q.label + '")' : '') : q.t === 'alert' ? 'raise the alert "' + q.text + '"' : 'set ' + q.name + ' to ' + ex(q.e)));
        const txt = acts.join(', then ');
        out.push(s.always ? 'On every bar, ' + txt + '.' : 'When ' + ex(s.cond) + ', ' + txt + (s.els ? '; otherwise ' + s.els.map((q) => (q.t === 'alert' ? 'raise "' + q.text + '"' : q.t === 'assign' ? 'set ' + q.name + ' to ' + ex(q.e) : q.kind.toLowerCase())).join(', ') : '') + '.');
      }
      else if (s.t === 'plot') { out.push('Draw line ' + s.n + ', "' + s.label + '": ' + ex(s.e) + '.'); }
      else if (s.t === 'risk') { out.push(s.kind === 'stop' ? 'Exit with a loss if price moves ' + ex(s.e) + '% against the trade.' : 'Take profit when price gains ' + ex(s.e) + '%.'); }
    });
    return out;
  }


  // ---------- Language: English / Arabic (RTL). Shared by every board; the choice is kept in localStorage 'sts.lang'. ----------
  __i18nBoot() {
    const me = this;
    const DICT = {"% Change": "نسبة التغير", "% Chg": "نسبة التغير", "% CHG": "نسبة التغير", "ALBILAD": "البلاد", "ALERT": "تنبيه", "ALINMA": "الإنماء", "All": "الكل", "ALL": "الكل", "ALRAJHI": "الراجحي", "AMLAK": "أملاك", "Ask about what you see. Pick a question below or type your own.": "اسأل عما تراه. اختر سؤالاً أدناه أو اكتب سؤالك.", "Ask anything…": "اسأل أي شيء…", "Ask anything… (Enter to send)": "اسأل أي شيء… (Enter للإرسال)", "Ask PRO AI": "اسأل PRO AI", "Ask PRO AI about {0}": "اسأل PRO AI عن {0}", "ASTRA INDUSTRIAL": "أسترا الصناعية", "BAWAN": "بوان", "BJAZ": "الجزيرة", "BRIGHT": "فاتح", "BUY": "شراء", "Buy": "شراء", "BUY {0}": "شراء {0}", "BUY {0} · {1} @ {2}": "شراء {0} · {1} @ {2}", "Cash flow": "التدفق النقدي", "Change": "التغير", "Chg": "التغير", "CHG": "التغير", "Clear": "مسح", "Close": "إغلاق", "CLOSE": "الإغلاق", "Close Ask PRO AI": "إغلاق اسأل PRO AI", "Close menu": "إغلاق القائمة", "Colors": "الألوان", "CONTEXT": "السياق", "DARK": "داكن", "DATA {0}-Oct-{1}": "البيانات {0}-أكتوبر-{1}", "DATA {0}-Oct-{1} {2}": "البيانات {0}-أكتوبر-{1} {2}", "DATA {0}-Oct-{1} · {2}": "البيانات {0}-أكتوبر-{1} · {2}", "Day": "يوم", "Display": "العرض", "ETF": "صندوق متداول", "Exit": "خروج", "Flags": "العلامات", "FORMULA": "معادلة", "Formula builder": "منشئ المعادلات", "High": "الأعلى", "HIGH": "الأعلى", "Index": "المؤشر", "Intraday · {0} min": "خلال اليوم · {0} دقيقة", "Language": "اللغة", "Last": "آخر سعر", "LAST": "آخر سعر", "LIVE": "مباشر", "Low": "الأدنى", "LOW": "الأدنى", "MAADEN": "معادن", "Main Market": "السوق الرئيسية", "Market": "السوق", "Market Watch": "مراقبة السوق", "Maximize": "تكبير", "MEPCO": "ميبكو", "Minimize": "تصغير", "MODE": "الوضع", "Name": "الاسم", "NET CASH": "صافي السيولة", "NET CASH%": "% صافي السيولة", "Offline AI": "ذكاء اصطناعي دون اتصال", "Offline assistant: answers are built from the numbers on this screen. Open Smart Ticker inside Claude for full Claude answers.": "مساعد دون اتصال: الإجابات مبنية على الأرقام في هذه الشاشة. افتح Smart Ticker داخل Claude للحصول على إجابات Claude الكاملة.", "OPEN": "الافتتاح", "Open": "فتح", "PREV": "السابق", "Price": "السعر", "Pro Chart": "الرسم البياني المتقدم", "PRO CHART": "الرسم البياني المتقدم", "Quote": "الأسعار", "RANGE": "النطاق", "RANGE %": "% النطاق", "Range %": "% النطاق", "Range bars": "أعمدة النطاق", "Reset": "إعادة ضبط", "Selected · {0}": "المحدد · {0}", "SELL": "بيع", "Sell": "بيع", "SELL {0}": "بيع {0}", "SELL {0} · {1} @ {2}": "بيع {0} · {1} @ {2}", "SEND": "إرسال", "Side": "الاتجاه", "SNB": "الأهلي", "Spread %": "% الفارق", "STOP": "وقف", "Sym": "الرمز", "Symbol": "الرمز", "SYMBOL ▲": "الرمز ▲", "SYMBOLS": "الرموز", "TADAWUL GROUP": "مجموعة تداول", "TAKWEEN": "تكوين", "TEXT": "النص", "THEME": "المظهر", "TICK": "وحدة التغير", "Tick": "وحدة التغير", "TICK {0}": "وحدة التغير {0}", "Time": "الوقت", "Trades": "الصفقات", "Type a symbol and press Enter": "اكتب رمزاً ثم اضغط Enter", "VOL": "الكمية", "VOLUME": "الكمية", "Volume": "الكمية", "WATCH": "المراقبة", "YTD": "منذ بداية العام", "YTD%": "% منذ بداية العام", "{0} AM": "{0} ص", "{0} days": "{0} يوم", "{0} days · {1} min": "{0} يوم · {1} دقيقة", "{0} matches": "{0} نتيجة", "{0} month": "{0} شهر", "{0} rows": "{0} صف", "{0} SNB · {1} ({2})": "{0} الأهلي · {1} ({2})", "{0} week": "{0} أسبوع", "✦ Thinking…": "✦ جارٍ التفكير…", "Ask AI": "اسأل الذكاء الاصطناعي", "CASH": "النقد", "Cash": "النقد", "Cash map %": "خريطة السيولة %", "Connecting…": "جارٍ الاتصال…", "DAY %": "اليوم %", "DAY % ▼": "اليوم % ▼", "Formula": "معادلة", "LAST ▼": "آخر سعر ▼", "MARKET WATCH": "مراقبة السوق", "NAME": "الاسم", "Offline assistant": "المساعد دون اتصال", "Right-click for Ask PRO AI": "انقر بزر الفأرة الأيمن لـ اسأل PRO AI", "SYMBOL": "الرمز", "SYMBOL ▼": "الرمز ▼", "{0} of {1}": "{0} من {1}", "{0} SAR": "{0} ريال", "{0} sh · {1} SAR · {2}": "{0} سهم · {1} ريال · {2}", "{0} weight": "وزن {0}", "✦ ASK PRO AI": "✦ اسأل PRO AI", "✦ Offline AI": "✦ ذكاء اصطناعي دون اتصال", "% CHG ▼": "نسبة التغير ▼", "Buy {0}": "شراء {0}", "CHG ▼": "التغير ▼", "GAP DOWN": "فجوة هابطة", "GAP UP": "فجوة صاعدة", "Sell {0}": "بيع {0}", "Snapshot": "لقطة", "+ Add indicator or pattern": "+ إضافة مؤشر فني أو نموذج", "+ Compare": "+ مقارنة", "1M HI": "أعلى شهر", "1M LO": "أدنى شهر", "Add indicator…": "إضافة مؤشر فني…", "Alert": "تنبيه", "ALL RULES HOLD": "جميع القواعد متحققة", "Alternate bat": "الخفاش البديل", "Area": "مساحة", "Aroon {0} (up − down)": "أرون {0} (الصعود − الهبوط)", "Arrow": "سهم", "Ask PRO AI about this chart": "اسأل PRO AI عن هذا الرسم البياني", "AUTO": "تلقائي", "Auto Fibonacci": "فيبوناتشي تلقائي", "Auto · best fit": "تلقائي · أفضل ملاءمة", "AUTO-DETECT": "اكتشاف تلقائي", "B does not exceed {0} of A": "B لا يتجاوز {0} من A", "B retraces at least {0} of A": "B يرتد بنسبة {0} على الأقل من A", "Bars (OHLC)": "أعمدة (OHLC)", "Bars, indicators, signals, patterns and the Elliott count shown on this chart · {0} approximate daily bars": "الأعمدة والمؤشرات الفنية والإشارات والنماذج وعدّ موجات إليوت المعروضة على هذا الرسم البياني · {0} أعمدة يومية تقريبية", "Baseline": "خط الأساس", "Bat": "الخفاش", "BEAR ENGULF": "ابتلاع هابط", "BEAR MARUBOZU": "ماروبوزو هابط", "BEARISH": "هابط", "Bearish candle": "شمعة هابطة", "Bearish engulfing": "ابتلاع هابط", "Bearish marubozu": "ماروبوزو هابط", "BIAS": "الاتجاه العام", "Bollinger %B {0} {1}": "بولنجر %B {0} {1}", "BULLISH": "صاعد", "Butterfly": "الفراشة", "C beyond A": "C يتجاوز A", "C ends at A": "C ينتهي عند A", "C ends near the end of A (±{0} of A)": "C ينتهي قرب نهاية A (±{0} من A)", "Candle pattern": "نموذج شموع", "Candles": "شموع", "Candlestick": "الشموع اليابانية", "CANDLESTICK · DETECTED ON THIS CHART": "الشموع اليابانية · مكتشفة على هذا الرسم البياني", "Channel": "قناة", "CHANNEL": "قناة", "Chart": "الرسم البياني", "Chart menu": "قائمة الرسم البياني", "Chart patterns": "نماذج الرسم البياني", "CHART PATTERNS & CHANNELS": "نماذج الرسم البياني والقنوات", "CHART TYPE": "نوع الرسم البياني", "Click each pivot · ratios checked live": "انقر على كل نقطة ارتكاز · يتم التحقق من النسب مباشرة", "Click each wave point · rules checked live": "انقر على كل نقطة موجة · يتم التحقق من القواعد مباشرة", "Click on the chart": "انقر على الرسم البياني", "Click the start and end points": "انقر على نقطتي البداية والنهاية", "CLOSE AT LOW": "إغلاق عند الأدنى", "CLOSE IN RANGE": "إغلاق ضمن النطاق", "COMBINATION": "مركّبة", "Contracting triangle": "مثلث متقلص", "CORRECTIVE": "تصحيحية", "Crab": "السلطعون", "Cross": "تقاطع", "Cup and handle": "الكوب والعروة", "Cursors": "المؤشرات", "Cycles": "الدورات", "Cypher": "سايفر", "CYPHER · {0} · NOT VALID": "سايفر · {0} · غير صالح", "DATA": "البيانات", "DATA WINDOW ·": "نافذة البيانات ·", "Date and price range": "نطاق التاريخ والسعر", "Date range": "نطاق التاريخ", "Deep crab": "السلطعون العميق", "Doji": "دوجي", "Donchian mid {0}": "منتصف دونشيان {0}", "Dot": "نقطة", "Double bottom {0} / {1}": "القاع المزدوج {0} / {1}", "DOUBLE BOTTOM · NECK {0} · UNCONFIRMED": "قاع مزدوج · خط العنق {0} · غير مؤكد", "Double three": "الثلاثي المزدوج", "Double top / bottom": "القمة / القاع المزدوج", "ELLIOTT": "إليوت", "Elliott wave": "موجات إليوت", "Elliott wave reading: Regular flat (CORRECTIVE), fit {0}, all rules hold. Waves: {1} {2} OCT {3}, A {4} OCT {5}, B {6} OCT {7}, C {8} OCT {9}. Targets: C ends at A {10}, C = {11} × A {12}. Models are scored on a zig-zag of {13} swings; with only {14} bars the count is a hypothesis to watch, not a confirmed structure.": "قراءة موجات إليوت: مسطح منتظم (تصحيحي)، التطابق {0}، جميع القواعد مستوفاة. الموجات: {1} {2} أكتوبر {3}، A {4} أكتوبر {5}، B {6} أكتوبر {7}، C {8} أكتوبر {9}. الأهداف: تنتهي C عند A {10}، C = {11} × A {12}. تُقيَّم النماذج على متعرج من {13} تأرجحات؛ ومع {14} شمعة فقط يبقى العد فرضية للمتابعة وليس بنية مؤكدة.", "Elliott waves": "موجات إليوت", "EMA {0} close": "EMA {0} الإغلاق", "Ending diagonal": "القطري الختامي", "Eraser": "الممحاة", "Every model is tested on every run of ZigZag pivots; the best-fitting run is drawn. Fit = rules (double weight) + guidelines. Prices are read from the PRO {0} chart and are approximate.": "يُختبر كل نموذج على كل تسلسل من نقاط الارتكاز المتعرجة، ويُرسم التسلسل الأكثر تطابقاً. التطابق = القواعد (بوزن مضاعف) + الإرشادات. الأسعار مأخوذة من الرسم البياني PRO {0} وهي تقريبية.", "Expanded flat": "المسطح الممتد", "Expanding triangle": "المثلث المتوسع", "Explain the Elliott wave count": "اشرح عدّ موجات إليوت", "Explain the patterns": "اشرح النماذج", "Explain the {0} OCT candle": "اشرح شمعة {0} أكتوبر", "Explain the {0} SEP candle": "اشرح شمعة {0} سبتمبر", "Explain this chart": "اشرح هذا الرسم البياني", "Favourite": "المفضلة", "Fibonacci": "فيبوناتشي", "Fibonacci channel": "قناة فيبوناتشي", "Fibonacci circles": "دوائر فيبوناتشي", "Fibonacci retracement": "تصحيح فيبوناتشي", "Fibonacci speed resistance arcs": "أقواس مقاومة السرعة لفيبوناتشي", "Fibonacci speed resistance fan": "مروحة مقاومة السرعة لفيبوناتشي", "Fibonacci spiral": "حلزون فيبوناتشي", "FIBONACCI TARGETS": "أهداف فيبوناتشي", "Fibonacci time zones": "المناطق الزمنية لفيبوناتشي", "Fibonacci wedge": "وتد فيبوناتشي", "Flag": "العلم", "FLAGS": "الأعلام", "Forecast": "التوقع", "Forecast & position": "التوقع والمركز", "FORMING": "قيد التكوّن", "Four charts": "أربعة رسوم بيانية", "Gann": "جان", "GAP DOWN OPEN": "افتتاح بفجوة هابطة", "GAP UP OPEN": "افتتاح بفجوة صاعدة", "Gartley": "جارتلي", "GUIDELINES": "الإرشادات", "Harmonic": "توافقي", "HARMONIC MODEL MATCHER · ZIGZAG PIVOTS": "مطابقة النماذج التوافقية · نقاط الارتكاز المتعرجة", "Harmonic patterns": "النماذج التوافقية", "HEAVY OUTFLOW": "سيولة خارجة كبيرة", "Heikin Ashi": "هايكن آشي", "HIST": "المدرج", "Hollow candles": "شموع مجوفة", "Impulse": "دافعة", "Impulse wave ({0}-{1}-{2}-{3}-{4})": "موجة دافعة ({0}-{1}-{2}-{3}-{4})", "Indicators, patterns & tools": "المؤشرات الفنية والنماذج والأدوات", "INV. HAMMER": "مطرقة مقلوبة", "Inverted hammer": "المطرقة المقلوبة", "Kagi": "كاجي", "Leading diagonal": "القطري القائد", "Line": "خط", "Line break": "كسر الخط", "Lock all drawings": "قفل جميع الرسومات", "LOG": "لوغاريتمي", "Long bearish candle": "شمعة هابطة طويلة", "Long position": "مركز شراء", "MACD {0} {1} {2} HIST": "MACD {0} {1} {2} المدرج", "MACD {0} {1} {2} SIG": "MACD {0} {1} {2} الإشارة", "Magnet": "المغناطيس", "Magnet: snap to open, high, low, close": "المغناطيس: الالتصاق بالافتتاح والأعلى والأدنى والإغلاق", "MARKET PATTERN SCANNER": "ماسح نماذج السوق", "MAs: close above = buy. RSI <{0} buy, >{1} sell. Stochastic <{2} / >{3}. %R <{4} / >{5}. CCI <{6} / >{7}. MACD vs signal. Short MACD and MA lengths because the chart holds {8} bars.": "المتوسطات المتحركة: الإغلاق أعلاها = شراء. RSI أقل من {0} شراء، أعلى من {1} بيع. ستوكاستيك <{2} / >{3}. %R <{4} / >{5}. CCI <{6} / >{7}. MACD مقابل خط الإشارة. أطوال MACD والمتوسطات قصيرة لأن الرسم البياني يضم {8} شمعة.", "Measure": "القياس", "Measure & zoom": "القياس والتكبير", "Momentum {0}": "الزخم {0}", "MOTIVE": "دافعة", "MOVING AVERAGES": "المتوسطات المتحركة", "MOVING AVERAGES · CLOSE {0}": "المتوسطات المتحركة · الإغلاق {0}", "NEEDS TICKS": "يتطلب بيانات الصفقات", "NEUT {0}": "محايد {0}", "NEUTRAL": "محايد", "OCT": "أكتوبر", "One chart": "رسم بياني واحد", "OSCILLATORS": "المذبذبات", "PATTERN": "النموذج", "PATTERNS": "النماذج", "Pitchforks": "الشوكات", "Point & Figure": "النقطة والرقم", "Price chart. Right-click for Ask PRO AI. Left and right arrow keys move between bars.": "الرسم البياني للسعر. انقر بزر الفأرة الأيمن لسؤال PRO AI. تنقّل بين الشموع بمفتاحي الأسهم الأيمن والأيسر.", "Price range": "نطاق السعر", "Range": "النطاق", "Rectangle": "مستطيل", "Regular flat": "المسطح المنتظم", "Remove all drawings": "إزالة جميع الرسومات", "Renko": "رينكو", "RESIST.": "مقاومة", "Resistance {0}–{1}": "المقاومة {0}–{1}", "RULE BROKEN": "قاعدة مخالفة", "RULES (MUST HOLD)": "القواعد (إلزامية)", "RULES OK": "القواعد مستوفاة", "Running flat": "المسطح الجاري", "SEP": "سبتمبر", "Shapes & text": "الأشكال والنصوص", "SHOOTING STAR": "الشهاب", "Shooting star": "الشهاب", "Short position": "مركز بيع", "SIG": "الإشارة", "SIGNALS": "الإشارات", "SMART TICKER · TDWL · LINKED TO MARKET WATCH": "SMART TICKER · TDWL · مرتبط بمراقبة السوق", "Stochastic %K {0} {1} {2}": "ستوكاستيك %K {0} {1} {2}", "STRENGTH": "القوة", "STRONG SELL": "بيع قوي", "SUMMARY": "الملخص", "SUPPORT": "الدعم", "Support / resistance": "الدعم / المقاومة", "Support {0}–{1}": "الدعم {0}–{1}", "TDWL MAIN MARKET · DAILY CANDLE · {0} OCT {1} · {2} SYMBOLS": "TDWL السوق الرئيسية · شمعة يومية · {0} أكتوبر {1} · {2} رمز", "TOOL": "الأداة", "Trend & key levels": "الاتجاه والمستويات الرئيسية", "Trend line": "خط الاتجاه", "Trend lines & channels": "خطوط الاتجاه والقنوات", "Trend-based Fibonacci extension": "امتداد فيبوناتشي المبني على الاتجاه", "Trend-based Fibonacci time": "زمن فيبوناتشي المبني على الاتجاه", "Triangle": "مثلث", "Triple three": "الثلاثي الثلاثي", "True range": "المدى الحقيقي", "Two charts": "رسمان بيانيان", "Unconfirmed until a close above neckline {0} · target {1}": "غير مؤكد حتى الإغلاق فوق خط العنق {0} · الهدف {1}", "Volume tools": "أدوات الكمية", "WAVE MODELS · BEST FIT ON THIS CHART": "نماذج الموجات · الأكثر تطابقاً على هذا الرسم البياني", "Wedge": "الوتد", "What do the indicators say?": "ماذا تقول المؤشرات الفنية؟", "Williams %R {0}": "ويليامز %R {0}", "Write your own formula or strategy": "اكتب معادلتك أو استراتيجيتك الخاصة", "yes": "نعم", "ZIGZAG": "المتعرج", "Zigzag": "المتعرج", "Zoom in": "تكبير", "Zoom out": "تصغير", "{0} (Albilad MSCI Saudi Growth ETF), daily, {1} SEP → {2} OCT: {3} → {4} ({5}). Range {6}–{7}. The regression channel slopes down ({8} SAR/day). Technical summary: SELL ({9} buy / {10} sell / {11} neutral of {12}). RSI {13} {14}, MACD above its signal. Double bottom forming, neckline {15}. Elliott: Regular flat.\nOnly {16} approximate daily bars — treat this as a reading of the chart, not a forecast.": "{0} (صندوق البلاد إم إس سي آي للنمو السعودي المتداول)، يومي، {1} سبتمبر → {2} أكتوبر: {3} → {4} ({5}). النطاق {6}–{7}. قناة الانحدار تميل للهبوط ({8} ريال/يوم). الملخص الفني: بيع ({9} شراء / {10} بيع / {11} محايد من {12}). RSI {13} {14}، وMACD فوق خط الإشارة. قاع مزدوج قيد التكوّن، خط العنق {15}. إليوت: مسطح منتظم.\nفقط {16} شمعة يومية تقريبية — تعامل مع هذا كقراءة للرسم البياني وليس توقعاً.", "{0} ALBILAD SAUDI GROWTH ETF · daily · {1} ({2})": "{0} صندوق البلاد للنمو السعودي المتداول · يومي · {1} ({2})", "{0} close": "إغلاق {0}", "{0} highs in the zone": "{0} قمم في المنطقة", "{0} lows in the zone": "{0} قيعان في المنطقة", "{0} OCT": "{0} أكتوبر", "{0} OCT {1}": "{0} أكتوبر {1}", "{0} of XC": "{0} من XC", "{0} PIVOTS": "{0} نقاط ارتكاز", "{0} SEP {1}": "{0} سبتمبر {1}", "{0} SEP – {1} OCT {2} · {3} DAILY BARS · {4} INDICATOR PANES": "{0} سبتمبر – {1} أكتوبر {2} · {3} شمعة يومية · {4} لوحات مؤشرات فنية", "{0} SEP → {1} OCT · {2} SAR a day": "{0} سبتمبر → {1} أكتوبر · {2} ريال يومياً", "▶ Replay": "▶ إعادة التشغيل", "◎ C ends at A · {0}": "◎ تنتهي C عند A · {0}", "★ = FAVOURITE": "★ = المفضلة", "★ TOOLS": "★ الأدوات", "✦ Ask AI": "✦ اسأل الذكاء الاصطناعي", "Alerts": "التنبيهات", "Support": "الدعم", "type": "اكتب", "ABCD pattern": "نموذج ABCD", "Anchored volume profile": "ملف الكمية المثبت", "Anchored VWAP": "VWAP مثبت", "Andrews pitchfork": "شوكة أندروز", "Aroon": "أرون", "Auto Fibonacci extension": "امتداد فيبوناتشي التلقائي", "Auto Fibonacci retracement": "تصحيح فيبوناتشي التلقائي", "bars": "شموع", "Bearish harami": "هارامي الهابط", "Beta vs TASI": "بيتا مقابل TASI", "Bollinger %B": "بولينجر %B", "Brush": "الفرشاة", "Bullish engulfing": "الابتلاعية الصاعدة", "Bullish harami": "هارامي الصاعد", "Callout": "تعليق توضيحي", "Candlestick patterns": "نماذج الشموع", "Cash flow · TDWL": "التدفق النقدي · TDWL", "Comment": "تعليق", "Compare": "مقارنة", "Connors RSI": "RSI كونورز", "Correction wave (A-B-C)": "موجة تصحيحية (A-B-C)", "Correlation coefficient": "معامل الارتباط", "Cyclic lines": "الخطوط الدورية", "Cypher pattern": "نموذج سايفر", "daily": "يومي", "Disjoint channel": "قناة منفصلة", "Double bottom": "القاع المزدوج", "Double combo (W-X-Y)": "التركيبة المزدوجة (W-X-Y)", "Double EMA (DEMA)": "المتوسط الأسي المزدوج (DEMA)", "Double three W-X-Y": "الثلاثية المزدوجة W-X-Y", "Double top": "القمة المزدوجة", "Dragonfly doji": "دوجي اليعسوب", "Ellipse": "قطع ناقص", "Envelopes": "المغلفات", "Extended line": "خط ممتد", "Fib": "فيبوناتشي", "Fixed range volume profile": "ملف الكمية لنطاق ثابت", "Flat top / bottom": "قمة / قاع مسطح", "Gann box": "صندوق جان", "Gann fan": "مروحة جان", "Gann square": "مربع جان", "Gann square fixed": "مربع جان الثابت", "Gravestone doji": "دوجي شاهد القبر", "Hammer": "المطرقة", "Hanging man": "الرجل المشنوق", "Head and shoulders": "الرأس والكتفين", "Horizontal line": "خط أفقي", "Horizontal ray": "شعاع أفقي", "Inside pitchfork": "الشوكة الداخلية", "Kicker": "نموذج الكيكر", "Leading / ending diagonal": "القطري الافتتاحي / الختامي", "Marubozu": "ماروبوزو", "Modified Schiff pitchfork": "شوكة شيف المعدلة", "Momentum": "الزخم", "Morning star": "نجمة الصباح", "Parabolic SAR": "مؤشر SAR المكافئ", "Parallel channel": "قناة متوازية", "Path": "مسار", "Piercing line": "الخط الثاقب", "Price label": "تسمية السعر", "Ray": "شعاع", "Relative & statistics": "النسبي والإحصاءات", "Relative strength vs sector": "القوة النسبية مقابل القطاع", "Relative strength vs TASI": "القوة النسبية مقابل TASI", "running": "قيد التشغيل", "Schiff pitchfork": "شوكة شيف", "session": "الجلسة", "Shark": "القرش", "Sine line": "خط جيبي", "Spinning top": "القمة الدوارة", "Stochastic": "ستوكاستيك", "Stochastic RSI": "ستوكاستيك RSI", "Supertrend": "سوبر ترند", "Text": "نص", "Three drives": "الدفعات الثلاث", "Three drives pattern": "نموذج الدفعات الثلاث", "Three white soldiers": "الجنود الثلاثة البيض", "Time cycles": "الدورات الزمنية", "Trend": "الاتجاه", "Trend angle": "زاوية الاتجاه", "Trend lines": "خطوط الاتجاه", "Triangle wave (A-B-C-D-E)": "موجة المثلث (A-B-C-D-E)", "Triple combo (W-X-Y-X-Z)": "التركيبة الثلاثية (W-X-Y-X-Z)", "Triple EMA (TEMA)": "المتوسط الأسي الثلاثي (TEMA)", "Triple three W-X-Y-X-Z": "الثلاثية الثلاثية W-X-Y-X-Z", "Triple top": "القمة الثلاثية", "Tweezer top": "قمة الملقط", "Vertical line": "خط عمودي", "Volatility": "التذبذب", "Volume-weighted MA": "المتوسط المتحرك المرجح بالكمية", "Vortex": "مؤشر الدوامة", "Williams %R": "ويليامز %R", "XABCD pattern": "نموذج XABCD", "ZigZag": "زيغ زاغ", "Zigzag A-B-C": "زيغ زاغ A-B-C", "{0} lines": "{0} خطوط", "+ Add": "+ إضافة", "After \"then\" write an action: Buy, Sell, SellShort, BuyToCover, Alert(\"…\"), a variable assignment, or Begin … End": "بعد \"then\" اكتب إجراءً: Buy أو Sell أو SellShort أو BuyToCover أو Alert(\"…\") أو إسناد قيمة لمتغير أو Begin … End", "Albilad MSCI Saudi Growth ETF · sample": "Albilad MSCI Saudi Growth ETF · عينة", "Default value": "القيمة الافتراضية", "Draw line {0}, \"Zero\": {1}.": "ارسم الخط {0}، \"Zero\": {1}.", "Fast": "سريع", "Fast stochastic %K, {0}–{1} · OSCILLATOR": "ستوكاستيك سريع %K، {0}–{1} · مذبذب", "IND": "مؤشر", "Indicator": "مؤشر فني", "Indicators ▾": "المؤشرات ▾", "Inputs": "المدخلات", "Len {0} · {1} alerts": "Len {0} · {1} تنبيهات", "Length": "الطول", "Level": "المستوى", "Line {0}": "الخط {0}", "Logic ▾": "المنطق ▾", "Math ▾": "رياضيات ▾", "MetaStock formula language": "لغة معادلات MetaStock", "now {0}": "الآن {0}", "Number": "رقم", "off": "متوقف", "Price ▾": "السعر ▾", "Relative strength index, {0}–{1} · OSCILLATOR": "مؤشر القوة النسبية، {0}–{1} · مذبذب", "Risk": "المخاطر", "Rules": "القواعد", "Save": "حفظ", "SCAN": "مسح", "Scan": "مسح", "Search": "بحث", "Stop": "وقف", "Strategy": "استراتيجية", "swing {0} alerts": "تأرجح {0} تنبيهات", "Thinking…": "جارٍ التفكير…", "Tip": "نصيحة", "TO": "إلى", "TYPE": "النوع", "Value": "القيمة", "{0} bar": "{0} شمعة", "{0} bars": "{0} شموع", "{0} SEP": "{0} سبتمبر", "{0} trade · {1}": "{0} صفقة · {1}", "— Indicators —": "— المؤشرات الفنية —", "— Inputs —": "— المدخلات —", "— Price —": "— السعر —", "— Value —": "— القيمة —", "● {0} error": "● {0} خطأ", "✦ AI": "✦ ذكاء اصطناعي", "/ month": "/ شهرياً", "AGE": "العمر", "for": "مقابل", "Total": "الإجمالي", "{0}–{1} kg": "{0}–{1} كجم", "+ Chart": "+ رسم بياني", "+ Text": "+ نص", "+ ✦ AI": "+ ✦ ذكاء اصطناعي", "ASK": "العرض", "Daily": "يومي", "Daily {0}": "يومي {0}", "Date": "التاريخ", "HISTORY": "السجل التاريخي", "Historical": "تاريخي", "LIVE ●": "مباشر ●", "LIVE ● {0}": "مباشر ● {0}", "Last {0} min": "آخر {0} دقيقة", "Last {0} min · {1} cols": "آخر {0} دقيقة · {1} أعمدة", "Live": "مباشر", "Live · {0} s": "مباشر · {0} ث", "Mar": "مارس", "Mode": "الوضع", "Net cash flow": "صافي التدفق النقدي", "Oct": "أكتوبر", "Oct-{0}": "أكتوبر-{0}", "Off": "إيقاف", "Range:": "النطاق:", "Rows": "الصفوف", "Sep": "سبتمبر", "Sep-{0}": "سبتمبر-{0}", "To": "إلى", "Value ≥ {0}": "القيمة ≥ {0}", "Volume {0}": "الكمية {0}", "{0} selected": "{0} محدد", "{0} up · {1} down": "{0} مرتفع · {1} منخفض", "{0} · ALBILAD": "{0} · البلاد", "{0} · ALINMA": "{0} · الإنماء", "{0} · ALRAJHI": "{0} · الراجحي", "{0} · MAADEN": "{0} · معادن", "{0} · SNB": "{0} · الأهلي", "{0} · TADAWUL GROUP": "{0} · مجموعة تداول", "{0} · daily · {1} cols": "{0} · يومي · {1} أعمدة", "{0}-Apr-{1} → {2}-Oct-{3} · daily": "{0}-أبريل-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Jan-{1} → {2}-Oct-{3} · daily": "{0}-يناير-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Jan-{1} → {2}-Oct-{3} · weekly": "{0}-يناير-{1} → {2}-أكتوبر-{3} · أسبوعي", "{0}-Jul-{1} → {2}-Oct-{3} · daily": "{0}-يوليو-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Oct-{1}": "{0}-أكتوبر-{1}", "{0}-Oct-{1} ·": "{0}-أكتوبر-{1} ·", "{0}-Oct-{1} · {2} – {3}": "{0}-أكتوبر-{1} · {2} – {3}", "{0}-Oct-{1} → {2}-Oct-{3} · daily": "{0}-أكتوبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Sep-{1}": "{0}-سبتمبر-{1}", "{0}-Sep-{1} → {2}-Oct-{3} · daily": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Sep-{1} → {2}-Oct-{3} · monthly": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · شهري", "{0}-Sep-{1} → {2}-Oct-{3} · weekly": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · أسبوعي", "▲ ASC": "▲ تصاعدي", "▼ DESC": "▼ تنازلي", "+ INDICATOR": "+ مؤشر", "Bollinger bandwidth %": "عرض نطاق بولينجر %", "Chg %": "نسبة التغير", "Expected": "متوقع", "Intraday · {0} criteria · ≥{1}": "خلال اليوم · {0} شروط · ≥{1}", "MACD line": "خط MACD", "Match": "مطابقة", "Net cash Σ": "صافي السيولة Σ", "Net cash Σ({0})": "صافي السيولة Σ({0})", "RSI({0}) between {1} and {2}": "RSI({0}) بين {1} و {2}", "Rate of change %": "معدل التغير %", "Remove": "إزالة", "SCANNER": "الماسح", "Scan ·": "مسح ·", "Scan:": "مسح:", "Stochastic %K": "ستوكاستيك %K", "Unexpected \"": "غير متوقع \"", "Unexpected \">\"": "غير متوقع \">\"", "Unknown name": "اسم غير معروف", "a value": "قيمة", "fast": "سريع", "is above": "أعلى من", "is below": "أدنى من", "sig": "إشارة", "slow": "بطيء", "vs {0}": "مقابل {0}", "{0} HI": "{0} الأعلى", "{0} LO": "{0} الأدنى", "{0} min": "{0} دقيقة", "✦ SCAN": "✦ مسح", "All · {0}": "الكل · {0}", "ETF · {0}": "صندوق متداول · {0}", "Index · {0}": "المؤشر · {0}", "List": "القائمة", "NET": "الصافي", "columns ·": "أعمدة ·", "rules": "قواعد", "shown": "معروض", "⁦NET⁩": "⁦الصافي⁩", "⁦shown⁩": "⁦معروضة⁩", "#{0} %K({1}) is below {2}": "#{0} ‏%K({1}) أقل من {2}", "#{0} RSI({1}) is below {2}": "#{0} RSI({1}) أقل من {2}", "%K({0}) is below {1}": "%K({0}) أقل من {1}", "AI ≥ {0}": "ذكاء اصطناعي ≥ {0}", "AND": "و", "Ask PRO AI →": "اسأل PRO AI ←", "Buy to cover": "شراء للتغطية", "Cash {0} SAR": "النقد {0} ريال", "LONG": "شراء", "QUICK": "سريع", "RSI({0}) is below {1}": "RSI({0}) أقل من {1}", "RULE {0}": "القاعدة {0}", "Save →": "حفظ ←", "Sell short": "بيع على المكشوف", "Slow": "بطيء", "Stop {0}": "وقف {0}", "Summary": "الملخص", "TDWL · {0}-Oct-{1} {2}": "TDWL · {0}-أكتوبر-{1} {2}", "THEN": "ثم", "Weight": "الوزن", "When": "عندما", "above": "أعلى من", "and": "و", "at": "عند", "at or above (≥)": "عند أو أعلى من (≥)", "at or below (≤)": "عند أو أدنى من (≤)", "bars ago": "شمعات مضت", "below": "أدنى من", "crosses": "يتقاطع", "equals (=)": "يساوي (=)", "is above (>)": "أعلى من (>)", "is below (<)": "أدنى من (<)", "not equal (≠)": "لا يساوي (≠)", "then": "ثم", "today −{0}": "اليوم −{0}", "vs previous close": "مقابل الإغلاق السابق", "{0} / {1} done": "{0} / {1} منجز", "{0} ALINMA · {1} SAR · {2} · P&L {3} · today {4}": "{0} الإنماء · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ALRAJHI · {1} SAR · {2} · P&L {3} · today {4}": "{0} الراجحي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ASTRA INDUSTRIAL · {1} SAR · {2} · P&L {3} · today {4}": "{0} أسترا الصناعية · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} BJAZ · {1} SAR · {2} · P&L {3} · today {4}": "{0} BJAZ · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MAADEN · {1} SAR · {2} · P&L {3} · today {4}": "{0} معادن · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MEPCO · {1} SAR · {2} · P&L {3} · today {4}": "{0} MEPCO · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} OCT @ {1}": "{0} أكتوبر @ {1}", "{0} SNB · {1} SAR · {2} · P&L {3} · today {4}": "{0} الأهلي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} TADAWUL GROUP · {1} SAR · {2} · P&L {3} · today {4}": "{0} مجموعة تداول · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} of {1} shown": "عرض {0} من {1}", "{0} presets": "{0} إعدادات مسبقة", "{0} · cap {1}": "{0} · الحد الأقصى {1}", "▲ above {0} cap": "▲ أعلى من حد {0}", "Cash in": "السيولة الداخلة", "Cash map": "خريطة السيولة", "Click": "انقر", "Cumulative": "تراكمي", "IN {0}": "في {0}", "Mid": "المتوسط", "Net cash": "صافي السيولة", "OUT {0}": "خارج {0}", "Regular": "الجلسة العادية", "Spread": "الفارق", "Spread {0} · {1}": "الفارق {0} · {1}", "Vol": "الكمية", "{0} s": "{0} ث", "{0} tr": "{0} صفقة", "· loaded": "· تم التحميل", "· now": "· الآن", "Trade": "تداول", "Tools": "الأدوات", "Settings": "الإعدادات", "RIBL": "الرياض", "NASEEJ": "نسيج", "SHAKER": "شاكر", "ASLAK": "أسلاك", "SHL": "دار التمليك", "BCI": "الكيميائية الأساسية", "EIC": "صناعات كهربائية", "Indicators": "المؤشرات", "Math": "رياضيات", "Logic": "منطق", "{0} trade": "{0} صفقة", "{0} trades": "{0} صفقات", "CLOSE AT HIGH": "إغلاق عند الأعلى", "LAST PIVOT STILL FORMING": "آخر قمة/قاع لم يكتمل بعد", "FIT {0}": "التطابق {0}", "Albilad MSCI Saudi Growth ETF": "صندوق البلاد إم إس سي آي للنمو السعودي المتداول", "Buy {0} SAR": "شراء {0} ريال", "Sell {0} SAR": "بيع {0} ريال", "{0} shown": "{0} معروض", "{0} columns · {1} rules": "{0} أعمدة · {1} قواعد", "Default": "الافتراضي", "OK": "موافق", "panel": "لوحة", "{0} hidden": "{0} مخفي", "✦ Claude": "✦ Claude", "move": "تنقّل", "run": "تنفيذ", "close": "إغلاق", "done": "منجز", "✦ Ask PRO AI about": "✦ اسأل PRO AI عن", "Spread —": "الفارق —", "Spread {0} · {1}%": "الفارق {0} · {1}%", "Map {0}": "الخريطة {0}", "Me": "حسابي", "Net {0}": "الصافي {0}", "Show": "عرض", "Watch": "المراقبة", "YTD {0}": "منذ بداية العام {0}", "▸ TASI": "▸ تاسي", "✦ Ask PRO AI": "✦ اسأل PRO AI", "· Trades": "· الصفقات", "Connect": "اتصال", "DFN Client API": "واجهة DFN البرمجية", "DFN Client API…": "واجهة DFN البرمجية…", "MARKET": "السوق", "All {0}": "الكل {0}", "Settings…": "الإعدادات…", "Small": "صغير", "Large": "كبير", "ON": "تشغيل", "{0} ms": "{0} مللي ثانية", "Reset…": "إعادة ضبط…", "{0} KB": "{0} كيلوبايت", "Clear search": "مسح البحث", "PRO AI": "PRO AI", "Data": "البيانات", "SAMPLE": "عينة", "SAMPLE CHART": "رسم بياني نموذجي", "connect the DFN Client API for live charts": "اتصل بواجهة DFN البرمجية للرسوم المباشرة", "Chart symbol": "رمز الرسم البياني", "loading daily history from DFN…": "جارٍ تحميل السجل اليومي من DFN…", "Intraday bars are built from the trades the DFN stream sends (a catch-up batch at connection, then every new trade).": "تُبنى الأشرطة اللحظية من الصفقات التي يرسلها بث DFN (دفعة استدراك عند الاتصال ثم كل صفقة جديدة).", "Daily, weekly and monthly bars come from the DFN backlog service; today's bar from the live stream.": "تأتي الأشرطة اليومية والأسبوعية والشهرية من خدمة السجل في DFN، وشريط اليوم من البث المباشر.", "Recorded 9408 daily bars from PRO 12 (08 Sep – 08 Oct 2026)": "أشرطة يومية مسجلة للرمز 9408 من PRO 12 (08 سبتمبر – 08 أكتوبر 2026)", "{0} × 1m bars from {1} trades since {2}": "{0} × أشرطة 1m من {1} صفقة منذ {2}", "collecting live bars for {0}: {1} of {2} (1m)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (1m)", "{0} × 5m bars from {1} trades since {2}": "{0} × أشرطة 5m من {1} صفقة منذ {2}", "collecting live bars for {0}: {1} of {2} (5m)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (5m)", "{0} × 15m bars from {1} trades since {2}": "{0} × أشرطة 15m من {1} صفقة منذ {2}", "collecting live bars for {0}: {1} of {2} (15m)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (15m)", "{0} × 1h bars from {1} trades since {2}": "{0} × أشرطة 1h من {1} صفقة منذ {2}", "collecting live bars for {0}: {1} of {2} (1h)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (1h)", "{0} × 4h bars from {1} trades since {2}": "{0} × أشرطة 4h من {1} صفقة منذ {2}", "collecting live bars for {0}: {1} of {2} (4h)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (4h)", "collecting live bars for {0}: {1} of {2} (1D)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (1D)", "collecting live bars for {0}: {1} of {2} (1W)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (1W)", "collecting live bars for {0}: {1} of {2} (1M)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (1M)", "sample until {0} has {1} bars": "عينة حتى يصبح للرمز {0} عدد {1} شريطاً", "1-MINUTE": "دقيقة", "5-MINUTE": "5 دقائق", "15-MINUTE": "15 دقيقة", "HOURLY": "ساعة", "4-HOUR": "4 ساعات", "DAILY": "يومي", "WEEKLY": "أسبوعي", "MONTHLY": "شهري", "Portfolio ✦ AI": "المحفظة ✦ ذكاء اصطناعي", "Auctions": "المزادات", "Menu map": "خريطة القوائم", "Studies library": "مكتبة المؤشرات", "Profile": "الملف الشخصي", "DirectFN · TDWL design prototype · data from {0}-Oct-{1} screenshots": "DirectFN · نموذج تصميم لتداول · بيانات من لقطات شاشة {0}-أكتوبر-{1}", "File": "ملف", "Row menu": "قائمة الصف", "{0} holding shows strong net cash outflow": "سهم واحد ({0}) يُظهر تدفقاً نقدياً خارجاً قوياً", "{0} positions are more than {1} below cost": "{0} مراكز تقل بأكثر من {1} عن التكلفة", "Price set by rule {0}: Smallest surplus among equal volumes": "السعر محدد بالقاعدة {0}: أقل فائض بين الكميات المتساوية", "Price set by rule {0}: Market pressure (surplus all on one side)": "السعر محدد بالقاعدة {0}: ضغط السوق (الفائض كله في جانب واحد)", "Price set by rule {0}: Closest to the reference price": "السعر محدد بالقاعدة {0}: الأقرب إلى السعر المرجعي", "ALL SECTORS": "كل القطاعات", "Inputs & vars": "المدخلات والمتغيرات", "Actions": "إجراءات", "{0} order signals": "{0} إشارات أوامر", "fills at the next bar's open": "التنفيذ عند افتتاح الشمعة التالية", "HEAVY INFLOW": "دخول سيولة كبير", "REGULAR FLAT": "تصحيح مسطح منتظم", "{0} holdings show strong net cash outflow": "{0} أسهم تظهر صافي تدفق نقدي خارج قوي", "{0} position is more than {1} below cost": "مركز {0} أقل من التكلفة بأكثر من {1}", "{0} unchanged vs prev close": "{0} دون تغيير مقابل الإغلاق السابق", "Price set by rule {0}: Highest executable volume": "تم تحديد السعر بالقاعدة {0}: أعلى كمية قابلة للتنفيذ", "Surplus buy {0}": "فائض شراء {0}", "Surplus sell {0}": "فائض بيع {0}", "Analyze": "تحليل", "Help": "المساعدة", "Export…  XLSX · CSV · JSON · PDF": "تصدير…  XLSX · CSV · JSON · PDF", "Link to Excel (live)": "ربط مع Excel (مباشر)", "{0} cols": "{0} أعمدة", "Reports": "التقارير", "Report list": "قائمة التقارير", "Build your report": "أنشئ تقريرك", "✦ Build a report with AI": "✦ أنشئ تقريراً بالذكاء الاصطناعي", "Open the Smart Ticker · Reports board on the canvas": "افتح لوحة التقارير في Smart Ticker على مساحة التصميم", "Scanner": "الماسح", "Screener": "الماسح", "{0} criteria": "{0} شروط", "{0} added to My Watch": "تمت إضافة {0} إلى قائمتي", "Open the Smart Ticker · Scanner board on the canvas": "افتح لوحة الماسح في Smart Ticker على مساحة التصميم", "last {0} daily bars (SAMPLE history)": "آخر {0} شمعة يومية (سجل تاريخي تجريبي)", "today, {0}-minute bars (prototype feed)": "اليوم، شموع {0} دقيقة (بيانات النموذج الأولي)", "e.g. Banks above the {0}-day SMA with RSI under {1} and net inflow": "مثال: البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "Banks above the {0}-day SMA with RSI under {1} and net inflow": "البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "{0} symbols": "{0} رمز", "TOTAL": "الإجمالي", "Sector": "القطاع", "Description": "الوصف", "Cash Out T/O": "قيمة السيولة الخارجة", "{0} of {1} columns shown": "{0} من {1} عمود معروض", "Filter: ALL · {0}": "تصفية: الكل · {0}", "View size": "حجم العرض", "Small view: compact rows and small text": "عرض صغير: صفوف مضغوطة ونص صغير", "Medium view: standard rows and text": "عرض متوسط: صفوف ونص قياسيان", "Large view: tall rows and large text": "عرض كبير: صفوف أطول ونص كبير", "+ ADD ITEM": "+ إضافة عنصر", "+ NEW MENU": "+ قائمة جديدة", "+ SECTION": "+ قسم", "+ SUB-ITEM": "+ عنصر فرعي", "AI market summary": "ملخص السوق بالذكاء الاصطناعي", "ALT KEY LETTER (UNDERLINED)": "حرف مفتاح Alt (المسطّر)", "APPLY {0}": "تطبيق {0}", "Action": "الإجراء", "All markets": "كل الأسواق", "BUILD": "إنشاء", "✦ BUILD": "✦ إنشاء", "Bright / dark theme": "المظهر الفاتح / الداكن", "Bright theme": "المظهر الفاتح", "Dark theme": "المظهر الداكن", "Built-in trading panel: its contents are fixed.": "لوحة التداول المدمجة: محتواها ثابت.", "Buy order ticket": "تذكرة أمر شراء", "Sell order ticket": "تذكرة أمر بيع", "Cash flow detail quote window": "نافذة عرض أسعار التدفق النقدي", "Clear shortcut": "مسح الاختصار", "Click, then press the keys": "انقر ثم اضغط المفاتيح", "Clicking it opens a clear “not connected yet” notice instead of made-up data. Point it at a working action to make it useful, or hide it.": "عند النقر عليه يظهر تنبيه واضح «غير متصل بعد» بدلاً من بيانات مختلقة. اربطه بإجراء يعمل ليصبح مفيداً، أو أخفِه.", "Close (Esc)": "إغلاق (Esc)", "Close Menu Studio": "إغلاق استوديو القوائم", "Close all windows": "إغلاق كل النوافذ", "DELETE": "حذف", "DELETE MENU": "حذف القائمة", "DELETE SECTION": "حذف القسم", "DISCARD": "تجاهل", "Delete profile": "حذف الملف", "Depth by order window": "نافذة العمق حسب الأوامر", "Depth by price window": "نافذة العمق حسب السعر", "Detail quote window": "نافذة عرض السعر التفصيلي", "Time and Sales window": "نافذة سجل الصفقات", "Describe the menu you want": "صف القائمة التي تريدها", "Describe the menu you want, in English or Arabic… e.g. “Create a Research menu with News, Corporate actions and Scanner”": "صف القائمة التي تريدها بالعربية أو الإنجليزية… مثال: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات والماسح»", "Design your own main menu and sub menus · saved for you on this computer · the menu bar above updates live": "صمّم قائمتك الرئيسية وقوائمك الفرعية · تُحفظ لك على هذا الجهاز · شريط القوائم في الأعلى يتحدث مباشرة", "EXPORT .JSON": "تصدير JSON.", "IMPORT .JSON": "استيراد JSON.", "Edit this menu's name": "تعديل اسم هذه القائمة", "Empty section · drop an item here or add one": "قسم فارغ · أسقط عنصراً هنا أو أضف عنصراً", "Export your menu as a .json file to keep a backup or give it to a colleague. Importing replaces your current menu; Undo brings it back.": "صدّر قائمتك كملف ‎.json‎ للاحتفاظ بنسخة احتياطية أو مشاركتها مع زميل. الاستيراد يستبدل قائمتك الحالية، ويمكن استعادتها بالتراجع.", "Export… XLSX · CSV · JSON · PDF": "تصدير… XLSX · CSV · JSON · PDF", "Focus mode": "وضع التركيز", "Full Smart Ticker menu": "قائمة Smart Ticker الكاملة", "Go back to the Smart Ticker default menu": "العودة إلى القائمة الافتراضية", "Grid view": "عرض الجدول", "HIDE": "إخفاء", "HIDE FROM MENU BAR": "إخفاء من شريط القوائم", "HIDE FROM MY MENU": "إخفاء من قائمتي", "HIDE SECTION": "إخفاء القسم", "SHOW": "إظهار", "SHOW ON MENU BAR": "إظهار في شريط القوائم", "SHOW SECTION": "إظهار القسم", "Heat map view": "عرض الخريطة الحرارية", "Hide everything not connected yet": "إخفاء كل ما هو غير متصل بعد", "Hide from the menu": "إخفاء من القائمة", "Hide from the menu bar": "إخفاء من شريط القوائم", "Show in the menu": "إظهار في القائمة", "Show on the menu bar": "إظهار في شريط القوائم", "Hide or show this section": "إخفاء أو إظهار هذا القسم", "Highlight rules": "قواعد التمييز", "Interface": "الواجهة", "KEYBOARD SHORTCUT": "اختصار لوحة المفاتيح", "Keyboard shortcut": "اختصار لوحة المفاتيح", "Large (L)": "كبير (L)", "Medium (M)": "متوسط (M)", "Small (S)": "صغير (S)", "Live from Excel workbook…": "مباشر من ملف Excel…", "MENU": "قائمة", "MENU BAR": "شريط القوائم", "MENU ITEM": "عنصر قائمة", "MENU · BUILT-IN TRADING PANEL": "قائمة · لوحة التداول المدمجة", "MY MENU PROFILES": "ملفات قوائمي", "Market Watch columns": "أعمدة مراقبة السوق", "Market Watch layouts": "تخطيطات مراقبة السوق", "Market Watch look & space": "مظهر ومساحة مراقبة السوق", "Market, Trade, Quote, Tools and Settings with working items": "السوق والتداول والأسعار والأدوات والإعدادات مع العناصر العاملة فقط", "Menu Studio": "استوديو القوائم", "Menu Studio…": "استوديو القوائم…", "Menu Studio: design your own menus (Ctrl+Shift+M)": "استوديو القوائم: صمّم قوائمك بنفسك (Ctrl+Shift+M)", "Menu reset to the Smart Ticker default": "أُعيدت القائمة إلى الوضع الافتراضي", "Minimal": "مختصرة", "Move left": "تحريك لليسار", "Move right": "تحريك لليمين", "Move section down": "تحريك القسم لأسفل", "Move section up": "تحريك القسم لأعلى", "Move up": "تحريك لأعلى", "Move down": "تحريك لأسفل", "NAME · ARABIC": "الاسم · بالعربية", "NAME · ENGLISH": "الاسم · بالإنجليزية", "NOT CONNECTED YET": "غير متصل بعد", "Name in Arabic": "الاسم بالعربية", "Name in English": "الاسم بالإنجليزية", "New menu": "قائمة جديدة", "New section": "قسم جديد", "New item": "عنصر جديد", "New sub item": "عنصر فرعي جديد", "No saved profiles yet. Save your current menu to switch between set-ups in one click.": "لا توجد ملفات محفوظة بعد. احفظ قائمتك الحالية لتتنقل بين الإعدادات بنقرة واحدة.", "Not connected yet": "غير متصل بعد", "Open a web link": "فتح رابط ويب", "PRESS KEYS…": "اضغط المفاتيح…", "PROFILES & TEMPLATES": "الملفات والقوالب", "PROPOSAL · Offline assistant": "المقترح · المساعد دون اتصال", "PROPOSAL": "المقترح", "Profile name": "اسم الملف", "Profile name, e.g. Morning session": "اسم الملف، مثل: جلسة الصباح", "Put it in the sub-menu of the item above": "ضعه في القائمة الفرعية للعنصر الذي فوقه", "SECTION": "قسم", "SHARE OR BACK UP": "مشاركة أو نسخ احتياطي", "START FROM A TEMPLATE": "ابدأ من قالب", "Show My Watch": "عرض قائمتي", "Show all symbols": "عرض كل الرموز", "Switch English / Arabic": "التبديل بين الإنجليزية والعربية", "Switch bright / dark theme": "التبديل بين المظهر الفاتح والداكن", "THINKING…": "جارٍ التفكير…", "Take it out of the sub-menu": "إخراجه من القائمة الفرعية", "This function is not connected to a data source in this version of Smart Ticker, so nothing is shown rather than made-up numbers. It will work once its DirectFN feed is linked. You can hide it, or point the menu item at something that works, in Menu Studio.": "هذه الوظيفة غير مربوطة بمصدر بيانات في هذا الإصدار من Smart Ticker، لذلك لا يُعرض شيء بدلاً من أرقام مختلقة. ستعمل عند ربط خدمة بيانات DirectFN الخاصة بها. يمكنك إخفاؤها، أو ربط عنصر القائمة بوظيفة تعمل، من استوديو القوائم.", "This is the built-in trading panel (BUY / SELL, account figures, live/paper mode and {0}+ order functions). You can rename it, give it an Alt letter, move it on the menu bar or hide it. Its contents stay fixed so order entry always works the same way.": "هذه لوحة التداول المدمجة (شراء / بيع، أرقام الحساب، الوضع الحقيقي/التجريبي وأكثر من {0} وظيفة للأوامر). يمكنك إعادة تسميتها أو تحديد حرف Alt لها أو نقلها في شريط القوائم أو إخفاؤها. يبقى محتواها ثابتاً لتعمل عملية إدخال الأوامر دائماً بالطريقة نفسها.", "Theoretical auctions": "المزادات النظرية", "Trading layout (restore windows)": "تخطيط التداول (استعادة النوافذ)", "Try it": "جرّبه", "View size L": "حجم العرض L", "View size M": "حجم العرض M", "View size S": "حجم العرض S", "WHAT IT DOES": "ماذا يفعل", "WORKING": "يعمل", "Working": "يعمل", "Watch lists": "قوائم المراقبة", "Working only": "العاملة فقط", "click a row to edit · drag rows between sections and onto menus at the left": "انقر على سطر لتعديله · اسحب الأسطر بين الأقسام أو إلى القوائم في الجانب", "drag to reorder": "اسحب لإعادة الترتيب", "e.g. Ctrl+Shift+S": "مثال: Ctrl+Shift+S", "{0} change applied to your menu": "تم تطبيق {0} تغيير على قائمتك", "{0} menu items are marked “not connected” · they show a ○ in the menus.": "{0} عنصراً معلّمة «غير متصل» · تظهر بعلامة ○ في القوائم.", "{0} menus · {1} items · {2} working · {3} not connected": "{0} قوائم · {1} عنصر · {2} يعمل · {3} غير متصل", "← OUT OF SUB-MENU": "← خارج القائمة الفرعية", "→ INTO SUB-MENU": "→ إلى قائمة فرعية", "↶ UNDO": "↶ تراجع", "↷ REDO": "↷ إعادة", "⌨ RECORD": "⌨ تسجيل", "▶ TRY IT": "▶ جرّبه", "○ NOT CONNECTED": "○ غير متصل", "○ NOT CONNECTED YET": "○ غير متصل بعد", "● WORKING": "● يعمل", "✎ MENU STUDIO": "✎ استوديو القوائم", "✎ OPEN MENU STUDIO": "✎ فتح استوديو القوائم", "✦ AI MENU BUILDER": "✦ منشئ القوائم بالذكاء الاصطناعي", "RESET TO DEFAULT": "إعادة الضبط إلى الافتراضي", "SAVE CURRENT": "حفظ الحالي", "APPLY": "تطبيق", "Account": "الحساب", "Orders": "الأوامر", "Order list": "قائمة الأوامر", "Executed trades": "الصفقات المنفذة", "Buying power": "القوة الشرائية", "Workspace {0}": "مساحة العمل {0}", "Hidden from your menu · Menu Studio can show it again": "أُخفي من قائمتك · يمكن إظهاره من استوديو القوائم", "Right-click menu": "قائمة الزر الأيمن", "Deleted · Undo is in Menu Studio (Ctrl+Z there)": "تم الحذف · التراجع متاح في استوديو القوائم", "Menu layout imported": "تم استيراد تخطيط القوائم", "That file is not a Smart Ticker menu layout": "هذا الملف ليس تخطيط قوائم لـ Smart Ticker", "This item has no web link yet. Add one in Menu Studio.": "لا يوجد رابط لهذا العنصر بعد. أضفه من استوديو القوائم.", "WEB LINK": "رابط الويب", "Web link": "رابط ويب", "Menu Studio · design your own menus": "استوديو القوائم", "Screens": "الشاشات", "Windows": "النوافذ", "Markets": "الأسواق", "Excel & export": "Excel والتصدير", "Not connected": "غير متصل", "Customize Market Watch": "تخصيص مراقبة السوق", "Print": "طباعة", "The offline assistant did not understand that. Try: “Create a Research menu with News, Corporate actions and Scanner”, “Hide everything not connected”, “Move Reports to Market”, “Give Scanner the shortcut Ctrl+Shift+S”, “Put Tools first”.": "لم يفهم المساعد دون اتصال الطلب. جرّب: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات»، «Hide everything not connected»، «Move Reports to Market»، «Give Scanner the shortcut Ctrl+Shift+S»، «Put Tools first». (يفهم Claude أي صياغة عند توفره.)", "Theme": "المظهر", "Row density": "كثافة الصفوف", "Research": "الأبحاث", "Panel hidden": "تم إخفاء اللوحة", "Panels menu brings it back": "يمكن إعادتها من قائمة اللوحات", "View": "العرض", "View saved": "تم حفظ العرض", "Layout reset": "تمت إعادة ضبط التخطيط", "My view": "عرضي", "Focus panel": "إبراز اللوحة", "Show panel": "إظهار اللوحة", "Hide panel": "إخفاء اللوحة", "Holdings exported · STS_portfolio_holdings.csv": "تم تصدير الأسهم المملوكة · STS_portfolio_holdings.csv", "Download blocked in this view": "التنزيل محظور في هذا العرض", "commands": "أوامر", "{0} commands": "{0} أمر", "Values in SAR · drag panel headers to arrange ·": "القيم بالريال · اسحب عناوين اللوحات لترتيبها ·", "for every command": "لكل الأوامر", "Technical indicators": "المؤشرات الفنية", "ƒx formulas": "معادلات ƒx", "daily bars, SAMPLE history ending {0}-Oct-{1}": "شموع يومية، بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "1-minute bars, prototype feed": "شموع دقيقة، بيانات النموذج الأولي", "Write once in PRO Script or build visually": "اكتب مرة واحدة بلغة PRO Script أو ابنِ مرئياً", "live preview and backtest on {0}": "معاينة مباشرة واختبار تاريخي على {0}", "translate to {0} platforms": "ترجمة إلى {0} منصات", "Demo portfolio {0}-{1}": "محفظة تجريبية {0}-{1}", "prices TDWL {0}-Oct-{1} {2}": "أسعار تداول {0}-أكتوبر-{1} {2}", "quantities and costs are demo values": "الكميات والتكاليف قيم تجريبية", "Runs on {0}": "يعمل على {0}", "TDWL as you type": "تداول أثناء الكتابة", "Daily bars": "شموع يومية", "SAMPLE history ending {0}-Oct-{1}": "بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "Stress test ALRAJHI −{0}%": "اختبار ضغط الراجحي −{0}%", "Stress test BJAZ −{0}%": "اختبار ضغط الجزيرة −{0}%", "Stress test SNB −{0}%": "اختبار ضغط الأهلي −{0}%", "Stress test MAADEN −{0}%": "اختبار ضغط معادن −{0}%", "Stress test ALINMA −{0}%": "اختبار ضغط الإنماء −{0}%", "Stress test TADAWUL GROUP −{0}%": "اختبار ضغط مجموعة تداول −{0}%", "Stress test ASTRA INDUSTRIAL −{0}%": "اختبار ضغط أسترا الصناعية −{0}%", "Stress test MEPCO −{0}%": "اختبار ضغط ميبكو −{0}%", "Market Time & Sales": "سجل صفقات السوق", "US Market": "السوق الأمريكية", "{0} bought at the offer · {1} sold at the bid": "{0} شراء عند العرض · {1} بيع عند الطلب", "{0} advancing · {1} declining": "{0} مرتفعة · {1} منخفضة", "Advancing, declining and unchanged symbols": "الرموز المرتفعة والمنخفضة والثابتة", "Breadth": "اتساع السوق", "Breadth (advancing / declining)": "اتساع السوق (مرتفعة / منخفضة)", "Cards": "بطاقات", "Cards (clear, two lines)": "بطاقات (واضحة، سطران)", "Cash flow (net cash, cash map)": "التدفق النقدي (صافي السيولة، خريطة السيولة)", "Cash map = value bought at the offer as % of turnover · net cash = cash in minus cash out, as % of turnover": "خريطة السيولة = قيمة الشراء عند العرض كنسبة من القيمة · صافي السيولة = السيولة الداخلة ناقص الخارجة كنسبة من القيمة", "Charts & scans": "الرسوم والمسح", "Choose what the panel shows": "اختر ما تعرضه اللوحة", "Classic PRO 12 (full)": "PRO 12 الكلاسيكية (كاملة)", "Compact line": "سطر مختصر", "Compact line (one row)": "سطر مختصر (صف واحد)", "Customize Market Watch…": "تخصيص مراقبة السوق…", "Export…": "تصدير…", "Hide TASI panel": "إخفاء لوحة تاسي", "Hide the TASI panel (View › TASI index panel, or Alt+I, shows it again)": "إخفاء لوحة تاسي (العرض › لوحة مؤشر تاسي، أو Alt+I، لإظهارها مجدداً)", "Highlight rules…": "قواعد التمييز…", "Lists & rules": "القوائم والقواعد", "Live market": "السوق المباشر", "Main market index": "مؤشر السوق الرئيسية", "Market analysis": "تحليل السوق", "Menu reset to the simple Smart Ticker default": "تمت إعادة القائمة إلى الوضع البسيط الافتراضي لـ Smart Ticker", "NOMUC index": "مؤشر نمو", "NOMUC · Snapshot {0}-Oct-{1} {2}": "NOMUC · لقطة {0}-أكتوبر-{1} {2}", "TASI · Snapshot {0}-Oct-{1} {2}": "TASI · لقطة {0}-أكتوبر-{1} {2}", "Nomu-Parallel index": "مؤشر نمو الموازي", "Prev close {0}": "الإغلاق السابق {0}", "Remove TASI line": "إزالة سطر تاسي", "Remove this line too (View › TASI index panel shows the panel again)": "إزالة هذا السطر أيضاً (العرض › لوحة مؤشر تاسي يعيد اللوحة)", "Saved layouts…": "التخطيطات المحفوظة…", "Screen": "الشاشة", "Show / hide TASI index panel": "إظهار / إخفاء لوحة مؤشر تاسي", "Show / hide the TASI index panel (Alt+I)": "إظهار / إخفاء لوحة مؤشر تاسي (Alt+I)", "Show the TASI index panel (Alt+I)": "إظهار لوحة مؤشر تاسي (Alt+I)", "Simple (default)": "بسيطة (افتراضية)", "Six clear menus: Market, Trade, Quote, Analyze, Tools, View · only working items": "ست قوائم واضحة: السوق، تداول، الأسعار، تحليل، الأدوات، العرض · العناصر العاملة فقط", "Slim TASI line when the panel is hidden": "سطر تاسي رفيع عند إخفاء اللوحة", "Snapshot {0}-Oct-{1} {2} · whole market": "لقطة {0}-أكتوبر-{1} {2} · السوق كاملة", "Style": "النمط", "TASI index": "مؤشر تاسي", "TASI index panel": "لوحة مؤشر تاسي", "TASI line removed · View › TASI index panel shows the panel again": "تمت إزالة سطر تاسي · العرض › لوحة مؤشر تاسي لإظهار اللوحة", "TASI panel hidden · View › TASI index panel (Alt+I) shows it again": "تم إخفاء لوحة تاسي · العرض › لوحة مؤشر تاسي (Alt+I) لإظهارها", "TASI panel settings": "إعدادات لوحة تاسي", "The full PRO 12 style menu, including items not connected yet": "قائمة PRO 12 الكاملة، بما فيها العناصر غير المتصلة بعد", "Trading layout": "تخطيط التداول", "Turnover {0} SAR · volume {1} · trades {2}": "القيمة {0} ريال · الكمية {1} · الصفقات {2}", "Turnover, volume, trades": "القيمة، الكمية، الصفقات", "Watch lists…": "قوائم المراقبة…", "✦ AI market summary": "✦ ملخص السوق بالذكاء الاصطناعي", "Pro Scanner": "الماسح المتقدم", "Turnover": "القيمة", "(nothing yet)": "(لا شيء بعد)", "1 · Sign in": "1 · تسجيل الدخول", "2 · Real-time data": "2 · البيانات اللحظية", "3 · Backlog (history)": "3 · البيانات التاريخية", "Authentication": "المصادقة", "Authentication path": "مسار المصادقة", "Authentication · real-time data · backlog (history) — live prices for every screen": "المصادقة · البيانات اللحظية · البيانات التاريخية — أسعار مباشرة لكل الشاشات", "Backlog data": "البيانات التاريخية", "Backlog path": "مسار البيانات التاريخية", "Backlog query": "استعلام البيانات التاريخية", "Backlog query · {symbol} {exchange} {token}": "استعلام البيانات التاريخية · {symbol} {exchange} {token}", "Basic header": "ترويسة Basic", "Close DFN API": "إغلاق واجهة DFN", "Connect first": "اتصل أولاً", "Copy raw response (token masked)": "نسخ الاستجابة الخام (الرمز المميز مخفي)", "Custom list": "قائمة مخصصة", "Custom symbols": "رموز مخصصة", "DFN CLIENT API": "واجهة DFN البرمجية للعملاء", "DFN Client API (live data)": "واجهة DFN البرمجية (بيانات مباشرة)", "DFN Client API: connect live data": "واجهة DFN البرمجية: ربط البيانات المباشرة", "Diagnostics": "التشخيص", "Endpoints": "نقاط الاتصال", "Fields not used": "حقول غير مستخدمة", "Fields used": "الحقول المستخدمة", "Form fields": "حقول نموذج", "History is loaded per symbol and kept for Pro Chart and the scanner.": "تُحمَّل البيانات التاريخية لكل رمز وتُحفظ للرسم البياني المتقدم والماسح.", "JSON body": "محتوى JSON", "Last request": "آخر طلب", "Last update": "آخر تحديث", "Live data & export": "البيانات المباشرة والتصدير", "Load history for {0}": "تحميل البيانات التاريخية لـ {0}", "Login field name": "اسم حقل الدخول", "Login name": "اسم الدخول", "Market Watch symbols": "رموز مراقبة السوق", "Password field name": "اسم حقل كلمة المرور", "Password": "كلمة المرور", "Prices from the API replace the sample data in Market Watch, TASI panel, windows, Pro Scanner, Portfolio and Reports — the same way as the Excel link.": "تحل أسعار الواجهة البرمجية محل بيانات العينة في مراقبة السوق ولوحة تاسي والنوافذ والماسح الاحترافي والمحفظة والتقارير — بالطريقة نفسها لربط Excel.", "Real-time data": "البيانات اللحظية", "Real-time method": "طريقة الطلب اللحظي", "Real-time path": "مسار البيانات اللحظية", "Real-time query": "الاستعلام اللحظي", "Real-time query · {symbols} {exchange} {token}": "الاستعلام اللحظي · {symbols} {exchange} {token}", "Remember the login name on this computer (the password is never saved)": "تذكّر اسم الدخول على هذا الجهاز (لا تُحفظ كلمة المرور أبداً)", "Request format": "صيغة الطلب", "Requested": "المطلوبة", "Requests": "الطلبات", "Server": "الخادم", "Sign-in sends": "يرسل تسجيل الدخول", "Symbols received": "الرموز المستلمة", "Token header": "ترويسة الرمز المميز", "Token prefix": "بادئة الرمز المميز", "Update every": "التحديث كل", "The password goes only to https://dfnclient-api.directfn.sa/auth. The session token is kept in memory and is lost when the app closes.": "تُرسل كلمة المرور فقط إلى https://dfnclient-api.directfn.sa/auth. يُحفظ رمز الجلسة في الذاكرة ويُفقد عند إغلاق التطبيق.", "adjust to the DirectFN API specification": "عدّلها حسب مواصفات واجهة DirectFN", "↺ Reset to defaults": "↺ استعادة الإعدادات الافتراضية", "○ Not connected": "○ غير متصل", "○ Type the login name and password first": "○ اكتب اسم الدخول وكلمة المرور أولاً", "↻ Refresh now": "↻ تحديث الآن", "Disconnect": "قطع الاتصال", "Saudi · TDWL {0}": "السعودية · TDWL {0}", "US · USD {0}": "أمريكا · دولار {0}", "Saudi market · TDWL": "السوق السعودية · TDWL", "US market · USD": "السوق الأمريكية · دولار", "Saudi + US": "السعودية + أمريكا", "○ NO LIVE FEED": "○ لا توجد بيانات مباشرة", "● DFN API": "● واجهة DFN", "● EXCEL FEED": "● بيانات Excel", "❚❚ PAUSED · DFN API": "❚❚ متوقف · واجهة DFN", "❚❚ PAUSED · EXCEL FEED": "❚❚ متوقف · بيانات Excel", "Value SAR": "القيمة ريال", "Value USD": "القيمة دولار", "Value SAR*": "القيمة ريال*", "Market Time & Sales shows real trades only. Connect the DFN Client API (Tools › DFN Client API…) or link your PRO 12 Excel workbook (Tools › Live from Excel workbook…) to start.": "يعرض سجل صفقات السوق الصفقات الحقيقية فقط. اربط واجهة DFN البرمجية (الأدوات › واجهة DFN البرمجية…) أو مصنف Excel من PRO 12 (الأدوات › بيانات مباشرة من مصنف Excel…) للبدء.", "No US trades yet — add US symbols to the DFN Client API list or to your Excel workbook. Prints appear as their volume changes.": "لا توجد صفقات أمريكية بعد — أضف رموزاً أمريكية إلى قائمة واجهة DFN أو إلى مصنف Excel. تظهر الصفقات عند تغير كمياتها.", "Waiting for the first trades — a print appears each time a symbol's volume changes between two updates.": "بانتظار أولى الصفقات — تظهر صفقة كلما تغيرت كمية الرمز بين تحديثين.", "No live feed connected · real trades only, nothing is simulated.": "لا يوجد اتصال ببيانات مباشرة · صفقات حقيقية فقط، دون أي محاكاة.", "From the DFN Client API: each print is the volume added between two updates, at the new last price.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From the DFN Client API: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Prints derived from DFN Client API updates": "صفقات مستخلصة من تحديثات واجهة DFN", "Prints derived from Excel feed updates": "صفقات مستخلصة من تحديثات بيانات Excel", "LIVE DEPTH FROM YOUR FEED · {0} LEVELS": "عمق مباشر من بياناتك · {0} مستويات", "Also request US market symbols": "طلب رموز السوق الأمريكية أيضاً", "US symbols (IBM.NYSE for another exchange)": "الرموز الأمريكية (IBM.NYSE لسوق آخر)", "US exchange code": "رمز السوق الأمريكية", "No live trades to export yet": "لا توجد صفقات مباشرة للتصدير بعد", "Save the login name and password on this computer (encrypted by Windows) and connect automatically": "حفظ اسم الدخول وكلمة المرور على هذا الجهاز (مشفرة بواسطة ويندوز) والاتصال تلقائياً", "No saved sign-in on this computer yet.": "لا يوجد تسجيل دخول محفوظ على هذا الجهاز بعد.", "Forget saved sign-in": "حذف تسجيل الدخول المحفوظ", "Time and Sales shows every trade from the DFN Client API. Connect to see live trades for {0}.": "يعرض سجل الصفقات كل صفقة من واجهة DFN البرمجية. اتصل لعرض الصفقات المباشرة للرمز {0}.", "Offline sample: {0} Saudi Investment Bank (enter {1} in the title bar).": "عينة بدون اتصال: {0} البنك السعودي للاستثمار (أدخل {1} في شريط العنوان).", "Connect DFN Client API": "الاتصال بواجهة DFN البرمجية", "Signed in to the DFN Client API. Opening the real-time stream for {0}…": "تم تسجيل الدخول إلى واجهة DFN البرمجية. جارٍ فتح البث المباشر للرمز {0}…", "Live from the DFN Client API. Waiting for the next trade in {0} — every new trade appears here as it happens.": "مباشر من واجهة DFN البرمجية. بانتظار الصفقة التالية للرمز {0} — تظهر كل صفقة جديدة هنا لحظة تنفيذها.", "Live from the DFN Client API. The Saudi market is closed now (trading Sunday to Thursday, {0} to {1} Riyadh time). Trades in {2} appear here when the market opens.": "مباشر من واجهة DFN البرمجية. السوق السعودية مغلقة الآن (التداول من الأحد إلى الخميس، {0} إلى {1} بتوقيت الرياض). تظهر صفقات الرمز {2} هنا عند افتتاح السوق.", "Connected since {0} · trades made before you connected are not sent by the live stream.": "متصل منذ {0} · الصفقات المنفذة قبل اتصالك لا يرسلها البث المباشر.", "Live trades from the DFN Client API · since {0} · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · منذ {0} · * متوسط السعر المرجح للصفقات المعروضة", "Live trades from the DFN Client API · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · * متوسط السعر المرجح للصفقات المعروضة", "LIVE BEST LEVEL · FULL DEPTH BY PRICE IS LOADING FROM THE DFN CLIENT API": "أفضل مستوى مباشر · جارٍ تحميل العمق الكامل حسب السعر من واجهة DFN البرمجية", "Waiting for depth by order for {0} from the DFN Client API.": "بانتظار العمق حسب الأوامر للرمز {0} من واجهة DFN البرمجية.", "Real trades from the DFN Client API stream.": "صفقات حقيقية من بث واجهة DFN البرمجية.", "Real trades from the DFN Client API stream · * US values converted to SAR at {0}.": "صفقات حقيقية من بث واجهة DFN البرمجية · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Waiting for the next trade from the DFN Client API stream.": "بانتظار الصفقة التالية من بث واجهة DFN البرمجية.", "{0} of {1} trades shown": "عرض {0} من {1} صفقة", "Waiting for quote data for {0} from the DFN Client API.": "بانتظار بيانات السعر للرمز {0} من واجهة DFN البرمجية.", "Waiting for data": "بانتظار البيانات", "Workspace": "مساحة العمل", "New workspace": "مساحة عمل جديدة", "Open workspace…": "فتح مساحة عمل…", "Save workspace": "حفظ مساحة العمل", "Save workspace as…": "حفظ مساحة العمل باسم…", "Export & import": "التصدير والاستيراد", "Export workspace…": "تصدير مساحة العمل…", "Import workspace…": "استيراد مساحة عمل…", "Application": "التطبيق", "WORKSPACES": "مساحات العمل", "SAVE WORKSPACE": "حفظ مساحة العمل", "SAVE WORKSPACE AS": "حفظ مساحة العمل باسم", "Your screen in one click: windows, Market Watch columns and lists, panel layouts, theme and language.": "شاشتك بنقرة واحدة: النوافذ وأعمدة وقوائم مراقبة السوق وتخطيط اللوحات والمظهر واللغة.", "Current workspace": "مساحة العمل الحالية", "Save as new workspace": "حفظ كمساحة عمل جديدة", "Not saved yet": "غير محفوظة بعد", "Your screen is not saved as a workspace yet. Type a name and click Save.": "لم تُحفظ شاشتك كمساحة عمل بعد. اكتب اسماً ثم اضغط حفظ.", "Saved workspaces": "مساحات العمل المحفوظة", "No saved workspaces yet. Type a name above and click Save, or import a workspace file.": "لا توجد مساحات عمل محفوظة بعد. اكتب اسماً بالأعلى واضغط حفظ، أو استورد ملف مساحة عمل.", "Reload": "إعادة تحميل", "Export": "تصدير", "Delete": "حذف", "Confirm delete": "تأكيد الحذف", "● OPEN NOW": "● مفتوحة الآن", "NEW": "جديد", "Download this workspace as a file to share or keep": "تنزيل مساحة العمل كملف للمشاركة أو الحفظ", "New, import and export": "جديد واستيراد وتصدير", "+ New workspace": "+ مساحة عمل جديدة", "Export all workspaces": "تصدير كل مساحات العمل", "Export saves a .json file you can keep, e-mail or open on another computer. Import accepts files exported from Smart Ticker, one workspace or all of them. You can also drop a file on this window.": "التصدير يحفظ ملف ‎.json يمكنك الاحتفاظ به أو إرساله بالبريد أو فتحه على جهاز آخر. الاستيراد يقبل الملفات المصدّرة من Smart Ticker، مساحة واحدة أو جميعها. يمكنك أيضاً إفلات الملف على هذه النافذة.", "{0} windows · saved {1}-Nov-{2} {3}": "{0} نوافذ · حُفظت {1}-نوفمبر-{2} {3}", "Save this screen as a workspace": "احفظ هذه الشاشة كمساحة عمل", "Workspaces: open, save, export, import": "مساحات العمل: فتح، حفظ، تصدير، استيراد", "SETTINGS": "الإعدادات", "Everything about the application in one place": "كل ما يخص التطبيق في مكان واحد", "Search settings: theme, API, columns, speed…": "ابحث في الإعدادات: المظهر، الواجهة البرمجية، الأعمدة، السرعة…", "General": "عام", "Workspaces": "مساحات العمل", "Live data": "البيانات المباشرة", "Performance": "الأداء", "Menus & keys": "القوائم والاختصارات", "Backup & reset": "النسخ الاحتياطي وإعادة الضبط", "About": "حول", "Menus, windows and numbers": "القوائم والنوافذ والأرقام", "Bright for daylight, dark for long sessions": "الفاتح للنهار، والداكن للجلسات الطويلة", "Bright": "فاتح", "Dark": "داكن", "Text and row size everywhere": "حجم النص والصفوف في كل مكان", "Medium": "متوسط", "Index strip above Market Watch (Alt+I)": "شريط المؤشر فوق مراقبة السوق (Alt+I)", "Hides the index strip, workspace tabs and windows bar": "يخفي شريط المؤشر وتبويبات مساحات العمل وشريط النوافذ", "OFF": "إيقاف", "Open workspace": "مساحة العمل المفتوحة", "{0} saved": "{0} محفوظة", "Open my last screen at start": "فتح آخر شاشة عند التشغيل", "Windows, Market Watch and panels come back as you left them": "تعود النوافذ ومراقبة السوق واللوحات كما تركتها", "Save the open workspace automatically": "حفظ مساحة العمل المفتوحة تلقائياً", "Every change is kept {0} seconds after you make it": "يُحفظ كل تغيير بعد {0} ثانية من إجرائه", "Manage": "إدارة", "File menu: new, open, save, save as, export, import": "قائمة ملف: جديد، فتح، حفظ، حفظ باسم، تصدير، استيراد", "Workspaces…": "مساحات العمل…", "Import…": "استيراد…", "Columns": "الأعمدة", "Show, hide and order the columns": "إظهار الأعمدة وإخفاؤها وترتيبها", "Columns…": "الأعمدة…", "Look & space": "الشكل والمسافات", "Font size, row density, colours, flash on price change": "حجم الخط وكثافة الصفوف والألوان والوميض عند تغير السعر", "Look & space…": "الشكل والمسافات…", "Colour rows or cells when a condition is met": "تلوين الصفوف أو الخلايا عند تحقق شرط", "My Watch and your own lists": "قائمتي وقوائمك الخاصة", "Saved Market Watch layouts": "تخطيطات مراقبة السوق المحفوظة", "Column sets you can switch between": "مجموعات أعمدة يمكنك التبديل بينها", "Layouts…": "التخطيطات…", "Desktop app · links go through the app": "تطبيق سطح المكتب · الروابط تمر عبر التطبيق", "Browser": "المتصفح", "Connection": "الاتصال", "Sign-in can be saved on this computer, encrypted by Windows": "يمكن حفظ تسجيل الدخول على هذا الجهاز مشفراً بواسطة ويندوز", "Connect each time you open the page": "اتصل في كل مرة تفتح فيها الصفحة", "Excel": "Excel", "PRO 12 Link to Excel workbook or CSV feed": "مصنف PRO 12 المرتبط بـ Excel أو ملف CSV", "Live from Excel…": "مباشر من Excel…", "Link to Excel…": "ربط مع Excel…", "Trades to keep": "عدد الصفقات المحفوظة", "Market Time & Sales and each Time and Sales window": "سجل صفقات السوق وكل نافذة سجل صفقات", "Now": "الآن", "From the live feed": "من البيانات المباشرة", "{0} Saudi symbols · {1} trades kept": "{0} رمز سعودي · {1} صفقة محفوظة", "Screen update speed": "سرعة تحديث الشاشة", "Fast = most up to date · Power saver = lightest on the computer": "سريع = الأحدث دائماً · توفير الطاقة = الأخف على الجهاز", "Balanced": "متوازن", "Power saver": "توفير الطاقة", "Fast scrolling in Market Watch": "تمرير سريع في مراقبة السوق", "Draws only the rows on screen (large lists)": "يرسم الصفوف الظاهرة على الشاشة فقط (للقوائم الكبيرة)", "Last screen update": "آخر تحديث للشاشة", "Lower is faster": "الأقل أسرع", "Updates while hidden": "التحديث أثناء الإخفاء", "Always paused when the window is minimised or in the background": "متوقف دائماً عند تصغير النافذة أو وجودها في الخلفية", "Paused": "متوقف", "Rename, move, hide menu items and set shortcuts": "إعادة تسمية عناصر القوائم ونقلها وإخفاؤها وتعيين الاختصارات", "Shortcuts": "الاختصارات", "Work when no text box is selected": "تعمل عندما لا يكون مربع نص محدداً", "Ctrl+S save · Ctrl+O open · Ctrl+Shift+S save as · Ctrl+, settings · Alt+I TASI": "Ctrl+S حفظ · Ctrl+O فتح · Ctrl+Shift+S حفظ باسم · Ctrl+, الإعدادات · Alt+I تاسي", "Back up everything": "نسخ احتياطي لكل شيء", "Workspaces, Market Watch, menus, reports, scans, formulas and settings in one file (no password)": "مساحات العمل ومراقبة السوق والقوائم والتقارير وعمليات المسح والمعادلات والإعدادات في ملف واحد (بدون كلمة مرور)", "Download backup": "تنزيل النسخة الاحتياطية", "Restore a backup": "استعادة نسخة احتياطية", "Choose a backup file (.json)": "اختر ملف النسخة الاحتياطية (‎.json)", "Choose backup…": "اختيار نسخة احتياطية…", "Restore now": "استعادة الآن", "Cancel": "إلغاء", "Reset all settings": "إعادة ضبط كل الإعدادات", "Back to a clean start": "العودة إلى بداية نظيفة", "Confirm reset": "تأكيد إعادة الضبط", "Click again to confirm. Workspaces, lists and layouts go back to the start. Your DFN sign-in is kept.": "اضغط مرة أخرى للتأكيد. تعود مساحات العمل والقوائم والتخطيطات إلى البداية. يبقى تسجيل دخولك إلى DFN.", "Storage used": "المساحة المستخدمة", "Settings and workspaces on this computer": "الإعدادات ومساحات العمل على هذا الجهاز", "Smart Ticker · Saudi Market Terminal": "Smart Ticker · منصة السوق السعودية", "Desktop app {0}": "تطبيق سطح المكتب {0}", "Web app": "تطبيق الويب", "Data folder": "مجلد البيانات", "Settings, window profile and connection log": "الإعدادات وملف النافذة وسجل الاتصال", "This browser": "هذا المتصفح", "Guides and support": "الأدلة والدعم", "Profile & help": "الملف الشخصي والمساعدة", "Workspace 1": "مساحة العمل 1", "Search settings": "البحث في الإعدادات", "Close settings": "إغلاق الإعدادات", "Close workspaces": "إغلاق مساحات العمل", "Workspace name": "اسم مساحة العمل", "No saved workspaces to export yet": "لا توجد مساحات عمل محفوظة للتصدير بعد", "Type a name for the workspace": "اكتب اسماً لمساحة العمل", "Opening files is blocked here": "فتح الملفات محظور هنا", "Saving files is blocked here": "حفظ الملفات محظور هنا", "Backup restored · restarting the screen…": "تمت استعادة النسخة الاحتياطية · جارٍ إعادة تشغيل الشاشة…", "All settings were reset · restarting the screen…": "تمت إعادة ضبط كل الإعدادات · جارٍ إعادة تشغيل الشاشة…", "Save workspace as": "حفظ مساحة العمل باسم", "Export workspace": "تصدير مساحة العمل", "Import workspace": "استيراد مساحة عمل", "Depth by price": "العمق حسب السعر", "Price levels window": "نافذة مستويات الأسعار", "live depth subscription": "اشتراك العمق المباشر", "Depth by price is turned off": "العمق حسب السعر متوقفة", "Depth by price is on": "العمق حسب السعر مفعّلة", "Depth by price is off": "العمق حسب السعر متوقفة", "Depth by order": "العمق حسب الأوامر", "Order queue window": "نافذة طابور الأوامر", "Depth by order is turned off": "العمق حسب الأوامر متوقفة", "Depth by order is on": "العمق حسب الأوامر مفعّلة", "Depth by order is off": "العمق حسب الأوامر متوقفة", "Time and Sales": "سجل الصفقات", "Trades of one symbol": "صفقات رمز واحد", "Time and Sales is turned off": "سجل الصفقات متوقفة", "Time and Sales is on": "سجل الصفقات مفعّلة", "Time and Sales is off": "سجل الصفقات متوقفة", "Trades of the whole market": "صفقات السوق بالكامل", "Market Time & Sales is turned off": "سجل صفقات السوق متوقفة", "Market Time & Sales is on": "سجل صفقات السوق مفعّلة", "Market Time & Sales is off": "سجل صفقات السوق متوقفة", "Detail quote": "عرض السعر التفصيلي", "Quote, cash flow and performance window": "نافذة السعر والتدفق النقدي والأداء", "Detail quote is turned off": "عرض السعر التفصيلي متوقفة", "Detail quote is on": "عرض السعر التفصيلي مفعّلة", "Detail quote is off": "عرض السعر التفصيلي متوقفة", "Order ticket": "تذكرة الأمر", "Buy and sell tickets": "تذاكر الشراء والبيع", "Order ticket is turned off": "تذكرة الأمر متوقفة", "Order ticket is on": "تذكرة الأمر مفعّلة", "Order ticket is off": "تذكرة الأمر متوقفة", "Charts with live intraday bars": "رسوم بيانية بأشرطة لحظية مباشرة", "Pro Chart is turned off": "الرسم البياني المتقدم متوقفة", "Pro Chart is on": "الرسم البياني المتقدم مفعّلة", "Pro Chart is off": "الرسم البياني المتقدم متوقفة", "Technical scans": "المسح الفني", "Pro Scanner is turned off": "الماسح المتقدم متوقفة", "Pro Scanner is on": "الماسح المتقدم مفعّلة", "Pro Scanner is off": "الماسح المتقدم متوقفة", "Custom formulas": "معادلات مخصصة", "Formula builder is turned off": "منشئ المعادلات متوقفة", "Formula builder is on": "منشئ المعادلات مفعّلة", "Formula builder is off": "منشئ المعادلات متوقفة", "Indicator reference": "مرجع المؤشرات", "Studies library is turned off": "مكتبة المؤشرات متوقفة", "Studies library is on": "مكتبة المؤشرات مفعّلة", "Studies library is off": "مكتبة المؤشرات متوقفة", "Opening and closing auctions": "مزادات الافتتاح والإغلاق", "Theoretical auctions is turned off": "المزادات النظرية متوقفة", "Theoretical auctions is on": "المزادات النظرية مفعّلة", "Theoretical auctions is off": "المزادات النظرية متوقفة", "Report builder": "منشئ التقارير", "Reports is turned off": "التقارير متوقفة", "Reports is on": "التقارير مفعّلة", "Reports is off": "التقارير متوقفة", "Holdings and AI insights": "المراكز ورؤى الذكاء الاصطناعي", "Portfolio ✦ AI is turned off": "المحفظة ✦ ذكاء اصطناعي متوقفة", "Portfolio ✦ AI is on": "المحفظة ✦ ذكاء اصطناعي مفعّلة", "Portfolio ✦ AI is off": "المحفظة ✦ ذكاء اصطناعي متوقفة", "US market": "السوق الأمريكية", "US symbols in Market Watch and the live stream": "الرموز الأمريكية في مراقبة السوق والبث المباشر", "US market is turned off": "السوق الأمريكية متوقفة", "US market is on": "السوق الأمريكية مفعّلة", "US market is off": "السوق الأمريكية متوقفة", "Heat map": "الخريطة الحرارية", "Market Watch heat map view": "عرض الخريطة الحرارية في مراقبة السوق", "Heat map is turned off": "الخريطة الحرارية متوقفة", "Heat map is on": "الخريطة الحرارية مفعّلة", "Heat map is off": "الخريطة الحرارية متوقفة", "Ask PRO AI and AI market summary": "اسأل PRO AI وملخص السوق بالذكاء الاصطناعي", "PRO AI is turned off": "PRO AI متوقفة", "PRO AI is on": "PRO AI مفعّلة", "PRO AI is off": "PRO AI متوقفة", "Functions": "الوظائف", "Turn functions on or off": "تفعيل الوظائف أو إيقافها", "A function that is off disappears from menus, toolbars and screen tabs, its windows close and its live data is not requested.": "الوظيفة المتوقفة تختفي من القوائم وأشرطة الأدوات وتبويبات الشاشات، وتُغلق نوافذها ولا تُطلب بياناتها المباشرة.", "Market windows": "نوافذ السوق", "Settings › Functions": "الإعدادات › الوظائف", "the live stream follows from the next connection": "يتبعها البث المباشر من الاتصال التالي", "daily history is not available from DFN (HTTP {0}), showing today's 1m bars": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})، عرض أشرطة 1m لليوم", "not enough daily history ({0} days), showing today's 1m bars": "السجل اليومي غير كافٍ ({0} يوم)، عرض أشرطة 1m لليوم", "loading daily history from DFN…, showing today's 1m bars": "جارٍ تحميل السجل اليومي من DFN…، عرض أشرطة 1m لليوم", "1m needs {0} bars, showing 1m": "1m يحتاج {0} شريطاً، عرض 1m", "1m needs {0} bars, showing 5m": "1m يحتاج {0} شريطاً، عرض 5m", "1m needs {0} bars, showing 15m": "1m يحتاج {0} شريطاً، عرض 15m", "1m needs {0} bars, showing 1h": "1m يحتاج {0} شريطاً، عرض 1h", "1m needs {0} bars, showing 4h": "1m يحتاج {0} شريطاً، عرض 4h", "daily history is not available from DFN (HTTP {0}), showing today's 5m bars": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})، عرض أشرطة 5m لليوم", "not enough daily history ({0} days), showing today's 5m bars": "السجل اليومي غير كافٍ ({0} يوم)، عرض أشرطة 5m لليوم", "loading daily history from DFN…, showing today's 5m bars": "جارٍ تحميل السجل اليومي من DFN…، عرض أشرطة 5m لليوم", "5m needs {0} bars, showing 1m": "5m يحتاج {0} شريطاً، عرض 1m", "5m needs {0} bars, showing 5m": "5m يحتاج {0} شريطاً، عرض 5m", "5m needs {0} bars, showing 15m": "5m يحتاج {0} شريطاً، عرض 15m", "5m needs {0} bars, showing 1h": "5m يحتاج {0} شريطاً، عرض 1h", "5m needs {0} bars, showing 4h": "5m يحتاج {0} شريطاً، عرض 4h", "daily history is not available from DFN (HTTP {0}), showing today's 15m bars": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})، عرض أشرطة 15m لليوم", "not enough daily history ({0} days), showing today's 15m bars": "السجل اليومي غير كافٍ ({0} يوم)، عرض أشرطة 15m لليوم", "loading daily history from DFN…, showing today's 15m bars": "جارٍ تحميل السجل اليومي من DFN…، عرض أشرطة 15m لليوم", "15m needs {0} bars, showing 1m": "15m يحتاج {0} شريطاً، عرض 1m", "15m needs {0} bars, showing 5m": "15m يحتاج {0} شريطاً، عرض 5m", "15m needs {0} bars, showing 15m": "15m يحتاج {0} شريطاً، عرض 15m", "15m needs {0} bars, showing 1h": "15m يحتاج {0} شريطاً، عرض 1h", "15m needs {0} bars, showing 4h": "15m يحتاج {0} شريطاً، عرض 4h", "daily history is not available from DFN (HTTP {0}), showing today's 1h bars": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})، عرض أشرطة 1h لليوم", "not enough daily history ({0} days), showing today's 1h bars": "السجل اليومي غير كافٍ ({0} يوم)، عرض أشرطة 1h لليوم", "loading daily history from DFN…, showing today's 1h bars": "جارٍ تحميل السجل اليومي من DFN…، عرض أشرطة 1h لليوم", "1h needs {0} bars, showing 1m": "1h يحتاج {0} شريطاً، عرض 1m", "1h needs {0} bars, showing 5m": "1h يحتاج {0} شريطاً، عرض 5m", "1h needs {0} bars, showing 15m": "1h يحتاج {0} شريطاً، عرض 15m", "1h needs {0} bars, showing 1h": "1h يحتاج {0} شريطاً، عرض 1h", "1h needs {0} bars, showing 4h": "1h يحتاج {0} شريطاً، عرض 4h", "daily history is not available from DFN (HTTP {0}), showing today's 4h bars": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})، عرض أشرطة 4h لليوم", "not enough daily history ({0} days), showing today's 4h bars": "السجل اليومي غير كافٍ ({0} يوم)، عرض أشرطة 4h لليوم", "loading daily history from DFN…, showing today's 4h bars": "جارٍ تحميل السجل اليومي من DFN…، عرض أشرطة 4h لليوم", "4h needs {0} bars, showing 1m": "4h يحتاج {0} شريطاً، عرض 1m", "4h needs {0} bars, showing 5m": "4h يحتاج {0} شريطاً، عرض 5m", "4h needs {0} bars, showing 15m": "4h يحتاج {0} شريطاً، عرض 15m", "4h needs {0} bars, showing 1h": "4h يحتاج {0} شريطاً، عرض 1h", "4h needs {0} bars, showing 4h": "4h يحتاج {0} شريطاً، عرض 4h", "{0} daily bars (DFN history + today)": "{0} أشرطة يومية (سجل DFN + اليوم)", "1D needs {0} bars, showing daily": "1D يحتاج {0} شريطاً، عرض الأشرطة اليومية", "1D needs {0} bars, showing weekly": "1D يحتاج {0} شريطاً، عرض الأشرطة الأسبوعية", "1D needs {0} bars, showing monthly": "1D يحتاج {0} شريطاً، عرض الأشرطة الشهرية", "{0} weekly bars (DFN history + today)": "{0} أشرطة أسبوعية (سجل DFN + اليوم)", "1W needs {0} bars, showing daily": "1W يحتاج {0} شريطاً، عرض الأشرطة اليومية", "1W needs {0} bars, showing weekly": "1W يحتاج {0} شريطاً، عرض الأشرطة الأسبوعية", "1W needs {0} bars, showing monthly": "1W يحتاج {0} شريطاً، عرض الأشرطة الشهرية", "{0} monthly bars (DFN history + today)": "{0} أشرطة شهرية (سجل DFN + اليوم)", "1M needs {0} bars, showing daily": "1M يحتاج {0} شريطاً، عرض الأشرطة اليومية", "1M needs {0} bars, showing weekly": "1M يحتاج {0} شريطاً، عرض الأشرطة الأسبوعية", "1M needs {0} bars, showing monthly": "1M يحتاج {0} شريطاً، عرض الأشرطة الشهرية", "daily history is not available from DFN (HTTP {0})": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})"};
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
    return Object.assign(this.__rv0(), this.__i18nVals());
  }

  __rv0() { const lv = this.__chartLiveVals(); const v = this.__renderVals0(); v.lv = lv; return v; }

  __renderVals0() {
    this.fxListen();
    const st = this.state || {};
    const menu = st.menu || '';
    const group = st.group || '';
    const tool = st.tool || '';
    const tab = st.tab || 'signals';
    const ctype = st.ctype || 'candles';
    const added = st.added || {};
    const hidden = st.hidden || {};
    const fav = st.fav || {};
    const show = st.show || {};
    const search = (st.search || '').trim().toLowerCase();
    const cat = st.cat || 'chart';
    const scanFilter = st.scanFilter || 'all';
    const scanOpen = st.scanOpen !== false;
    const theme = st.theme === 'dark' ? 'dark' : 'bright';
    const zzPct = st.zz || 1.5;
    const ewModel = st.ewModel || 'auto';
    const hmModel = st.hmModel || 'auto';
    const UP = 'var(--up)';
    const DOWN = 'var(--dn)';
    const ACC = 'var(--acc)';
    const NEUT = 'var(--mute)';
    const S = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)'];
    const minus = '−';
    const r2 = (v) => (v == null || isNaN(v) ? '—' : (v < 0 ? minus : '') + Math.abs(v).toFixed(2));
    const r1 = (v) => (v == null || isNaN(v) ? '—' : (v < 0 ? minus : '') + Math.abs(v).toFixed(1));
    const sgn = (v, dd) => (v > 0 ? '+' : v < 0 ? minus : '') + Math.abs(v).toFixed(dd);
    const disp = (b) => (b ? 'inline' : 'none');
    const fx = (v) => (v == null || !isFinite(v) ? '—' : v.toFixed(2));   // an indicator without enough live bars yet shows a dash

    // ================= data =================
    const raw = this.bars();
    const n = raw.length;
    const sel = Math.min(n - 1, Math.max(0, st.sel == null ? n - 1 : st.sel));
    // 1.9 item 7: the indicators are worked out on up to 300 bars before the visible window too (warm-up), so after you scroll
    // or zoom every indicator line starts at the first visible bar instead of half-way across its pane. Cut back at the end.
    let WU = (this.__view && this.__fullBars && this.__fullBars.length > n) ? Math.min(this.__view[0], 300) : 0;
    const XR = WU ? this.__fullBars.slice(this.__view[0] - WU, this.__view[0]).concat(raw) : raw;
    if (XR.length !== n + WU) { WU = 0; }
    const XB = WU ? XR : raw;
    let O = XB.map((b) => b[2]); let H = XB.map((b) => b[3]); let L = XB.map((b) => b[4]); let C = XB.map((b) => b[5]);
    const dateOf = (i) => (raw[i] && raw[i][6] ? raw[i][6] : raw[i][0] + ' ' + (i >= 16 ? 'OCT' : 'SEP'));
    const nul = () => C.map(() => null);
    const win = (arr, i, len) => arr.slice(i - len + 1, i + 1);
    const smaOf = (src, len) => src.map((_, i) => { if (i < len - 1) { return null; } const w = win(src, i, len); return w.some((v) => v == null) ? null : w.reduce((a, b) => a + b, 0) / len; });
    const emaOf = (src, len) => {
      const out = nul(); const k = 2 / (len + 1); let start = src.findIndex((v) => v != null);
      if (start < 0 || start + len > src.length) { return out; }
      out[start + len - 1] = src.slice(start, start + len).reduce((a, b) => a + b, 0) / len;
      for (let i = start + len; i < src.length; i++) { out[i] = src[i] * k + out[i - 1] * (1 - k); }
      return out;
    };
    const wmaOf = (src, len) => src.map((_, i) => { if (i < len - 1) { return null; } const w = win(src, i, len); let s = 0; let d = 0; w.forEach((v, j) => { s += v * (j + 1); d += j + 1; }); return s / d; });
    const sdOf = (src, len) => src.map((_, i) => { if (i < len - 1) { return null; } const w = win(src, i, len); const m = w.reduce((a, b) => a + b, 0) / len; return Math.sqrt(w.reduce((a, b) => a + (b - m) * (b - m), 0) / len); });
    let TR = C.map((_, i) => (i === 0 ? H[0] - L[0] : Math.max(H[i] - L[i], Math.abs(H[i] - C[i - 1]), Math.abs(L[i] - C[i - 1]))));
    const wilder = (src, len) => { const out = nul(); if (src.length <= len) { return out; } out[len] = src.slice(1, len + 1).reduce((a, b) => a + b, 0) / len; for (let i = len + 1; i < src.length; i++) { out[i] = (out[i - 1] * (len - 1) + src[i]) / len; } return out; };

    // ---- overlays ----
    let sma5 = smaOf(C, 5);
    let ema9 = emaOf(C, 9);
    let wma10 = wmaOf(C, 10);
    let bbMid = smaOf(C, 10); let bbSd = sdOf(C, 10);
    let bbUp = bbMid.map((m, i) => (m == null ? null : m + 2 * bbSd[i])); let bbLo = bbMid.map((m, i) => (m == null ? null : m - 2 * bbSd[i]));
    let atr10 = smaOf(TR, 10);
    let kcMid = emaOf(C, 10);
    let kcUp = kcMid.map((m, i) => (m == null || atr10[i] == null ? null : m + 1.5 * atr10[i])); let kcLo = kcMid.map((m, i) => (m == null || atr10[i] == null ? null : m - 1.5 * atr10[i]));
    let dcUp = H.map((_, i) => (i < 9 ? null : Math.max(...win(H, i, 10)))); let dcLo = L.map((_, i) => (i < 9 ? null : Math.min(...win(L, i, 10))));
    let dcMid = dcUp.map((u, i) => (u == null ? null : (u + dcLo[i]) / 2));
    let envMid = smaOf(C, 10); let envUp = envMid.map((m) => (m == null ? null : m * 1.02)); let envLo = envMid.map((m) => (m == null ? null : m * 0.98));
    let psar = nul();
    (() => {
      let up = C[1] >= C[0]; let af = 0.02; let ep = up ? H[0] : L[0]; let sar = up ? L[0] : H[0];
      for (let i = 1; i < C.length; i++) {
        sar = sar + af * (ep - sar);
        if (up) { sar = Math.min(sar, L[i - 1], i > 1 ? L[i - 2] : L[i - 1]); } else { sar = Math.max(sar, H[i - 1], i > 1 ? H[i - 2] : H[i - 1]); }
        if (up && L[i] < sar) { up = false; sar = ep; ep = L[i]; af = 0.02; } else if (!up && H[i] > sar) { up = true; sar = ep; ep = H[i]; af = 0.02; } else if (up && H[i] > ep) { ep = H[i]; af = Math.min(0.2, af + 0.02); } else if (!up && L[i] < ep) { ep = L[i]; af = Math.min(0.2, af + 0.02); }
        psar[i] = sar;
      }
    })();
    const pv = n - 2; const pw = pv + WU; const P = (H[pw] + L[pw] + C[pw]) / 3;
    const piv = [['R2', P + (H[pw] - L[pw])], ['R1', 2 * P - L[pw]], ['P', P], ['S1', 2 * P - H[pw]], ['S2', P - (H[pw] - L[pw])]];

    // ---- oscillators ----
    let rsi = nul();
    (() => { let ag = 0; let al = 0; for (let i = 1; i < C.length; i++) { const ch = C[i] - C[i - 1]; const g = Math.max(0, ch); const l = Math.max(0, -ch); if (i <= 14) { ag += g / 14; al += l / 14; if (i === 14) { rsi[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); } } else { ag = (ag * 13 + g) / 14; al = (al * 13 + l) / 14; rsi[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al); } } })();
    let kRaw = C.map((c, i) => { if (i < 8) { return null; } const hh = Math.max(...win(H, i, 9)); const ll = Math.min(...win(L, i, 9)); return hh - ll > 0 ? ((c - ll) / (hh - ll)) * 100 : 50; });
    let kS = smaOf(kRaw, 3); let dS = smaOf(kS, 3);
    let mFast = emaOf(C, 5); let mSlow = emaOf(C, 13);
    let macd = C.map((_, i) => (mFast[i] == null || mSlow[i] == null ? null : mFast[i] - mSlow[i]));
    let macdSig = emaOf(macd, 4);
    let macdHist = macd.map((m, i) => (m == null || macdSig[i] == null ? null : m - macdSig[i]));
    let wr = C.map((c, i) => { if (i < 13) { return null; } const hh = Math.max(...win(H, i, 14)); const ll = Math.min(...win(L, i, 14)); return hh - ll > 0 ? ((hh - c) / (hh - ll)) * -100 : -50; });
    let TP = C.map((c, i) => (H[i] + L[i] + c) / 3);
    let cci = TP.map((t, i) => { if (i < 13) { return null; } const w = win(TP, i, 14); const m = w.reduce((a, b) => a + b, 0) / 14; const md = w.reduce((a, b) => a + Math.abs(b - m), 0) / 14; return md > 0 ? (t - m) / (0.015 * md) : 0; });
    let roc = C.map((c, i) => (i < 9 ? null : ((c - C[i - 9]) / C[i - 9]) * 100));
    let mom = C.map((c, i) => (i < 10 ? null : c - C[i - 10]));
    let atr14 = wilder(TR, 14);
    let aroonUp = H.map((_, i) => { if (i < 10) { return null; } const w = H.slice(i - 10, i + 1); const k = w.lastIndexOf(Math.max(...w)); return (k / 10) * 100; });
    let aroonDn = L.map((_, i) => { if (i < 10) { return null; } const w = L.slice(i - 10, i + 1); const k = w.lastIndexOf(Math.min(...w)); return (k / 10) * 100; });
    let bbp = C.map((c, i) => (bbUp[i] == null || bbUp[i] === bbLo[i] ? null : (c - bbLo[i]) / (bbUp[i] - bbLo[i])));
    if (WU) {
      const cut = (a) => (a && a.length === n + WU ? a.slice(WU) : a);
      [O, H, L, C, TR, sma5, ema9, wma10, bbMid, bbSd, bbUp, bbLo, atr10, kcMid, kcUp, kcLo, dcUp, dcLo, dcMid, envMid, envUp, envLo, psar, rsi, kRaw, kS, dS, mFast, mSlow, macd, macdSig, macdHist, wr, TP, cci, roc, mom, atr14, aroonUp, aroonDn, bbp] =
        [O, H, L, C, TR, sma5, ema9, wma10, bbMid, bbSd, bbUp, bbLo, atr10, kcMid, kcUp, kcLo, dcUp, dcLo, dcMid, envMid, envUp, envLo, psar, rsi, kRaw, kS, dS, mFast, mSlow, macd, macdSig, macdHist, wr, TP, cci, roc, mom, atr14, aroonUp, aroonDn, bbp].map(cut);
    }

    // ================= ZigZag pivots (shared by Elliott and harmonic analysis) =================
    const th = zzPct / 100;
    const pivots = (() => {
      const out = []; let hiI = 0; let loI = 0; let i = 1;
      for (; i < n; i++) { if (H[i] > H[hiI]) { hiI = i; } if (L[i] < L[loI]) { loI = i; } if ((H[hiI] - L[loI]) / L[loI] >= th) { break; } }
      if (i >= n) { return out; }
      let trend; let ext;
      if (hiI < loI) { out.push([hiI, H[hiI], 1]); trend = -1; ext = loI; } else { out.push([loI, L[loI], -1]); trend = 1; ext = hiI; }
      for (i = Math.max(hiI, loI) + 1; i < n; i++) {
        if (trend === -1) { if (L[i] < L[ext]) { ext = i; } else if ((H[i] - L[ext]) / L[ext] >= th) { out.push([ext, L[ext], -1]); trend = 1; ext = i; } }
        else if (H[i] > H[ext]) { ext = i; } else if ((H[ext] - L[i]) / H[ext] >= th) { out.push([ext, H[ext], 1]); trend = -1; ext = i; }
      }
      out.push([ext, trend === 1 ? H[ext] : L[ext], trend, true]);
      return out;
    })();

    // ================= Elliott wave models =================
    const len = (a, b) => Math.abs(b - a);
    const near = (v, a, b) => v >= a && v <= b;
    const models = {
      impulse: { name: 'Impulse', labels: ['0', '1', '2', '3', '4', '5'], kind: 'MOTIVE', check: (p, d) => {
        const w1 = len(p[0], p[1]); const w2 = len(p[1], p[2]); const w3 = len(p[2], p[3]); const w4 = len(p[3], p[4]); const w5 = len(p[4], p[5]);
        return { rules: [
          ['Wave 2 stays above the start of wave 1', d * (p[2] - p[0]) > 0],
          ['Wave 3 goes beyond the end of wave 1', d * (p[3] - p[1]) > 0],
          ['Wave 3 is not the shortest of 1, 3, 5', !(w3 < w1 && w3 < w5)],
          ['Wave 4 does not enter wave 1 territory', d * (p[4] - p[1]) > 0]
        ], guides: [
          ['Wave 2 retraces 50–78.6% of wave 1', near(w2 / w1, 0.5, 0.786), (w2 / w1 * 100).toFixed(1) + '%'],
          ['Wave 3 ≥ 1.618 × wave 1', w3 / w1 >= 1.55, (w3 / w1).toFixed(2) + '×'],
          ['Wave 4 retraces 23.6–50% of wave 3', near(w4 / w3, 0.236, 0.5), (w4 / w3 * 100).toFixed(1) + '%'],
          ['Wave 5 goes beyond wave 3 (no truncation)', d * (p[5] - p[3]) > 0, '']
        ], targets: [['Wave 5 = wave 1', p[4] + d * w1], ['Wave 5 = 0.618 × (0→3)', p[4] + d * 0.618 * len(p[0], p[3])], ['Wave 5 = 1.618 × wave 1', p[4] + d * 1.618 * w1]] };
      } },
      leading: { name: 'Leading diagonal', labels: ['0', '1', '2', '3', '4', '5'], kind: 'MOTIVE', check: (p, d) => {
        const w1 = len(p[0], p[1]); const w3 = len(p[2], p[3]); const w5 = len(p[4], p[5]);
        return { rules: [
          ['Wave 2 stays above the start of wave 1', d * (p[2] - p[0]) > 0],
          ['Wave 3 goes beyond the end of wave 1', d * (p[3] - p[1]) > 0],
          ['Wave 3 is not the shortest of 1, 3, 5', !(w3 < w1 && w3 < w5)],
          ['Wave 4 overlaps wave 1 territory', d * (p[4] - p[1]) <= 0],
          ['Wave 4 stays inside the end of wave 2', d * (p[4] - p[2]) > 0]
        ], guides: [
          ['Contracting: wave 3 shorter than wave 1', w3 < w1, (w3 / w1).toFixed(2) + '×'],
          ['Contracting: wave 5 shorter than wave 3', w5 < w3, (w5 / w3).toFixed(2) + '×'],
          ['Wave 5 goes beyond wave 3', d * (p[5] - p[3]) > 0, '']
        ], targets: [['Diagonal end = 0.618 × wave 3', p[4] + d * 0.618 * w3], ['Full retrace of diagonal', p[0]]] };
      } },
      ending: { name: 'Ending diagonal', labels: ['0', '1', '2', '3', '4', '5'], kind: 'MOTIVE', check: (p, d) => {
        const w1 = len(p[0], p[1]); const w2 = len(p[1], p[2]); const w3 = len(p[2], p[3]); const w5 = len(p[4], p[5]);
        return { rules: [
          ['Wave 2 stays above the start of wave 1', d * (p[2] - p[0]) > 0],
          ['Wave 3 goes beyond the end of wave 1', d * (p[3] - p[1]) > 0],
          ['Wave 3 is not the shortest of 1, 3, 5', !(w3 < w1 && w3 < w5)],
          ['Wave 4 overlaps wave 1 territory', d * (p[4] - p[1]) <= 0],
          ['Wave 4 stays inside the end of wave 2', d * (p[4] - p[2]) > 0]
        ], guides: [
          ['Deep wave 2 (66–81% of wave 1)', near(w2 / w1, 0.66, 0.81), (w2 / w1 * 100).toFixed(1) + '%'],
          ['Waves narrow: 3 < 1 and 5 < 3', w3 < w1 && w5 < w3, ''],
          ['Wave 5 goes beyond wave 3', d * (p[5] - p[3]) > 0, '']
        ], targets: [['Reversal target: start of diagonal', p[0]], ['Reversal target: wave 2 end', p[2]]] };
      } },
      zigzag: { name: 'Zigzag', labels: ['0', 'A', 'B', 'C'], kind: 'CORRECTIVE', check: (p, d) => {
        const a = len(p[0], p[1]); const b = len(p[1], p[2]); const c = len(p[2], p[3]);
        return { rules: [
          ['B retraces less than 100% of A', b < a],
          ['C goes beyond the end of A', d * (p[3] - p[1]) > 0]
        ], guides: [
          ['B retraces 38.2–78.6% of A', near(b / a, 0.382, 0.786), (b / a * 100).toFixed(1) + '%'],
          ['C = 0.618–1.618 × A', near(c / a, 0.618, 1.618), (c / a).toFixed(2) + '×']
        ], targets: [['C = A', p[2] + d * a], ['C = 1.618 × A', p[2] + d * 1.618 * a]] };
      } },
      flat: { name: 'Regular flat', labels: ['0', 'A', 'B', 'C'], kind: 'CORRECTIVE', check: (p, d) => {
        const a = len(p[0], p[1]); const b = len(p[1], p[2]); const c = len(p[2], p[3]);
        return { rules: [
          ['B retraces at least 90% of A', b / a >= 0.9],
          ['B does not exceed 105% of A', b / a <= 1.05]
        ], guides: [
          ['C ends near the end of A (±10% of A)', Math.abs(p[3] - p[1]) <= 0.1 * a, ''],
          ['C = 1.0–1.15 × B', near(c / b, 1.0, 1.15), (c / b).toFixed(2) + '×']
        ], targets: [['C ends at A', p[1]], ['C = 1.0 × A', p[2] + d * a]] };
      } },
      expflat: { name: 'Expanded flat', labels: ['0', 'A', 'B', 'C'], kind: 'CORRECTIVE', check: (p, d) => {
        const a = len(p[0], p[1]); const b = len(p[1], p[2]);
        return { rules: [
          ['B goes beyond the start of A', b / a > 1.0],
          ['C goes beyond the end of A', d * (p[3] - p[1]) > 0]
        ], guides: [
          ['B = 1.05–1.38 × A', near(b / a, 1.05, 1.382), (b / a).toFixed(2) + '×'],
          ['C = 1.618 × A (±0.2)', near(len(p[2], p[3]) / a, 1.418, 1.818), (len(p[2], p[3]) / a).toFixed(2) + '×']
        ], targets: [['C = 1.618 × A', p[2] + d * 1.618 * a], ['C = 2.618 × A', p[2] + d * 2.618 * a]] };
      } },
      runflat: { name: 'Running flat', labels: ['0', 'A', 'B', 'C'], kind: 'CORRECTIVE', check: (p, d) => {
        const a = len(p[0], p[1]); const b = len(p[1], p[2]);
        return { rules: [
          ['B goes beyond the start of A', b / a > 1.0],
          ['C stops short of the end of A', d * (p[3] - p[1]) < 0]
        ], guides: [
          ['B = 1.05–1.38 × A', near(b / a, 1.05, 1.382), (b / a).toFixed(2) + '×']
        ], targets: [['Trend resumes beyond B', p[2]]] };
      } },
      ctri: { name: 'Contracting triangle', labels: ['0', 'A', 'B', 'C', 'D', 'E'], kind: 'CORRECTIVE', check: (p, d) => {
        const w = [1, 2, 3, 4, 5].map((k) => len(p[k - 1], p[k]));
        return { rules: [
          ['C does not go beyond the end of A', d * (p[3] - p[1]) < 0],
          ['D does not go beyond the end of B', d * (p[4] - p[2]) > 0],
          ['E does not go beyond the end of C', d * (p[5] - p[3]) < 0]
        ], guides: [
          ['Each wave shorter than the one before', w[1] < w[0] && w[2] < w[1] && w[3] < w[2] && w[4] < w[3], ''],
          ['Each leg retraces 61.8–90% of the previous', [1, 2, 3, 4].every((k) => near(w[k] / w[k - 1], 0.5, 0.95)), '']
        ], targets: [['Thrust = widest part of triangle', p[5] - d * w[0]]] };
      } },
      etri: { name: 'Expanding triangle', labels: ['0', 'A', 'B', 'C', 'D', 'E'], kind: 'CORRECTIVE', check: (p, d) => {
        const w = [1, 2, 3, 4, 5].map((k) => len(p[k - 1], p[k]));
        return { rules: [
          ['C goes beyond the end of A', d * (p[3] - p[1]) > 0],
          ['D goes beyond the end of B', d * (p[4] - p[2]) < 0],
          ['E goes beyond the end of C', d * (p[5] - p[3]) > 0]
        ], guides: [
          ['Each wave longer than the one before', w[1] > w[0] && w[2] > w[1] && w[3] > w[2] && w[4] > w[3], '']
        ], targets: [['Reversal back to D', p[4]]] };
      } },
      wxy: { name: 'Double three', labels: ['0', 'W', 'X', 'Y'], kind: 'COMBINATION', check: (p, d) => {
        const w = len(p[0], p[1]); const x = len(p[1], p[2]); const yy = len(p[2], p[3]);
        return { rules: [
          ['X retraces less than 100% of W', x < w],
          ['Y moves past the end of W', d * (p[3] - p[1]) > 0]
        ], guides: [
          ['X retraces 50–90% of W', near(x / w, 0.5, 0.9), (x / w * 100).toFixed(1) + '%'],
          ['Y = 0.618–1.618 × W', near(yy / w, 0.618, 1.618), (yy / w).toFixed(2) + '×']
        ], targets: [['Y = W', p[2] + d * w], ['Y = 1.618 × W', p[2] + d * 1.618 * w]] };
      } },
      wxyxz: { name: 'Triple three', labels: ['0', 'W', 'X', 'Y', 'X', 'Z'], kind: 'COMBINATION', check: (p, d) => {
        const w = len(p[0], p[1]); const x1 = len(p[1], p[2]); const yy = len(p[2], p[3]); const x2 = len(p[3], p[4]);
        return { rules: [
          ['First X retraces less than 100% of W', x1 < w],
          ['Second X retraces less than 100% of Y', x2 < yy],
          ['Y and Z each move past the prior extreme', d * (p[3] - p[1]) > 0 && d * (p[5] - p[3]) > 0]
        ], guides: [
          ['Sideways drift: Z within 1.618 × W', len(p[4], p[5]) / w <= 1.618, '']
        ], targets: [['Z = W', p[4] + d * w]] };
      } }
    };
    const fitModel = (key) => {
      const m = models[key]; const k = m.labels.length; let best = null;
      for (let s = 0; s + k <= pivots.length; s++) {
        const pp = pivots.slice(s, s + k); const p = pp.map((q) => q[1]); const d = Math.sign(p[1] - p[0]) || 1;
        const res = m.check(p, d);
        const rOk = res.rules.filter((r) => r[1]).length; const gOk = res.guides.filter((g) => g[1]).length;
        const score = (rOk * 2 + gOk) / (res.rules.length * 2 + res.guides.length);
        const valid = rOk === res.rules.length;
        const cand = { key: key, m: m, pp: pp, d: d, res: res, rOk: rOk, gOk: gOk, score: score, valid: valid, start: s, provisional: !!pp[k - 1][3] };
        if (!best || (valid && !best.valid) || (valid === best.valid && (score > best.score + 1e-9 || (Math.abs(score - best.score) < 1e-9 && s > best.start)))) { best = cand; }
      }
      return best;
    };
    const modelKeys = Object.keys(models);
    const fits = modelKeys.map(fitModel).filter((f) => f);
    const ranked = fits.slice().sort((a, b) => (b.valid - a.valid) || (b.score - a.score) || (b.start - a.start));
    const ewPick = ewModel === 'auto' ? ranked[0] : fits.find((f) => f.key === ewModel) || ranked[0];

    // ================= harmonic models =================
    const hmDefs = {
      gartley: ['Gartley', [['AB/XA', 0.58, 0.66, '0.618'], ['BC/AB', 0.382, 0.886, '0.382–0.886'], ['CD/BC', 1.13, 1.618, '1.13–1.618'], ['AD/XA', 0.75, 0.82, '0.786']]],
      bat: ['Bat', [['AB/XA', 0.382, 0.5, '0.382–0.50'], ['BC/AB', 0.382, 0.886, '0.382–0.886'], ['CD/BC', 1.618, 2.618, '1.618–2.618'], ['AD/XA', 0.85, 0.92, '0.886']]],
      altbat: ['Alternate bat', [['AB/XA', 0.3, 0.382, '≤0.382'], ['BC/AB', 0.382, 0.886, '0.382–0.886'], ['CD/BC', 2.0, 3.618, '2.0–3.618'], ['AD/XA', 1.1, 1.16, '1.13']]],
      butterfly: ['Butterfly', [['AB/XA', 0.75, 0.82, '0.786'], ['BC/AB', 0.382, 0.886, '0.382–0.886'], ['CD/BC', 1.618, 2.24, '1.618–2.24'], ['AD/XA', 1.27, 1.618, '1.27–1.618']]],
      crab: ['Crab', [['AB/XA', 0.382, 0.618, '0.382–0.618'], ['BC/AB', 0.382, 0.886, '0.382–0.886'], ['CD/BC', 2.24, 3.618, '2.24–3.618'], ['AD/XA', 1.55, 1.68, '1.618']]],
      deepcrab: ['Deep crab', [['AB/XA', 0.85, 0.92, '0.886'], ['BC/AB', 0.382, 0.886, '0.382–0.886'], ['CD/BC', 2.0, 3.618, '2.0–3.618'], ['AD/XA', 1.55, 1.68, '1.618']]],
      cypher: ['Cypher', [['AB/XA', 0.382, 0.618, '0.382–0.618'], ['XC/XA', 1.13, 1.414, '1.13–1.414'], ['CD/XC', 0.75, 0.82, '0.786 of XC'], ['C beyond A', 1, 99, 'yes']]]
    };
    const hmRatio = (name, p) => {
      const XA = len(p[0], p[1]); const AB = len(p[1], p[2]); const BC = len(p[2], p[3]); const CD = len(p[3], p[4]); const AD = len(p[1], p[4]); const XC = len(p[0], p[3]);
      const map = { 'AB/XA': AB / XA, 'BC/AB': BC / AB, 'CD/BC': CD / BC, 'AD/XA': AD / XA, 'XC/XA': XC / XA, 'CD/XC': CD / XC, 'C beyond A': (Math.sign(p[1] - p[0]) * (p[3] - p[1]) > 0) ? 1 : 0 };
      return map[name];
    };
    const hmFit = (key) => {
      const def = hmDefs[key]; let best = null;
      for (let s = 0; s + 5 <= pivots.length; s++) {
        const pp = pivots.slice(s, s + 5); const p = pp.map((q) => q[1]);
        const checks = def[1].map((c) => { const v = hmRatio(c[0], p); return { leg: c[0], v: v, target: c[3], ok: v >= c[1] && v <= c[2] }; });
        const ok = checks.filter((c) => c.ok).length;
        const cand = { key: key, name: def[0], pp: pp, checks: checks, ok: ok, total: checks.length, start: s, bull: p[4] < p[3] };
        if (!best || ok > best.ok || (ok === best.ok && s > best.start)) { best = cand; }
      }
      return best;
    };
    const hmFits = Object.keys(hmDefs).map(hmFit).filter((f) => f);
    const hmRanked = hmFits.slice().sort((a, b) => (b.ok - a.ok) || (b.start - a.start));
    const hmPick = hmModel === 'auto' ? hmRanked[0] : hmFits.find((f) => f.key === hmModel) || hmRanked[0];

    // ================= candlestick patterns =================
    const cents = (v) => Math.round(v * 100);
    const classify = (o, h, l, c, prev, trend, big) => {
      const body = Math.abs(c - o); const range = h - l;
      const upper = h - Math.max(o, c); const lower = Math.min(o, c) - l;
      if (range <= 0) { return null; }
      if (body * 10 <= range) { if (lower * 10 <= range) { return ['GRAVESTONE', 'Gravestone doji', -1, 'Bearish after a rise, indecision otherwise']; } if (upper * 10 <= range) { return ['DRAGONFLY', 'Dragonfly doji', 1, 'Bullish after a decline']; } return ['DOJI', 'Doji', 0, 'Indecision']; }
      if (body > 0 && upper >= 2 * body && lower * 10 <= range) {
        if (trend < 0) { return ['INV. HAMMER', 'Inverted hammer', 1, 'Possible bullish reversal after a decline']; }
        if (trend > 0) { return ['SHOOTING STAR', 'Shooting star', -1, 'Possible bearish reversal after a rise']; }
      }
      if (body > 0 && upper >= 2 * body && lower * 4 <= range && trend > 0) { return ['SHOOTING STAR', 'Shooting star', -1, 'Possible bearish reversal after a rise']; }
      if (body > 0 && lower >= 2 * body && upper * 10 <= range) {
        if (trend < 0) { return ['HAMMER', 'Hammer', 1, 'Possible bullish reversal after a decline']; }
        if (trend > 0) { return ['HANGING MAN', 'Hanging man', -1, 'Possible bearish reversal after a rise']; }
      }
      if (prev) {
        const po = prev[0]; const pc = prev[1];
        if (pc > po && c < o && o >= pc && c <= po) { return ['BEAR ENGULF', 'Bearish engulfing', -1, 'Bearish reversal']; }
        if (pc < po && c > o && o <= pc && c >= po) { return ['BULL ENGULF', 'Bullish engulfing', 1, 'Bullish reversal']; }
        if (pc < po && c > o && o > pc && c < po) { return ['BULL HARAMI', 'Bullish harami', 1, 'Possible bullish reversal']; }
        if (pc > po && c < o && o < pc && c > po) { return ['BEAR HARAMI', 'Bearish harami', -1, 'Possible bearish reversal']; }
      }
      if (big && upper + lower <= range * 0.05) { return [c > o ? 'BULL MARUBOZU' : 'BEAR MARUBOZU', c > o ? 'Bullish marubozu' : 'Bearish marubozu', c > o ? 1 : -1, 'Strong one-sided session']; }
      if (body * 10 <= range * 3 && upper >= body && lower >= body) { return ['SPINNING TOP', 'Spinning top', 0, 'Indecision']; }
      return null;
    };
    const avgRange = raw.reduce((a, b) => a + cents(b[3]) - cents(b[4]), 0) / n;
    const found = raw.map((b, i) => {
      const trend = i >= 3 ? Math.sign(cents(C[i - 1]) - cents(C[i - 3])) : 0;
      return classify(cents(b[2]), cents(b[3]), cents(b[4]), cents(b[5]), i > 0 ? [cents(O[i - 1]), cents(C[i - 1])] : null, trend, cents(b[3]) - cents(b[4]) >= avgRange * 1.5);
    });
    const biasColor = (b) => (b > 0 ? UP : b < 0 ? DOWN : 'var(--s5)');

    // ================= chart patterns =================
    const maxH = Math.max(...H); const minL = Math.min(...L);
    const rTouch = H.filter((v) => v >= maxH - 0.03); const sTouch = L.filter((v) => v <= minL + 0.065);
    const rLo = Math.min(...rTouch); const sHi = Math.max(...sTouch);
    const c0 = 2; const c1 = 16;
    const idx = []; for (let i = c0; i <= c1; i++) { idx.push(i); }
    const mx = idx.reduce((a, i) => a + i, 0) / idx.length; const my = idx.reduce((a, i) => a + C[i], 0) / idx.length;
    const slope = idx.reduce((a, i) => a + (i - mx) * (C[i] - my), 0) / idx.reduce((a, i) => a + (i - mx) * (i - mx), 0);
    const line = (i) => my + slope * (i - mx);
    const upOff = Math.max(...idx.map((i) => H[i] - line(i))); const dnOff = Math.min(...idx.map((i) => L[i] - line(i)));
    // double top / bottom: two swing lows (or highs) within 1% of each other with a swing between them
    const lows = pivots.filter((q) => q[2] < 0); const highs = pivots.filter((q) => q[2] > 0);
    let dbl = null;
    for (let a = lows.length - 1; a >= 1 && !dbl; a--) {
      for (let b = a - 1; b >= 0 && !dbl; b--) {
        const l1 = lows[b]; const l2 = lows[a];
        if (l2[0] - l1[0] >= 3 && Math.abs(l2[1] - l1[1]) / l1[1] <= 0.01) {
          const mid = highs.filter((q) => q[0] > l1[0] && q[0] < l2[0]); if (mid.length) { const neck = Math.max(...mid.map((q) => q[1])); dbl = { kind: 'Double bottom', a: l1, b: l2, neck: neck, confirmed: C[n - 1] > neck, target: neck + (neck - Math.min(l1[1], l2[1])), bias: 1 }; }
        }
      }
    }

    // ================= price scale =================
    const studyOn = (k) => !!added[k] && !hidden[k];
    const vals = H.concat(L);
    const pushVals = (arr) => arr.forEach((v) => { if (v != null) { vals.push(v); } });
    if (studyOn('bb')) { pushVals(bbUp); pushVals(bbLo); }
    if (studyOn('kc')) { pushVals(kcUp); pushVals(kcLo); }
    if (studyOn('env')) { pushVals(envUp); pushVals(envLo); }
    if (studyOn('psar')) { pushVals(psar); }
    if (studyOn('pivots')) { pushVals(piv.map((q) => q[1])); }
    const vMin = Math.min(...vals); const vMax = Math.max(...vals);
    // 2.4.1: a range of a rounding error (flat bars with Bollinger / envelope / SAR, ~1e-14) made the tick loop below endless
    // and froze the window; it counts as flat now
    const span0 = (vMax - vMin) > Math.max(Math.abs(vMax), 0.01) * 1e-6 ? (vMax - vMin) : 0; const padY = (span0 || Math.abs(vMax) * 0.02 || 1) * (st.padY == null ? 0.06 : st.padY / 100);
    let lo = vMin - padY; let hi = vMax + padY;
    if (st.yScale || st.yOff) { const mid = (lo + hi) / 2 + (Number(st.yOff) || 0) * (hi - lo); const half = ((hi - lo) / 2) * Math.max(0.1, Math.min(20, Number(st.yScale) || 1)); lo = mid - half; hi = mid + half; }   // dragged / stretched by the user
    const PH = 420; const TOP = 64; const BOT = 26;
    const y = (p) => TOP + ((hi - p) / (hi - lo)) * (PH - TOP - BOT);
    const LM = Math.max(0, st.padL == null ? 1 : st.padL); const RM = Math.max(0, st.padR == null ? 5 : st.padR);   // empty bars left and right of the data
    const slot = 1000 / (n + LM + RM);
    const x = (i) => slot * (i + LM + 0.5);
    const pct = (px, total) => ((px / total) * 100).toFixed(2) + '%';
    const xp = (i) => (x(i) / 10).toFixed(2) + '%';
    const pathOf = (arr, yy) => { let s = ''; let pen = false; arr.forEach((v, i) => { if (v == null) { pen = false; return; } s += (pen ? 'L' : 'M') + fx(x(i)) + ' ' + fx(yy(v)); pen = true; }); return s || 'M0 0'; };
    const bandOf = (up, dn, yy) => { const a = []; const b = []; up.forEach((v, i) => { if (v != null && dn[i] != null) { a.push(fx(x(i)) + ',' + fx(yy(v))); b.push(fx(x(i)) + ',' + fx(yy(dn[i]))); } }); return a.concat(b.reverse()).join(' ') || '0,0'; };
    const span = hi - lo; const rawStep = span / 8; const step = (() => { const p10 = Math.pow(10, Math.floor(Math.log10(rawStep > 0 ? rawStep : 0.01))); const m = rawStep / p10; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p10; })();
    const priceTicks = [];
    for (let p = Math.ceil(lo / step) * step; step > 0 && isFinite(step) && p <= hi + step * 1e-6 && priceTicks.length < 60; p += step) { priceTicks.push({ y: fx(y(p)), top: pct(y(p) - 7, PH), label: p.toFixed(2) }); }
    const gridPath = priceTicks.map((t) => 'M0 ' + t.y + 'H1000').join('') + C.map((_, i) => (i % 5 === 0 ? 'M' + fx(x(i)) + ' 0V' + PH : '')).join('');

    // ================= candles =================
    const ha = [];
    raw.forEach((b, i) => { const hc = (b[2] + b[3] + b[4] + b[5]) / 4; const ho = i === 0 ? (b[2] + b[5]) / 2 : (ha[i - 1].o + ha[i - 1].c) / 2; ha.push({ o: ho, c: hc, h: Math.max(b[3], ho, hc), l: Math.min(b[4], ho, hc) }); });
    let wickUp = ''; let wickDown = ''; let bodyUp = ''; let bodyDown = ''; let barsUp = ''; let barsDown = '';
    raw.forEach((b, i) => {
      const s = ctype === 'heikin' ? ha[i] : { o: b[2], h: b[3], l: b[4], c: b[5] };
      const bw = slot * 0.62; const yo = y(s.o); const yc = y(s.c);
      const top = Math.min(yo, yc); const bh = Math.max(1.2, Math.abs(yc - yo));
      const wick = 'M' + fx(x(i)) + ' ' + fx(y(s.h)) + 'V' + fx(y(s.l));
      const body = 'M' + fx(x(i) - bw / 2) + ' ' + fx(top) + 'h' + fx(bw) + 'v' + fx(bh) + 'h' + fx(-bw) + 'z';
      const tick = 'M' + fx(x(i)) + ' ' + fx(y(b[3])) + 'V' + fx(y(b[4])) + 'M' + fx(x(i) - bw / 2) + ' ' + fx(y(b[2])) + 'H' + fx(x(i)) + 'M' + fx(x(i)) + ' ' + fx(y(b[5])) + 'H' + fx(x(i) + bw / 2);
      if (s.c >= s.o) { wickUp += wick; bodyUp += body; } else { wickDown += wick; bodyDown += body; }
      if (b[5] >= b[2]) { barsUp += tick; } else { barsDown += tick; }
    });
    const closePath = pathOf(C, y);

    // ================= study registry =================
    const lib = this.library();
    const libIndex = {};
    lib.forEach((c) => c.items.forEach((it) => { libIndex[it[0]] = { it: it, cat: c }; }));
    const overlayDefs = {
      sma: { title: 'SMA', params: '5 close', lines: [[sma5, S[0], 1.6]], vals: [['', sma5, S[0]]] },
      ema: { title: 'EMA', params: '9 close', lines: [[ema9, S[1], 1.6]], vals: [['', ema9, S[1]]] },
      wma: { title: 'WMA', params: '10 close', lines: [[wma10, S[3], 1.6]], vals: [['', wma10, S[3]]] },
      bb: { title: 'BB', params: '10 2', band: [bbUp, bbLo, S[2]], lines: [[bbUp, S[2], 1], [bbMid, S[2], 1, '4 3'], [bbLo, S[2], 1]], vals: [['U', bbUp, S[2]], ['M', bbMid, S[2]], ['L', bbLo, S[2]]] },
      kc: { title: 'KC', params: '10 1.5', band: [kcUp, kcLo, S[3]], lines: [[kcUp, S[3], 1], [kcMid, S[3], 1, '4 3'], [kcLo, S[3], 1]], vals: [['U', kcUp, S[3]], ['M', kcMid, S[3]], ['L', kcLo, S[3]]] },
      dc: { title: 'DC', params: '10', band: [dcUp, dcLo, S[0]], lines: [[dcUp, S[0], 1.2], [dcMid, S[0], 1, '2 3'], [dcLo, S[0], 1.2]], vals: [['U', dcUp, S[0]], ['L', dcLo, S[0]]] },
      env: { title: 'ENV', params: '10 2%', lines: [[envUp, S[4], 1.2], [envMid, S[4], 1, '4 3'], [envLo, S[4], 1.2]], vals: [['U', envUp, S[4]], ['L', envLo, S[4]]] },
      psar: { title: 'SAR', params: '0.02 0.2', dots: [psar, S[4]], vals: [['', psar, S[4]]] },
      pivots: { title: 'PIVOTS', params: 'classic · from ' + dateOf(pv), pivots: true, vals: [['P', C.map(() => P), S[0]], ['R1', C.map(() => piv[1][1]), DOWN], ['S1', C.map(() => piv[3][1]), UP]] },
      zigzag: { title: 'ZIGZAG', params: zzPct + '%', zz: true, vals: [] }
    };
    const paneDefs = {
      rsi: { title: 'RSI', params: '14', min: 0, max: 100, guides: [70, 30], band: [70, 30], lines: [[rsi, S[2], 1.6]], vals: [['', rsi, S[2]]] },
      stoch: { title: 'STOCH', params: '9 3 3', min: 0, max: 100, guides: [80, 20], band: [80, 20], lines: [[kS, S[0], 1.6], [dS, S[4], 1.3]], vals: [['%K', kS, S[0]], ['%D', dS, S[4]]] },
      macd: { title: 'MACD', params: '5 13 4', hist: macdHist, guides: [0], lines: [[macd, S[0], 1.6], [macdSig, S[4], 1.3]], vals: [['MACD', macd, S[0], 3], ['SIG', macdSig, S[4], 3], ['HIST', macdHist, NEUT, 3]] },
      wr: { title: '%R', params: '14', min: -100, max: 0, guides: [-20, -80], band: [-20, -80], lines: [[wr, S[3], 1.6]], vals: [['', wr, S[3]]] },
      cci: { title: 'CCI', params: '14', guides: [100, 0, -100], lines: [[cci, S[1], 1.6]], vals: [['', cci, S[1]]] },
      roc: { title: 'ROC', params: '9', guides: [0], lines: [[roc, S[0], 1.6]], vals: [['', roc, S[0]]] },
      mom: { title: 'MOM', params: '10', guides: [0], lines: [[mom, S[3], 1.6]], vals: [['', mom, S[3], 3]] },
      atr: { title: 'ATR', params: '14', lines: [[atr14, S[1], 1.6]], vals: [['', atr14, S[1], 3]] },
      aroon: { title: 'AROON', params: '10', min: 0, max: 100, guides: [70, 30], lines: [[aroonUp, UP, 1.6], [aroonDn, DOWN, 1.6]], vals: [['UP', aroonUp, UP], ['DN', aroonDn, DOWN]] },
      bbp: { title: '%B', params: '10 2', guides: [1, 0.5, 0], lines: [[bbp, S[2], 1.6]], vals: [['', bbp, S[2], 2]] }
    };
    const fmtV = (v, dd) => (v == null || isNaN(v) ? '—' : (v < 0 ? minus : '') + Math.abs(v).toFixed(dd == null ? 2 : dd));
    const toggleIn = (key, obj, stateKey) => { const next = Object.assign({}, obj); if (next[key]) { delete next[key]; } else { next[key] = true; } const upd = {}; upd[stateKey] = next; this.setState(upd); };
    const removeStudy = (k) => { const a = Object.assign({}, added); delete a[k]; const h = Object.assign({}, hidden); delete h[k]; this.setState({ added: a, hidden: h }); };

    // ---- overlay layers (each its own SVG layer) ----
    const blank = { d: 'M0 0', color: 'transparent', w: '1', dash: 'none', show: 'none' };
    const overlays = Object.keys(overlayDefs).filter((k) => added[k]).map((k) => {
      const def = overlayDefs[k]; const vis = !hidden[k];
      const ln = (def.lines || []).map((l) => ({ d: pathOf(l[0], y), color: l[1], w: String(l[2]), dash: l[3] || 'none', show: 'inline' }));
      while (ln.length < 3) { ln.push(blank); }
      let dots = 'M0 0'; let pivPath = 'M0 0'; let zzPath = 'M0 0';
      if (def.dots) { dots = def.dots[0].map((v, i) => (v == null ? '' : 'M' + fx(x(i) - 3) + ' ' + fx(y(v)) + 'h6')).join('') || 'M0 0'; }
      if (def.pivots) { pivPath = piv.map((q) => 'M' + fx(x(n - 6)) + ' ' + fx(y(q[1])) + 'H1000').join(''); }
      if (def.zz) { zzPath = pivots.map((q, i) => (i ? 'L' : 'M') + fx(x(q[0])) + ' ' + fx(y(q[1]))).join(''); }
      return {
        key: k, layer: vis ? 'block' : 'none',
        bandPts: def.band ? bandOf(def.band[0], def.band[1], y) : '0,0', bandColor: def.band ? def.band[2] : 'transparent', bandShow: def.band ? 'inline' : 'none',
        l1: ln[0], l2: ln[1], l3: ln[2],
        dots: dots, dotColor: def.dots ? def.dots[1] : 'transparent', dotShow: def.dots ? 'inline' : 'none',
        piv: pivPath, pivShow: def.pivots ? 'inline' : 'none', zz: zzPath, zzShow: def.zz ? 'inline' : 'none'
      };
    });
    const pivLabels = studyOn('pivots') ? piv.map((q) => ({ label: q[0] + ' ' + q[1].toFixed(2), top: pct(y(q[1]) - 14, PH), color: q[0][0] === 'R' ? DOWN : q[0][0] === 'S' ? UP : 'var(--s1)' })) : [];
    const legendRow = (k, def, i) => ({
      key: k, title: def.title, params: def.params,
      vals: def.vals.map((v) => ({ label: v[0], value: fmtV(v[1][i], v[3]), color: v[2] })),
      eye: hidden[k] ? '◌' : '●', eyeColor: hidden[k] ? 'var(--dim)' : (def.vals[0] ? def.vals[0][2] : 'var(--s5)'),
      eyeLabel: (hidden[k] ? 'Show ' : 'Hide ') + def.title, removeLabel: 'Remove ' + def.title, dim: hidden[k] ? '0.45' : '1',
      toggle: () => toggleIn(k, hidden, 'hidden'), remove: () => removeStudy(k),
      settings: () => this.setState({ menu: 'catalog', search: def.title.toLowerCase() })
    });
    const overlayLegend = Object.keys(overlayDefs).filter((k) => added[k]).map((k) => legendRow(k, overlayDefs[k], sel));
    const libOnly = Object.keys(added).filter((k) => added[k] && !overlayDefs[k] && !paneDefs[k] && libIndex[k]).map((k) => {
      const it = libIndex[k].it; const why = it[3] === 'vol' ? 'NEEDS VOLUME FEED' : it[3] === 'cash' ? 'NEEDS TDWL CASH FEED' : it[3] === 'long' ? 'NEEDS LONGER HISTORY' : 'QUEUED';
      return { name: it[1], params: it[2], why: why, remove: () => removeStudy(k) };
    });

    // ---- oscillator panes ----
    const PANE = 72;
    const paneKeys = Object.keys(paneDefs).filter((k) => added[k]);
    const panes = paneKeys.map((k, pi) => {
      const def = paneDefs[k]; const vis = !hidden[k];
      const all = []; (def.lines || []).forEach((l) => l[0].forEach((v) => { if (v != null) { all.push(v); } })); if (def.hist) { def.hist.forEach((v) => { if (v != null) { all.push(v); } }); }
      (def.guides || []).forEach((g) => all.push(g));
      let mn = def.min != null ? def.min : Math.min(...all); let mxv = def.max != null ? def.max : Math.max(...all);
      if (mxv - mn <= 0) { mxv = mn + 1; }
      const pad = (mxv - mn) * 0.08; if (def.min == null) { mn -= pad; } if (def.max == null) { mxv += pad; }
      const yy = (v) => 6 + ((mxv - v) / (mxv - mn)) * (PANE - 12);
      const ln = (def.lines || []).map((l) => ({ d: pathOf(l[0], yy), color: l[1], w: String(l[2]), dash: 'none', show: 'inline' }));
      while (ln.length < 3) { ln.push(blank); }
      let histUp = 'M0 0'; let histDn = 'M0 0';
      if (def.hist) { const z = yy(0); const bw = slot * 0.56; def.hist.forEach((v, i) => { if (v == null) { return; } const a = Math.min(z, yy(v)); const h = Math.max(0.8, Math.abs(yy(v) - z)); const seg = 'M' + fx(x(i) - bw / 2) + ' ' + fx(a) + 'h' + fx(bw) + 'v' + fx(h) + 'h' + fx(-bw) + 'z'; if (v >= 0) { histUp += seg; } else { histDn += seg; } }); }
      return {
        key: k, title: def.title, params: def.params, layer: vis ? 'block' : 'none', selX: fx(x(sel) - slot / 2), slot: fx(slot),
        vals: def.vals.map((v) => ({ label: v[0], value: fmtV(v[1][sel], v[3]), color: v[2] })),
        guides: (def.guides || []).map((g) => 'M0 ' + fx(yy(g)) + 'H1000').join('') || 'M0 0',
        bandY: def.band ? fx(yy(def.band[0])) : '0', bandH: def.band ? fx(yy(def.band[1]) - yy(def.band[0])) : '0', bandShow: def.band ? 'inline' : 'none',
        ticks: (def.guides || []).map((g) => ({ top: pct(yy(g) - 7, PANE), label: String(g) })),
        l1: ln[0], l2: ln[1], l3: ln[2], histUp: histUp, histDn: histDn, histShow: def.hist ? 'inline' : 'none',
        eye: hidden[k] ? '◌' : '●', eyeColor: hidden[k] ? 'var(--dim)' : def.vals[0][2], eyeLabel: (hidden[k] ? 'Show ' : 'Hide ') + def.title, removeLabel: 'Remove ' + def.title,
        canUp: pi > 0, upLabel: 'Move ' + def.title + ' up',
        toggle: () => toggleIn(k, hidden, 'hidden'), remove: () => removeStudy(k),
        moveUp: () => { const keys = Object.keys(added); const a = {}; const j = keys.indexOf(k); const prevKey = paneKeys[pi - 1]; const jp = keys.indexOf(prevKey); keys[j] = prevKey; keys[jp] = k; keys.forEach((q) => { a[q] = added[q]; }); this.setState({ added: a }); }
      };
    });

    // ================= custom formulas sent from the Formula Builder =================
    const fxStore = this.fxLoad();
    const fxIds = Object.keys(fxStore).filter((k) => fxStore[k] && fxStore[k].on !== false);
    const fxMarks = []; const fxErrRows = [];
    const fxColors = ['var(--s2)', 'var(--s4)', 'var(--s3)', 'var(--s1)', 'var(--s5)'];
    const fxRemove = (id) => { const nx = Object.assign({}, this.fxLoad()); delete nx[id]; this.fxSave(nx); };
    fxIds.forEach((id, fi) => {
      const f = fxStore[id]; const key = 'fx:' + id; const vis = !hidden[key];
      let parsed; try { parsed = this.parse(f.code || ''); } catch (err) { parsed = { errors: [{ line: 0, msg: err.message }] }; }
      if (parsed.errors.length) { fxErrRows.push({ name: f.name, why: 'Line ' + parsed.errors[0].line + ': ' + parsed.errors[0].msg, remove: () => fxRemove(id) }); return; }
      // 1.9 item 7: run on the warm-up bars too (XB, see the data part), then keep only the visible bars
      const fxCut = (r) => {
        if (!WU) { return r; } const N = XB.length; const s = (a) => (Array.isArray(a) && a.length === N ? a.slice(WU) : a);
        const o = {}; Object.keys(r.orders || {}).forEach((k) => { o[k] = s(r.orders[k]); });
        const lb = {}; Object.keys(r.labels || {}).forEach((k) => { const m = k.match(/^([A-Z]+)(\d+)$/); if (m && Number(m[2]) >= WU) { lb[m[1] + (Number(m[2]) - WU)] = r.labels[k]; } });
        const F = {}; Object.keys(r.F || {}).forEach((k) => { F[k] = s(r.F[k]); });
        return { orders: o, labels: lb, alerts: (r.alerts || []).filter((a) => a.i >= WU).map((a) => Object.assign({}, a, { i: a.i - WU })), plots: (r.plots || []).map((p) => Object.assign({}, p, { v: s(p.v) })), risk: r.risk || {}, F: F };
      };
      const res = fxCut(this.run(parsed.prog, XB)); const bt = this.backtest(res, raw);
      const pl = res.plots.slice(0, 6);
      const inPrice = (p) => { const v = p.v.filter((q) => q != null); if (!v.length) { return true; } return Math.min(...v) >= minL * 0.85 && Math.max(...v) <= maxH * 1.15; };
      const ovP = pl.filter(inPrice); const paP = pl.filter((p) => !inPrice(p));
      const col = (k) => fxColors[(fi + k) % fxColors.length];
      const nTrades = bt.trades.length; const nAlerts = res.alerts.length;
      const summary = nTrades ? nTrades + ' trade' + (nTrades > 1 ? 's' : '') + ' ' + sgn(bt.net, 2) + '%' : nAlerts ? nAlerts + ' alert' + (nAlerts > 1 ? 's' : '') : (f.kind || 'Formula').toUpperCase();
      if (ovP.length || !paP.length) {
        const ln = ovP.slice(0, 3).map((p, k) => ({ d: pathOf(p.v, y), color: col(k), w: '1.8', dash: 'none', show: 'inline' }));
        while (ln.length < 3) { ln.push(blank); }
        overlays.push({ key: key, layer: vis ? 'block' : 'none', bandPts: '0,0', bandColor: 'transparent', bandShow: 'none', l1: ln[0], l2: ln[1], l3: ln[2], dots: 'M0 0', dotColor: 'transparent', dotShow: 'none', piv: 'M0 0', pivShow: 'none', zz: 'M0 0', zzShow: 'none' });
        overlayLegend.push({
          key: key, title: 'ƒx ' + f.name, params: summary,
          vals: ovP.slice(0, 3).map((p, k) => ({ label: p.label, value: fmtV(p.v[sel]), color: col(k) })),
          eye: hidden[key] ? '◌' : '●', eyeColor: hidden[key] ? 'var(--dim)' : col(0), eyeLabel: (hidden[key] ? 'Show ' : 'Hide ') + f.name, removeLabel: 'Remove ' + f.name, dim: hidden[key] ? '0.45' : '1',
          toggle: () => toggleIn(key, hidden, 'hidden'), remove: () => fxRemove(id), settings: () => { }
        });
      }
      if (paP.length) {
        const all = []; paP.forEach((p) => p.v.forEach((q) => { if (q != null) { all.push(q); } }));
        let mn = Math.min(...all); let mxv = Math.max(...all); if (mxv - mn <= 0) { mxv = mn + 1; } const pad = (mxv - mn) * 0.08; mn -= pad; mxv += pad;
        const yy = (v) => 6 + ((mxv - v) / (mxv - mn)) * (PANE - 12);
        const ln = paP.slice(0, 3).map((p, k) => ({ d: pathOf(p.v, yy), color: col(k + ovP.length), w: '1.6', dash: 'none', show: 'inline' }));
        while (ln.length < 3) { ln.push(blank); }
        const g = []; if (mn < 0 && mxv > 0) { g.push(0); }
        panes.push({
          key: key + ':pane', title: 'ƒx ' + f.name, params: ovP.length ? '' : summary, layer: vis ? 'block' : 'none', selX: fx(x(sel) - slot / 2), slot: fx(slot),
          vals: paP.slice(0, 3).map((p, k) => ({ label: p.label, value: fmtV(p.v[sel]), color: col(k + ovP.length) })),
          guides: g.map((q) => 'M0 ' + fx(yy(q)) + 'H1000').join('') || 'M0 0', bandY: '0', bandH: '0', bandShow: 'none',
          ticks: [{ top: pct(yy(mxv - pad) - 7, PANE), label: fmtV(mxv - pad) }, { top: pct(yy(mn + pad) - 7, PANE), label: fmtV(mn + pad) }],
          l1: ln[0], l2: ln[1], l3: ln[2], histUp: 'M0 0', histDn: 'M0 0', histShow: 'none',
          eye: hidden[key] ? '◌' : '●', eyeColor: hidden[key] ? 'var(--dim)' : col(ovP.length), eyeLabel: (hidden[key] ? 'Show ' : 'Hide ') + f.name, removeLabel: 'Remove ' + f.name,
          canUp: false, upLabel: '', toggle: () => toggleIn(key, hidden, 'hidden'), remove: () => fxRemove(id), moveUp: () => { }
        });
      }
      if (vis) {
        bt.trades.forEach((t) => {
          fxMarks.push({ label: (t.dir > 0 ? 'B' : 'S') + ' ' + (t.label || f.name).slice(0, 14), bg: t.dir > 0 ? UP : DOWN, left: xp(t.inI), top: pct(t.dir > 0 ? y(L[t.inI]) + 22 : y(H[t.inI]) - 40, PH) });
          if (!t.open) { fxMarks.push({ label: 'X ' + t.pct.toFixed(1) + '%', bg: 'var(--ink2)', left: xp(t.outI), top: pct(t.dir > 0 ? y(H[t.outI]) - 40 : y(L[t.outI]) + 22, PH) }); }
        });
        const seen = {}; res.alerts.forEach((a) => { if (seen[a.i]) { return; } seen[a.i] = 1; fxMarks.push({ label: '◆ ' + a.text.slice(0, 16), bg: col(0), left: xp(a.i), top: pct(y(H[a.i]) - 58, PH) }); });
      }
    });

    // ================= Elliott, harmonic, fib drawings =================
    const ew = ewPick;
    const ewPts = ew ? ew.pp.map((q) => fx(x(q[0])) + ',' + fx(y(q[1]))).join(' ') : '0,0';
    const ewLabels = ew ? ew.pp.map((q, i) => ({ label: ew.m.labels[i], left: xp(q[0]), top: pct(q[2] > 0 ? y(q[1]) - 26 : y(q[1]) + 6, PH) })) : [];
    const ewTargets = ew ? ew.res.targets.map((t) => ({ label: t[0] + ' · ' + t[1].toFixed(2), top: pct(y(Math.min(hi, Math.max(lo, t[1]))) - 14, PH), path: 'M' + fx(x(ew.pp[ew.pp.length - 1][0])) + ' ' + fx(y(Math.min(hi, Math.max(lo, t[1])))) + 'H1000' })) : [];
    const ewTargetPath = ewTargets.map((t) => t.path).join('') || 'M0 0';
    const hmP = hmPick;
    const hpt = (k) => fx(x(hmP.pp[k][0])) + ',' + fx(y(hmP.pp[k][1]));
    const hpm = (k) => fx(x(hmP.pp[k][0])) + ' ' + fx(y(hmP.pp[k][1]));
    const hm = hmP ? {
      t1: [hpt(0), hpt(1), hpt(2)].join(' '), t2: [hpt(2), hpt(3), hpt(4)].join(' '), legs: [0, 1, 2, 3, 4].map(hpt).join(' '),
      ratios: 'M' + hpm(0) + 'L' + hpm(2) + 'M' + hpm(1) + 'L' + hpm(3) + 'M' + hpm(2) + 'L' + hpm(4) + 'M' + hpm(1) + 'L' + hpm(4),
      points: ['X', 'A', 'B', 'C', 'D'].map((lb, k) => ({ label: lb, left: xp(hmP.pp[k][0]), top: pct(hmP.pp[k][2] > 0 ? y(hmP.pp[k][1]) - 22 : y(hmP.pp[k][1]) + 5, PH) })),
      title: hmP.name.toUpperCase() + ' · ' + hmP.ok + '/' + hmP.total + (hmP.ok === hmP.total ? ' · VALID' : ' · NOT VALID'),
      titleLeft: xp(hmP.pp[0][0]), titleTop: pct(Math.min(y(hmP.pp[0][1]), y(hmP.pp[2][1])) - 44, PH)
    } : null;
    const fLast = pivots.length >= 2 ? pivots.slice(-2) : null;
    const fA = fLast ? fLast[0] : [0, maxH]; const fB = fLast ? fLast[1] : [n - 1, minL];
    const ratios = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
    const fibLevel = (r) => fB[1] + (fA[1] - fB[1]) * r;
    const fibPath = ratios.map((r) => 'M' + fx(x(Math.min(fA[0], fB[0]))) + ' ' + fx(y(fibLevel(r))) + 'H1000').join('');
    const fibLabels = ratios.map((r) => ({ top: pct(y(fibLevel(r)) - 13, PH), label: (r * 100).toFixed(1) + '%  ' + fibLevel(r).toFixed(2) }));
    const patternMarks = [];
    found.forEach((f, i) => { if (!f) { return; } const below = f[2] > 0; patternMarks.push({ label: f[0], bg: biasColor(f[2]), arrow: below ? '▲' : '▼', dir: below ? 'column' : 'column-reverse', left: xp(i), top: pct(below ? y(L[i]) + 6 : y(H[i]) - 30, PH) }); });

    // ================= technical summary =================
    const last = n - 1; const cl = C[last];
    const maSig = [['SMA 5', sma5[last]], ['EMA 9', ema9[last]], ['WMA 10', wma10[last]], ['SMA 10', bbMid[last]], ['EMA 10', kcMid[last]], ['Donchian mid 10', dcMid[last]]].map((m) => ({ name: m[0], value: fx(m[1]), act: m[1] == null ? 0 : cl > m[1] ? 1 : cl < m[1] ? -1 : 0 }));
    const oscSig = [
      ['RSI 14', r1(rsi[last]), rsi[last] < 30 ? 1 : rsi[last] > 70 ? -1 : 0],
      ['Stochastic %K 9 3 3', r1(kS[last]), kS[last] < 20 ? 1 : kS[last] > 80 ? -1 : 0],
      ['MACD 5 13 4', fmtV(macd[last], 3), macd[last] > macdSig[last] ? 1 : -1],
      ['Williams %R 14', r1(wr[last]), wr[last] < -80 ? 1 : wr[last] > -20 ? -1 : 0],
      ['CCI 14', r1(cci[last]), cci[last] < -100 ? 1 : cci[last] > 100 ? -1 : 0],
      ['ROC 9', r2(roc[last]), roc[last] > 0 ? 1 : roc[last] < 0 ? -1 : 0],
      ['Momentum 10', fmtV(mom[last], 3), mom[last] > 0 ? 1 : mom[last] < 0 ? -1 : 0],
      ['Aroon 10 (up − down)', r1(aroonUp[last] - aroonDn[last]), aroonUp[last] > aroonDn[last] ? 1 : aroonUp[last] < aroonDn[last] ? -1 : 0],
      ['Bollinger %B 10 2', r2(bbp[last]), bbp[last] < 0 ? 1 : bbp[last] > 1 ? -1 : 0]
    ].map((o) => ({ name: o[0], value: o[1], act: o[2] }));
    const tally = (arr) => ({ buy: arr.filter((a) => a.act > 0).length, sell: arr.filter((a) => a.act < 0).length, neut: arr.filter((a) => a.act === 0).length, total: arr.length });
    const verdict = (t) => { const s = (t.buy - t.sell) / t.total; return s >= 0.5 ? 'STRONG BUY' : s >= 0.1 ? 'BUY' : s <= -0.5 ? 'STRONG SELL' : s <= -0.1 ? 'SELL' : 'NEUTRAL'; };
    const vColor = (v) => (v.indexOf('BUY') >= 0 ? UP : v.indexOf('SELL') >= 0 ? DOWN : 'var(--mute)');
    const tMA = tally(maSig); const tOS = tally(oscSig); const tAll = { buy: tMA.buy + tOS.buy, sell: tMA.sell + tOS.sell, neut: tMA.neut + tOS.neut, total: tMA.total + tOS.total };
    const gauge = (t, name) => { const v = verdict(t); return { name: name, verdict: v, color: vColor(v), buy: t.buy, sell: t.sell, neut: t.neut, buyF: String(t.buy || 0.0001), sellF: String(t.sell || 0.0001), neutF: String(t.neut || 0.0001), needle: (((t.buy - t.sell) / t.total + 1) * 50).toFixed(1) + '%' }; };
    const gauges = [gauge(tAll, 'SUMMARY'), gauge(tMA, 'MOVING AVERAGES'), gauge(tOS, 'OSCILLATORS')];
    const actLabel = (a) => (a > 0 ? 'BUY' : a < 0 ? 'SELL' : 'NEUTRAL');
    const sigRows = (arr) => arr.map((a) => ({ name: a.name, value: a.value, act: actLabel(a.act), color: a.act > 0 ? UP : a.act < 0 ? DOWN : 'var(--mute)' }));

    // ================= patterns list =================
    const candleList = [];
    found.forEach((f, i) => { if (f) { candleList.push({ kind: f[2] > 0 ? 'BULLISH' : f[2] < 0 ? 'BEARISH' : 'NEUTRAL', bg: biasColor(f[2]), name: f[1], detail: dateOf(i) + ' · ' + f[3], pick: () => this.setState({ sel: i }) }); } });
    const chartList = [
      { kind: 'RESIST.', bg: DOWN, name: 'Resistance ' + rLo.toFixed(2) + '–' + maxH.toFixed(2), detail: rTouch.length + ' highs in the zone', pick: () => this.setState({ show: Object.assign({}, show, { sr: true }) }) },
      { kind: 'SUPPORT', bg: UP, name: 'Support ' + minL.toFixed(2) + '–' + sHi.toFixed(2), detail: sTouch.length + ' lows in the zone', pick: () => this.setState({ show: Object.assign({}, show, { sr: true }) }) },
      { kind: 'CHANNEL', bg: 'var(--s1)', name: (slope < 0 ? 'Descending' : 'Ascending') + ' regression channel', detail: '10 SEP → 01 OCT · ' + sgn(slope, 3) + ' SAR a day', pick: () => this.setState({ show: Object.assign({}, show, { channel: true }) }) }
    ];
    if (dbl) { chartList.push({ kind: dbl.confirmed ? 'BULLISH' : 'FORMING', bg: dbl.confirmed ? UP : 'var(--s5)', name: dbl.kind + ' ' + dbl.a[1].toFixed(2) + ' / ' + dbl.b[1].toFixed(2), detail: (dbl.confirmed ? 'Confirmed · ' : 'Unconfirmed until a close above neckline ' + dbl.neck.toFixed(2) + ' · ') + 'target ' + dbl.target.toFixed(2), pick: () => this.setState({ show: Object.assign({}, show, { dbl: true }) }) }); }

    // ================= ✦ Ask AI: chart context =================
    const aiFmt = (v, d) => (v == null || isNaN(v) ? '—' : Number(v).toFixed(d));
    const aiPct = (a, b) => ((a - b) / b) * 100;
    const aiSg = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d);
    const aiV = verdict(tAll);
    const aiCandles = found.map((f, i) => (f ? dateOf(i) + ' ' + f[1] + ' (' + (f[2] > 0 ? 'bullish' : f[2] < 0 ? 'bearish' : 'neutral') + ')' : null)).filter(Boolean);
    const aiEw = ew ? ew.m.name + ' (' + ew.m.kind + '), fit ' + Math.round(ew.score * 100) + '%, ' + (ew.valid ? 'all rules hold' : 'breaks ' + ew.res.rules.filter((q) => !q[1]).length + ' rule(s): ' + ew.res.rules.filter((q) => !q[1]).map((q) => q[0]).join('; ')) + '. Waves: ' + ew.pp.map((q, i) => ew.m.labels[i] + ' ' + dateOf(q[0]) + ' ' + q[1].toFixed(2)).join(', ') + '. Targets: ' + ew.res.targets.map((t) => t[0] + ' ' + t[1].toFixed(2)).join(', ') : 'No Elliott model fits.';
    const aiSelBar = raw[sel];
    const aiAns = {
      explain: () => '9408 (Albilad MSCI Saudi Growth ETF), daily, ' + dateOf(0) + ' → ' + dateOf(last) + ': ' + aiFmt(C[0], 2) + ' → ' + aiFmt(cl, 2) + ' (' + aiSg(aiPct(cl, C[0]), 2) + '%). Range ' + aiFmt(minL, 2) + '–' + aiFmt(maxH, 2) + '. The regression channel slopes ' + (slope < 0 ? 'down' : 'up') + ' (' + aiSg(slope, 3) + ' SAR/day). Technical summary: ' + aiV + ' (' + tAll.buy + ' buy / ' + tAll.sell + ' sell / ' + tAll.neut + ' neutral of ' + tAll.total + '). RSI 14 ' + aiFmt(rsi[last], 1) + ', MACD ' + (macd[last] > macdSig[last] ? 'above' : 'below') + ' its signal. ' + (dbl ? dbl.kind + ' ' + (dbl.confirmed ? 'confirmed' : 'forming, neckline ' + dbl.neck.toFixed(2)) + '. ' : '') + 'Elliott: ' + (ew ? ew.m.name + (ew.valid ? '' : ' (rule broken)') : 'none') + '.\nOnly 22 approximate daily bars — treat this as a reading of the chart, not a forecast.',
      levels: () => 'Resistance zone ' + aiFmt(rLo, 2) + '–' + aiFmt(maxH, 2) + ' (' + rTouch.length + ' highs). Support zone ' + aiFmt(minL, 2) + '–' + aiFmt(sHi, 2) + ' (' + sTouch.length + ' lows). Last close ' + aiFmt(cl, 2) + ' is ' + aiSg(aiPct(cl, minL), 1) + '% above the support low and ' + aiSg(aiPct(cl, maxH), 1) + '% from the resistance high. Pivots: ' + piv.map((q) => q[0] + ' ' + q[1].toFixed(2)).join(', ') + '. Trend: ' + (slope < 0 ? 'descending' : 'ascending') + ' channel (' + aiSg(slope, 3) + ' SAR/day).' + (ew && ew.res.targets.length ? ' Elliott targets: ' + ew.res.targets.map((t) => t[0] + ' ' + t[1].toFixed(2)).join(', ') + '.' : ''),
      indicators: () => 'Summary ' + aiV + '. Moving averages: ' + maSig.map((m) => m.name + ' ' + m.value + ' ' + (m.act > 0 ? 'buy' : m.act < 0 ? 'sell' : 'neutral')).join(', ') + '. Oscillators: ' + oscSig.map((o) => o.name + ' ' + o.value + ' ' + (o.act > 0 ? 'buy' : o.act < 0 ? 'sell' : 'neutral')).join(', ') + '. ' + (tAll.sell > tAll.buy ? 'Most indicators lean bearish: price sits under its short averages.' : tAll.buy > tAll.sell ? 'Most indicators lean bullish.' : 'Indicators are split.'),
      elliott: () => 'Elliott wave reading: ' + aiEw + '. Models are scored on a zig-zag of ' + zzPct + '% swings; with only 22 bars the count is a hypothesis to watch, not a confirmed structure.',
      patterns: () => (aiCandles.length ? 'Candlestick patterns: ' + aiCandles.join('; ') + '. ' : 'No candlestick patterns detected. ') + 'Chart patterns: ' + chartList.map((c) => c.name + ' — ' + c.detail).join('; ') + '.',
      bar: () => 'Candle ' + dateOf(sel) + ': open ' + aiFmt(aiSelBar[2], 2) + ', high ' + aiFmt(aiSelBar[3], 2) + ', low ' + aiFmt(aiSelBar[4], 2) + ', close ' + aiFmt(aiSelBar[5], 2) + ' (' + (sel ? aiSg(aiPct(aiSelBar[5], raw[sel - 1][5]), 2) + '% vs previous close' : 'first bar') + '). Range ' + aiFmt(aiSelBar[3] - aiSelBar[4], 2) + ' SAR, body ' + aiFmt(Math.abs(aiSelBar[5] - aiSelBar[2]), 2) + (aiSelBar[5] >= aiSelBar[2] ? ' (up candle)' : ' (down candle)') + '. ' + (found[sel] ? 'Pattern: ' + found[sel][1] + ' — ' + found[sel][3] + '.' : 'No named candle pattern on this bar.') + ' RSI ' + aiFmt(rsi[sel], 1) + '.'
    };
    const aiOffline = (q) => {
      const t = q.toLowerCase();
      if (/(candle|bar|this day|on \d)/.test(t)) { return aiAns.bar(); }
      if (/(elliott|wave|count)/.test(t)) { return aiAns.elliott(); }
      if (/(pattern|double|head|triangle|engulf|doji|hammer)/.test(t)) { return aiAns.patterns(); }
      if (/(level|support|resist|pivot|target|trend)/.test(t)) { return aiAns.levels(); }
      if (/(indicator|rsi|macd|moving|average|oscill|signal|buy|sell)/.test(t)) { return aiAns.indicators(); }
      return aiAns.explain();
    };
    const aiCfgChart = {
      title: '9408 ALBILAD SAUDI GROWTH ETF · daily · ' + aiFmt(cl, 2) + ' (' + aiSg(aiPct(cl, C[last - 1]), 2) + '%)', topic: 'Chart',
      sub: 'Bars, indicators, signals, patterns and the Elliott count shown on this chart · 22 approximate daily bars',
      ctx: ['Symbol 9408 Albilad MSCI Saudi Growth ETF, daily bars (approximate, read from a PRO 12 screenshot; 08 Oct exact). Bars [date O H L C]: ' + raw.map((b, i) => dateOf(i) + ' ' + b[2] + ' ' + b[3] + ' ' + b[4] + ' ' + b[5]).join('; ') + '.',
        'Selected bar: ' + dateOf(sel) + '. Summary ' + aiV + ' (' + tAll.buy + ' buy/' + tAll.sell + ' sell/' + tAll.neut + ' neutral).',
        'Moving averages: ' + maSig.map((m) => m.name + ' ' + m.value + ' ' + (m.act > 0 ? 'buy' : m.act < 0 ? 'sell' : 'neutral')).join('; ') + '.',
        'Oscillators: ' + oscSig.map((o) => o.name + ' ' + o.value + ' ' + (o.act > 0 ? 'buy' : o.act < 0 ? 'sell' : 'neutral')).join('; ') + '.',
        'Support ' + minL.toFixed(2) + '-' + sHi.toFixed(2) + ', resistance ' + rLo.toFixed(2) + '-' + maxH.toFixed(2) + ', channel slope ' + slope.toFixed(4) + '/day, pivots ' + piv.map((q) => q[0] + ' ' + q[1].toFixed(2)).join(' ') + '.',
        'Candles: ' + (aiCandles.join('; ') || 'none') + '. Chart patterns: ' + chartList.map((c) => c.name + ' (' + c.detail + ')').join('; ') + '.',
        'Elliott: ' + aiEw + '.', 'No volume, news or longer history is available.'].join('\n'),
      offline: aiOffline,
      suggest: ['Explain this chart', 'Trend & key levels', 'What do the indicators say?', 'Explain the Elliott wave count', 'Explain the patterns', 'Explain the ' + dateOf(sel) + ' candle']
    };

    const dblDraw = dbl ? {
      path: 'M' + fx(x(dbl.a[0])) + ' ' + fx(y(dbl.a[1])) + 'L' + fx(x((dbl.a[0] + dbl.b[0]) / 2)) + ' ' + fx(y(dbl.neck)) + 'L' + fx(x(dbl.b[0])) + ' ' + fx(y(dbl.b[1])),
      neck: 'M' + fx(x(dbl.a[0])) + ' ' + fx(y(dbl.neck)) + 'H1000',
      label: 'DOUBLE BOTTOM · NECK ' + dbl.neck.toFixed(2) + (dbl.confirmed ? ' · CONFIRMED' : ' · UNCONFIRMED'),
      left: xp(dbl.a[0]), top: pct(y(dbl.neck) - 18, PH)
    } : { path: 'M0 0', neck: 'M0 0', label: '', left: '0%', top: '0%' };

    // ================= scanner =================
    const scanAll = this.market().map((m) => {
      const o = cents(m[2]); const h = cents(m[3]); const l = cents(m[4]); const c = cents(m[5]); const pvv = cents(m[6]);
      const range = h - l; const body = Math.abs(c - o); const upper = h - Math.max(o, c); const lower = Math.min(o, c) - l;
      let pat = null;
      if (range > 0) {
        if (body * 10 <= range) { pat = ['Doji', 0]; }
        else if (upper + lower <= range * 0.05) { pat = [c < o ? 'Bearish marubozu' : 'Bullish marubozu', c < o ? -1 : 1]; }
        else if (lower >= 2 * body && upper * 4 <= range) { pat = ['Hammer shape', 0]; }
        else if (upper >= 2 * body && lower * 4 <= range) { pat = ['Shooting star shape', -1]; }
        else if (body * 10 <= range * 3) { pat = ['Spinning top', 0]; }
        else if (body * 10 >= range * 7) { pat = [c < o ? 'Long bearish candle' : 'Long bullish candle', c < o ? -1 : 1]; }
        else { pat = [c < o ? 'Bearish candle' : 'Bullish candle', c < o ? -1 : 1]; }
      } else { pat = ['No range', 0]; }
      const flags = [];
      if (c === l) { flags.push('CLOSE AT LOW'); } if (c === h) { flags.push('CLOSE AT HIGH'); }
      if (o > pvv) { flags.push('GAP UP OPEN'); } if (o < pvv) { flags.push('GAP DOWN OPEN'); }
      if (m[8] < -1000000) { flags.push('HEAVY OUTFLOW'); }
      const strength = range > 0 ? Math.max(1, Math.round((body / range) * 3)) : 0;
      return { m: m, pat: pat, flags: flags, pos: range > 0 ? (c - l) / range : 0.5, strength: strength };
    });
    const scanMatch = (s, f) => f === 'all' || (f === 'bull' && s.pat[1] > 0) || (f === 'bear' && s.pat[1] < 0) || (f === 'neut' && s.pat[1] === 0);
    const seg = (isOn) => ({ bg: isOn ? ACC : 'var(--bg)', color: isOn ? 'var(--onacc)' : 'var(--ink)', border: isOn ? ACC : 'var(--line3)' });
    const chip = (isOn) => ({ bg: isOn ? 'var(--sel)' : 'var(--bg)', color: isOn ? ACC : 'var(--ink2)', border: isOn ? ACC : 'var(--line3)' });
    const scanFilters = [['all', 'ALL', NEUT], ['bear', 'BEARISH', DOWN], ['neut', 'NEUTRAL', 'var(--s5)'], ['bull', 'BULLISH', UP]].map((f) => Object.assign({ label: f[1], dot: f[2], count: scanAll.filter((s) => scanMatch(s, f[0])).length, on: f[0] === scanFilter, pick: () => this.setState({ scanFilter: f[0] }) }, chip(f[0] === scanFilter)));
    const scanRows = scanAll.filter((s) => scanMatch(s, scanFilter)).map((s, i) => ({
      sym: s.m[0], name: s.m[1], pattern: s.pat[0],
      bias: s.pat[1] > 0 ? 'BULLISH' : s.pat[1] < 0 ? 'BEARISH' : 'NEUTRAL', biasBg: s.pat[1] > 0 ? UP : s.pat[1] < 0 ? DOWN : 'var(--s5)',
      last: s.m[5].toFixed(2), pct: sgn(s.m[7], 2) + '%', color: s.m[7] > 0 ? UP : s.m[7] < 0 ? DOWN : NEUT,
      net: (s.m[8] < 0 ? minus : '') + Math.round(Math.abs(s.m[8])).toLocaleString('en-US'), netColor: s.m[8] > 0 ? UP : s.m[8] < 0 ? DOWN : NEUT,
      pos: (s.pos * 100).toFixed(0) + '%', strength: '■'.repeat(s.strength) + '□'.repeat(3 - s.strength),
      flags: s.flags.join(' · '), bg: i % 2 ? 'var(--zebra)' : 'var(--bg)'
    }));

    // ================= toolbars =================
    const intervals = ['1m', '5m', '15m', '1h', '4h', '1D', '1W', '1M'].map((v) => Object.assign({ label: v, on: v === st.interval, pick: () => this.setState({ interval: v }) }, seg(v === st.interval)));
    // Time frame: the period on screen. Picking one also picks a fitting interval (1D = 5-minute bars … ALL = monthly);
    // another interval can be chosen after it. Picking the active time frame again goes back to the last 150 bars.
    const TFIV = { '1D': '5m', '5D': '15m', '1M': '1h', '3M': '1D', '6M': '1D', 'YTD': '1D', '1Y': '1D', '5Y': '1W', 'ALL': '1M' };
    const ranges = ['1D', '5D', '1M', '3M', '6M', 'YTD', '1Y', '5Y', 'ALL'].map((v) => Object.assign({ label: v, on: v === st.tf, pick: () => this.setState(st.tf === v ? { tf: '', sel: null } : { tf: v, interval: TFIV[v], sel: null }) }, seg(v === st.tf)));
    const scales = ['AUTO', 'LOG', '%'].map((v) => Object.assign({ label: v, on: v === st.scale, pick: () => this.setState({ scale: v }) }, seg(v === st.scale)));
    const themes = [['bright', 'BRIGHT', '#FFFFFF'], ['dark', 'DARK', '#000000']].map((t) => Object.assign({ label: t[1], swatch: t[2], on: t[0] === theme, pick: () => this.setState({ theme: t[0] }) }, seg(t[0] === theme)));
    const ctypeDefs = [['candles', 'Candles', true], ['hollow', 'Hollow candles', true], ['heikin', 'Heikin Ashi', true], ['bars', 'Bars (OHLC)', true], ['line', 'Line', true], ['area', 'Area', true], ['baseline', 'Baseline', false], ['renko', 'Renko', false], ['kagi', 'Kagi', false], ['pnf', 'Point & Figure', false], ['linebreak', 'Line break', false], ['range', 'Range bars', false]];
    const ctypes = ctypeDefs.map((c) => ({
      label: c[1], note: c[2] ? (c[0] === ctype ? '✓' : '') : 'NEEDS TICKS',
      bg: c[0] === ctype ? 'var(--sel)' : 'transparent', color: c[0] === ctype ? ACC : c[2] ? 'var(--ink)' : 'var(--dim)',
      pick: () => (c[2] ? this.setState({ ctype: c[0], menu: '' }) : this.setState({ menu: '' }))
    }));
    const ctypeLabel = (ctypeDefs.find((c) => c[0] === ctype) || ctypeDefs[0])[1];
    const toggleShow = (k) => () => { const next = Object.assign({}, show); next[k] = !show[k]; this.setState({ show: next }); };
    const layerDefs = [
      ['candles', 'Candlestick', found.filter((f) => f).length, 'var(--s5)'], ['sr', 'Support / resistance', 2, UP], ['channel', 'Channel', 1, 'var(--s1)'],
      ['dbl', 'Double top / bottom', dbl ? 1 : 0, 'var(--s4)'], ['elliott', 'Elliott wave', ew ? 1 : 0, 'var(--gold)'], ['harmonic', 'Harmonic', hmP ? 1 : 0, 'var(--s3)'], ['fib', 'Auto Fibonacci', 7, 'var(--gold)']
    ];
    const layers = layerDefs.map((l) => ({
      label: l[1], count: l[2], dot: l[3], on: !!show[l[0]], dotOp: show[l[0]] ? '1' : '0.3', check: show[l[0]] ? '✓' : '+',
      bg: show[l[0]] ? 'var(--sel)' : 'var(--bg)', border: show[l[0]] ? l[3] : 'var(--line3)', color: show[l[0]] ? 'var(--ink)' : 'var(--mute)',
      toggle: toggleShow(l[0])
    }));
    const toolGroups = this.toolData().map((g) => {
      const open = menu === 'tools' && g[0] === group; const holds = g[3].some((t) => t[0] === tool);
      return {
        name: g[1], icon: g[2], open: open,
        bg: open || holds ? 'var(--sel)' : 'transparent', ring: holds ? 'inset 2px 0 0 var(--acc)' : 'none', color: open || holds ? ACC : 'var(--ink2)',
        pick: () => this.setState({ menu: open ? '' : 'tools', group: g[0] }),
        tools: g[3].map((t) => ({ label: t[0], key: t[1], star: fav['tool:' + t[0]] ? '★' : '☆', starColor: fav['tool:' + t[0]] ? ACC : 'var(--dim)', fav: () => toggleIn('tool:' + t[0], fav, 'fav'), bg: t[0] === tool ? 'var(--sel)' : 'transparent', color: t[0] === tool ? ACC : 'var(--ink)', pick: () => this.setState({ tool: t[0], menu: '' }) }))
      };
    });
    const favTools = Object.keys(fav).filter((k) => fav[k] && k.indexOf('tool:') === 0).map((k) => { const nm = k.slice(5); return { label: nm, on: nm === tool, pick: () => this.setState({ tool: nm }) }; });
    const tabs = [['signals', 'SIGNALS'], ['patterns', 'PATTERNS'], ['elliott', 'ELLIOTT'], ['data', 'DATA']].map((t) => ({
      label: t[1], on: t[0] === tab, bg: t[0] === tab ? 'var(--bg)' : 'transparent', ring: t[0] === tab ? 'inset 0 -2px 0 var(--acc)' : 'none', color: t[0] === tab ? ACC : 'var(--mute)',
      pick: () => this.setState({ tab: t[0] })
    }));

    // ================= Elliott tab =================
    const pctFit = (f) => Math.round(f.score * 100);
    const ewList = [{ key: 'auto', name: 'Auto · best fit', sub: ranked[0] ? ranked[0].m.name : '—', score: ranked[0] ? pctFit(ranked[0]) : 0, valid: ranked[0] ? ranked[0].valid : false }].concat(modelKeys.map((k) => { const f = fits.find((q) => q.key === k); return { key: k, name: models[k].name, sub: models[k].kind, score: f ? pctFit(f) : 0, valid: f ? f.valid : false, none: !f }; }))
      .map((r) => ({
        name: r.name, sub: r.none ? 'NOT ENOUGH PIVOTS' : r.sub, score: r.none ? '—' : r.score + '%', barW: (r.none ? 0 : r.score) + '%',
        barColor: r.valid ? UP : 'var(--s5)', badge: r.none ? '' : r.valid ? 'RULES OK' : 'RULE BROKEN', badgeColor: r.valid ? UP : DOWN,
        on: r.key === ewModel, bg: r.key === ewModel ? 'var(--sel)' : 'transparent', ring: r.key === ewModel ? 'inset 2px 0 0 var(--acc)' : 'none',
        pick: () => this.setState({ ewModel: r.key, show: Object.assign({}, show, { elliott: true }) })
      }));
    const ewRules = ew ? ew.res.rules.map((r) => ({ text: r[0], mark: r[1] ? '✓' : '✕', color: r[1] ? UP : DOWN, value: '' })) : [];
    const ewGuides = ew ? ew.res.guides.map((g) => ({ text: g[0], mark: g[1] ? '✓' : '○', color: g[1] ? UP : 'var(--dim)', value: g[2] })) : [];
    const ewTgtRows = ew ? ew.res.targets.map((t) => ({ text: t[0], value: t[1].toFixed(2), dist: sgn(((t[1] - cl) / cl) * 100, 2) + '%', color: t[1] >= cl ? UP : DOWN })) : [];
    const ewWaves = ew ? ew.pp.map((q, i) => ({ label: ew.m.labels[i], date: dateOf(q[0]), price: q[1].toFixed(2), move: i ? sgn(q[1] - ew.pp[i - 1][1], 2) : '', color: i ? (q[1] >= ew.pp[i - 1][1] ? UP : DOWN) : 'var(--mute)' })) : [];
    const zzOpts = [1, 1.5, 2, 3].map((v) => Object.assign({ label: v + '%', on: v === zzPct, pick: () => this.setState({ zz: v }) }, seg(v === zzPct)));
    const hmList = [{ key: 'auto', name: 'Auto · best fit', ok: hmRanked[0] ? hmRanked[0].ok : 0, total: 4 }].concat(Object.keys(hmDefs).map((k) => { const f = hmFits.find((q) => q.key === k); return { key: k, name: hmDefs[k][0], ok: f ? f.ok : 0, total: 4 }; }))
      .map((r) => Object.assign({ label: r.name, fit: r.ok + '/' + r.total, on: r.key === hmModel, pick: () => this.setState({ hmModel: r.key, show: Object.assign({}, show, { harmonic: true }) }) }, chip(r.key === hmModel)));
    const hmChecks = hmP ? hmP.checks.map((c) => ({ leg: c.leg, value: c.leg === 'C beyond A' ? (c.v ? 'yes' : 'no') : c.v.toFixed(3), target: c.target, mark: c.ok ? '✓' : '✕', color: c.ok ? UP : DOWN })) : [];

    // ================= studies catalogue =================
    const kindTag = (it) => {
      const k = it[3];
      if (k === 'live') { return ['LIVE', UP]; }
      if (k.indexOf('layer:') === 0) { return ['AUTO-DETECT', 'var(--s1)']; }
      if (k === 'model') { return ['WAVE MODEL', 'var(--gold)']; }
      if (k === 'vol') { return ['NEEDS VOLUME', 'var(--mute)']; }
      if (k === 'cash') { return ['TDWL CASH FEED', 'var(--mute)']; }
      if (k === 'fx') { return ['MY FORMULA', 'var(--s2)']; }
      return ['NEEDS HISTORY', 'var(--mute)'];
    };
    const isOn = (it) => { const k = it[3]; if (k === 'fx') { return !!(fxStore[it[0]] && fxStore[it[0]].on !== false); } if (it[0].indexOf('hm_') === 0 && it[0] !== 'hm_auto') { return !!show.harmonic && hmModel === it[0].slice(3); } if (k.indexOf('layer:') === 0) { return !!show[k.slice(6)]; } if (k === 'model') { return ewModel === it[0]; } return !!added[it[0]]; };
    const flip = (it) => {
      const k = it[3];
      if (k === 'fx') { const nx = Object.assign({}, this.fxLoad()); if (nx[it[0]]) { nx[it[0]] = Object.assign({}, nx[it[0]], { on: nx[it[0]].on === false }); this.fxSave(nx); } return; }
      if (k.indexOf('layer:') === 0) { const lk = k.slice(6); const next = Object.assign({}, show); next[lk] = !show[lk]; const upd = { show: next }; if (it[0].indexOf('hm_') === 0 && it[0] !== 'hm_auto') { const was = isOn(it); upd.hmModel = was ? 'auto' : it[0].slice(3); next[lk] = !was; } this.setState(upd); return; }
      if (k === 'model') { this.setState({ ewModel: ewModel === it[0] ? 'auto' : it[0], show: Object.assign({}, show, { elliott: true }), tab: 'elliott' }); return; }
      toggleIn(it[0], added, 'added');
    };
    const fxCat = { id: 'fx', name: 'ƒx My formulas', items: Object.keys(fxStore).map((k) => [k, fxStore[k].name, (fxStore[k].kind || 'Formula') + ' · PRO Script', 'fx']) };
    const libAll = lib.concat([fxCat]);
    const allItems = []; libAll.forEach((c) => c.items.forEach((it) => allItems.push([it, c])));
    const libTotal = allItems.length;
    const onChartCount = allItems.filter((p) => isOn(p[0])).length;
    const navDefs = [{ id: 'fav', name: '★ Favourites', count: allItems.filter((p) => fav[p[0][0]]).length }, { id: 'on', name: '● On this chart', count: onChartCount }].concat(libAll.map((c) => ({ id: c.id, name: c.name, count: c.items.length })));
    const cats = navDefs.map((c) => ({ name: c.name, count: c.count, on: c.id === cat && !search, bg: c.id === cat && !search ? 'var(--sel)' : 'transparent', ring: c.id === cat && !search ? 'inset 3px 0 0 var(--acc)' : 'none', color: c.id === cat && !search ? ACC : 'var(--ink)', pick: () => this.setState({ cat: c.id, search: '' }) }));
    const pool = search ? allItems.filter((p) => (p[0][1] + ' ' + p[0][0] + ' ' + p[1].name).toLowerCase().includes(search))
      : cat === 'fav' ? allItems.filter((p) => fav[p[0][0]]) : cat === 'on' ? allItems.filter((p) => isOn(p[0])) : allItems.filter((p) => p[1].id === cat);
    const libItems = pool.map((p) => {
      const it = p[0]; const on = isOn(it); const tg = kindTag(it); const isModel = it[3] === 'model';
      return {
        name: it[1], params: it[2], group: p[1].name, tag: tg[0], tagColor: tg[1],
        star: fav[it[0]] ? '★' : '☆', starColor: fav[it[0]] ? ACC : 'var(--dim)', starLabel: (fav[it[0]] ? 'Remove ' : 'Add ') + it[1] + (fav[it[0]] ? ' from' : ' to') + ' favourites', fav: () => toggleIn(it[0], fav, 'fav'),
        on: on, action: on ? (isModel ? '✓ ANALYZING' : '✓ ON CHART') : (isModel ? 'ANALYZE' : '+ ADD'),
        bg: on ? ACC : 'var(--bg)', border: on ? ACC : 'var(--line3)', color: on ? 'var(--onacc)' : 'var(--ink)', rowBg: on ? 'var(--sel)' : 'transparent',
        toggle: () => flip(it)
      };
    });
    const presets = [
      ['Clean chart', {}, { candles: false, sr: false, channel: false, dbl: false, elliott: false, harmonic: false, fib: false }],
      ['Trend', { sma: true, ema: true, psar: true, macd: true, aroon: true }, { candles: false, sr: true, channel: true, dbl: false, elliott: false, harmonic: false, fib: false }],
      ['Momentum', { ema: true, rsi: true, stoch: true, macd: true }, { candles: true, sr: false, channel: false, dbl: false, elliott: false, harmonic: false, fib: false }],
      ['Volatility', { bb: true, kc: true, atr: true, bbp: true }, { candles: false, sr: true, channel: false, dbl: false, elliott: false, harmonic: false, fib: false }],
      ['Elliott & Fibonacci', { zigzag: true, rsi: true }, { candles: false, sr: false, channel: false, dbl: false, elliott: true, harmonic: false, fib: true }],
      ['Patterns', { sma: true }, { candles: true, sr: true, channel: true, dbl: true, elliott: false, harmonic: true, fib: false }]
    ].map((p) => ({ label: p[0], pick: () => this.setState({ added: Object.assign({}, p[1]), hidden: {}, show: p[2] }) }));
    const addedCount = Object.keys(added).filter((k) => added[k]).length + layerDefs.filter((l) => show[l[0]]).length;

    // ================= selected bar / data window =================
    const prevC = sel > 0 ? C[sel - 1] : O[sel]; const chg = C[sel] - prevC;
    const d = { date: raw[sel] && raw[sel][6] ? dateOf(sel) : dateOf(sel) + ' 2026', o: r2(O[sel]), h: r2(H[sel]), l: r2(L[sel]), c: r2(C[sel]), chg: sgn(chg, 2), pctP: '(' + sgn((chg / prevC) * 100, 2) + '%)', color: chg >= 0 ? UP : DOWN };
    const dataRows = [['Open', r2(O[sel])], ['High', r2(H[sel])], ['Low', r2(L[sel])], ['Close', r2(C[sel]), d.color], ['Change', d.chg + ' ' + d.pctP, d.color], ['Range', r2(H[sel] - L[sel])], ['True range', r2(TR[sel])]]
      .concat(overlayLegend.reduce((acc, o) => acc.concat(o.vals.map((v) => [o.title + ' ' + o.params + (v.label ? ' ' + v.label : ''), v.value, v.color])), []))
      .concat(panes.reduce((acc, p) => acc.concat(p.vals.map((v) => [p.title + ' ' + p.params + (v.label ? ' ' + v.label : ''), v.value, v.color])), []))
      .concat([['Candle pattern', found[sel] ? found[sel][1] : '—', found[sel] ? biasColor(found[sel][2]) : NEUT]])
      .map((r) => ({ label: r[0], value: r[1], color: r[2] || 'var(--ink)' }));

    const toolHint = tool.indexOf('Fibonacci') === 0 ? 'Click the start and end points' : /wave|combo|diagonal/i.test(tool) ? 'Click each wave point · rules checked live' : /pattern|shoulders|Triangle|Wedge|Flag|Double|Cup|Rectangle/.test(tool) ? 'Click each pivot · ratios checked live' : 'Click on the chart';
    const periodChg = ((C[n - 1] - C[0]) / C[0]) * 100;

    return {
      themeClass: (theme === 'dark' ? 't-dark' : 't-bright') + ' pro',
      ai: this.aiVals(aiCfgChart),
      chartCtx: (e) => {
        if (e && e.preventDefault) { e.preventDefault(); }
        let x = 300; let y = 200; let bi = sel;
        try {
          const el = e.currentTarget; const root = el.closest('.t-dark, .t-bright'); const rc = root.getBoundingClientRect(); const sc = root.offsetWidth ? rc.width / root.offsetWidth : 1;
          x = (e.clientX - rc.left) / sc; y = (e.clientY - rc.top) / sc;
          const pr = el.getBoundingClientRect(); bi = Math.max(0, Math.min(n - 1, Math.floor((((e.clientX - pr.left) / pr.width) * 1000) / slot - LM)));
          x = Math.min(x, root.offsetWidth - 300); y = Math.min(y, root.offsetHeight - 330);
        } catch (err) { /* defaults */ }
        this.setState({ chartMenu: { x: x, y: y }, sel: bi, menu: '' });
      },
      cmenu: (() => {
        const cmS = st.chartMenu; const b = raw[sel];
        const ask = (q) => () => { this.setState({ chartMenu: null }); this.openAI(q); };
        return {
          open: !!cmS, x: (cmS ? cmS.x : 0) + 'px', y: (cmS ? cmS.y : 0) + 'px', close: () => this.setState({ chartMenu: null }),
          date: dateOf(sel), close2: b[5].toFixed(2), ohlc: 'O ' + b[2].toFixed(2) + '  H ' + b[3].toFixed(2) + '  L ' + b[4].toFixed(2) + '  C ' + b[5].toFixed(2),
          ai: [['Explain this chart', 'Explain this chart'], ['Explain the ' + dateOf(sel) + ' candle', 'Explain the ' + dateOf(sel) + ' candle'], ['Trend & key levels', 'Trend & key levels'], ['What do the indicators say?', 'What do the indicators say?'], ['Explain the Elliott wave count', 'Explain the Elliott wave count'], ['Explain the patterns', 'Explain the patterns'], ['Ask anything…', '']].map((q) => ({ label: q[0], pick: ask(q[1]) })),
          more: [['+', 'Add indicator…', () => this.setState({ chartMenu: null, menu: 'catalog', search: '' })], ['ƒx', 'Formula builder', () => { this.setState({ chartMenu: null }); try { if (window.PRO13 && window.PRO13.has('formula')) { window.PRO13.mount('formula'); } } catch (err) { /* canvas */ } }], ['×', 'Close menu', () => this.setState({ chartMenu: null })]].map((m) => ({ ic: m[0], label: m[1], pick: m[2] }))
        };
      })(),
      fxMarks: fxMarks, fxErrRows: fxErrRows, hasFxErr: fxErrRows.length > 0, fxCount: String(fxIds.length), hasFx: fxIds.length > 0,
      openBuilder: () => { let w = null; try { w = window; } catch (e) { w = null; } if (w && w.PRO13 && w.PRO13.has && w.PRO13.has('formula')) { w.PRO13.mount('formula'); } else { this.setState({ menu: 'catalog', cat: 'fx', search: '' }); } },
      themes: themes,
      anyOpen: menu !== '' && menu !== 'catalog',
      closeAll: () => this.setState({ menu: '' }),
      periodHigh: maxH.toFixed(2), periodLow: minL.toFixed(2), periodChg: sgn(periodChg, 2) + '%', periodColor: periodChg >= 0 ? UP : DOWN,
      gauges: gauges, g0: gauges[0],
      maRows: sigRows(maSig), oscRows: sigRows(oscSig),
      intervals: intervals, ranges: ranges, scales: scales,
      ctypes: ctypes, ctypeLabel: ctypeLabel, ctypeOpen: menu === 'ctype', toggleCtype: () => this.setState({ menu: menu === 'ctype' ? '' : 'ctype' }),
      catalogOpen: menu === 'catalog', openCatalog: () => this.setState({ menu: 'catalog', search: '' }), closeCatalog: () => this.setState({ menu: '' }),
      layers: layers, toolGroups: toolGroups, favTools: favTools, hasFavTools: favTools.length > 0, toolName: tool, toolHint: toolHint,
      onKey: (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); this.setState({ sel: Math.min(n - 1, Math.max(0, sel + (e.key === 'ArrowRight' ? 1 : -1))) }); } else if (e.key === 'Escape') { this.setState({ menu: '' }); } },
      priceTicks: priceTicks, gridPath: gridPath, slot: fx(slot), selX: fx(x(sel) - slot / 2), selLeft: xp(sel),
      candles: raw.map((b, i) => ({
        left: ((x(i) - slot / 2) / 10).toFixed(3) + '%', width: (slot / 10).toFixed(3) + '%', center: xp(i),
        day: b[0], month: b[1], dayColor: i === sel ? ACC : 'var(--mute)', selected: i === sel,
        aria: dateOf(i) + ', open ' + b[2].toFixed(2) + ', high ' + b[3].toFixed(2) + ', low ' + b[4].toFixed(2) + ', close ' + b[5].toFixed(2),
        pick: () => this.setState({ sel: i })
      })),
      wickUp: wickUp || 'M0 0', wickDown: wickDown || 'M0 0', bodyUp: bodyUp || 'M0 0', bodyDown: bodyDown || 'M0 0', barsUp: barsUp || 'M0 0', barsDown: barsDown || 'M0 0',
      upFill: ctype === 'hollow' ? 'var(--bg)' : UP,
      candleDisplay: disp(['candles', 'hollow', 'heikin'].indexOf(ctype) >= 0), barsDisplay: disp(ctype === 'bars'),
      lineDisplay: disp(ctype === 'line' || ctype === 'area'), areaDisplay: disp(ctype === 'area'),
      closePath: closePath, areaPath: closePath + 'L' + fx(x(n - 1)) + ' ' + PH + 'L' + fx(x(0)) + ' ' + PH + 'Z',
      overlays: overlays, overlayLegend: overlayLegend, libOnly: libOnly, hasLibOnly: libOnly.length > 0, pivLabels: pivLabels,
      panes: panes, paneCount: panes.length,
      srDisplay: disp(!!show.sr), showSR: !!show.sr,
      sr: { rY: fx(y(maxH)), rH: fx(Math.max(3, y(rLo) - y(maxH))), sY: fx(y(sHi)), sH: fx(Math.max(3, y(minL) - y(sHi))), rTop: pct(y(maxH) - 18, PH), sTop: pct(y(minL) + 3, PH), rLabel: 'R ' + rLo.toFixed(2) + '–' + maxH.toFixed(2) + ' ×' + rTouch.length, sLabel: 'S ' + minL.toFixed(2) + '–' + sHi.toFixed(2) + ' ×' + sTouch.length },
      chDisplay: disp(!!show.channel), showCh: !!show.channel,
      ch: (() => { const Pp = (i, off) => fx(x(i)) + ' ' + fx(y(line(i) + off)); return { solid: 'M' + Pp(c0, upOff) + 'L' + Pp(c1, upOff) + 'M' + Pp(c0, dnOff) + 'L' + Pp(c1, dnOff), mid: 'M' + Pp(c0, 0) + 'L' + Pp(n - 1, 0), proj: 'M' + Pp(c1, upOff) + 'L' + Pp(n - 1, upOff) + 'M' + Pp(c1, dnOff) + 'L' + Pp(n - 1, dnOff), fill: [Pp(c0, upOff), Pp(c1, upOff), Pp(c1, dnOff), Pp(c0, dnOff)].map((s) => s.replace(' ', ',')).join(' '), label: (slope < 0 ? 'DESCENDING' : 'ASCENDING') + ' CHANNEL · ' + sgn(slope, 3) + '/DAY', labelLeft: xp(c0), labelTop: pct(y(line(c0) + upOff) - 20, PH) }; })(),
      dblDisplay: disp(!!show.dbl && !!dbl), showDbl: !!show.dbl && !!dbl, dbl: dblDraw,
      fibDisplay: disp(!!show.fib), showFib: !!show.fib, fibPath: fibPath, fibLabels: fibLabels,
      ewDisplay: disp(!!show.elliott && !!ew), showEw: !!show.elliott && !!ew, ewPts: ewPts, ewLabels: ewLabels, ewTargets: ewTargets, ewTargetPath: ewTargetPath,
      ewTitle: ew ? ew.m.name.toUpperCase() + ' · FIT ' + pctFit(ew) + '%' + (ew.valid ? ' · RULES OK' : ' · RULE BROKEN') : '', ewTitleLeft: ew ? xp(ew.pp[0][0]) : '0%', ewTitleColor: ew && ew.valid ? UP : DOWN,
      hmDisplay: disp(!!show.harmonic && !!hmP), showHm: !!show.harmonic && !!hmP, hm: hm || { t1: '0,0', t2: '0,0', legs: '0,0', ratios: 'M0 0', points: [], title: '', titleLeft: '0%', titleTop: '0%' },
      showCandles: !!show.candles, patternMarks: patternMarks,
      axisMarks: st.axisVals === false ? [] : overlayLegend.reduce((acc, o) => acc.concat((o.vals || []).map((v) => { const num = parseFloat(String(v.value).replace('−', '-').replace(/[^0-9.\-]/g, '')); return isFinite(num) && num >= lo && num <= hi ? { top: pct(y(num) - 7, PH), label: num.toFixed(2), color: v.color } : null; }).filter(Boolean)), []).slice(0, 8),
      lastY: fx(y(C[n - 1])), lastTop: pct(y(C[n - 1]) - 8, PH), lastLabel: C[n - 1].toFixed(2),
      d: d, dataRows: dataRows,
      tabs: tabs, tabSignals: tab === 'signals', tabPatterns: tab === 'patterns', tabElliott: tab === 'elliott', tabData: tab === 'data',
      candleList: candleList, hasCandles: candleList.length > 0, chartList: chartList,
      hmList: hmList, hmChecks: hmChecks, hmVerdict: hmP ? hmP.name.toUpperCase() + ' FIT ' + hmP.ok + '/' + hmP.total + ' · ' + (hmP.ok === hmP.total ? 'VALID' : 'NOT VALID') + ' · ' + dateOf(hmP.pp[0][0]) + ' → ' + dateOf(hmP.pp[4][0]) : 'NOT ENOUGH PIVOTS', hmVerdictColor: hmP && hmP.ok === hmP.total ? UP : DOWN,
      ewList: ewList, ewRules: ewRules, ewGuides: ewGuides, ewTgtRows: ewTgtRows, ewWaves: ewWaves, zzOpts: zzOpts, pivotCount: pivots.length,
      ewName: ew ? ew.m.name : '—', ewKind: ew ? ew.m.kind : '', ewScore: ew ? pctFit(ew) + '%' : '—', ewVerdict: ew ? (ew.valid ? 'ALL RULES HOLD' : 'BREAKS ' + (ew.res.rules.length - ew.rOk) + ' RULE' + (ew.res.rules.length - ew.rOk > 1 ? 'S' : '')) : '', ewVerdictColor: ew && ew.valid ? UP : DOWN,
      ewSpan: ew ? dateOf(ew.pp[0][0]) + ' → ' + dateOf(ew.pp[ew.pp.length - 1][0]) + (ew.provisional ? ' · LAST PIVOT STILL FORMING' : '') : '',
      scanOpen: scanOpen, toggleScan: () => this.setState({ scanOpen: !scanOpen }), scanArrow: scanOpen ? '▾' : '▸',
      scanFilters: scanFilters, scanRows: scanRows, scanCount: scanAll.length,
      cats: cats, libItems: libItems, libTotal: libTotal, libEmpty: libItems.length === 0, presets: presets,
      listTitle: search ? 'Search results · ' + libItems.length : (navDefs.find((c) => c.id === cat) || navDefs[2]).name + ' · ' + libItems.length,
      search: st.search || '', onSearch: (e) => this.setState({ search: e.target.value }), addedCount: addedCount, onChartCount: onChartCount,
      clearSearch: () => this.setState({ search: '' })
    };
  }
}

// One set of bars per symbol and interval for every chart (this screen and the floating Pro Chart windows).
// History arriving or failing (the sts-backlog event) clears it.
const SERIES = { cache: new Map() };
window.__stsChartSeries = (sym, iv, tf) => Component.prototype.__chartSeries.call(SERIES, sym, iv, tf);
window.__stsChartSeries.clear = () => SERIES.cache.clear();
// 2.4.6: the day the live quote of a Saudi symbol belongs to: DFN's last trade date (ltd, YYYYMMDD) as YYYY-MM-DD; '' when the feed does not say
window.__stsLiveDay = (sym) => { const q = ((window.__stsApi || {}).cache || {})[String(sym) + '|TDWL']; const m = q && /^(\d{4})(\d{2})(\d{2})/.exec(String(q.ltd == null ? '' : q.ltd)); return m ? m[1] + '-' + m[2] + '-' + m[3] : ''; };
window.addEventListener('sts-backlog', () => SERIES.cache.clear());

return Component;
})() };
